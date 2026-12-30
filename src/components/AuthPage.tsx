import { useState, type FormEvent } from 'react';
import { ArrowLeft, Info, Lock, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { isDjangoConfigured } from '../services/signBridgeApi';
import type { AppView, UserRole } from '../types';

interface AuthPageProps {
  onNavigate: (view: AppView) => void;
}

export function AuthPage({ onNavigate }: AuthPageProps) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('student');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const backendConfigured = isDjangoConfigured();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!username.trim() || !password) {
      setError('Please enter your username and password.');
      return;
    }

    if (mode === 'register' && (!email.trim() || password.length < 8)) {
      setError('Registration requires a valid email and a password of at least 8 characters.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        await login(username.trim(), password);
      } else {
        await register({
          username: username.trim(),
          email: email.trim(),
          password,
          role,
          fullName: fullName.trim() || undefined,
        });
      }
      onNavigate('history');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Authentication failed. Check your Django server connection.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex-1 bg-slate-50/60 py-10 sm:py-14">
      <div className="max-w-md mx-auto px-4 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-800 transition-colors mb-5"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Home</span>
        </button>

        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700">
              <Lock className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900">
                {mode === 'login' ? 'Sign In' : 'Create Account'}
              </h1>
              <p className="text-xs text-slate-500">
                JWT Authentication via Django REST Framework
              </p>
            </div>
          </div>

          {!backendConfigured && (
            <div className="mt-4 rounded-lg bg-blue-50 border border-blue-200 px-3.5 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-slate-700">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-blue-700" aria-hidden="true" />
              <span>
                The optional Django REST backend is not currently connected, so sign-in
                and registration are unavailable in this preview. Public camera,
                MediaPipe, and ISL Dictionary features remain ready to use.
              </span>
            </div>
          )}

          {/* Mode Toggle */}
          <div className="mt-6 grid grid-cols-2 gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`py-2 text-sm font-medium rounded-md transition-colors ${
                mode === 'login'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`py-2 text-sm font-medium rounded-md transition-colors ${
                mode === 'register'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="auth-username"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Username
              </label>
              <input
                id="auth-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            {mode === 'register' && (
              <>
                <div>
                  <label
                    htmlFor="auth-fullname"
                    className="block text-sm font-medium text-slate-700 mb-1"
                  >
                    Full name (optional)
                  </label>
                  <input
                    id="auth-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-sm font-medium text-slate-700 mb-1"
                  >
                    Email address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-role"
                    className="block text-sm font-medium text-slate-700 mb-1"
                  >
                    Account role
                  </label>
                  <select
                    id="auth-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  >
                    <option value="student">User / Student</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>
              </>
            )}

            <div>
              <label
                htmlFor="auth-password"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-800"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm sm:text-base font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors min-h-[44px]"
            >
              <UserCheck className="w-4 h-4" aria-hidden="true" />
              <span>
                {loading
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Sign In'
                    : 'Create Account'}
              </span>
            </button>
          </form>

          <p className="mt-5 text-xs text-slate-500 text-center">
            Public communication tools remain accessible without an account. Sign in to
            save recognition history and submit feedback.
          </p>
        </div>
      </div>
    </main>
  );
}
