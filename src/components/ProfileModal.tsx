import { useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../api/client';
import type { LearnerProfile, LearningBand, LevelItem, User } from '../types';

interface ProfileModalProps {
  open: boolean;
  user: User;
  profile: LearnerProfile | null;
  learningBands: LearningBand[];
  levels: LevelItem[];
  onClose: () => void;
  onUpdated: (payload: {
    user: User;
    profile: LearnerProfile;
    totalPoints: number;
  }) => void;
}

export function ProfileModal({
  open,
  user,
  profile,
  learningBands,
  levels,
  onClose,
  onUpdated,
}: ProfileModalProps) {
  const [name, setName] = useState(user.name);
  const [bandId, setBandId] = useState(
    profile?.learningBandId || learningBands[0]?.id || ''
  );
  const [levelId, setLevelId] = useState(profile?.levelId || '');
  const [preferredLanguage, setPreferredLanguage] = useState(
    profile?.preferredLanguage || 'English'
  );
  const [studyGoal, setStudyGoal] = useState(profile?.studyGoal || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const bandLevels = levels.filter((l) => l.learningBandId === bandId);
  const activeLevelId =
    bandLevels.some((l) => l.id === levelId) ? levelId : bandLevels[0]?.id || '';

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const updated = await api.patch<{
        user: User;
        profile: LearnerProfile;
        totalPoints: number;
      }>('/api/me/profile', {
        name,
        learningBandId: bandId,
        levelId: activeLevelId,
        preferredLanguage,
        studyGoal,
      });
      onUpdated(updated);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-dialog-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 sm:p-7 shadow-xl">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 id="profile-dialog-title" className="font-editorial text-2xl font-semibold text-slate-900">
              Learning stage & profile
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Set your active stage to tailor your recommended reading and quizzes.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile settings"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-medium text-slate-700 mb-1">
              Display name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="prof-band" className="block text-xs font-medium text-slate-700 mb-1">
                Learning stage
              </label>
              <select
                id="prof-band"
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
              <label htmlFor="prof-level" className="block text-xs font-medium text-slate-700 mb-1">
                Level
              </label>
              <select
                id="prof-level"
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

          <div>
            <label htmlFor="prof-lang" className="block text-xs font-medium text-slate-700 mb-1">
              Preferred reading language
            </label>
            <input
              id="prof-lang"
              type="text"
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
          </div>

          <div>
            <label htmlFor="prof-goal" className="block text-xs font-medium text-slate-700 mb-1">
              Current study focus
            </label>
            <input
              id="prof-goal"
              type="text"
              maxLength={160}
              value={studyGoal}
              onChange={(e) => setStudyGoal(e.target.value)}
              placeholder="e.g. Revise algebra and biology before Friday"
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
