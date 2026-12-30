export type AppView =
  | 'home'
  | 'sign-to-speech'
  | 'speech-to-sign'
  | 'dictionary'
  | 'history'
  | 'auth'
  | 'admin';

export type UserRole = 'student' | 'admin';

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  fullName?: string;
}

export interface LanguageConfig {
  code: string;
  bcp47: string;
  name: string;
  nativeName: string;
}

export interface LandmarkPoint {
  x: number;
  y: number;
  z: number;
}

/**
 * Canonical Feature Schema v1.0-isl:
 * 30 frames x 162 features:
 * - Left hand: 21 landmarks * 3 (x, y, z) = 63
 * - Right hand: 21 landmarks * 3 (x, y, z) = 63
 * - Upper-body pose (shoulders, elbows, wrists, hips, nose, eyes, ears: 12 landmarks * 3) = 36
 * Total = 162 floats per frame, 30 frames per sequence.
 */
export const FEATURE_SCHEMA_VERSION = 'v1.0-isl';
export const SEQUENCE_FRAME_COUNT = 30;
export const FEATURES_PER_FRAME = 162;

export interface ExtractedFrameResult {
  features: number[]; // length 162
  leftHandDetected: boolean;
  rightHandDetected: boolean;
  poseDetected: boolean;
  rawLeftHand: LandmarkPoint[];
  rawRightHand: LandmarkPoint[];
  rawPose: LandmarkPoint[];
}

export type RecognitionStatusType =
  | 'idle'
  | 'initializing_mediapipe'
  | 'ready'
  | 'no_hand_detected'
  | 'collecting_sequence'
  | 'analyzing'
  | 'recognized'
  | 'unknown_sign'
  | 'low_confidence'
  | 'model_not_configured'
  | 'backend_offline'
  | 'error';

export interface RecognitionPrediction {
  status: 'recognized' | 'unknown_sign' | 'low_confidence' | 'model_not_configured';
  predictedGloss: string | null;
  englishMeaning: string | null;
  confidence: number | null;
  modelArchitecture: 'bilstm' | 'cnn_lstm' | 'gru' | null;
  modelVersion: string | null;
  schemaVersion: string;
  latencyMs: number | null;
  message: string;
}

export interface TranslationResult {
  sourceText: string;
  targetLanguage: string;
  translatedText: string;
  provider: string;
}

export interface ISLVocabularyEntry {
  id: number;
  signId: string;
  islGloss: string;
  englishMeaning: string;
  category: string;
  languageMappings: Record<string, string>;
  verifiedVideoPath: string | null;
  imagePath: string | null;
  annotationSource: string;
  verificationStatus: 'verified_metadata' | 'verified_with_video' | 'pending_review';
  datasetName: string;
}

export interface SpeechToSignMatchItem {
  token: string;
  matched: boolean;
  entry: ISLVocabularyEntry | null;
}

export interface RecognitionHistoryRecord {
  id: number;
  predictedGloss: string;
  englishMeaning: string;
  targetLanguage: string;
  translatedText: string;
  confidence: number | null;
  modelArchitecture: string;
  createdAt: string;
  isUnknown: boolean;
}

export interface DatasetMetadataInfo {
  id: string;
  name: string;
  sourceUrl: string;
  referenceUrl: string;
  accessType: 'open_research' | 'restricted_research_request';
  documentedSignCount: number;
  documentedVideoCount: number | null;
  documentedSignerCount: number | null;
  status: 'configured_locally' | 'awaiting_local_download' | 'restricted_access_required';
  notes: string;
}

export interface ModelStatusInfo {
  configured: boolean;
  activeArchitecture: 'bilstm' | 'cnn_lstm' | 'gru';
  modelVersion: string | null;
  schemaVersion: string;
  supportedClassesCount: number;
  message: string;
}

export interface ModelComparisonMetric {
  architecture: 'bilstm' | 'cnn_lstm' | 'gru';
  displayName: string;
  trained: boolean;
  trainAccuracy: number | null;
  valAccuracy: number | null;
  testAccuracy: number | null;
  precision: number | null;
  recall: number | null;
  macroF1: number | null;
  modelSizeMb: number | null;
  inferenceLatencyMs: number | null;
  unknownRejectionRate: number | null;
}

export interface UserFeedbackRecord {
  id: number;
  username: string;
  rating: number;
  comment: string;
  predictedGloss: string;
  createdAt: string;
}
