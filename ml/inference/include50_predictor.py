
import json
import sys
import time
from pathlib import Path

import numpy as np
import torch


class INCLUDE50Predictor:
    def __init__(self, project_root=None):
        # Project root: D:\signbridge-ai
        self.project_root = Path(
            project_root or Path(__file__).resolve().parents[2]
        )

        self.include_dir = self.project_root / "include_reference"

        self.checkpoint_path = (
            self.include_dir
            / "include50_no_cnn_transformer_small.pth"
        )

        self.labels_path = (
            self.include_dir
            / "label_maps"
            / "label_map_include50.json"
        )

        self.device = torch.device("cpu")
        self.model = None
        self.labels = []
        self.ready = False

        self._load_model()

    def _load_model(self):
        if not self.checkpoint_path.exists():
            raise FileNotFoundError(
                f"INCLUDE-50 checkpoint not found: {self.checkpoint_path}"
            )

        if not self.labels_path.exists():
            raise FileNotFoundError(
                f"INCLUDE-50 labels not found: {self.labels_path}"
            )

        # Add official INCLUDE repository to Python import path.
        include_path = str(self.include_dir)

        if include_path not in sys.path:
            sys.path.insert(0, include_path)

        from configs import TransformerConfig
        from models.transformer import Transformer

        # Load label map: label -> class index.
        with open(self.labels_path, "r", encoding="utf-8") as file:
            label_map = json.load(file)

        if isinstance(label_map, dict):
            self.labels = sorted(
                label_map.keys(),
                key=lambda label: label_map[label]
            )
        else:
            self.labels = list(label_map)

        if len(self.labels) != 50:
            raise ValueError(
                f"Expected 50 labels, found {len(self.labels)}"
            )

        # Build official Transformer Small architecture.
        config = TransformerConfig(size="small")

        self.model = Transformer(
            config,
            n_classes=50
        )

        # Load pretrained checkpoint.
        checkpoint = torch.load(
            self.checkpoint_path,
            map_location=self.device,
            weights_only=False
        )

        self.model.load_state_dict(checkpoint["model"])

        self.model.to(self.device)
        self.model.eval()

        self.ready = True

    def is_ready(self):
        return self.ready

    def predict(self, sequence):
        if not self.ready:
            raise RuntimeError(
                "INCLUDE-50 model is not loaded."
            )

        features = np.asarray(
            sequence,
            dtype=np.float32
        )

        # Expected input: frames x 134 features.
        if features.ndim != 2:
            raise ValueError(
                "Input must be a 2D array: frames x 134."
            )

        if features.shape[1] != 134:
            raise ValueError(
                f"Expected 134 features per frame, "
                f"received {features.shape[1]}."
            )

        if features.shape[0] < 1:
            raise ValueError(
                "Sequence must contain at least one frame."
            )

        if not np.isfinite(features).all():
            raise ValueError(
                "Sequence contains NaN or infinite values."
            )

        # IMPORTANT:
        # Features must already follow the official INCLUDE-50
        # preprocessing and coordinate ordering.
        # Do not pass the existing 162-feature frontend sequence.

        input_tensor = torch.from_numpy(features)
        input_tensor = input_tensor.unsqueeze(0)
        input_tensor = input_tensor.to(self.device)

        start_time = time.perf_counter()

        with torch.no_grad():
            output = self.model(input_tensor)

            probabilities = torch.softmax(
                output,
                dim=-1
            )[0]

        latency_ms = (
            time.perf_counter() - start_time
        ) * 1000

        class_index = int(
            torch.argmax(probabilities).item()
        )

        confidence = float(
            probabilities[class_index].item()
        )

        predicted_label = self.labels[class_index]

        return {
            "status": "recognized",
            "label": predicted_label,
            "class_index": class_index,
            "confidence": confidence,
            "latency_ms": round(latency_ms, 2),
            "model": "INCLUDE-50 Transformer Small",
        }
