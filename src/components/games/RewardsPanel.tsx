import { Award, CheckCircle2, Coins, Flame, Lock, Trophy } from 'lucide-react';
import { computeStudyStreak, toLocalDateKey } from '../../utils/studyCalendar';
import type {
  EduGameLeaderboardRow,
  EduGameUserSummary,
  PointTransaction,
} from '../../types';

interface RewardsPanelProps {
  summary: EduGameUserSummary;
  leaderboard: EduGameLeaderboardRow[];
  pointLedger: PointTransaction[];
  currentUserId?: string;
}

export function RewardsPanel({
  summary,
  leaderboard,
  pointLedger,
  currentUserId,
}: RewardsPanelProps) {
  const streak = computeStudyStreak(pointLedger);
  const level = Math.max(1, Math.floor(summary.xp / 100) + 1);
  const xpIntoLevel = summary.xp % 100;

  const todayKey = toLocalDateKey(new Date());
  const playedTodayCount = summary.recentSessions.filter(
    (s) => toLocalDateKey(s.submittedAt) === todayKey
  ).length;

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const playedThisWeekCount = summary.recentSessions.filter(
    (s) => new Date(s.submittedAt) >= sevenDaysAgo
  ).length;

  const achievements = [
    {
      id: 'first_victory',
      title: 'First Victory',
      description: 'Complete your first EduAna practice game.',
      unlocked: summary.gamesCompleted >= 1,
      progressLabel: `${Math.min(summary.gamesCompleted, 1)} / 1 game`,
    },
    {
      id: 'consistency_champion',
      title: 'Consistency Champion',
      description: 'Maintain a 7-day study and practice streak.',
      unlocked: streak.longestStreak >= 7,
      progressLabel: `${Math.min(streak.longestStreak, 7)} / 7 days`,
    },
    {
      id: 'bug_slayer',
      title: 'Bug Slayer',
      description: 'Complete 3 coding challenges in Coding Games.',
      unlocked: summary.codingSolved >= 3,
      progressLabel: `${Math.min(summary.codingSolved, 3)} / 3 coding games`,
    },
    {
      id: 'brain_master',
      title: 'Brain Master',
      description: 'Complete 3 logic or memory challenges in Brain Games.',
      unlocked: summary.brainSolved >= 3,
      progressLabel: `${Math.min(summary.brainSolved, 3)} / 3 brain games`,
    },
    {
      id: 'scholarly_xp',
      title: 'Scholarly Milestone',
      description: 'Reach 100 XP across lectures, quizzes, flashcards, and games.',
      unlocked: summary.xp >= 100,
      progressLabel: `${Math.min(summary.xp, 100)} / 100 XP`,
    },
  ];

  const challenges = [
    {
      id: 'daily_round',
      cadence: 'Daily challenge',
      title: 'Complete 1 game session today',
      reward: '+15 XP & Coins',
      current: Math.min(playedTodayCount, 1),
      target: 1,
    },
    {
      id: 'weekly_five',
      cadence: 'Weekly challenge',
      title: 'Finish 5 practice games this week',
      reward: 'Consistency progress',
      current: Math.min(playedThisWeekCount, 5),
      target: 5,
    },
    {
      id: 'coding_balance',
      cadence: 'Skill balance',
      title: 'Complete at least 1 coding challenge',
      reward: 'Badge progress',
      current: Math.min(summary.codingSolved, 1),
      target: 1,
    },
  ];

  return (
    <div className="space-y-6">
      {/* EduAna Rewards Summary Strip */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">EduAna Rewards</h2>
            <p className="text-xs text-slate-500">
              XP measures learning progress. Coins unlock optional study hints inside games and never replace grades or assessments.
            </p>
          </div>
          <span className="text-xs font-medium text-slate-600 tabular-nums">
            Level {level} · {xpIntoLevel}/100 XP to Level {level + 1}
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          <div className="p-5">
            <p className="text-xs text-slate-500">XP earned</p>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
              {summary.xp}
            </p>
            <div className="mt-2 h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600"
                style={{ width: `${xpIntoLevel}%` }}
              />
            </div>
          </div>

          <div className="p-5">
            <p className="text-xs text-slate-500">Hint coins</p>
            <p className="font-mono text-2xl font-semibold text-amber-700 tabular-nums mt-1 flex items-center gap-2">
              <Coins className="w-5 h-5 text-amber-600" />
              {summary.coins}
            </p>
            <p className="text-xs text-slate-500 mt-1">10 coins per in-game hint</p>
          </div>

          <div className="p-5">
            <p className="text-xs text-slate-500">Day streak</p>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1 flex items-center gap-2">
              <Flame className="w-5 h-5 text-orange-600" />
              {streak.currentStreak}
            </p>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              Best streak: {streak.longestStreak} day{streak.longestStreak === 1 ? '' : 's'}
            </p>
          </div>

          <div className="p-5">
            <p className="text-xs text-slate-500">Games completed</p>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
              {summary.gamesCompleted}
            </p>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              {summary.codingSolved} coding · {summary.brainSolved} brain
            </p>
          </div>
        </div>
      </section>

      {/* Challenges + Achievements Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">Daily & weekly challenges</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Steady practice goals that reward consistency and improvement
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {challenges.map((ch) => {
              const done = ch.current >= ch.target;
              const pct = Math.round((ch.current / ch.target) * 100);
              return (
                <div key={ch.id} className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-blue-700">{ch.cadence}</span>
                    <span className="text-slate-500 tabular-nums">
                      {ch.current}/{ch.target}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">{ch.title}</p>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${done ? 'bg-emerald-600' : 'bg-blue-600'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-500">
                    {done ? 'Goal completed' : `Reward: ${ch.reward}`}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
            <Award className="w-4 h-4 text-blue-700" />
            <h3 className="text-sm font-semibold text-slate-900">Achievement badges</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {achievements.map((badge) => (
              <div
                key={badge.id}
                className="px-6 py-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      badge.unlocked
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-400 border border-slate-200'
                    }`}
                  >
                    {badge.unlocked ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <Lock className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">{badge.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{badge.description}</p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p
                    className={`text-xs font-semibold ${
                      badge.unlocked ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                  >
                    {badge.unlocked ? 'Unlocked' : 'Locked'}
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                    {badge.progressLabel}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* History + Leaderboard Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">Recent game history</h3>
          </div>
          {summary.recentSessions.length === 0 ? (
            <div className="p-6 text-xs text-slate-500">
              Complete any game to view your graded rounds, XP awards, and coins earned here.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {summary.recentSessions.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className="px-6 py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {item.gameTitle}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.category} · {new Date(item.submittedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="text-xs font-semibold text-slate-900">
                      {item.score}/{item.total}
                    </p>
                    <p className="text-[11px] text-emerald-700">
                      +{item.xpAwarded} XP · +{item.coinsAwarded} coins
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-600" />
            <h3 className="text-sm font-semibold text-slate-900">EduGames leaderboard</h3>
          </div>
          {leaderboard.length === 0 ? (
            <div className="p-6 text-xs text-slate-500">No learner rankings yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                    <th className="py-2.5 pl-6 pr-3">Rank</th>
                    <th className="py-2.5 px-3">Learner</th>
                    <th className="py-2.5 px-3 text-right">Level</th>
                    <th className="py-2.5 px-3 text-right">Games</th>
                    <th className="py-2.5 pl-3 pr-6 text-right">XP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {leaderboard.map((row, idx) => {
                    const isSelf = row.userId === currentUserId;
                    return (
                      <tr
                        key={row.userId}
                        className={isSelf ? 'bg-blue-50/60 font-semibold' : ''}
                      >
                        <td className="py-3 pl-6 pr-3 font-mono text-slate-500 tabular-nums">
                          #{idx + 1}
                        </td>
                        <td className="py-3 px-3 text-slate-900 truncate max-w-[160px]">
                          {row.name}
                          {isSelf ? ' (You)' : ''}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-700 tabular-nums">
                          Lv. {row.level}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-700 tabular-nums">
                          {row.gamesCompleted}
                        </td>
                        <td className="py-3 pl-3 pr-6 text-right font-mono font-semibold text-slate-900 tabular-nums">
                          {row.xp}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
