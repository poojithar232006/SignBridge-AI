import type { AppView } from '../types';

interface FooterProps {
  onNavigate: (view: AppView, sectionId?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-slate-200 bg-slate-50/70">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="font-display text-base font-semibold text-slate-900">
            SignBridge AI
          </span>
          <p className="text-sm text-slate-500 mt-1">
            Breaking Communication Barriers, One Sign at a Time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="hover:text-blue-700 transition-colors"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => onNavigate('sign-to-speech')}
            className="hover:text-blue-700 transition-colors"
          >
            Sign to Speech
          </button>
          <button
            type="button"
            onClick={() => onNavigate('speech-to-sign')}
            className="hover:text-blue-700 transition-colors"
          >
            Speech to Sign
          </button>
          <button
            type="button"
            onClick={() => onNavigate('dictionary')}
            className="hover:text-blue-700 transition-colors"
          >
            ISL Dictionary
          </button>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="hover:text-blue-700 transition-colors"
          >
            My History
          </button>
        </div>
      </div>
    </footer>
  );
}
