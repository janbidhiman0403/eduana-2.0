import { toLocalDateKey } from './studyCalendar';
import type { PointTransaction } from '../types';

export type GoalUnit = 'min' | 'sessions';

export type GoalColorId = 'blue' | 'emerald' | 'amber' | 'indigo' | 'teal';

export interface DailyStudyGoal {
  id: string;
  subjectName: string;
  target: number;
  unit: GoalUnit;
  color: GoalColorId;
}

interface DailyGoalsPayload {
  goals: DailyStudyGoal[];
  manualProgressByDate: Record<string, Record<string, number>>;
}

const STORAGE_KEY_PREFIX = 'eduana_daily_goals_v1_';

export const GOAL_COLORS: Record<
  GoalColorId,
  { stroke: string; text: string; bgSoft: string; label: string }
> = {
  blue: {
    stroke: '#2563eb',
    text: 'text-blue-700',
    bgSoft: 'bg-blue-50',
    label: 'Azure',
  },
  emerald: {
    stroke: '#059669',
    text: 'text-emerald-700',
    bgSoft: 'bg-emerald-50',
    label: 'Emerald',
  },
  amber: {
    stroke: '#d97706',
    text: 'text-amber-700',
    bgSoft: 'bg-amber-50',
    label: 'Amber',
  },
  indigo: {
    stroke: '#4f46e5',
    text: 'text-indigo-700',
    bgSoft: 'bg-indigo-50',
    label: 'Indigo',
  },
  teal: {
    stroke: '#0d9488',
    text: 'text-teal-700',
    bgSoft: 'bg-teal-50',
    label: 'Teal',
  },
};

const COLOR_ROTATION: GoalColorId[] = ['blue', 'emerald', 'amber', 'indigo', 'teal'];

function storageKey(scopeId: string): string {
  return `${STORAGE_KEY_PREFIX}${scopeId || 'guest'}`;
}

export function buildDefaultGoals(subjectNames: string[]): DailyStudyGoal[] {
  const unique = Array.from(
    new Set(subjectNames.map((s) => s.trim()).filter(Boolean))
  );
  const chosen =
    unique.length >= 2
      ? unique.slice(0, 3)
      : ['Mathematics', 'Science', 'Programming'];

  return chosen.map((name, idx) => ({
    id: `goal_${idx}_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    subjectName: name,
    target: idx === 0 ? 30 : idx === 1 ? 25 : 20,
    unit: 'min',
    color: COLOR_ROTATION[idx % COLOR_ROTATION.length],
  }));
}

export function loadDailyGoalsState(
  scopeId: string,
  fallbackSubjects: string[]
): DailyGoalsPayload {
  try {
    const raw = localStorage.getItem(storageKey(scopeId));
    if (!raw) {
      const initial: DailyGoalsPayload = {
        goals: buildDefaultGoals(fallbackSubjects),
        manualProgressByDate: {},
      };
      localStorage.setItem(storageKey(scopeId), JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<DailyGoalsPayload>;
    const goals = Array.isArray(parsed.goals)
      ? parsed.goals.filter(
          (g): g is DailyStudyGoal =>
            Boolean(g && typeof g.id === 'string' && typeof g.subjectName === 'string')
        )
      : buildDefaultGoals(fallbackSubjects);

    return {
      goals,
      manualProgressByDate:
        parsed.manualProgressByDate && typeof parsed.manualProgressByDate === 'object'
          ? parsed.manualProgressByDate
          : {},
    };
  } catch {
    return {
      goals: buildDefaultGoals(fallbackSubjects),
      manualProgressByDate: {},
    };
  }
}

export function saveDailyGoalsState(
  scopeId: string,
  payload: DailyGoalsPayload
): void {
  try {
    localStorage.setItem(storageKey(scopeId), JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Estimates today's automatic progress toward each subject target
 * from completed lectures, quizzes, EduGames, flashcards, and notes in the ledger.
 */
export function computeAutoProgressForGoal(
  goal: DailyStudyGoal,
  pointLedger: PointTransaction[],
  todayKey: string = toLocalDateKey(new Date())
): number {
  const subjectLower = goal.subjectName.toLowerCase();
  const tokens = subjectLower
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3 && t !== 'and' && t !== 'the');

  let credit = 0;
  for (const tx of pointLedger) {
    if (toLocalDateKey(tx.createdAt) !== todayKey) continue;
    const desc = (tx.description || '').toLowerCase();

    const matchesSubject =
      desc.includes(subjectLower) ||
      (tokens.length > 0 && tokens.some((tok) => desc.includes(tok)));

    if (!matchesSubject) continue;

    if (goal.unit === 'sessions') {
      credit += 1;
    } else {
      if (tx.activityType === 'resource_read') credit += 10;
      else if (tx.activityType === 'quiz_complete' || tx.activityType === 'daily_challenge') credit += 10;
      else if (tx.activityType === 'game_complete') credit += 8;
      else if (tx.activityType === 'flashcard_review') credit += 5;
      else credit += 5;
    }
  }

  return credit;
}
