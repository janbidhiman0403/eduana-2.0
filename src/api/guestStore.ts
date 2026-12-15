import type {
  EduGameUserSummary,
  GameCategory,
  PersonalNote,
  PointTransaction,
  ProgressData,
} from '../types';

const STORAGE_KEY = 'eduana_guest_workspace_v1';

interface GuestAttempt {
  id: string;
  quizId: string;
  quizTitle: string;
  topicName: string;
  subjectName: string;
  score: number;
  total: number;
  submittedAt: string;
}

interface GuestEduGameSession {
  id: string;
  gameId: string;
  gameTitle: string;
  category: GameCategory;
  score: number;
  total: number;
  xpAwarded: number;
  coinsAwarded: number;
  submittedAt: string;
}

interface GuestState {
  completedResourceIds: string[];
  attempts: GuestAttempt[];
  pointLedger: PointTransaction[];
  notes: PersonalNote[];
  coins: number;
  eduGameSessions: GuestEduGameSession[];
  unlockedHints: string[];
}

function defaultState(): GuestState {
  return {
    completedResourceIds: [],
    attempts: [],
    pointLedger: [],
    notes: [],
    coins: 40,
    eduGameSessions: [],
    unlockedHints: [],
  };
}

function readState(): GuestState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as Partial<GuestState>;
    return {
      completedResourceIds: Array.isArray(parsed.completedResourceIds)
        ? parsed.completedResourceIds
        : [],
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
      pointLedger: Array.isArray(parsed.pointLedger) ? parsed.pointLedger : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      coins: typeof parsed.coins === 'number' ? parsed.coins : 40,
      eduGameSessions: Array.isArray(parsed.eduGameSessions)
        ? parsed.eduGameSessions
        : [],
      unlockedHints: Array.isArray(parsed.unlockedHints)
        ? parsed.unlockedHints
        : [],
    };
  } catch {
    return defaultState();
  }
}

function writeState(state: GuestState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function getGuestTotalPoints(): number {
  return readState().pointLedger.reduce((sum, tx) => sum + tx.points, 0);
}

export function getGuestCompletedResourceIds(): string[] {
  return readState().completedResourceIds;
}

export function recordGuestResourceComplete(
  resourceId: string,
  title: string
): { awarded: boolean; pointsEarned: number; totalPoints: number } {
  const state = readState();
  const idempotencyKey = `guest:resource_read:${resourceId}`;
  if (state.pointLedger.some((t) => t.idempotencyKey === idempotencyKey)) {
    return {
      awarded: false,
      pointsEarned: 0,
      totalPoints: state.pointLedger.reduce((s, t) => s + t.points, 0),
    };
  }

  if (!state.completedResourceIds.includes(resourceId)) {
    state.completedResourceIds.push(resourceId);
  }

  state.pointLedger.unshift({
    id: `gpt_${Date.now()}`,
    userId: 'guest',
    activityType: 'resource_read',
    referenceId: resourceId,
    description: `Completed lecture: ${title}`,
    points: 15,
    createdAt: new Date().toISOString(),
    idempotencyKey,
  });

  writeState(state);
  return {
    awarded: true,
    pointsEarned: 15,
    totalPoints: state.pointLedger.reduce((s, t) => s + t.points, 0),
  };
}

export function recordGuestQuizAttempt(params: {
  attemptId: string;
  quizId: string;
  quizTitle: string;
  topicName: string;
  subjectName: string;
  score: number;
  total: number;
  pointsAwarded: number;
}): number {
  const state = readState();
  const now = new Date().toISOString();
  state.attempts.unshift({
    id: params.attemptId,
    quizId: params.quizId,
    quizTitle: params.quizTitle,
    topicName: params.topicName,
    subjectName: params.subjectName,
    score: params.score,
    total: params.total,
    submittedAt: now,
  });

  const idempotencyKey = `guest:quiz:${params.attemptId}`;
  if (!state.pointLedger.some((t) => t.idempotencyKey === idempotencyKey)) {
    state.pointLedger.unshift({
      id: `gpt_${Date.now()}`,
      userId: 'guest',
      activityType: 'quiz_complete',
      referenceId: params.attemptId,
      description: `Completed quiz: ${params.quizTitle} (${params.score}/${params.total})`,
      points: params.pointsAwarded,
      createdAt: now,
      idempotencyKey,
    });
  }

  writeState(state);
  return state.pointLedger.reduce((s, t) => s + t.points, 0);
}

export function recordGuestGameComplete(params: {
  gameId: string;
  gameTitle: string;
  score: number;
  total: number;
  sessionKey: string;
}): { awarded: boolean; pointsEarned: number; totalPoints: number } {
  const state = readState();
  const key = `guest:game:${params.gameId}:${params.sessionKey}`;
  if (state.pointLedger.some((t) => t.idempotencyKey === key)) {
    return {
      awarded: false,
      pointsEarned: 0,
      totalPoints: state.pointLedger.reduce((s, t) => s + t.points, 0),
    };
  }
  const earned = 10 + Math.round((params.score / Math.max(1, params.total)) * 15);
  state.pointLedger.unshift({
    id: `gpt_${Date.now()}`,
    userId: 'guest',
    activityType: 'game_complete',
    referenceId: params.gameId,
    description: `Completed practice game: ${params.gameTitle} (${params.score}/${params.total})`,
    points: earned,
    createdAt: new Date().toISOString(),
    idempotencyKey: key,
  });
  writeState(state);
  return {
    awarded: true,
    pointsEarned: earned,
    totalPoints: state.pointLedger.reduce((s, t) => s + t.points, 0),
  };
}

export function getGuestCoins(): number {
  return readState().coins;
}

export function spendGuestCoinsForHint(
  sessionId: string,
  roundId: string
): { ok: boolean; coinsBalance: number } {
  const state = readState();
  const hintKey = `${sessionId}:${roundId}`;
  if (state.unlockedHints.includes(hintKey)) {
    return { ok: true, coinsBalance: state.coins };
  }
  if (state.coins < 10) {
    return { ok: false, coinsBalance: state.coins };
  }
  state.coins -= 10;
  state.unlockedHints.push(hintKey);
  writeState(state);
  return { ok: true, coinsBalance: state.coins };
}

export function recordGuestEduGameResult(params: {
  sessionId: string;
  gameId: string;
  gameTitle: string;
  category: GameCategory;
  score: number;
  total: number;
  xpAwarded: number;
  coinsAwarded: number;
}): { totalPoints: number; coinsBalance: number; improvementBonus: number } {
  const state = readState();
  const key = `guest:edugame:${params.sessionId}`;
  const prevBest = Math.max(
    -1,
    ...state.eduGameSessions
      .filter((s) => s.gameId === params.gameId)
      .map((s) => s.score)
  );
  const improvementBonus = prevBest >= 0 && params.score > prevBest ? 10 : 0;
  const finalXp = params.xpAwarded + improvementBonus;

  if (!state.pointLedger.some((t) => t.idempotencyKey === key)) {
    const now = new Date().toISOString();
    state.eduGameSessions.unshift({
      id: params.sessionId,
      gameId: params.gameId,
      gameTitle: params.gameTitle,
      category: params.category,
      score: params.score,
      total: params.total,
      xpAwarded: finalXp,
      coinsAwarded: params.coinsAwarded,
      submittedAt: now,
    });
    state.coins += params.coinsAwarded;
    state.pointLedger.unshift({
      id: `gpt_${Date.now()}`,
      userId: 'guest',
      activityType: 'game_complete',
      referenceId: params.gameId,
      description: `Completed ${params.gameTitle} (${params.score}/${params.total})`,
      points: finalXp,
      createdAt: now,
      idempotencyKey: key,
    });
    writeState(state);
  }

  return {
    totalPoints: state.pointLedger.reduce((s, t) => s + t.points, 0),
    coinsBalance: state.coins,
    improvementBonus,
  };
}

export function getGuestEduGameSummary(): EduGameUserSummary {
  const state = readState();
  return {
    xp: state.pointLedger.reduce((s, t) => s + t.points, 0),
    coins: state.coins,
    gamesCompleted: state.eduGameSessions.length,
    codingSolved: state.eduGameSessions.filter((s) => s.category === 'Coding Games').length,
    brainSolved: state.eduGameSessions.filter((s) => s.category === 'Brain Games').length,
    recentSessions: state.eduGameSessions.slice(0, 10),
  };
}

export function recordGuestFlashcardSession(params: {
  deckTitle: string;
  reviewedCount: number;
  sessionKey: string;
}): { totalPoints: number; coinsBalance: number; pointsEarned: number } {
  const state = readState();
  const key = `guest:flashcard:${params.sessionKey}`;
  if (state.pointLedger.some((t) => t.idempotencyKey === key)) {
    return {
      totalPoints: state.pointLedger.reduce((s, t) => s + t.points, 0),
      coinsBalance: state.coins,
      pointsEarned: 0,
    };
  }
  const pointsEarned = Math.min(30, 10 + params.reviewedCount * 2);
  state.coins += 10;
  state.pointLedger.unshift({
    id: `gpt_${Date.now()}_fc`,
    userId: 'guest',
    activityType: 'flashcard_review',
    referenceId: params.sessionKey,
    description: `Reviewed ${params.reviewedCount} flashcard(s): ${params.deckTitle}`,
    points: pointsEarned,
    createdAt: new Date().toISOString(),
    idempotencyKey: key,
  });
  writeState(state);
  return {
    totalPoints: state.pointLedger.reduce((s, t) => s + t.points, 0),
    coinsBalance: state.coins,
    pointsEarned,
  };
}

export function getGuestDailyChallengeToday(dateKey: string): {
  completedToday: boolean;
  lastAttempt: {
    score: number;
    total: number;
    totalXpAwarded: number;
    submittedAt: string;
  } | null;
} {
  const state = readState();
  const dailyTx = state.pointLedger.find(
    (t) => t.idempotencyKey === `guest:daily_challenge:${dateKey}`
  );
  if (!dailyTx) return { completedToday: false, lastAttempt: null };
  const match = dailyTx.description.match(/\((\d+)\/(\d+)\)/);
  return {
    completedToday: true,
    lastAttempt: {
      score: match ? Number(match[1]) : 0,
      total: match ? Number(match[2]) : 0,
      totalXpAwarded: dailyTx.points,
      submittedAt: dailyTx.createdAt,
    },
  };
}

export function recordGuestDailyChallengeResult(params: {
  attemptId: string;
  dateKey: string;
  title: string;
  subjectName: string;
  score: number;
  total: number;
  baseXp: number;
  dailyBonusXp: number;
  speedBonusXp: number;
}): {
  alreadyClaimedDailyBonus: boolean;
  dailyBonusXp: number;
  speedBonusXp: number;
  totalXpAwarded: number;
  coinsAwarded: number;
  totalPoints: number;
} {
  const state = readState();
  const dailyKey = `guest:daily_challenge:${params.dateKey}`;
  const alreadyClaimed = state.pointLedger.some(
    (t) => t.idempotencyKey === dailyKey
  );

  const actualDailyBonus = alreadyClaimed ? 0 : params.dailyBonusXp;
  const actualSpeedBonus = alreadyClaimed ? 0 : params.speedBonusXp;
  const totalXpAwarded = alreadyClaimed
    ? 0
    : params.baseXp + actualDailyBonus + actualSpeedBonus;
  const coinsAwarded = alreadyClaimed ? 0 : 10;

  if (!alreadyClaimed) {
    state.coins += coinsAwarded;
    state.pointLedger.unshift({
      id: `gpt_${Date.now()}_dc`,
      userId: 'guest',
      activityType: 'daily_challenge',
      referenceId: params.attemptId,
      description: `Daily Quiz Challenge (${params.subjectName}): ${params.title} (${params.score}/${params.total})`,
      points: totalXpAwarded,
      createdAt: new Date().toISOString(),
      idempotencyKey: dailyKey,
    });
    writeState(state);
  }

  return {
    alreadyClaimedDailyBonus: alreadyClaimed,
    dailyBonusXp: actualDailyBonus,
    speedBonusXp: actualSpeedBonus,
    totalXpAwarded,
    coinsAwarded,
    totalPoints: state.pointLedger.reduce((s, t) => s + t.points, 0),
  };
}

export function getGuestNotes(): PersonalNote[] {
  return readState().notes;
}

export function saveGuestNote(input: {
  id?: string;
  title: string;
  topicLabel: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  contentText: string;
  hasAttachment?: boolean;
  downloadUrl?: string;
}): { note: PersonalNote; pointsAwarded: number; totalPoints: number } {
  const state = readState();
  const now = new Date().toISOString();
  const note: PersonalNote = {
    id: input.id || `gnote_${Date.now()}`,
    userId: 'guest',
    title: input.title,
    topicLabel: input.topicLabel || 'Personal Study',
    fileName: input.fileName || 'study-note.md',
    mimeType: input.mimeType || 'text/markdown',
    sizeBytes: input.sizeBytes,
    contentText: input.contentText,
    hasAttachment: input.hasAttachment,
    downloadUrl: input.downloadUrl,
    createdAt: now,
  };
  state.notes.unshift(note);
  state.pointLedger.unshift({
    id: `gpt_${Date.now()}_n`,
    userId: 'guest',
    activityType: 'note_saved',
    referenceId: note.id,
    description: `Saved personal study note: ${note.title}`,
    points: 10,
    createdAt: now,
    idempotencyKey: `guest:note:${note.id}`,
  });
  writeState(state);
  return {
    note,
    pointsAwarded: 10,
    totalPoints: state.pointLedger.reduce((s, t) => s + t.points, 0),
  };
}

export function deleteGuestNote(noteId: string): void {
  const state = readState();
  state.notes = state.notes.filter((n) => n.id !== noteId);
  writeState(state);
}

export function getGuestQuizStats(quizId: string): {
  bestScore: number | null;
  attemptsCount: number;
} {
  const attempts = readState().attempts.filter((a) => a.quizId === quizId);
  if (attempts.length === 0) return { bestScore: null, attemptsCount: 0 };
  return {
    bestScore: Math.max(...attempts.map((a) => a.score)),
    attemptsCount: attempts.length,
  };
}

export function getGuestProgressReport(): ProgressData {
  const state = readState();
  const topicBucket = new Map<
    string,
    { topicName: string; subjectName: string; correct: number; total: number; attempts: number }
  >();
  const subjectBucket = new Map<
    string,
    { subjectName: string; correct: number; total: number; attempts: number }
  >();

  for (const att of state.attempts) {
    const tKey = att.topicName || 'General';
    const tCurr = topicBucket.get(tKey) || {
      topicName: tKey,
      subjectName: att.subjectName || 'General',
      correct: 0,
      total: 0,
      attempts: 0,
    };
    tCurr.correct += att.score;
    tCurr.total += att.total;
    tCurr.attempts += 1;
    topicBucket.set(tKey, tCurr);

    const sKey = att.subjectName || 'General';
    const sCurr = subjectBucket.get(sKey) || {
      subjectName: sKey,
      correct: 0,
      total: 0,
      attempts: 0,
    };
    sCurr.correct += att.score;
    sCurr.total += att.total;
    sCurr.attempts += 1;
    subjectBucket.set(sKey, sCurr);
  }

  const topicBreakdown = Array.from(topicBucket.values()).map((tb) => ({
    ...tb,
    accuracy: tb.total > 0 ? Math.round((tb.correct / tb.total) * 100) : 0,
  }));

  const subjectMastery = Array.from(subjectBucket.values()).map((sb) => ({
    ...sb,
    accuracy: sb.total > 0 ? Math.round((sb.correct / sb.total) * 100) : 0,
  }));

  const scoreTrend = [...state.attempts].reverse().map((att, idx) => ({
    label: `#${idx + 1}`,
    quizTitle: att.quizTitle,
    accuracy: att.total > 0 ? Math.round((att.score / att.total) * 100) : 0,
    score: att.score,
    total: att.total,
    date: att.submittedAt,
  }));

  const totalCorrect = state.attempts.reduce((s, a) => s + a.score, 0);
  const totalQuestions = state.attempts.reduce((s, a) => s + a.total, 0);

  return {
    totalPoints: state.pointLedger.reduce((s, t) => s + t.points, 0),
    completedQuizzesCount: state.attempts.length,
    completedResourcesCount: state.pointLedger.filter(
      (t) => t.activityType === 'resource_read'
    ).length,
    gamesPlayedCount: state.pointLedger.filter(
      (t) => t.activityType === 'game_complete'
    ).length,
    notesSavedCount: state.pointLedger.filter(
      (t) => t.activityType === 'note_saved'
    ).length,
    overallAccuracy:
      totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0,
    topicBreakdown,
    subjectMastery,
    scoreTrend,
    strengths: topicBreakdown
      .filter((t) => t.accuracy >= 75)
      .map((t) => ({
        topicName: t.topicName,
        subjectName: t.subjectName,
        accuracy: t.accuracy,
      })),
    focusAreas: topicBreakdown
      .filter((t) => t.accuracy < 75)
      .map((t) => ({
        topicName: t.topicName,
        subjectName: t.subjectName,
        accuracy: t.accuracy,
      })),
    recentAttempts: state.attempts,
    pointLedger: state.pointLedger,
  };
}
