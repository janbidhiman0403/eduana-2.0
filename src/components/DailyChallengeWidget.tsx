import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Play,
  RotateCcw,
  Timer,
  XCircle,
  Zap,
} from 'lucide-react';
import { api } from '../api/client';
import {
  getGuestDailyChallengeToday,
  recordGuestDailyChallengeResult,
} from '../api/guestStore';
import { toLocalDateKey } from '../utils/studyCalendar';
import type {
  DailyChallengeInfo,
  DailyChallengeStart,
  DailyChallengeSubmitResult,
  User,
} from '../types';

interface DailyChallengeWidgetProps {
  user: User | null;
  activeBandId: string;
  onChallengeCompleted: (totalPoints: number) => void;
}

function getSecondsUntilMidnight(): number {
  const now = new Date();
  const midnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0
  );
  return Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
}

function formatHms(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatMmSs(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function DailyChallengeWidget({
  user,
  activeBandId,
  onChallengeCompleted,
}: DailyChallengeWidgetProps) {
  const todayKey = toLocalDateKey(new Date());

  const [info, setInfo] = useState<DailyChallengeInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Live countdown to daily challenge reset
  const [resetSeconds, setResetSeconds] = useState<number>(() =>
    getSecondsUntilMidnight()
  );

  // Active timed challenge state
  const [activeChallenge, setActiveChallenge] = useState<DailyChallengeStart | null>(
    null
  );
  const [questionIdx, setQuestionIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [sprintSecondsLeft, setSprintSecondsLeft] = useState<number>(0);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<DailyChallengeSubmitResult | null>(null);

  const answersRef = useRef(answers);
  answersRef.current = answers;
  const autoSubmittedRef = useRef(false);

  const loadInfo = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ date: todayKey });
      if (activeBandId) qs.set('bandId', activeBandId);
      const data = await api.get<DailyChallengeInfo>(
        `/api/daily-challenge?${qs.toString()}`
      );
      if (!user) {
        const guestStatus = getGuestDailyChallengeToday(todayKey);
        setInfo({
          ...data,
          completedToday: guestStatus.completedToday,
          lastAttempt: guestStatus.lastAttempt,
        });
      } else {
        setInfo(data);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to load daily challenge.'
      );
    } finally {
      setLoading(false);
    }
  }, [activeBandId, todayKey, user]);

  useEffect(() => {
    void loadInfo();
  }, [loadInfo]);

  // Update reset countdown every second while idle or viewing results
  useEffect(() => {
    const id = setInterval(() => {
      setResetSeconds(getSecondsUntilMidnight());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const handleSubmit = useCallback(
    async (chosenAnswers?: Record<string, string>) => {
      if (!activeChallenge || submitting) return;
      setSubmitting(true);
      setErrorMsg('');
      try {
        const res = await api.post<DailyChallengeSubmitResult>(
          `/api/daily-challenge/${encodeURIComponent(activeChallenge.attemptId)}/submit`,
          { answers: chosenAnswers ?? answersRef.current }
        );

        let finalResult = res;
        if (!user) {
          const guestRes = recordGuestDailyChallengeResult({
            attemptId: res.attemptId,
            dateKey: res.dateKey,
            title: res.title,
            subjectName: res.subjectName,
            score: res.score,
            total: res.total,
            baseXp: res.baseXp,
            dailyBonusXp: res.dailyBonusXp,
            speedBonusXp: res.speedBonusXp,
          });
          finalResult = {
            ...res,
            dailyBonusXp: guestRes.dailyBonusXp,
            speedBonusXp: guestRes.speedBonusXp,
            totalXpAwarded: guestRes.totalXpAwarded,
            coinsAwarded: guestRes.coinsAwarded,
            alreadyClaimedDailyBonus: guestRes.alreadyClaimedDailyBonus,
            totalPoints: guestRes.totalPoints,
          };
          onChallengeCompleted(guestRes.totalPoints);
        } else {
          onChallengeCompleted(res.totalPoints);
        }

        setActiveChallenge(null);
        setResult(finalResult);
        await loadInfo();
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to submit daily challenge.'
        );
      } finally {
        setSubmitting(false);
      }
    },
    [activeChallenge, loadInfo, onChallengeCompleted, submitting, user]
  );

  // Active sprint countdown timer
  useEffect(() => {
    if (!activeChallenge) return;
    if (sprintSecondsLeft <= 0) {
      if (!autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        void handleSubmit(answersRef.current);
      }
      return;
    }
    const timer = setTimeout(() => {
      setSprintSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [activeChallenge, handleSubmit, sprintSecondsLeft]);

  async function handleStartChallenge() {
    setErrorMsg('');
    setResult(null);
    setStarting(true);
    autoSubmittedRef.current = false;
    try {
      const started = await api.post<DailyChallengeStart>('/api/daily-challenge/start', {
        dateKey: todayKey,
        bandId: activeBandId,
      });
      setAnswers({});
      setQuestionIdx(0);
      setSprintSecondsLeft(started.timeLimitSeconds);
      setActiveChallenge(started);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to start daily challenge.'
      );
    } finally {
      setStarting(false);
    }
  }

  if (loading && !info) {
    return (
      <div className="h-36 bg-white border border-slate-200 rounded-2xl animate-pulse" />
    );
  }

  if (!info && !activeChallenge && !result) {
    return null;
  }

  // Active Timed Sprint View
  if (activeChallenge) {
    const qn = activeChallenge.questions[questionIdx];
    const total = activeChallenge.questions.length;
    const selectedOption = qn ? answers[qn.id] || '' : '';
    const answeredCount = activeChallenge.questions.filter((q) =>
      Boolean(answers[q.id])
    ).length;
    const speedWindowSec = Math.floor(activeChallenge.timeLimitSeconds * 0.75);
    const elapsed = activeChallenge.timeLimitSeconds - sprintSecondsLeft;
    const timePct = Math.round(
      (sprintSecondsLeft / Math.max(1, activeChallenge.timeLimitSeconds)) * 100
    );

    return (
      <section
        aria-label="Active daily quiz challenge"
        className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-blue-700">
              Daily Quiz Challenge · {activeChallenge.subjectName} · Question {questionIdx + 1}{' '}
              of {total}
            </p>
            <h2 className="text-base font-semibold text-slate-900 mt-0.5">
              {activeChallenge.title}
            </h2>
          </div>

          <div className="flex items-center gap-3 tabular-nums">
            <span className="hidden sm:inline text-xs text-slate-500">
              {elapsed <= speedWindowSec
                ? `Speed bonus active (+${activeChallenge.speedBonusXp} XP)`
                : 'Standard XP window'}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 font-mono text-sm font-semibold px-3 py-1.5 rounded-lg border ${
                sprintSecondsLeft <= 15
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : sprintSecondsLeft <= 30
                    ? 'bg-amber-50 border-amber-200 text-amber-800'
                    : 'bg-slate-100 border-slate-200 text-slate-900'
              }`}
            >
              <Timer className="w-4 h-4" />
              {formatMmSs(sprintSecondsLeft)}
            </span>
          </div>
        </div>

        {/* Countdown Progress Bar */}
        <div className="h-1.5 bg-slate-100">
          <div
            className={`h-full transition-all duration-300 ${
              sprintSecondsLeft <= 15
                ? 'bg-red-600'
                : sprintSecondsLeft <= 30
                  ? 'bg-amber-500'
                  : 'bg-blue-600'
            }`}
            style={{ width: `${timePct}%` }}
          />
        </div>

        {errorMsg && (
          <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
            {errorMsg}
          </div>
        )}

        {qn && (
          <div className="p-6 space-y-5">
            <h3 className="text-base font-semibold text-slate-900 leading-snug">
              {qn.questionText}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {qn.options.map((opt, idx) => {
                const chosen = selectedOption === opt;
                const letter = String.fromCharCode(65 + idx);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => ({ ...prev, [qn.id]: opt }))
                    }
                    className={`p-4 rounded-xl border text-left flex items-start gap-3 transition-colors cursor-pointer ${
                      chosen
                        ? 'bg-blue-50 border-blue-600 text-slate-900'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60 text-slate-800'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-md text-xs font-mono font-semibold flex items-center justify-center shrink-0 ${
                        chosen
                          ? 'bg-blue-700 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {letter}
                    </span>
                    <span className="text-sm font-medium leading-snug">{opt}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setQuestionIdx((i) => Math.max(0, i - 1))}
                  disabled={questionIdx === 0}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg cursor-pointer"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => setActiveChallenge(null)}
                  className="px-3 py-2 text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <span className="text-xs text-slate-500 tabular-nums ml-1">
                  {answeredCount}/{total} answered
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                {questionIdx < total - 1 ? (
                  <button
                    type="button"
                    onClick={() => setQuestionIdx((i) => i + 1)}
                    className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                  >
                    Next question
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleSubmit()}
                    disabled={submitting || answeredCount === 0}
                    className="px-5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg cursor-pointer"
                  >
                    {submitting ? 'Grading...' : 'Submit challenge'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </section>
    );
  }

  // Graded Result View
  if (result) {
    return (
      <section
        aria-label="Daily quiz challenge result"
        className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
      >
        <div className="px-6 py-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-emerald-700 inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Daily Challenge Completed · {result.subjectName}
            </p>
            <h2 className="text-lg font-semibold text-slate-900">{result.title}</h2>
            <p className="text-xs text-slate-600 tabular-nums">
              Score: <strong className="text-slate-900">{result.score}/{result.total}</strong> ·
              Completed in <strong className="text-slate-900">{result.elapsedSeconds}s</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {result.alreadyClaimedDailyBonus ? (
              <div className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700">
                Practice replay complete · Daily bonus already claimed today
              </div>
            ) : (
              <div className="px-4 py-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs tabular-nums">
                <p className="font-mono text-sm font-semibold text-emerald-900">
                  +{result.totalXpAwarded} XP · +{result.coinsAwarded} coins
                </p>
                <p className="text-[11px] text-emerald-800 mt-0.5">
                  {result.baseXp} base + {result.dailyBonusXp} daily bonus
                  {result.speedBonusXp > 0 ? ` + ${result.speedBonusXp} speed bonus` : ''}
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setResult(null)}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {result.review.map((item, idx) => (
            <div key={item.questionId} className="px-6 py-4 space-y-1.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2">
                  {item.isCorrect ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
                  )}
                  <p className="text-sm font-medium text-slate-900">
                    {idx + 1}. {item.questionText}
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold shrink-0 ${
                    item.isCorrect ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {item.isCorrect ? 'Correct' : 'Incorrect'}
                </span>
              </div>
              <div className="pl-6 text-xs text-slate-600 space-y-0.5">
                {!item.isCorrect && (
                  <p>
                    Your answer: {item.selectedAnswer || 'None'} · Correct:{' '}
                    <span className="font-semibold text-emerald-800">
                      {item.correctAnswer}
                    </span>
                  </p>
                )}
                <p className="text-slate-700 leading-relaxed">{item.explanation}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  // Idle / Ready Banner View
  if (!info) return null;
  const maxPossibleXp =
    10 + info.questionCount * 5 + info.dailyBonusXp + info.speedBonusXp;

  return (
    <section
      aria-label="Daily quiz challenge"
      className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
    >
      <div className="space-y-2 max-w-2xl">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5 font-semibold text-amber-800">
            <Zap className="w-3.5 h-3.5 text-amber-600" />
            Daily Quiz Challenge
          </span>
          <span aria-hidden="true">·</span>
          <span>{info.subjectName}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            {info.questionCount} questions · {formatMmSs(info.timeLimitSeconds)} timer
          </span>
        </div>

        <h2 className="text-lg font-semibold text-slate-900">{info.title}</h2>

        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          {info.completedToday && info.lastAttempt ? (
            <>
              Completed today with{' '}
              <strong className="text-slate-900 tabular-nums">
                {info.lastAttempt.score}/{info.lastAttempt.total}
              </strong>{' '}
              (+{info.lastAttempt.totalXpAwarded} XP earned). Replay anytime for extra practice before tomorrow’s challenge arrives.
            </>
          ) : (
            <>
              Complete today’s timed sprint to earn{' '}
              <strong className="text-slate-900 tabular-nums">
                +{info.dailyBonusXp} Daily Bonus XP
              </strong>{' '}
              plus{' '}
              <strong className="text-slate-900 tabular-nums">
                +{info.speedBonusXp} Speed Bonus XP
              </strong>{' '}
              when finishing early (up to {maxPossibleXp} XP & 10 coins).
            </>
          )}
        </p>

        {errorMsg && <p className="text-xs text-red-700">{errorMsg}</p>}
      </div>

      <div className="flex flex-wrap sm:flex-nowrap items-center gap-4 shrink-0">
        <div className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl tabular-nums">
          <p className="text-[11px] text-slate-500 inline-flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Next reset in
          </p>
          <p className="font-mono text-sm font-semibold text-slate-900 mt-0.5">
            {formatHms(resetSeconds)}
          </p>
        </div>

        {info.completedToday ? (
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap">
              <Award className="w-4 h-4" />
              Bonus claimed
            </span>
            <button
              type="button"
              onClick={() => void handleStartChallenge()}
              disabled={starting}
              className="px-4 py-2.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {starting ? 'Loading...' : 'Replay practice'}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => void handleStartChallenge()}
            disabled={starting}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-xl inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            {starting ? 'Starting...' : 'Start daily challenge'}
          </button>
        )}
      </div>
    </section>
  );
}
