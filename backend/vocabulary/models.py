from django.db import models


class SignCategory(models.Model):
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "sb_sign_categories"
        ordering = ["name"]

    def __str__(self) -> str:
        return self.name


class DatasetMetadata(models.Model):
    ACCESS_CHOICES = [
        ("open_research", "Open Research"),
        ("restricted_research_request", "Restricted Research Request"),
    ]
    STATUS_CHOICES = [
        ("configured_locally", "Configured Locally"),
        ("awaiting_local_download", "Awaiting Local Download"),
        ("restricted_access_required", "Restricted Access Required"),
    ]

    slug = models.SlugField(max_length=80, unique=True)
    name = models.CharField(max_length=200)
    source_url = models.URLField()
    reference_url = models.URLField(blank=True)
    access_type = models.CharField(max_length=40, choices=ACCESS_CHOICES)
    documented_sign_count = models.PositiveIntegerField(default=0)
    documented_video_count = models.PositiveIntegerField(null=True, blank=True)
    documented_signer_count = models.PositiveIntegerField(null=True, blank=True)
    status = models.CharField(
        max_length=40, choices=STATUS_CHOICES, default="awaiting_local_download"
    )
    local_path = models.CharField(max_length=500, blank=True)
    notes = models.TextField(blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "sb_dataset_metadata"
        ordering = ["name"]

    def __str__(self) -> str:
        return self.name


class ISLVocabulary(models.Model):
    VERIFICATION_CHOICES = [
        ("verified_metadata", "Verified Metadata"),
        ("verified_with_video", "Verified With Video"),
        ("pending_review", "Pending Review"),
    ]

    sign_id = models.CharField(max_length=40, unique=True, db_index=True)
    isl_gloss = models.CharField(max_length=120, db_index=True)
    english_meaning = models.CharField(max_length=200, db_index=True)
    category = models.ForeignKey(
        SignCategory, on_delete=models.PROTECT, related_name="signs"
    )
    language_mappings = models.JSONField(default=dict)
    verified_video_path = models.CharField(max_length=500, blank=True, null=True)
    image_path = models.CharField(max_length=500, blank=True, null=True)
    annotation_source = models.CharField(max_length=255)
    verification_status = models.CharField(
        max_length=32,
        choices=VERIFICATION_CHOICES,
        default="verified_metadata",
    )
    dataset = models.ForeignKey(
        DatasetMetadata,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="vocabulary_entries",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "sb_isl_vocabulary"
        ordering = ["isl_gloss"]
        indexes = [
            models.Index(fields=["isl_gloss"]),
            models.Index(fields=["english_meaning"]),
        ]

    def __str__(self) -> str:
        return f"{self.sign_id}: {self.isl_gloss}"
