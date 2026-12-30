import assert from 'node:assert/strict';
import {
  FEATURES_PER_FRAME,
  SEQUENCE_FRAME_COUNT,
} from '../src/types';
import { matchTextToISLVocabulary } from '../src/utils/islVocabulary';
import { SUPPORTED_LANGUAGES } from '../src/utils/languages';
import {
  buildThirtyFrameSequence,
  normalizeFrameLandmarks,
} from '../src/utils/mediapipeExtractor';

// 1. All 10 required Indian languages are configured
const requiredCodes = ['en', 'hi', 'kn', 'te', 'ta', 'ml', 'mr', 'bn', 'gu', 'pa'];
for (const code of requiredCodes) {
  assert.ok(
    SUPPORTED_LANGUAGES.some((lang) => lang.code === code),
    `Missing required language: ${code}`
  );
}

// 2. Reverse ISL matching flags unavailable words without inventing signs
const matchResult = matchTextToISLVocabulary('Hello unknownword');
assert.equal(matchResult.matches.length, 2);
assert.equal(matchResult.matches[0].matched, true);
assert.equal(matchResult.matches[0].entry?.islGloss, 'HELLO');
assert.equal(matchResult.matches[1].matched, false);
assert.equal(matchResult.matches[1].entry, null);

// 3. Landmark normalization and 30-frame resampling match backend schema (30 x 162)
const dummyHand = Array.from({ length: 21 }, (_, idx) => ({
  x: idx * 0.02,
  y: idx * 0.03,
  z: 0,
}));
const dummyPose = Array.from({ length: 12 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
const frame = normalizeFrameLandmarks(dummyHand, dummyHand, dummyPose);
assert.equal(frame.length, FEATURES_PER_FRAME);

const sequence = buildThirtyFrameSequence([frame, frame, frame]);
assert.equal(sequence.length, SEQUENCE_FRAME_COUNT);
assert.equal(sequence[0].length, FEATURES_PER_FRAME);

console.log('Frontend utility checks passed.');
