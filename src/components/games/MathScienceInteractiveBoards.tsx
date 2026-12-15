import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Coins, HelpCircle, RotateCcw } from 'lucide-react';
import type { EduGameSessionStart } from '../../types';

interface MathScienceInteractiveBoardsProps {
  session: EduGameSessionStart;
  coinsBalance: number;
  onUnlockHint: (roundId: string) => Promise<string | null>;
  onSubmit: (answers: Record<string, unknown>) => Promise<void>;
  submitting: boolean;
  onExit: () => void;
}

function slicePath(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const rad1 = (startAngle * Math.PI) / 180;
  const rad2 = (endAngle * Math.PI) / 180;
  const x1 = cx + r * Math.cos(rad1);
  const y1 = cy + r * Math.sin(rad1);
  const x2 = cx + r * Math.cos(rad2);
  const y2 = cy + r * Math.sin(rad2);
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2} Z`;
}

export function MathScienceInteractiveBoards({
  session,
  coinsBalance,
  onUnlockHint,
  onSubmit,
  submitting,
  onExit,
}: MathScienceInteractiveBoardsProps) {
  const [roundIdx, setRoundIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [hintsByRound, setHintsByRound] = useState<Record<string, string>>({});
  const [hintLoading, setHintLoading] = useState(false);
  const [hintError, setHintError] = useState('');
  const [selectedOrgan, setSelectedOrgan] = useState<string | null>(null);

  const round = session.rounds[roundIdx];

  useEffect(() => {
    setHintError('');
    setSelectedOrgan(null);
    if (!round) return;
    setAnswers((prev) => {
      if (prev[round.id] !== undefined) return prev;
      if (round.kind === 'fraction_pizza') return { ...prev, [round.id]: [] as number[] };
      if (round.kind === 'equation_balance') return { ...prev, [round.id]: 1 };
      if (round.kind === 'geometry_builder') {
        const gs = Number(round.config?.gridSize || 6);
        return {
          ...prev,
          [round.id]: Array.from({ length: gs }, () => Array(gs).fill(0)),
        };
      }
      if (round.kind === 'binary_bits') {
        return { ...prev, [round.id]: [0, 0, 0, 0, 0, 0, 0, 0] };
      }
      if (round.kind === 'physics_circuit') {
        return { ...prev, [round.id]: { sw_main: false, sw_b1: false, sw_b2: false } };
      }
      if (round.kind === 'anatomy_slots' || round.kind === 'eco_sort') {
        return { ...prev, [round.id]: {} };
      }
      return prev;
    });
  }, [round]);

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

  async function handleFinish() {
    const payload: Record<string, unknown> = {};
    for (const r of session.rounds) {
      const val = answers[r.id];
      if (r.kind === 'fraction_pizza') {
        payload[r.id] = Array.isArray(val) ? val.length : 0;
      } else if (r.kind === 'binary_bits') {
        const bits = Array.isArray(val) ? (val as number[]) : [];
        const weights = [128, 64, 32, 16, 8, 4, 2, 1];
        payload[r.id] = bits.reduce((s, b, i) => s + (b ? weights[i] : 0), 0);
      } else {
        payload[r.id] = val;
      }
    }
    await onSubmit(payload);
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
              {session.game.category} · {session.game.difficulty} · Challenge {roundIdx + 1} of{' '}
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

        {/* FRACTION PIZZA */}
        {round.kind === 'fraction_pizza' && (() => {
          const totalSlices = Number(round.config?.totalSlices || 8);
          const shaded = (answers[round.id] as number[]) || [];
          const step = 360 / totalSlices;
          return (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-8 py-2">
              <svg viewBox="0 0 220 220" className="w-56 h-56">
                <circle cx="110" cy="110" r="102" fill="#d97706" />
                {Array.from({ length: totalSlices }, (_, idx) => {
                  const active = shaded.includes(idx);
                  return (
                    <path
                      key={idx}
                      d={slicePath(110, 110, 92, idx * step - 90, (idx + 1) * step - 90)}
                      fill={active ? '#ef4444' : '#fef3c7'}
                      stroke="#92400e"
                      strokeWidth="2.5"
                      className="cursor-pointer transition-colors"
                      onClick={() => {
                        setAnswers((prev) => {
                          const curr = (prev[round.id] as number[]) || [];
                          const next = curr.includes(idx)
                            ? curr.filter((x) => x !== idx)
                            : [...curr, idx];
                          return { ...prev, [round.id]: next };
                        });
                      }}
                    />
                  );
                })}
              </svg>
              <div className="space-y-2 text-center sm:text-left">
                <p className="text-xs text-slate-500">Target fraction: {String(round.config?.targetLabel)}</p>
                <p className="font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                  {shaded.length} / {totalSlices}
                </p>
                <p className="text-xs text-slate-600">Tap slices to add or remove toppings.</p>
              </div>
            </div>
          );
        })()}

        {/* EQUATION BALANCE */}
        {round.kind === 'equation_balance' && (() => {
          const coeff = Number(round.config?.leftCoeff || 2);
          const leftConst = Number(round.config?.leftConst || 4);
          const rightTotal = Number(round.config?.rightTotal || 14);
          const xVal = Number(answers[round.id] ?? 1);
          const leftTotal = coeff * xVal + leftConst;
          const diff = leftTotal - rightTotal;
          const tiltDeg = Math.max(-14, Math.min(14, -diff * 1.5));

          return (
            <div className="max-w-lg mx-auto space-y-5 py-2">
              <svg viewBox="0 0 320 140" className="w-full h-36">
                <polygon points="160,95 142,130 178,130" fill="#334155" />
                <g transform={`rotate(${tiltDeg} 160 88)`}>
                  <rect x="45" y="84" width="230" height="8" rx="4" fill="#1e293b" />
                  <rect x="48" y="46" width="84" height="36" rx="8" fill="#dbeafe" stroke="#2563eb" strokeWidth="2" />
                  <text x="90" y="69" textAnchor="middle" fontSize="14" fontWeight="700" fill="#1e3a8a">
                    {leftTotal}
                  </text>
                  <rect x="188" y="46" width="84" height="36" rx="8" fill="#d1fae5" stroke="#059669" strokeWidth="2" />
                  <text x="230" y="69" textAnchor="middle" fontSize="14" fontWeight="700" fill="#065f46">
                    {rightTotal}
                  </text>
                </g>
              </svg>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="font-mono font-semibold text-slate-900">
                    {coeff}({xVal}) + {leftConst} = {leftTotal}
                  </span>
                  <span
                    className={`font-semibold ${
                      diff === 0 ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {diff === 0 ? 'Balanced!' : diff > 0 ? 'Left pan heavier' : 'Right pan heavier'}
                  </span>
                </div>
                <input
                  type="range"
                  min={Number(round.config?.min ?? 0)}
                  max={Number(round.config?.max ?? 12)}
                  value={xVal}
                  onChange={(e) =>
                    setAnswers((prev) => ({ ...prev, [round.id]: Number(e.target.value) }))
                  }
                  className="w-full accent-blue-700 cursor-pointer"
                />
                <p className="text-center font-mono text-sm font-semibold text-blue-700 tabular-nums">
                  x = {xVal}
                </p>
              </div>
            </div>
          );
        })()}

        {/* GEOMETRY BUILDER */}
        {round.kind === 'geometry_builder' && (() => {
          const grid = (answers[round.id] as number[][]) || [];
          let area = 0;
          let perimeter = 0;
          for (let r = 0; r < grid.length; r++) {
            for (let c = 0; c < (grid[r]?.length || 0); c++) {
              if (grid[r][c] === 1) {
                area += 1;
                if (r === 0 || grid[r - 1][c] !== 1) perimeter += 1;
                if (r === grid.length - 1 || grid[r + 1][c] !== 1) perimeter += 1;
                if (c === 0 || grid[r][c - 1] !== 1) perimeter += 1;
                if (c === grid[r].length - 1 || grid[r][c + 1] !== 1) perimeter += 1;
              }
            }
          }
          return (
            <div className="flex flex-col md:flex-row items-center justify-center gap-8">
              <div className="grid grid-cols-6 gap-1 p-2.5 bg-slate-100 rounded-xl border border-slate-200">
                {grid.map((row, ri) =>
                  row.map((val, ci) => (
                    <button
                      key={`${ri}-${ci}`}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => {
                          const copy = ((prev[round.id] as number[][]) || []).map((x) => [...x]);
                          if (copy[ri]) copy[ri][ci] = copy[ri][ci] === 1 ? 0 : 1;
                          return { ...prev, [round.id]: copy };
                        })
                      }
                      className={`w-11 h-11 rounded-md border transition-colors cursor-pointer ${
                        val === 1
                          ? 'bg-blue-600 border-blue-700'
                          : 'bg-white border-slate-200 hover:bg-blue-50'
                      }`}
                    />
                  ))
                )}
              </div>
              <div className="space-y-2 text-xs tabular-nums">
                <p className="font-semibold text-slate-900">Live measurements</p>
                <p className="font-mono text-sm">Area: <strong>{area}</strong> sq units</p>
                <p className="font-mono text-sm">Perimeter: <strong>{perimeter}</strong> units</p>
                <button
                  type="button"
                  onClick={() => {
                    const gs = Number(round.config?.gridSize || 6);
                    setAnswers((p) => ({
                      ...p,
                      [round.id]: Array.from({ length: gs }, () => Array(gs).fill(0)),
                    }));
                  }}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Clear grid
                </button>
              </div>
            </div>
          );
        })()}

        {/* HUMAN BODY EXPLORER */}
        {round.kind === 'anatomy_slots' && (() => {
          const organs = (round.config?.organs as string[]) || [];
          const slots = (round.config?.slots as Array<{ id: string; label: string }>) || [];
          const placed = (answers[round.id] as Record<string, string>) || {};
          return (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              <div className="md:col-span-5 space-y-2">
                <p className="text-xs font-semibold text-slate-700">1. Select an organ</p>
                <div className="flex flex-wrap gap-2">
                  {organs.map((org) => {
                    const isUsed = Object.values(placed).includes(org);
                    const isSel = selectedOrgan === org;
                    return (
                      <button
                        key={org}
                        type="button"
                        onClick={() => setSelectedOrgan(org)}
                        className={`px-3.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                          isSel
                            ? 'bg-blue-700 text-white border-blue-700'
                            : isUsed
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {org}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="md:col-span-7 space-y-2">
                <p className="text-xs font-semibold text-slate-700">
                  2. Click the matching body region {selectedOrgan ? `to place ${selectedOrgan}` : ''}
                </p>
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                  {slots.map((slot) => (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => {
                        if (!selectedOrgan) return;
                        setAnswers((prev) => ({
                          ...prev,
                          [round.id]: {
                            ...((prev[round.id] as Record<string, string>) || {}),
                            [slot.id]: selectedOrgan,
                          },
                        }));
                        setSelectedOrgan(null);
                      }}
                      className="w-full px-4 py-3 flex items-center justify-between text-xs hover:bg-slate-50 text-left cursor-pointer"
                    >
                      <span className="font-medium text-slate-800">{slot.label}</span>
                      <span className="font-mono font-semibold text-blue-700">
                        {placed[slot.id] || 'Empty slot'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })()}

        {/* MAP DETECTIVE */}
        {round.kind === 'map_pins' && (() => {
          const pins = (round.config?.pins as Array<{ id: string; label: string; x: number; y: number }>) || [];
          const chosen = (answers[round.id] as string) || '';
          return (
            <div className="space-y-3">
              <svg viewBox="0 0 100 75" className="w-full max-w-2xl mx-auto rounded-xl bg-sky-50 border border-slate-200">
                {/* Simplified stylized continent landmasses */}
                <path d="M12,18 L32,14 L36,34 L25,42 L15,32 Z" fill="#cbd5e1" />
                <path d="M23,44 L34,47 L32,68 L22,64 Z" fill="#cbd5e1" />
                <path d="M44,16 L58,15 L56,30 L43,29 Z" fill="#cbd5e1" />
                <path d="M44,33 L62,33 L60,60 L48,58 Z" fill="#cbd5e1" />
                <path d="M58,16 L88,18 L86,44 L66,46 L60,31 Z" fill="#cbd5e1" />
                <path d="M74,50 L88,52 L85,65 L73,63 Z" fill="#cbd5e1" />
                {pins.map((pin) => {
                  const active = chosen === pin.id;
                  return (
                    <g
                      key={pin.id}
                      onClick={() => setAnswers((p) => ({ ...p, [round.id]: pin.id }))}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={pin.x}
                        cy={pin.y}
                        r={active ? 4.2 : 3.2}
                        fill={active ? '#2563eb' : '#dc2626'}
                        stroke="#ffffff"
                        strokeWidth="1"
                      />
                      <text
                        x={pin.x}
                        y={pin.y - 4.8}
                        textAnchor="middle"
                        fontSize="3.2"
                        fontWeight="700"
                        fill="#0f172a"
                      >
                        {pin.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          );
        })()}

        {/* ECO HERO */}
        {round.kind === 'eco_sort' && (() => {
          const bins = (round.config?.bins as string[]) || [];
          const items = (round.config?.items as Array<{ id: string; label: string }>) || [];
          const sorted = (answers[round.id] as Record<string, string>) || {};
          return (
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 bg-white"
                >
                  <span className="text-sm font-medium text-slate-900">{item.label}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {bins.map((bin) => {
                      const active = sorted[item.id] === bin;
                      return (
                        <button
                          key={bin}
                          type="button"
                          onClick={() =>
                            setAnswers((prev) => ({
                              ...prev,
                              [round.id]: {
                                ...((prev[round.id] as Record<string, string>) || {}),
                                [item.id]: bin,
                              },
                            }))
                          }
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                            active
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {bin}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          );
        })()}

        {/* PHYSICS SIMULATOR */}
        {round.kind === 'physics_circuit' && (() => {
          const switches = (round.config?.switches as Array<{ id: string; label: string }>) || [];
          const state = (answers[round.id] as Record<string, boolean>) || {};
          const bulb1Lit = Boolean(state.sw_main && state.sw_b1);
          const bulb2Lit = Boolean(state.sw_main && state.sw_b2);
          return (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-6 p-4 bg-slate-900 rounded-xl text-white space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span>6V DC Parallel Circuit</span>
                  <span>Main: {state.sw_main ? 'CLOSED' : 'OPEN'}</span>
                </div>
                <div className="grid grid-cols-2 gap-4 py-4">
                  <div
                    className={`p-4 rounded-xl border text-center ${
                      bulb1Lit
                        ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                        : 'bg-slate-800 border-slate-700 text-slate-400'
                    }`}
                  >
                    <p className="font-mono text-sm font-semibold">Bulb 1</p>
                    <p className="text-xs mt-1">{bulb1Lit ? 'LIT (6V)' : 'OFF (0V)'}</p>
                  </div>
                  <div
                    className={`p-4 rounded-xl border text-center ${
                      bulb2Lit
                        ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                        : 'bg-slate-800 border-slate-700 text-slate-400'
                    }`}
                  >
                    <p className="font-mono text-sm font-semibold">Bulb 2</p>
                    <p className="text-xs mt-1">{bulb2Lit ? 'LIT (6V)' : 'OFF (0V)'}</p>
                  </div>
                </div>
              </div>
              <div className="md:col-span-6 space-y-2.5">
                {switches.map((sw) => {
                  const closed = Boolean(state[sw.id]);
                  return (
                    <button
                      key={sw.id}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [round.id]: {
                            ...((prev[round.id] as Record<string, boolean>) || {}),
                            [sw.id]: !closed,
                          },
                        }))
                      }
                      className={`w-full px-4 py-3 rounded-xl border flex items-center justify-between text-xs font-semibold cursor-pointer ${
                        closed
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      <span>{sw.label}</span>
                      <span>{closed ? 'CLOSED (ON)' : 'OPEN (OFF)'}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* BINARY BATTLE */}
        {round.kind === 'binary_bits' && (() => {
          const bits = (answers[round.id] as number[]) || [0, 0, 0, 0, 0, 0, 0, 0];
          const weights = [128, 64, 32, 16, 8, 4, 2, 1];
          const decimalVal = bits.reduce((sum, b, i) => sum + (b ? weights[i] : 0), 0);
          return (
            <div className="space-y-5 py-2">
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
                {weights.map((w, idx) => {
                  const on = bits[idx] === 1;
                  return (
                    <button
                      key={w}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => {
                          const curr = [...((prev[round.id] as number[]) || [0, 0, 0, 0, 0, 0, 0, 0])];
                          curr[idx] = curr[idx] === 1 ? 0 : 1;
                          return { ...prev, [round.id]: curr };
                        })
                      }
                      className={`p-3 rounded-xl border text-center transition-colors cursor-pointer ${
                        on
                          ? 'bg-blue-700 border-blue-800 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="block text-[10px] opacity-75 font-mono">{w}</span>
                      <span className="block font-mono text-xl font-bold mt-1">{on ? '1' : '0'}</span>
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center justify-center gap-4 text-sm tabular-nums">
                <span className="text-slate-600">
                  Current Binary:{' '}
                  <strong className="font-mono text-slate-900">{bits.join('')}</strong>
                </span>
                <span className="text-slate-600">
                  Decimal Value:{' '}
                  <strong className="font-mono text-blue-700 text-lg">{decimalVal}</strong>
                </span>
              </div>
            </div>
          );
        })()}

        <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
          {roundIdx > 0 ? (
            <button
              type="button"
              onClick={() => setRoundIdx((i) => i - 1)}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              Previous
            </button>
          ) : (
            <span className="text-xs text-slate-500 inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              Server-verified interactive lab
            </span>
          )}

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
              onClick={handleFinish}
              disabled={submitting}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {submitting ? 'Grading...' : 'Submit & grade'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
