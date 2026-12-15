import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Eye,
  SlidersHorizontal,
} from 'lucide-react';
import { api } from '../api/client';
import { getGuestProgressReport } from '../api/guestStore';
import { VISUAL_ASSETS } from '../utils/visualCatalog';
import { MediaFrame } from './MediaFrame';
import type { ProgressData, User } from '../types';

interface ReportAnalysisViewProps {
  user: User | null;
  onGoToLectures: () => void;
  onGoToQuizzes: () => void;
  onGoToGames: () => void;
}

const SAMPLE_PREVIEW_DATA: ProgressData = {
  totalPoints: 145,
  completedQuizzesCount: 5,
  completedResourcesCount: 4,
  gamesPlayedCount: 3,
  notesSavedCount: 2,
  overallAccuracy: 82,
  topicBreakdown: [
    {
      topicName: 'Photosynthesis & Leaf Structure',
      subjectName: 'Science & Biology',
      correct: 4,
      total: 4,
      attempts: 1,
      accuracy: 100,
    },
    {
      topicName: 'Loop Tracing & Complexity',
      subjectName: 'Computer Science',
      correct: 4,
      total: 5,
      attempts: 1,
      accuracy: 80,
    },
    {
      topicName: 'Ratios, Time & Work',
      subjectName: 'Quantitative Aptitude',
      correct: 3,
      total: 4,
      attempts: 1,
      accuracy: 75,
    },
    {
      topicName: 'Quadratic Equations',
      subjectName: 'Mathematics',
      correct: 3,
      total: 5,
      attempts: 1,
      accuracy: 60,
    },
    {
      topicName: 'Parts of Speech',
      subjectName: 'English Grammar',
      correct: 4,
      total: 4,
      attempts: 1,
      accuracy: 100,
    },
  ],
  subjectMastery: [
    {
      subjectName: 'Science & Biology',
      accuracy: 100,
      attempts: 1,
      correct: 4,
      total: 4,
    },
    {
      subjectName: 'English Grammar',
      accuracy: 100,
      attempts: 1,
      correct: 4,
      total: 4,
    },
    {
      subjectName: 'Computer Science',
      accuracy: 80,
      attempts: 1,
      correct: 4,
      total: 5,
    },
    {
      subjectName: 'Quantitative Aptitude',
      accuracy: 75,
      attempts: 1,
      correct: 3,
      total: 4,
    },
    {
      subjectName: 'Mathematics',
      accuracy: 60,
      attempts: 1,
      correct: 3,
      total: 5,
    },
  ],
  scoreTrend: [
    {
      label: '#1',
      quizTitle: 'Quadratic Equations Check',
      accuracy: 60,
      score: 3,
      total: 5,
      date: new Date(Date.now() - 4 * 86400_000).toISOString(),
    },
    {
      label: '#2',
      quizTitle: 'Aptitude Speed Practice',
      accuracy: 75,
      score: 3,
      total: 4,
      date: new Date(Date.now() - 3 * 86400_000).toISOString(),
    },
    {
      label: '#3',
      quizTitle: 'Algorithms & Loops Quiz',
      accuracy: 80,
      score: 4,
      total: 5,
      date: new Date(Date.now() - 2 * 86400_000).toISOString(),
    },
    {
      label: '#4',
      quizTitle: 'Grammar Foundations',
      accuracy: 100,
      score: 4,
      total: 4,
      date: new Date(Date.now() - 1 * 86400_000).toISOString(),
    },
    {
      label: '#5',
      quizTitle: 'Photosynthesis & Cellular Energy',
      accuracy: 100,
      score: 4,
      total: 4,
      date: new Date().toISOString(),
    },
  ],
  strengths: [],
  focusAreas: [],
  recentAttempts: [
    {
      id: 'sample_5',
      quizId: 'q5',
      quizTitle: 'Photosynthesis & Cellular Energy',
      topicName: 'Photosynthesis & Leaf Structure',
      subjectName: 'Science & Biology',
      score: 4,
      total: 4,
      submittedAt: new Date().toISOString(),
    },
    {
      id: 'sample_4',
      quizId: 'q4',
      quizTitle: 'Grammar Foundations',
      topicName: 'Parts of Speech',
      subjectName: 'English Grammar',
      score: 4,
      total: 4,
      submittedAt: new Date(Date.now() - 86400_000).toISOString(),
    },
    {
      id: 'sample_3',
      quizId: 'q3',
      quizTitle: 'Algorithms & Loops Quiz',
      topicName: 'Loop Tracing & Complexity',
      subjectName: 'Computer Science',
      score: 4,
      total: 5,
      submittedAt: new Date(Date.now() - 2 * 86400_000).toISOString(),
    },
    {
      id: 'sample_2',
      quizId: 'q2',
      quizTitle: 'Aptitude Speed Practice',
      topicName: 'Ratios, Time & Work',
      subjectName: 'Quantitative Aptitude',
      score: 3,
      total: 4,
      submittedAt: new Date(Date.now() - 3 * 86400_000).toISOString(),
    },
    {
      id: 'sample_1',
      quizId: 'q1',
      quizTitle: 'Quadratic Equations Check',
      topicName: 'Quadratic Equations',
      subjectName: 'Mathematics',
      score: 3,
      total: 5,
      submittedAt: new Date(Date.now() - 4 * 86400_000).toISOString(),
    },
  ],
  pointLedger: [
    {
      id: 's_tx_1',
      userId: 'sample',
      activityType: 'quiz_complete',
      referenceId: 'q5',
      description: 'Completed quiz: Photosynthesis & Cellular Energy (4/4)',
      points: 35,
      createdAt: new Date().toISOString(),
      idempotencyKey: 'sample_1',
    },
    {
      id: 's_tx_2',
      userId: 'sample',
      activityType: 'resource_read',
      referenceId: 'r1',
      description: 'Completed lecture: How Plants Capture Sunlight',
      points: 15,
      createdAt: new Date(Date.now() - 86400_000).toISOString(),
      idempotencyKey: 'sample_2',
    },
    {
      id: 's_tx_3',
      userId: 'sample',
      activityType: 'game_complete',
      referenceId: 'g1',
      description: 'Completed practice game: Code Flow & Logic Tracer (4/4)',
      points: 25,
      createdAt: new Date(Date.now() - 2 * 86400_000).toISOString(),
      idempotencyKey: 'sample_3',
    },
    {
      id: 's_tx_4',
      userId: 'sample',
      activityType: 'note_saved',
      referenceId: 'n1',
      description: 'Saved personal study note: Quadratic Discriminant Rules',
      points: 10,
      createdAt: new Date(Date.now() - 3 * 86400_000).toISOString(),
      idempotencyKey: 'sample_4',
    },
  ],
};

export function ReportAnalysisView({
  user,
  onGoToLectures,
  onGoToQuizzes,
  onGoToGames,
}: ReportAnalysisViewProps) {
  const [rawData, setRawData] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [previewSample, setPreviewSample] = useState(false);
  const [targetThreshold, setTargetThreshold] = useState(75);
  const [selectedTrendIdx, setSelectedTrendIdx] = useState<number | null>(null);
  const [subjectChartMode, setSubjectChartMode] = useState<'bars' | 'radar'>('bars');
  const [selectedSubject, setSelectedSubject] = useState<string>('');

  useEffect(() => {
    if (!user) {
      setRawData(getGuestProgressReport());
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    api
      .get<ProgressData>('/api/me/progress')
      .then((res) => {
        if (active) setRawData(res);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load report.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const data = useMemo(() => {
    if (previewSample) return SAMPLE_PREVIEW_DATA;
    return rawData;
  }, [previewSample, rawData]);

  useEffect(() => {
    if (data && data.scoreTrend.length > 0) {
      setSelectedTrendIdx(data.scoreTrend.length - 1);
    } else {
      setSelectedTrendIdx(null);
    }
  }, [data]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-44 bg-white border border-slate-200 rounded-2xl animate-pulse" />
        <div className="h-32 bg-white border border-slate-200 rounded-2xl animate-pulse" />
        <div className="h-72 bg-white border border-slate-200 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
        {error || 'Report data unavailable.'}
      </div>
    );
  }

  const hasLiveQuizData = (rawData?.completedQuizzesCount || 0) > 0;

  const totalActivities =
    data.completedResourcesCount +
    data.completedQuizzesCount +
    data.gamesPlayedCount +
    data.notesSavedCount;

  const totalCorrect = data.subjectMastery.reduce((s, x) => s + x.correct, 0);
  const totalQuestions = data.subjectMastery.reduce((s, x) => s + x.total, 0);
  const totalToReview = Math.max(0, totalQuestions - totalCorrect);

  // Dynamic strengths & focus areas responsive to targetThreshold & selectedSubject
  const filteredTopics = selectedSubject
    ? data.topicBreakdown.filter((t) => t.subjectName === selectedSubject)
    : data.topicBreakdown;

  const dynamicStrengths = filteredTopics.filter((t) => t.accuracy >= targetThreshold);
  const dynamicFocusAreas = filteredTopics.filter((t) => t.accuracy < targetThreshold);

  const filteredAttempts = selectedSubject
    ? data.recentAttempts.filter((a) => a.subjectName === selectedSubject)
    : data.recentAttempts;

  // Radial Accuracy Gauge math
  const gaugeRadius = 54;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugeProgress = (data.overallAccuracy / 100) * gaugeCircumference;
  const targetMarkerAngle = (targetThreshold / 100) * 360 - 90;
  const targetDotX = 72 + gaugeRadius * Math.cos((targetMarkerAngle * Math.PI) / 180);
  const targetDotY = 72 + gaugeRadius * Math.sin((targetMarkerAngle * Math.PI) / 180);

  // SVG Chart dimensions for Score Trend
  const chartW = 560;
  const chartH = 210;
  const padL = 38;
  const padR = 24;
  const padT = 22;
  const padB = 30;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const trendPoints = data.scoreTrend.map((pt, idx) => {
    const x =
      data.scoreTrend.length <= 1
        ? padL + innerW / 2
        : padL + (idx / (data.scoreTrend.length - 1)) * innerW;
    const y = padT + innerH - (pt.accuracy / 100) * innerH;
    return { ...pt, idx, x, y };
  });

  const polylineStr = trendPoints.map((p) => `${p.x},${p.y}`).join(' ');
  const areaStr =
    trendPoints.length > 0
      ? `${trendPoints[0].x},${padT + innerH} ${polylineStr} ${
          trendPoints[trendPoints.length - 1].x
        },${padT + innerH}`
      : '';
  const targetLineY = padT + innerH - (targetThreshold / 100) * innerH;
  const activeTrendPoint =
    selectedTrendIdx !== null ? trendPoints[selectedTrendIdx] || null : null;

  // Activity Mix Donut Segments
  const activitySegments = [
    {
      key: 'lectures',
      label: 'Lectures',
      count: data.completedResourcesCount,
      color: '#1d4ed8',
    },
    {
      key: 'quizzes',
      label: 'Quizzes',
      count: data.completedQuizzesCount,
      color: '#059669',
    },
    {
      key: 'games',
      label: 'Games',
      count: data.gamesPlayedCount,
      color: '#d97706',
    },
    {
      key: 'notes',
      label: 'Notes',
      count: data.notesSavedCount,
      color: '#475569',
    },
  ];
  const mixTotal = Math.max(
    1,
    activitySegments.reduce((s, seg) => s + seg.count, 0)
  );
  const mixRadius = 42;
  const mixCirc = 2 * Math.PI * mixRadius;
  let runningOffset = 0;

  // Radar chart geometry (when 3+ subjects)
  const radarSubjects = data.subjectMastery.slice(0, 6);
  const radarCenter = 135;
  const radarMaxR = 92;

  return (
    <div className="space-y-6">
      {/* Illustrated Editorial Header Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 bg-white border border-slate-200 rounded-2xl overflow-hidden items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>{previewSample ? 'Sample preview dataset' : 'Live session analytics'}</span>
              <span aria-hidden="true">·</span>
              <span>{totalActivities} total completed activities</span>
            </div>
            <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-slate-900">
              Result & graphical performance analysis
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
              Explore your score progression, subject mastery radar, and activity balance. Adjust the mastery threshold slider or click any subject bar to inspect topics in detail.
            </p>
          </div>

          <div className="space-y-4">
            {/* Interactive Mastery Target Slider */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between gap-4">
                <label
                  htmlFor="mastery-threshold"
                  className="text-xs font-medium text-slate-800 inline-flex items-center gap-2"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-blue-700" />
                  Target mastery benchmark
                </label>
                <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                  {targetThreshold}%
                </span>
              </div>
              <input
                id="mastery-threshold"
                type="range"
                min={55}
                max={95}
                step={5}
                value={targetThreshold}
                onChange={(e) => setTargetThreshold(Number(e.target.value))}
                className="w-full accent-blue-700 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-500 tabular-nums">
                <span>55%</span>
                <span>75% standard</span>
                <span>95%</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onGoToQuizzes}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                Take a quiz
              </button>
              <button
                type="button"
                onClick={onGoToLectures}
                className="px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                Lectures
              </button>
              <button
                type="button"
                onClick={onGoToGames}
                className="px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                Games
              </button>
              {!hasLiveQuizData && (
                <button
                  type="button"
                  onClick={() => setPreviewSample((prev) => !prev)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer border ${
                    previewSample
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  {previewSample ? 'Exit sample preview' : 'Preview sample charts'}
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[220px]">
          <MediaFrame
            src={VISUAL_ASSETS.reportMastery}
            alt="Open notebook with precision geometric compasses and ink charts"
            className="w-full h-full"
            imgClassName="w-full h-full lg:h-full object-cover"
            fallbackTitle="Result & Performance Folio"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/25 to-transparent flex flex-col justify-end p-6 text-white">
            <p className="text-xs text-slate-200">Verified session summary</p>
            <div className="flex items-baseline gap-4 mt-1">
              <span className="font-mono text-3xl font-semibold tabular-nums">
                {data.overallAccuracy}%
              </span>
              <span className="text-xs text-slate-200 tabular-nums">
                overall accuracy · {data.totalPoints} pts earned
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column Executive KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 bg-white rounded-2xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-500">Overall quiz accuracy</p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums mt-1">
            {data.overallAccuracy}%
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {totalCorrect} of {totalQuestions} questions correct
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-500">Total activity points</p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums mt-1">
            {data.totalPoints}
          </p>
          <p className="text-xs text-slate-500 mt-1">Recorded in activity ledger</p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-500">Completed activities</p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums mt-1">
            {totalActivities}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {data.completedResourcesCount} lectures · {data.gamesPlayedCount} games ·{' '}
            {data.notesSavedCount} notes
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-500">Topics at {targetThreshold}%+ goal</p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums mt-1">
            {dynamicStrengths.length} / {filteredTopics.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {dynamicFocusAreas.length} topic{dynamicFocusAreas.length === 1 ? '' : 's'} to revisit
          </p>
        </div>
      </section>

      {/* Primary Graphical Visuals Row: Accuracy Donut Gauge + Interactive Score Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* SVG Radial Accuracy Gauge */}
        <section className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Accuracy & outcome ring
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Proportion of correct vs. review items against your {targetThreshold}% goal
            </p>
          </div>

          <div className="flex items-center justify-center py-2">
            <svg
              width="164"
              height="164"
              viewBox="0 0 144 144"
              role="img"
              aria-label={`Overall accuracy ${data.overallAccuracy}%`}
            >
              <circle
                cx="72"
                cy="72"
                r={gaugeRadius}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="14"
              />
              <circle
                cx="72"
                cy="72"
                r={gaugeRadius}
                fill="none"
                stroke={
                  data.overallAccuracy >= targetThreshold ? '#059669' : '#1d4ed8'
                }
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={`${gaugeProgress} ${gaugeCircumference}`}
                transform="rotate(-90 72 72)"
              />
              {/* Target threshold notch */}
              <circle
                cx={targetDotX}
                cy={targetDotY}
                r="4.5"
                fill="#0f172a"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <text
                x="72"
                y="68"
                textAnchor="middle"
                className="fill-slate-900 font-mono text-2xl font-semibold"
              >
                {data.overallAccuracy}%
              </text>
              <text
                x="72"
                y="86"
                textAnchor="middle"
                className="fill-slate-500 text-[10px]"
              >
                {data.overallAccuracy >= targetThreshold ? 'Goal met' : `Goal ${targetThreshold}%`}
              </text>
            </svg>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-xs">
            <div className="p-3 rounded-lg bg-emerald-50/80 border border-emerald-200/80">
              <p className="text-emerald-800 font-medium">Correct</p>
              <p className="font-mono text-lg font-semibold text-emerald-900 tabular-nums mt-0.5">
                {totalCorrect}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-amber-50/80 border border-amber-200/80">
              <p className="text-amber-800 font-medium">To review</p>
              <p className="font-mono text-lg font-semibold text-amber-900 tabular-nums mt-0.5">
                {totalToReview}
              </p>
            </div>
          </div>
        </section>

        {/* Interactive Quiz Score Trend SVG Chart */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Quiz accuracy progression
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Hover or click any quiz point to inspect its exact score and topic breakdown
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-blue-700 inline-block" />
                Quiz accuracy
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                <span className="w-3 h-0.5 border-t border-dashed border-slate-600 inline-block" />
                {targetThreshold}% target
              </span>
            </div>
          </div>

          {trendPoints.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center gap-3 text-center bg-slate-50 rounded-xl border border-slate-200/70 p-6">
              <BarChart3 className="w-6 h-6 text-slate-400" />
              <p className="text-sm text-slate-600">
                Complete a quiz or toggle sample preview above to plot your accuracy curve.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="w-full overflow-x-auto">
                <svg
                  viewBox={`0 0 ${chartW} ${chartH}`}
                  className="w-full h-52 min-w-[380px]"
                  role="img"
                  aria-label="Interactive quiz accuracy trend chart"
                >
                  {[0, 25, 50, 75, 100].map((tick) => {
                    const y = padT + innerH - (tick / 100) * innerH;
                    return (
                      <g key={tick}>
                        <line
                          x1={padL}
                          y1={y}
                          x2={chartW - padR}
                          y2={y}
                          stroke="#e2e8f0"
                          strokeDasharray={tick === 0 ? undefined : '3 3'}
                        />
                        <text
                          x={padL - 8}
                          y={y + 3}
                          textAnchor="end"
                          className="fill-slate-400 text-[10px] font-mono"
                        >
                          {tick}%
                        </text>
                      </g>
                    );
                  })}

                  {/* Dynamic Target Benchmark Line */}
                  <line
                    x1={padL}
                    y1={targetLineY}
                    x2={chartW - padR}
                    y2={targetLineY}
                    stroke="#475569"
                    strokeWidth="1.25"
                    strokeDasharray="5 4"
                  />

                  {trendPoints.length > 1 && (
                    <>
                      <polygon points={areaStr} fill="#dbeafe" opacity="0.6" />
                      <polyline
                        fill="none"
                        stroke="#1d4ed8"
                        strokeWidth="2.5"
                        points={polylineStr}
                      />
                    </>
                  )}

                  {trendPoints.map((pt) => {
                    const isSelected = activeTrendPoint?.idx === pt.idx;
                    return (
                      <g
                        key={pt.label}
                        className="cursor-pointer"
                        onMouseEnter={() => setSelectedTrendIdx(pt.idx)}
                        onClick={() => setSelectedTrendIdx(pt.idx)}
                      >
                        {isSelected && (
                          <line
                            x1={pt.x}
                            y1={padT}
                            x2={pt.x}
                            y2={padT + innerH}
                            stroke="#93c5fd"
                            strokeWidth="1.5"
                          />
                        )}
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isSelected ? '7.5' : '5.5'}
                          fill={
                            pt.accuracy >= targetThreshold ? '#059669' : '#1d4ed8'
                          }
                          stroke="#ffffff"
                          strokeWidth="2"
                        />
                        <text
                          x={pt.x}
                          y={pt.y - 11}
                          textAnchor="middle"
                          className="fill-slate-800 text-[10px] font-mono font-semibold"
                        >
                          {pt.accuracy}%
                        </text>
                        <text
                          x={pt.x}
                          y={chartH - 8}
                          textAnchor="middle"
                          className="fill-slate-500 text-[10px] font-mono"
                        >
                          {pt.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {activeTrendPoint && (
                <div className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="font-mono font-semibold text-blue-700 mr-2">
                      {activeTrendPoint.label}
                    </span>
                    <span className="font-semibold text-slate-900">
                      {activeTrendPoint.quizTitle}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 font-mono text-slate-700 tabular-nums">
                    <span>
                      Score: {activeTrendPoint.score}/{activeTrendPoint.total}
                    </span>
                    <span>·</span>
                    <span
                      className={`font-semibold ${
                        activeTrendPoint.accuracy >= targetThreshold
                          ? 'text-emerald-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {activeTrendPoint.accuracy}%
                    </span>
                    <span>·</span>
                    <span className="text-slate-500">
                      {new Date(activeTrendPoint.date).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Secondary Graphical Row: Subject Mastery Bars / Radar + Activity Mix Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Subject mastery graph
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Click any subject to filter topics and attempts below
              </p>
            </div>

            <div className="flex items-center gap-2">
              {selectedSubject && (
                <button
                  type="button"
                  onClick={() => setSelectedSubject('')}
                  className="text-xs font-medium text-blue-700 hover:text-blue-900 px-2.5 py-1.5 rounded-lg bg-blue-50 cursor-pointer"
                >
                  Clear filter
                </button>
              )}
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setSubjectChartMode('bars')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    subjectChartMode === 'bars'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Bar chart
                </button>
                <button
                  type="button"
                  onClick={() => setSubjectChartMode('radar')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    subjectChartMode === 'radar'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Radar chart
                </button>
              </div>
            </div>
          </div>

          {data.subjectMastery.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No subject quiz records yet.
            </p>
          ) : subjectChartMode === 'radar' && radarSubjects.length >= 3 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="flex justify-center">
                <svg
                  width="270"
                  height="270"
                  viewBox="0 0 270 270"
                  role="img"
                  aria-label="Subject mastery radar polygon"
                >
                  {[25, 50, 75, 100].map((ring) => {
                    const r = (ring / 100) * radarMaxR;
                    const ringPts = radarSubjects
                      .map((_, i) => {
                        const angle =
                          (Math.PI * 2 * i) / radarSubjects.length - Math.PI / 2;
                        return `${radarCenter + r * Math.cos(angle)},${
                          radarCenter + r * Math.sin(angle)
                        }`;
                      })
                      .join(' ');
                    return (
                      <polygon
                        key={ring}
                        points={ringPts}
                        fill="none"
                        stroke={ring === 75 ? '#94a3b8' : '#e2e8f0'}
                        strokeDasharray={ring === 75 ? '4 3' : undefined}
                      />
                    );
                  })}

                  {radarSubjects.map((sub, i) => {
                    const angle =
                      (Math.PI * 2 * i) / radarSubjects.length - Math.PI / 2;
                    const lx = radarCenter + radarMaxR * Math.cos(angle);
                    const ly = radarCenter + radarMaxR * Math.sin(angle);
                    const tx = radarCenter + (radarMaxR + 20) * Math.cos(angle);
                    const ty = radarCenter + (radarMaxR + 20) * Math.sin(angle);
                    return (
                      <g key={sub.subjectName}>
                        <line
                          x1={radarCenter}
                          y1={radarCenter}
                          x2={lx}
                          y2={ly}
                          stroke="#e2e8f0"
                        />
                        <text
                          x={tx}
                          y={ty + 3}
                          textAnchor="middle"
                          className="fill-slate-600 text-[9px] font-medium"
                        >
                          {sub.subjectName.split(' ')[0]}
                        </text>
                      </g>
                    );
                  })}

                  <polygon
                    points={radarSubjects
                      .map((sub, i) => {
                        const angle =
                          (Math.PI * 2 * i) / radarSubjects.length - Math.PI / 2;
                        const r = (sub.accuracy / 100) * radarMaxR;
                        return `${radarCenter + r * Math.cos(angle)},${
                          radarCenter + r * Math.sin(angle)
                        }`;
                      })
                      .join(' ')}
                    fill="#1d4ed8"
                    fillOpacity="0.18"
                    stroke="#1d4ed8"
                    strokeWidth="2"
                  />

                  {radarSubjects.map((sub, i) => {
                    const angle =
                      (Math.PI * 2 * i) / radarSubjects.length - Math.PI / 2;
                    const r = (sub.accuracy / 100) * radarMaxR;
                    return (
                      <circle
                        key={sub.subjectName}
                        cx={radarCenter + r * Math.cos(angle)}
                        cy={radarCenter + r * Math.sin(angle)}
                        r="4"
                        fill={
                          sub.accuracy >= targetThreshold ? '#059669' : '#1d4ed8'
                        }
                        stroke="#ffffff"
                        strokeWidth="1.5"
                      />
                    );
                  })}
                </svg>
              </div>

              <div className="space-y-2">
                {radarSubjects.map((sub) => {
                  const isActive = selectedSubject === sub.subjectName;
                  return (
                    <button
                      key={sub.subjectName}
                      type="button"
                      onClick={() =>
                        setSelectedSubject(isActive ? '' : sub.subjectName)
                      }
                      className={`w-full px-3 py-2 rounded-lg border text-left flex items-center justify-between text-xs transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-blue-50 border-blue-300 text-blue-900'
                          : 'bg-slate-50 border-slate-200/80 text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <span className="font-medium truncate">{sub.subjectName}</span>
                      <span className="font-mono font-semibold tabular-nums">
                        {sub.accuracy}%
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              {subjectChartMode === 'radar' && radarSubjects.length < 3 && (
                <p className="text-xs text-slate-500">
                  Radar comparison activates once 3 or more subjects are assessed; showing bar comparison below.
                </p>
              )}
              {data.subjectMastery.map((sub) => {
                const isActive = selectedSubject === sub.subjectName;
                const met = sub.accuracy >= targetThreshold;
                return (
                  <button
                    key={sub.subjectName}
                    type="button"
                    onClick={() =>
                      setSelectedSubject(isActive ? '' : sub.subjectName)
                    }
                    className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-blue-50/60 border-blue-300'
                        : 'bg-white border-transparent hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-baseline justify-between text-xs mb-1.5">
                      <span className="font-medium text-slate-900">
                        {sub.subjectName}
                      </span>
                      <span className="font-mono text-slate-700 tabular-nums">
                        {sub.accuracy}% ({sub.correct}/{sub.total})
                      </span>
                    </div>
                    <div className="relative h-3 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          met ? 'bg-emerald-600' : 'bg-amber-600'
                        }`}
                        style={{ width: `${sub.accuracy}%` }}
                      />
                      <div
                        aria-hidden="true"
                        className="absolute top-0 bottom-0 w-0.5 bg-slate-800/70"
                        style={{ left: `${targetThreshold}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Activity Mix SVG Ring Chart */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Learning activity distribution
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Balance across lectures, quizzes, interactive games, and notes
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div className="flex justify-center">
              <svg
                width="124"
                height="124"
                viewBox="0 0 112 112"
                role="img"
                aria-label="Activity distribution donut chart"
              >
                <circle
                  cx="56"
                  cy="56"
                  r={mixRadius}
                  fill="none"
                  stroke="#f1f5f9"
                  strokeWidth="14"
                />
                {totalActivities > 0 &&
                  activitySegments.map((seg) => {
                    if (seg.count === 0) return null;
                    const len = (seg.count / mixTotal) * mixCirc;
                    const el = (
                      <circle
                        key={seg.key}
                        cx="56"
                        cy="56"
                        r={mixRadius}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="14"
                        strokeDasharray={`${len} ${mixCirc}`}
                        strokeDashoffset={-runningOffset}
                        transform="rotate(-90 56 56)"
                      />
                    );
                    runningOffset += len;
                    return el;
                  })}
                <text
                  x="56"
                  y="54"
                  textAnchor="middle"
                  className="fill-slate-900 font-mono text-lg font-semibold"
                >
                  {totalActivities}
                </text>
                <text
                  x="56"
                  y="69"
                  textAnchor="middle"
                  className="fill-slate-500 text-[9px]"
                >
                  activities
                </text>
              </svg>
            </div>

            <div className="space-y-2.5">
              {activitySegments.map((seg) => (
                <div
                  key={seg.key}
                  className="flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2 text-slate-700">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span>{seg.label}</span>
                  </div>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {seg.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Balanced study habits unlock consistent retention</span>
            <button
              type="button"
              onClick={onGoToGames}
              className="font-medium text-blue-700 hover:text-blue-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Play a game →
            </button>
          </div>
        </section>
      </div>

      {/* Strengths & Focus Recommendations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-emerald-800">
            <CheckCircle2 className="w-4 h-4" />
            <h2 className="text-base font-semibold text-slate-900">
              Strong topics ({targetThreshold}%+)
            </h2>
          </div>

          {dynamicStrengths.length === 0 ? (
            <p className="text-sm text-slate-500">
              Score {targetThreshold}% or higher on a quiz to see mastered topics listed here.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {dynamicStrengths.map((item) => (
                <div
                  key={item.topicName}
                  className="py-2.5 flex items-center justify-between gap-4 text-sm"
                >
                  <div>
                    <p className="font-medium text-slate-900">{item.topicName}</p>
                    <p className="text-xs text-slate-500">{item.subjectName}</p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                    {item.accuracy}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-amber-700">
            <AlertCircle className="w-4 h-4" />
            <h2 className="text-base font-semibold text-slate-900">
              Recommended to revisit (&lt; {targetThreshold}%)
            </h2>
          </div>

          {dynamicFocusAreas.length === 0 ? (
            <p className="text-sm text-slate-500">
              All tested topics meet your {targetThreshold}% accuracy goal.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {dynamicFocusAreas.map((item) => (
                <div
                  key={item.topicName}
                  className="py-2.5 flex items-center justify-between gap-4 text-sm"
                >
                  <div>
                    <p className="font-medium text-slate-900">{item.topicName}</p>
                    <p className="text-xs text-slate-500">
                      {item.subjectName} · Current accuracy {item.accuracy}%
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onGoToLectures}
                    className="text-xs font-medium text-blue-700 hover:text-blue-900 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Review lecture
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Attempt History & Points Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              Quiz attempt history
            </h2>
            {selectedSubject && (
              <span className="text-xs text-slate-500">{selectedSubject}</span>
            )}
          </div>
          {filteredAttempts.length === 0 ? (
            <div className="p-6 text-sm text-slate-500">No attempts yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-5 font-medium">Quiz</th>
                    <th className="py-3 px-3 font-medium text-right">Score</th>
                    <th className="py-3 px-5 font-medium text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAttempts.map((att) => (
                    <tr key={att.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-5 font-medium text-slate-900">
                        {att.quizTitle}
                        <span className="block text-xs font-normal text-slate-500">
                          {att.subjectName}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900">
                        {att.score}/{att.total}
                      </td>
                      <td className="py-3 px-5 text-right text-xs text-slate-500 tabular-nums">
                        {att.submittedAt
                          ? new Date(att.submittedAt).toLocaleDateString()
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">
              Activity & points ledger
            </h2>
          </div>
          {data.pointLedger.length === 0 ? (
            <div className="p-6 text-sm text-slate-500">No points recorded yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-5 font-medium">Activity</th>
                    <th className="py-3 px-3 font-medium text-right">Date</th>
                    <th className="py-3 px-5 font-medium text-right">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.pointLedger.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-5 text-slate-800">{tx.description}</td>
                      <td className="py-3 px-3 text-right text-xs text-slate-500 tabular-nums">
                        {new Date(tx.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-5 text-right font-mono font-medium text-emerald-700 tabular-nums">
                        +{tx.points}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
