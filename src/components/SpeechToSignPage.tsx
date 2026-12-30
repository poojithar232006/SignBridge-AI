import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Info,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Search,
  Trash2,
  Video,
} from 'lucide-react';
import { fetchVocabulary, isDjangoConfigured } from '../services/signBridgeApi';
import type {
  AppView,
  ISLVocabularyEntry,
  SpeechToSignMatchItem,
} from '../types';
import {
  getLanguageByCode,
  SUPPORTED_LANGUAGES,
} from '../utils/languages';
import {
  matchTextToISLVocabulary,
  VERIFIED_ISL_VOCABULARY,
} from '../utils/islVocabulary';

interface SpeechToSignPageProps {
  onNavigate: (view: AppView) => void;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionResultEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionResultEventLike {
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

const SAMPLE_SENTENCES = [
  'Hello thank you',
  'Please help water',
  'Good morning doctor',
  'Home school family',
];

export function SpeechToSignPage({ onNavigate }: SpeechToSignPageProps) {
  const [inputText, setInputText] = useState('Hello thank you');
  const [sourceLanguage, setSourceLanguage] = useState('en');
  const [isListening, setIsListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);

  const [catalog, setCatalog] = useState<ISLVocabularyEntry[]>(
    VERIFIED_ISL_VOCABULARY
  );
  const [matches, setMatches] = useState<SpeechToSignMatchItem[]>(() =>
    matchTextToISLVocabulary('Hello thank you', VERIFIED_ISL_VOCABULARY).matches
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    if (!isDjangoConfigured()) return;
    let active = true;
    fetchVocabulary()
      .then((remote) => {
        if (active && remote.length > 0) {
          setCatalog(remote);
        }
      })
      .catch(() => {
        // Fallback to documented local ISL metadata
      });
    return () => {
      active = false;
    };
  }, []);

  const speechRecognitionSupported = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const win = window as unknown as Record<string, unknown>;
    return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
  }, []);

  useEffect(() => {
    if (!isPlaying || matches.length === 0) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => {
        if (prev + 1 >= matches.length) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1800);
    return () => window.clearInterval(timer);
  }, [isPlaying, matches.length]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const handleConvertToISL = (textToConvert = inputText) => {
    const result = matchTextToISLVocabulary(textToConvert, catalog);
    setMatches(result.matches);
    setActiveIndex(0);
    setIsPlaying(false);
  };

  const toggleListening = () => {
    setMicError(null);

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    if (!speechRecognitionSupported) {
      setMicError(
        'Browser speech recognition is not supported here. Please type your message below.'
      );
      return;
    }

    try {
      const win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionInstance;
        webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
      };
      const RecognitionConstructor =
        win.SpeechRecognition || win.webkitSpeechRecognition;

      if (!RecognitionConstructor) {
        setMicError('Speech recognition is unavailable in this browser.');
        return;
      }

      const recognition = new RecognitionConstructor();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = getLanguageByCode(sourceLanguage).bcp47;

      recognition.onresult = (event) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i += 1) {
          transcript += event.results[i][0].transcript;
        }
        setInputText(transcript.trim());
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        if (event.error === 'not-allowed') {
          setMicError(
            'Microphone permission was denied. Please allow microphone access or type your message below.'
          );
        } else {
          setMicError(
            'Could not capture speech audio. Please try again or edit the text manually.'
          );
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
      setMicError('Unable to start microphone input in this browser.');
    }
  };

  const matchedCount = matches.filter((m) => m.matched).length;
  const missingTokens = matches.filter((m) => !m.matched).map((m) => m.token);
  const safeIndex =
    matches.length === 0 ? 0 : Math.min(activeIndex, matches.length - 1);
  const activeItem = matches[safeIndex] ?? null;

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
              Speech / Text to Indian Sign Language
            </h1>
          </div>

          <div
            role="tablist"
            aria-label="Translation direction"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg self-start sm:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected="false"
              onClick={() => onNavigate('sign-to-speech')}
              className="px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Sign to Speech
            </button>
            <button
              type="button"
              role="tab"
              aria-selected="true"
              onClick={() => onNavigate('speech-to-sign')}
              className="px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md bg-white text-blue-700 shadow-sm whitespace-nowrap shrink-0"
            >
              Speech to Sign
            </button>
          </div>
        </div>

        {/* Mandatory Honest Sequence Clarification */}
        <div className="mt-6 bg-blue-50/90 border border-blue-200 rounded-xl px-4 py-3.5 flex items-start gap-3">
          <Info className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-sm text-slate-700 leading-relaxed">
            <span className="font-semibold text-slate-900">
              Word-by-word ISL vocabulary sequence — not a validated natural sentence
              translation.
            </span>{' '}
            Only verified Indian Sign Language vocabulary entries are matched;
            unavailable words are highlighted explicitly.
          </p>
        </div>

        {/* Main Workspace Grid */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Input Panel */}
          <section
            aria-labelledby="speech-input-heading"
            className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-sm space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2
                  id="speech-input-heading"
                  className="font-display text-lg font-semibold text-slate-900"
                >
                  Spoken or Typed Message
                </h2>
                <p className="text-sm text-slate-500">
                  Dictate, edit if needed, then convert to ISL.
                </p>
              </div>

              <button
                type="button"
                onClick={toggleListening}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors min-h-[40px] ${
                  isListening
                    ? 'bg-slate-800 hover:bg-slate-900 text-white'
                    : 'bg-blue-700 hover:bg-blue-800 text-white'
                }`}
              >
                {isListening ? (
                  <>
                    <MicOff className="w-4 h-4" aria-hidden="true" />
                    <span>Stop Listening</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-4 h-4" aria-hidden="true" />
                    <span>Microphone</span>
                  </>
                )}
              </button>
            </div>

            {micError && (
              <div
                role="alert"
                className="rounded-lg bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-sm text-amber-900"
              >
                {micError}
              </div>
            )}

            <div>
              <label
                htmlFor="speech-source-lang"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Input Language
              </label>
              <select
                id="speech-source-lang"
                value={sourceLanguage}
                onChange={(e) => setSourceLanguage(e.target.value)}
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
                htmlFor="speech-to-isl-input"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Message text
              </label>
              <textarea
                id="speech-to-isl-input"
                rows={4}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Type or speak a phrase (e.g., Hello thank you)..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500 mb-2">
                Sample verified ISL phrases
              </p>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_SENTENCES.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => {
                      setInputText(sample);
                      handleConvertToISL(sample);
                    }}
                    className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 text-slate-700 hover:text-blue-800 transition-colors"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => handleConvertToISL()}
                disabled={!inputText.trim()}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:text-slate-500 rounded-lg transition-colors min-h-[44px]"
              >
                <Search className="w-4 h-4" aria-hidden="true" />
                <span>Convert to ISL</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setInputText('');
                  setMatches([]);
                  setIsPlaying(false);
                }}
                disabled={!inputText}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 rounded-lg min-h-[44px]"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>Clear</span>
              </button>
            </div>
          </section>

          {/* ISL Sign Display & Sequence Playback */}
          <section
            aria-labelledby="isl-output-heading"
            className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-sm space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2
                  id="isl-output-heading"
                  className="font-display text-lg font-semibold text-slate-900"
                >
                  Verified ISL Vocabulary Sequence
                </h2>
                <p className="text-sm text-slate-500 tabular-nums">
                  {matchedCount} of {matches.length}{' '}
                  {matches.length === 1 ? 'token' : 'tokens'} matched in verified
                  ISL catalog
                </p>
              </div>
            </div>

            {/* Word Sequence Chips (Interactive Filter/Selector Buttons) */}
            {matches.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-12 text-center">
                <p className="text-base font-medium text-slate-800">
                  No message converted yet
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Enter or dictate a message on the left and click &ldquo;Convert to
                  ISL&rdquo;.
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  {matches.map((item, idx) => {
                    const isSelected = idx === safeIndex;
                    return (
                      <button
                        key={`${item.token}-${idx}`}
                        type="button"
                        onClick={() => {
                          setIsPlaying(false);
                          setActiveIndex(idx);
                        }}
                        className={`px-3.5 py-2 rounded-lg text-sm font-medium border transition-colors ${
                          isSelected
                            ? item.matched
                              ? 'bg-blue-700 text-white border-blue-700'
                              : 'bg-amber-600 text-white border-amber-600'
                            : item.matched
                              ? 'bg-white text-slate-800 border-slate-200 hover:border-blue-300'
                              : 'bg-amber-50 text-amber-900 border-amber-200 hover:border-amber-400'
                        }`}
                      >
                        {item.matched && item.entry
                          ? `${item.entry.islGloss} (${item.token})`
                          : `${item.token} — Unavailable`}
                      </button>
                    );
                  })}
                </div>

                {/* Missing Vocabulary Warning */}
                {missingTokens.length > 0 && (
                  <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 flex items-start gap-2.5 text-sm text-amber-900">
                    <AlertTriangle
                      className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <span className="font-semibold">
                        Verified ISL sign unavailable for:
                      </span>{' '}
                      {missingTokens.join(', ')}. Random or synthetic gestures are not
                      generated.
                    </div>
                  </div>
                )}

                {/* Active Sign Video / Reference Slot */}
                {activeItem && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                      <div>
                        <span className="text-xs font-medium text-slate-500">
                          Step {safeIndex + 1} of {matches.length}
                        </span>
                        <h3 className="font-display text-xl font-bold text-slate-900">
                          {activeItem.matched && activeItem.entry
                            ? activeItem.entry.islGloss
                            : activeItem.token}
                        </h3>
                      </div>
                      {activeItem.entry && (
                        <span className="text-xs font-medium text-slate-600">
                          {activeItem.entry.signId} · {activeItem.entry.category}
                        </span>
                      )}
                    </div>

                    {activeItem.matched && activeItem.entry ? (
                      <>
                        <div className="aspect-video w-full rounded-lg border border-slate-200 bg-slate-900 flex items-center justify-center overflow-hidden">
                          {activeItem.entry.verifiedVideoPath ? (
                            <video
                              src={activeItem.entry.verifiedVideoPath}
                              controls
                              autoPlay={isPlaying}
                              playsInline
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <div className="px-6 py-6 text-center max-w-md">
                              <Video
                                className="w-8 h-8 text-blue-300 mx-auto mb-2"
                                aria-hidden="true"
                              />
                              <p className="text-sm font-medium text-white">
                                Verified ISL Sign: {activeItem.entry.islGloss}
                              </p>
                              <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                                Annotated from {activeItem.entry.annotationSource}.
                                Local dataset video clip is not yet mounted in Django
                                media storage.
                              </p>
                            </div>
                          )}
                        </div>

                        <div className="text-sm text-slate-700 space-y-1">
                          <p>
                            <span className="font-semibold">English meaning:</span>{' '}
                            {activeItem.entry.englishMeaning}
                          </p>
                          <p>
                            <span className="font-semibold">Annotation source:</span>{' '}
                            {activeItem.entry.annotationSource}
                          </p>
                        </div>
                      </>
                    ) : (
                      <div className="rounded-lg border border-amber-200 bg-white px-5 py-8 text-center">
                        <p className="text-base font-semibold text-slate-900">
                          No verified ISL sign found for &ldquo;{activeItem.token}
                          &rdquo;
                        </p>
                        <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
                          This word is not currently in the verified ISL vocabulary
                          database. Administrators can add verified dataset entries
                          through the Django backend.
                        </p>
                      </div>
                    )}

                    {/* Sequence Playback Controls */}
                    <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setIsPlaying(false);
                            setActiveIndex((prev) => Math.max(0, prev - 1));
                          }}
                          disabled={safeIndex === 0}
                          aria-label="Previous sign"
                          className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (!isPlaying && safeIndex >= matches.length - 1) {
                              setActiveIndex(0);
                            }
                            setIsPlaying((prev) => !prev);
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg min-h-[40px]"
                        >
                          {isPlaying ? (
                            <>
                              <Pause className="w-4 h-4" aria-hidden="true" />
                              <span>Pause</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-4 h-4" aria-hidden="true" />
                              <span>Play Sequence</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setIsPlaying(false);
                            setActiveIndex((prev) =>
                              Math.min(matches.length - 1, prev + 1)
                            );
                          }}
                          disabled={safeIndex >= matches.length - 1}
                          aria-label="Next sign"
                          className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setIsPlaying(false);
                          setActiveIndex(0);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-lg"
                      >
                        <RotateCcw className="w-4 h-4" aria-hidden="true" />
                        <span>Replay</span>
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
