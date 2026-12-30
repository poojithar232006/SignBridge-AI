from django.contrib import admin
from .models import DatasetMetadata, ISLVocabulary, SignCategory


@admin.register(SignCategory)
class SignCategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "created_at")


@admin.register(DatasetMetadata)
class DatasetMetadataAdmin(admin.ModelAdmin):
    list_display = ("name", "access_type", "documented_sign_count", "status")
    list_filter = ("access_type", "status")


@admin.register(ISLVocabulary)
class ISLVocabularyAdmin(admin.ModelAdmin):
    list_display = (
        "sign_id",
        "isl_gloss",
        "english_meaning",
        "category",
        "verification_status",
    )
    list_filter = ("category", "verification_status")
    search_fields = ("sign_id", "isl_gloss", "english_meaning")
