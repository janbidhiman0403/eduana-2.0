import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  Gamepad2,
  Layers,
} from 'lucide-react';
import { api } from '../api/client';
import { getGuestProgressReport } from '../api/guestStore';
import { getVisualForBand, VISUAL_ASSETS } from '../utils/visualCatalog';
import { MediaFrame } from './MediaFrame';
import { DailyChallengeWidget } from './DailyChallengeWidget';
import { DailyStudyGoalsWidget } from './DailyStudyGoalsWidget';
import { StudyStreakCalendar } from './StudyStreakCalendar';
import type {
  AppView,
  LearningBand,
  LevelItem,
  ProgressData,
  QuizSummary,
  ResourceItem,
  SubjectItem,
  User,
} from '../types';

interface HomeWorkspaceProps {
  user: User | null;
  totalPoints: number;
  learningBands: LearningBand[];
  levels: LevelItem[];
  subjects: SubjectItem[];
  activeBandId: string;
  onSelectBand: (bandId: string) => void;
  onNavigate: (view: AppView) => void;
  onOpenLecture: (resourceId: string) => void;
  onPointsChanged: (totalPoints: number) => void;
}

export function HomeWorkspace({
  user,
  totalPoints,
  learningBands,
  levels,
  subjects,
  activeBandId,
  onSelectBand,
  onNavigate,
  onOpenLecture,
  onPointsChanged,
}: HomeWorkspaceProps) {
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [quizzes, setQuizzes] = useState<QuizSummary[]>([]);
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = activeBandId ? `?bandId=${encodeURIComponent(activeBandId)}` : '';

    Promise.all([
      api.get<{ items: ResourceItem[] }>(`/api/resources${params}`),
      api.get<{ items: QuizSummary[] }>(`/api/quizzes${params}`),
      user
        ? api.get<ProgressData>('/api/me/progress')
        : Promise.resolve(getGuestProgressReport()),
    ])
      .then(([resData, quizData, progData]) => {
        if (!active) return;
        setResources(resData.items);
        setQuizzes(quizData.items);
        setProgress(progData);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeBandId, user, totalPoints]);

  const activeBand = learningBands.find((b) => b.id === activeBandId);
  const bandLevels = activeBandId
    ? levels.filter((l) => l.learningBandId === activeBandId)
    : levels;
  const levelIds = new Set(bandLevels.map((l) => l.id));
  const bandSubjects = subjects.filter((s) => levelIds.has(s.levelId));
  const heroVisual = getVisualForBand(activeBandId);

  return (
    <div className="space-y-6">
      {/* Illustrated Study Desk Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 bg-white border border-slate-200 rounded-2xl overflow-hidden items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-medium text-blue-700">
              {activeBand ? activeBand.name : 'All 7 learning stages'}
            </p>
            <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-slate-900 leading-tight">
              {user ? `Welcome back, ${user.name.split(' ')[0]}` : 'Personal study desk'}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {activeBand
                ? activeBand.description
                : 'Select any learning stage below to explore illustrated lectures, take timed quizzes, play practice games, and inspect your graphical result analysis immediately.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('lectures')}
              className="px-4 py-2.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              Lectures
            </button>
            <button
              type="button"
              onClick={() => onNavigate('flashcards')}
              className="px-4 py-2.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Layers className="w-4 h-4" />
              Flashcards
            </button>
            <button
              type="button"
              onClick={() => onNavigate('quizzes')}
              className="px-4 py-2.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ClipboardCheck className="w-4 h-4" />
              Quizzes
            </button>
            <button
              type="button"
              onClick={() => onNavigate('games')}
              className="px-4 py-2.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Gamepad2 className="w-4 h-4" />
              EduGames
            </button>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="px-4 py-2.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BarChart3 className="w-4 h-4" />
              Result charts
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[220px]">
          <MediaFrame
            src={heroVisual.src}
            alt={heroVisual.alt}
            className="w-full h-full"
            imgClassName="w-full h-full lg:h-full object-cover"
            fallbackTitle={activeBand ? activeBand.name : 'EduAna Study Desk'}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/75 via-slate-900/20 to-transparent flex flex-col justify-end p-6 text-white">
            <p className="text-xs text-slate-200">
              {activeBand ? 'Stage curriculum ready' : 'Open access across all levels'}
            </p>
            <p className="text-sm font-semibold mt-0.5 tabular-nums">
              {resources.length} lectures · {quizzes.length} quizzes · 44 EduGames
            </p>
          </div>
        </div>
      </section>

      {/* Horizontal Learning Stage Tabs */}
      <section aria-label="Learning stage filter" className="overflow-x-auto pb-1">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/75 rounded-xl min-w-full sm:min-w-0">
          <button
            type="button"
            onClick={() => onSelectBand('')}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeBandId === ''
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Stages
          </button>
          {learningBands.map((band) => {
            const selected = band.id === activeBandId;
            const shortName = band.name.split('(')[0].trim();
            return (
              <button
                key={band.id}
                type="button"
                onClick={() => onSelectBand(band.id)}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selected
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {shortName}
              </button>
            );
          })}
        </div>
      </section>

      {/* 4-Column Metric Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 bg-white rounded-2xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5">
          <p className="text-xs text-slate-500">Published lectures</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {resources.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Across {bandSubjects.length} subject{bandSubjects.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs text-slate-500">Available quizzes</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {quizzes.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Instant grading & explanations</p>
        </div>

        <div className="p-5">
          <p className="text-xs text-slate-500">Quiz accuracy</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {progress && progress.completedQuizzesCount > 0
              ? `${progress.overallAccuracy}%`
              : '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {progress ? `${progress.completedQuizzesCount} quiz attempt(s)` : 'Ready to start'}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs text-slate-500">Session points</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {totalPoints}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="text-xs font-medium text-blue-700 hover:text-blue-900 mt-1 cursor-pointer"
          >
            View report analysis →
          </button>
        </div>
      </section>

      {/* Daily Quiz Challenge with Countdown Timer & Bonus XP */}
      <DailyChallengeWidget
        user={user}
        activeBandId={activeBandId}
        onChallengeCompleted={onPointsChanged}
      />

      {/* Daily Streak Counter & Interactive Study Calendar */}
      <StudyStreakCalendar
        pointLedger={progress?.pointLedger || []}
        onNavigate={onNavigate}
      />

      {/* Daily Study Goals with Customizable Subject Targets & Progress Rings */}
      <DailyStudyGoalsWidget
        scopeId={user ? user.id : 'guest'}
        subjects={bandSubjects}
        pointLedger={progress?.pointLedger || []}
        onNavigate={onNavigate}
      />

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-blue-700" />
              <h2 className="text-sm font-semibold text-slate-900">
                Lectures for this stage
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('lectures')}
              className="text-xs font-medium text-blue-700 hover:text-blue-900 inline-flex items-center gap-1 cursor-pointer"
            >
              Browse all
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {loading ? (
            <div className="p-6 space-y-3">
              <div className="h-14 bg-slate-100 rounded-lg animate-pulse" />
              <div className="h-14 bg-slate-100 rounded-lg animate-pulse" />
            </div>
          ) : resources.length === 0 ? (
            <div className="p-6 text-sm text-slate-500">
              No published lectures in this stage yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {resources.slice(0, 5).map((res) => {
                const thumb = getVisualForBand(res.learningBandId, res.subjectName);
                return (
                  <div
                    key={res.id}
                    className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <MediaFrame
                        src={thumb.src}
                        alt={thumb.alt}
                        className="w-14 h-11 rounded-lg shrink-0 border border-slate-200/80"
                        fallbackTitle={res.subjectName}
                      />
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500 truncate">
                          {res.subjectName} · {res.topicName} · {res.readMinutes} min
                        </p>
                        <p className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                          {res.title}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenLecture(res.id)}
                      className="px-3.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Open
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-blue-700" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Practice quizzes
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('quizzes')}
                className="text-xs font-medium text-blue-700 hover:text-blue-900 inline-flex items-center gap-1 cursor-pointer"
              >
                All quizzes
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {quizzes.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">
                No quizzes in this stage yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {quizzes.slice(0, 4).map((qz) => (
                  <div
                    key={qz.id}
                    className="px-6 py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {qz.title}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {qz.questionCount} questions · {qz.timeLimitMinutes} min
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('quizzes')}
                      className="text-xs font-medium text-blue-700 hover:text-blue-900 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Start
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <MediaFrame
              src={VISUAL_ASSETS.reportMastery}
              alt="Open notebook with geometric compass and ink performance charts"
              className="w-full h-32"
              fallbackTitle="Graphical Result Analysis"
            />
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-blue-700" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Interactive practice & graphical reports
                </h2>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Test your skills in pattern, grammar, code tracing, or speed math games, then inspect your radar chart and score trends in Report Analysis.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('games')}
                  className="py-2.5 px-3 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Open EduGames
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('reports')}
                  className="py-2.5 px-3 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                >
                  Result charts
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
