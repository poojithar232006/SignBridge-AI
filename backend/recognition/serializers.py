
import math
from rest_framework import serializers


class LandmarkSequenceSerializer(serializers.Serializer):
    """Existing models: 30 frames x 162 features."""

    sequence = serializers.ListField(
        child=serializers.ListField(
            child=serializers.FloatField(),
            min_length=162,
            max_length=162,
        ),
        min_length=30,
        max_length=30,
    )

    schemaVersion = serializers.CharField(default="v1.0-isl")

    architecture = serializers.ChoiceField(
        choices=("bilstm", "cnn_lstm", "gru"),
        default="bilstm",
    )

    targetLanguage = serializers.CharField(
        required=False,
        default="en",
    )

    def validate_schemaVersion(self, value):
        if value != "v1.0-isl":
            raise serializers.ValidationError(
                "Unsupported schema version. Expected v1.0-isl."
            )
        return value

    def validate_sequence(self, value):
        for frame_idx, frame in enumerate(value):
            for coord in frame:
                if not math.isfinite(coord):
                    raise serializers.ValidationError(
                        f"Non-finite coordinate at frame {frame_idx}."
                    )
        return value


class INCLUDE50SequenceSerializer(serializers.Serializer):
    """INCLUDE-50: variable frames x 134 features."""

    sequence = serializers.ListField(
        child=serializers.ListField(
            child=serializers.FloatField(),
            min_length=134,
            max_length=134,
        ),
        min_length=1,
        max_length=256,
    )

    schemaVersion = serializers.CharField(
        default="include50-v1"
    )

    architecture = serializers.ChoiceField(
        choices=("include50",),
        default="include50",
    )

    targetLanguage = serializers.CharField(
        required=False,
        default="en",
    )

    def validate_schemaVersion(self, value):
        if value != "include50-v1":
            raise serializers.ValidationError(
                "Expected schema version include50-v1."
            )
        return value

    def validate_sequence(self, value):
        for frame_idx, frame in enumerate(value):
            for coord in frame:
                if not math.isfinite(coord):
                    raise serializers.ValidationError(
                        f"Non-finite coordinate at frame {frame_idx}."
                    )
        return value
