import base64
import io
import os
import requests
from rest_framework import permissions, status
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView
from vocabulary.models import ISLVocabulary

SUPPORTED_LANGUAGES = [
    {"code": "en", "bcp47": "en-IN", "name": "English", "nativeName": "English"},
    {"code": "hi", "bcp47": "hi-IN", "name": "Hindi", "nativeName": "हिन्दी"},
    {"code": "kn", "bcp47": "kn-IN", "name": "Kannada", "nativeName": "ಕನ್ನಡ"},
    {"code": "te", "bcp47": "te-IN", "name": "Telugu", "nativeName": "తెలుగు"},
    {"code": "ta", "bcp47": "ta-IN", "name": "Tamil", "nativeName": "தமிழ்"},
    {"code": "ml", "bcp47": "ml-IN", "name": "Malayalam", "nativeName": "മലയാളം"},
    {"code": "mr", "bcp47": "mr-IN", "name": "Marathi", "nativeName": "मराठी"},
    {"code": "bn", "bcp47": "bn-IN", "name": "Bengali", "nativeName": "বাংলা"},
    {"code": "gu", "bcp47": "gu-IN", "name": "Gujarati", "nativeName": "ગુજરાતી"},
    {"code": "pa", "bcp47": "pa-IN", "name": "Punjabi", "nativeName": "ਪੰਜਾਬੀ"},
]
SUPPORTED_CODES = {item["code"] for item in SUPPORTED_LANGUAGES}


class LanguagesView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response({"languages": SUPPORTED_LANGUAGES})


class TranslateView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        text = (request.data.get("text") or "").strip()
        target_language = (request.data.get("target_language") or "en").strip().lower()
        source_language = (request.data.get("source_language") or "en").strip().lower()

        if not text:
            return Response(
                {"detail": "Text for translation cannot be empty."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if target_language not in SUPPORTED_CODES:
            return Response(
                {"detail": f"Unsupported target language: {target_language}"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if target_language == source_language:
            return Response(
                {
                    "sourceText": text,
                    "targetLanguage": target_language,
                    "translatedText": text,
                    "provider": "passthrough",
                }
            )

        # 1. Check documented ISL vocabulary mapping first to preserve authentic meaning
        try:
            vocab_match = ISLVocabulary.objects.filter(
                english_meaning__iexact=text
            ).first()
        except Exception:
            vocab_match = None

        if vocab_match and isinstance(vocab_match.language_mappings, dict):
            mapped = vocab_match.language_mappings.get(target_language)
            if mapped:
                return Response(
                    {
                        "sourceText": text,
                        "targetLanguage": target_language,
                        "translatedText": mapped,
                        "provider": "verified-isl-mapping",
                    }
                )

        # 2. Server-side Google Cloud Translation API if configured
        api_key = os.environ.get("GOOGLE_TRANSLATE_API_KEY", "").strip()
        if api_key:
            try:
                resp = requests.post(
                    "https://translation.googleapis.com/language/translate/v2",
                    params={"key": api_key},
                    json={
                        "q": text,
                        "source": source_language,
                        "target": target_language,
                        "format": "text",
                    },
                    timeout=8,
                )
                resp.raise_for_status()
                translated = resp.json()["data"]["translations"][0]["translatedText"]
                return Response(
                    {
                        "sourceText": text,
                        "targetLanguage": target_language,
                        "translatedText": translated,
                        "provider": "google-cloud-translation",
                    }
                )
            except Exception as exc:
                return Response(
                    {"detail": f"Google Cloud Translation error: {exc}"},
                    status=status.HTTP_503_SERVICE_UNAVAILABLE,
                )

        # 3. Fallback to open-source deep-translator GoogleTranslator
        try:
            from deep_translator import GoogleTranslator

            translated = GoogleTranslator(
                source=source_language, target=target_language
            ).translate(text)
            return Response(
                {
                    "sourceText": text,
                    "targetLanguage": target_language,
                    "translatedText": translated,
                    "provider": "deep-translator",
                }
            )
        except Exception as exc:
            return Response(
                {"detail": f"Translation service unavailable: {exc}"},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )


class SpeechGenerateView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        text = (request.data.get("text") or "").strip()
        language = (request.data.get("language") or "en").strip().lower()

        if not text:
            return Response(
                {"detail": "Text for speech generation is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if language not in SUPPORTED_CODES:
            return Response(
                {"detail": f"Unsupported language code: {language}"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            from gtts import gTTS

            buffer = io.BytesIO()
            tts = gTTS(text=text, lang=language, slow=False)
            tts.write_to_fp(buffer)
            encoded = base64.b64encode(buffer.getvalue()).decode("ascii")
            return Response(
                {
                    "audioBase64": encoded,
                    "mimeType": "audio/mpeg",
                    "language": language,
                }
            )
        except Exception as exc:
            return Response(
                {"detail": f"Speech generation unavailable: {exc}"},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )


class SpeechTranscribeView(APIView):
    permission_classes = [permissions.AllowAny]
    parser_classes = [MultiPartParser]
    ALLOWED_EXTENSIONS = {".wav", ".mp3", ".webm", ".ogg", ".m4a"}
    MAX_BYTES = 10 * 1024 * 1024

    def post(self, request):
        audio_file = request.FILES.get("audio")
        if not audio_file:
            return Response(
                {"detail": "No audio file uploaded."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        filename = (audio_file.name or "").lower()
        if not any(filename.endswith(ext) for ext in self.ALLOWED_EXTENSIONS):
            return Response(
                {"detail": "Unsupported audio format. Allowed: wav, mp3, webm, ogg, m4a."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if audio_file.size > self.MAX_BYTES:
            return Response(
                {"detail": "Audio file exceeds 10 MB limit."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {
                "detail": (
                    "Server-side STT engine is not configured. Use browser Web SpeechRecognition "
                    "on the Speech-to-Sign page or configure a server STT provider."
                )
            },
            status=status.HTTP_501_NOT_IMPLEMENTED,
        )
