from rest_framework import serializers
from .models import LearningProgress, RecognitionHistory, UserFeedback


class RecognitionHistorySerializer(serializers.ModelSerializer):
    predictedGloss = serializers.CharField(source="predicted_gloss")
    englishMeaning = serializers.CharField(source="english_meaning")
    targetLanguage = serializers.CharField(source="target_language")
    translatedText = serializers.CharField(source="translated_text")
    modelArchitecture = serializers.CharField(source="model_architecture")
    isUnknown = serializers.BooleanField(source="is_unknown")
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)

    class Meta:
        model = RecognitionHistory
        fields = (
            "id",
            "predictedGloss",
            "englishMeaning",
            "targetLanguage",
            "translatedText",
            "confidence",
            "modelArchitecture",
            "isUnknown",
            "createdAt",
        )


class UserFeedbackSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)
    predictedGloss = serializers.CharField(
        source="predicted_gloss", required=False, allow_blank=True
    )
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)

    class Meta:
        model = UserFeedback
        fields = ("id", "username", "rating", "comment", "predictedGloss", "createdAt")

    def validate_rating(self, value: int) -> int:
        if value < 1 or value > 5:
            raise serializers.ValidationError("Rating must be between 1 and 5.")
        return value


class LearningProgressSerializer(serializers.ModelSerializer):
    class Meta:
        model = LearningProgress
        fields = ("id", "sign_id", "practice_count", "last_practiced_at")
        read_only_fields = ("id", "practice_count", "last_practiced_at")
