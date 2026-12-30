from django.db import models


class ModelVersion(models.Model):
    ARCHITECTURE_CHOICES = [
        ("bilstm", "BiLSTM (Primary Proposed)"),
        ("cnn_lstm", "CNN-LSTM"),
        ("gru", "GRU"),
    ]

    architecture = models.CharField(
        max_length=32, choices=ARCHITECTURE_CHOICES, db_index=True
    )
    version = models.CharField(max_length=40)
    schema_version = models.CharField(max_length=40, default="v1.0-isl")
    checkpoint_path = models.CharField(max_length=500, blank=True)
    train_accuracy = models.FloatField(null=True, blank=True)
    val_accuracy = models.FloatField(null=True, blank=True)
    test_accuracy = models.FloatField(null=True, blank=True)
    precision = models.FloatField(null=True, blank=True)
    recall = models.FloatField(null=True, blank=True)
    macro_f1 = models.FloatField(null=True, blank=True)
    model_size_mb = models.FloatField(null=True, blank=True)
    inference_latency_ms = models.FloatField(null=True, blank=True)
    unknown_rejection_rate = models.FloatField(null=True, blank=True)
    confusion_matrix_json = models.JSONField(default=dict, blank=True)
    is_active = models.BooleanField(default=False)
    trained_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "sb_model_versions"
        ordering = ["-trained_at"]

    def __str__(self) -> str:
        return f"{self.architecture} v{self.version}"
