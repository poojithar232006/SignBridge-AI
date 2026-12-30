"""
Authentic Indian Sign Language Dataset Management & Validation Module.

Supports:
- Dataset import and manifest validation
- Video readability checking via OpenCV
- Metadata extraction & label verification
- Missing, duplicate (SHA-256), and corrupted file detection
- Class distribution analysis
- Signer-independent dataset splitting (preventing train/test leakage)
- Dataset version tracking
"""

from collections import Counter
from dataclasses import asdict, dataclass
import hashlib
import json
from pathlib import Path
from typing import Dict, List, Optional, Tuple
import cv2
from sklearn.model_selection import GroupShuffleSplit


DOCUMENTED_DATASETS = {
    "include": {
        "name": "INCLUDE — Indian Sign Language Dataset",
        "url": "https://zenodo.org/record/4010759",
        "repo": "https://github.com/AI4Bharat/INCLUDE",
        "expected_classes": 263,
        "expected_videos": 4287,
        "expected_signers": 7,
        "restricted": False,
    },
    "fdmse_isl": {
        "name": "FDMSE-ISL",
        "url": "https://cs.rkmvu.ac.in/~isl/dataset.html",
        "expected_classes": 2002,
        "expected_videos": 40033,
        "expected_signers": 20,
        "restricted": True,
    },
    "isl_fingerspelling": {
        "name": "Continuous ISL Fingerspelling Dataset",
        "url": "https://huggingface.co/datasets/kirandevraj/ISL-Fingerspelling",
        "repo": "https://kirandevraj.github.io/ISL-Fingerspelling/",
        "restricted": False,
    },
}


@dataclass
class VideoSampleRecord:
    file_path: str
    label: str
    signer_id: str
    frame_count: int
    fps: float
    sha256: str


@dataclass
class DatasetValidationReport:
    dataset_root: str
    dataset_version: str
    total_files_scanned: int
    valid_samples: int
    missing_files: List[str]
    corrupted_files: List[str]
    duplicate_files: List[str]
    class_distribution: Dict[str, int]
    unique_signers: List[str]


def compute_sha256(file_path: Path, chunk_size: int = 65536) -> str:
    digest = hashlib.sha256()
    with open(file_path, "rb") as fh:
        while True:
            chunk = fh.read(chunk_size)
            if not chunk:
                break
            digest.update(chunk)
    return digest.hexdigest()


def inspect_video_file(file_path: Path) -> Tuple[bool, int, float]:
    cap = cv2.VideoCapture(str(file_path))
    if not cap.isOpened():
        return False, 0, 0.0
    frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    fps = float(cap.get(cv2.CAP_PROP_FPS) or 0.0)
    ok, _ = cap.read()
    cap.release()
    return bool(ok and frame_count > 0), frame_count, fps


def validate_dataset_directory(
    dataset_root: Path,
    manifest_records: Optional[List[Dict[str, str]]] = None,
    dataset_version: str = "1.0",
) -> Tuple[List[VideoSampleRecord], DatasetValidationReport]:
    """
    Validates a local ISL dataset directory (<root>/<label>/<video.mp4>) or an
    explicit manifest list containing `file_path`, `label`, and `signer_id`.
    """
    if not dataset_root.exists():
        raise FileNotFoundError(
            f"Dataset directory not found at {dataset_root}. Download the authorized ISL dataset locally first."
        )

    valid_samples: List[VideoSampleRecord] = []
    missing_files: List[str] = []
    corrupted_files: List[str] = []
    duplicate_files: List[str] = []
    seen_hashes: Dict[str, str] = {}

    if manifest_records is None:
        candidates = []
        for ext in ("*.mp4", "*.avi", "*.mov", "*.mkv"):
            for path in sorted(dataset_root.rglob(ext)):
                label = path.parent.name
                # Infer signer_id from filename prefix if formatted like signer01_hello.mp4
                stem_parts = path.stem.split("_")
                signer = stem_parts[0] if len(stem_parts) > 1 else path.stem
                candidates.append(
                    {"file_path": str(path), "label": label, "signer_id": signer}
                )
    else:
        candidates = manifest_records

    for item in candidates:
        path = Path(item["file_path"])
        if not path.is_absolute():
            path = dataset_root / path

        if not path.exists():
            missing_files.append(str(path))
            continue

        file_hash = compute_sha256(path)
        if file_hash in seen_hashes:
            duplicate_files.append(f"{path} (duplicate of {seen_hashes[file_hash]})")
            continue
        seen_hashes[file_hash] = str(path)

        is_ok, frame_count, fps = inspect_video_file(path)
        if not is_ok:
            corrupted_files.append(str(path))
            continue

        valid_samples.append(
            VideoSampleRecord(
                file_path=str(path),
                label=item["label"].strip(),
                signer_id=item.get("signer_id", "unknown").strip(),
                frame_count=frame_count,
                fps=fps,
                sha256=file_hash,
            )
        )

    class_dist = dict(Counter(s.label for s in valid_samples))
    unique_signers = sorted({s.signer_id for s in valid_samples})

    report = DatasetValidationReport(
        dataset_root=str(dataset_root),
        dataset_version=dataset_version,
        total_files_scanned=len(candidates),
        valid_samples=len(valid_samples),
        missing_files=missing_files,
        corrupted_files=corrupted_files,
        duplicate_files=duplicate_files,
        class_distribution=class_dist,
        unique_signers=unique_signers,
    )
    return valid_samples, report


def signer_independent_split(
    samples: List[VideoSampleRecord],
    test_size: float = 0.2,
    val_size: float = 0.15,
    random_state: int = 42,
) -> Dict[str, List[VideoSampleRecord]]:
    """
    Splits samples by signer_id using GroupShuffleSplit so recordings from the same
    signer never leak between training, validation, and test sets.
    """
    if len(samples) < 3:
        raise ValueError("At least 3 validated samples are required to create splits.")

    groups = [s.signer_id for s in samples]
    unique_groups = set(groups)
    if len(unique_groups) < 3:
        raise ValueError(
            "At least 3 distinct signers are required for signer-independent train/val/test splitting."
        )

    splitter = GroupShuffleSplit(n_splits=1, test_size=test_size, random_state=random_state)
    train_val_idx, test_idx = next(splitter.split(samples, groups=groups))

    train_val = [samples[i] for i in train_val_idx]
    test_split = [samples[i] for i in test_idx]

    tv_groups = [s.signer_id for s in train_val]
    val_splitter = GroupShuffleSplit(
        n_splits=1,
        test_size=val_size / (1.0 - test_size),
        random_state=random_state,
    )
    train_idx, val_idx = next(val_splitter.split(train_val, groups=tv_groups))

    return {
        "train": [train_val[i] for i in train_idx],
        "val": [train_val[i] for i in val_idx],
        "test": test_split,
    }


def save_validation_report(report: DatasetValidationReport, output_path: Path) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with open(output_path, "w", encoding="utf-8") as fh:
        json.dump(asdict(report), fh, indent=2)
