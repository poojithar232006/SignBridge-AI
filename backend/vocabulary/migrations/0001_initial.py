import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = []

    operations = [
        migrations.CreateModel(
            name="DatasetMetadata",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("slug", models.SlugField(max_length=80, unique=True)),
                ("name", models.CharField(max_length=200)),
                ("source_url", models.URLField()),
                ("reference_url", models.URLField(blank=True)),
                ("access_type", models.CharField(choices=[("open_research", "Open Research"), ("restricted_research_request", "Restricted Research Request")], max_length=40)),
                ("documented_sign_count", models.PositiveIntegerField(default=0)),
                ("documented_video_count", models.PositiveIntegerField(blank=True, null=True)),
                ("documented_signer_count", models.PositiveIntegerField(blank=True, null=True)),
                ("status", models.CharField(choices=[("configured_locally", "Configured Locally"), ("awaiting_local_download", "Awaiting Local Download"), ("restricted_access_required", "Restricted Access Required")], default="awaiting_local_download", max_length=40)),
                ("local_path", models.CharField(blank=True, max_length=500)),
                ("notes", models.TextField(blank=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={"db_table": "sb_dataset_metadata", "ordering": ["name"]},
        ),
        migrations.CreateModel(
            name="SignCategory",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=100, unique=True)),
                ("description", models.TextField(blank=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
            ],
            options={"db_table": "sb_sign_categories", "ordering": ["name"]},
        ),
        migrations.CreateModel(
            name="ISLVocabulary",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("sign_id", models.CharField(db_index=True, max_length=40, unique=True)),
                ("isl_gloss", models.CharField(db_index=True, max_length=120)),
                ("english_meaning", models.CharField(db_index=True, max_length=200)),
                ("language_mappings", models.JSONField(default=dict)),
                ("verified_video_path", models.CharField(blank=True, max_length=500, null=True)),
                ("image_path", models.CharField(blank=True, max_length=500, null=True)),
                ("annotation_source", models.CharField(max_length=255)),
                ("verification_status", models.CharField(choices=[("verified_metadata", "Verified Metadata"), ("verified_with_video", "Verified With Video"), ("pending_review", "Pending Review")], default="verified_metadata", max_length=32)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("category", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="signs", to="vocabulary.signcategory")),
                ("dataset", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="vocabulary_entries", to="vocabulary.datasetmetadata")),
            ],
            options={"db_table": "sb_isl_vocabulary", "ordering": ["isl_gloss"]},
        ),
        migrations.AddIndex(
            model_name="islvocabulary",
            index=models.Index(fields=["isl_gloss"], name="sb_isl_voca_isl_glo_idx"),
        ),
        migrations.AddIndex(
            model_name="islvocabulary",
            index=models.Index(fields=["english_meaning"], name="sb_isl_voca_english_idx"),
        ),
    ]
