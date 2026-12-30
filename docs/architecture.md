# SignBridge AI — System Architecture

## Overview
SignBridge AI is a two-way Indian Sign Language (ISL) communication system built with a privacy-first browser landmark extraction pipeline, a Django REST Framework API backend, a MySQL/PostgreSQL database, and TensorFlow/Keras sequence models.

## Data Flow

### 1. ISL → Text → Multilingual Speech
1. **Browser Camera & MediaPipe (`src/utils/mediapipeExtractor.ts`)**: Webcam frames stay on the user's device. MediaPipe `HandLandmarker` and `PoseLandmarker` extract left hand (21×3), right hand (21×3), and upper-body pose (12×3) coordinates = **162 features per frame**.
2. **Normalization & 30-Frame Window**: Coordinates are normalized relative to wrist/palm scale and shoulder span (`schema v1.0-isl`) and resampled into a `(30, 162)` tensor.
3. **Django Recognition API (`POST /api/recognition/sequence/`)**: Receives only the normalized landmark sequence (never raw video). Validates schema and passes the tensor to `ml/inference/predictor.py`.
4. **TensorFlow/Keras Classifier**: Loads the trained model (`BiLSTM`, `CNN-LSTM`, or `GRU`), checks confidence against `ML_CONFIDENCE_THRESHOLD`, rejects unknown/empty signs, and returns the verified ISL gloss + documented English meaning.
5. **Multilingual Translation & Speech (`backend/translation/`)**: Translates the documented English meaning (never blindly translating raw gloss tokens) into the selected Indian language (`en`, `hi`, `kn`, `te`, `ta`, `ml`, `mr`, `bn`, `gu`, `pa`) and plays speech via browser Web Speech API or server-side `gTTS`.

### 2. Speech / Text → Verified ISL
1. **Speech Recognition / Text Input (`src/components/SpeechToSignPage.tsx`)**: Accepts microphone dictation (Web SpeechRecognition) or typed input with manual editing.
2. **Vocabulary Matching (`src/utils/islVocabulary.ts` & `GET /api/vocabulary/`)**: Matches words and phrases strictly against verified ISL entries, labeling output honestly as a word-by-word sequence and flagging missing vocabulary.
