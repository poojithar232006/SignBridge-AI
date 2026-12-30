from django.contrib import admin
from .models import LearningProgress, RecognitionHistory, UserFeedback


@admin.register(RecognitionHistory)
class RecognitionHistoryAdmin(admin.ModelAdmin):
    list_display = ("user", "predicted_gloss", "target_language", "confidence", "created_at")
    list_filter = ("target_language", "model_architecture", "is_unknown")


@admin.register(UserFeedback)
class UserFeedbackAdmin(admin.ModelAdmin):
    list_display = ("user", "predicted_gloss", "rating", "created_at")


@admin.register(LearningProgress)
class LearningProgressAdmin(admin.ModelAdmin):
    list_display = ("user", "sign_id", "practice_count", "last_practiced_at")
