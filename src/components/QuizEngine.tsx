import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  XCircle,
} from 'lucide-react';
import { api } from '../api/client';
import { getGuestQuizStats, recordGuestQuizAttempt } from '../api/guestStore';
import { getVisualForBand } from '../utils/visualCatalog';
import { MediaFrame } from './MediaFrame';
import type {
  LearningBand,
  QuizQuestionPublic,
  QuizSubmitResult,
  QuizSummary,
  User,
} from '../types';

interface QuizEngineProps {
  learningBands: LearningBand[];
  user: User | null;
  initialBandId: string;
  onPointsChanged: (newTotal: number) => void;
}

export function QuizEngine({
  learningBands,
  user,
  initialBandId,
  onPointsChanged,
}: QuizEngineProps) {
  const [selectedBandId, setSelectedBandId] = useState(initialBandId);
  const [quizzes, setQuizzes] = useState<QuizSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeAttempt, setActiveAttempt] = useState<{
    attemptId: string;
    quiz: QuizSummary;
    questions: QuizQuestionPublic[];
  } | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<QuizSubmitResult | null>(null);

  useEffect(() => {
    setSelectedBandId(initialBandId);
  }, [initialBandId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (selectedBandId) params.set('bandId', selectedBandId);

    api
      .get<{ items: QuizSummary[] }>(`/api/quizzes?${params.toString()}`)
      .then((res) => {
        if (active) {
          const items = res.items.map((qz) => {
            if (user) return qz;
            const guestStats = getGuestQuizStats(qz.id);
            return {
              ...qz,
              bestScore: guestStats.bestScore,
              attemptsCount: guestStats.attemptsCount,
            };
          });
          setQuizzes(items);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load quizzes.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedBandId, result, user]);

  useEffect(() => {
    if (!activeAttempt || result) return;
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(timer);
  }, [activeAttempt, result, secondsLeft]);

  async function handleStartQuiz(quiz: QuizSummary) {
    setError(null);
    try {
      const data = await api.post<{
        attemptId: string;
        questions: QuizQuestionPublic[];
      }>(`/api/quizzes/${quiz.id}/attempts`);
      setActiveAttempt({
        attemptId: data.attemptId,
        quiz,
        questions: data.questions,
      });
      setCurrentIdx(0);
      setAnswers({});
      setSecondsLeft(quiz.timeLimitMinutes * 60);
      setResult(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start quiz.');
    }
  }

  async function handleSubmitQuiz() {
    if (!activeAttempt) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.post<QuizSubmitResult>(
        `/api/attempts/${activeAttempt.attemptId}/submit`,
        { answers }
      );
      setResult(res);
      if (user) {
        onPointsChanged(res.totalPoints);
      } else {
        const guestTotal = recordGuestQuizAttempt({
          attemptId: res.attemptId,
          quizId: activeAttempt.quiz.id,
          quizTitle: res.quizTitle,
          topicName: activeAttempt.quiz.topicName,
          subjectName: activeAttempt.quiz.subjectName,
          score: res.score,
          total: res.total,
          pointsAwarded: res.pointsAwarded,
        });
        onPointsChanged(guestTotal);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to grade quiz.');
    } finally {
      setSubmitting(false);
    }
  }

  function formatTimer(secs: number) {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  // Graphical Results Screen
  if (activeAttempt && result) {
    const pct = result.total > 0 ? Math.round((result.score / result.total) * 100) : 0;
    const incorrectCount = Math.max(0, result.total - result.score);
    const ringRadius = 46;
    const ringCirc = 2 * Math.PI * ringRadius;
    const ringStroke = (pct / 100) * ringCirc;
    const quizCover = getVisualForBand(
      activeAttempt.quiz.learningBandId,
      activeAttempt.quiz.subjectName
    );

    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <button
          type="button"
          onClick={() => {
            setActiveAttempt(null);
            setResult(null);
          }}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to quizzes
        </button>

        {/* Graphical Post-Quiz Result Summary Card */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
          <div className="md:col-span-4 relative min-h-[180px]">
            <MediaFrame
              src={quizCover.src}
              alt={quizCover.alt}
              className="w-full h-full"
              imgClassName="w-full h-full md:h-full object-cover"
              fallbackTitle={result.quizTitle}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/75 via-slate-900/20 to-transparent flex flex-col justify-end p-5 text-white">
              <p className="text-xs text-slate-200">{activeAttempt.quiz.subjectName}</p>
              <p className="text-sm font-semibold mt-0.5">{activeAttempt.quiz.topicName}</p>
            </div>
          </div>

          <div className="md:col-span-8 p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="space-y-1.5">
                <p className="text-xs text-slate-500">
                  Quiz scored & recorded · +{result.pointsAwarded} points earned
                </p>
                <h1 className="font-editorial text-2xl font-semibold text-slate-900">
                  {result.quizTitle}
                </h1>
                <p className="text-sm text-slate-600 tabular-nums">
                  {result.score} correct · {incorrectCount} to review out of {result.total} questions
                </p>
              </div>

              {/* SVG Accuracy Ring */}
              <div className="shrink-0 flex items-center gap-3">
                <svg
                  width="112"
                  height="112"
                  viewBox="0 0 116 116"
                  role="img"
                  aria-label={`Quiz score ${pct}%`}
                >
                  <circle
                    cx="58"
                    cy="58"
                    r={ringRadius}
                    fill="none"
                    stroke="#e2e8f0"
                    strokeWidth="12"
                  />
                  <circle
                    cx="58"
                    cy="58"
                    r={ringRadius}
                    fill="none"
                    stroke={pct >= 75 ? '#059669' : '#1d4ed8'}
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={`${ringStroke} ${ringCirc}`}
                    transform="rotate(-90 58 58)"
                  />
                  <text
                    x="58"
                    y="55"
                    textAnchor="middle"
                    className="fill-slate-900 font-mono text-xl font-semibold"
                  >
                    {pct}%
                  </text>
                  <text
                    x="58"
                    y="71"
                    textAnchor="middle"
                    className="fill-slate-500 text-[10px]"
                  >
                    {result.score}/{result.total}
                  </text>
                </svg>
              </div>
            </div>

            {/* Proportional Outcome Bar + Interactive Question Outcome Strip */}
            <div className="space-y-3 pt-3 border-t border-slate-100">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Question outcome breakdown</span>
                <span className="font-mono tabular-nums">
                  {pct >= 75 ? 'Target achieved' : 'Review flagged items below'}
                </span>
              </div>
              <div className="h-2.5 bg-amber-100 rounded-full overflow-hidden flex">
                <div
                  className="bg-emerald-600 h-full transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {result.review.map((item, idx) => (
                  <a
                    key={item.questionId}
                    href={`#review-q-${idx + 1}`}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono font-medium inline-flex items-center gap-1 border ${
                      item.isCorrect
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-red-50 border-red-200 text-red-800'
                    }`}
                  >
                    {item.isCorrect ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : (
                      <XCircle className="w-3 h-3" />
                    )}
                    Q{idx + 1}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Question-by-question explanations
          </h2>
          {result.review.map((item, idx) => (
            <div
              id={`review-q-${idx + 1}`}
              key={item.questionId}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-3"
            >
              <div className="flex items-start justify-between gap-4">
                <p className="text-sm font-semibold text-slate-900">
                  {idx + 1}. {item.questionText}
                </p>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                    item.isCorrect ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {item.isCorrect ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      Correct
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4" />
                      Review
                    </>
                  )}
                </span>
              </div>

              <div className="text-xs space-y-1">
                <p className="text-slate-600">
                  Your answer:{' '}
                  <span className="font-medium text-slate-900">
                    {item.selectedAnswer || 'No selection'}
                  </span>
                </p>
                {!item.isCorrect && (
                  <p className="text-emerald-800">
                    Expected answer:{' '}
                    <span className="font-medium">{item.correctAnswer}</span>
                  </p>
                )}
              </div>

              <p className="text-sm text-slate-600 pt-2 border-t border-slate-100 leading-relaxed">
                {item.explanation}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Interactive Quiz Stepper View
  if (activeAttempt) {
    const questions = activeAttempt.questions;
    const currentQuestion = questions[currentIdx];
    const answeredCount = Object.keys(answers).length;
    const isLast = currentIdx === questions.length - 1;

    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveAttempt(null)}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Exit quiz
          </button>

          <div className="flex items-center gap-4 text-xs text-slate-600 tabular-nums">
            <span className="inline-flex items-center gap-1.5 font-mono font-medium text-slate-900">
              <Clock className="w-3.5 h-3.5 text-blue-700" />
              {formatTimer(secondsLeft)}
            </span>
            <span>
              {answeredCount} / {questions.length} answered
            </span>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Question Card */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1 border-b border-slate-100 pb-4">
              <p className="text-xs text-slate-500">
                {activeAttempt.quiz.title} · Question {currentIdx + 1} of{' '}
                {questions.length}
              </p>
              <h1 className="text-lg sm:text-xl font-semibold text-slate-900 leading-snug">
                {currentQuestion.questionText}
              </h1>
            </div>

            <div className="space-y-2.5">
              {currentQuestion.options.map((opt) => {
                const selected = answers[currentQuestion.id] === opt;
                return (
                  <label
                    key={opt}
                    className={`flex items-start gap-3 p-4 rounded-xl border text-sm cursor-pointer transition-colors ${
                      selected
                        ? 'border-blue-700 bg-blue-50/70 text-slate-900 font-medium'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`qn_${currentQuestion.id}`}
                      value={opt}
                      checked={selected}
                      onChange={() =>
                        setAnswers((prev) => ({ ...prev, [currentQuestion.id]: opt }))
                      }
                      className="mt-0.5 accent-blue-700"
                    />
                    <span>{opt}</span>
                  </label>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>

              {!isLast ? (
                <button
                  type="button"
                  onClick={() =>
                    setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))
                  }
                  className="px-5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  Next question
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting || answeredCount < questions.length}
                  onClick={handleSubmitQuiz}
                  className="px-5 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-lg cursor-pointer"
                >
                  {submitting ? 'Scoring...' : 'Submit quiz'}
                </button>
              )}
            </div>
          </div>

          {/* Question Palette Sidebar */}
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Question navigator
            </h2>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((qn, idx) => {
                const isAnswered = Boolean(answers[qn.id]);
                const isCurrent = idx === currentIdx;
                return (
                  <button
                    key={qn.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-9 rounded-lg text-xs font-mono font-medium transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-slate-900 text-white'
                        : isAnswered
                          ? 'bg-emerald-50 border border-emerald-300 text-emerald-800'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2">
              <p className="text-xs text-slate-500">
                {answeredCount < questions.length
                  ? `Complete ${questions.length - answeredCount} remaining question(s) to submit.`
                  : 'All questions answered. Ready to submit.'}
              </p>
              <button
                type="button"
                disabled={submitting || answeredCount < questions.length}
                onClick={handleSubmitQuiz}
                className="w-full py-2.5 px-4 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-40 rounded-lg cursor-pointer"
              >
                {submitting ? 'Checking answers...' : 'Finish & view results'}
              </button>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  // Quizzes Directory
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-slate-900">
            Practice quizzes
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Timed topic checks across all seven learning stages with immediate feedback.
          </p>
        </div>

        <select
          aria-label="Filter quizzes by learning stage"
          value={selectedBandId}
          onChange={(e) => setSelectedBandId(e.target.value)}
          className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg"
        >
          <option value="">All learning stages</option>
          {learningBands.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-44 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : quizzes.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-900">
            No quizzes match this filter yet.
          </p>
          <button
            type="button"
            onClick={() => setSelectedBandId('')}
            className="text-xs font-medium text-blue-700 hover:underline cursor-pointer"
          >
            Show all stages
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {quizzes.map((quiz) => {
            const cover = getVisualForBand(quiz.learningBandId, quiz.subjectName);
            return (
              <div
                key={quiz.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-slate-300 transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div>
                  <MediaFrame
                    src={cover.src}
                    alt={cover.alt}
                    className="w-full aspect-[16/9] border-b border-slate-100"
                    fallbackTitle={quiz.title}
                  />
                  <div className="p-5 space-y-2">
                    <p className="text-xs text-slate-500">
                      {quiz.learningBandName?.split('(')[0].trim()} · {quiz.subjectName} ·{' '}
                      {quiz.difficulty}
                    </p>
                    <h2 className="text-base font-semibold text-slate-900 leading-snug">
                      {quiz.title}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {quiz.topicName} · {quiz.questionCount} questions
                    </p>
                  </div>
                </div>

                <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500 tabular-nums">
                    {quiz.bestScore !== null
                      ? `Best: ${quiz.bestScore}/${quiz.questionCount}`
                      : `${quiz.timeLimitMinutes} min limit`}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleStartQuiz(quiz)}
                    className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                  >
                    {quiz.attemptsCount > 0 ? 'Retake quiz' : 'Start quiz'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
