# Model Training & Comparison Guide

## Feature Schema (`v1.0-isl`)
- Sequence length: **30 frames**
- Features per frame: **162 floats** (`left_hand=63`, `right_hand=63`, `upper_body_pose=36`)
- Browser (`src/utils/mediapipeExtractor.ts`) and Python (`ml/feature_extraction/schema.py`) implement identical normalization math.

## Architectures Implemented (TensorFlow / Keras)
1. **BiLSTM (`ml/models/bilstm/model.py`)** — Primary proposed architecture using two Bidirectional LSTM layers with LayerNormalization and Dropout.
2. **CNN-LSTM (`ml/models/cnn_lstm/model.py`)** — Comparison architecture using 1D temporal convolutions + MaxPooling followed by LSTM.
3. **GRU (`ml/models/gru/model.py`)** — Comparison architecture using stacked GRU layers.

## Running Training & Fair Evaluation
```powershell
python -m ml.preprocessing.preprocess --dataset-root ml/datasets/INCLUDE --output-dir ml/artifacts
python -m ml.training.train --architecture all --artifacts-dir ml/artifacts --epochs 60
python -m ml.evaluation.evaluate --artifacts-dir ml/artifacts --threshold 0.65
```

`evaluate.py` writes `ml/artifacts/comparison_report.json` with independent test accuracy, macro precision/recall/F1, per-class F1, confusion matrices, model size (MB), inference latency (ms), and unknown-sign rejection rates. Which model performs best is determined strictly by the experimental output.
