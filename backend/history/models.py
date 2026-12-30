from django.conf import settings
from django.db import models


class RecognitionHistory(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="recognition_history",
    )
    predicted_gloss = models.CharField(max_length=120)
    english_meaning = models.CharField(max_length=255, blank=True)
    target_language = models.CharField(max_length=16, default="en")
    translated_text = models.TextField(blank=True)
    confidence = models.FloatField(null=True, blank=True)
    model_architecture = models.CharField(max_length=32, default="bilstm")
    is_unknown = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = "sb_recognition_history"
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.user.username}: {self.predicted_gloss}"


class UserFeedback(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="feedback_entries",
    )
    predicted_gloss = models.CharField(max_length=120, blank=True)
    rating = models.PositiveSmallIntegerField()
    comment = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "sb_user_feedback"
        ordering = ["-created_at"]


class LearningProgress(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="learning_progress",
    )
    sign_id = models.CharField(max_length=40)
    practice_count = models.PositiveIntegerField(default=1)
    last_practiced_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "sb_learning_progress"
        unique_together = ("user", "sign_id")
