import { useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../api/client';
import type { LearnerProfile, LearningBand, LevelItem, User } from '../types';

interface AuthModalProps {
  open: boolean;
  learningBands: LearningBand[];
  levels: LevelItem[];
  onClose: () => void;
  onSuccess: (payload: {
    user: User;
    profile: LearnerProfile | null;
    totalPoints: number;
  }) => void;
}

type AuthMode = 'login' | 'register' | 'forgot';

export function AuthModal({
  open,
  learningBands,
  levels,
  onClose,
  onSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [bandId, setBandId] = useState(learningBands[2]?.id || learningBands[0]?.id || '');
  const [levelId, setLevelId] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [issuedCodePreview, setIssuedCodePreview] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (!open) return null;

  const bandLevels = levels.filter((l) => l.learningBandId === bandId);
  const activeLevelId =
    bandLevels.some((l) => l.id === levelId) ? levelId : bandLevels[0]?.id || '';

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await api.post<{
        user: User;
        profile: LearnerProfile | null;
        totalPoints: number;
      }>('/api/auth/login', { email, password });
      onSuccess(data);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin(demoEmail: string, demoPassword: string) {
    setError(null);
    setLoading(true);
    try {
      const data = await api.post<{
        user: User;
        profile: LearnerProfile | null;
        totalPoints: number;
      }>('/api/auth/login', { email: demoEmail, password: demoPassword });
      onSuccess(data);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await api.post<{
        user: User;
        profile: LearnerProfile | null;
        totalPoints: number;
      }>('/api/auth/register', {
        name,
        email,
        password,
        learningBandId: bandId,
        levelId: activeLevelId,
      });
      onSuccess(data);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setLoading(false);
    }
  }

  async function handleRequestReset(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const data = await api.post<{
        message: string;
        verificationCode?: string;
      }>('/api/auth/forgot-password', { email });
      setNotice(data.message);
      if (data.verificationCode) {
        setIssuedCodePreview(data.verificationCode);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to request password reset.');
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmReset(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const data = await api.post<{ message: string }>('/api/auth/reset-password', {
        email,
        code: resetCode,
        newPassword,
      });
      setNotice(data.message);
      setIssuedCodePreview(null);
      setMode('login');
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset password.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-dialog-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 sm:p-7 shadow-xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 id="auth-dialog-title" className="font-editorial text-2xl font-semibold text-slate-900">
              {mode === 'login' && 'Sign in to EduAna'}
              {mode === 'register' && 'Create a learner account'}
              {mode === 'forgot' && 'Recover account access'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {mode === 'login' && 'Pick up your study guides, quizzes, and saved notes.'}
              {mode === 'register' && 'Choose your starting stage—you can adjust it anytime.'}
              {mode === 'forgot' && 'Generate a short-lived verification code to set a new password.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg mt-4">
          {(
            [
              { id: 'login', label: 'Sign in' },
              { id: 'register', label: 'Register' },
              { id: 'forgot', label: 'Reset' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setMode(tab.id);
                setError(null);
                setNotice(null);
              }}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                mode === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
            {error}
          </div>
        )}
        {notice && (
          <div className="mt-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
            {notice}
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-medium text-slate-700 mb-1">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-medium text-slate-700 mb-1">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>

            <div className="pt-4 border-t border-slate-100 space-y-2">
              <p className="text-xs font-medium text-slate-500">
                Sample workspace accounts for quick exploration
              </p>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoLogin('maya.patel@eduana.local', 'LearnerPass!2026')}
                  className="w-full px-3.5 py-2 text-left text-xs bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  <span className="font-semibold text-slate-900">Maya Patel</span>
                  <span className="text-slate-500"> · Middle School Learner</span>
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoLogin('arjun.mehta@eduana.local', 'AdminPass!2026')}
                  className="w-full px-3.5 py-2 text-left text-xs bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  <span className="font-semibold text-slate-900">Arjun Mehta</span>
                  <span className="text-slate-500"> · Curriculum Administrator</span>
                </button>
              </div>
            </div>
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={handleRegister} className="mt-5 space-y-4">
            <div>
              <label htmlFor="reg-name" className="block text-xs font-medium text-slate-700 mb-1">
                Full name
              </label>
              <input
                id="reg-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rohan Sharma"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-xs font-medium text-slate-700 mb-1">
                Email address
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-xs font-medium text-slate-700 mb-1">
                Password (8+ characters)
              </label>
              <input
                id="reg-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a strong password"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="reg-band" className="block text-xs font-medium text-slate-700 mb-1">
                  Learning stage
                </label>
                <select
                  id="reg-band"
                  value={bandId}
                  onChange={(e) => {
                    setBandId(e.target.value);
                    setLevelId('');
                  }}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                >
                  {learningBands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="reg-level" className="block text-xs font-medium text-slate-700 mb-1">
                  Level
                </label>
                <select
                  id="reg-level"
                  value={activeLevelId}
                  onChange={(e) => setLevelId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                >
                  {bandLevels.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {loading ? 'Creating account...' : 'Create learner account'}
            </button>
          </form>
        )}

        {mode === 'forgot' && (
          <div className="mt-5 space-y-5">
            <form onSubmit={handleRequestReset} className="space-y-3">
              <div>
                <label htmlFor="reset-email" className="block text-xs font-medium text-slate-700 mb-1">
                  Account email
                </label>
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2 px-4 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Request verification code
              </button>
            </form>

            {issuedCodePreview && (
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
                Verification code:{' '}
                <span className="font-mono font-semibold text-slate-900">
                  {issuedCodePreview}
                </span>
              </div>
            )}

            <form onSubmit={handleConfirmReset} className="space-y-3 pt-3 border-t border-slate-100">
              <div>
                <label htmlFor="reset-code" className="block text-xs font-medium text-slate-700 mb-1">
                  Verification code
                </label>
                <input
                  id="reset-code"
                  type="text"
                  required
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder="8-character code"
                  className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>
              <div>
                <label htmlFor="reset-new-pass" className="block text-xs font-medium text-slate-700 mb-1">
                  New password (8+ characters)
                </label>
                <input
                  id="reset-new-pass"
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                Update password
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
