import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type {
  AdminReportData,
  DifficultyLevel,
  LearningBand,
  LevelItem,
  PublicationStatus,
  ResourceItem,
  ResourceType,
  SubjectItem,
  TopicItem,
} from '../types';

interface AdminConsoleProps {
  learningBands: LearningBand[];
  levels: LevelItem[];
  subjects: SubjectItem[];
  topics: TopicItem[];
  onTaxonomyUpdated: () => void;
}

type AdminTab = 'resources' | 'quizzes' | 'taxonomy' | 'reports';

export function AdminConsole({
  learningBands,
  levels,
  subjects,
  topics,
  onTaxonomyUpdated,
}: AdminConsoleProps) {
  const [tab, setTab] = useState<AdminTab>('resources');
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [quizzes, setQuizzes] = useState<
    Array<{
      id: string;
      title: string;
      topicName: string;
      difficulty: DifficultyLevel;
      status: PublicationStatus;
      questionCount: number;
    }>
  >([]);
  const [reports, setReports] = useState<AdminReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Resource creation form
  const [resTopicId, setResTopicId] = useState(topics[0]?.id || '');
  const [resTitle, setResTitle] = useState('');
  const [resType, setResType] = useState<ResourceType>('guide');
  const [resDiff, setResDiff] = useState<DifficultyLevel>('Intermediate');
  const [resStatus, setResStatus] = useState<PublicationStatus>('published');
  const [resSummary, setResSummary] = useState('');
  const [resContent, setResContent] = useState('');
  const [savingRes, setSavingRes] = useState(false);

  // Quiz creation form
  const [quizTopicId, setQuizTopicId] = useState(topics[0]?.id || '');
  const [quizTitle, setQuizTitle] = useState('');
  const [quizDiff, setQuizDiff] = useState<DifficultyLevel>('Intermediate');
  const [qText, setQText] = useState('');
  const [opt1, setOpt1] = useState('');
  const [opt2, setOpt2] = useState('');
  const [opt3, setOpt3] = useState('');
  const [correctIdx, setCorrectIdx] = useState<0 | 1 | 2>(0);
  const [qExpl, setQExpl] = useState('');
  const [savingQuiz, setSavingQuiz] = useState(false);

  // Taxonomy creation form
  const [taxKind, setTaxKind] = useState<'subject' | 'topic'>('topic');
  const [taxParentId, setTaxParentId] = useState(subjects[0]?.id || '');
  const [taxName, setTaxName] = useState('');
  const [taxDesc, setTaxDesc] = useState('');

  async function loadAllAdminData() {
    setLoading(true);
    setError(null);
    try {
      const [resData, quizData, repData] = await Promise.all([
        api.get<{ items: ResourceItem[] }>('/api/admin/resources'),
        api.get<{
          items: Array<{
            id: string;
            title: string;
            topicName: string;
            difficulty: DifficultyLevel;
            status: PublicationStatus;
            questionCount: number;
          }>;
        }>('/api/admin/quizzes'),
        api.get<AdminReportData>('/api/admin/reports'),
      ]);
      setResources(resData.items);
      setQuizzes(quizData.items);
      setReports(repData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load administrative console.'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAllAdminData();
  }, []);

  useEffect(() => {
    if (!resTopicId && topics[0]) setResTopicId(topics[0].id);
    if (!quizTopicId && topics[0]) setQuizTopicId(topics[0].id);
  }, [topics, resTopicId, quizTopicId]);

  async function handleCreateResource(e: React.FormEvent) {
    e.preventDefault();
    setSavingRes(true);
    setError(null);
    setNotice(null);
    try {
      await api.post('/api/admin/resources', {
        topicId: resTopicId,
        title: resTitle,
        resourceType: resType,
        difficulty: resDiff,
        status: resStatus,
        summary: resSummary,
        content: resContent,
      });
      setResTitle('');
      setResSummary('');
      setResContent('');
      setNotice('Learning resource saved.');
      await loadAllAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create resource.');
    } finally {
      setSavingRes(false);
    }
  }

  async function handleResourceStatus(id: string, status: PublicationStatus) {
    setError(null);
    try {
      await api.patch(`/api/admin/resources/${id}`, { status });
      setNotice(`Updated resource status to ${status}.`);
      await loadAllAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
    }
  }

  async function handleCreateQuiz(e: React.FormEvent) {
    e.preventDefault();
    const opts = [opt1.trim(), opt2.trim(), opt3.trim()].filter(Boolean);
    const chosenCorrect = [opt1.trim(), opt2.trim(), opt3.trim()][correctIdx];
    if (opts.length < 2 || !chosenCorrect) {
      setError('Provide at least two answer choices and select the correct one.');
      return;
    }

    setSavingQuiz(true);
    setError(null);
    setNotice(null);
    try {
      await api.post('/api/admin/quizzes', {
        topicId: quizTopicId,
        title: quizTitle,
        difficulty: quizDiff,
        status: 'published',
        timeLimitMinutes: 8,
        questions: [
          {
            questionText: qText,
            options: opts,
            correctAnswer: chosenCorrect,
            explanation: qExpl,
          },
        ],
      });
      setQuizTitle('');
      setQText('');
      setOpt1('');
      setOpt2('');
      setOpt3('');
      setQExpl('');
      setNotice('Quiz published to the learner catalog.');
      await loadAllAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create quiz.');
    } finally {
      setSavingQuiz(false);
    }
  }

  async function handleQuizStatus(id: string, status: PublicationStatus) {
    setError(null);
    try {
      await api.patch(`/api/admin/quizzes/${id}`, { status });
      await loadAllAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update quiz.');
    }
  }

  async function handleCreateTaxonomy(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await api.post('/api/admin/taxonomy', {
        kind: taxKind,
        parentId: taxParentId,
        name: taxName,
        description: taxDesc,
      });
      setTaxName('');
      setTaxDesc('');
      setNotice(`Added new ${taxKind}.`);
      onTaxonomyUpdated();
      await loadAllAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add curriculum item.');
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="border-b border-slate-200 pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-editorial text-3xl font-semibold text-slate-900">
            Curriculum administration
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Create, review, publish, or archive learning guides, quizzes, and topic structure.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {(
            [
              { id: 'resources', label: 'Resources' },
              { id: 'quizzes', label: 'Quizzes' },
              { id: 'taxonomy', label: 'Subjects & Topics' },
              { id: 'reports', label: 'Reports & Audit' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === item.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="h-64 bg-white border border-slate-200 rounded-2xl animate-pulse" />
      ) : (
        <>
          {tab === 'resources' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form
                onSubmit={handleCreateResource}
                className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
              >
                <h2 className="font-editorial text-xl font-semibold text-slate-900">
                  Add learning resource
                </h2>

                <div>
                  <label htmlFor="adm-res-topic" className="block text-xs font-medium text-slate-700 mb-1">
                    Topic
                  </label>
                  <select
                    id="adm-res-topic"
                    value={resTopicId}
                    onChange={(e) => setResTopicId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                  >
                    {topics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="adm-res-title" className="block text-xs font-medium text-slate-700 mb-1">
                    Resource title
                  </label>
                  <input
                    id="adm-res-title"
                    type="text"
                    required
                    minLength={3}
                    value={resTitle}
                    onChange={(e) => setResTitle(e.target.value)}
                    placeholder="e.g. Introduction to Limiting Factors"
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label htmlFor="adm-res-type" className="block text-xs font-medium text-slate-700 mb-1">
                      Format
                    </label>
                    <select
                      id="adm-res-type"
                      value={resType}
                      onChange={(e) => setResType(e.target.value as ResourceType)}
                      className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    >
                      <option value="guide">Guide</option>
                      <option value="note">Note</option>
                      <option value="practice">Practice</option>
                      <option value="reference">Reference</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="adm-res-diff" className="block text-xs font-medium text-slate-700 mb-1">
                      Difficulty
                    </label>
                    <select
                      id="adm-res-diff"
                      value={resDiff}
                      onChange={(e) => setResDiff(e.target.value as DifficultyLevel)}
                      className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="adm-res-status" className="block text-xs font-medium text-slate-700 mb-1">
                      Status
                    </label>
                    <select
                      id="adm-res-status"
                      value={resStatus}
                      onChange={(e) => setResStatus(e.target.value as PublicationStatus)}
                      className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    >
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="adm-res-summary" className="block text-xs font-medium text-slate-700 mb-1">
                    Short summary
                  </label>
                  <input
                    id="adm-res-summary"
                    type="text"
                    value={resSummary}
                    onChange={(e) => setResSummary(e.target.value)}
                    placeholder="One-sentence overview shown on library cards"
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                  />
                </div>

                <div>
                  <label htmlFor="adm-res-body" className="block text-xs font-medium text-slate-700 mb-1">
                    Lesson content
                  </label>
                  <textarea
                    id="adm-res-body"
                    rows={6}
                    required
                    minLength={20}
                    value={resContent}
                    onChange={(e) => setResContent(e.target.value)}
                    placeholder="Write clear, structured explanations and worked examples..."
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingRes}
                  className="w-full py-2.5 px-4 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {savingRes ? 'Saving...' : 'Save learning resource'}
                </button>
              </form>

              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="p-6 border-b border-slate-100">
                  <h2 className="font-editorial text-xl font-semibold text-slate-900">
                    All catalog resources ({resources.length})
                  </h2>
                </div>
                <div className="divide-y divide-slate-100">
                  {resources.map((res) => (
                    <div
                      key={res.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                          <span>{res.subjectName}</span>
                          <span aria-hidden="true">·</span>
                          <span>{res.topicName}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`font-medium ${
                              res.status === 'published'
                                ? 'text-emerald-700'
                                : res.status === 'draft'
                                  ? 'text-amber-700'
                                  : 'text-slate-500'
                            }`}
                          >
                            {res.status}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-slate-900">{res.title}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {res.status !== 'published' && (
                          <button
                            type="button"
                            onClick={() => handleResourceStatus(res.id, 'published')}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
                          >
                            Publish
                          </button>
                        )}
                        {res.status === 'published' && (
                          <button
                            type="button"
                            onClick={() => handleResourceStatus(res.id, 'archived')}
                            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                          >
                            Archive
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'quizzes' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form
                onSubmit={handleCreateQuiz}
                className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
              >
                <h2 className="font-editorial text-xl font-semibold text-slate-900">
                  Publish a practice quiz
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="adm-q-topic" className="block text-xs font-medium text-slate-700 mb-1">
                      Topic
                    </label>
                    <select
                      id="adm-q-topic"
                      value={quizTopicId}
                      onChange={(e) => setQuizTopicId(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                    >
                      {topics.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="adm-q-diff" className="block text-xs font-medium text-slate-700 mb-1">
                      Difficulty
                    </label>
                    <select
                      id="adm-q-diff"
                      value={quizDiff}
                      onChange={(e) => setQuizDiff(e.target.value as DifficultyLevel)}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="adm-q-title" className="block text-xs font-medium text-slate-700 mb-1">
                    Quiz title
                  </label>
                  <input
                    id="adm-q-title"
                    type="text"
                    required
                    value={quizTitle}
                    onChange={(e) => setQuizTitle(e.target.value)}
                    placeholder="e.g. Quick Check: Stomata & Light Energy"
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label htmlFor="adm-q-prompt" className="block text-xs font-medium text-slate-700 mb-1">
                    Question prompt
                  </label>
                  <input
                    id="adm-q-prompt"
                    type="text"
                    required
                    value={qText}
                    onChange={(e) => setQText(e.target.value)}
                    placeholder="Enter the question text"
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-medium text-slate-700">
                    Choices (select radio button for correct answer)
                  </p>
                  {[
                    { val: opt1, set: setOpt1, idx: 0 as const, label: 'Option A' },
                    { val: opt2, set: setOpt2, idx: 1 as const, label: 'Option B' },
                    { val: opt3, set: setOpt3, idx: 2 as const, label: 'Option C (optional)' },
                  ].map((item) => (
                    <div key={item.idx} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="correct-opt"
                        checked={correctIdx === item.idx}
                        onChange={() => setCorrectIdx(item.idx)}
                        aria-label={`Mark ${item.label} as correct`}
                      />
                      <input
                        type="text"
                        required={item.idx < 2}
                        value={item.val}
                        onChange={(e) => item.set(e.target.value)}
                        placeholder={item.label}
                        className="flex-1 px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                  ))}
                </div>

                <div>
                  <label htmlFor="adm-q-expl" className="block text-xs font-medium text-slate-700 mb-1">
                    Written explanation
                  </label>
                  <input
                    id="adm-q-expl"
                    type="text"
                    required
                    value={qExpl}
                    onChange={(e) => setQExpl(e.target.value)}
                    placeholder="Explain why the correct answer works"
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingQuiz}
                  className="w-full py-2.5 px-4 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {savingQuiz ? 'Publishing...' : 'Publish quiz'}
                </button>
              </form>

              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="p-6 border-b border-slate-100">
                  <h2 className="font-editorial text-xl font-semibold text-slate-900">
                    Managed quizzes ({quizzes.length})
                  </h2>
                </div>
                <div className="divide-y divide-slate-100">
                  {quizzes.map((qz) => (
                    <div
                      key={qz.id}
                      className="p-5 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-xs text-slate-500">
                          {qz.topicName} · {qz.difficulty} · {qz.questionCount} questions ·{' '}
                          <span
                            className={
                              qz.status === 'published'
                                ? 'text-emerald-700 font-medium'
                                : 'text-slate-500'
                            }
                          >
                            {qz.status}
                          </span>
                        </p>
                        <p className="text-sm font-semibold text-slate-900 mt-0.5">
                          {qz.title}
                        </p>
                      </div>

                      {qz.status === 'published' ? (
                        <button
                          type="button"
                          onClick={() => handleQuizStatus(qz.id, 'archived')}
                          className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                        >
                          Archive
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleQuizStatus(qz.id, 'published')}
                          className="px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
                        >
                          Publish
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'taxonomy' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form
                onSubmit={handleCreateTaxonomy}
                className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
              >
                <h2 className="font-editorial text-xl font-semibold text-slate-900">
                  Expand curriculum structure
                </h2>

                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setTaxKind('subject');
                      setTaxParentId(levels[0]?.id || '');
                    }}
                    className={`py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      taxKind === 'subject' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    Add Subject
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTaxKind('topic');
                      setTaxParentId(subjects[0]?.id || '');
                    }}
                    className={`py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      taxKind === 'topic' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    Add Topic
                  </button>
                </div>

                <div>
                  <label htmlFor="tax-parent" className="block text-xs font-medium text-slate-700 mb-1">
                    {taxKind === 'subject' ? 'Under level' : 'Under subject'}
                  </label>
                  <select
                    id="tax-parent"
                    value={taxParentId}
                    onChange={(e) => setTaxParentId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  >
                    {taxKind === 'subject'
                      ? levels.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.name}
                          </option>
                        ))
                      : subjects.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="tax-name" className="block text-xs font-medium text-slate-700 mb-1">
                    Name
                  </label>
                  <input
                    id="tax-name"
                    type="text"
                    required
                    minLength={2}
                    value={taxName}
                    onChange={(e) => setTaxName(e.target.value)}
                    placeholder={
                      taxKind === 'subject' ? 'e.g. Environmental Studies' : 'e.g. Water Cycle'
                    }
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                </div>

                {taxKind === 'topic' && (
                  <div>
                    <label htmlFor="tax-desc" className="block text-xs font-medium text-slate-700 mb-1">
                      Description
                    </label>
                    <input
                      id="tax-desc"
                      type="text"
                      value={taxDesc}
                      onChange={(e) => setTaxDesc(e.target.value)}
                      placeholder="Short topic focus"
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                >
                  Save {taxKind}
                </button>
              </form>

              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <h2 className="font-editorial text-xl font-semibold text-slate-900">
                  Active stages & subjects
                </h2>
                <div className="divide-y divide-slate-100">
                  {learningBands.map((band) => {
                    const bandLevels = levels.filter((l) => l.learningBandId === band.id);
                    const lvlIds = new Set(bandLevels.map((l) => l.id));
                    const bandSubs = subjects.filter((s) => lvlIds.has(s.levelId));
                    return (
                      <div key={band.id} className="py-3.5 space-y-1">
                        <p className="text-sm font-semibold text-slate-900">{band.name}</p>
                        <p className="text-xs text-slate-600">
                          {bandSubs.length > 0
                            ? bandSubs.map((s) => s.name).join(' · ')
                            : 'No subjects assigned yet'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'reports' && reports && (
            <div className="space-y-8">
              <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-slate-200 bg-white rounded-2xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
                <div className="p-6">
                  <p className="text-xs text-slate-500">Registered learners</p>
                  <p className="font-mono text-3xl font-semibold text-slate-900 tabular-nums mt-1">
                    {reports.summary.totalLearners}
                  </p>
                </div>
                <div className="p-6">
                  <p className="text-xs text-slate-500">Published resources</p>
                  <p className="font-mono text-3xl font-semibold text-slate-900 tabular-nums mt-1">
                    {reports.summary.publishedResources}
                  </p>
                </div>
                <div className="p-6">
                  <p className="text-xs text-slate-500">Submitted quiz attempts</p>
                  <p className="font-mono text-3xl font-semibold text-slate-900 tabular-nums mt-1">
                    {reports.summary.submittedAttempts}
                  </p>
                </div>
                <div className="p-6">
                  <p className="text-xs text-slate-500">Platform quiz accuracy</p>
                  <p className="font-mono text-3xl font-semibold text-slate-900 tabular-nums mt-1">
                    {reports.summary.averageQuizAccuracy}%
                  </p>
                </div>
              </section>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  <div className="p-6 border-b border-slate-100">
                    <h2 className="font-editorial text-xl font-semibold text-slate-900">
                      Learner summary
                    </h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="py-3 px-6 font-medium">Learner</th>
                          <th className="py-3 px-4 font-medium">Stage</th>
                          <th className="py-3 px-4 font-medium text-right">Quizzes</th>
                          <th className="py-3 px-6 font-medium text-right">Points</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {reports.learners.map((l) => (
                          <tr key={l.id}>
                            <td className="py-3 px-6 font-medium text-slate-900">{l.name}</td>
                            <td className="py-3 px-4 text-xs text-slate-600">
                              {l.learningBandName}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums">
                              {l.quizzesCompleted}
                            </td>
                            <td className="py-3 px-6 text-right font-mono tabular-nums text-slate-900">
                              {l.totalPoints}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  <div className="p-6 border-b border-slate-100">
                    <h2 className="font-editorial text-xl font-semibold text-slate-900">
                      Recent editorial audit log
                    </h2>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {reports.auditEvents.map((ev) => (
                      <div key={ev.id} className="p-4 px-6 flex items-start justify-between gap-4">
                        <div>
                          <p className="text-sm text-slate-800">{ev.summary}</p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {ev.actorName} · {ev.action}
                          </p>
                        </div>
                        <span className="text-xs text-slate-400 tabular-nums shrink-0">
                          {new Date(ev.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
