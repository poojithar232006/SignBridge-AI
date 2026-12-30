import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="RecognitionHistory",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("predicted_gloss", models.CharField(max_length=120)),
                ("english_meaning", models.CharField(blank=True, max_length=255)),
                ("target_language", models.CharField(default="en", max_length=16)),
                ("translated_text", models.TextField(blank=True)),
                ("confidence", models.FloatField(blank=True, null=True)),
                ("model_architecture", models.CharField(default="bilstm", max_length=32)),
                ("is_unknown", models.BooleanField(default=False)),
                ("created_at", models.DateTimeField(auto_now_add=True, db_index=True)),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="recognition_history", to=settings.AUTH_USER_MODEL)),
            ],
            options={"db_table": "sb_recognition_history", "ordering": ["-created_at"]},
        ),
        migrations.CreateModel(
            name="UserFeedback",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("predicted_gloss", models.CharField(blank=True, max_length=120)),
                ("rating", models.PositiveSmallIntegerField()),
                ("comment", models.TextField(blank=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="feedback_entries", to=settings.AUTH_USER_MODEL)),
            ],
            options={"db_table": "sb_user_feedback", "ordering": ["-created_at"]},
        ),
        migrations.CreateModel(
            name="LearningProgress",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("sign_id", models.CharField(max_length=40)),
                ("practice_count", models.PositiveIntegerField(default=1)),
                ("last_practiced_at", models.DateTimeField(auto_now=True)),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="learning_progress", to=settings.AUTH_USER_MODEL)),
            ],
            options={"db_table": "sb_learning_progress", "unique_together": {("user", "sign_id")}},
        ),
    ]
