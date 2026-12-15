import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Clock, Coins, HelpCircle } from 'lucide-react';
import type { EduGameSessionStart } from '../../types';

interface StandardRoundBoardProps {
  session: EduGameSessionStart;
  coinsBalance: number;
  onUnlockHint: (roundId: string) => Promise<string | null>;
  onSubmit: (answers: Record<string, unknown>) => Promise<void>;
  submitting: boolean;
  onExit: () => void;
}

export function StandardRoundBoard({
  session,
  coinsBalance,
  onUnlockHint,
  onSubmit,
  submitting,
  onExit,
}: StandardRoundBoardProps) {
  const [roundIdx, setRoundIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [hintsByRound, setHintsByRound] = useState<Record<string, string>>({});
  const [hintLoading, setHintLoading] = useState(false);
  const [hintError, setHintError] = useState('');
  const [secondsLeft, setSecondsLeft] = useState<number | null>(
    session.game.timedSeconds ?? null
  );
  const autoSubmittedRef = useRef(false);

  const answersRef = useRef(answers);
  answersRef.current = answers;

  useEffect(() => {
    if (secondsLeft === null) return;
    if (secondsLeft <= 0) {
      if (!autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        void onSubmit(answersRef.current);
      }
      return;
    }
    const timer = setTimeout(() => {
      setSecondsLeft((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft, onSubmit]);

  const round = session.rounds[roundIdx];
  if (!round) return null;

  const selected = answers[round.id] || '';
  const answeredCount = session.rounds.filter((r) => Boolean(answers[r.id])).length;
  const isLastRound = roundIdx >= session.rounds.length - 1;

  async function handleHintClick() {
    if (!round || hintsByRound[round.id] || hintLoading) return;
    setHintError('');
    setHintLoading(true);
    try {
      const hint = await onUnlockHint(round.id);
      if (hint) {
        setHintsByRound((prev) => ({ ...prev, [round.id]: hint }));
      }
    } catch (err) {
      setHintError(err instanceof Error ? err.message : 'Unable to unlock hint.');
    } finally {
      setHintLoading(false);
    }
  }

  function formatTimer(secs: number): string {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins}:${String(rem).padStart(2, '0')}`;
  }

function renderVisualHud(
  visualTag: string | undefined,
  roundIdx: number,
  totalRounds: number,
  answeredCount: number
) {
  if (!visualTag) return null;

  if (visualTag === 'math_racer') {
    const progressPct = Math.round(((roundIdx + 1) / Math.max(1, totalRounds)) * 100);
    return (
      <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
        <div className="flex items-center justify-between text-xs font-medium text-slate-700 tabular-nums">
          <span>Speed Track · Checkpoint {roundIdx + 1} of {totalRounds}</span>
          <span className="font-mono text-blue-700">{progressPct}% distance</span>
        </div>
        <div className="relative h-4 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-700 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="flex justify-between text-[11px] font-mono text-slate-500">
          <span>START</span>
          <span>LAP 1</span>
          <span>LAP 2</span>
          <span>FINISH</span>
        </div>
      </div>
    );
  }

  if (visualTag === 'space_mission') {
    const stations = ['Inner Orbit', 'Gas Giants', 'Deep Space'];
    return (
      <div className="p-4 bg-slate-900 text-slate-100 rounded-xl flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] text-sky-300 font-medium">Orbital Telemetry</p>
          <p className="text-xs font-semibold">
            Sector: {stations[roundIdx % stations.length]}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {stations.map((st, idx) => (
            <div
              key={st}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border ${
                idx === roundIdx
                  ? 'bg-sky-500 border-sky-400 text-slate-950'
                  : idx < roundIdx
                    ? 'bg-emerald-900/60 border-emerald-500 text-emerald-200'
                    : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}
            >
              {st}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (visualTag === 'edu_escape_room' || visualTag === 'cyber_escape_room') {
    return (
      <div className="p-4 bg-slate-900 text-white rounded-xl flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] text-amber-300 font-medium">
            {visualTag === 'cyber_escape_room' ? 'Security Vault Locks' : 'Chamber Vault Locks'}
          </p>
          <p className="text-xs text-slate-300 tabular-nums">
            {answeredCount} of {totalRounds} doors armed
          </p>
        </div>
        <div className="flex items-center gap-2">
          {Array.from({ length: totalRounds }).map((_, idx) => (
            <span
              key={idx}
              className={`px-3 py-1 rounded-lg text-xs font-mono border ${
                idx === roundIdx
                  ? 'bg-amber-400 text-slate-950 border-amber-300 font-semibold'
                  : idx < answeredCount
                    ? 'bg-emerald-600/30 border-emerald-400 text-emerald-200'
                    : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}
            >
              Door {idx + 1}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (visualTag === 'learning_kingdom') {
    const realms = ['Logic Citadel', 'Number Valley', 'Science Harbor', 'Code Forge'];
    return (
      <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-xl flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-semibold text-indigo-950">
          Realm Map · {realms[roundIdx % realms.length]}
        </span>
        <div className="flex flex-wrap gap-1.5">
          {realms.map((realm, idx) => (
            <span
              key={realm}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium ${
                idx === roundIdx
                  ? 'bg-indigo-700 text-white'
                  : idx < roundIdx
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-white text-slate-600 border border-indigo-100'
              }`}
            >
              {realm}
            </span>
          ))}
        </div>
      </div>
    );
  }

  const labelMap: Record<string, { title: string; subtitle: string }> = {
    startup_simulator: {
      title: 'Venture Boardroom',
      subtitle: `Quarter ${roundIdx + 1} strategic decision`,
    },
    treasure_hunt: {
      title: 'Expedition Trail',
      subtitle: `Coordinate clue ${roundIdx + 1} of ${totalRounds}`,
    },
    number_ninja: {
      title: 'Arithmetic Dojo',
      subtitle: `Combo round ${roundIdx + 1} of ${totalRounds}`,
    },
    calculation_countdown: {
      title: 'Rapid Sprint',
      subtitle: `Question ${roundIdx + 1} of ${totalRounds}`,
    },
    sql_detective: {
      title: 'Database Terminal',
      subtitle: 'Inspect schema & select accurate SQL query',
    },
    grammar_detective: {
      title: 'Editorial Desk',
      subtitle: 'Inspect syntax, agreement, and punctuation',
    },
    pattern_master: {
      title: 'Pattern Matrix',
      subtitle: `Sequence ${roundIdx + 1} of ${totalRounds}`,
    },
  };

  const info = labelMap[visualTag];
  if (!info) return null;

  return (
    <div className="px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3 text-xs">
      <span className="font-semibold text-slate-900">{info.title}</span>
      <span className="text-slate-600 tabular-nums">{info.subtitle}</span>
    </div>
  );
}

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
          {secondsLeft !== null && (
            <span
              className={`inline-flex items-center gap-1.5 font-mono font-semibold px-2.5 py-1 rounded-lg border ${
                secondsLeft <= 20
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : 'bg-slate-100 border-slate-200 text-slate-800'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              {formatTimer(secondsLeft)}
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-amber-800 font-medium">
            <Coins className="w-3.5 h-3.5 text-amber-600" />
            {coinsBalance} coins
          </span>
        </div>
      </div>

      {/* Progress strip */}
      <div className="h-1 bg-slate-100">
        <div
          className="h-full bg-blue-600 transition-all duration-300"
          style={{ width: `${((roundIdx + 1) / Math.max(1, session.rounds.length)) * 100}%` }}
        />
      </div>

      <div className="p-6 space-y-5">
        {renderVisualHud(round.visualTag, roundIdx, session.rounds.length, answeredCount)}

        <div className="flex flex-wrap items-start justify-between gap-4">
          <h3 className="text-base font-semibold text-slate-900 leading-snug max-w-2xl">
            {round.prompt}
          </h3>
          <button
            type="button"
            onClick={handleHintClick}
            disabled={hintLoading || Boolean(hintsByRound[round.id])}
            className="px-3 py-1.5 text-xs font-medium text-amber-900 bg-amber-50 border border-amber-200 hover:bg-amber-100 disabled:opacity-60 rounded-lg inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 text-amber-700" />
            {hintsByRound[round.id]
              ? 'Hint unlocked'
              : hintLoading
                ? 'Unlocking...'
                : 'Hint (10 coins)'}
          </button>
        </div>

        {round.codeSnippet && (
          <pre className="p-4 bg-slate-900 text-slate-100 rounded-xl font-mono text-xs sm:text-sm overflow-x-auto leading-relaxed border border-slate-800">
            <code>{round.codeSnippet}</code>
          </pre>
        )}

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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(round.options || []).map((option, idx) => {
            const isSelected = selected === option;
            const letter = String.fromCharCode(65 + idx);
            return (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setHintError('');
                  setAnswers((prev) => ({ ...prev, [round.id]: option }));
                }}
                className={`p-4 rounded-xl border text-left flex items-start gap-3 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-blue-50 border-blue-600 text-slate-900'
                    : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60 text-slate-800'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-md text-xs font-mono font-semibold flex items-center justify-center shrink-0 ${
                    isSelected
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {letter}
                </span>
                <span className="text-sm font-medium leading-snug">{option}</span>
              </button>
            );
          })}
        </div>

        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRoundIdx((i) => Math.max(0, i - 1))}
              disabled={roundIdx === 0}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg cursor-pointer"
            >
              Previous
            </button>
            <span className="text-xs text-slate-500 tabular-nums ml-2">
              {answeredCount} of {session.rounds.length} answered
            </span>
          </div>

          <div className="flex items-center gap-2.5">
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
                disabled={submitting || answeredCount === 0}
                className="px-5 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg cursor-pointer"
              >
                {submitting ? 'Grading answers...' : 'Submit & view explanation'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
