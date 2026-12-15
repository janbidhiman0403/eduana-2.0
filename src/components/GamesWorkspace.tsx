import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Brain,
  Calculator,
  CheckCircle2,
  Code2,
  Coins,
  Compass,
  FlaskConical,
  Gamepad2,
  GraduationCap,
  Palette,
  Play,
  Search,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react';
import { api } from '../api/client';
import {
  getGuestEduGameSummary,
  getGuestProgressReport,
  recordGuestEduGameResult,
  spendGuestCoinsForHint,
} from '../api/guestStore';
import { getVisualForGame } from '../utils/visualCatalog';
import { MediaFrame } from './MediaFrame';
import { CodeBuilderBoard } from './games/CodeBuilderBoard';
import { CreativityLifeBoards } from './games/CreativityLifeBoards';
import { GridPuzzleBoard } from './games/GridPuzzleBoard';
import { MathScienceInteractiveBoards } from './games/MathScienceInteractiveBoards';
import { MemoryMasterBoard } from './games/MemoryMasterBoard';
import { MultiplayerArenaBoard } from './games/MultiplayerArenaBoard';
import { RewardsPanel } from './games/RewardsPanel';
import { StandardRoundBoard } from './games/StandardRoundBoard';
import { VisualSceneBoards } from './games/VisualSceneBoards';
import type {
  DifficultyLevel,
  EduGameCatalogItem,
  EduGameLeaderboardRow,
  EduGameSessionStart,
  EduGameSubmitResult,
  EduGameUserSummary,
  GameCategory,
  LearningBand,
  PointTransaction,
  ProgressData,
  User,
} from '../types';

interface GamesWorkspaceProps {
  learningBands: LearningBand[];
  activeBandId: string;
  user: User | null;
  onPointsChanged: (totalPoints: number) => void;
}

type GamesTab =
  | 'all'
  | GameCategory
  | 'generator'
  | 'rewards';

const STAGE_GUIDANCE: Record<string, string> = {
  band_early: 'Recommended for Preschool–UKG: Spot the Difference, Pattern Master, Eco Hero, Treasure Hunt, and Learning Kingdom.',
  band_foundation: 'Recommended for Foundation School: Fraction Pizza, Word Wizard, Robot Commander, Spelling Bee, and Learning Kingdom.',
  band_middle: 'Recommended for Middle School: Sudoku Challenge, Edu Escape Room, Physics Simulator, Binary Battle, and Math Racer.',
  band_secondary: 'Recommended for Secondary School: Equation Balance, Chemistry Lab, SQL Detective, Cyber Escape Room, and Budget Boss.',
  band_senior: 'Recommended for Senior Secondary: Physics Simulator, Algorithm Race, Startup Simulator, Predict the Output, and Knowledge Battle.',
  band_college: 'Recommended for College: SQL Detective, Algorithm Race, Robot Commander, Cyber Escape Room, and Team Mission.',
  band_aspirant: 'Recommended for Competitive Aspirants: Calculation Countdown, Logic Detective, Map Detective, Grammar Detective, and Knowledge Battle.',
};

const QUICK_TOPICS: Array<{
  subject: string;
  topic: string;
  difficulty: DifficultyLevel;
  gameType: 'predict_output' | 'bug_hunter' | 'logic_detective' | 'quiz_arena';
}> = [
  {
    subject: 'Python Programming',
    topic: 'Loops & Lists',
    difficulty: 'Beginner',
    gameType: 'predict_output',
  },
  {
    subject: 'C++ & Java',
    topic: 'Array Bounds & Loops',
    difficulty: 'Intermediate',
    gameType: 'bug_hunter',
  },
  {
    subject: 'Quantitative Aptitude',
    topic: 'Number Series & Deductive Clues',
    difficulty: 'Intermediate',
    gameType: 'logic_detective',
  },
  {
    subject: 'Physics & Optics',
    topic: 'Light Reflection & Lenses',
    difficulty: 'Intermediate',
    gameType: 'quiz_arena',
  },
];

export function GamesWorkspace({
  learningBands,
  activeBandId,
  user,
  onPointsChanged,
}: GamesWorkspaceProps) {
  const [tab, setTab] = useState<GamesTab>('all');
  const [selectedBandId, setSelectedBandId] = useState(activeBandId);
  const [searchQuery, setSearchQuery] = useState('');

  const [catalog, setCatalog] = useState<EduGameCatalogItem[]>([]);
  const [leaderboard, setLeaderboard] = useState<EduGameLeaderboardRow[]>([]);
  const [summary, setSummary] = useState<EduGameUserSummary>({
    xp: 0,
    coins: 40,
    gamesCompleted: 0,
    codingSolved: 0,
    brainSolved: 0,
    recentSessions: [],
  });
  const [pointLedger, setPointLedger] = useState<PointTransaction[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [activeSession, setActiveSession] = useState<EduGameSessionStart | null>(null);
  const [startingGameId, setStartingGameId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<EduGameSubmitResult | null>(null);

  // Custom practice generator state
  const [genSubject, setGenSubject] = useState('Python Programming');
  const [genTopic, setGenTopic] = useState('Loops & Conditionals');
  const [genDifficulty, setGenDifficulty] = useState<DifficultyLevel>('Intermediate');
  const [genType, setGenType] = useState<
    'predict_output' | 'bug_hunter' | 'logic_detective' | 'quiz_arena'
  >('predict_output');
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    setSelectedBandId(activeBandId);
  }, [activeBandId]);

  const loadWorkspaceData = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const cat = await api.get<{
        games: EduGameCatalogItem[];
        leaderboard: EduGameLeaderboardRow[];
        userSummary: EduGameUserSummary | null;
      }>('/api/edugames/catalog');

      setCatalog(cat.games);

      if (user && cat.userSummary) {
        setSummary(cat.userSummary);
        setLeaderboard(cat.leaderboard);
        const prog = await api.get<ProgressData>('/api/me/progress');
        setPointLedger(prog.pointLedger);
      } else {
        const guestSummary = getGuestEduGameSummary();
        const guestProg = getGuestProgressReport();
        setSummary(guestSummary);
        setPointLedger(guestProg.pointLedger);
        // Merge guest row into leaderboard cleanly
        const guestRow: EduGameLeaderboardRow = {
          userId: 'guest',
          name: 'You (Current Session)',
          xp: guestSummary.xp,
          level: Math.max(1, Math.floor(guestSummary.xp / 100) + 1),
          gamesCompleted: guestSummary.gamesCompleted,
        };
        const merged = [...cat.leaderboard, guestRow]
          .sort((a, b) => b.xp - a.xp)
          .slice(0, 10);
        setLeaderboard(merged);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to load EduGames library.'
      );
    } finally {
      setLoadingCatalog(false);
    }
  }, [user]);

  useEffect(() => {
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  const visibleGames = useMemo(() => {
    const filteredByCat =
      tab !== 'all' && tab !== 'generator' && tab !== 'rewards'
        ? catalog.filter((g) => g.category === tab)
        : catalog;

    const q = searchQuery.trim().toLowerCase();
    const filteredBySearch = q
      ? filteredByCat.filter(
          (g) =>
            g.title.toLowerCase().includes(q) ||
            g.description.toLowerCase().includes(q) ||
            g.learningValue.toLowerCase().includes(q) ||
            g.category.toLowerCase().includes(q)
        )
      : filteredByCat;

    const sorted = [...filteredBySearch].sort((a, b) => {
      const aMatch = selectedBandId && a.bandIds.includes(selectedBandId) ? 1 : 0;
      const bMatch = selectedBandId && b.bandIds.includes(selectedBandId) ? 1 : 0;
      if (aMatch !== bMatch) return bMatch - aMatch;
      const aFeat = a.featured ? 1 : 0;
      const bFeat = b.featured ? 1 : 0;
      return bFeat - aFeat;
    });
    return sorted;
  }, [catalog, tab, searchQuery, selectedBandId]);

  async function handleStartGame(gameId: string) {
    setErrorMsg('');
    setResult(null);
    setStartingGameId(gameId);
    try {
      const session = await api.post<EduGameSessionStart>(
        `/api/edugames/${encodeURIComponent(gameId)}/start`
      );
      setActiveSession(session);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to start game.');
    } finally {
      setStartingGameId(null);
    }
  }

  async function handleGenerateCustom(
    overrideDifficulty?: DifficultyLevel
  ): Promise<void> {
    setErrorMsg('');
    setResult(null);
    setGenerating(true);
    const chosenDiff = overrideDifficulty || genDifficulty;
    if (overrideDifficulty) {
      setGenDifficulty(overrideDifficulty);
    }
    try {
      const session = await api.post<EduGameSessionStart>('/api/edugames/generate', {
        subject: genSubject,
        topic: genTopic,
        difficulty: chosenDiff,
        gameType: genType,
      });
      setActiveSession(session);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to generate custom practice challenges right now.'
      );
    } finally {
      setGenerating(false);
    }
  }

  async function handleUnlockHint(roundId: string): Promise<string | null> {
    if (!activeSession) return null;
    if (!user) {
      const spend = spendGuestCoinsForHint(activeSession.sessionId, roundId);
      if (!spend.ok) {
        throw new Error(
          'You need at least 10 coins to unlock a hint. Complete a game or flashcard session to earn coins.'
        );
      }
      const res = await api.post<{ roundId: string; hint: string }>(
        `/api/edugames/sessions/${encodeURIComponent(activeSession.sessionId)}/hint`,
        { roundId }
      );
      setSummary((prev) => ({ ...prev, coins: spend.coinsBalance }));
      return res.hint;
    }

    const res = await api.post<{
      roundId: string;
      hint: string;
      coinsBalance: number;
    }>(`/api/edugames/sessions/${encodeURIComponent(activeSession.sessionId)}/hint`, {
      roundId,
    });
    setSummary((prev) => ({ ...prev, coins: res.coinsBalance }));
    return res.hint;
  }

  async function handleSubmitSession(answers: Record<string, unknown>) {
    if (!activeSession || submitting) return;
    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await api.post<EduGameSubmitResult>(
        `/api/edugames/sessions/${encodeURIComponent(activeSession.sessionId)}/submit`,
        { answers }
      );

      let finalResult = res;
      if (!user) {
        const guestRes = recordGuestEduGameResult({
          sessionId: res.sessionId,
          gameId: res.gameId,
          gameTitle: res.gameTitle,
          category: res.category,
          score: res.score,
          total: res.total,
          xpAwarded: res.xpAwarded,
          coinsAwarded: res.coinsAwarded,
        });
        onPointsChanged(guestRes.totalPoints);
        finalResult = {
          ...res,
          xpAwarded: res.xpAwarded + guestRes.improvementBonus,
          improvementBonus: guestRes.improvementBonus,
          totalPoints: guestRes.totalPoints,
          coinsBalance: guestRes.coinsBalance,
        };
      } else {
        onPointsChanged(res.totalPoints);
      }

      setActiveSession(null);
      setResult(finalResult);
      await loadWorkspaceData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to grade game session.');
    } finally {
      setSubmitting(false);
    }
  }

  const level = Math.max(1, Math.floor(summary.xp / 100) + 1);

  // Active Game Session View
  if (activeSession) {
    const primaryKind = activeSession.rounds[0]?.kind;

    if (primaryKind === 'memory_pairs') {
      return (
        <MemoryMasterBoard
          session={activeSession}
          coinsBalance={summary.coins}
          onUnlockHint={handleUnlockHint}
          onSubmit={handleSubmitSession}
          submitting={submitting}
          onExit={() => setActiveSession(null)}
        />
      );
    }
    if (primaryKind === 'code_sequence') {
      return (
        <CodeBuilderBoard
          session={activeSession}
          coinsBalance={summary.coins}
          onUnlockHint={handleUnlockHint}
          onSubmit={handleSubmitSession}
          submitting={submitting}
          onExit={() => setActiveSession(null)}
        />
      );
    }
    if (primaryKind === 'sudoku_grid' || primaryKind === 'nonogram_grid') {
      return (
        <GridPuzzleBoard
          session={activeSession}
          coinsBalance={summary.coins}
          onUnlockHint={handleUnlockHint}
          onSubmit={handleSubmitSession}
          submitting={submitting}
          onExit={() => setActiveSession(null)}
        />
      );
    }
    if (
      primaryKind === 'spot_diff' ||
      primaryKind === 'maze_nav' ||
      primaryKind === 'robot_program' ||
      primaryKind === 'sequence_memory'
    ) {
      return (
        <VisualSceneBoards
          session={activeSession}
          coinsBalance={summary.coins}
          onUnlockHint={handleUnlockHint}
          onSubmit={handleSubmitSession}
          submitting={submitting}
          onExit={() => setActiveSession(null)}
        />
      );
    }
    if (
      primaryKind === 'fraction_pizza' ||
      primaryKind === 'equation_balance' ||
      primaryKind === 'geometry_builder' ||
      primaryKind === 'anatomy_slots' ||
      primaryKind === 'map_pins' ||
      primaryKind === 'eco_sort' ||
      primaryKind === 'physics_circuit' ||
      primaryKind === 'binary_bits'
    ) {
      return (
        <MathScienceInteractiveBoards
          session={activeSession}
          coinsBalance={summary.coins}
          onUnlockHint={handleUnlockHint}
          onSubmit={handleSubmitSession}
          submitting={submitting}
          onExit={() => setActiveSession(null)}
        />
      );
    }
    if (
      primaryKind === 'spelling_input' ||
      primaryKind === 'story_compose' ||
      primaryKind === 'budget_allocate' ||
      primaryKind === 'typing_sprint' ||
      primaryKind === 'avatar_mission'
    ) {
      return (
        <CreativityLifeBoards
          session={activeSession}
          coinsBalance={summary.coins}
          onUnlockHint={handleUnlockHint}
          onSubmit={handleSubmitSession}
          submitting={submitting}
          onExit={() => setActiveSession(null)}
        />
      );
    }
    if (primaryKind === 'multiplayer_ws') {
      return (
        <MultiplayerArenaBoard
          session={activeSession}
          coinsBalance={summary.coins}
          defaultPlayerName={user ? user.name : 'Scholar'}
          onUnlockHint={handleUnlockHint}
          onSubmit={handleSubmitSession}
          submitting={submitting}
          onExit={() => setActiveSession(null)}
        />
      );
    }
    return (
      <StandardRoundBoard
        session={activeSession}
        coinsBalance={summary.coins}
        onUnlockHint={handleUnlockHint}
        onSubmit={handleSubmitSession}
        submitting={submitting}
        onExit={() => setActiveSession(null)}
      />
    );
  }

  // Server-Graded Result & Explanation View
  if (result) {
    const pct = Math.round((result.score / Math.max(1, result.total)) * 100);
    const radius = 38;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference - (pct / 100) * circumference;

    return (
      <div className="space-y-6">
        <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            <div className="relative w-24 h-24 shrink-0">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="8"
                />
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  fill="none"
                  stroke={pct >= 75 ? '#059669' : '#2563eb'}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {pct}%
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-blue-700">
                {result.category} · Graded Session
              </p>
              <h2 className="font-editorial text-2xl font-semibold text-slate-900">
                {result.gameTitle}
              </h2>
              <p className="text-sm text-slate-600 tabular-nums">
                Score: <strong className="text-slate-900">{result.score}/{result.total}</strong> ·
                Recommended next level:{' '}
                <strong className="text-slate-900">{result.recommendedNextDifficulty}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="px-4 py-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs">
              <p className="text-emerald-800">Rewards earned</p>
              <p className="font-mono font-semibold text-emerald-950 text-sm tabular-nums mt-0.5">
                +{result.xpAwarded} XP · +{result.coinsAwarded} coins
              </p>
              {result.improvementBonus > 0 && (
                <p className="text-[11px] text-emerald-700 mt-0.5 tabular-nums">
                  Includes +{result.improvementBonus} XP personal best bonus
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              {result.gameId === 'custom_generated' ? (
                <button
                  type="button"
                  onClick={() => void handleGenerateCustom(result.recommendedNextDifficulty)}
                  disabled={generating}
                  className="px-4 py-2.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                >
                  {generating
                    ? 'Preparing...'
                    : `Next ${result.recommendedNextDifficulty} set`}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleStartGame(result.gameId)}
                  className="px-4 py-2.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                >
                  Play again
                </button>
              )}
              <button
                type="button"
                onClick={() => setResult(null)}
                className="px-4 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                Back to EduGames
              </button>
            </div>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">
              Challenge-by-challenge review & explanations
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
            {result.review.map((item, idx) => (
              <div key={item.roundId} className="p-6 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    {item.isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
                    )}
                    <p className="text-sm font-semibold text-slate-900">
                      {idx + 1}. {item.prompt}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold shrink-0 ${
                      item.isCorrect ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {item.isCorrect ? 'Correct' : 'Needs review'}
                  </span>
                </div>

                <div className="pl-6.5 text-xs space-y-1 text-slate-600">
                  <p>
                    <span className="font-medium text-slate-800">Your answer:</span>{' '}
                    {item.submittedLabel}
                  </p>
                  {!item.isCorrect && (
                    <p>
                      <span className="font-medium text-emerald-800">Expected answer:</span>{' '}
                      {item.expectedLabel}
                    </p>
                  )}
                  <p className="text-slate-700 pt-1 leading-relaxed">{item.explanation}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* EduGames Header */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-medium text-blue-700">
            <Gamepad2 className="w-4 h-4" />
            <span>EduGames · Learn, Play & Earn</span>
          </div>
          <h1 className="font-editorial text-2xl font-semibold text-slate-900">
            44 Interactive Brain, Math, Science, Coding & Adventure Games
          </h1>
          <p className="text-sm text-slate-600">
            Explore puzzles, fraction & geometry labs, virtual DC circuits, robotics, finance budgeting, typing sprints, and live WebSocket multiplayer battles—all server-graded with XP and hint coins.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 shrink-0 tabular-nums">
          <div className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl">
            <p className="text-[11px] text-slate-500">Level {level} XP</p>
            <p className="font-mono text-base font-semibold text-slate-900">{summary.xp} XP</p>
          </div>
          <div className="px-4 py-2.5 bg-amber-50/70 border border-amber-200 rounded-xl">
            <p className="text-[11px] text-amber-800">Hint coins</p>
            <p className="font-mono text-base font-semibold text-amber-900 flex items-center gap-1">
              <Coins className="w-4 h-4 text-amber-600" />
              {summary.coins}
            </p>
          </div>
          <div className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl">
            <p className="text-[11px] text-slate-500">Completed</p>
            <p className="font-mono text-base font-semibold text-slate-900">
              {summary.gamesCompleted} games
            </p>
          </div>
        </div>
      </section>

      {errorMsg && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Navigation Tabs + Search + Stage Filter */}
      <div className="space-y-3">
        <div className="overflow-x-auto pb-1">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/75 rounded-xl">
            {(
              [
                { id: 'all', label: `All Games (${catalog.length || 44})`, icon: Gamepad2 },
                { id: 'Brain Games', label: 'Brain Games', icon: Brain },
                { id: 'Mathematics', label: 'Mathematics', icon: Calculator },
                { id: 'Science & GK', label: 'Science & GK', icon: FlaskConical },
                { id: 'Coding Games', label: 'Coding Games', icon: Code2 },
                { id: 'Creativity & Skills', label: 'Creativity & Skills', icon: Palette },
                { id: 'Multiplayer & Adventure', label: 'Multiplayer & Adventure', icon: Compass },
                { id: 'Learning Games', label: 'Core Classics', icon: GraduationCap },
                { id: 'generator', label: 'Custom Practice', icon: SlidersHorizontal },
                { id: 'rewards', label: 'Rewards & Leaderboard', icon: Award },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    setTab(item.id);
                  }}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {tab !== 'generator' && tab !== 'rewards' && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${catalog.length || 44} games by name or topic...`}
                className="w-full pl-9 pr-3.5 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="edugames-stage" className="text-xs text-slate-500 whitespace-nowrap">
                Stage fit:
              </label>
              <select
                id="edugames-stage"
                value={selectedBandId}
                onChange={(e) => setSelectedBandId(e.target.value)}
                className="px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 cursor-pointer"
              >
                <option value="">All 7 Learning Stages</option>
                {learningBands.map((band) => (
                  <option key={band.id} value={band.id}>
                    {band.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Stage Adaptation Note */}
      {tab !== 'generator' && tab !== 'rewards' && selectedBandId && STAGE_GUIDANCE[selectedBandId] && (
        <div className="px-4 py-3 bg-blue-50/70 border border-blue-200 rounded-xl text-xs text-blue-900">
          {STAGE_GUIDANCE[selectedBandId]}
        </div>
      )}

      {/* Tab Content */}
      {tab === 'rewards' ? (
        <RewardsPanel
          summary={summary}
          leaderboard={leaderboard}
          pointLedger={pointLedger}
          currentUserId={user ? user.id : 'guest'}
        />
      ) : tab === 'generator' ? (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Create a Custom Practice Challenge Set
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Choose a subject, topic, difficulty level, and game format to generate 4 fresh server-graded challenges with hints and explanations.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="gen-subject" className="block text-xs font-medium text-slate-700">
                  Subject
                </label>
                <input
                  id="gen-subject"
                  type="text"
                  value={genSubject}
                  onChange={(e) => setGenSubject(e.target.value)}
                  placeholder="e.g. Python Programming, Physics"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="gen-topic" className="block text-xs font-medium text-slate-700">
                  Topic
                </label>
                <input
                  id="gen-topic"
                  type="text"
                  value={genTopic}
                  onChange={(e) => setGenTopic(e.target.value)}
                  placeholder="e.g. Recursion, Ohm's Law"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="gen-difficulty"
                  className="block text-xs font-medium text-slate-700"
                >
                  Difficulty
                </label>
                <select
                  id="gen-difficulty"
                  value={genDifficulty}
                  onChange={(e) => setGenDifficulty(e.target.value as DifficultyLevel)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-600 cursor-pointer"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="gen-type" className="block text-xs font-medium text-slate-700">
                  Game format
                </label>
                <select
                  id="gen-type"
                  value={genType}
                  onChange={(e) =>
                    setGenType(
                      e.target.value as
                        | 'predict_output'
                        | 'bug_hunter'
                        | 'logic_detective'
                        | 'quiz_arena'
                    )
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-600 cursor-pointer"
                >
                  <option value="predict_output">Predict the Output (Coding)</option>
                  <option value="bug_hunter">Bug Hunter (Debugging)</option>
                  <option value="logic_detective">Logic Detective (Reasoning)</option>
                  <option value="quiz_arena">Quiz Arena (Concept Check)</option>
                </select>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                4 timed rounds · Hint coin support · Automatic difficulty suggestion
              </p>
              <button
                type="button"
                onClick={() => void handleGenerateCustom()}
                disabled={generating}
                className="px-5 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg inline-flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                {generating ? 'Building challenge set...' : 'Start custom game'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h3 className="text-sm font-semibold text-slate-900">Quick practice presets</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Populate a topic template in one click
              </p>
            </div>
            <div className="divide-y divide-slate-100">
              {QUICK_TOPICS.map((preset) => (
                <button
                  key={`${preset.subject}-${preset.topic}`}
                  type="button"
                  onClick={() => {
                    setGenSubject(preset.subject);
                    setGenTopic(preset.topic);
                    setGenDifficulty(preset.difficulty);
                    setGenType(preset.gameType);
                  }}
                  className="w-full px-6 py-4 text-left hover:bg-slate-50 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {preset.topic}
                    </p>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {preset.subject} · {preset.difficulty}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-blue-700 shrink-0">Use</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      ) : loadingCatalog ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-72 bg-white border border-slate-200 rounded-2xl animate-pulse"
            />
          ))}
        </div>
      ) : visibleGames.length === 0 ? (
        <div className="p-8 bg-white border border-slate-200 rounded-2xl text-center text-sm text-slate-500">
          No games matched "{searchQuery}". Clear the search box or switch categories to view all {catalog.length} games.
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleGames.map((game) => {
            const visual = getVisualForGame(game.id, game.category);
            const recommended = selectedBandId
              ? game.bandIds.includes(selectedBandId)
              : false;
            const isStarting = startingGameId === game.id;

            return (
              <article
                key={game.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-slate-300 transition-colors"
              >
                <div>
                  <div className="relative h-36">
                    <MediaFrame
                      src={visual.src}
                      alt={visual.alt}
                      className="w-full h-full"
                      fallbackTitle={game.title}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/75 via-slate-900/20 to-transparent flex items-end justify-between gap-2 p-4">
                      <span className="text-xs font-medium text-slate-100">
                        {game.category} · {game.difficulty}
                        {game.featured ? ' · Recommended' : ''}
                      </span>
                      {recommended && (
                        <span className="text-[11px] font-semibold text-emerald-200 shrink-0">
                          Stage match
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-5 space-y-2.5">
                    <h2 className="text-base font-semibold text-slate-900">{game.title}</h2>
                    <p className="text-xs text-slate-600 leading-relaxed">{game.description}</p>
                    <p className="text-[11px] text-slate-500">
                      Focus: <span className="text-slate-700 font-medium">{game.learningValue}</span>
                    </p>
                  </div>
                </div>

                <div className="px-5 py-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="text-[11px] text-slate-500 tabular-nums">
                    <span className="font-medium text-slate-800">{game.roundCount} rounds</span> · up
                    to +{game.maxXp} XP
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleStartGame(game.id)}
                    disabled={isStarting}
                    className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    {isStarting ? 'Starting...' : 'Play'}
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
