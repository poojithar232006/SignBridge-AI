"""
Canonical MediaPipe ISL Landmark Schema (v1.0-isl).
Must stay strictly synchronized with `src/utils/mediapipeExtractor.ts` in the React frontend.
"""

from typing import List, Sequence, Tuple
import math
import numpy as np

FEATURE_SCHEMA_VERSION = "v1.0-isl"
SEQUENCE_FRAME_COUNT = 30
FEATURES_PER_FRAME = 162

# 12 upper-body MediaPipe Pose indices * 3 (x, y, z) = 36 features
SELECTED_POSE_INDICES: Tuple[int, ...] = (0, 2, 5, 7, 8, 11, 12, 13, 14, 15, 16, 23)


def normalize_hand_points(points: Sequence[Sequence[float]]) -> List[float]:
    if len(points) != 21:
        return [0.0] * 63

    wrist = points[0]
    middle_mcp = points[9]
    scale = math.sqrt(
        (middle_mcp[0] - wrist[0]) ** 2
        + (middle_mcp[1] - wrist[1]) ** 2
        + (middle_mcp[2] - wrist[2]) ** 2
    ) or 1.0

    flat: List[float] = []
    for pt in points:
        flat.extend(
            [
                (float(pt[0]) - float(wrist[0])) / scale,
                (float(pt[1]) - float(wrist[1])) / scale,
                (float(pt[2]) - float(wrist[2])) / scale,
            ]
        )
    return flat


def normalize_pose_points(points: Sequence[Sequence[float]]) -> List[float]:
    if len(points) != len(SELECTED_POSE_INDICES):
        return [0.0] * (len(SELECTED_POSE_INDICES) * 3)

    # Index 5 -> pose 11 (left shoulder), Index 6 -> pose 12 (right shoulder)
    left_shoulder = points[5]
    right_shoulder = points[6]
    mid_x = (float(left_shoulder[0]) + float(right_shoulder[0])) / 2.0
    mid_y = (float(left_shoulder[1]) + float(right_shoulder[1])) / 2.0
    mid_z = (float(left_shoulder[2]) + float(right_shoulder[2])) / 2.0
    shoulder_span = math.hypot(
        float(left_shoulder[0]) - float(right_shoulder[0]),
        float(left_shoulder[1]) - float(right_shoulder[1]),
    ) or 1.0

    flat: List[float] = []
    for pt in points:
        if pt[0] == 0.0 and pt[1] == 0.0 and pt[2] == 0.0:
            flat.extend([0.0, 0.0, 0.0])
        else:
            flat.extend(
                [
                    (float(pt[0]) - mid_x) / shoulder_span,
                    (float(pt[1]) - mid_y) / shoulder_span,
                    (float(pt[2]) - mid_z) / shoulder_span,
                ]
            )
    return flat


def normalize_frame_landmarks(
    left_hand: Sequence[Sequence[float]],
    right_hand: Sequence[Sequence[float]],
    pose: Sequence[Sequence[float]],
) -> List[float]:
    return (
        normalize_hand_points(left_hand)
        + normalize_hand_points(right_hand)
        + normalize_pose_points(pose)
    )


def resample_sequence_to_30(frames: np.ndarray) -> np.ndarray:
    """Resamples or pads an (N, 162) sequence into (30, 162)."""
    if frames.size == 0:
        return np.zeros((SEQUENCE_FRAME_COUNT, FEATURES_PER_FRAME), dtype=np.float32)

    if frames.ndim != 2 or frames.shape[1] != FEATURES_PER_FRAME:
        raise ValueError(
            f"Expected frame array shape (N, {FEATURES_PER_FRAME}), got {frames.shape}"
        )

    n = frames.shape[0]
    if n == SEQUENCE_FRAME_COUNT:
        return frames.astype(np.float32)

    indices = [
        min(n - 1, round((i * (n - 1)) / (SEQUENCE_FRAME_COUNT - 1)))
        for i in range(SEQUENCE_FRAME_COUNT)
    ]
    return frames[indices].astype(np.float32)


def validate_sequence_tensor(sequence: np.ndarray) -> np.ndarray:
    arr = np.asarray(sequence, dtype=np.float32)
    if arr.shape != (SEQUENCE_FRAME_COUNT, FEATURES_PER_FRAME):
        raise ValueError(
            f"Invalid sequence shape {arr.shape}; expected ({SEQUENCE_FRAME_COUNT}, {FEATURES_PER_FRAME})."
        )
    if not np.isfinite(arr).all():
        raise ValueError("Landmark sequence contains NaN or infinite values.")
    return arr
