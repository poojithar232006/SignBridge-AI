from django.urls import path
from .views import (
    LanguagesView,
    SpeechGenerateView,
    SpeechTranscribeView,
    TranslateView,
)

urlpatterns = [
    path("languages/", LanguagesView.as_view(), name="supported-languages"),
    path("translation/", TranslateView.as_view(), name="translate-text"),
    path("speech/generate/", SpeechGenerateView.as_view(), name="speech-generate"),
    path("speech/transcribe/", SpeechTranscribeView.as_view(), name="speech-transcribe"),
]
