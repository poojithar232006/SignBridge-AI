"""
Dataset Preprocessing Pipeline:
Extracts (30, 162) MediaPipe sequences per validated video and saves
signer-independent train/val/test splits into `.npz` archives.
"""

import argparse
import json
from pathlib import Path
from typing import Dict, List
import numpy as np
from ml.data.dataset_manager import (
    VideoSampleRecord,
    save_validation_report,
    signer_independent_split,
    validate_dataset_directory,
)
from ml.feature_extraction.extract_landmarks import extract_landmarks_from_video
from ml.feature_extraction.schema import FEATURE_SCHEMA_VERSION


def augment_sequence(seq: np.ndarray, rng: np.random.Generator) -> np.ndarray:
    """Applies subtle Gaussian landmark jitter on training sequences only."""
    noise = rng.normal(0.0, 0.004, size=seq.shape).astype(np.float32)
    mask = (seq != 0.0).astype(np.float32)
    return seq + noise * mask


def encode_split(
    records: List[VideoSampleRecord],
    label_to_idx: Dict[str, int],
    augment: bool = False,
) -> tuple[np.ndarray, np.ndarray]:
    x_list = []
    y_list = []
    rng = np.random.default_rng(42)

    for rec in records:
        seq = extract_landmarks_from_video(Path(rec.file_path))
        x_list.append(seq)
        y_list.append(label_to_idx[rec.label])

        if augment:
            x_list.append(augment_sequence(seq, rng))
            y_list.append(label_to_idx[rec.label])

    return np.asarray(x_list, dtype=np.float32), np.asarray(y_list, dtype=np.int64)


def run_preprocessing(dataset_root: Path, output_dir: Path, dataset_version: str = "1.0") -> None:
    samples, report = validate_dataset_directory(
        dataset_root=dataset_root, dataset_version=dataset_version
    )
    output_dir.mkdir(parents=True, exist_ok=True)
    save_validation_report(report, output_dir / "dataset_validation_report.json")

    splits = signer_independent_split(samples)
    labels = sorted({s.label for s in samples})
    label_to_idx = {label: idx for idx, label in enumerate(labels)}

    x_train, y_train = encode_split(splits["train"], label_to_idx, augment=True)
    x_val, y_val = encode_split(splits["val"], label_to_idx, augment=False)
    x_test, y_test = encode_split(splits["test"], label_to_idx, augment=False)

    np.savez_compressed(
        output_dir / "isl_sequences.npz",
        x_train=x_train,
        y_train=y_train,
        x_val=x_val,
        y_val=y_val,
        x_test=x_test,
        y_test=y_test,
    )

    with open(output_dir / "labels.json", "w", encoding="utf-8") as fh:
        json.dump(
            {
                "schema_version": FEATURE_SCHEMA_VERSION,
                "dataset_version": dataset_version,
                "labels": labels,
            },
            fh,
            indent=2,
        )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Preprocess ISL dataset into 30-frame sequences.")
    parser.add_argument("--dataset-root", type=Path, required=True)
    parser.add_argument("--output-dir", type=Path, default=Path("ml/artifacts"))
    parser.add_argument("--version", type=str, default="1.0")
    args = parser.parse_args()
    run_preprocessing(args.dataset_root, args.output_dir, args.version)
