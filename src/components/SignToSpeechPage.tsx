import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CameraOff,
  FlipHorizontal2,
  Hand,
  Info,
  Pause,
  Play,
  RotateCcw,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  checkBackendHealth,
  fetchModelStatus,
  generateSpeechAudio,
  predictSignSequence,
  translateText,
} from '../services/signBridgeApi';
import {
  FEATURE_SCHEMA_VERSION,
  SEQUENCE_FRAME_COUNT,
  type AppView,
  type ModelStatusInfo,
  type RecognitionPrediction,
  type RecognitionStatusType,
} from '../types';
import {
  getLanguageByCode,
  getVoicesForLanguage,
  SUPPORTED_LANGUAGES,
} from '../utils/languages';
import {
  buildThirtyFrameSequence,
  drawLandmarksOnCanvas,
  MediaPipeISLProcessor,
} from '../utils/mediapipeExtractor';

interface SignToSpeechPageProps {
  onNavigate: (view: AppView) => void;
}

interface SessionHistoryEntry {
  id: string;
  gloss: string;
  meaning: string;
  language: string;
  translated: string;
  confidence: number | null;
  timestamp: string;
}

export function SignToSpeechPage({ onNavigate }: SignToSpeechPageProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<MediaPipeISLProcessor | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef<number>(-1);
  const collectingRef = useRef<boolean>(false);
  const sequenceBufferRef = useRef<number[][]>([]);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [mirrored, setMirrored] = useState(true);
  const [showLandmarks, setShowLandmarks] = useState(true);

  const [mediapipeReady, setMediapipeReady] = useState(false);
  const [mediapipeError, setMediapipeError] = useState<string | null>(null);
  const [handDetected, setHandDetected] = useState(false);
  const [collectedFrames, setCollectedFrames] = useState(0);

  const [recognitionStatus, setRecognitionStatus] =
    useState<RecognitionStatusType>('idle');
  const [statusMessage, setStatusMessage] = useState(
    'Start your camera to initialize MediaPipe landmark tracking.'
  );
  const [prediction, setPrediction] = useState<RecognitionPrediction | null>(
    null
  );
  const [modelStatus, setModelStatus] = useState<ModelStatusInfo | null>(null);
  const [backendConnected, setBackendConnected] = useState(false);

  const [targetLanguage, setTargetLanguage] = useState('hi');
  const [translatedText, setTranslatedText] = useState('');
  const [translationError, setTranslationError] = useState<string | null>(null);
  const [translating, setTranslating] = useState(false);

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('');
  const [speechRate, setSpeechRate] = useState(1);
  const [speechState, setSpeechState] = useState<'idle' | 'playing' | 'paused'>(
    'idle'
  );
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [sessionHistory, setSessionHistory] = useState<SessionHistoryEntry[]>(
    []
  );

  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    let active = true;
    async function initStatus() {
      const [health, model] = await Promise.all([
        checkBackendHealth(),
        fetchModelStatus().catch(() => null),
      ]);
      if (!active) return;
      setBackendConnected(health.connected);
      setModelStatus(model);
    }
    void initStatus();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!speechSupported) return;
    const loadVoices = () => {
      setVoices(window.speechSynthesis.getVoices());
    };
    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
    };
  }, [speechSupported]);

  const matchingVoices = getVoicesForLanguage(voices, targetLanguage);

  useEffect(() => {
    if (matchingVoices.length > 0) {
      const stillValid = matchingVoices.some(
        (v) => v.voiceURI === selectedVoiceURI
      );
      if (!stillValid) {
        setSelectedVoiceURI(matchingVoices[0].voiceURI);
      }
    } else {
      setSelectedVoiceURI('');
    }
  }, [matchingVoices, selectedVoiceURI]);

  const stopCamera = useCallback(() => {
    collectingRef.current = false;
    sequenceBufferRef.current = [];
    setCollectedFrames(0);

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
    setCameraActive(false);
    setHandDetected(false);
    setRecognitionStatus('idle');
    setStatusMessage('Camera stopped.');
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
      processorRef.current?.dispose();
    };
  }, [stopCamera]);

  const submitCapturedSequence = useCallback(
    async (frames: number[][]) => {
      setRecognitionStatus('analyzing');
      setStatusMessage('Sending 30-frame landmark sequence to Django API...');

      const sequence = buildThirtyFrameSequence(frames);

      if (!backendConnected) {
        setRecognitionStatus('backend_offline');
        setStatusMessage(
          '30-frame MediaPipe landmark sequence captured locally. Live sign classification activates once the optional Django REST backend and trained ISL model are connected.'
        );
        return;
      }

      if (modelStatus && !modelStatus.configured) {
        setRecognitionStatus('model_not_configured');
        setStatusMessage('ISL Model Not Configured — Please Complete Dataset Training.');
        return;
      }

      try {
        const result = await predictSignSequence({
          sequence,
          architecture: 'bilstm',
        });
        setPrediction(result);

        if (result.status === 'model_not_configured') {
          setRecognitionStatus('model_not_configured');
          setStatusMessage(
            result.message ||
              'ISL Model Not Configured — Please Complete Dataset Training.'
          );
          return;
        }

        if (result.status === 'unknown_sign') {
          setRecognitionStatus('unknown_sign');
          setStatusMessage(
            result.message || 'Sign not recognized with sufficient certainty.'
          );
          return;
        }

        if (result.status === 'low_confidence') {
          setRecognitionStatus('low_confidence');
          setStatusMessage(
            result.message || 'Low confidence prediction — please sign again clearly.'
          );
          return;
        }

        setRecognitionStatus('recognized');
        setStatusMessage('ISL gesture recognized.');

        const english = result.englishMeaning || result.predictedGloss || '';
        if (english) {
          let translated = english;
          if (targetLanguage !== 'en') {
            setTranslating(true);
            setTranslationError(null);
            try {
              const tr = await translateText(english, targetLanguage, 'en');
              translated = tr.translatedText;
            } catch (err) {
              setTranslationError(
                err instanceof Error
                  ? err.message
                  : 'Translation service unavailable.'
              );
            } finally {
              setTranslating(false);
            }
          }
          setTranslatedText(translated);
          setSessionHistory((prev) => [
            {
              id: `${Date.now()}`,
              gloss: result.predictedGloss || english,
              meaning: english,
              language: targetLanguage,
              translated,
              confidence: result.confidence,
              timestamp: new Date().toLocaleTimeString(),
            },
            ...prev.slice(0, 9),
          ]);
        }
      } catch (err) {
        setRecognitionStatus('error');
        setStatusMessage(
          err instanceof Error
            ? err.message
            : 'Recognition request failed.'
        );
      }
    },
    [backendConnected, modelStatus, targetLanguage]
  );

  const runDetectionLoop = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const processor = processorRef.current;

    if (!video || !canvas || !streamRef.current) return;

    if (video.videoWidth > 0 && video.videoHeight > 0) {
      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
      }

      if (processor && processor.isReady() && video.currentTime !== lastVideoTimeRef.current) {
        lastVideoTimeRef.current = video.currentTime;
        const result = processor.processVideoFrame(video, performance.now());

        if (result) {
          const hasHand = result.leftHandDetected || result.rightHandDetected;
          setHandDetected(hasHand);

          if (showLandmarks) {
            drawLandmarksOnCanvas(canvas, result, mirrored);
          } else {
            const ctx = canvas.getContext('2d');
            ctx?.clearRect(0, 0, canvas.width, canvas.height);
          }

          if (collectingRef.current) {
            if (hasHand) {
              sequenceBufferRef.current.push(result.features);
              const count = sequenceBufferRef.current.length;
              setCollectedFrames(count);
              setStatusMessage(
                `Collecting 30-frame sequence (${count}/${SEQUENCE_FRAME_COUNT})...`
              );

              if (count >= SEQUENCE_FRAME_COUNT) {
                collectingRef.current = false;
                const captured = [...sequenceBufferRef.current];
                sequenceBufferRef.current = [];
                void submitCapturedSequence(captured);
              }
            } else {
              setStatusMessage(
                `No hand detected (${sequenceBufferRef.current.length}/${SEQUENCE_FRAME_COUNT} frames captured)`
              );
            }
          } else if (!hasHand) {
            setRecognitionStatus((prev) =>
              prev === 'recognized' ||
              prev === 'model_not_configured' ||
              prev === 'backend_offline'
                ? prev
                : 'no_hand_detected'
            );
          } else {
            setRecognitionStatus((prev) =>
              prev === 'no_hand_detected' ? 'ready' : prev
            );
          }
        }
      }
    }

    rafRef.current = requestAnimationFrame(runDetectionLoop);
  }, [mirrored, showLandmarks, submitCapturedSequence]);

  const startCamera = async () => {
    setCameraError(null);
    setMediapipeError(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setCameraError('Camera access is not supported in this browser.');
      return;
    }

    setCameraLoading(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
  video: true,
  audio: false,
});
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraActive(true);
      setRecognitionStatus('initializing_mediapipe');
      setStatusMessage('Loading MediaPipe Hand & Pose landmark models...');

      if (!processorRef.current) {
        processorRef.current = new MediaPipeISLProcessor();
      }
      try {
        await processorRef.current.initialize();
        setMediapipeReady(true);
        setRecognitionStatus('ready');
        setStatusMessage(
          'MediaPipe ready. Position your hands in view and click Capture Sign.'
        );
      } catch (err) {
        setMediapipeReady(false);
        setMediapipeError(
          'MediaPipe WASM/model assets could not load in this network context. Camera preview remains active.'
        );
        setRecognitionStatus('ready');
        setStatusMessage('Camera active (MediaPipe model assets unavailable offline).');
      }

      rafRef.current = requestAnimationFrame(runDetectionLoop);
    } catch (err) {
  console.error('Camera access error:', err);

  const msg =
    err instanceof Error
      ? `${err.name}: ${err.message}`
      : 'Unknown camera access error';

  setCameraError(msg);
} finally {
      setCameraLoading(false);
    }
  };

  useEffect(() => {
    if (cameraActive) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(runDetectionLoop);
    }
  }, [cameraActive, runDetectionLoop]);

  const handleCaptureSign = () => {
    if (!cameraActive) return;
    if (!mediapipeReady) {
      setRecognitionStatus('error');
      setStatusMessage(
        'Cannot capture landmark sequence because MediaPipe assets did not load.'
      );
      return;
    }
    sequenceBufferRef.current = [];
    setCollectedFrames(0);
    collectingRef.current = true;
    setRecognitionStatus('collecting_sequence');
    setStatusMessage(`Collecting 30-frame sequence (0/${SEQUENCE_FRAME_COUNT})...`);
  };

  const handleLanguageChange = async (nextLang: string) => {
    setTargetLanguage(nextLang);
    setTranslationError(null);
    const english = prediction?.englishMeaning;
    if (!english) return;

    if (nextLang === 'en') {
      setTranslatedText(english);
      return;
    }
    if (!backendConnected) {
      setTranslationError(
        'Connect the Django backend to translate into regional Indian languages.'
      );
      return;
    }
    setTranslating(true);
    try {
      const res = await translateText(english, nextLang, 'en');
      setTranslatedText(res.translatedText);
    } catch (err) {
      setTranslationError(
        err instanceof Error ? err.message : 'Translation request failed.'
      );
    } finally {
      setTranslating(false);
    }
  };

  const handlePlaySpeech = async () => {
    setSpeechError(null);
    const textToSpeak = (translatedText || prediction?.englishMeaning || '').trim();
    if (!textToSpeak) return;

    const langConfig = getLanguageByCode(targetLanguage);

    if (speechSupported && matchingVoices.length > 0) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.lang = langConfig.bcp47;
      utterance.rate = speechRate;
      const chosen = matchingVoices.find((v) => v.voiceURI === selectedVoiceURI);
      if (chosen) utterance.voice = chosen;

      utterance.onstart = () => setSpeechState('playing');
      utterance.onend = () => setSpeechState('idle');
      utterance.onerror = () => {
        setSpeechState('idle');
        setSpeechError('Browser speech playback failed.');
      };
      window.speechSynthesis.speak(utterance);
      return;
    }

    if (backendConnected) {
      try {
        const audioData = await generateSpeechAudio(textToSpeak, targetLanguage);
        const audio = new Audio(
          `data:${audioData.mimeType};base64,${audioData.audioBase64}`
        );
        setSpeechState('playing');
        audio.onended = () => setSpeechState('idle');
        audio.onerror = () => {
          setSpeechState('idle');
          setSpeechError('Audio playback failed.');
        };
        await audio.play();
        return;
      } catch (err) {
        setSpeechError(
          err instanceof Error
            ? err.message
            : 'Server speech generation unavailable.'
        );
        return;
      }
    }

    setSpeechError(
      `No browser voice is installed for ${langConfig.name} (${langConfig.bcp47}), and the Django gTTS audio service is offline.`
    );
  };

  const handlePauseSpeech = () => {
    if (!speechSupported) return;
    window.speechSynthesis.pause();
    setSpeechState('paused');
  };

  const handleResumeSpeech = () => {
    if (!speechSupported) return;
    window.speechSynthesis.resume();
    setSpeechState('playing');
  };

  const handleStopSpeech = () => {
    if (!speechSupported) return;
    window.speechSynthesis.cancel();
    setSpeechState('idle');
  };

  const handleClear = () => {
    handleStopSpeech();
    collectingRef.current = false;
    sequenceBufferRef.current = [];
    setCollectedFrames(0);
    setPrediction(null);
    setTranslatedText('');
    setTranslationError(null);
    setSpeechError(null);
    setRecognitionStatus(cameraActive ? 'ready' : 'idle');
    setStatusMessage(
      cameraActive
        ? 'Cleared. Ready to capture a 30-frame ISL sign.'
        : 'Start your camera to initialize MediaPipe landmark tracking.'
    );
  };

  return (
    <main className="flex-1 bg-slate-50/60 py-8 sm:py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-800 transition-colors mb-2"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to Home</span>
            </button>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Sign Language to Speech
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              1. Start Camera · 2. Show ISL Sign · 3. Capture 30-Frame Sequence · 4.
              Play Speech
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Translation direction"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg self-start sm:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected="true"
              onClick={() => onNavigate('sign-to-speech')}
              className="px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md bg-white text-blue-700 shadow-sm whitespace-nowrap shrink-0"
            >
              Sign to Speech
            </button>
            <button
              type="button"
              role="tab"
              aria-selected="false"
              onClick={() => onNavigate('speech-to-sign')}
              className="px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Speech to Sign
            </button>
          </div>
        </div>

        {/* Honest Model / Backend Status Notice */}
        {(!backendConnected || (modelStatus && !modelStatus.configured)) && (
          <div className="mt-6 bg-blue-50/90 border border-blue-200 rounded-xl px-4 py-3.5 flex items-start gap-3">
            <Info className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-sm text-slate-700 leading-relaxed">
              <span className="font-semibold text-slate-900">
                {backendConnected
                  ? 'ISL Model Not Configured — Please Complete Dataset Training.'
                  : 'Optional Django backend not connected:'}
              </span>{' '}
              {backendConnected
                ? 'Browser MediaPipe landmark extraction is active, and recognition will activate as soon as a trained BiLSTM/CNN-LSTM/GRU checkpoint is loaded.'
                : 'Webcam and browser MediaPipe landmark extraction run locally. Live sign classification and external translation activate once the optional Django REST backend and trained ISL model are connected.'}
            </p>
          </div>
        )}

        {/* Primary Workspace */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Camera & MediaPipe Landmark Preview */}
          <section
            aria-labelledby="camera-preview-title"
            className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2
                  id="camera-preview-title"
                  className="font-display text-lg font-semibold text-slate-900"
                >
                  Webcam &amp; MediaPipe Landmarks
                </h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Schema {FEATURE_SCHEMA_VERSION} · {SEQUENCE_FRAME_COUNT}-frame
                  sequence ·{' '}
                  {cameraActive
                    ? handDetected
                      ? 'Hands detected'
                      : 'No hand detected'
                    : 'Camera inactive'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowLandmarks((prev) => !prev)}
                  aria-pressed={showLandmarks}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors min-h-[40px] ${
                    showLandmarks
                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Hand className="w-4 h-4" aria-hidden="true" />
                  <span>Landmarks</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMirrored((prev) => !prev)}
                  aria-pressed={mirrored}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors min-h-[40px] ${
                    mirrored
                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <FlipHorizontal2 className="w-4 h-4" aria-hidden="true" />
                  <span>Mirror</span>
                </button>
              </div>
            </div>

            {/* 16:9 Camera + Landmark Canvas */}
            <div className="relative aspect-video w-full bg-slate-900 rounded-lg overflow-hidden border border-slate-200 flex items-center justify-center">
              <video
                ref={videoRef}
                playsInline
                muted
                className={`w-full h-full object-cover ${
                  cameraActive ? 'block' : 'hidden'
                } ${mirrored ? '-scale-x-100' : ''}`}
              />
              <canvas
                ref={canvasRef}
                className={`absolute inset-0 w-full h-full pointer-events-none ${
                  cameraActive ? 'block' : 'hidden'
                }`}
              />

              {!cameraActive && (
                <div className="px-6 py-8 text-center max-w-md">
                  <div className="w-12 h-12 rounded-full bg-slate-800 text-blue-300 flex items-center justify-center mx-auto mb-3">
                    <Camera className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <p className="text-sm sm:text-base font-medium text-white">
                    Camera is currently off
                  </p>
                  <p className="mt-1.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Click &ldquo;Start Camera&rdquo; below to run private,
                    browser-side MediaPipe landmark extraction.
                  </p>
                </div>
              )}
            </div>

            {/* Large Accessible Camera Action Bar */}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {cameraActive ? (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-800 hover:bg-slate-900 rounded-lg transition-colors min-h-[44px]"
                >
                  <CameraOff className="w-4 h-4" aria-hidden="true" />
                  <span>Stop Camera</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startCamera}
                  disabled={cameraLoading}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors min-h-[44px]"
                >
                  <Camera className="w-4 h-4" aria-hidden="true" />
                  <span>{cameraLoading ? 'Starting...' : 'Start Camera'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleCaptureSign}
                disabled={
                  !cameraActive ||
                  recognitionStatus === 'collecting_sequence' ||
                  recognitionStatus === 'analyzing'
                }
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 disabled:text-slate-500 rounded-lg transition-colors min-h-[44px]"
              >
                <Hand className="w-4 h-4" aria-hidden="true" />
                <span>
                  {recognitionStatus === 'collecting_sequence'
                    ? `Capturing (${collectedFrames}/${SEQUENCE_FRAME_COUNT})`
                    : 'Capture Sign'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors min-h-[44px]"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>Clear</span>
              </button>
            </div>

            {cameraError && (
              <div
                role="alert"
                className="mt-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800"
              >
                {cameraError}
              </div>
            )}

            {mediapipeError && (
              <div
                role="alert"
                className="mt-4 rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900"
              >
                {mediapipeError}
              </div>
            )}
          </section>

          {/* Recognition Output, Translation, and Speech Controls */}
          <section
            aria-labelledby="recognition-output-title"
            className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-sm space-y-5"
          >
            <div>
              <h2
                id="recognition-output-title"
                className="font-display text-lg font-semibold text-slate-900"
              >
                Recognition &amp; Speech Output
              </h2>
              <p className="mt-1 text-sm text-slate-600">{statusMessage}</p>
            </div>

            {/* Recognized Sign Details */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <span>Recognized ISL Sign</span>
                <span className="tabular-nums">
                  {prediction?.confidence !== null &&
                  prediction?.confidence !== undefined
                    ? `Model score: ${(prediction.confidence * 100).toFixed(1)}%`
                    : 'Awaiting trained model prediction'}
                </span>
              </div>

              <p className="font-display text-2xl font-bold text-slate-900">
                {prediction?.predictedGloss || '—'}
              </p>

              <div className="pt-2 border-t border-slate-200/80">
                <span className="text-xs font-medium text-slate-500 block">
                  Documented English Meaning
                </span>
                <p className="text-base font-medium text-slate-800 mt-0.5">
                  {prediction?.englishMeaning || 'No sign recognized yet'}
                </p>
              </div>
            </div>

            {/* Target Language & Translated Output */}
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="target-lang-select"
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    Output Language
                  </label>
                  <select
                    id="target-lang-select"
                    value={targetLanguage}
                    onChange={(e) => void handleLanguageChange(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  >
                    {SUPPORTED_LANGUAGES.map((lang) => (
                      <option key={lang.code} value={lang.code}>
                        {lang.name} ({lang.nativeName})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="speech-speed-select"
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    Speech Speed
                  </label>
                  <select
                    id="speech-speed-select"
                    value={speechRate}
                    onChange={(e) => setSpeechRate(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  >
                    <option value={0.8}>Slow (0.8x)</option>
                    <option value={1}>Normal (1.0x)</option>
                    <option value={1.2}>Fast (1.2x)</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="voice-output-select"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Available Voice ({getLanguageByCode(targetLanguage).name})
                </label>
                <select
                  id="voice-output-select"
                  value={selectedVoiceURI}
                  onChange={(e) => setSelectedVoiceURI(e.target.value)}
                  disabled={matchingVoices.length === 0}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 disabled:bg-slate-50 disabled:text-slate-500"
                >
                  {matchingVoices.length === 0 ? (
                    <option value="">
                      No native browser voice installed (will use Django gTTS if
                      connected)
                    </option>
                  ) : (
                    matchingVoices.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <span className="text-xs font-medium text-slate-500 block">
                  Translated Output
                </span>
                <p className="mt-1 text-base font-medium text-slate-900 min-h-[28px]">
                  {translating
                    ? 'Translating...'
                    : translatedText ||
                      prediction?.englishMeaning ||
                      'Translation appears here after a sign is recognized.'}
                </p>
              </div>

              {translationError && (
                <div
                  role="alert"
                  className="rounded-lg bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs sm:text-sm text-amber-900"
                >
                  {translationError}
                </div>
              )}

              {speechError && (
                <div
                  role="alert"
                  className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs sm:text-sm text-red-800"
                >
                  {speechError}
                </div>
              )}
            </div>

            {/* Speech Controls: Play, Pause, Resume, Stop, Replay */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => void handlePlaySpeech()}
                disabled={!translatedText && !prediction?.englishMeaning}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:text-slate-500 rounded-lg transition-colors min-h-[44px]"
              >
                <Volume2 className="w-4 h-4" aria-hidden="true" />
                <span>Play Speech</span>
              </button>

              {speechState === 'playing' && (
                <button
                  type="button"
                  onClick={handlePauseSpeech}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg min-h-[44px]"
                >
                  <Pause className="w-4 h-4" aria-hidden="true" />
                  <span>Pause</span>
                </button>
              )}

              {speechState === 'paused' && (
                <button
                  type="button"
                  onClick={handleResumeSpeech}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-lg min-h-[44px]"
                >
                  <Play className="w-4 h-4" aria-hidden="true" />
                  <span>Resume</span>
                </button>
              )}

              {speechState !== 'idle' && (
                <button
                  type="button"
                  onClick={handleStopSpeech}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg min-h-[44px]"
                >
                  <Square className="w-4 h-4" aria-hidden="true" />
                  <span>Stop</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => void handlePlaySpeech()}
                disabled={!translatedText && !prediction?.englishMeaning}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 rounded-lg min-h-[44px]"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Replay</span>
              </button>
            </div>
          </section>
        </div>

        {/* Session Recognition History */}
        <section className="mt-8 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Session Recognition History
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-sm font-medium text-blue-700 hover:text-blue-800"
            >
              View Saved History
            </button>
          </div>

          {sessionHistory.length === 0 ? (
            <p className="text-sm text-slate-500">
              No signs recognized in this session yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {sessionHistory.map((item) => (
                <div
                  key={item.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                >
                  <div>
                    <span className="font-semibold text-slate-900">
                      {item.gloss}
                    </span>{' '}
                    <span className="text-slate-500">· {item.meaning}</span>
                    {item.translated && item.translated !== item.meaning && (
                      <span className="text-blue-700 ml-2">
                        → {item.translated}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    {item.timestamp}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
