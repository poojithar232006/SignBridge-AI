from django.contrib import admin
from .models import ModelVersion


@admin.register(ModelVersion)
class ModelVersionAdmin(admin.ModelAdmin):
    list_display = (
        "architecture",
        "version",
        "test_accuracy",
        "macro_f1",
        "is_active",
        "trained_at",
    )
    list_filter = ("architecture", "is_active")
