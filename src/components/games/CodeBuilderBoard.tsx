import { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Coins,
  HelpCircle,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import type { EduGameSessionStart } from '../../types';

interface CodeBuilderBoardProps {
  session: EduGameSessionStart;
  coinsBalance: number;
  onUnlockHint: (roundId: string) => Promise<string | null>;
  onSubmit: (answers: Record<string, unknown>) => Promise<void>;
  submitting: boolean;
  onExit: () => void;
}

export function CodeBuilderBoard({
  session,
  coinsBalance,
  onUnlockHint,
  onSubmit,
  submitting,
  onExit,
}: CodeBuilderBoardProps) {
  const [roundIdx, setRoundIdx] = useState(0);
  const [sequencesByRound, setSequencesByRound] = useState<Record<string, string[]>>({});
  const [hintsByRound, setHintsByRound] = useState<Record<string, string>>({});
  const [hintLoading, setHintLoading] = useState(false);
  const [hintError, setHintError] = useState('');

  const round = session.rounds[roundIdx];
  if (!round) return null;

  const allBlocks = round.blocks || [];
  const currentSeq = sequencesByRound[round.id] || [];

  // Handle duplicate-safe remaining blocks by counting occurrences
  const remainingBlocks: string[] = [];
  const usedCounts = new Map<string, number>();
  for (const line of currentSeq) {
    usedCounts.set(line, (usedCounts.get(line) || 0) + 1);
  }
  const seenCounts = new Map<string, number>();
  for (const block of allBlocks) {
    const seen = seenCounts.get(block) || 0;
    const used = usedCounts.get(block) || 0;
    if (seen < used) {
      seenCounts.set(block, seen + 1);
    } else {
      remainingBlocks.push(block);
    }
  }

  function addBlock(line: string) {
    setSequencesByRound((prev) => ({
      ...prev,
      [round.id]: [...(prev[round.id] || []), line],
    }));
  }

  function removeAt(index: number) {
    setSequencesByRound((prev) => {
      const copy = [...(prev[round.id] || [])];
      copy.splice(index, 1);
      return { ...prev, [round.id]: copy };
    });
  }

  function moveLine(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= currentSeq.length) return;
    setSequencesByRound((prev) => {
      const copy = [...(prev[round.id] || [])];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return { ...prev, [round.id]: copy };
    });
  }

  function resetRound() {
    setSequencesByRound((prev) => ({ ...prev, [round.id]: [] }));
  }

  async function handleHintClick() {
    if (hintsByRound[round.id] || hintLoading) return;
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

  async function handleSubmit() {
    const answers: Record<string, unknown> = {};
    for (const r of session.rounds) {
      answers[r.id] = sequencesByRound[r.id] || [];
    }
    await onSubmit(answers);
  }

  const isLastRound = roundIdx >= session.rounds.length - 1;
  const allRoundsHaveBlocks = session.rounds.every(
    (r) => (sequencesByRound[r.id] || []).length === (r.blocks || []).length
  );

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
              {session.game.category} · {session.game.difficulty} · Round {roundIdx + 1} of{' '}
              {session.rounds.length}
            </p>
            <h2 className="text-base font-semibold text-slate-900">{session.game.title}</h2>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs tabular-nums">
          <span className="text-slate-600">
            Lines placed:{' '}
            <strong className="font-mono text-slate-900">
              {currentSeq.length}/{allBlocks.length}
            </strong>
          </span>
          <span className="text-slate-300" aria-hidden="true">
            |
          </span>
          <span className="inline-flex items-center gap-1 text-amber-800 font-medium">
            <Coins className="w-3.5 h-3.5 text-amber-600" />
            {coinsBalance} coins
          </span>
        </div>
      </div>

      <div className="p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <p className="text-sm font-medium text-slate-900 max-w-2xl">{round.prompt}</p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={resetRound}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear lines
            </button>
            <button
              type="button"
              onClick={handleHintClick}
              disabled={hintLoading || Boolean(hintsByRound[round.id])}
              className="px-3 py-1.5 text-xs font-medium text-amber-900 bg-amber-50 border border-amber-200 hover:bg-amber-100 disabled:opacity-60 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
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

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Assembled Code Sequence */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-700">
              Your program sequence ({currentSeq.length}/{allBlocks.length})
            </h3>
            <div className="bg-slate-900 rounded-xl p-4 min-h-[220px] space-y-2 border border-slate-800">
              {currentSeq.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">
                  Select code blocks from the right panel in execution order.
                </p>
              ) : (
                currentSeq.map((line, idx) => (
                  <div
                    key={`${line}-${idx}`}
                    className="flex items-center justify-between gap-2 bg-slate-800/90 border border-slate-700 rounded-lg px-3 py-2 text-slate-100"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums w-5">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <pre className="font-mono text-xs text-emerald-300 overflow-x-auto whitespace-pre">
                        {line}
                      </pre>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveLine(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Move line up"
                        className="p-1 rounded text-slate-300 hover:bg-slate-700 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveLine(idx, 1)}
                        disabled={idx === currentSeq.length - 1}
                        aria-label="Move line down"
                        className="p-1 rounded text-slate-300 hover:bg-slate-700 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeAt(idx)}
                        aria-label="Remove line"
                        className="p-1 rounded text-slate-400 hover:bg-slate-700 hover:text-red-300 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Available Blocks Pool */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-700">
              Available code blocks ({remainingBlocks.length} left)
            </h3>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 min-h-[220px] space-y-2">
              {remainingBlocks.length === 0 ? (
                <p className="text-xs text-emerald-700 py-8 text-center font-medium">
                  All blocks placed. Review indentation and order on the left, then proceed.
                </p>
              ) : (
                remainingBlocks.map((block, idx) => (
                  <button
                    key={`${block}-${idx}`}
                    type="button"
                    onClick={() => addBlock(block)}
                    className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 bg-white border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 rounded-lg text-left transition-colors cursor-pointer"
                  >
                    <pre className="font-mono text-xs text-slate-800 whitespace-pre overflow-x-auto">
                      {block}
                    </pre>
                    <Plus className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {roundIdx > 0 && (
              <button
                type="button"
                onClick={() => setRoundIdx((i) => i - 1)}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                Previous round
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {!isLastRound ? (
              <button
                type="button"
                onClick={() => setRoundIdx((i) => i + 1)}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
              >
                Next round
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting || !allRoundsHaveBlocks}
                className="px-5 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg cursor-pointer"
              >
                {submitting ? 'Checking code...' : 'Submit & grade'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
