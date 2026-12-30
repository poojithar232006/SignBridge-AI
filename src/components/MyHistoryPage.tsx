import { useEffect, useState } from 'react';
import { ArrowLeft, History, Lock, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  deleteRecognitionHistoryItem,
  fetchRecognitionHistory,
  isDjangoConfigured,
} from '../services/signBridgeApi';
import type { AppView, RecognitionHistoryRecord } from '../types';

interface MyHistoryPageProps {
  onNavigate: (view: AppView) => void;
}

export function MyHistoryPage({ onNavigate }: MyHistoryPageProps) {
  const { isAuthenticated, user } = useAuth();
  const [records, setRecords] = useState<RecognitionHistoryRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const backendConfigured = isDjangoConfigured();

  useEffect(() => {
    if (!backendConfigured || !isAuthenticated) return;
    let active = true;
    setLoading(true);
    setError(null);
    fetchRecognitionHistory()
      .then((data) => {
        if (active) setRecords(data);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Unable to load history.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [backendConfigured, isAuthenticated]);

  const handleDelete = async (id: number) => {
    try {
      await deleteRecognitionHistoryItem(id);
      setRecords((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to delete history entry.'
      );
    }
  };

  return (
    <main className="flex-1 bg-slate-50/60 py-8 sm:py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="pb-6 border-b border-slate-200">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-800 transition-colors mb-2"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Home</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            My Recognition History
          </h1>
          <p className="mt-1 text-sm sm:text-base text-slate-600">
            Saved ISL recognition records and translations associated with your
            account.
          </p>
        </div>

        {!backendConfigured ? (
          <div className="mt-8 bg-white border border-slate-200 rounded-xl p-8 text-center shadow-sm">
            <History className="w-10 h-10 text-blue-700 mx-auto mb-3" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-slate-900">
              Optional Django Backend Not Connected
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-lg mx-auto">
              Personal recognition history is stored in MySQL or PostgreSQL when the
              optional Django REST Framework backend is connected. Public camera,
              MediaPipe, and ISL Dictionary features remain available without signing in.
            </p>
          </div>
        ) : !isAuthenticated ? (
          <div className="mt-8 bg-white border border-slate-200 rounded-xl p-8 text-center shadow-sm">
            <Lock className="w-10 h-10 text-blue-700 mx-auto mb-3" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-slate-900">
              Sign in to view your saved history
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-md mx-auto">
              Recognition history is protected per user account using JWT
              authentication.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="mt-5 inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg min-h-[44px]"
            >
              Go to Sign In
            </button>
          </div>
        ) : (
          <div className="mt-6 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-sm">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <p className="text-sm text-slate-600">
                Signed in as <span className="font-semibold text-slate-900">{user?.username}</span>
              </p>
              <span className="text-xs text-slate-500 tabular-nums">
                {records.length} {records.length === 1 ? 'record' : 'records'}
              </span>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800"
              >
                {error}
              </div>
            )}

            {loading ? (
              <p className="py-8 text-center text-sm text-slate-500">
                Loading history...
              </p>
            ) : records.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-base font-medium text-slate-800">
                  No saved recognition history yet
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Signs recognized while signed in will appear here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {records.map((record) => (
                  <div
                    key={record.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display font-bold text-slate-900">
                          {record.predictedGloss}
                        </span>
                        <span className="text-sm text-slate-600">
                          · {record.englishMeaning}
                        </span>
                        {record.translatedText && (
                          <span className="text-sm text-blue-700">
                            → {record.translatedText} ({record.targetLanguage})
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-1 tabular-nums">
                        Model: {record.modelArchitecture}
                        {record.confidence !== null
                          ? ` · Score: ${(record.confidence * 100).toFixed(1)}%`
                          : ''}{' '}
                        · {new Date(record.createdAt).toLocaleString()}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleDelete(record.id)}
                      aria-label={`Delete history entry ${record.predictedGloss}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg self-start sm:self-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
