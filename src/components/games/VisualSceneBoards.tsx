import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Coins,
  HelpCircle,
  Play,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react';
import type { EduGameSessionStart } from '../../types';

interface VisualSceneBoardsProps {
  session: EduGameSessionStart;
  coinsBalance: number;
  onUnlockHint: (roundId: string) => Promise<string | null>;
  onSubmit: (answers: Record<string, unknown>) => Promise<void>;
  submitting: boolean;
  onExit: () => void;
}

function playTone(freq: number) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.23);
  } catch {
    // Ignore audio context restrictions
  }
}

const PAD_TONES = [261.6, 329.6, 392.0, 523.25];
const PAD_STYLES = [
  { bg: 'bg-blue-600', active: 'bg-blue-400 ring-4 ring-blue-200', border: 'border-blue-700' },
  { bg: 'bg-emerald-600', active: 'bg-emerald-400 ring-4 ring-emerald-200', border: 'border-emerald-700' },
  { bg: 'bg-amber-500', active: 'bg-amber-300 ring-4 ring-amber-100', border: 'border-amber-600' },
  { bg: 'bg-indigo-600', active: 'bg-indigo-400 ring-4 ring-indigo-200', border: 'border-indigo-700' },
];

export function VisualSceneBoards({
  session,
  coinsBalance,
  onUnlockHint,
  onSubmit,
  submitting,
  onExit,
}: VisualSceneBoardsProps) {
  const [roundIdx, setRoundIdx] = useState(0);
  const [hintsByRound, setHintsByRound] = useState<Record<string, string>>({});
  const [hintLoading, setHintLoading] = useState(false);
  const [hintError, setHintError] = useState('');

  // Spot the Difference state
  const [spottedIds, setSpottedIds] = useState<Record<string, string[]>>({});

  // Maze state
  const [mazePos, setMazePos] = useState<[number, number]>([0, 0]);

  // Robot Commander state
  const [robotQueue, setRobotQueue] = useState<string[]>([]);
  const [robotPreview, setRobotPreview] = useState<{
    pos: [number, number];
    dir: 'N' | 'E' | 'S' | 'W';
    status: string;
  }>({ pos: [0, 0], dir: 'E', status: 'Ready' });

  // Sequence Memory state
  const [activePad, setActivePad] = useState<number | null>(null);
  const [isPlayingDemo, setIsPlayingDemo] = useState(false);
  const [userSeqByRound, setUserSeqByRound] = useState<Record<string, number[]>>({});

  const round = session.rounds[roundIdx];

  // Reset per-round local simulation state
  useEffect(() => {
    setHintError('');
    if (!round) return;
    if (round.kind === 'maze_nav') {
      const st = (round.config?.start as [number, number]) || [0, 0];
      setMazePos(st);
    }
    if (round.kind === 'robot_program') {
      const st = (round.config?.start as [number, number]) || [0, 0];
      const sd = (round.config?.startDir as 'N' | 'E' | 'S' | 'W') || 'E';
      setRobotPreview({ pos: st, dir: sd, status: 'Ready' });
      setRobotQueue([]);
    }
  }, [round]);

  // Maze keyboard movement
  const moveMaze = useCallback(
    (dr: number, dc: number) => {
      if (!round || round.kind !== 'maze_nav') return;
      const rows = Number(round.config?.rows || 6);
      const cols = Number(round.config?.cols || 6);
      const walls = new Set(
        ((round.config?.walls as [number, number][]) || []).map(([wr, wc]) => `${wr},${wc}`)
      );
      setMazePos(([r, c]) => {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || walls.has(`${nr},${nc}`)) {
          return [r, c];
        }
        return [nr, nc];
      });
    },
    [round]
  );

  useEffect(() => {
    if (!round || round.kind !== 'maze_nav') return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        moveMaze(-1, 0);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        moveMaze(1, 0);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        moveMaze(0, -1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        moveMaze(0, 1);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [round, moveMaze]);

  if (!round) return null;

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

  function runRobotSimulation() {
    const rows = Number(round.config?.rows || 4);
    const cols = Number(round.config?.cols || 4);
    const start = (round.config?.start as [number, number]) || [0, 0];
    const startDir = (round.config?.startDir as 'N' | 'E' | 'S' | 'W') || 'E';
    const goal = (round.config?.goal as [number, number]) || [2, 2];
    const hazards = new Set(
      ((round.config?.hazards as [number, number][]) || []).map(([hr, hc]) => `${hr},${hc}`)
    );

    const dirs: Array<'N' | 'E' | 'S' | 'W'> = ['N', 'E', 'S', 'W'];
    let dirIdx = dirs.indexOf(startDir);
    let r = start[0];
    let c = start[1];

    const steps: Array<{ pos: [number, number]; dir: 'N' | 'E' | 'S' | 'W'; status: string }> = [];
    for (const cmd of robotQueue) {
      if (cmd === 'TURN_LEFT') dirIdx = (dirIdx + 3) % 4;
      else if (cmd === 'TURN_RIGHT') dirIdx = (dirIdx + 1) % 4;
      else if (cmd === 'MOVE') {
        const d = dirs[dirIdx];
        const nr = d === 'N' ? r - 1 : d === 'S' ? r + 1 : r;
        const nc = d === 'W' ? c - 1 : d === 'E' ? c + 1 : c;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || hazards.has(`${nr},${nc}`)) {
          steps.push({ pos: [r, c], dir: dirs[dirIdx], status: 'Blocked by hazard or wall' });
          break;
        }
        r = nr;
        c = nc;
      }
      const reached = r === goal[0] && c === goal[1];
      steps.push({
        pos: [r, c],
        dir: dirs[dirIdx],
        status: reached ? 'Charging dock reached!' : 'Running...',
      });
    }

    if (steps.length === 0) return;
    steps.forEach((step, idx) => {
      setTimeout(() => setRobotPreview(step), idx * 240);
    });
  }

  function playDemoSequence() {
    if (isPlayingDemo) return;
    setIsPlayingDemo(true);
    setUserSeqByRound((prev) => ({ ...prev, [round.id]: [] }));
    const demoPattern = round.id === 'seq_1' ? [0, 2, 1, 3] : [1, 3, 2, 0, 1];
    demoPattern.forEach((padIdx, idx) => {
      setTimeout(() => {
        setActivePad(padIdx);
        playTone(PAD_TONES[padIdx]);
        setTimeout(() => setActivePad(null), 320);
        if (idx === demoPattern.length - 1) {
          setTimeout(() => setIsPlayingDemo(false), 380);
        }
      }, idx * 550);
    });
  }

  function handlePadTap(padIdx: number) {
    if (isPlayingDemo) return;
    setActivePad(padIdx);
    playTone(PAD_TONES[padIdx]);
    setTimeout(() => setActivePad(null), 200);
    setUserSeqByRound((prev) => {
      const curr = prev[round.id] || [];
      return { ...prev, [round.id]: [...curr, padIdx] };
    });
  }

  async function handleFinishRoundOrSession() {
    if (roundIdx < session.rounds.length - 1) {
      setRoundIdx((i) => i + 1);
      return;
    }

    const answers: Record<string, unknown> = {};
    for (const r of session.rounds) {
      if (r.kind === 'spot_diff') answers[r.id] = spottedIds[r.id] || [];
      else if (r.kind === 'maze_nav') answers[r.id] = mazePos;
      else if (r.kind === 'robot_program') answers[r.id] = robotQueue;
      else if (r.kind === 'sequence_memory') answers[r.id] = userSeqByRound[r.id] || [];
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
            aria-label="Back to EduGames"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <p className="text-xs text-slate-500">
              {session.game.category} · {session.game.difficulty} · Stage {roundIdx + 1} of{' '}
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
          <button
            type="button"
            onClick={handleHintClick}
            disabled={hintLoading || Boolean(hintsByRound[round.id])}
            className="px-3 py-1.5 text-xs font-medium text-amber-900 bg-amber-50 border border-amber-200 hover:bg-amber-100 disabled:opacity-60 rounded-lg inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 text-amber-700" />
            {hintsByRound[round.id] ? 'Hint unlocked' : 'Hint (10 coins)'}
          </button>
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

        {/* SPOT THE DIFFERENCE */}
        {round.kind === 'spot_diff' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
              <span>Compare Scene A (Reference) with Scene B (Click the 4 differences on Scene B)</span>
              <span className="font-mono font-semibold text-emerald-700">
                {(spottedIds[round.id] || []).length} / 4 spotted
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Scene A */}
              <div className="border border-slate-200 rounded-xl p-3 bg-slate-50">
                <p className="text-[11px] font-semibold text-slate-500 mb-2">Scene A (Original)</p>
                <svg viewBox="0 0 320 200" className="w-full rounded-lg bg-amber-50/40 border border-slate-200">
                  <rect x="0" y="150" width="320" height="50" fill="#cbd5e1" />
                  <rect x="20" y="140" width="280" height="14" rx="3" fill="#92400e" />
                  {/* Clock 1 */}
                  <circle cx="70" cy="55" r="24" fill="#ffffff" stroke="#334155" strokeWidth="3" />
                  <line x1="70" y1="55" x2="70" y2="38" stroke="#0f172a" strokeWidth="2.5" />
                  <line x1="70" y1="55" x2="84" y2="55" stroke="#2563eb" strokeWidth="2" />
                  {/* Lamp 1 (Blue shade) */}
                  <rect x="235" y="110" width="8" height="30" fill="#475569" />
                  <polygon points="218,110 260,110 250,80 228,80" fill="#2563eb" />
                  {/* Mug with 2 pencils */}
                  <rect x="175" y="116" width="22" height="24" rx="3" fill="#0d9488" />
                  <line x1="181" y1="116" x2="179" y2="96" stroke="#f59e0b" strokeWidth="3" />
                  <line x1="190" y1="116" x2="192" y2="98" stroke="#ef4444" strokeWidth="3" />
                  {/* Book without bookmark */}
                  <rect x="85" y="124" width="58" height="16" rx="2" fill="#1e40af" />
                  <rect x="90" y="127" width="48" height="10" fill="#f8fafc" />
                </svg>
              </div>

              {/* Scene B (Interactive) */}
              <div className="border border-slate-200 rounded-xl p-3 bg-white">
                <p className="text-[11px] font-semibold text-blue-700 mb-2">Scene B (Tap differences here)</p>
                <svg viewBox="0 0 320 200" className="w-full rounded-lg bg-amber-50/40 border border-slate-200">
                  <rect x="0" y="150" width="320" height="50" fill="#cbd5e1" />
                  <rect x="20" y="140" width="280" height="14" rx="3" fill="#92400e" />

                  {/* Difference 1: Clock hands point left-down */}
                  <g
                    onClick={() =>
                      setSpottedIds((p) => ({
                        ...p,
                        [round.id]: Array.from(new Set([...(p[round.id] || []), 'clock'])),
                      }))
                    }
                    className="cursor-pointer"
                  >
                    <circle cx="70" cy="55" r="24" fill="#ffffff" stroke="#334155" strokeWidth="3" />
                    <line x1="70" y1="55" x2="54" y2="55" stroke="#0f172a" strokeWidth="2.5" />
                    <line x1="70" y1="55" x2="70" y2="71" stroke="#dc2626" strokeWidth="2" />
                    {(spottedIds[round.id] || []).includes('clock') && (
                      <circle cx="70" cy="55" r="28" fill="none" stroke="#059669" strokeWidth="3" />
                    )}
                  </g>

                  {/* Difference 2: Amber Lamp shade */}
                  <g
                    onClick={() =>
                      setSpottedIds((p) => ({
                        ...p,
                        [round.id]: Array.from(new Set([...(p[round.id] || []), 'lamp'])),
                      }))
                    }
                    className="cursor-pointer"
                  >
                    <rect x="235" y="110" width="8" height="30" fill="#475569" />
                    <polygon points="218,110 260,110 250,80 228,80" fill="#d97706" />
                    {(spottedIds[round.id] || []).includes('lamp') && (
                      <circle cx="239" cy="100" r="28" fill="none" stroke="#059669" strokeWidth="3" />
                    )}
                  </g>

                  {/* Difference 3: Mug with 3 pencils */}
                  <g
                    onClick={() =>
                      setSpottedIds((p) => ({
                        ...p,
                        [round.id]: Array.from(new Set([...(p[round.id] || []), 'mug'])),
                      }))
                    }
                    className="cursor-pointer"
                  >
                    <rect x="175" y="116" width="22" height="24" rx="3" fill="#0d9488" />
                    <line x1="180" y1="116" x2="177" y2="96" stroke="#f59e0b" strokeWidth="3" />
                    <line x1="186" y1="116" x2="186" y2="95" stroke="#2563eb" strokeWidth="3" />
                    <line x1="192" y1="116" x2="195" y2="98" stroke="#ef4444" strokeWidth="3" />
                    {(spottedIds[round.id] || []).includes('mug') && (
                      <circle cx="186" cy="116" r="26" fill="none" stroke="#059669" strokeWidth="3" />
                    )}
                  </g>

                  {/* Difference 4: Red bookmark ribbon on notebook */}
                  <g
                    onClick={() =>
                      setSpottedIds((p) => ({
                        ...p,
                        [round.id]: Array.from(new Set([...(p[round.id] || []), 'book'])),
                      }))
                    }
                    className="cursor-pointer"
                  >
                    <rect x="85" y="124" width="58" height="16" rx="2" fill="#1e40af" />
                    <rect x="90" y="127" width="48" height="10" fill="#f8fafc" />
                    <polygon points="122,127 130,127 130,148 126,143 122,148" fill="#dc2626" />
                    {(spottedIds[round.id] || []).includes('book') && (
                      <circle cx="114" cy="133" r="28" fill="none" stroke="#059669" strokeWidth="3" />
                    )}
                  </g>
                </svg>
              </div>
            </div>
          </div>
        )}

        {/* MAZE RUNNER */}
        {round.kind === 'maze_nav' && (
          <div className="flex flex-col md:flex-row items-center justify-center gap-8 py-2">
            <div className="grid grid-cols-6 gap-1.5 p-3 bg-slate-100 rounded-xl border border-slate-200">
              {Array.from({ length: Number(round.config?.rows || 6) }, (_, r) =>
                Array.from({ length: Number(round.config?.cols || 6) }, (_, c) => {
                  const walls = new Set(
                    ((round.config?.walls as [number, number][]) || []).map(
                      ([wr, wc]) => `${wr},${wc}`
                    )
                  );
                  const goal = (round.config?.goal as [number, number]) || [5, 5];
                  const isWall = walls.has(`${r},${c}`);
                  const isPlayer = mazePos[0] === r && mazePos[1] === c;
                  const isGoal = goal[0] === r && goal[1] === c;

                  return (
                    <div
                      key={`${r}-${c}`}
                      className={`w-11 h-11 rounded-lg flex items-center justify-center font-mono text-xs font-bold ${
                        isWall
                          ? 'bg-slate-800 text-slate-600'
                          : isPlayer
                            ? 'bg-blue-600 text-white shadow-sm'
                            : isGoal
                              ? 'bg-emerald-500 text-white'
                              : 'bg-white border border-slate-200 text-slate-400'
                      }`}
                    >
                      {isPlayer ? 'YOU' : isGoal ? 'GOAL' : ''}
                    </div>
                  );
                })
              )}
            </div>

            <div className="space-y-3 text-center">
              <p className="text-xs text-slate-600">
                Use arrow keys or tap controls ({mazePos[0]}, {mazePos[1]})
              </p>
              <div className="grid grid-cols-3 gap-2 w-40 mx-auto">
                <div />
                <button
                  type="button"
                  onClick={() => moveMaze(-1, 0)}
                  aria-label="Move up"
                  className="p-3 bg-slate-100 hover:bg-blue-600 hover:text-white rounded-xl cursor-pointer flex justify-center"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <div />
                <button
                  type="button"
                  onClick={() => moveMaze(0, -1)}
                  aria-label="Move left"
                  className="p-3 bg-slate-100 hover:bg-blue-600 hover:text-white rounded-xl cursor-pointer flex justify-center"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => moveMaze(1, 0)}
                  aria-label="Move down"
                  className="p-3 bg-slate-100 hover:bg-blue-600 hover:text-white rounded-xl cursor-pointer flex justify-center"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => moveMaze(0, 1)}
                  aria-label="Move right"
                  className="p-3 bg-slate-100 hover:bg-blue-600 hover:text-white rounded-xl cursor-pointer flex justify-center"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              {mazePos[0] === 5 && mazePos[1] === 5 && (
                <p className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" />
                  Destination reached!
                </p>
              )}
            </div>
          </div>
        )}

        {/* ROBOT COMMANDER */}
        {round.kind === 'robot_program' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 flex flex-col items-center gap-3 p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="grid grid-cols-4 gap-1.5">
                {Array.from({ length: 4 }, (_, r) =>
                  Array.from({ length: 4 }, (_, c) => {
                    const hazards = new Set(
                      ((round.config?.hazards as [number, number][]) || []).map(
                        ([hr, hc]) => `${hr},${hc}`
                      )
                    );
                    const goal = (round.config?.goal as [number, number]) || [2, 2];
                    const isHazard = hazards.has(`${r},${c}`);
                    const isRover = robotPreview.pos[0] === r && robotPreview.pos[1] === c;
                    const isDock = goal[0] === r && goal[1] === c;
                    const arrow =
                      robotPreview.dir === 'N'
                        ? '↑'
                        : robotPreview.dir === 'S'
                          ? '↓'
                          : robotPreview.dir === 'W'
                            ? '←'
                            : '→';

                    return (
                      <div
                        key={`${r}-${c}`}
                        className={`w-14 h-14 rounded-xl border flex flex-col items-center justify-center font-mono text-xs font-bold ${
                          isHazard
                            ? 'bg-red-100 border-red-300 text-red-700'
                            : isRover
                              ? 'bg-blue-600 border-blue-700 text-white'
                              : isDock
                                ? 'bg-emerald-100 border-emerald-400 text-emerald-900'
                                : 'bg-white border-slate-200 text-slate-400'
                        }`}
                      >
                        {isRover ? `BOT ${arrow}` : isHazard ? 'CRATER' : isDock ? 'DOCK' : `${r},${c}`}
                      </div>
                    );
                  })
                )}
              </div>
              <p className="text-xs font-medium text-slate-700">{robotPreview.status}</p>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setRobotQueue((q) => [...q, 'MOVE'])}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  + MOVE
                </button>
                <button
                  type="button"
                  onClick={() => setRobotQueue((q) => [...q, 'TURN_LEFT'])}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  + TURN LEFT
                </button>
                <button
                  type="button"
                  onClick={() => setRobotQueue((q) => [...q, 'TURN_RIGHT'])}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  + TURN RIGHT
                </button>
                <button
                  type="button"
                  onClick={runRobotSimulation}
                  disabled={robotQueue.length === 0}
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  Test run
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRobotQueue([]);
                    const st = (round.config?.start as [number, number]) || [0, 0];
                    const sd = (round.config?.startDir as 'N' | 'E' | 'S' | 'W') || 'E';
                    setRobotPreview({ pos: st, dir: sd, status: 'Ready' });
                  }}
                  className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Clear
                </button>
              </div>

              <div className="p-4 bg-slate-900 rounded-xl min-h-[120px] flex flex-wrap gap-2 items-start">
                {robotQueue.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    Click instruction blocks above to build your rover’s command sequence.
                  </p>
                ) : (
                  robotQueue.map((cmd, idx) => (
                    <button
                      key={`${cmd}-${idx}`}
                      type="button"
                      onClick={() =>
                        setRobotQueue((q) => q.filter((_, i) => i !== idx))
                      }
                      className="px-2.5 py-1.5 bg-slate-800 border border-slate-700 text-emerald-300 font-mono text-xs rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>{idx + 1}. {cmd}</span>
                      <X className="w-3 h-3 text-slate-400" />
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* SEQUENCE MEMORY */}
        {round.kind === 'sequence_memory' && (
          <div className="max-w-md mx-auto space-y-5 text-center">
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={playDemoSequence}
                disabled={isPlayingDemo}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                {isPlayingDemo ? 'Watch sequence...' : 'Play pattern'}
              </button>
              <button
                type="button"
                onClick={() =>
                  setUserSeqByRound((p) => ({ ...p, [round.id]: [] }))
                }
                className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {((round.config?.pads as string[]) || ['Azure', 'Emerald', 'Amber', 'Indigo']).map(
                (label, idx) => {
                  const st = PAD_STYLES[idx % PAD_STYLES.length];
                  const lit = activePad === idx;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => handlePadTap(idx)}
                      className={`h-24 rounded-2xl border-2 text-white font-semibold text-sm transition-all cursor-pointer ${
                        lit ? st.active : `${st.bg} ${st.border}`
                      }`}
                    >
                      {label}
                    </button>
                  );
                }
              )}
            </div>

            <p className="text-xs text-slate-600 tabular-nums">
              Your taps entered: {(userSeqByRound[round.id] || []).length} /{' '}
              {Number(round.config?.sequenceLength || 4)}
            </p>
          </div>
        )}

        <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500">
            {round.kind === 'sequence_memory'
              ? 'Play the sequence first, then tap the tiles in order.'
              : 'Complete the visual challenge above and submit.'}
          </span>
          <button
            type="button"
            onClick={handleFinishRoundOrSession}
            disabled={submitting}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg cursor-pointer"
          >
            {submitting
              ? 'Grading...'
              : isLastRound
                ? 'Submit & grade'
                : 'Next stage'}
          </button>
        </div>
      </div>
    </div>
  );
}
