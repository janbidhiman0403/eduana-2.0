import type { PointTransaction } from '../types';

export interface DayStudySummary {
  dateKey: string; // YYYY-MM-DD local
  totalPoints: number;
  activityCount: number;
  items: PointTransaction[];
}

export interface StreakStats {
  currentStreak: number;
  longestStreak: number;
  studiedToday: boolean;
  totalActiveDays: number;
  byDay: Map<string, DayStudySummary>;
  last7Days: Array<{
    dateKey: string;
    shortDay: string;
    dayNum: number;
    isToday: boolean;
    summary: DayStudySummary | null;
  }>;
}

export function toLocalDateKey(dateInput: Date | string): string {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDays(date: Date, delta: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + delta);
  return next;
}

export function computeStudyStreak(
  pointLedger: PointTransaction[],
  referenceNow: Date = new Date()
): StreakStats {
  const byDay = new Map<string, DayStudySummary>();

  for (const tx of pointLedger) {
    const key = toLocalDateKey(tx.createdAt);
    if (!key) continue;
    const existing = byDay.get(key) || {
      dateKey: key,
      totalPoints: 0,
      activityCount: 0,
      items: [],
    };
    existing.totalPoints += tx.points;
    existing.activityCount += 1;
    existing.items.push(tx);
    byDay.set(key, existing);
  }

  const todayKey = toLocalDateKey(referenceNow);
  const yesterdayKey = toLocalDateKey(addDays(referenceNow, -1));
  const studiedToday = byDay.has(todayKey);

  // Current streak: consecutive days ending today (or yesterday if not studied yet today)
  let currentStreak = 0;
  let cursor: Date | null = studiedToday
    ? referenceNow
    : byDay.has(yesterdayKey)
      ? addDays(referenceNow, -1)
      : null;

  while (cursor) {
    const key = toLocalDateKey(cursor);
    if (!byDay.has(key)) break;
    currentStreak += 1;
    cursor = addDays(cursor, -1);
  }

  // Longest streak across all sorted active dates
  const sortedKeys = Array.from(byDay.keys()).sort();
  let longestStreak = 0;
  let run = 0;
  let prevDate: Date | null = null;

  for (const key of sortedKeys) {
    const [yy, mm, dd] = key.split('-').map(Number);
    const curr = new Date(yy, (mm || 1) - 1, dd || 1);
    if (prevDate) {
      const expectedNext = toLocalDateKey(addDays(prevDate, 1));
      run = key === expectedNext ? run + 1 : 1;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prevDate = curr;
  }

  // Rolling 7-day habit strip
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(referenceNow, i - 6);
    const key = toLocalDateKey(d);
    return {
      dateKey: key,
      shortDay: d.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2),
      dayNum: d.getDate(),
      isToday: key === todayKey,
      summary: byDay.get(key) || null,
    };
  });

  return {
    currentStreak,
    longestStreak,
    studiedToday,
    totalActiveDays: byDay.size,
    byDay,
    last7Days,
  };
}

export interface CalendarCell {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  summary: DayStudySummary | null;
}

export function buildMonthGrid(
  year: number,
  monthIndex: number,
  byDay: Map<string, DayStudySummary>,
  referenceNow: Date = new Date()
): CalendarCell[] {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startWeekday = firstOfMonth.getDay(); // 0 (Sun) - 6 (Sat)
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;
  const todayKey = toLocalDateKey(referenceNow);

  const cells: CalendarCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const cellDate = new Date(year, monthIndex, 1 - startWeekday + i);
    const dateKey = toLocalDateKey(cellDate);
    cells.push({
      dateKey,
      dayNumber: cellDate.getDate(),
      inCurrentMonth: cellDate.getMonth() === monthIndex,
      isToday: dateKey === todayKey,
      summary: byDay.get(dateKey) || null,
    });
  }
  return cells;
}
