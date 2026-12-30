from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = []

    operations = [
        migrations.CreateModel(
            name="ModelVersion",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("architecture", models.CharField(choices=[("bilstm", "BiLSTM (Primary Proposed)"), ("cnn_lstm", "CNN-LSTM"), ("gru", "GRU")], db_index=True, max_length=32)),
                ("version", models.CharField(max_length=40)),
                ("schema_version", models.CharField(default="v1.0-isl", max_length=40)),
                ("checkpoint_path", models.CharField(blank=True, max_length=500)),
                ("train_accuracy", models.FloatField(blank=True, null=True)),
                ("val_accuracy", models.FloatField(blank=True, null=True)),
                ("test_accuracy", models.FloatField(blank=True, null=True)),
                ("precision", models.FloatField(blank=True, null=True)),
                ("recall", models.FloatField(blank=True, null=True)),
                ("macro_f1", models.FloatField(blank=True, null=True)),
                ("model_size_mb", models.FloatField(blank=True, null=True)),
                ("inference_latency_ms", models.FloatField(blank=True, null=True)),
                ("unknown_rejection_rate", models.FloatField(blank=True, null=True)),
                ("confusion_matrix_json", models.JSONField(blank=True, default=dict)),
                ("is_active", models.BooleanField(default=False)),
                ("trained_at", models.DateTimeField(auto_now_add=True)),
            ],
            options={"db_table": "sb_model_versions", "ordering": ["-trained_at"]},
        ),
    ]
