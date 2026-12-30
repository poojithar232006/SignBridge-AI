import type {
  AuthUser,
  DatasetMetadataInfo,
  ISLVocabularyEntry,
  ModelComparisonMetric,
  ModelStatusInfo,
  RecognitionHistoryRecord,
  RecognitionPrediction,
  TranslationResult,
  UserFeedbackRecord,
  UserRole,
} from '../types';
import { FEATURE_SCHEMA_VERSION } from '../types';

const API_BASE_URL = (
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ||
  (import.meta.env.VITE_DJANGO_API_URL as string | undefined) ||
  ''
)
  .trim()
  .replace(/\/+$/, '');

// Keep JWT tokens strictly in JS memory rather than localStorage/sessionStorage.
let accessTokenMemory: string | null = null;
let refreshTokenMemory: string | null = null;

export function setAuthTokens(access: string | null, refresh: string | null): void {
  accessTokenMemory = access;
  refreshTokenMemory = refresh;
}

export function clearAuthTokens(): void {
  accessTokenMemory = null;
  refreshTokenMemory = null;
}

export function getApiBaseUrl(): string | null {
  return API_BASE_URL || null;
}

export function isDjangoConfigured(): boolean {
  return Boolean(API_BASE_URL);
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  requiresAuth = false
): Promise<T> {
  if (!API_BASE_URL) {
    throw new Error(
      'Django backend URL (VITE_API_BASE_URL) is not configured in this environment.'
    );
  }

  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessTokenMemory) {
    headers.set('Authorization', `Bearer ${accessTokenMemory}`);
  } else if (requiresAuth) {
    throw new Error('Authentication required. Please sign in first.');
  }

  let response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401 && refreshTokenMemory && path !== '/auth/refresh/') {
    const refreshed = await refreshAccessToken();
    if (refreshed && accessTokenMemory) {
      headers.set('Authorization', `Bearer ${accessTokenMemory}`);
      response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers,
      });
    }
  }

  if (!response.ok) {
    let errorDetail = `Request failed (${response.status})`;
    try {
      const data = (await response.json()) as { detail?: string; error?: string };
      errorDetail = data.detail || data.error || errorDetail;
    } catch {
      // keep status errorDetail
    }
    throw new Error(errorDetail);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export async function refreshAccessToken(): Promise<boolean> {
  if (!API_BASE_URL || !refreshTokenMemory) return false;
  try {
    const response = await fetch(`${API_BASE_URL}/auth/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh: refreshTokenMemory }),
    });
    if (!response.ok) {
      clearAuthTokens();
      return false;
    }
    const data = (await response.json()) as { access: string };
    accessTokenMemory = data.access;
    return true;
  } catch {
    return false;
  }
}

export interface BackendHealthResult {
  connected: boolean;
  databaseEngine?: string;
  databaseConfigured: boolean;
  databaseConnected: boolean;
  translationConfigured: boolean;
  mlModelConfigured: boolean;
  message: string;
}

export async function checkBackendHealth(): Promise<BackendHealthResult> {
  if (!API_BASE_URL) {
    return {
      connected: false,
      databaseConfigured: false,
      databaseConnected: false,
      translationConfigured: false,
      mlModelConfigured: false,
      message:
        'Django backend is not connected (running in frontend-only mode).',
    };
  }
  try {
    const data = await apiFetch<{
      status: string;
      database?: string;
      databaseConfigured?: boolean;
      databaseConnected?: boolean;
      translationConfigured?: boolean;
      mlModelConfigured?: boolean;
    }>('/health/');
    return {
      connected: data.status === 'ok',
      databaseEngine: data.database,
      databaseConfigured: Boolean(data.databaseConfigured),
      databaseConnected: Boolean(data.databaseConnected),
      translationConfigured: Boolean(data.translationConfigured),
      mlModelConfigured: Boolean(data.mlModelConfigured),
      message: 'Connected to Django REST Framework backend.',
    };
  } catch (err) {
    return {
      connected: false,
      databaseConfigured: false,
      databaseConnected: false,
      translationConfigured: false,
      mlModelConfigured: false,
      message:
        err instanceof Error
          ? `Django backend not reachable (${err.message}).`
          : 'Django backend is not connected.',
    };
  }
}

export async function fetchModelStatus(): Promise<ModelStatusInfo> {
  if (!API_BASE_URL) {
    return {
      configured: false,
      activeArchitecture: 'bilstm',
      modelVersion: null,
      schemaVersion: FEATURE_SCHEMA_VERSION,
      supportedClassesCount: 0,
      message: 'ISL Model Not Configured — Please Complete Dataset Training.',
    };
  }
  return apiFetch<ModelStatusInfo>('/model/status/');
}

export async function predictSignSequence(payload: {
  sequence: number[][];
  architecture?: 'bilstm' | 'cnn_lstm' | 'gru';
}): Promise<RecognitionPrediction> {
  return apiFetch<RecognitionPrediction>('/recognition/sequence/', {
    method: 'POST',
    body: JSON.stringify({
      sequence: payload.sequence,
      schemaVersion: FEATURE_SCHEMA_VERSION,
      architecture: payload.architecture || 'bilstm',
    }),
  });
}

export async function translateText(
  text: string,
  targetLanguage: string,
  sourceLanguage = 'en'
): Promise<TranslationResult> {
  return apiFetch<TranslationResult>('/translation/', {
    method: 'POST',
    body: JSON.stringify({
      text,
      target_language: targetLanguage,
      source_language: sourceLanguage,
    }),
  });
}

export async function generateSpeechAudio(
  text: string,
  languageCode: string
): Promise<{ audioBase64: string; mimeType: string }> {
  return apiFetch<{ audioBase64: string; mimeType: string }>(
    '/speech/generate/',
    {
      method: 'POST',
      body: JSON.stringify({ text, language: languageCode }),
    }
  );
}

export async function fetchVocabulary(params?: {
  search?: string;
  category?: string;
}): Promise<ISLVocabularyEntry[]> {
  const query = new URLSearchParams();
  if (params?.search) query.set('search', params.search);
  if (params?.category && params.category !== 'All') {
    query.set('category', params.category);
  }
  const qs = query.toString();
  const data = await apiFetch<{ results?: ISLVocabularyEntry[] } | ISLVocabularyEntry[]>(
    `/vocabulary/${qs ? `?${qs}` : ''}`
  );
  return Array.isArray(data) ? data : data.results ?? [];
}

export async function loginUser(payload: {
  username: string;
  password: string;
}): Promise<{ user: AuthUser; access: string; refresh: string }> {
  const res = await apiFetch<{
    user: AuthUser;
    access: string;
    refresh: string;
  }>('/auth/login/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setAuthTokens(res.access, res.refresh);
  return res;
}

export async function registerUser(payload: {
  username: string;
  email: string;
  password: string;
  role: UserRole;
  fullName?: string;
}): Promise<{ user: AuthUser; access: string; refresh: string }> {
  const res = await apiFetch<{
    user: AuthUser;
    access: string;
    refresh: string;
  }>('/auth/register/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setAuthTokens(res.access, res.refresh);
  return res;
}

export async function logoutUser(): Promise<void> {
  try {
    if (API_BASE_URL && refreshTokenMemory) {
      await apiFetch<void>(
        '/auth/logout/',
        {
          method: 'POST',
          body: JSON.stringify({ refresh: refreshTokenMemory }),
        },
        true
      );
    }
  } finally {
    clearAuthTokens();
  }
}

export async function fetchRecognitionHistory(): Promise<
  RecognitionHistoryRecord[]
> {
  const data = await apiFetch<
    { results?: RecognitionHistoryRecord[] } | RecognitionHistoryRecord[]
  >('/recognition/history/', {}, true);
  return Array.isArray(data) ? data : data.results ?? [];
}

export async function deleteRecognitionHistoryItem(id: number): Promise<void> {
  await apiFetch<void>(`/recognition/history/${id}/`, { method: 'DELETE' }, true);
}

export async function fetchAdminModelReport(): Promise<{
  models: ModelComparisonMetric[];
  bestModelNotes: string;
}> {
  return apiFetch<{
    models: ModelComparisonMetric[];
    bestModelNotes: string;
  }>('/admin/model-report/', {}, true);
}

export async function fetchAdminDatasetStatus(): Promise<DatasetMetadataInfo[]> {
  return apiFetch<DatasetMetadataInfo[]>('/admin/dataset-status/', {}, true);
}

export async function fetchAdminFeedback(): Promise<UserFeedbackRecord[]> {
  return apiFetch<UserFeedbackRecord[]>('/admin/feedback/', {}, true);
}
