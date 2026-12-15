import { useEffect, useState } from 'react';
import { ArrowLeft, Coins, HelpCircle, RotateCcw } from 'lucide-react';
import type { EduGameSessionStart } from '../../types';

interface GridPuzzleBoardProps {
  session: EduGameSessionStart;
  coinsBalance: number;
  onUnlockHint: (roundId: string) => Promise<string | null>;
  onSubmit: (answers: Record<string, unknown>) => Promise<void>;
  submitting: boolean;
  onExit: () => void;
}

export function GridPuzzleBoard({
  session,
  coinsBalance,
  onUnlockHint,
  onSubmit,
  submitting,
  onExit,
}: GridPuzzleBoardProps) {
  const [roundIdx, setRoundIdx] = useState(0);
  const [gridsByRound, setGridsByRound] = useState<Record<string, number[][]>>({});
  const [selectedCell, setSelectedCell] = useState<[number, number] | null>(null);
  const [hintsByRound, setHintsByRound] = useState<Record<string, string>>({});
  const [hintLoading, setHintLoading] = useState(false);
  const [hintError, setHintError] = useState('');

  const round = session.rounds[roundIdx];

  useEffect(() => {
    setSelectedCell(null);
    setHintError('');
    if (!round) return;
    setGridsByRound((prev) => {
      if (prev[round.id]) return prev;
      if (round.kind === 'sudoku_grid') {
        const puzzle = (round.config?.puzzle as number[][]) || [];
        return { ...prev, [round.id]: puzzle.map((r) => [...r]) };
      }
      const size = Number(round.config?.size || 5);
      return {
        ...prev,
        [round.id]: Array.from({ length: size }, () => Array(size).fill(0)),
      };
    });
  }, [round]);

  if (!round) return null;

  const grid = gridsByRound[round.id] || [];
  const isSudoku = round.kind === 'sudoku_grid';
  const basePuzzle = (round.config?.puzzle as number[][]) || [];
  const size = Number(round.config?.size || (isSudoku ? 4 : 5));
  const rowClues = (round.config?.rowClues as number[][]) || [];
  const colClues = (round.config?.colClues as number[][]) || [];

  function setSudokuValue(val: number) {
    if (!selectedCell || !isSudoku) return;
    const [r, c] = selectedCell;
    if (basePuzzle[r]?.[c] !== 0) return;
    setGridsByRound((prev) => {
      const copy = (prev[round.id] || []).map((row) => [...row]);
      if (copy[r]) copy[r][c] = val;
      return { ...prev, [round.id]: copy };
    });
  }

  function toggleNonogramCell(r: number, c: number) {
    setGridsByRound((prev) => {
      const copy = (prev[round.id] || []).map((row) => [...row]);
      if (copy[r]) copy[r][c] = copy[r][c] === 1 ? 0 : 1;
      return { ...prev, [round.id]: copy };
    });
  }

  function resetRound() {
    if (isSudoku) {
      setGridsByRound((prev) => ({
        ...prev,
        [round.id]: basePuzzle.map((r) => [...r]),
      }));
    } else {
      setGridsByRound((prev) => ({
        ...prev,
        [round.id]: Array.from({ length: size }, () => Array(size).fill(0)),
      }));
    }
    setSelectedCell(null);
  }

  async function handleHintClick() {
    if (hintsByRound[round.id] || hintLoading) return;
    setHintError('');
    setHintLoading(true);
    try {
      const hint = await onUnlockHint(round.id);
      if (hint) setHintsByRound((p) => ({ ...p, [round.id]: hint }));
    } catch (err) {
      setHintError(err instanceof Error ? err.message : 'Unable to unlock hint.');
    } finally {
      setHintLoading(false);
    }
  }

  async function handleFinish() {
    await onSubmit(gridsByRound);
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
            aria-label="Back to EduGames"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <p className="text-xs text-slate-500">
              {session.game.category} · {session.game.difficulty} · Puzzle {roundIdx + 1} of{' '}
              {session.rounds.length}
            </p>
            <h2 className="text-base font-semibold text-slate-900">{session.game.title}</h2>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 text-xs text-amber-800 font-medium tabular-nums">
          <Coins className="w-3.5 h-3.5 text-amber-600" />
          {coinsBalance} coins
        </span>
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
              Reset
            </button>
            <button
              type="button"
              onClick={handleHintClick}
              disabled={hintLoading || Boolean(hintsByRound[round.id])}
              className="px-3 py-1.5 text-xs font-medium text-amber-900 bg-amber-50 border border-amber-200 hover:bg-amber-100 disabled:opacity-60 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5 text-amber-700" />
              {hintsByRound[round.id] ? 'Hint unlocked' : 'Hint (10 coins)'}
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

        {isSudoku ? (
          <div className="flex flex-col md:flex-row items-center justify-center gap-8 py-2">
            <div className="inline-grid grid-cols-4 border-2 border-slate-800 rounded-lg overflow-hidden bg-white">
              {grid.map((row, ri) =>
                row.map((val, ci) => {
                  const locked = basePuzzle[ri]?.[ci] !== 0;
                  const isSelected = selectedCell?.[0] === ri && selectedCell?.[1] === ci;
                  const rightBoxBorder = ci === 1 ? 'border-r-2 border-r-slate-800' : 'border-r border-r-slate-200';
                  const bottomBoxBorder = ri === 1 ? 'border-b-2 border-b-slate-800' : 'border-b border-b-slate-200';

                  return (
                    <button
                      key={`${ri}-${ci}`}
                      type="button"
                      onClick={() => !locked && setSelectedCell([ri, ci])}
                      className={`w-14 h-14 font-mono text-lg font-semibold flex items-center justify-center transition-colors ${rightBoxBorder} ${bottomBoxBorder} ${
                        locked
                          ? 'bg-slate-100 text-slate-900 cursor-default'
                          : isSelected
                            ? 'bg-blue-100 text-blue-900 ring-2 ring-inset ring-blue-600 cursor-pointer'
                            : 'bg-white text-blue-700 hover:bg-blue-50/50 cursor-pointer'
                      }`}
                    >
                      {val > 0 ? val : ''}
                    </button>
                  );
                })
              )}
            </div>

            <div className="space-y-3 w-full max-w-[220px]">
              <p className="text-xs font-medium text-slate-600">
                {selectedCell
                  ? `Editing Row ${selectedCell[0] + 1}, Col ${selectedCell[1] + 1}`
                  : 'Select an empty cell on the grid'}
              </p>
              <div className="grid grid-cols-4 gap-2">
                {[1, 2, 3, 4].map((num) => (
                  <button
                    key={num}
                    type="button"
                    disabled={!selectedCell}
                    onClick={() => setSudokuValue(num)}
                    className="py-3 font-mono text-base font-semibold bg-slate-100 hover:bg-blue-600 hover:text-white disabled:opacity-40 rounded-xl transition-colors cursor-pointer"
                  >
                    {num}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={!selectedCell}
                onClick={() => setSudokuValue(0)}
                className="w-full py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 rounded-lg cursor-pointer"
              >
                Clear cell
              </button>
            </div>
          </div>
        ) : (
          <div className="flex justify-center py-2 overflow-x-auto">
            <div className="inline-block">
              <div
                className="grid gap-1 items-end mb-1"
                style={{ gridTemplateColumns: `80px repeat(${size}, 48px)` }}
              >
                <div />
                {colClues.map((clue, ci) => (
                  <div
                    key={ci}
                    className="text-center font-mono text-xs font-semibold text-slate-600 pb-1 leading-tight"
                  >
                    {clue.map((n, k) => (
                      <div key={k}>{n}</div>
                    ))}
                  </div>
                ))}
              </div>
              <div className="space-y-1">
                {grid.map((row, ri) => (
                  <div
                    key={ri}
                    className="grid gap-1 items-center"
                    style={{ gridTemplateColumns: `80px repeat(${size}, 48px)` }}
                  >
                    <div className="text-right pr-2.5 font-mono text-xs font-semibold text-slate-600">
                      {(rowClues[ri] || []).join(' ')}
                    </div>
                    {row.map((cell, ci) => (
                      <button
                        key={`${ri}-${ci}`}
                        type="button"
                        onClick={() => toggleNonogramCell(ri, ci)}
                        aria-label={`Row ${ri + 1} Col ${ci + 1}: ${cell === 1 ? 'filled' : 'empty'}`}
                        className={`w-12 h-12 rounded-lg border transition-colors cursor-pointer ${
                          cell === 1
                            ? 'bg-slate-900 border-slate-900'
                            : 'bg-slate-50 border-slate-200 hover:bg-blue-50'
                        }`}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
          {roundIdx > 0 ? (
            <button
              type="button"
              onClick={() => setRoundIdx((i) => i - 1)}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              Previous puzzle
            </button>
          ) : (
            <span className="text-xs text-slate-500">
              {isSudoku ? 'Click empty squares to enter digits 1–4.' : 'Click squares to shade the hidden picture.'}
            </span>
          )}

          {!isLastRound ? (
            <button
              type="button"
              onClick={() => setRoundIdx((i) => i + 1)}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
            >
              Next puzzle
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              disabled={submitting}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {submitting ? 'Checking solution...' : 'Submit & grade'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
