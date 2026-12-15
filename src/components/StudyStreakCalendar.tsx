import { useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Trophy,
} from 'lucide-react';
import {
  buildMonthGrid,
  computeStudyStreak,
  toLocalDateKey,
} from '../utils/studyCalendar';
import type { AppView, PointTransaction } from '../types';

interface StudyStreakCalendarProps {
  pointLedger: PointTransaction[];
  onNavigate: (view: AppView) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function StudyStreakCalendar({
  pointLedger,
  onNavigate,
}: StudyStreakCalendarProps) {
  const now = useMemo(() => new Date(), []);
  const todayKey = toLocalDateKey(now);

  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  const streak = useMemo(
    () => computeStudyStreak(pointLedger, now),
    [pointLedger, now]
  );

  const monthCells = useMemo(
    () => buildMonthGrid(viewYear, viewMonth, streak.byDay, now),
    [viewYear, viewMonth, streak.byDay, now]
  );

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString(
    undefined,
    { month: 'long', year: 'numeric' }
  );

  const activeDaysInViewedMonth = monthCells.filter(
    (c) => c.inCurrentMonth && c.summary && c.summary.activityCount > 0
  ).length;

  const selectedDaySummary = streak.byDay.get(selectedDateKey) || null;
  const selectedDateReadable = (() => {
    const [yy, mm, dd] = selectedDateKey.split('-').map(Number);
    if (!yy || !mm || !dd) return selectedDateKey;
    return new Date(yy, mm - 1, dd).toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
  })();

  function shiftMonth(delta: number) {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  }

  function jumpToToday() {
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDateKey(todayKey);
  }

  return (
    <section
      aria-label="Daily study streak and calendar"
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12"
    >
      {/* Left Column: Daily Streak Counter + 7-Day Habit Strip + Selected Day Detail */}
      <div className="lg:col-span-5 p-6 sm:p-7 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col justify-between gap-6">
        <div className="space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-500">
                Daily study habit
              </p>
              <div className="flex items-baseline gap-2.5">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 shrink-0">
                  <Flame className="w-5 h-5" />
                </span>
                <span className="font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                  {streak.currentStreak}
                </span>
                <span className="text-sm font-medium text-slate-700">
                  {streak.currentStreak === 1 ? 'day streak' : 'days streak'}
                </span>
              </div>
            </div>

            <div className="text-right shrink-0">
              <p className="text-xs text-slate-500 inline-flex items-center gap-1 justify-end">
                <Trophy className="w-3.5 h-3.5 text-amber-600" />
                Best streak
              </p>
              <p className="font-mono text-base font-semibold text-slate-900 tabular-nums mt-0.5">
                {streak.longestStreak} {streak.longestStreak === 1 ? 'day' : 'days'}
              </p>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {streak.studiedToday
              ? 'Today is logged in your study streak. Consistent daily practice strengthens long-term retention.'
              : streak.currentStreak > 0
                ? 'Complete any lecture, quiz, game, or study note today to extend your active streak.'
                : 'Complete one lecture, quiz, game, or note today to start your daily study streak.'}
          </p>

          {/* 7-Day Rolling Habit Strip */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Last 7 days</span>
              <span className="font-mono tabular-nums">
                {streak.last7Days.filter((d) => d.summary !== null).length}/7 active
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {streak.last7Days.map((day) => {
                const done = day.summary !== null;
                const isSelected = selectedDateKey === day.dateKey;
                return (
                  <button
                    key={day.dateKey}
                    type="button"
                    onClick={() => {
                      const [yy, mm] = day.dateKey.split('-').map(Number);
                      if (yy && mm) {
                        setViewYear(yy);
                        setViewMonth(mm - 1);
                      }
                      setSelectedDateKey(day.dateKey);
                    }}
                    aria-label={`${day.dateKey}: ${
                      done
                        ? `${day.summary!.activityCount} activities`
                        : 'No study activity'
                    }`}
                    className={`py-2 px-1 rounded-xl border text-center transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-blue-700 ring-1 ring-blue-700'
                        : done
                          ? 'border-emerald-200 bg-emerald-50/70'
                          : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100'
                    }`}
                  >
                    <span className="block text-[10px] font-medium text-slate-500">
                      {day.shortDay}
                    </span>
                    <span className="block font-mono text-xs font-semibold text-slate-900 tabular-nums mt-0.5">
                      {day.dayNum}
                    </span>
                    <span className="mt-1 flex justify-center">
                      {done ? (
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                      ) : (
                        <span className="w-3.5 h-3.5 text-[10px] text-slate-400 leading-none">
                          —
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Selected Date Activity Log */}
        <div className="pt-4 border-t border-slate-100 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-900">
              {selectedDateKey === todayKey
                ? `Today · ${selectedDateReadable}`
                : selectedDateReadable}
            </span>
            <span className="font-mono text-slate-600 tabular-nums">
              {selectedDaySummary
                ? `+${selectedDaySummary.totalPoints} pts`
                : '0 pts'}
            </span>
          </div>

          {selectedDaySummary ? (
            <ul className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
              {selectedDaySummary.items.map((item) => (
                <li
                  key={item.id}
                  className="text-xs text-slate-700 flex items-center justify-between gap-3 py-1 border-b border-slate-100 last:border-b-0"
                >
                  <span className="truncate">{item.description}</span>
                  <span className="font-mono font-medium text-emerald-700 shrink-0 tabular-nums">
                    +{item.points}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>No completed study sessions logged on this date.</span>
              <button
                type="button"
                onClick={() => onNavigate('quizzes')}
                className="font-medium text-blue-700 hover:text-blue-900 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Take a quick quiz →
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Interactive Monthly Study Calendar */}
      <div className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CalendarDays className="w-4 h-4 text-blue-700 shrink-0" />
            <div>
              <h2 className="text-sm sm:text-base font-semibold text-slate-900">
                {monthLabel}
              </h2>
              <p className="text-xs text-slate-500 tabular-nums">
                {activeDaysInViewedMonth} active study{' '}
                {activeDaysInViewedMonth === 1 ? 'day' : 'days'} this month ·{' '}
                {streak.totalActiveDays} total
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={jumpToToday}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="space-y-1.5">
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="text-[11px] font-medium text-slate-500 py-1"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {monthCells.map((cell) => {
              const count = cell.summary?.activityCount || 0;
              const isSelected = selectedDateKey === cell.dateKey;

              let tileClass =
                'bg-slate-50/70 border-slate-200/80 text-slate-700 hover:bg-slate-100';
              if (!cell.inCurrentMonth) {
                tileClass =
                  'bg-white border-slate-100 text-slate-400 hover:bg-slate-50';
              } else if (count >= 2) {
                tileClass =
                  'bg-emerald-600 border-emerald-700 text-white hover:bg-emerald-700';
              } else if (count === 1) {
                tileClass =
                  'bg-emerald-100/90 border-emerald-300 text-emerald-950 hover:bg-emerald-200/80';
              }

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => setSelectedDateKey(cell.dateKey)}
                  aria-label={`${cell.dateKey}${
                    count > 0
                      ? `, ${count} study activities, ${cell.summary!.totalPoints} points`
                      : ', no study activity'
                  }`}
                  className={`min-h-[46px] p-1.5 rounded-xl border flex flex-col items-center justify-between transition-colors cursor-pointer ${tileClass} ${
                    isSelected ? 'ring-2 ring-blue-700 ring-offset-1' : ''
                  }`}
                >
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      cell.isToday ? 'underline decoration-2 underline-offset-2 font-semibold' : 'font-medium'
                    }`}
                  >
                    {cell.dayNumber}
                  </span>
                  <span
                    className={`text-[10px] font-mono tabular-nums leading-none ${
                      count >= 2
                        ? 'text-emerald-50'
                        : count === 1
                          ? 'text-emerald-800'
                          : 'text-transparent'
                    }`}
                  >
                    {count > 0 ? `${count}×` : '·'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Calendar Legend */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500">
          <span>Click any date to inspect completed study work</span>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-slate-100 border border-slate-200 inline-block" />
              No activity
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-300 inline-block" />
              1 activity
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-emerald-600 inline-block" />
              2+ activities
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
