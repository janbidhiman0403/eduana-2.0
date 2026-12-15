import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MessageSquareText,
  Search,
} from 'lucide-react';
import { api } from '../api/client';
import {
  getGuestCompletedResourceIds,
  recordGuestResourceComplete,
} from '../api/guestStore';
import { getVisualForBand } from '../utils/visualCatalog';
import { MediaFrame } from './MediaFrame';
import type {
  LearningBand,
  ResourceItem,
  ResourceType,
  SubjectItem,
  User,
} from '../types';

interface LecturesViewProps {
  learningBands: LearningBand[];
  subjects: SubjectItem[];
  user: User | null;
  activeBandId: string;
  initialLectureId?: string | null;
  onClearInitialLecture?: () => void;
  onPointsChanged: (newTotal: number) => void;
}

function splitIntoLectureSections(content: string) {
  const blocks = content
    .split('\n\n')
    .map((b) => b.trim())
    .filter(Boolean);
  if (blocks.length <= 2) {
    return [{ title: 'Lesson Overview', body: content }];
  }
  return blocks.map((block, index) => {
    const lines = block.split('\n');
    const firstLine = lines[0]?.trim() || '';
    const hasHeading =
      lines.length > 1 &&
      firstLine.length <= 58 &&
      !firstLine.endsWith('.');
    return {
      title: hasHeading ? firstLine : `Section ${index + 1}`,
      body: hasHeading ? lines.slice(1).join('\n').trim() : block,
    };
  });
}

export function LecturesView({
  learningBands,
  subjects,
  user,
  activeBandId,
  initialLectureId,
  onClearInitialLecture,
  onPointsChanged,
}: LecturesViewProps) {
  const [selectedBandId, setSelectedBandId] = useState(activeBandId);
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [selectedType, setSelectedType] = useState<'' | ResourceType>('');
  const [searchQuery, setSearchQuery] = useState('');

  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [openLectureId, setOpenLectureId] = useState<string | null>(
    initialLectureId || null
  );
  const [activeLecture, setActiveLecture] = useState<ResourceItem | null>(null);
  const [lectureLoading, setLectureLoading] = useState(false);
  const [sectionIndex, setSectionIndex] = useState(0);
  const [viewMode, setViewMode] = useState<'slides' | 'full'>('slides');
  const [marking, setMarking] = useState(false);
  const [completionMessage, setCompletionMessage] = useState<string | null>(null);

  const [question, setQuestion] = useState('');
  const [helperResponse, setHelperResponse] = useState<{
    answer: string;
    cautionNote: string;
  } | null>(null);
  const [helperError, setHelperError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    setSelectedBandId(activeBandId);
  }, [activeBandId]);

  useEffect(() => {
    if (initialLectureId) {
      setOpenLectureId(initialLectureId);
      onClearInitialLecture?.();
    }
  }, [initialLectureId, onClearInitialLecture]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams();
    if (selectedBandId) params.set('bandId', selectedBandId);
    if (selectedSubjectId) params.set('subjectId', selectedSubjectId);
    if (selectedType) params.set('type', selectedType);
    if (searchQuery.trim()) params.set('q', searchQuery.trim());

    api
      .get<{ items: ResourceItem[]; completedIds: string[] }>(
        `/api/resources?${params.toString()}`
      )
      .then((res) => {
        if (active) {
          setResources(res.items);
          setCompletedIds(
            user ? res.completedIds || [] : getGuestCompletedResourceIds()
          );
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load lectures.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedBandId, selectedSubjectId, selectedType, searchQuery, openLectureId, user]);

  useEffect(() => {
    if (!openLectureId) {
      setActiveLecture(null);
      return;
    }
    let active = true;
    setLectureLoading(true);
    setSectionIndex(0);
    setCompletionMessage(null);
    setHelperResponse(null);
    setHelperError(null);
    setQuestion('');

    api
      .get<ResourceItem>(`/api/resources/${openLectureId}`)
      .then((res) => {
        if (active) setActiveLecture(res);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to open lecture.');
          setOpenLectureId(null);
        }
      })
      .finally(() => {
        if (active) setLectureLoading(false);
      });

    return () => {
      active = false;
    };
  }, [openLectureId]);

  const sections = useMemo(() => {
    if (!activeLecture) return [];
    return splitIntoLectureSections(activeLecture.content);
  }, [activeLecture]);

  async function handleCompleteLecture() {
    if (!activeLecture) return;
    setMarking(true);
    setCompletionMessage(null);
    try {
      if (user) {
        const res = await api.post<{
          awarded: boolean;
          pointsEarned: number;
          totalPoints: number;
        }>(`/api/resources/${activeLecture.id}/complete`);
        onPointsChanged(res.totalPoints);
        setCompletionMessage(
          res.awarded
            ? `Lecture marked complete (+${res.pointsEarned} points added to ledger).`
            : 'Already marked complete in your ledger.'
        );
      } else {
        const res = recordGuestResourceComplete(
          activeLecture.id,
          activeLecture.title
        );
        onPointsChanged(res.totalPoints);
        setCompletionMessage(
          res.awarded
            ? `Lecture marked complete (+${res.pointsEarned} points recorded).`
            : 'Already marked complete in your session.'
        );
      }
      setCompletedIds((prev) =>
        prev.includes(activeLecture.id) ? prev : [...prev, activeLecture.id]
      );
    } catch (err) {
      setCompletionMessage(
        err instanceof Error ? err.message : 'Unable to mark lecture complete.'
      );
    } finally {
      setMarking(false);
    }
  }

  async function handleStudyHelp(mode: 'explain' | 'summarize', e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!activeLecture) return;
    setAsking(true);
    setHelperError(null);
    try {
      const res = await api.post<{
        answer: string;
        cautionNote: string;
      }>('/api/study-help', {
        resourceId: activeLecture.id,
        mode,
        question: mode === 'explain' ? question : undefined,
      });
      setHelperResponse(res);
    } catch (err) {
      setHelperError(
        err instanceof Error ? err.message : 'Unable to load clarification.'
      );
    } finally {
      setAsking(false);
    }
  }

  // Interactive Lecture Player Screen
  if (openLectureId) {
    if (lectureLoading || !activeLecture) {
      return (
        <div className="space-y-4">
          <div className="h-6 w-36 bg-slate-200 rounded animate-pulse" />
          <div className="h-80 bg-white border border-slate-200 rounded-2xl animate-pulse" />
        </div>
      );
    }

    const isDone = completedIds.includes(activeLecture.id);
    const currentSection = sections[sectionIndex] || sections[0];
    const progressPct =
      sections.length > 0 ? Math.round(((sectionIndex + 1) / sections.length) * 100) : 100;

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setOpenLectureId(null)}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            All lectures
          </button>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('slides')}
              className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                viewMode === 'slides'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Guided sections
            </button>
            <button
              type="button"
              onClick={() => setViewMode('full')}
              className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                viewMode === 'full'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Full transcript
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Main Lecture Stage */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl overflow-hidden">
            {/* Lecture Visual Banner */}
            {(() => {
              const banner = getVisualForBand(
                activeLecture.learningBandId,
                activeLecture.subjectName
              );
              return (
                <div className="relative h-44 sm:h-52">
                  <MediaFrame
                    src={banner.src}
                    alt={banner.alt}
                    className="w-full h-full"
                    fallbackTitle={activeLecture.title}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/30 to-transparent flex flex-col justify-end p-6 sm:p-8 text-white">
                    <div className="text-xs text-slate-200 flex flex-wrap items-center gap-1.5">
                      <span>{activeLecture.learningBandName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeLecture.subjectName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeLecture.topicName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{activeLecture.readMinutes} min</span>
                    </div>
                    <h1 className="font-editorial text-2xl sm:text-3xl font-semibold leading-tight mt-1">
                      {activeLecture.title}
                    </h1>
                  </div>
                </div>
              );
            })()}

            {/* Lecture Summary & Progress */}
            <div className="p-6 sm:px-8 border-b border-slate-100 space-y-3">
              <p className="text-sm text-slate-600">{activeLecture.summary}</p>

              {viewMode === 'slides' && sections.length > 1 && (
                <div className="pt-2 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
                    <span>
                      Part {sectionIndex + 1} of {sections.length}
                    </span>
                    <span>{progressPct}%</span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-700 rounded-full transition-all"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Lecture Body */}
            {viewMode === 'slides' && currentSection ? (
              <div className="p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap gap-1.5">
                  {sections.map((sec, idx) => (
                    <button
                      key={sec.title + idx}
                      type="button"
                      onClick={() => setSectionIndex(idx)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        idx === sectionIndex
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {idx + 1}. {sec.title}
                    </button>
                  ))}
                </div>

                <div className="min-h-[180px] space-y-3 py-2">
                  <h2 className="text-lg font-semibold text-slate-900">
                    {currentSection.title}
                  </h2>
                  <p className="text-[15px] sm:text-base text-slate-800 leading-[1.75] whitespace-pre-line">
                    {currentSection.body}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    disabled={sectionIndex === 0}
                    onClick={() => setSectionIndex((i) => Math.max(0, i - 1))}
                    className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Previous
                  </button>

                  {sectionIndex < sections.length - 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setSectionIndex((i) => Math.min(sections.length - 1, i + 1))
                      }
                      className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      Next part
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={marking}
                      onClick={handleCompleteLecture}
                      className={`px-5 py-2 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer ${
                        isDone
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-blue-700 text-white hover:bg-blue-800'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {isDone ? 'Lecture completed' : 'Finish & claim +15 pts'}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-6 sm:p-8 space-y-5">
                {activeLecture.content
                  .split('\n\n')
                  .filter(Boolean)
                  .map((block, idx) => (
                    <p
                      key={idx}
                      className="text-[15px] text-slate-800 leading-[1.75] whitespace-pre-line"
                    >
                      {block}
                    </p>
                  ))}

                <div className="pt-5 border-t border-slate-100 flex items-center justify-between gap-4">
                  <span className="text-xs text-slate-500">
                    Source: {activeLecture.source}
                  </span>
                  <button
                    type="button"
                    disabled={marking}
                    onClick={handleCompleteLecture}
                    className={`px-5 py-2 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer ${
                      isDone
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-blue-700 text-white hover:bg-blue-800'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {isDone ? 'Lecture completed' : 'Mark complete (+15 pts)'}
                  </button>
                </div>
              </div>
            )}

            {completionMessage && (
              <div className="px-6 pb-5 text-xs font-medium text-emerald-700">
                {completionMessage}
              </div>
            )}
          </div>

          {/* Right Clarification Panel */}
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Lesson notes & clarification
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ask about any concept covered in this lecture.
                </p>
              </div>
              <MessageSquareText className="w-4 h-4 text-blue-700 shrink-0 mt-1" />
            </div>

            <button
              type="button"
              disabled={asking}
              onClick={() => handleStudyHelp('summarize')}
              className="w-full py-2 px-3 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-slate-600" />
              {asking ? 'Preparing summary...' : 'Quick revision summary'}
            </button>

            <form onSubmit={(e) => handleStudyHelp('explain', e)} className="space-y-3">
              <textarea
                rows={3}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Write a question about this lesson..."
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700 resize-none"
              />
              <button
                type="submit"
                disabled={asking || question.trim().length < 3}
                className="w-full py-2 px-4 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg cursor-pointer"
              >
                {asking ? 'Working...' : 'Explain concept'}
              </button>
            </form>

            {helperError && (
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                {helperError}
              </div>
            )}

            {helperResponse && (
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <p className="text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                  {helperResponse.answer}
                </p>
                <p className="text-[11px] text-slate-500">{helperResponse.cautionNote}</p>
              </div>
            )}
          </aside>
        </div>
      </div>
    );
  }

  // Lectures Directory
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-slate-900">
            Lectures & reading guides
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Step-by-step lessons structured across all seven learning stages.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search lectures..."
            className="w-full pl-9 pr-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
          />
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by learning stage"
            value={selectedBandId}
            onChange={(e) => {
              setSelectedBandId(e.target.value);
              setSelectedSubjectId('');
            }}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg"
          >
            <option value="">All learning stages</option>
            {learningBands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by subject"
            value={selectedSubjectId}
            onChange={(e) => setSelectedSubjectId(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg"
          >
            <option value="">All subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          {(
            [
              { id: '', label: 'All' },
              { id: 'guide', label: 'Lectures' },
              { id: 'note', label: 'Notes' },
              { id: 'practice', label: 'Practice' },
              { id: 'reference', label: 'Reference' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id || 'all'}
              type="button"
              onClick={() => setSelectedType(tab.id)}
              className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                selectedType === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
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
      ) : resources.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
          <p className="text-sm font-medium text-slate-900">
            No lectures match these filters yet.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedBandId('');
              setSelectedSubjectId('');
              setSelectedType('');
              setSearchQuery('');
            }}
            className="text-xs font-medium text-blue-700 hover:underline cursor-pointer"
          >
            Show all stages
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {resources.map((item) => {
            const isDone = completedIds.includes(item.id);
            const cover = getVisualForBand(item.learningBandId, item.subjectName);
            return (
              <div
                key={item.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-slate-300 transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div>
                  <MediaFrame
                    src={cover.src}
                    alt={cover.alt}
                    className="w-full aspect-[4/3] border-b border-slate-100"
                    fallbackTitle={item.title}
                  />
                  <div className="p-5 space-y-2">
                    <p className="text-xs text-slate-500">
                      {item.learningBandName?.split('(')[0].trim()} · {item.subjectName} ·{' '}
                      {item.difficulty}
                    </p>
                    <h2 className="text-base font-semibold text-slate-900 leading-snug">
                      {item.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">
                      {item.summary}
                    </p>
                  </div>
                </div>

                <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="text-xs text-slate-500 tabular-nums flex items-center gap-1.5">
                    <span>{item.readMinutes} min</span>
                    {isDone && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-700 font-medium inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Done
                        </span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setOpenLectureId(item.id)}
                    className="text-xs font-medium text-blue-700 hover:text-blue-900 inline-flex items-center gap-1 cursor-pointer"
                  >
                    Open lecture
                    <ArrowRight className="w-3.5 h-3.5" />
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
