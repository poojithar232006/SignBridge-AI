import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  Globe,
  Hand,
  Mic,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { checkBackendHealth, fetchModelStatus } from '../services/signBridgeApi';
import type { AppView, ModelStatusInfo } from '../types';
import { SUPPORTED_LANGUAGES } from '../utils/languages';

interface HomePageProps {
  onSelectMode: (view: Exclude<AppView, 'home'>) => void;
}

export function HomePage({ onSelectMode }: HomePageProps) {
  const [serviceStatus, setServiceStatus] = useState<{
    checked: boolean;
    connected: boolean;
    databaseLabel: string;
    translationLabel: string;
    message: string;
  }>({
    checked: false,
    connected: false,
    databaseLabel: 'Not configured',
    translationLabel: 'Not configured',
    message: 'Checking service status...',
  });
  const [modelStatus, setModelStatus] = useState<ModelStatusInfo | null>(null);

  useEffect(() => {
    let active = true;
    async function loadStatus() {
      const [health, model] = await Promise.all([
        checkBackendHealth(),
        fetchModelStatus().catch(() => null),
      ]);
      if (!active) return;
      setServiceStatus({
        checked: true,
        connected: health.connected,
        databaseLabel: !health.connected
          ? 'Not connected'
          : health.databaseConnected
            ? health.databaseConfigured
              ? `Connected (${health.databaseEngine || 'mysql'})`
              : `Local dev fallback (${health.databaseEngine || 'sqlite'})`
            : 'Not connected',
        translationLabel: !health.connected
          ? 'Not connected'
          : health.translationConfigured
            ? 'API configured'
            : 'Optional / not configured',
        message: health.message,
      });
      setModelStatus(model);
    }
    void loadStatus();
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="flex-1">
      {/* Hero + Two Primary Communication Options */}
      <section className="bg-gradient-to-b from-blue-50/70 via-white to-white pt-12 pb-16 sm:pt-16 sm:pb-20 border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-sm font-medium text-blue-700 mb-3">
              Indian Sign Language Communication Platform
            </p>
            <h1
              className="font-display text-slate-900 font-bold tracking-tight leading-[1.12]"
              style={{
                fontSize: 'clamp(2.25rem, 4vw, 3.5rem)',
                textWrap: 'balance',
              }}
            >
              Breaking Communication Barriers, One Sign at a Time.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
              SignBridge AI connects Indian Sign Language users and hearing speakers
              through browser-side MediaPipe landmark tracking, TensorFlow/Keras
              30-frame sequence recognition, and multilingual Indian speech output.
            </p>

            {/* Primary CTA Pair */}
            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onSelectMode('sign-to-speech')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm sm:text-base font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 min-h-[44px]"
              >
                <Camera className="w-4 h-4" aria-hidden="true" />
                <span>Start Signing</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectMode('speech-to-sign')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm sm:text-base font-semibold text-blue-700 bg-white border border-blue-200 hover:bg-blue-50 rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 min-h-[44px]"
              >
                <Mic className="w-4 h-4" aria-hidden="true" />
                <span>Start Speaking</span>
              </button>
            </div>
          </div>

          {/* Two Main Options */}
          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 items-stretch">
            {/* Option 1: Sign Language to Speech */}
            <article className="bg-white border border-slate-200 hover:border-blue-400 rounded-xl p-6 sm:p-8 flex flex-col justify-between transition-colors shadow-sm">
              <div>
                <div className="flex items-center justify-between gap-4 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700">
                    <Camera className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                    <span>Option 01</span>
                    <span aria-hidden="true">·</span>
                    <span>ISL to Multilingual Speech</span>
                  </div>
                </div>

                <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
                  Sign Language to Speech
                </h2>
                <p className="mt-3 text-slate-600 text-base leading-relaxed">
                  Use your webcam to extract MediaPipe hand and upper-body landmarks
                  locally, classify 30-frame ISL sequences, and speak the meaning in
                  10 Indian languages.
                </p>

                <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
                  <li className="flex items-center gap-2.5">
                    <Camera className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
                    <span>Private browser-side MediaPipe landmark extraction</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Volume2 className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
                    <span>Play, pause, resume, stop, and replay voice output</span>
                  </li>
                </ul>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onSelectMode('sign-to-speech')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 min-h-[44px]"
                >
                  <span>Start Signing</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </article>

            {/* Option 2: Speech to Sign Language */}
            <article className="bg-white border border-slate-200 hover:border-blue-400 rounded-xl p-6 sm:p-8 flex flex-col justify-between transition-colors shadow-sm">
              <div>
                <div className="flex items-center justify-between gap-4 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-teal-700">
                    <Mic className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                    <span>Option 02</span>
                    <span aria-hidden="true">·</span>
                    <span>Speech/Text to ISL</span>
                  </div>
                </div>

                <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
                  Speech to Sign Language
                </h2>
                <p className="mt-3 text-slate-600 text-base leading-relaxed">
                  Speak into your microphone or type a message to match known words
                  against verified Indian Sign Language vocabulary and view sign
                  playback.
                </p>

                <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
                  <li className="flex items-center gap-2.5">
                    <Mic className="w-4 h-4 text-teal-600 shrink-0" aria-hidden="true" />
                    <span>Live speech transcription with manual text editing</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Hand className="w-4 h-4 text-teal-600 shrink-0" aria-hidden="true" />
                    <span>Verified ISL gloss matching and missing-word clarity</span>
                  </li>
                </ul>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onSelectMode('speech-to-sign')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 min-h-[44px]"
                >
                  <span>Start Speaking</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          </div>

          {/* Honest Optional Service Status Strip */}
          <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs sm:text-sm">
            {!serviceStatus.checked ? (
              <span className="text-slate-600">Checking optional service status...</span>
            ) : (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-600">
                <span>
                  <strong className="text-slate-900 font-semibold">Django Backend:</strong>{' '}
                  {serviceStatus.connected ? 'Connected' : 'Not connected'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="text-slate-900 font-semibold">Database:</strong>{' '}
                  {serviceStatus.databaseLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="text-slate-900 font-semibold">Translation API:</strong>{' '}
                  {serviceStatus.translationLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="text-slate-900 font-semibold">ML Model:</strong>{' '}
                  {modelStatus?.configured
                    ? `Ready (${modelStatus.activeArchitecture.toUpperCase()})`
                    : 'Not trained yet'}
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={() => onSelectMode('dictionary')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 self-start md:self-auto"
            >
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              <span>Browse ISL Dictionary</span>
            </button>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-14 sm:py-16 bg-white border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              How SignBridge AI works
            </h2>
            <p className="mt-3 text-base text-slate-600 leading-relaxed">
              A clear, privacy-first pipeline designed for everyday Indian Sign Language
              communication.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-slate-200 pt-8">
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900">
                01. Browser MediaPipe Extraction
              </h3>
              <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
                Your webcam frames stay on your device. MediaPipe extracts normalized
                hand and upper-body landmarks across a 30-frame sequence.
              </p>
            </div>

            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900">
                02. BiLSTM Recognition &amp; Comparison
              </h3>
              <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
                Normalized sequences are classified by TensorFlow/Keras models trained
                on authentic ISL datasets, with unknown-sign rejection for reliability.
              </p>
            </div>

            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900">
                03. Multilingual &amp; Reverse Output
              </h3>
              <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
                Recognized ISL meanings translate into 10 Indian languages with voice
                playback, while spoken messages match verified ISL vocabulary.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Supported Languages & Accessibility Benefits */}
      <section className="py-14 sm:py-16 bg-slate-50/50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12">
          <div>
            <div className="flex items-center gap-2 text-blue-700 mb-2">
              <Globe className="w-5 h-5" aria-hidden="true" />
              <span className="text-sm font-semibold">Multilingual Output</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
              Supported Indian Languages
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
              Translate verified ISL meanings and generate spoken audio across ten
              priority languages, checking device voice support transparently.
            </p>
            <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
              {SUPPORTED_LANGUAGES.map((lang) => (
                <div
                  key={lang.code}
                  className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5"
                >
                  <p className="text-sm font-semibold text-slate-900">{lang.name}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{lang.nativeName}</p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 text-teal-700 mb-2">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              <span className="text-sm font-semibold">Accessibility &amp; Trust</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
              Key Accessibility Benefits
            </h2>
            <ul className="mt-5 space-y-4">
              <li className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-sm sm:text-base font-semibold text-slate-900">
                    Privacy-Preserving Camera Pipeline
                  </p>
                  <p className="text-sm text-slate-600 mt-0.5">
                    Raw webcam videos are never uploaded or stored by default; only
                    compact landmark coordinates are sent for recognition.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-sm sm:text-base font-semibold text-slate-900">
                    Authentic Indian Sign Language Focus
                  </p>
                  <p className="text-sm text-slate-600 mt-0.5">
                    Built strictly around verified ISL datasets (INCLUDE, FDMSE-ISL,
                    and Continuous ISL Fingerspelling) without substituting ASL.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-sm sm:text-base font-semibold text-slate-900">
                    Honest Uncertainty &amp; Missing-Word Clarity
                  </p>
                  <p className="text-sm text-slate-600 mt-0.5">
                    Unknown signs and unverified vocabulary are clearly flagged rather
                    than guessed or simulated.
                  </p>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </main>
  );
}
