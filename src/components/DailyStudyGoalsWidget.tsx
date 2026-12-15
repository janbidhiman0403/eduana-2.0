import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import {
  buildDefaultGoals,
  computeAutoProgressForGoal,
  GOAL_COLORS,
  loadDailyGoalsState,
  saveDailyGoalsState,
  type DailyStudyGoal,
  type GoalColorId,
  type GoalUnit,
} from '../utils/dailyGoalsStore';
import { toLocalDateKey } from '../utils/studyCalendar';
import type { AppView, PointTransaction, SubjectItem } from '../types';

interface DailyStudyGoalsWidgetProps {
  scopeId: string;
  subjects: SubjectItem[];
  pointLedger: PointTransaction[];
  onNavigate: (view: AppView) => void;
}

interface ProgressRingProps {
  percentage: number;
  strokeColor: string;
  size?: number;
  strokeWidth?: number;
  centerLabel: string;
  centerSublabel?: string;
}

function ProgressRing({
  percentage,
  strokeColor,
  size = 84,
  strokeWidth = 7,
  centerLabel,
  centerSublabel,
}: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative shrink-0 inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-300"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">
        <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
          {centerLabel}
        </span>
        {centerSublabel && (
          <span className="text-[10px] text-slate-500 mt-0.5">{centerSublabel}</span>
        )}
      </div>
    </div>
  );
}

export function DailyStudyGoalsWidget({
  scopeId,
  subjects,
  pointLedger,
  onNavigate,
}: DailyStudyGoalsWidgetProps) {
  const subjectOptions = useMemo(() => {
    return Array.from(new Set(subjects.map((s) => s.name.trim()).filter(Boolean)));
  }, [subjects]);

  const todayKey = toLocalDateKey(new Date());

  const [goals, setGoals] = useState<DailyStudyGoal[]>(
    () => loadDailyGoalsState(scopeId, subjectOptions).goals
  );
  const [manualByDate, setManualByDate] = useState<Record<string, Record<string, number>>>(
    () => loadDailyGoalsState(scopeId, subjectOptions).manualProgressByDate
  );

  // Sync when signed-in user scope changes
  useEffect(() => {
    const loaded = loadDailyGoalsState(scopeId, subjectOptions);
    setGoals(loaded.goals);
    setManualByDate(loaded.manualProgressByDate);
  }, [scopeId]); // eslint-disable-line react-hooks/exhaustive-deps

  const persist = (
    nextGoals: DailyStudyGoal[],
    nextManual: Record<string, Record<string, number>>
  ) => {
    setGoals(nextGoals);
    setManualByDate(nextManual);
    saveDailyGoalsState(scopeId, {
      goals: nextGoals,
      manualProgressByDate: nextManual,
    });
  };

  const [customizing, setCustomizing] = useState(false);
  const [newSubject, setNewSubject] = useState('');
  const [newTarget, setNewTarget] = useState('30');
  const [newUnit, setNewUnit] = useState<GoalUnit>('min');
  const [newColor, setNewColor] = useState<GoalColorId>('blue');
  const [formError, setFormError] = useState('');

  const todayManual = manualByDate[todayKey] || {};

  const enrichedGoals = useMemo(() => {
    return goals.map((goal) => {
      const auto = computeAutoProgressForGoal(goal, pointLedger, todayKey);
      const manual = Math.max(0, todayManual[goal.id] || 0);
      const current = auto + manual;
      const pct = goal.target > 0 ? Math.min(100, Math.round((current / goal.target) * 100)) : 0;
      return {
        ...goal,
        auto,
        manual,
        current,
        percentage: pct,
        completed: current >= goal.target,
      };
    });
  }, [goals, pointLedger, todayKey, todayManual]);

  const completedGoalsCount = enrichedGoals.filter((g) => g.completed).length;
  const overallPct =
    enrichedGoals.length === 0
      ? 0
      : Math.round(
          enrichedGoals.reduce((sum, g) => sum + g.percentage, 0) / enrichedGoals.length
        );

  function adjustManualProgress(goal: DailyStudyGoal, delta: number) {
    const prevVal = todayManual[goal.id] || 0;
    const nextVal = Math.max(0, prevVal + delta);
    const nextManual = {
      ...manualByDate,
      [todayKey]: {
        ...todayManual,
        [goal.id]: nextVal,
      },
    };
    persist(goals, nextManual);
  }

  function handleUpdateTarget(goalId: string, rawValue: string) {
    const parsed = Math.max(1, Math.min(360, Number(rawValue) || 1));
    const nextGoals = goals.map((g) => (g.id === goalId ? { ...g, target: parsed } : g));
    persist(nextGoals, manualByDate);
  }

  function handleUpdateUnit(goalId: string, unit: GoalUnit) {
    const nextGoals = goals.map((g) => {
      if (g.id !== goalId) return g;
      const suggestedTarget = unit === 'sessions' ? Math.min(10, Math.max(1, Math.round(g.target / 15))) : Math.max(15, g.target * 15);
      return { ...g, unit, target: suggestedTarget };
    });
    persist(nextGoals, manualByDate);
  }

  function handleDeleteGoal(goalId: string) {
    const nextGoals = goals.filter((g) => g.id !== goalId);
    persist(nextGoals, manualByDate);
  }

  function handleAddGoal(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    const cleanName = newSubject.trim();
    if (cleanName.length < 2) {
      setFormError('Enter or select a subject name.');
      return;
    }
    if (goals.some((g) => g.subjectName.toLowerCase() === cleanName.toLowerCase())) {
      setFormError('A daily target for this subject already exists.');
      return;
    }
    const targetNum = Math.max(1, Math.min(360, Number(newTarget) || 20));
    const added: DailyStudyGoal = {
      id: `goal_${Date.now()}`,
      subjectName: cleanName,
      target: targetNum,
      unit: newUnit,
      color: newColor,
    };
    persist([...goals, added], manualByDate);
    setNewSubject('');
    setNewTarget(newUnit === 'min' ? '30' : '2');
  }

  function handleResetStageDefaults() {
    const defaults = buildDefaultGoals(subjectOptions);
    persist(defaults, manualByDate);
  }

  return (
    <section
      aria-label="Daily study goals and subject targets"
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
    >
      {/* Header Row with Overall Progress Ring */}
      <div className="px-6 py-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <ProgressRing
            percentage={overallPct}
            strokeColor={overallPct >= 100 ? '#059669' : '#2563eb'}
            size={68}
            strokeWidth={6}
            centerLabel={`${overallPct}%`}
            centerSublabel="today"
          />
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-blue-700">
              <Target className="w-3.5 h-3.5" />
              <span>Daily study goals</span>
            </div>
            <h2 className="text-base font-semibold text-slate-900 mt-0.5">
              Subject targets for today
            </h2>
            <p className="text-xs text-slate-500 tabular-nums mt-0.5">
              {completedGoalsCount} of {enrichedGoals.length} target
              {enrichedGoals.length === 1 ? '' : 's'} reached · Updates automatically from study
              activity or quick logs
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setCustomizing((prev) => !prev);
            }}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg border inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              customizing
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {customizing ? (
              <>
                <X className="w-3.5 h-3.5" />
                Done editing
              </>
            ) : (
              <>
                <Pencil className="w-3.5 h-3.5" />
                Customize targets
              </>
            )}
          </button>
        </div>
      </div>

      {/* Inline Customization Panel */}
      {customizing && (
        <div className="px-6 py-5 bg-slate-50/80 border-b border-slate-200 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-xs font-semibold text-slate-900">
                Add or adjust subject targets
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Pick subjects from your active learning stage or type a custom subject.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetStageDefaults}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Use stage subjects
            </button>
          </div>

          <form onSubmit={handleAddGoal} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-5 space-y-1">
              <label htmlFor="goal-subject-input" className="block text-[11px] font-medium text-slate-600">
                Subject name
              </label>
              <input
                id="goal-subject-input"
                type="text"
                list="eduana-subject-suggestions"
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                placeholder="e.g. Physics, Python, Quantitative Aptitude"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
              <datalist id="eduana-subject-suggestions">
                {subjectOptions.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label htmlFor="goal-target-input" className="block text-[11px] font-medium text-slate-600">
                Target
              </label>
              <input
                id="goal-target-input"
                type="number"
                min={1}
                max={360}
                value={newTarget}
                onChange={(e) => setNewTarget(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 tabular-nums"
              />
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label htmlFor="goal-unit-select" className="block text-[11px] font-medium text-slate-600">
                Unit
              </label>
              <select
                id="goal-unit-select"
                value={newUnit}
                onChange={(e) => setNewUnit(e.target.value as GoalUnit)}
                className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 cursor-pointer"
              >
                <option value="min">Minutes</option>
                <option value="sessions">Sessions</option>
              </select>
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label htmlFor="goal-color-select" className="block text-[11px] font-medium text-slate-600">
                Ring color
              </label>
              <select
                id="goal-color-select"
                value={newColor}
                onChange={(e) => setNewColor(e.target.value as GoalColorId)}
                className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 cursor-pointer"
              >
                {Object.entries(GOAL_COLORS).map(([id, cfg]) => (
                  <option key={id} value={id}>
                    {cfg.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-1">
              <button
                type="submit"
                className="w-full py-2 px-3 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
          </form>

          {formError && <p className="text-xs text-red-700">{formError}</p>}

          {goals.length > 0 && (
            <div className="divide-y divide-slate-200 bg-white border border-slate-200 rounded-xl overflow-hidden">
              {goals.map((goal) => (
                <div
                  key={goal.id}
                  className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <span className="font-medium text-slate-900">{goal.subjectName}</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={360}
                      aria-label={`Target for ${goal.subjectName}`}
                      value={goal.target}
                      onChange={(e) => handleUpdateTarget(goal.id, e.target.value)}
                      className="w-16 px-2 py-1 font-mono text-xs border border-slate-300 rounded-md tabular-nums"
                    />
                    <select
                      aria-label={`Unit for ${goal.subjectName}`}
                      value={goal.unit}
                      onChange={(e) => handleUpdateUnit(goal.id, e.target.value as GoalUnit)}
                      className="px-2 py-1 text-xs border border-slate-300 rounded-md bg-white cursor-pointer"
                    >
                      <option value="min">min</option>
                      <option value="sessions">sessions</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleDeleteGoal(goal.id)}
                      aria-label={`Remove ${goal.subjectName} target`}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded-md cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Subject Progress Rings Grid */}
      {enrichedGoals.length === 0 ? (
        <div className="p-8 text-center space-y-3">
          <p className="text-sm text-slate-600">
            No daily subject targets configured yet.
          </p>
          <button
            type="button"
            onClick={() => setCustomizing(true)}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
          >
            Add your first target
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 [&>*]:border-b [&>*]:border-slate-100 md:[&>*]:border-r md:[&>*:nth-child(2n)]:border-r-0 lg:[&>*:nth-child(2n)]:border-r lg:[&>*:nth-child(3n)]:border-r-0">
          {enrichedGoals.map((goal) => {
            const palette = GOAL_COLORS[goal.color] || GOAL_COLORS.blue;
            const stepAmount = goal.unit === 'min' ? 10 : 1;
            const unitLabel = goal.unit === 'min' ? 'min' : goal.target === 1 ? 'session' : 'sessions';

            return (
              <div
                key={goal.id}
                className="p-5 sm:p-6 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <ProgressRing
                    percentage={goal.percentage}
                    strokeColor={goal.completed ? '#059669' : palette.stroke}
                    size={76}
                    strokeWidth={6}
                    centerLabel={`${goal.percentage}%`}
                  />

                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-sm font-semibold text-slate-900 truncate">
                        {goal.subjectName}
                      </h3>
                      {goal.completed && (
                        <CheckCircle2
                          className="w-3.5 h-3.5 text-emerald-600 shrink-0"
                          aria-label="Target completed"
                        />
                      )}
                    </div>
                    <p className="font-mono text-xs text-slate-600 tabular-nums">
                      <strong className="text-slate-900">{goal.current}</strong> / {goal.target}{' '}
                      {unitLabel}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {goal.completed
                        ? 'Daily target complete'
                        : goal.auto > 0
                          ? `Includes ${goal.auto} ${goal.unit === 'min' ? 'min' : 'auto'} from activity`
                          : 'Log study time or complete a lesson'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0">
                  <div className="inline-flex items-center border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                    <button
                      type="button"
                      onClick={() => adjustManualProgress(goal, -stepAmount)}
                      disabled={goal.manual <= 0}
                      aria-label={`Decrease logged progress for ${goal.subjectName}`}
                      className="p-1.5 text-slate-600 hover:bg-slate-200/70 disabled:opacity-35 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustManualProgress(goal, stepAmount)}
                      aria-label={`Log +${stepAmount} ${goal.unit} for ${goal.subjectName}`}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-200/70 border-l border-slate-200 whitespace-nowrap cursor-pointer"
                    >
                      +{stepAmount}
                      {goal.unit === 'min' ? 'm' : ''}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate('lectures')}
                    className={`text-[11px] font-medium ${palette.text} hover:underline whitespace-nowrap cursor-pointer`}
                  >
                    Open lessons →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
