export type UserRole = 'learner' | 'admin';
export type PublicationStatus = 'draft' | 'published' | 'archived';
export type ResourceType = 'note' | 'guide' | 'practice' | 'reference';
export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: 'active' | 'suspended';
  createdAt: string;
}

export interface LearnerProfile {
  userId: string;
  learningBandId: string;
  levelId: string;
  preferredLanguage: string;
  studyGoal: string;
}

export interface LearningBand {
  id: string;
  name: string;
  description: string;
  displayOrder: number;
}

export interface LevelItem {
  id: string;
  learningBandId: string;
  name: string;
  description: string;
}

export interface SubjectItem {
  id: string;
  levelId: string;
  name: string;
}

export interface TopicItem {
  id: string;
  subjectId: string;
  name: string;
  description: string;
}

export interface LectureSection {
  heading: string;
  body: string;
  keyTakeaway: string;
}

export interface ResourceItem {
  id: string;
  topicId: string;
  title: string;
  resourceType: ResourceType;
  summary: string;
  content: string;
  chapters?: LectureSection[];
  difficulty: DifficultyLevel;
  language: string;
  readMinutes: number;
  source: string;
  status: PublicationStatus;
  createdBy: string;
  updatedAt: string;
  topicName?: string;
  subjectId?: string;
  subjectName?: string;
  levelId?: string;
  levelName?: string;
  learningBandId?: string;
  learningBandName?: string;
}

export interface QuizSummary {
  id: string;
  topicId: string;
  title: string;
  difficulty: DifficultyLevel;
  status: PublicationStatus;
  timeLimitMinutes: number;
  questionCount: number;
  topicName: string;
  subjectId: string;
  subjectName: string;
  levelId: string;
  levelName: string;
  learningBandId: string;
  learningBandName: string;
  bestScore: number | null;
  attemptsCount: number;
}

export interface QuizQuestionPublic {
  id: string;
  questionText: string;
  options: string[];
}

export interface QuizReviewItem {
  questionId: string;
  questionText: string;
  selectedAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  explanation: string;
}

export interface QuizSubmitResult {
  attemptId: string;
  quizTitle: string;
  score: number;
  total: number;
  pointsAwarded: number;
  totalPoints: number;
  review: QuizReviewItem[];
}

export interface PointTransaction {
  id: string;
  userId: string;
  activityType:
    | 'resource_read'
    | 'quiz_complete'
    | 'note_saved'
    | 'game_complete'
    | 'flashcard_review'
    | 'daily_challenge';
  referenceId: string;
  description: string;
  points: number;
  createdAt: string;
  idempotencyKey: string;
}

export type GameCategory =
  | 'Brain Games'
  | 'Coding Games'
  | 'Learning Games'
  | 'Mathematics'
  | 'Science & GK'
  | 'Creativity & Skills'
  | 'Multiplayer & Adventure'
  | 'Exam Games';

export type EduGameRoundKind =
  | 'multiple_choice'
  | 'code_sequence'
  | 'memory_pairs'
  | 'sudoku_grid'
  | 'nonogram_grid'
  | 'spot_diff'
  | 'maze_nav'
  | 'robot_program'
  | 'sequence_memory'
  | 'fraction_pizza'
  | 'equation_balance'
  | 'geometry_builder'
  | 'anatomy_slots'
  | 'map_pins'
  | 'eco_sort'
  | 'physics_circuit'
  | 'binary_bits'
  | 'spelling_input'
  | 'typing_sprint'
  | 'story_compose'
  | 'budget_allocate'
  | 'multiplayer_ws'
  | 'avatar_mission';

export interface EduGameCatalogItem {
  id: string;
  title: string;
  category: GameCategory;
  difficulty: DifficultyLevel;
  learningValue: string;
  stageLabel: string;
  bandIds: string[];
  description: string;
  timedSeconds?: number;
  maxXp: number;
  maxCoins: number;
  roundCount: number;
  featured?: boolean;
}

export interface EduGameRoundPublic {
  id: string;
  kind: EduGameRoundKind;
  prompt: string;
  visualTag?: string;
  codeSnippet?: string;
  options?: string[];
  blocks?: string[];
  pairs?: Array<{ id: string; term: string; match: string }>;
  config?: Record<string, unknown>;
}

export interface EduGameSessionStart {
  sessionId: string;
  game: {
    id: string;
    title: string;
    category: GameCategory;
    difficulty: DifficultyLevel;
    stageLabel: string;
    timedSeconds?: number;
  };
  rounds: EduGameRoundPublic[];
}

export interface EduGameSubmitResult {
  sessionId: string;
  gameId: string;
  gameTitle: string;
  category: GameCategory;
  score: number;
  total: number;
  xpAwarded: number;
  coinsAwarded: number;
  improvementBonus: number;
  recommendedNextDifficulty: DifficultyLevel;
  totalPoints: number;
  coinsBalance: number;
  review: Array<{
    roundId: string;
    prompt: string;
    isCorrect: boolean;
    submittedLabel: string;
    expectedLabel: string;
    explanation: string;
  }>;
}

export interface EduGameLeaderboardRow {
  userId: string;
  name: string;
  xp: number;
  level: number;
  gamesCompleted: number;
}

export interface EduGameUserSummary {
  xp: number;
  coins: number;
  gamesCompleted: number;
  codingSolved: number;
  brainSolved: number;
  recentSessions: Array<{
    id: string;
    gameId: string;
    gameTitle: string;
    category: GameCategory;
    score: number;
    total: number;
    xpAwarded: number;
    coinsAwarded: number;
    submittedAt: string;
  }>;
}

export interface ProgressData {
  totalPoints: number;
  completedQuizzesCount: number;
  completedResourcesCount: number;
  gamesPlayedCount: number;
  notesSavedCount: number;
  overallAccuracy: number;
  topicBreakdown: Array<{
    topicName: string;
    subjectName: string;
    correct: number;
    total: number;
    attempts: number;
    accuracy: number;
  }>;
  subjectMastery: Array<{
    subjectName: string;
    accuracy: number;
    attempts: number;
    correct: number;
    total: number;
  }>;
  scoreTrend: Array<{
    label: string;
    quizTitle: string;
    accuracy: number;
    score: number;
    total: number;
    date: string;
  }>;
  strengths: Array<{ topicName: string; subjectName: string; accuracy: number }>;
  focusAreas: Array<{ topicName: string; subjectName: string; accuracy: number }>;
  recentAttempts: Array<{
    id: string;
    quizId: string;
    quizTitle: string;
    topicName: string;
    subjectName: string;
    score: number | null;
    total: number;
    submittedAt: string | null;
  }>;
  pointLedger: PointTransaction[];
}

export interface PersonalNote {
  id: string;
  userId: string;
  title: string;
  topicLabel: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  contentText: string;
  hasAttachment?: boolean;
  downloadUrl?: string;
  createdAt: string;
}

export interface AdminReportData {
  summary: {
    totalLearners: number;
    publishedResources: number;
    draftResources: number;
    publishedQuizzes: number;
    submittedAttempts: number;
    averageQuizAccuracy: number;
  };
  learners: Array<
    User & {
      learningBandName: string;
      totalPoints: number;
      quizzesCompleted: number;
    }
  >;
  auditEvents: Array<{
    id: string;
    actorId: string;
    actorName: string;
    action: string;
    targetType: string;
    targetId: string;
    summary: string;
    createdAt: string;
  }>;
}

export interface DailyChallengeInfo {
  dateKey: string;
  quizId: string;
  title: string;
  subjectName: string;
  topicName: string;
  difficulty: DifficultyLevel;
  questionCount: number;
  timeLimitSeconds: number;
  dailyBonusXp: number;
  speedBonusXp: number;
  completedToday: boolean;
  lastAttempt: {
    score: number;
    total: number;
    totalXpAwarded: number;
    submittedAt: string;
  } | null;
}

export interface DailyChallengeStart {
  attemptId: string;
  dateKey: string;
  title: string;
  subjectName: string;
  topicName: string;
  difficulty: DifficultyLevel;
  timeLimitSeconds: number;
  dailyBonusXp: number;
  speedBonusXp: number;
  questions: QuizQuestionPublic[];
}

export interface DailyChallengeSubmitResult {
  attemptId: string;
  dateKey: string;
  title: string;
  subjectName: string;
  score: number;
  total: number;
  elapsedSeconds: number;
  baseXp: number;
  dailyBonusXp: number;
  speedBonusXp: number;
  totalXpAwarded: number;
  coinsAwarded: number;
  alreadyClaimedDailyBonus: boolean;
  totalPoints: number;
  review: QuizReviewItem[];
}

export type AppView =
  | 'home'
  | 'lectures'
  | 'flashcards'
  | 'quizzes'
  | 'games'
  | 'reports'
  | 'notes'
  | 'admin';
