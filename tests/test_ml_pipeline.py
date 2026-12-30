import tempfile
from pathlib import Path
import unittest
import numpy as np

from ml.feature_extraction.schema import (
    FEATURES_PER_FRAME,
    SEQUENCE_FRAME_COUNT,
    normalize_frame_landmarks,
    resample_sequence_to_30,
    validate_sequence_tensor,
)
from ml.inference.predictor import ISLSequencePredictor


class MLPipelineTests(unittest.TestCase):
    def test_feature_dimensions_and_resampling(self):
        left = [(0.1 * i, 0.2, 0.0) for i in range(21)]
        right = [(0.5, 0.1 * i, 0.0) for i in range(21)]
        pose = [(0.4, 0.4, 0.0) for _ in range(12)]
        frame = normalize_frame_landmarks(left, right, pose)
        self.assertEqual(len(frame), FEATURES_PER_FRAME)

        short_seq = np.asarray([frame for _ in range(12)], dtype=np.float32)
        resampled = resample_sequence_to_30(short_seq)
        self.assertEqual(resampled.shape, (SEQUENCE_FRAME_COUNT, FEATURES_PER_FRAME))

        validated = validate_sequence_tensor(resampled)
        self.assertEqual(validated.shape, (30, 162))

    def test_invalid_sequence_shape_raises(self):
        with self.assertRaises(ValueError):
            validate_sequence_tensor(np.zeros((10, 162), dtype=np.float32))

    def test_predictor_reports_unconfigured_honestly(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            predictor = ISLSequencePredictor(Path(tmpdir), architecture="bilstm")
            self.assertFalse(predictor.is_ready())
            res = predictor.predict([[0.0] * 162 for _ in range(30)])
            self.assertEqual(res["status"], "model_not_configured")
            self.assertIsNone(res["predictedGloss"])

    def test_all_three_keras_architectures_build_when_tf_installed(self):
        try:
            from ml.models.bilstm.model import build_bilstm_model
            from ml.models.cnn_lstm.model import build_cnn_lstm_model
            from ml.models.gru.model import build_gru_model
        except ImportError:
            self.skipTest("TensorFlow not installed in this container.")

        sample = np.random.randn(2, 30, 162).astype(np.float32)
        for builder in (build_bilstm_model, build_cnn_lstm_model, build_gru_model):
            model = builder(num_classes=5)
            out = model.predict(sample, verbose=0)
            self.assertEqual(out.shape, (2, 5))


if __name__ == "__main__":
    unittest.main()
