"""
Training Pipeline for SignBridge AI (BiLSTM, CNN-LSTM, and GRU).
Applies balanced class weights, EarlyStopping, ReduceLROnPlateau, and ModelCheckpoint.
"""

import argparse
import json
from pathlib import Path
import numpy as np
from sklearn.utils.class_weight import compute_class_weight
import tensorflow as tf
from ml.models.bilstm.model import build_bilstm_model
from ml.models.cnn_lstm.model import build_cnn_lstm_model
from ml.models.gru.model import build_gru_model

ARCHITECTURES = {
    "bilstm": build_bilstm_model,
    "cnn_lstm": build_cnn_lstm_model,
    "gru": build_gru_model,
}


def train_architecture(
    architecture: str,
    artifacts_dir: Path,
    epochs: int = 60,
    batch_size: int = 32,
) -> dict:
    npz_path = artifacts_dir / "isl_sequences.npz"
    labels_path = artifacts_dir / "labels.json"
    if not npz_path.exists() or not labels_path.exists():
        raise FileNotFoundError(
            "Preprocessed dataset archive not found. Run ml/preprocessing/preprocess.py first."
        )

    data = np.load(npz_path)
    x_train, y_train = data["x_train"], data["y_train"]
    x_val, y_val = data["x_val"], data["y_val"]

    with open(labels_path, "r", encoding="utf-8") as fh:
        labels_meta = json.load(fh)
    num_classes = len(labels_meta["labels"])

    unique_classes = np.unique(y_train)
    weights = compute_class_weight(
        class_weight="balanced", classes=unique_classes, y=y_train
    )
    class_weight_dict = {int(c): float(w) for c, w in zip(unique_classes, weights)}

    model = ARCHITECTURES[architecture](num_classes=num_classes)
    checkpoint_path = artifacts_dir / f"{architecture}_best.keras"

    callbacks = [
        tf.keras.callbacks.EarlyStopping(
            monitor="val_loss", patience=10, restore_best_weights=True
        ),
        tf.keras.callbacks.ReduceLROnPlateau(
            monitor="val_loss", factor=0.5, patience=4, min_lr=1e-5
        ),
        tf.keras.callbacks.ModelCheckpoint(
            filepath=str(checkpoint_path),
            monitor="val_accuracy",
            save_best_only=True,
        ),
    ]

    history = model.fit(
        x_train,
        y_train,
        validation_data=(x_val, y_val),
        epochs=epochs,
        batch_size=batch_size,
        class_weight=class_weight_dict,
        callbacks=callbacks,
        verbose=2,
    )

    train_acc = float(max(history.history.get("accuracy", [0.0])))
    val_acc = float(max(history.history.get("val_accuracy", [0.0])))

    summary = {
        "architecture": architecture,
        "checkpoint": str(checkpoint_path),
        "trainAccuracy": train_acc,
        "valAccuracy": val_acc,
        "epochsCompleted": len(history.history.get("loss", [])),
    }

    with open(artifacts_dir / f"{architecture}_train_summary.json", "w", encoding="utf-8") as fh:
        json.dump(summary, fh, indent=2)

    return summary


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train ISL recognition models.")
    parser.add_argument(
        "--architecture",
        choices=["bilstm", "cnn_lstm", "gru", "all"],
        default="all",
    )
    parser.add_argument("--artifacts-dir", type=Path, default=Path("ml/artifacts"))
    parser.add_argument("--epochs", type=int, default=60)
    parser.add_argument("--batch-size", type=int, default=32)
    args = parser.parse_args()

    targets = ["bilstm", "cnn_lstm", "gru"] if args.architecture == "all" else [args.architecture]
    for arch in targets:
        result = train_architecture(arch, args.artifacts_dir, args.epochs, args.batch_size)
        print(f"Finished {arch}: {result}")
