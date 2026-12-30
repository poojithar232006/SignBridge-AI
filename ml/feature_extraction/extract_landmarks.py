"""
Video-to-Landmark Extraction using OpenCV + MediaPipe for Authentic ISL Datasets.
Produces normalized (30, 162) NumPy feature sequences matching browser inference.
"""

from pathlib import Path
from typing import List
import cv2
import mediapipe as mp
import numpy as np
from ml.feature_extraction.schema import (
    SELECTED_POSE_INDICES,
    normalize_frame_landmarks,
    resample_sequence_to_30,
)


def extract_landmarks_from_video(video_path: Path, sample_stride: int = 1) -> np.ndarray:
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise IOError(f"Could not open video file: {video_path}")

    mp_hands = mp.solutions.hands
    mp_pose = mp.solutions.pose

    frame_features: List[List[float]] = []
    frame_idx = 0

    with (
        mp_hands.Hands(
            static_image_mode=False,
            max_num_hands=2,
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5,
        ) as hands,
        mp_pose.Pose(
            static_image_mode=False,
            model_complexity=1,
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5,
        ) as pose,
    ):
        while True:
            ok, frame = cap.read()
            if not ok:
                break

            if frame_idx % max(1, sample_stride) != 0:
                frame_idx += 1
                continue
            frame_idx += 1

            rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            hand_res = hands.process(rgb)
            pose_res = pose.process(rgb)

            left_hand = []
            right_hand = []
            if hand_res.multi_hand_landmarks and hand_res.multi_handedness:
                for lms, handedness in zip(
                    hand_res.multi_hand_landmarks, hand_res.multi_handedness
                ):
                    label = handedness.classification[0].label
                    pts = [(lm.x, lm.y, lm.z) for lm in lms.landmark]
                    if label == "Left":
                        left_hand = pts
                    else:
                        right_hand = pts

            pose_pts = []
            if pose_res.pose_landmarks:
                full_pose = pose_res.pose_landmarks.landmark
                pose_pts = [
                    (full_pose[i].x, full_pose[i].y, full_pose[i].z)
                    for i in SELECTED_POSE_INDICES
                ]

            frame_features.append(
                normalize_frame_landmarks(left_hand, right_hand, pose_pts)
            )

    cap.release()
    arr = np.asarray(frame_features, dtype=np.float32)
    return resample_sequence_to_30(arr)
