"""
Fair Model Evaluation & Comparison Script (BiLSTM vs CNN-LSTM vs GRU).
Computes independent test accuracy, precision, recall, macro F1, per-class F1,
confusion matrix, model size, inference latency, and unknown-sign rejection rate.
"""

import argparse
import json
from pathlib import Path
import time
import numpy as np
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
import tensorflow as tf

DISPLAY_NAMES = {
    "bilstm": "BiLSTM (Proposed)",
    "cnn_lstm": "CNN-LSTM",
    "gru": "GRU",
}


def evaluate_models(artifacts_dir: Path, confidence_threshold: float = 0.65) -> dict:
    npz_path = artifacts_dir / "isl_sequences.npz"
    labels_path = artifacts_dir / "labels.json"
    if not npz_path.exists() or not labels_path.exists():
        raise FileNotFoundError(
            "Preprocessed dataset archive not found. Train models first."
        )

    data = np.load(npz_path)
    x_test, y_test = data["x_test"], data["y_test"]

    with open(labels_path, "r", encoding="utf-8") as fh:
        labels = json.load(fh)["labels"]

    results = []
    for arch in ("bilstm", "cnn_lstm", "gru"):
        model_path = artifacts_dir / f"{arch}_best.keras"
        if not model_path.exists():
            continue

        model = tf.keras.models.load_model(model_path)
        train_summary_path = artifacts_dir / f"{arch}_train_summary.json"
        train_acc = None
        val_acc = None
        if train_summary_path.exists():
            with open(train_summary_path, "r", encoding="utf-8") as fh:
                ts = json.load(fh)
                train_acc = ts.get("trainAccuracy")
                val_acc = ts.get("valAccuracy")

        # Measure per-sample inference latency
        latencies = []
        probs_list = []
        for idx in range(len(x_test)):
            sample = np.expand_dims(x_test[idx], axis=0)
            t0 = time.perf_counter()
            probs = model.predict(sample, verbose=0)[0]
            latencies.append((time.perf_counter() - t0) * 1000.0)
            probs_list.append(probs)

        probs_arr = np.asarray(probs_list)
        y_pred = np.argmax(probs_arr, axis=1)
        max_conf = np.max(probs_arr, axis=1)

        # Synthetic out-of-distribution zero/noise sequences to test unknown-sign rejection
        rng = np.random.default_rng(7)
        unknown_samples = rng.normal(0.0, 0.25, size=(min(50, len(x_test)), *x_test.shape[1:])).astype(np.float32)
        unknown_probs = model.predict(unknown_samples, verbose=0)
        unknown_rejected = float(np.mean(np.max(unknown_probs, axis=1) < confidence_threshold))

        per_class_f1 = f1_score(y_test, y_pred, average=None, zero_division=0).tolist()
        cm = confusion_matrix(y_test, y_pred).tolist()
        model_size_mb = model_path.stat().st_size / (1024.0 * 1024.0)

        results.append(
            {
                "architecture": arch,
                "displayName": DISPLAY_NAMES[arch],
                "trained": True,
                "trainAccuracy": train_acc,
                "valAccuracy": val_acc,
                "testAccuracy": float(accuracy_score(y_test, y_pred)),
                "precision": float(precision_score(y_test, y_pred, average="macro", zero_division=0)),
                "recall": float(recall_score(y_test, y_pred, average="macro", zero_division=0)),
                "macroF1": float(f1_score(y_test, y_pred, average="macro", zero_division=0)),
                "perClassF1": {
                    labels[i]: float(score) for i, score in enumerate(per_class_f1) if i < len(labels)
                },
                "confusionMatrix": cm,
                "modelSizeMb": float(model_size_mb),
                "inferenceLatencyMs": float(np.mean(latencies)) if latencies else None,
                "unknownRejectionRate": unknown_rejected,
            }
        )

    best_note = ""
    if results:
        best = max(results, key=lambda r: (r["macroF1"] or 0.0, r["testAccuracy"] or 0.0))
        best_note = (
            f"Highest experimental Macro F1 on independent test split: "
            f"{best['displayName']} (Macro F1 = {best['macroF1']:.3f}, "
            f"Test Accuracy = {best['testAccuracy'] * 100:.2f}%)."
        )

    report = {"models": results, "bestModelNotes": best_note}
    with open(artifacts_dir / "comparison_report.json", "w", encoding="utf-8") as fh:
        json.dump(report, fh, indent=2)
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Evaluate BiLSTM, CNN-LSTM, and GRU on test split.")
    parser.add_argument("--artifacts-dir", type=Path, default=Path("ml/artifacts"))
    parser.add_argument("--threshold", type=float, default=0.65)
    args = parser.parse_args()
    out = evaluate_models(args.artifacts_dir, args.threshold)
    print(json.dumps(out, indent=2))
