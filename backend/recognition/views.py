
import json
import logging
import os
from pathlib import Path

from django.conf import settings
from django.db import connection
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdminRole
from history.models import RecognitionHistory
from vocabulary.models import ISLVocabulary
from .models import ModelVersion
from .serializers import (
    LandmarkSequenceSerializer,
    INCLUDE50SequenceSerializer,
)

logger = logging.getLogger(__name__)

_include50_predictor = None


class _UnconfiguredPredictor:
    class_labels = []
    model_version = None

    def is_ready(self):
        return False


def _get_predictor(architecture="bilstm"):
    if architecture == "include50":
        global _include50_predictor

        try:
            if _include50_predictor is None:
                from ml.inference.include50_predictor import INCLUDE50Predictor
                _include50_predictor = INCLUDE50Predictor()

            return _include50_predictor

        except Exception as exc:
            logger.exception("INCLUDE-50 predictor unavailable: %s", exc)
            return _UnconfiguredPredictor()

    try:
        from ml.inference.predictor import ISLSequencePredictor

        return ISLSequencePredictor(
            artifacts_dir=Path(settings.ML_MODEL_DIR),
            architecture=architecture,
            confidence_threshold=settings.ML_CONFIDENCE_THRESHOLD,
        )

    except Exception as exc:
        logger.info("Existing predictor unavailable: %s", exc)
        return _UnconfiguredPredictor()


class HealthView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        db_vendor = connection.vendor
        db_configured = getattr(settings, "DATABASE_CONFIGURED", False)

        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1")
            db_ok = True
        except Exception as exc:
            logger.warning("Database health check failed: %s", exc)
            db_ok = False

        translation_configured = bool(
            os.environ.get("GOOGLE_TRANSLATE_API_KEY", "").strip()
        )

        predictor = _get_predictor(settings.ML_ACTIVE_ARCHITECTURE)

        return Response({
            "status": "ok",
            "database": db_vendor,
            "databaseConfigured": db_configured,
            "databaseConnected": db_ok,
            "translationConfigured": translation_configured,
            "mlModelConfigured": predictor.is_ready(),
        })


class ModelStatusView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        arch = settings.ML_ACTIVE_ARCHITECTURE
        predictor = _get_predictor(arch)
        configured = predictor.is_ready()

        labels = getattr(predictor, "class_labels", None)
        if labels is None:
            labels = getattr(predictor, "labels", [])

        return Response({
            "configured": configured,
            "activeArchitecture": arch,
            "modelVersion": getattr(predictor, "model_version", None),
            "schemaVersion": (
                "include50-v1" if arch == "include50" else "v1.0-isl"
            ),
            "supportedClassesCount": len(labels) if configured else 0,
            "message": (
                "INCLUDE-50 Transformer ready."
                if configured and arch == "include50"
                else "Trained ISL model ready for inference."
                if configured
                else "Model is not configured or weights are unavailable."
            ),
        })


class PredictSequenceView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        requested_arch = request.data.get("architecture", "bilstm")

        if requested_arch == "include50":
            serializer = INCLUDE50SequenceSerializer(data=request.data)
        else:
            serializer = LandmarkSequenceSerializer(data=request.data)

        serializer.is_valid(raise_exception=True)

        sequence = serializer.validated_data["sequence"]
        arch = serializer.validated_data["architecture"]
        target_language = serializer.validated_data.get(
            "targetLanguage", "en"
        )

        predictor = _get_predictor(arch)

        if not predictor.is_ready():
            return Response({
                "status": "model_not_configured",
                "predictedGloss": None,
                "englishMeaning": None,
                "confidence": None,
                "modelArchitecture": arch,
                "modelVersion": None,
                "schemaVersion": (
                    "include50-v1" if arch == "include50" else "v1.0-isl"
                ),
                "latencyMs": None,
                "message": "Model is not configured or weights are unavailable.",
            }, status=status.HTTP_200_OK)

        try:
            prediction = predictor.predict(sequence)

            # Normalize INCLUDE-50 and existing predictor outputs.
            gloss = (
                prediction.get("label")
                or prediction.get("predictedGloss")
            )

            meaning = gloss

            if gloss:
                try:
                    vocab = ISLVocabulary.objects.filter(
                        isl_gloss__iexact=gloss
                    ).first()

                    if vocab:
                        meaning = vocab.english_meaning

                except Exception as exc:
                    logger.warning(
                        "Optional vocabulary lookup skipped: %s", exc
                    )

            prediction_status = prediction.get("status", "recognized")

            result_payload = {
                "status": prediction_status,
                "predictedGloss": gloss,
                "englishMeaning": (
                    meaning if prediction_status == "recognized" else None
                ),
                "confidence": prediction.get("confidence"),
                "modelArchitecture": arch,
                "modelVersion": getattr(
                    predictor, "model_version", None
                ) or prediction.get("model"),
                "schemaVersion": (
                    "include50-v1" if arch == "include50" else "v1.0-isl"
                ),
                "latencyMs": (
                    prediction.get("latencyMs")
                    or prediction.get("latency_ms")
                ),
                "message": prediction.get("message", ""),
            }

            if request.user and request.user.is_authenticated:
                try:
                    RecognitionHistory.objects.create(
                        user=request.user,
                        predicted_gloss=gloss or "UNKNOWN",
                        english_meaning=(
                            result_payload["englishMeaning"] or ""
                        ),
                        target_language=target_language,
                        translated_text="",
                        confidence=prediction.get("confidence"),
                        model_architecture=arch,
                        is_unknown=(prediction_status != "recognized"),
                    )
                except Exception as exc:
                    logger.warning(
                        "Optional history write skipped: %s", exc
                    )

            return Response(
                result_payload,
                status=status.HTTP_200_OK
            )

        except Exception as exc:
            logger.exception("Prediction failed: %s", exc)

            return Response({
                "status": "prediction_error",
                "predictedGloss": None,
                "englishMeaning": None,
                "confidence": None,
                "modelArchitecture": arch,
                "message": "Prediction failed. Check backend logs.",
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class AdminModelReportView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        report_path = Path(settings.ML_MODEL_DIR) / "comparison_report.json"

        if report_path.exists():
            try:
                with open(report_path, "r", encoding="utf-8") as fh:
                    return Response(json.load(fh))
            except Exception as exc:
                logger.warning(
                    "Failed reading model comparison report: %s", exc
                )

        try:
            db_versions = ModelVersion.objects.all()

            if not db_versions.exists():
                return Response({
                    "models": [],
                    "bestModelNotes": ""
                })

            models_data = [
                {
                    "architecture": mv.architecture,
                    "displayName": mv.get_architecture_display(),
                    "trained": True,
                    "trainAccuracy": mv.train_accuracy,
                    "valAccuracy": mv.val_accuracy,
                    "testAccuracy": mv.test_accuracy,
                    "precision": mv.precision,
                    "recall": mv.recall,
                    "macroF1": mv.macro_f1,
                    "modelSizeMb": mv.model_size_mb,
                    "inferenceLatencyMs": mv.inference_latency_ms,
                    "unknownRejectionRate": mv.unknown_rejection_rate,
                }
                for mv in db_versions
            ]

            return Response({
                "models": models_data,
                "bestModelNotes": ""
            })

        except Exception as exc:
            logger.warning(
                "Database unavailable while loading model report: %s",
                exc
            )

            return Response(
                {
                    "detail": (
                        "Database is unavailable or migrations "
                        "have not been applied."
                    )
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
