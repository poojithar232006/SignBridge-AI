import {
  FilesetResolver,
  HandLandmarker,
  PoseLandmarker,
} from '@mediapipe/tasks-vision';
import {
  FEATURES_PER_FRAME,
  SEQUENCE_FRAME_COUNT,
  type ExtractedFrameResult,
  type LandmarkPoint,
} from '../types';

/**
 * Upper-body MediaPipe Pose indices selected for ISL signing context
 * (nose, left/right eyes, ears, shoulders, elbows, wrists -> 12 landmarks * 3 = 36 features).
 * Must stay strictly synchronized with `ml/feature_extraction/schema.py`.
 */
export const SELECTED_POSE_INDICES = [0, 2, 5, 7, 8, 11, 12, 13, 14, 15, 16, 23];

const HAND_CONNECTIONS: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

export class MediaPipeISLProcessor {
  private handLandmarker: HandLandmarker | null = null;
  private poseLandmarker: PoseLandmarker | null = null;
  private initialized = false;

  async initialize(): Promise<void> {
    if (this.initialized) return;
const vision = await FilesetResolver.forVisionTasks(
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm'
);

    const [hands, pose] = await Promise.all([
      HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          delegate: 'CPU',
        },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      }),
      PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
          delegate: 'CPU',
        },
        runningMode: 'VIDEO',
        numPoses: 1,
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      }),
    ]);

    this.handLandmarker = hands;
    this.poseLandmarker = pose;
    this.initialized = true;
  }

  isReady(): boolean {
    return this.initialized;
  }

  processVideoFrame(
    video: HTMLVideoElement,
    timestampMs: number
  ): ExtractedFrameResult | null {
    if (!this.initialized || !this.handLandmarker || !this.poseLandmarker) {
      return null;
    }
    if (video.readyState < 2 || video.videoWidth === 0) {
      return null;
    }

    const handResult = this.handLandmarker.detectForVideo(video, timestampMs);
    const poseResult = this.poseLandmarker.detectForVideo(video, timestampMs);

    let rawLeftHand: LandmarkPoint[] = [];
    let rawRightHand: LandmarkPoint[] = [];

    if (handResult.landmarks && handResult.handednesses) {
      handResult.landmarks.forEach((landmarks, idx) => {
        const handedness = handResult.handednesses[idx]?.[0]?.categoryName;
        const points = landmarks.map((lm) => ({ x: lm.x, y: lm.y, z: lm.z }));
        if (handedness === 'Left') {
          rawLeftHand = points;
        } else {
          rawRightHand = points;
        }
      });
    }

    const rawPoseFull = poseResult.landmarks?.[0] ?? [];
    const rawPose = SELECTED_POSE_INDICES.map((idx) => {
      const lm = rawPoseFull[idx];
      return lm ? { x: lm.x, y: lm.y, z: lm.z } : { x: 0, y: 0, z: 0 };
    });

    const features = normalizeFrameLandmarks(rawLeftHand, rawRightHand, rawPose);

    return {
      features,
      leftHandDetected: rawLeftHand.length === 21,
      rightHandDetected: rawRightHand.length === 21,
      poseDetected: rawPoseFull.length > 0,
      rawLeftHand,
      rawRightHand,
      rawPose,
    };
  }

  dispose(): void {
    this.handLandmarker?.close();
    this.poseLandmarker?.close();
    this.handLandmarker = null;
    this.poseLandmarker = null;
    this.initialized = false;
  }
}

/**
 * Normalizes a single hand relative to its wrist (index 0) and scales by palm size
 * (distance from wrist 0 to middle MCP 9) so signs are translation- and scale-invariant.
 */
function normalizeHandPoints(points: LandmarkPoint[]): number[] {
  if (points.length !== 21) {
    return new Array<number>(63).fill(0);
  }
  const wrist = points[0];
  const middleMcp = points[9];
  const scale =
    Math.hypot(
      middleMcp.x - wrist.x,
      middleMcp.y - wrist.y,
      middleMcp.z - wrist.z
    ) || 1;

  const flat: number[] = [];
  for (const pt of points) {
    flat.push(
      (pt.x - wrist.x) / scale,
      (pt.y - wrist.y) / scale,
      (pt.z - wrist.z) / scale
    );
  }
  return flat;
}

/**
 * Normalizes selected upper-body pose landmarks relative to shoulder midpoint
 * and shoulder span.
 */
function normalizePosePoints(points: LandmarkPoint[]): number[] {
  if (points.length !== SELECTED_POSE_INDICES.length) {
    return new Array<number>(SELECTED_POSE_INDICES.length * 3).fill(0);
  }
  // Left shoulder is index 5 in SELECTED_POSE_INDICES (pose landmark 11),
  // Right shoulder is index 6 in SELECTED_POSE_INDICES (pose landmark 12).
  const leftShoulder = points[5];
  const rightShoulder = points[6];
  const midX = (leftShoulder.x + rightShoulder.x) / 2;
  const midY = (leftShoulder.y + rightShoulder.y) / 2;
  const midZ = (leftShoulder.z + rightShoulder.z) / 2;
  const shoulderSpan =
    Math.hypot(
      leftShoulder.x - rightShoulder.x,
      leftShoulder.y - rightShoulder.y
    ) || 1;

  const flat: number[] = [];
  for (const pt of points) {
    if (pt.x === 0 && pt.y === 0 && pt.z === 0) {
      flat.push(0, 0, 0);
    } else {
      flat.push(
        (pt.x - midX) / shoulderSpan,
        (pt.y - midY) / shoulderSpan,
        (pt.z - midZ) / shoulderSpan
      );
    }
  }
  return flat;
}

export function normalizeFrameLandmarks(
  leftHand: LandmarkPoint[],
  rightHand: LandmarkPoint[],
  pose: LandmarkPoint[]
): number[] {
  return [
    ...normalizeHandPoints(leftHand),
    ...normalizeHandPoints(rightHand),
    ...normalizePosePoints(pose),
  ];
}

/**
 * Resamples or pads an arbitrary-length frame buffer into the exact
 * 30 x 162 sequence expected by the BiLSTM, CNN-LSTM, and GRU models.
 */
export function buildThirtyFrameSequence(frames: number[][]): number[][] {
  if (frames.length === 0) {
    return Array.from({ length: SEQUENCE_FRAME_COUNT }, () =>
      new Array<number>(FEATURES_PER_FRAME).fill(0)
    );
  }

  if (frames.length === SEQUENCE_FRAME_COUNT) {
    return frames;
  }

  const resampled: number[][] = [];
  for (let i = 0; i < SEQUENCE_FRAME_COUNT; i += 1) {
    const sourceIdx = Math.min(
      frames.length - 1,
      Math.round((i * (frames.length - 1)) / (SEQUENCE_FRAME_COUNT - 1))
    );
    resampled.push(frames[sourceIdx]);
  }
  return resampled;
}

export function drawLandmarksOnCanvas(
  canvas: HTMLCanvasElement,
  result: ExtractedFrameResult | null,
  mirrored: boolean
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!result) return;

  ctx.save();
  if (mirrored) {
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
  }

  const drawHand = (hand: LandmarkPoint[], color: string) => {
    if (hand.length !== 21) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
      const a = hand[startIdx];
      const b = hand[endIdx];
      ctx.beginPath();
      ctx.moveTo(a.x * canvas.width, a.y * canvas.height);
      ctx.lineTo(b.x * canvas.width, b.y * canvas.height);
      ctx.stroke();
    }

    ctx.fillStyle = '#FFFFFF';
    for (const pt of hand) {
      ctx.beginPath();
      ctx.arc(pt.x * canvas.width, pt.y * canvas.height, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  };

  // Draw subtle upper-body reference dots
  ctx.fillStyle = '#38BDF8';
  for (const pt of result.rawPose) {
    if (pt.x === 0 && pt.y === 0) continue;
    ctx.beginPath();
    ctx.arc(pt.x * canvas.width, pt.y * canvas.height, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  drawHand(result.rawLeftHand, '#2563EB');
  drawHand(result.rawRightHand, '#0D9488');

  ctx.restore();
}
