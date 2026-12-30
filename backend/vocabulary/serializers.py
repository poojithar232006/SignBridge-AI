from rest_framework import serializers
from .models import DatasetMetadata, ISLVocabulary, SignCategory


class SignCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = SignCategory
        fields = ("id", "name", "description")


class DatasetMetadataSerializer(serializers.ModelSerializer):
    id = serializers.CharField(source="slug", read_only=True)
    sourceUrl = serializers.URLField(source="source_url")
    referenceUrl = serializers.URLField(source="reference_url")
    accessType = serializers.CharField(source="access_type")
    documentedSignCount = serializers.IntegerField(source="documented_sign_count")
    documentedVideoCount = serializers.IntegerField(
        source="documented_video_count", allow_null=True
    )
    documentedSignerCount = serializers.IntegerField(
        source="documented_signer_count", allow_null=True
    )

    class Meta:
        model = DatasetMetadata
        fields = (
            "id",
            "name",
            "sourceUrl",
            "referenceUrl",
            "accessType",
            "documentedSignCount",
            "documentedVideoCount",
            "documentedSignerCount",
            "status",
            "notes",
        )


class ISLVocabularySerializer(serializers.ModelSerializer):
    signId = serializers.CharField(source="sign_id")
    islGloss = serializers.CharField(source="isl_gloss")
    englishMeaning = serializers.CharField(source="english_meaning")
    category = serializers.CharField(source="category.name", read_only=True)
    languageMappings = serializers.JSONField(source="language_mappings")
    verifiedVideoPath = serializers.CharField(
        source="verified_video_path", allow_null=True, required=False
    )
    imagePath = serializers.CharField(
        source="image_path", allow_null=True, required=False
    )
    annotationSource = serializers.CharField(source="annotation_source")
    verificationStatus = serializers.CharField(source="verification_status")
    datasetName = serializers.SerializerMethodField()

    class Meta:
        model = ISLVocabulary
        fields = (
            "id",
            "signId",
            "islGloss",
            "englishMeaning",
            "category",
            "languageMappings",
            "verifiedVideoPath",
            "imagePath",
            "annotationSource",
            "verificationStatus",
            "datasetName",
        )

    def get_datasetName(self, obj) -> str:
        return obj.dataset.name if obj.dataset else "INCLUDE"
