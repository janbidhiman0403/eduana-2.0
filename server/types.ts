export type UserRole = 'learner' | 'admin';
export type UserStatus = 'active' | 'suspended';
export type PublicationStatus = 'draft' | 'published' | 'archived';
export type ResourceType = 'note' | 'guide' | 'practice' | 'reference';
export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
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

export interface LevelRecord {
  id: string;
  learningBandId: string;
  name: string;
  description: string;
}

export interface SubjectRecord {
  id: string;
  levelId: string;
  name: string;
}

export interface TopicRecord {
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

export interface ResourceRecord {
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
}

export interface QuizRecord {
  id: string;
  topicId: string;
  title: string;
  difficulty: DifficultyLevel;
  status: PublicationStatus;
  timeLimitMinutes: number;
}

export interface QuestionRecord {
  id: string;
  quizId: string;
  questionText: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface QuizAttemptRecord {
  id: string;
  quizId: string;
  userId: string;
  score: number | null;
  total: number;
  startedAt: string;
  submittedAt: string | null;
}

export interface UserAnswerRecord {
  id: string;
  attemptId: string;
  questionId: string;
  answer: string;
  isCorrect: boolean;
}

export type ActivityType =
  | 'resource_read'
  | 'quiz_complete'
  | 'note_saved'
  | 'game_complete'
  | 'flashcard_review'
  | 'daily_challenge';

export type GameCategory =
  | 'Brain Games'
  | 'Coding Games'
  | 'Learning Games'
  | 'Mathematics'
  | 'Science & GK'
  | 'Creativity & Skills'
  | 'Multiplayer & Adventure'
  | 'Exam Games';

export type EduGameId =
  | 'quiz_arena'
  | 'math_battle'
  | 'word_wizard'
  | 'memory_master'
  | 'logic_detective'
  | 'code_builder'
  | 'bug_hunter'
  | 'predict_output'
  | 'sudoku_challenge'
  | 'picture_logic'
  | 'spot_the_difference'
  | 'maze_runner'
  | 'pattern_master'
  | 'sequence_memory'
  | 'number_ninja'
  | 'fraction_pizza'
  | 'equation_balance'
  | 'math_racer'
  | 'geometry_builder'
  | 'calculation_countdown'
  | 'human_body_explorer'
  | 'space_mission'
  | 'chemistry_lab'
  | 'map_detective'
  | 'eco_hero'
  | 'physics_simulator'
  | 'binary_battle'
  | 'flowchart_builder'
  | 'sql_detective'
  | 'algorithm_race'
  | 'cyber_escape_room'
  | 'robot_commander'
  | 'spelling_bee'
  | 'story_creator'
  | 'budget_boss'
  | 'startup_simulator'
  | 'typing_master'
  | 'grammar_detective'
  | 'edu_escape_room'
  | 'knowledge_battle'
  | 'learning_kingdom'
  | 'treasure_hunt'
  | 'team_mission'
  | 'avatar_academy'
  | 'custom_generated';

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

export interface GameRoundServer {
  id: string;
  kind: EduGameRoundKind;
  prompt: string;
  visualTag?: string;
  codeSnippet?: string;
  options?: string[];
  /** Scrambled code/flowchart blocks shown to learner for code_sequence */
  blocks?: string[];
  /** Correct ordered strings for code_sequence */
  correctSequence?: string[];
  /** Memory card pairs for memory_pairs */
  pairs?: Array<{ id: string; term: string; match: string }>;
  /** Public puzzle/interactive configuration sent safely to client (never contains answer key) */
  config?: Record<string, unknown>;
  /** Exact expected choice or JSON/value target graded strictly on the server */
  correctAnswer: string;
  /** Optional structured answer payload graded strictly on the server */
  serverAnswerData?: unknown;
  hint: string;
  explanation: string;
}

export interface GameSessionRecord {
  id: string;
  gameId: EduGameId;
  gameTitle: string;
  category: GameCategory;
  difficulty: DifficultyLevel;
  userId: string;
  isCustomGenerated: boolean;
  subjectLabel?: string;
  topicLabel?: string;
  rounds: GameRoundServer[];
  startedAt: string;
  submittedAt: string | null;
  score: number | null;
  total: number;
  xpAwarded: number;
  coinsAwarded: number;
  hintsUsedRoundIds: string[];
}

export interface CoinTransactionRecord {
  id: string;
  userId: string;
  delta: number;
  reason: string;
  createdAt: string;
  idempotencyKey: string;
}

export interface PointTransaction {
  id: string;
  userId: string;
  activityType: ActivityType;
  referenceId: string;
  description: string;
  points: number;
  createdAt: string;
  idempotencyKey: string;
}

export interface PersonalNoteRecord {
  id: string;
  userId: string;
  title: string;
  topicLabel: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  contentText: string;
  storedFileKey?: string;
  createdAt: string;
}

export interface AuditEventRecord {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt: string;
}

export interface PasswordResetRecord {
  tokenHash: string;
  userId: string;
  expiresAt: string;
  usedAt: string | null;
}

export interface DailyChallengeAttemptRecord {
  id: string;
  userId: string;
  dateKey: string;
  quizId: string;
  quizTitle: string;
  subjectName: string;
  questionIds: string[];
  timeLimitSeconds: number;
  startedAt: string;
  submittedAt: string | null;
  score: number | null;
  total: number;
  totalXpAwarded: number;
}

export interface EduAnaDatabase {
  users: UserRecord[];
  profiles: LearnerProfile[];
  learningBands: LearningBand[];
  levels: LevelRecord[];
  subjects: SubjectRecord[];
  topics: TopicRecord[];
  resources: ResourceRecord[];
  quizzes: QuizRecord[];
  questions: QuestionRecord[];
  quizAttempts: QuizAttemptRecord[];
  userAnswers: UserAnswerRecord[];
  pointTransactions: PointTransaction[];
  personalNotes: PersonalNoteRecord[];
  auditEvents: AuditEventRecord[];
  passwordResets: PasswordResetRecord[];
  gameSessions: GameSessionRecord[];
  coinTransactions: CoinTransactionRecord[];
  dailyChallengeAttempts: DailyChallengeAttemptRecord[];
}
