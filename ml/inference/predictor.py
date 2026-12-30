"""
Inference Wrapper for Django Recognition API.
Validates 30x162 feature sequences, applies confidence threshold and unknown-sign
rejection, measures latency, and reports unconfigured state honestly when no
trained checkpoint exists.
"""

import json
from pathlib import Path
import time
from typing import Dict, List, Optional
import numpy as np
from ml.feature_extraction.schema import FEATURE_SCHEMA_VERSION, validate_sequence_tensor


class ISLSequencePredictor:
    def __init__(
        self,
        artifacts_dir: Path,
        architecture: str = "bilstm",
        confidence_threshold: float = 0.65,
    ) -> None:
        self.artifacts_dir = Path(artifacts_dir)
        self.architecture = architecture
        self.confidence_threshold = confidence_threshold
        self.model = None
        self.class_labels: List[str] = []
        self.model_version: Optional[str] = None
        self._load_if_available()

    def _load_if_available(self) -> None:
        model_path = self.artifacts_dir / f"{self.architecture}_best.keras"
        labels_path = self.artifacts_dir / "labels.json"
        if not model_path.exists() or not labels_path.exists():
            return

        import tensorflow as tf

        with open(labels_path, "r", encoding="utf-8") as fh:
            meta = json.load(fh)
        if meta.get("schema_version") != FEATURE_SCHEMA_VERSION:
            raise ValueError("Model label metadata schema mismatch.")

        self.class_labels = meta["labels"]
        self.model_version = meta.get("dataset_version", "1.0")
        self.model = tf.keras.models.load_model(model_path)

    def is_ready(self) -> bool:
        return self.model is not None and len(self.class_labels) > 0

    def predict(self, sequence: List[List[float]]) -> Dict[str, object]:
        if not self.is_ready():
            return {
                "status": "model_not_configured",
                "predictedGloss": None,
                "confidence": None,
                "latencyMs": None,
                "message": "ISL Model Not Configured — Please Complete Dataset Training.",
            }

        tensor = validate_sequence_tensor(np.asarray(sequence, dtype=np.float32))
        # Reject all-zero sequences (no hand detected)
        if float(np.abs(tensor).sum()) < 1e-4:
            return {
                "status": "unknown_sign",
                "predictedGloss": None,
                "confidence": 0.0,
                "latencyMs": 0.0,
                "message": "No hand landmarks detected in sequence.",
            }

        batch = np.expand_dims(tensor, axis=0)
        t0 = time.perf_counter()
        probs = self.model.predict(batch, verbose=0)[0]
        latency_ms = (time.perf_counter() - t0) * 1000.0

        best_idx = int(np.argmax(probs))
        confidence = float(probs[best_idx])

        if confidence < self.confidence_threshold:
            return {
                "status": "low_confidence",
                "predictedGloss": None,
                "confidence": confidence,
                "latencyMs": latency_ms,
                "message": (
                    f"Low prediction confidence ({confidence * 100:.1f}% < "
                    f"{self.confidence_threshold * 100:.0f}% threshold). Sign rejected."
                ),
            }

        return {
            "status": "recognized",
            "predictedGloss": self.class_labels[best_idx],
            "confidence": confidence,
            "latencyMs": latency_ms,
            "message": "Recognized from trained ISL model.",
        }
