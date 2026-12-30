import { useEffect, useState } from 'react';
import { ArrowLeft, Database, Layers, MessageSquare } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchAdminDatasetStatus,
  fetchAdminFeedback,
  fetchAdminModelReport,
  isDjangoConfigured,
} from '../services/signBridgeApi';
import type {
  AppView,
  DatasetMetadataInfo,
  ModelComparisonMetric,
  UserFeedbackRecord,
} from '../types';
import { DOCUMENTED_ISL_DATASETS } from '../utils/islVocabulary';

interface AdminDashboardPageProps {
  onNavigate: (view: AppView) => void;
}

export function AdminDashboardPage({ onNavigate }: AdminDashboardPageProps) {
  const { isAdmin } = useAuth();
  const [models, setModels] = useState<ModelComparisonMetric[]>([]);
  const [bestNotes, setBestNotes] = useState('');
  const [datasets, setDatasets] = useState<DatasetMetadataInfo[]>(
    DOCUMENTED_ISL_DATASETS
  );
  const [feedback, setFeedback] = useState<UserFeedbackRecord[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin || !isDjangoConfigured()) return;
    let active = true;
    Promise.all([
      fetchAdminModelReport(),
      fetchAdminDatasetStatus(),
      fetchAdminFeedback(),
    ])
      .then(([report, ds, fb]) => {
        if (!active) return;
        setModels(report.models);
        setBestNotes(report.bestModelNotes);
        if (ds.length > 0) setDatasets(ds);
        setFeedback(fb);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Unable to load admin report.'
          );
        }
      });
    return () => {
      active = false;
    };
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <main className="flex-1 bg-slate-50/60 py-12">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center bg-white border border-slate-200 rounded-xl p-8">
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Administrator Access Required
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in with an Administrator account to manage datasets and inspect
            experimental model comparison reports.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
          >
            Back to Home
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 bg-slate-50/60 py-8 sm:py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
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
            Administration: Models &amp; ISL Datasets
          </h1>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        {/* Model Comparison Report (BiLSTM vs CNN-LSTM vs GRU) */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Layers className="w-5 h-5 text-blue-700" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Experimental Model Comparison (BiLSTM vs. CNN-LSTM vs. GRU)
            </h2>
          </div>

          {models.length === 0 ? (
            <p className="text-sm text-slate-600">
              No experimental evaluation report found yet. Run{' '}
              <code className="font-mono">python ml/evaluation/evaluate.py</code>{' '}
              after training on an authentic ISL dataset to populate genuine test
              metrics here.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-xs">
                    <th className="py-2.5 pr-4">Model</th>
                    <th className="py-2.5 pr-4">Train Acc</th>
                    <th className="py-2.5 pr-4">Val Acc</th>
                    <th className="py-2.5 pr-4">Test Acc</th>
                    <th className="py-2.5 pr-4">Macro F1</th>
                    <th className="py-2.5 pr-4">Size (MB)</th>
                    <th className="py-2.5">Latency (ms)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {models.map((m) => (
                    <tr key={m.architecture}>
                      <td className="py-3 pr-4 font-semibold text-slate-900">
                        {m.displayName}
                      </td>
                      <td className="py-3 pr-4">
                        {m.trainAccuracy !== null
                          ? `${(m.trainAccuracy * 100).toFixed(2)}%`
                          : '—'}
                      </td>
                      <td className="py-3 pr-4">
                        {m.valAccuracy !== null
                          ? `${(m.valAccuracy * 100).toFixed(2)}%`
                          : '—'}
                      </td>
                      <td className="py-3 pr-4">
                        {m.testAccuracy !== null
                          ? `${(m.testAccuracy * 100).toFixed(2)}%`
                          : '—'}
                      </td>
                      <td className="py-3 pr-4">
                        {m.macroF1 !== null ? m.macroF1.toFixed(3) : '—'}
                      </td>
                      <td className="py-3 pr-4">
                        {m.modelSizeMb !== null ? m.modelSizeMb.toFixed(2) : '—'}
                      </td>
                      <td className="py-3">
                        {m.inferenceLatencyMs !== null
                          ? m.inferenceLatencyMs.toFixed(1)
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {bestNotes && (
                <p className="mt-4 text-sm text-slate-700">{bestNotes}</p>
              )}
            </div>
          )}
        </section>

        {/* Dataset Status */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Database className="w-5 h-5 text-blue-700" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Authentic ISL Datasets
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {datasets.map((ds) => (
              <div key={ds.id} className="py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-slate-900">{ds.name}</h3>
                  <span className="text-xs font-medium text-blue-700">
                    {ds.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-1">{ds.notes}</p>
                <p className="text-xs text-slate-500 mt-1 tabular-nums">
                  Documented signs: {ds.documentedSignCount}
                  {ds.documentedVideoCount
                    ? ` · Videos: ${ds.documentedVideoCount}`
                    : ''}
                  {ds.documentedSignerCount
                    ? ` · Signers: ${ds.documentedSignerCount}`
                    : ''}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* User Feedback */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <MessageSquare className="w-5 h-5 text-blue-700" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-slate-900">
              User Feedback
            </h2>
          </div>
          {feedback.length === 0 ? (
            <p className="text-sm text-slate-500">No user feedback recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {feedback.map((fb) => (
                <div key={fb.id} className="py-3 text-sm">
                  <p className="font-medium text-slate-900">
                    {fb.username} · Rating: {fb.rating}/5 · Sign: {fb.predictedGloss}
                  </p>
                  <p className="text-slate-600 mt-1">{fb.comment}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
