import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Coins, HelpCircle, RotateCcw } from 'lucide-react';
import type { EduGameSessionStart } from '../../types';

interface MemoryMasterBoardProps {
  session: EduGameSessionStart;
  coinsBalance: number;
  onUnlockHint: (roundId: string) => Promise<string | null>;
  onSubmit: (answers: Record<string, unknown>) => Promise<void>;
  submitting: boolean;
  onExit: () => void;
}

interface CardTile {
  uid: string;
  pairId: string;
  kind: 'term' | 'match';
  text: string;
}

function shuffleCards(cards: CardTile[]): CardTile[] {
  const arr = [...cards];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function MemoryMasterBoard({
  session,
  coinsBalance,
  onUnlockHint,
  onSubmit,
  submitting,
  onExit,
}: MemoryMasterBoardProps) {
  const [roundIdx, setRoundIdx] = useState(0);
  const [matchedByRound, setMatchedByRound] = useState<Record<string, string[]>>({});
  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);
  const [hintsByRound, setHintsByRound] = useState<Record<string, string>>({});
  const [hintLoading, setHintLoading] = useState(false);
  const [hintError, setHintError] = useState('');

  const round = session.rounds[roundIdx];
  const pairs = useMemo(() => round?.pairs || [], [round]);

  const deck = useMemo(() => {
    const raw: CardTile[] = [];
    for (const pair of pairs) {
      raw.push({
        uid: `${round.id}_${pair.id}_term`,
        pairId: pair.id,
        kind: 'term',
        text: pair.term,
      });
      raw.push({
        uid: `${round.id}_${pair.id}_match`,
        pairId: pair.id,
        kind: 'match',
        text: pair.match,
      });
    }
    return shuffleCards(raw);
  }, [round?.id, pairs]);

  const matchedPairIds = round ? matchedByRound[round.id] || [] : [];
  const allPairsMatched = pairs.length > 0 && matchedPairIds.length >= pairs.length;

  useEffect(() => {
    setFlippedUids([]);
    setLocked(false);
    setHintError('');
  }, [roundIdx]);

  if (!round) return null;

  function handleFlip(card: CardTile) {
    if (locked || submitting) return;
    if (matchedPairIds.includes(card.pairId)) return;
    if (flippedUids.includes(card.uid)) return;

    const nextFlipped = [...flippedUids, card.uid];
    setFlippedUids(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      const first = deck.find((c) => c.uid === nextFlipped[0]);
      const second = deck.find((c) => c.uid === nextFlipped[1]);
      if (first && second && first.pairId === second.pairId) {
        setMatchedByRound((prev) => ({
          ...prev,
          [round.id]: [...(prev[round.id] || []), first.pairId],
        }));
        setFlippedUids([]);
      } else {
        setLocked(true);
        setTimeout(() => {
          setFlippedUids([]);
          setLocked(false);
        }, 700);
      }
    }
  }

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

  function handleResetRound() {
    setMatchedByRound((prev) => ({ ...prev, [round.id]: [] }));
    setFlippedUids([]);
    setLocked(false);
  }

  async function handleFinishSession() {
    const answers: Record<string, unknown> = {};
    for (const r of session.rounds) {
      answers[r.id] = {
        matchedPairs: (matchedByRound[r.id] || []).length,
      };
    }
    await onSubmit(answers);
  }

  const isLastRound = roundIdx >= session.rounds.length - 1;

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
            Matched:{' '}
            <strong className="font-mono text-slate-900">
              {matchedPairIds.length}/{pairs.length}
            </strong>
          </span>
          <span className="text-slate-300" aria-hidden="true">
            |
          </span>
          <span className="text-slate-600">
            Moves: <strong className="font-mono text-slate-900">{moves}</strong>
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
          <p className="text-sm font-medium text-slate-800 max-w-2xl">{round.prompt}</p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResetRound}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset board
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

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {deck.map((card) => {
            const isMatched = matchedPairIds.includes(card.pairId);
            const isFlipped = flippedUids.includes(card.uid);
            const revealed = isMatched || isFlipped;

            return (
              <button
                key={card.uid}
                type="button"
                onClick={() => handleFlip(card)}
                disabled={revealed || locked}
                className={`min-h-[96px] p-3.5 rounded-xl border text-center flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  isMatched
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    : isFlipped
                      ? 'bg-blue-50 border-blue-400 text-slate-900 shadow-sm'
                      : 'bg-slate-50 border-slate-200 hover:border-blue-300 hover:bg-white text-slate-500'
                }`}
              >
                {revealed ? (
                  <>
                    <span className="text-[11px] font-medium text-slate-500">
                      {card.kind === 'term' ? 'Concept' : 'Match'}
                    </span>
                    <span className="text-xs sm:text-sm font-semibold leading-snug">
                      {card.text}
                    </span>
                    {isMatched && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5" />}
                  </>
                ) : (
                  <span className="text-xs font-medium text-slate-400">Tap to reveal</span>
                )}
              </button>
            );
          })}
        </div>

        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            {allPairsMatched
              ? 'All pairs matched for this board.'
              : 'Flip two cards at a time to pair each concept with its match.'}
          </p>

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
                onClick={handleFinishSession}
                disabled={submitting}
                className="px-5 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg cursor-pointer"
              >
                {submitting ? 'Grading session...' : 'Submit & grade'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
