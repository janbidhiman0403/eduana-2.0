import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Coins,
  HelpCircle,
  Keyboard,
  UserCheck,
  Wallet,
} from 'lucide-react';
import type { EduGameSessionStart } from '../../types';

interface CreativityLifeBoardsProps {
  session: EduGameSessionStart;
  coinsBalance: number;
  onUnlockHint: (roundId: string) => Promise<string | null>;
  onSubmit: (answers: Record<string, unknown>) => Promise<void>;
  submitting: boolean;
  onExit: () => void;
}

interface AvatarProfile {
  headgear: 'cap' | 'glasses' | 'goggles' | 'hat';
  outfitColor: string;
  roomTheme: 'library' | 'lab' | 'studio' | 'observatory';
}

const AVATAR_STORAGE_KEY = 'eduana_avatar_profile_v1';

function loadSavedAvatar(): AvatarProfile {
  try {
    const raw = localStorage.getItem(AVATAR_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AvatarProfile>;
      return {
        headgear: parsed.headgear || 'cap',
        outfitColor: parsed.outfitColor || '#1d4ed8',
        roomTheme: parsed.roomTheme || 'library',
      };
    }
  } catch {
    // ignore storage failures
  }
  return { headgear: 'cap', outfitColor: '#1d4ed8', roomTheme: 'library' };
}

export function CreativityLifeBoards({
  session,
  coinsBalance,
  onUnlockHint,
  onSubmit,
  submitting,
  onExit,
}: CreativityLifeBoardsProps) {
  const [roundIdx, setRoundIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [hintsByRound, setHintsByRound] = useState<Record<string, string>>({});
  const [hintLoading, setHintLoading] = useState(false);
  const [hintError, setHintError] = useState('');

  // Typing timer tracking
  const [typingStartMs, setTypingStartMs] = useState<number | null>(null);
  const [avatar, setAvatar] = useState<AvatarProfile>(loadSavedAvatar);

  const round = session.rounds[roundIdx];

  useEffect(() => {
    setHintError('');
    setTypingStartMs(null);
  }, [round?.id]);

  useEffect(() => {
    try {
      localStorage.setItem(AVATAR_STORAGE_KEY, JSON.stringify(avatar));
    } catch {
      // ignore storage errors
    }
  }, [avatar]);

  if (!round) return null;
  const isLastRound = roundIdx >= session.rounds.length - 1;

  function setRoundAnswer(val: unknown) {
    if (!round) return;
    setAnswers((prev) => ({ ...prev, [round.id]: val }));
  }

  async function handleHintClick() {
    if (!round || hintsByRound[round.id] || hintLoading) return;
    setHintError('');
    setHintLoading(true);
    try {
      const hint = await onUnlockHint(round.id);
      if (hint) setHintsByRound((prev) => ({ ...prev, [round.id]: hint }));
    } catch (err) {
      setHintError(err instanceof Error ? err.message : 'Unable to unlock hint.');
    } finally {
      setHintLoading(false);
    }
  }

  // Budget defaults
  const budgetVal = (answers[round.id] as {
    essentials: number;
    study: number;
    savings: number;
    wants: number;
  }) || { essentials: 850, study: 150, savings: 250, wants: 750 };

  const avatarAnswerVal =
    (answers[round.id] as { answer?: string; avatar?: AvatarProfile } | undefined)?.answer || '';

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExit}
            className="p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            aria-label="Back to games library"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <p className="text-xs text-slate-500">
              {session.game.category} · {session.game.difficulty} · Challenge {roundIdx + 1} of{' '}
              {session.rounds.length}
            </p>
            <h2 className="text-base font-semibold text-slate-900">{session.game.title}</h2>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs tabular-nums">
          <span className="inline-flex items-center gap-1 text-amber-800 font-medium">
            <Coins className="w-3.5 h-3.5 text-amber-600" />
            {coinsBalance} coins
          </span>
          <button
            type="button"
            onClick={handleHintClick}
            disabled={hintLoading || Boolean(hintsByRound[round.id])}
            className="px-3 py-1.5 font-medium text-amber-900 bg-amber-50 border border-amber-200 hover:bg-amber-100 disabled:opacity-60 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 text-amber-700" />
            {hintsByRound[round.id]
              ? 'Hint unlocked'
              : hintLoading
                ? 'Unlocking...'
                : 'Hint (10 coins)'}
          </button>
        </div>
      </div>

      <div className="p-6 space-y-5">
        <p className="text-sm font-semibold text-slate-900">{round.prompt}</p>

        {hintError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
            {hintError}
          </div>
        )}
        {hintsByRound[round.id] && (
          <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl text-xs text-amber-950">
            <span className="font-semibold">Hint: </span>
            {hintsByRound[round.id]}
          </div>
        )}

        {/* 1. SPELLING BEE */}
        {round.kind === 'spelling_input' && (() => {
          const clue = String(round.config?.clue || '');
          const length = Number(round.config?.length || 8);
          const startsWith = String(round.config?.startsWith || '');
          const typed = String(answers[round.id] || '');

          return (
            <div className="space-y-4 max-w-xl">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <p className="text-xs text-slate-500">
                  Word length: <strong className="text-slate-800">{length} letters</strong> · Starts
                  with <strong className="text-slate-800 font-mono">{startsWith}</strong>
                </p>
                <p className="text-sm text-slate-800">{clue}</p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {Array.from({ length }).map((_, idx) => {
                  const ch = typed[idx] || (idx === 0 ? startsWith : '');
                  const isFilled = Boolean(typed[idx]);
                  return (
                    <span
                      key={idx}
                      className={`w-9 h-10 rounded-lg border font-mono text-sm font-semibold flex items-center justify-center uppercase ${
                        isFilled
                          ? 'bg-blue-50 border-blue-500 text-blue-900'
                          : 'bg-white border-slate-200 text-slate-300'
                      }`}
                    >
                      {ch}
                    </span>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <label htmlFor={`spell-${round.id}`} className="block text-xs font-medium text-slate-700">
                  Type exact spelling
                </label>
                <input
                  id={`spell-${round.id}`}
                  type="text"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  value={typed}
                  onChange={(e) => setRoundAnswer(e.target.value)}
                  placeholder={`Type ${length}-letter word...`}
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>
          );
        })()}

        {/* 2. STORY CREATOR */}
        {round.kind === 'story_compose' && (() => {
          const requiredWords = (round.config?.requiredWords as string[]) || [];
          const sceneTitle = String(round.config?.sceneTitle || 'Creative Story Prompt');
          const story = String(answers[round.id] || '');
          const wordCount = story.trim().split(/\s+/).filter(Boolean).length;
          const lower = story.toLowerCase();

          return (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500">Scene Setting</p>
                  <p className="text-sm font-semibold text-slate-900">{sceneTitle}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {requiredWords.map((word) => {
                    const matched = lower.includes(word.toLowerCase());
                    return (
                      <span
                        key={word}
                        className={`px-2.5 py-1 rounded-lg border text-xs font-medium inline-flex items-center gap-1 ${
                          matched
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        {matched && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                        {word}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <label htmlFor={`story-${round.id}`} className="font-medium text-slate-700">
                    Your story draft
                  </label>
                  <span
                    className={`font-mono tabular-nums ${
                      wordCount >= 18 ? 'text-emerald-700 font-semibold' : 'text-slate-500'
                    }`}
                  >
                    {wordCount} / 18+ words
                  </span>
                </div>
                <textarea
                  id={`story-${round.id}`}
                  rows={5}
                  value={story}
                  onChange={(e) => setRoundAnswer(e.target.value)}
                  placeholder="Begin your story here, naturally weaving in every prompt word..."
                  className="w-full px-3.5 py-3 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600 leading-relaxed"
                />
              </div>
            </div>
          );
        })()}

        {/* 3. BUDGET BOSS */}
        {round.kind === 'budget_allocate' && (() => {
          const totalBudget = Number(round.config?.totalBudget || 2000);
          const rules = (round.config?.rules as {
            essentialsMin: number;
            studyMin: number;
            savingsMin: number;
            wantsMax: number;
          }) || { essentialsMin: 900, studyMin: 150, savingsMin: 400, wantsMax: 550 };

          const sum =
            budgetVal.essentials + budgetVal.study + budgetVal.savings + budgetVal.wants;
          const remaining = totalBudget - sum;

          function updateCategory(key: keyof typeof budgetVal, val: number) {
            const clamped = Math.max(0, Math.min(totalBudget, val));
            setRoundAnswer({
              ...budgetVal,
              [key]: clamped,
            });
          }

          const checks = [
            {
              label: `Total allocated equals $${totalBudget}`,
              ok: sum === totalBudget,
            },
            {
              label: `Essentials at least $${rules.essentialsMin}`,
              ok: budgetVal.essentials >= rules.essentialsMin,
            },
            {
              label: `Study Tools at least $${rules.studyMin}`,
              ok: budgetVal.study >= rules.studyMin,
            },
            {
              label: `Savings at least $${rules.savingsMin} (20%+)`,
              ok: budgetVal.savings >= rules.savingsMin,
            },
            {
              label: `Lifestyle / Wants at most $${rules.wantsMax}`,
              ok: budgetVal.wants <= rules.wantsMax,
            },
          ];

          const sliders: Array<{
            key: keyof typeof budgetVal;
            label: string;
            hint: string;
            color: string;
          }> = [
            {
              key: 'essentials',
              label: 'Housing, Food & Essentials',
              hint: `Min $${rules.essentialsMin}`,
              color: 'accent-blue-700',
            },
            {
              key: 'study',
              label: 'Books & Study Tools',
              hint: `Min $${rules.studyMin}`,
              color: 'accent-indigo-600',
            },
            {
              key: 'savings',
              label: 'Emergency & Goal Savings',
              hint: `Min $${rules.savingsMin}`,
              color: 'accent-emerald-600',
            },
            {
              key: 'wants',
              label: 'Lifestyle & Entertainment',
              hint: `Max $${rules.wantsMax}`,
              color: 'accent-amber-600',
            },
          ];

          return (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 space-y-4">
                {sliders.map((item) => (
                  <div
                    key={item.key}
                    className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900">{item.label}</span>
                      <span className="text-slate-500">{item.hint}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min={0}
                        max={totalBudget}
                        step={50}
                        value={budgetVal[item.key]}
                        onChange={(e) => updateCategory(item.key, Number(e.target.value))}
                        className={`flex-1 cursor-pointer ${item.color}`}
                      />
                      <span className="font-mono text-sm font-semibold text-slate-900 w-16 text-right tabular-nums">
                        ${budgetVal[item.key]}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="lg:col-span-5 p-5 bg-white border border-slate-200 rounded-xl space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-blue-700" />
                    <span className="text-xs font-semibold text-slate-900">Monthly Summary</span>
                  </div>
                  <span
                    className={`font-mono text-sm font-semibold tabular-nums ${
                      remaining === 0
                        ? 'text-emerald-700'
                        : remaining > 0
                          ? 'text-amber-700'
                          : 'text-red-700'
                    }`}
                  >
                    ${sum} / ${totalBudget}
                  </span>
                </div>

                <p className="text-xs text-slate-600 tabular-nums">
                  {remaining === 0
                    ? 'Budget fully balanced with $0 unallocated.'
                    : remaining > 0
                      ? `$${remaining} still left to assign.`
                      : `$${Math.abs(remaining)} over budget—reduce one category.`}
                </p>

                <div className="space-y-2 pt-2 border-t border-slate-100">
                  {checks.map((c) => (
                    <div key={c.label} className="flex items-center gap-2 text-xs">
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 ${
                          c.ok ? 'text-emerald-600' : 'text-slate-300'
                        }`}
                      />
                      <span className={c.ok ? 'text-slate-800 font-medium' : 'text-slate-500'}>
                        {c.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })()}

        {/* 4. TYPING MASTER */}
        {round.kind === 'typing_sprint' && (() => {
          const passage = String(round.config?.passage || '');
          const typed = String(answers[round.id] || '');
          let matches = 0;
          for (let i = 0; i < Math.min(passage.length, typed.length); i++) {
            if (typed[i] === passage[i]) matches += 1;
          }
          const accuracy = typed.length > 0 ? Math.round((matches / typed.length) * 100) : 100;
          const elapsedMin = typingStartMs
            ? Math.max(0.05, (Date.now() - typingStartMs) / 60000)
            : 0;
          const wpm =
            typingStartMs && typed.length > 0 ? Math.round(typed.length / 5 / elapsedMin) : 0;

          return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs tabular-nums">
                <div className="flex items-center gap-2 font-medium text-slate-700">
                  <Keyboard className="w-4 h-4 text-blue-700" />
                  Live Typing Meter
                </div>
                <div className="flex items-center gap-4 font-mono">
                  <span>
                    Speed: <strong className="text-slate-900">{wpm} WPM</strong>
                  </span>
                  <span>
                    Accuracy:{' '}
                    <strong
                      className={accuracy >= 85 ? 'text-emerald-700' : 'text-red-700'}
                    >
                      {accuracy}%
                    </strong>
                  </span>
                  <span>
                    Progress:{' '}
                    <strong className="text-slate-900">
                      {Math.min(typed.length, passage.length)}/{passage.length}
                    </strong>
                  </span>
                </div>
              </div>

              <div className="p-4 bg-slate-900 text-slate-200 rounded-xl font-mono text-sm leading-relaxed tracking-wide select-none">
                {passage.split('').map((char, i) => {
                  let cls = 'text-slate-400';
                  if (i < typed.length) {
                    cls = typed[i] === char ? 'text-emerald-400' : 'text-red-400 bg-red-950/60';
                  } else if (i === typed.length) {
                    cls = 'text-white underline decoration-blue-400';
                  }
                  return (
                    <span key={i} className={cls}>
                      {char}
                    </span>
                  );
                })}
              </div>

              <textarea
                rows={3}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                value={typed}
                onChange={(e) => {
                  if (!typingStartMs && e.target.value.length > 0) {
                    setTypingStartMs(Date.now());
                  }
                  setRoundAnswer(e.target.value);
                }}
                placeholder="Start typing the highlighted line above..."
                className="w-full px-3.5 py-2.5 font-mono text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600"
              />
            </div>
          );
        })()}

        {/* 5. AVATAR ACADEMY */}
        {round.kind === 'avatar_mission' && (() => {
          const question = String(round.config?.challengeQuestion || '');
          const options = (round.config?.challengeOptions as string[]) || [];
          const roomBg: Record<AvatarProfile['roomTheme'], string> = {
            library: 'from-amber-50 to-stone-100 border-amber-200',
            lab: 'from-sky-50 to-slate-100 border-sky-200',
            studio: 'from-indigo-50 to-slate-100 border-indigo-200',
            observatory: 'from-slate-800 to-indigo-950 border-slate-700 text-white',
          };

          function selectAvatarPatch(patch: Partial<AvatarProfile>) {
            const next = { ...avatar, ...patch };
            setAvatar(next);
            setRoundAnswer({ answer: avatarAnswerVal, avatar: next });
          }

          return (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                <div
                  className={`md:col-span-5 p-6 rounded-2xl border bg-gradient-to-br flex flex-col items-center justify-center gap-3 ${
                    roomBg[avatar.roomTheme]
                  }`}
                >
                  <svg viewBox="0 0 120 120" className="w-28 h-28">
                    <circle cx="60" cy="60" r="54" fill="rgba(255,255,255,0.22)" />
                    {/* Shoulders / Outfit */}
                    <path
                      d="M28 106 C28 82 92 82 92 106 Z"
                      fill={avatar.outfitColor}
                    />
                    {/* Head */}
                    <circle cx="60" cy="54" r="21" fill="#fde68a" stroke="#1e293b" strokeWidth="2" />
                    {/* Eyes */}
                    <circle cx="53" cy="53" r="2.3" fill="#0f172a" />
                    <circle cx="67" cy="53" r="2.3" fill="#0f172a" />
                    {/* Smile */}
                    <path
                      d="M54 62 Q60 67 66 62"
                      fill="none"
                      stroke="#0f172a"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    {/* Headgear */}
                    {avatar.headgear === 'cap' && (
                      <g>
                        <polygon points="36,36 60,25 84,36 60,44" fill="#1e293b" />
                        <rect x="46" y="37" width="28" height="6" rx="2" fill="#334155" />
                      </g>
                    )}
                    {avatar.headgear === 'glasses' && (
                      <g fill="none" stroke="#1e293b" strokeWidth="2">
                        <circle cx="52" cy="53" r="6" />
                        <circle cx="68" cy="53" r="6" />
                        <line x1="58" y1="53" x2="62" y2="53" />
                      </g>
                    )}
                    {avatar.headgear === 'goggles' && (
                      <g fill="rgba(56,189,248,0.35)" stroke="#0284c7" strokeWidth="2.5">
                        <rect x="44" y="47" width="14" height="11" rx="4" />
                        <rect x="62" y="47" width="14" height="11" rx="4" />
                      </g>
                    )}
                    {avatar.headgear === 'hat' && (
                      <g>
                        <ellipse cx="60" cy="36" rx="26" ry="5" fill="#92400e" />
                        <rect x="46" y="23" width="28" height="13" rx="4" fill="#b45309" />
                      </g>
                    )}
                  </svg>
                  <div className="text-center">
                    <p className="text-xs font-semibold inline-flex items-center gap-1">
                      <UserCheck className="w-3.5 h-3.5" />
                      Scholar Studio Preview
                    </p>
                    <p className="text-[11px] opacity-80 capitalize">
                      Room: {avatar.roomTheme} · Saved locally
                    </p>
                  </div>
                </div>

                <div className="md:col-span-7 space-y-4">
                  <div>
                    <p className="text-xs font-medium text-slate-700 mb-1.5">Scholar accessory</p>
                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          { id: 'cap', label: 'Scholar Cap' },
                          { id: 'glasses', label: 'Study Glasses' },
                          { id: 'goggles', label: 'Lab Goggles' },
                          { id: 'hat', label: 'Explorer Hat' },
                        ] as const
                      ).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => selectAvatarPatch({ headgear: item.id })}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                            avatar.headgear === item.id
                              ? 'bg-blue-700 border-blue-700 text-white'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-slate-700 mb-1.5">Outfit accent</p>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { hex: '#1d4ed8', label: 'Royal Blue' },
                        { hex: '#047857', label: 'Emerald' },
                        { hex: '#b45309', label: 'Amber' },
                        { hex: '#334155', label: 'Slate' },
                      ].map((clr) => (
                        <button
                          key={clr.hex}
                          type="button"
                          onClick={() => selectAvatarPatch({ outfitColor: clr.hex })}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg border inline-flex items-center gap-1.5 cursor-pointer ${
                            avatar.outfitColor === clr.hex
                              ? 'border-slate-900 bg-slate-100 text-slate-900'
                              : 'border-slate-200 bg-white text-slate-700'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: clr.hex }}
                          />
                          {clr.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-slate-700 mb-1.5">Virtual room theme</p>
                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          { id: 'library', label: 'Birch Library' },
                          { id: 'lab', label: 'Science Lab' },
                          { id: 'studio', label: 'Code Studio' },
                          { id: 'observatory', label: 'Observatory' },
                        ] as const
                      ).map((rm) => (
                        <button
                          key={rm.id}
                          type="button"
                          onClick={() => selectAvatarPatch({ roomTheme: rm.id })}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                            avatar.roomTheme === rm.id
                              ? 'bg-blue-700 border-blue-700 text-white'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {rm.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <p className="text-xs font-semibold text-blue-800 inline-flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5" />
                  Academy Readiness Mission
                </p>
                <p className="text-sm font-semibold text-slate-900">{question}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {options.map((opt) => {
                    const selected = avatarAnswerVal === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setRoundAnswer({ answer: opt, avatar })}
                        className={`p-3.5 rounded-xl border text-left text-xs font-medium transition-colors cursor-pointer ${
                          selected
                            ? 'bg-blue-50 border-blue-600 text-slate-900'
                            : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })()}

        <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setRoundIdx((i) => Math.max(0, i - 1))}
            disabled={roundIdx === 0}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg cursor-pointer"
          >
            Previous
          </button>

          {!isLastRound ? (
            <button
              type="button"
              onClick={() => setRoundIdx((i) => i + 1)}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
            >
              Next challenge
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSubmit(answers)}
              disabled={submitting}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg cursor-pointer"
            >
              {submitting ? 'Grading submission...' : 'Submit & claim rewards'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
