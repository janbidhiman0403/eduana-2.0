import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import http from 'http';
import multer from 'multer';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  extractTokenFromRequest,
  hashPassword,
  hashResetToken,
  rateLimitAuth,
  SESSION_COOKIE_NAME,
  signSessionToken,
  toPublicUser,
  verifyPassword,
  verifySessionToken,
} from './server/auth.ts';
import {
  awardCoinsOnce,
  awardPointsOnce,
  getDb,
  getUserCoins,
  getUserTotalPoints,
  saveDb,
} from './server/db.ts';
import {
  EDU_GAMES_CATALOG,
  generateCustomPracticeRounds,
  gradeGameSubmission,
  sanitizeRoundsForClient,
} from './server/gamesEngine.ts';
import {
  attachMultiplayerWs,
  getOpenMultiplayerRooms,
} from './server/multiplayerWs.ts';
import { generateGroundedStudyNote } from './server/studyHelper.ts';
import type {
  DifficultyLevel,
  GameCategory,
  PublicationStatus,
  ResourceType,
  UserRecord,
} from './server/types.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);

interface AuthenticatedRequest extends Request {
  currentUser?: UserRecord;
}

function attachCurrentUser(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  const token = extractTokenFromRequest(req);
  if (!token) {
    next();
    return;
  }
  const payload = verifySessionToken(token);
  if (!payload) {
    next();
    return;
  }
  const db = getDb();
  const user = db.users.find((u) => u.id === payload.sub && u.status === 'active');
  if (user) {
    req.currentUser = user;
  }
  next();
}

function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.currentUser) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  next();
}

function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.currentUser) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  if (req.currentUser.role !== 'admin') {
    res.status(403).json({ error: 'Administrator permission is required for this action.' });
    return;
  }
  next();
}

function setSessionCookie(res: Response, token: string): void {
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 1000 * 60 * 60 * 24 * 7,
    path: '/',
  });
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '10mb' }));
  app.use(attachCurrentUser);

  // ---------------------------------------------------------------------------
  // Authentication & Recovery Routes (FR-01, FR-02)
  // ---------------------------------------------------------------------------

  app.post('/api/auth/register', rateLimitAuth(15, 60_000), (req: AuthenticatedRequest, res: Response) => {
    const { name, email, password, learningBandId, levelId } = req.body ?? {};
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const rawPassword = typeof password === 'string' ? password : '';

    if (cleanName.length < 2 || cleanName.length > 80) {
      res.status(400).json({ error: 'Please enter your full name (2–80 characters).' });
      return;
    }
    if (!isValidEmail(cleanEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (rawPassword.length < 8 || rawPassword.length > 128) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }

    const db = getDb();
    if (db.users.some((u) => u.email === cleanEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const selectedBand =
      db.learningBands.find((b) => b.id === learningBandId) || db.learningBands[2];
    const selectedLevel =
      db.levels.find(
        (l) => l.id === levelId && l.learningBandId === selectedBand.id
      ) ||
      db.levels.find((l) => l.learningBandId === selectedBand.id) ||
      db.levels[0];

    const newUser: UserRecord = {
      id: `usr_${crypto.randomUUID().slice(0, 10)}`,
      name: cleanName,
      email: cleanEmail,
      passwordHash: hashPassword(rawPassword),
      role: 'learner',
      status: 'active',
      createdAt: new Date().toISOString(),
    };

    db.users.push(newUser);
    db.profiles.push({
      userId: newUser.id,
      learningBandId: selectedBand.id,
      levelId: selectedLevel.id,
      preferredLanguage: 'English',
      studyGoal: 'Build steady weekly mastery',
    });
    saveDb(db);

    const token = signSessionToken(newUser);
    setSessionCookie(res, token);
    res.status(201).json({
      user: toPublicUser(newUser),
      profile: db.profiles.find((p) => p.userId === newUser.id),
      totalPoints: 0,
    });
  });

  app.post('/api/auth/login', rateLimitAuth(20, 60_000), (req: Request, res: Response) => {
    const { email, password } = req.body ?? {};
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const rawPassword = typeof password === 'string' ? password : '';

    if (!cleanEmail || !rawPassword) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const db = getDb();
    const user = db.users.find((u) => u.email === cleanEmail);
    if (!user || !verifyPassword(rawPassword, user.passwordHash)) {
      res.status(401).json({ error: 'Incorrect email or password.' });
      return;
    }
    if (user.status !== 'active') {
      res.status(403).json({ error: 'This account is currently suspended.' });
      return;
    }

    const token = signSessionToken(user);
    setSessionCookie(res, token);
    const profile = db.profiles.find((p) => p.userId === user.id) || null;
    res.json({
      user: toPublicUser(user),
      profile,
      totalPoints: getUserTotalPoints(db, user.id),
    });
  });

  app.post('/api/auth/logout', (_req: Request, res: Response) => {
    res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
    res.json({ ok: true });
  });

  app.post('/api/auth/forgot-password', rateLimitAuth(10, 60_000), (req: Request, res: Response) => {
    const { email } = req.body ?? {};
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!isValidEmail(cleanEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    const db = getDb();
    const user = db.users.find((u) => u.email === cleanEmail && u.status === 'active');
    if (!user) {
      // Avoid enumerating users; confirm generic acceptance
      res.json({
        message: 'If an account matches that email, a reset verification code has been issued.',
      });
      return;
    }

    const rawCode = crypto.randomBytes(4).toString('hex').toUpperCase();
    db.passwordResets.push({
      tokenHash: hashResetToken(rawCode),
      userId: user.id,
      expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
      usedAt: null,
    });
    saveDb(db);

    // Local preview mode returns the verification code directly since no external SMTP server is configured
    res.json({
      message: 'Verification code generated for local account recovery (expires in 15 minutes).',
      verificationCode: rawCode,
    });
  });

  app.post('/api/auth/reset-password', rateLimitAuth(10, 60_000), (req: Request, res: Response) => {
    const { email, code, newPassword } = req.body ?? {};
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanCode = typeof code === 'string' ? code.trim().toUpperCase() : '';
    const cleanPass = typeof newPassword === 'string' ? newPassword : '';

    if (!cleanEmail || !cleanCode || cleanPass.length < 8) {
      res.status(400).json({
        error: 'Provide your email, verification code, and a new password of at least 8 characters.',
      });
      return;
    }

    const db = getDb();
    const user = db.users.find((u) => u.email === cleanEmail);
    if (!user) {
      res.status(400).json({ error: 'Invalid or expired verification code.' });
      return;
    }

    const codeHash = hashResetToken(cleanCode);
    const resetRecord = db.passwordResets.find(
      (r) =>
        r.userId === user.id &&
        r.tokenHash === codeHash &&
        !r.usedAt &&
        new Date(r.expiresAt).getTime() > Date.now()
    );

    if (!resetRecord) {
      res.status(400).json({ error: 'Invalid or expired verification code.' });
      return;
    }

    user.passwordHash = hashPassword(cleanPass);
    resetRecord.usedAt = new Date().toISOString();
    saveDb(db);
    res.json({ ok: true, message: 'Your password has been updated. You can now sign in.' });
  });

  // ---------------------------------------------------------------------------
  // Profile & Learning Hierarchy Routes (FR-03)
  // ---------------------------------------------------------------------------

  app.get('/api/me', (req: AuthenticatedRequest, res: Response) => {
    if (!req.currentUser) {
      res.json({ user: null, profile: null, totalPoints: 0 });
      return;
    }
    const db = getDb();
    const profile = db.profiles.find((p) => p.userId === req.currentUser!.id) || null;
    res.json({
      user: toPublicUser(req.currentUser),
      profile,
      totalPoints: getUserTotalPoints(db, req.currentUser.id),
    });
  });

  app.patch('/api/me/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const { name, learningBandId, levelId, preferredLanguage, studyGoal } = req.body ?? {};
    const db = getDb();
    const user = db.users.find((u) => u.id === req.currentUser!.id)!;
    let profile = db.profiles.find((p) => p.userId === user.id);

    if (!profile) {
      profile = {
        userId: user.id,
        learningBandId: db.learningBands[0].id,
        levelId: db.levels[0].id,
        preferredLanguage: 'English',
        studyGoal: '',
      };
      db.profiles.push(profile);
    }

    if (typeof name === 'string') {
      const trimmed = name.trim();
      if (trimmed.length < 2 || trimmed.length > 80) {
        res.status(400).json({ error: 'Name must be between 2 and 80 characters.' });
        return;
      }
      user.name = trimmed;
    }

    if (typeof learningBandId === 'string') {
      const band = db.learningBands.find((b) => b.id === learningBandId);
      if (!band) {
        res.status(400).json({ error: 'Selected learning band does not exist.' });
        return;
      }
      profile.learningBandId = band.id;
      const matchingLevel =
        db.levels.find((l) => l.id === levelId && l.learningBandId === band.id) ||
        db.levels.find((l) => l.learningBandId === band.id);
      if (matchingLevel) {
        profile.levelId = matchingLevel.id;
      }
    } else if (typeof levelId === 'string') {
      const level = db.levels.find((l) => l.id === levelId);
      if (!level) {
        res.status(400).json({ error: 'Selected level does not exist.' });
        return;
      }
      profile.levelId = level.id;
      profile.learningBandId = level.learningBandId;
    }

    if (typeof preferredLanguage === 'string' && preferredLanguage.trim()) {
      profile.preferredLanguage = preferredLanguage.trim().slice(0, 40);
    }
    if (typeof studyGoal === 'string') {
      profile.studyGoal = studyGoal.trim().slice(0, 160);
    }

    saveDb(db);
    res.json({
      user: toPublicUser(user),
      profile,
      totalPoints: getUserTotalPoints(db, user.id),
    });
  });

  app.get('/api/learning-bands', (_req: Request, res: Response) => {
    const db = getDb();
    res.json({
      learningBands: [...db.learningBands].sort((a, b) => a.displayOrder - b.displayOrder),
      levels: db.levels,
      subjects: db.subjects,
      topics: db.topics,
    });
  });

  // ---------------------------------------------------------------------------
  // Published Resources & Completion (FR-04, FR-08)
  // ---------------------------------------------------------------------------

  app.get('/api/resources', (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const { bandId, levelId, subjectId, topicId, type, q } = req.query;
    const page = Math.max(1, Number(req.query.page || 1));
    const pageSize = Math.min(50, Math.max(1, Number(req.query.pageSize || 24)));

    const topicMap = new Map(db.topics.map((t) => [t.id, t]));
    const subjectMap = new Map(db.subjects.map((s) => [s.id, s]));
    const levelMap = new Map(db.levels.map((l) => [l.id, l]));
    const bandMap = new Map(db.learningBands.map((b) => [b.id, b]));

    const enriched = db.resources
      .filter((r) => r.status === 'published')
      .map((r) => {
        const topic = topicMap.get(r.topicId);
        const subject = topic ? subjectMap.get(topic.subjectId) : undefined;
        const level = subject ? levelMap.get(subject.levelId) : undefined;
        const band = level ? bandMap.get(level.learningBandId) : undefined;
        return {
          ...r,
          topicName: topic?.name || 'General',
          subjectId: subject?.id || '',
          subjectName: subject?.name || 'General',
          levelId: level?.id || '',
          levelName: level?.name || '',
          learningBandId: band?.id || '',
          learningBandName: band?.name || '',
        };
      })
      .filter((item) => {
        if (typeof bandId === 'string' && bandId && item.learningBandId !== bandId) return false;
        if (typeof levelId === 'string' && levelId && item.levelId !== levelId) return false;
        if (typeof subjectId === 'string' && subjectId && item.subjectId !== subjectId) return false;
        if (typeof topicId === 'string' && topicId && item.topicId !== topicId) return false;
        if (typeof type === 'string' && type && item.resourceType !== type) return false;
        if (typeof q === 'string' && q.trim()) {
          const needle = q.trim().toLowerCase();
          const haystack = `${item.title} ${item.summary} ${item.subjectName} ${item.topicName}`.toLowerCase();
          if (!haystack.includes(needle)) return false;
        }
        return true;
      });

    const total = enriched.length;
    const start = (page - 1) * pageSize;
    const items = enriched.slice(start, start + pageSize);

    const completedIds = req.currentUser
      ? db.pointTransactions
          .filter(
            (t) =>
              t.userId === req.currentUser!.id && t.activityType === 'resource_read'
          )
          .map((t) => t.referenceId)
      : [];

    res.json({ items, total, page, pageSize, completedIds });
  });

  app.get('/api/resources/:id', (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const resource = db.resources.find((r) => r.id === req.params.id);
    if (!resource) {
      res.status(404).json({ error: 'Learning resource not found.' });
      return;
    }
    if (resource.status !== 'published' && req.currentUser?.role !== 'admin') {
      res.status(403).json({ error: 'This resource is not published.' });
      return;
    }
    const topic = db.topics.find((t) => t.id === resource.topicId);
    const subject = topic ? db.subjects.find((s) => s.id === topic.subjectId) : undefined;
    const level = subject ? db.levels.find((l) => l.id === subject.levelId) : undefined;
    const band = level ? db.learningBands.find((b) => b.id === level.learningBandId) : undefined;

    res.json({
      ...resource,
      topicName: topic?.name || '',
      subjectName: subject?.name || '',
      levelName: level?.name || '',
      learningBandName: band?.name || '',
    });
  });

  app.post('/api/resources/:id/complete', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const resource = db.resources.find(
      (r) => r.id === req.params.id && r.status === 'published'
    );
    if (!resource) {
      res.status(404).json({ error: 'Published resource not found.' });
      return;
    }

    const result = awardPointsOnce(db, {
      userId: req.currentUser!.id,
      activityType: 'resource_read',
      referenceId: resource.id,
      description: `Completed study guide: ${resource.title}`,
      points: 15,
      idempotencyKey: `resource_read:${req.currentUser!.id}:${resource.id}`,
    });

    res.json({
      awarded: result.awarded,
      pointsEarned: result.awarded ? result.transaction.points : 0,
      totalPoints: getUserTotalPoints(db, req.currentUser!.id),
    });
  });

  // ---------------------------------------------------------------------------
  // Quizzes & Attempts (FR-06, FR-07, FR-08)
  // ---------------------------------------------------------------------------

  app.get('/api/quizzes', (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const { bandId, levelId, subjectId, topicId } = req.query;

    const topicMap = new Map(db.topics.map((t) => [t.id, t]));
    const subjectMap = new Map(db.subjects.map((s) => [s.id, s]));
    const levelMap = new Map(db.levels.map((l) => [l.id, l]));
    const bandMap = new Map(db.learningBands.map((b) => [b.id, b]));

    const items = db.quizzes
      .filter((q) => q.status === 'published')
      .map((q) => {
        const topic = topicMap.get(q.topicId);
        const subject = topic ? subjectMap.get(topic.subjectId) : undefined;
        const level = subject ? levelMap.get(subject.levelId) : undefined;
        const band = level ? bandMap.get(level.learningBandId) : undefined;
        const questionCount = db.questions.filter((qn) => qn.quizId === q.id).length;
        const userAttempts = req.currentUser
          ? db.quizAttempts.filter(
              (a) =>
                a.quizId === q.id &&
                a.userId === req.currentUser!.id &&
                a.submittedAt !== null
            )
          : [];
        const bestScore =
          userAttempts.length > 0
            ? Math.max(...userAttempts.map((a) => a.score || 0))
            : null;
        return {
          ...q,
          questionCount,
          topicName: topic?.name || '',
          subjectId: subject?.id || '',
          subjectName: subject?.name || '',
          levelId: level?.id || '',
          levelName: level?.name || '',
          learningBandId: band?.id || '',
          learningBandName: band?.name || '',
          bestScore,
          attemptsCount: userAttempts.length,
        };
      })
      .filter((item) => {
        if (typeof bandId === 'string' && bandId && item.learningBandId !== bandId) return false;
        if (typeof levelId === 'string' && levelId && item.levelId !== levelId) return false;
        if (typeof subjectId === 'string' && subjectId && item.subjectId !== subjectId) return false;
        if (typeof topicId === 'string' && topicId && item.topicId !== topicId) return false;
        return item.questionCount > 0;
      });

    res.json({ items });
  });

  app.post('/api/quizzes/:id/attempts', (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const quiz = db.quizzes.find((q) => q.id === req.params.id && q.status === 'published');
    if (!quiz) {
      res.status(404).json({ error: 'Quiz not found or not currently published.' });
      return;
    }

    const questions = db.questions.filter((qn) => qn.quizId === quiz.id);
    if (questions.length === 0) {
      res.status(400).json({ error: 'This quiz has no questions yet.' });
      return;
    }

    const attempt = {
      id: `att_${crypto.randomUUID().slice(0, 10)}`,
      quizId: quiz.id,
      userId: req.currentUser ? req.currentUser.id : 'guest_session',
      score: null,
      total: questions.length,
      startedAt: new Date().toISOString(),
      submittedAt: null,
    };

    db.quizAttempts.push(attempt);
    saveDb(db);

    const safeQuestions = questions.map((qn) => ({
      id: qn.id,
      questionText: qn.questionText,
      options: qn.options,
    }));

    res.status(201).json({
      attemptId: attempt.id,
      quiz,
      questions: safeQuestions,
    });
  });

  app.post('/api/attempts/:id/submit', (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const attempt = db.quizAttempts.find((a) => a.id === req.params.id);
    if (!attempt) {
      res.status(404).json({ error: 'Quiz attempt not found.' });
      return;
    }
    if (attempt.userId !== 'guest_session' && attempt.userId !== req.currentUser?.id) {
      res.status(403).json({ error: 'You do not have permission to submit this attempt.' });
      return;
    }
    if (attempt.submittedAt) {
      res.status(409).json({ error: 'This quiz attempt has already been submitted.' });
      return;
    }

    const { answers } = req.body ?? {};
    if (!answers || typeof answers !== 'object') {
      res.status(400).json({ error: 'Answers payload is required.' });
      return;
    }

    const quiz = db.quizzes.find((q) => q.id === attempt.quizId)!;
    const questions = db.questions.filter((qn) => qn.quizId === attempt.quizId);

    let score = 0;
    const review = questions.map((qn) => {
      const submitted = typeof answers[qn.id] === 'string' ? answers[qn.id] : '';
      const isCorrect = submitted === qn.correctAnswer;
      if (isCorrect) score += 1;
      db.userAnswers.push({
        id: `ans_${crypto.randomUUID().slice(0, 10)}`,
        attemptId: attempt.id,
        questionId: qn.id,
        answer: submitted,
        isCorrect,
      });
      return {
        questionId: qn.id,
        questionText: qn.questionText,
        selectedAnswer: submitted,
        correctAnswer: qn.correctAnswer,
        isCorrect,
        explanation: qn.explanation,
      };
    });

    attempt.score = score;
    attempt.total = questions.length;
    attempt.submittedAt = new Date().toISOString();
    saveDb(db);

    const earnedPoints = 20 + score * 5;
    let pointsAwarded = earnedPoints;
    let totalPoints = earnedPoints;

    if (req.currentUser) {
      const ledgerResult = awardPointsOnce(db, {
        userId: req.currentUser.id,
        activityType: 'quiz_complete',
        referenceId: attempt.id,
        description: `Completed quiz: ${quiz.title} (${score}/${questions.length})`,
        points: earnedPoints,
        idempotencyKey: `quiz_complete:${attempt.id}`,
      });
      pointsAwarded = ledgerResult.awarded ? ledgerResult.transaction.points : 0;
      totalPoints = getUserTotalPoints(db, req.currentUser.id);
    }

    res.json({
      attemptId: attempt.id,
      quizTitle: quiz.title,
      score,
      total: questions.length,
      pointsAwarded,
      totalPoints,
      review,
    });
  });

  // ---------------------------------------------------------------------------
  // Daily Quiz Challenge – Timed Challenge with Bonus XP Rewards
  // ---------------------------------------------------------------------------

  const selectDailyChallenge = (
    db: ReturnType<typeof getDb>,
    dateKey: string,
    bandId: string
  ) => {
    const topicMap = new Map(db.topics.map((t) => [t.id, t]));
    const subjectMap = new Map(db.subjects.map((s) => [s.id, s]));
    const levelMap = new Map(db.levels.map((l) => [l.id, l]));

    const published = db.quizzes
      .filter((q) => q.status === 'published')
      .map((q) => {
        const topic = topicMap.get(q.topicId);
        const subject = topic ? subjectMap.get(topic.subjectId) : undefined;
        const level = subject ? levelMap.get(subject.levelId) : undefined;
        const questions = db.questions.filter((qn) => qn.quizId === q.id);
        return {
          quiz: q,
          topicName: topic?.name || 'General',
          subjectName: subject?.name || 'General Study',
          learningBandId: level?.learningBandId || '',
          questions,
        };
      })
      .filter((entry) => entry.questions.length > 0);

    if (published.length === 0) return null;

    const bandMatches = bandId
      ? published.filter((entry) => entry.learningBandId === bandId)
      : [];
    const pool = bandMatches.length > 0 ? bandMatches : published;

    let hash = 0;
    for (let i = 0; i < dateKey.length; i++) {
      hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
    }
    const chosen = pool[hash % pool.length];
    const selectedQuestions = chosen.questions.slice(0, 4);
    const timeLimitSeconds = Math.max(60, selectedQuestions.length * 30);

    return {
      quiz: chosen.quiz,
      topicName: chosen.topicName,
      subjectName: chosen.subjectName,
      questions: selectedQuestions,
      timeLimitSeconds,
    };
  };

  app.get('/api/daily-challenge', (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const dateKey =
      typeof req.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
        ? req.query.date
        : new Date().toISOString().slice(0, 10);
    const bandId = typeof req.query.bandId === 'string' ? req.query.bandId : '';

    const chosen = selectDailyChallenge(db, dateKey, bandId);
    if (!chosen) {
      res.status(404).json({ error: 'No published quizzes are available for today.' });
      return;
    }

    const userCompleted = req.currentUser
      ? db.dailyChallengeAttempts
          .filter(
            (a) =>
              a.userId === req.currentUser!.id &&
              a.dateKey === dateKey &&
              a.submittedAt !== null
          )
          .sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''))
      : [];

    const latest = userCompleted[0] || null;

    res.json({
      dateKey,
      quizId: chosen.quiz.id,
      title: chosen.quiz.title,
      subjectName: chosen.subjectName,
      topicName: chosen.topicName,
      difficulty: chosen.quiz.difficulty,
      questionCount: chosen.questions.length,
      timeLimitSeconds: chosen.timeLimitSeconds,
      dailyBonusXp: 25,
      speedBonusXp: 15,
      completedToday: Boolean(latest),
      lastAttempt: latest
        ? {
            score: latest.score ?? 0,
            total: latest.total,
            totalXpAwarded: latest.totalXpAwarded,
            submittedAt: latest.submittedAt!,
          }
        : null,
    });
  });

  app.post('/api/daily-challenge/start', (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const { dateKey: rawDate, bandId: rawBand } = req.body ?? {};
    const dateKey =
      typeof rawDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
        ? rawDate
        : new Date().toISOString().slice(0, 10);
    const bandId = typeof rawBand === 'string' ? rawBand : '';

    const chosen = selectDailyChallenge(db, dateKey, bandId);
    if (!chosen) {
      res.status(404).json({ error: 'No published quizzes are available for today.' });
      return;
    }

    const attempt = {
      id: `dca_${crypto.randomUUID().slice(0, 10)}`,
      userId: req.currentUser ? req.currentUser.id : 'guest_session',
      dateKey,
      quizId: chosen.quiz.id,
      quizTitle: chosen.quiz.title,
      subjectName: chosen.subjectName,
      questionIds: chosen.questions.map((q) => q.id),
      timeLimitSeconds: chosen.timeLimitSeconds,
      startedAt: new Date().toISOString(),
      submittedAt: null,
      score: null,
      total: chosen.questions.length,
      totalXpAwarded: 0,
    };

    db.dailyChallengeAttempts.push(attempt);
    saveDb(db);

    res.status(201).json({
      attemptId: attempt.id,
      dateKey,
      title: chosen.quiz.title,
      subjectName: chosen.subjectName,
      topicName: chosen.topicName,
      difficulty: chosen.quiz.difficulty,
      timeLimitSeconds: chosen.timeLimitSeconds,
      dailyBonusXp: 25,
      speedBonusXp: 15,
      questions: chosen.questions.map((qn) => ({
        id: qn.id,
        questionText: qn.questionText,
        options: qn.options,
      })),
    });
  });

  app.post('/api/daily-challenge/:id/submit', (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const attempt = db.dailyChallengeAttempts.find((a) => a.id === req.params.id);
    if (!attempt) {
      res.status(404).json({ error: 'Daily challenge session not found.' });
      return;
    }
    if (attempt.userId !== 'guest_session' && attempt.userId !== req.currentUser?.id) {
      res.status(403).json({ error: 'You cannot submit another learner’s daily challenge.' });
      return;
    }
    if (attempt.submittedAt !== null) {
      res.status(409).json({ error: 'This daily challenge attempt has already been graded.' });
      return;
    }

    const answers = req.body?.answers;
    if (!answers || typeof answers !== 'object') {
      res.status(400).json({ error: 'Answers payload is required.' });
      return;
    }

    const questions = attempt.questionIds
      .map((qId) => db.questions.find((q) => q.id === qId))
      .filter((q): q is NonNullable<typeof q> => Boolean(q));

    let score = 0;
    const review = questions.map((qn) => {
      const submitted = typeof answers[qn.id] === 'string' ? answers[qn.id] : '';
      const isCorrect = submitted === qn.correctAnswer;
      if (isCorrect) score += 1;
      return {
        questionId: qn.id,
        questionText: qn.questionText,
        selectedAnswer: submitted,
        correctAnswer: qn.correctAnswer,
        isCorrect,
        explanation: qn.explanation,
      };
    });

    const submittedIso = new Date().toISOString();
    const elapsedSeconds = Math.max(
      1,
      Math.round((new Date(submittedIso).getTime() - new Date(attempt.startedAt).getTime()) / 1000)
    );

    const baseXp = 10 + score * 5;
    const dailyBonusXp = score > 0 ? 25 : 10;
    const speedThreshold = Math.floor(attempt.timeLimitSeconds * 0.75);
    const speedBonusXp =
      elapsedSeconds <= speedThreshold && score >= Math.ceil(questions.length / 2) ? 15 : 0;

    let actualDailyBonus = dailyBonusXp;
    let actualSpeedBonus = speedBonusXp;
    let totalXpAwarded = baseXp + actualDailyBonus + actualSpeedBonus;
    let coinsAwarded = 10;
    let alreadyClaimedDailyBonus = false;
    let totalPoints = totalXpAwarded;

    if (req.currentUser) {
      const uid = req.currentUser.id;
      const dailyKey = `daily_challenge:${uid}:${attempt.dateKey}`;
      const existingDaily = db.pointTransactions.some((t) => t.idempotencyKey === dailyKey);
      if (existingDaily) {
        alreadyClaimedDailyBonus = true;
        actualDailyBonus = 0;
        actualSpeedBonus = 0;
        totalXpAwarded = 0;
        coinsAwarded = 0;
      } else {
        awardPointsOnce(db, {
          userId: uid,
          activityType: 'daily_challenge',
          referenceId: attempt.id,
          description: `Daily Quiz Challenge (${attempt.subjectName}): ${attempt.quizTitle} (${score}/${questions.length})`,
          points: totalXpAwarded,
          idempotencyKey: dailyKey,
        });
        awardCoinsOnce(db, {
          userId: uid,
          delta: coinsAwarded,
          reason: `Daily Quiz Challenge reward (${attempt.dateKey})`,
          idempotencyKey: `daily_challenge_coins:${uid}:${attempt.dateKey}`,
        });
      }
      totalPoints = getUserTotalPoints(db, uid);
    }

    attempt.score = score;
    attempt.total = questions.length;
    attempt.submittedAt = submittedIso;
    attempt.totalXpAwarded = totalXpAwarded;
    saveDb(db);

    res.json({
      attemptId: attempt.id,
      dateKey: attempt.dateKey,
      title: attempt.quizTitle,
      subjectName: attempt.subjectName,
      score,
      total: questions.length,
      elapsedSeconds,
      baseXp,
      dailyBonusXp: actualDailyBonus,
      speedBonusXp: actualSpeedBonus,
      totalXpAwarded,
      coinsAwarded,
      alreadyClaimedDailyBonus,
      totalPoints,
      review,
    });
  });

  // ---------------------------------------------------------------------------
  // EduGames – Server-Validated Games, Custom Generator, Coins & Leaderboard
  // ---------------------------------------------------------------------------

  app.get('/api/edugames/catalog', (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const games = EDU_GAMES_CATALOG.map(({ rounds, ...meta }) => ({
      ...meta,
      roundCount: rounds.length,
    }));

    const leaderboard = db.users
      .filter((u) => u.status === 'active')
      .map((u) => {
        const xp = getUserTotalPoints(db, u.id);
        const gamesCompleted = db.pointTransactions.filter(
          (t) => t.userId === u.id && t.activityType === 'game_complete'
        ).length;
        const level = Math.max(1, Math.floor(xp / 100) + 1);
        return {
          userId: u.id,
          name: u.name,
          xp,
          level,
          gamesCompleted,
        };
      })
      .sort((a, b) => b.xp - a.xp)
      .slice(0, 10);

    let userSummary: {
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
    } | null = null;

    if (req.currentUser) {
      const uid = req.currentUser.id;
      const completed = db.gameSessions
        .filter((s) => s.userId === uid && s.submittedAt !== null)
        .sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''));

      userSummary = {
        xp: getUserTotalPoints(db, uid),
        coins: getUserCoins(db, uid),
        gamesCompleted:
          completed.length +
          db.pointTransactions.filter(
            (t) =>
              t.userId === uid &&
              t.activityType === 'game_complete' &&
              !t.idempotencyKey.startsWith('edugame:')
          ).length,
        codingSolved: completed.filter((s) => s.category === 'Coding Games').length,
        brainSolved: completed.filter((s) => s.category === 'Brain Games').length,
        recentSessions: completed.slice(0, 10).map((s) => ({
          id: s.id,
          gameId: s.gameId,
          gameTitle: s.gameTitle,
          category: s.category,
          score: s.score || 0,
          total: s.total,
          xpAwarded: s.xpAwarded,
          coinsAwarded: s.coinsAwarded,
          submittedAt: s.submittedAt!,
        })),
      };
    }

    res.json({ games, leaderboard, userSummary });
  });

  app.get('/api/edugames/rooms', (req: Request, res: Response) => {
    const mode = req.query.mode === 'coop' ? 'coop' : req.query.mode === 'battle' ? 'battle' : undefined;
    res.json({ rooms: getOpenMultiplayerRooms(mode) });
  });

  app.post('/api/edugames/:gameId/start', (req: AuthenticatedRequest, res: Response) => {
    const game = EDU_GAMES_CATALOG.find((g) => g.id === req.params.gameId);
    if (!game) {
      res.status(404).json({ error: 'Requested game could not be found.' });
      return;
    }

    const db = getDb();
    const session = {
      id: `gs_${crypto.randomUUID().slice(0, 12)}`,
      gameId: game.id,
      gameTitle: game.title,
      category: game.category,
      difficulty: game.difficulty,
      userId: req.currentUser?.id || 'guest_session',
      isCustomGenerated: false,
      rounds: game.rounds,
      startedAt: new Date().toISOString(),
      submittedAt: null,
      score: null,
      total: game.rounds.length,
      xpAwarded: 0,
      coinsAwarded: 0,
      hintsUsedRoundIds: [],
    };
    db.gameSessions.push(session);
    saveDb(db);

    res.status(201).json({
      sessionId: session.id,
      game: {
        id: game.id,
        title: game.title,
        category: game.category,
        difficulty: game.difficulty,
        stageLabel: game.stageLabel,
        timedSeconds: game.timedSeconds,
      },
      rounds: sanitizeRoundsForClient(game.rounds),
    });
  });

  app.post(
    '/api/edugames/generate',
    rateLimitAuth(15, 60_000),
    async (req: AuthenticatedRequest, res: Response) => {
      const { subject, topic, difficulty, gameType } = req.body ?? {};
      const cleanSubject = typeof subject === 'string' ? subject.trim().slice(0, 80) : '';
      const cleanTopic = typeof topic === 'string' ? topic.trim().slice(0, 120) : '';
      const cleanDifficulty: DifficultyLevel =
        difficulty === 'Beginner' || difficulty === 'Intermediate' || difficulty === 'Advanced'
          ? difficulty
          : 'Intermediate';
      const validTypes = new Set([
        'predict_output',
        'bug_hunter',
        'logic_detective',
        'quiz_arena',
      ]);
      const cleanType = validTypes.has(gameType)
        ? (gameType as 'predict_output' | 'bug_hunter' | 'logic_detective' | 'quiz_arena')
        : 'predict_output';

      if (cleanSubject.length < 2 || cleanTopic.length < 2) {
        res.status(400).json({
          error: 'Please enter both a subject and a topic to generate custom practice challenges.',
        });
        return;
      }

      try {
        const rounds = await generateCustomPracticeRounds({
          subject: cleanSubject,
          topic: cleanTopic,
          difficulty: cleanDifficulty,
          gameType: cleanType,
        });

        const categoryMap: Record<string, GameCategory> = {
          predict_output: 'Coding Games',
          bug_hunter: 'Coding Games',
          logic_detective: 'Brain Games',
          quiz_arena: 'Learning Games',
        };
        const titleMap: Record<string, string> = {
          predict_output: 'Predict the Output',
          bug_hunter: 'Bug Hunter',
          logic_detective: 'Logic Detective',
          quiz_arena: 'Quiz Arena',
        };

        const db = getDb();
        const session = {
          id: `gs_${crypto.randomUUID().slice(0, 12)}`,
          gameId: 'custom_generated' as const,
          gameTitle: `${titleMap[cleanType]}: ${cleanTopic}`,
          category: categoryMap[cleanType],
          difficulty: cleanDifficulty,
          userId: req.currentUser?.id || 'guest_session',
          isCustomGenerated: true,
          subjectLabel: cleanSubject,
          topicLabel: cleanTopic,
          rounds,
          startedAt: new Date().toISOString(),
          submittedAt: null,
          score: null,
          total: rounds.length,
          xpAwarded: 0,
          coinsAwarded: 0,
          hintsUsedRoundIds: [],
        };
        db.gameSessions.push(session);
        saveDb(db);

        res.status(201).json({
          sessionId: session.id,
          game: {
            id: 'custom_generated',
            title: session.gameTitle,
            category: session.category,
            difficulty: cleanDifficulty,
            stageLabel: `${cleanSubject} · ${cleanTopic}`,
            timedSeconds: 180,
          },
          rounds: sanitizeRoundsForClient(rounds),
        });
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to generate custom challenges right now.';
        res.status(503).json({ error: msg });
      }
    }
  );

  app.post(
    '/api/edugames/sessions/:sessionId/hint',
    (req: AuthenticatedRequest, res: Response) => {
      const db = getDb();
      const session = db.gameSessions.find((s) => s.id === req.params.sessionId);
      if (!session) {
        res.status(404).json({ error: 'Game session not found.' });
        return;
      }
      if (
        session.userId !== 'guest_session' &&
        session.userId !== req.currentUser?.id
      ) {
        res.status(403).json({ error: 'You cannot access another learner’s game session.' });
        return;
      }

      const roundId = typeof req.body?.roundId === 'string' ? req.body.roundId : '';
      const round = session.rounds.find((r) => r.id === roundId);
      if (!round) {
        res.status(400).json({ error: 'Round not found in this session.' });
        return;
      }

      let coinsBalance = 0;
      const alreadyUnlocked = session.hintsUsedRoundIds.includes(round.id);

      if (req.currentUser) {
        const balance = getUserCoins(db, req.currentUser.id);
        if (!alreadyUnlocked) {
          if (balance < 10) {
            res.status(400).json({ error: 'You need at least 10 coins to unlock a hint.' });
            return;
          }
          const coinRes = awardCoinsOnce(db, {
            userId: req.currentUser.id,
            delta: -10,
            reason: `Unlocked hint in ${session.gameTitle}`,
            idempotencyKey: `hint:${session.id}:${round.id}`,
          });
          coinsBalance = coinRes.balance;
          session.hintsUsedRoundIds.push(round.id);
          saveDb(db);
        } else {
          coinsBalance = balance;
        }
      } else if (!alreadyUnlocked) {
        session.hintsUsedRoundIds.push(round.id);
        saveDb(db);
      }

      res.json({
        roundId: round.id,
        hint: round.hint,
        alreadyUnlocked,
        coinsBalance,
      });
    }
  );

  app.post(
    '/api/edugames/sessions/:sessionId/submit',
    (req: AuthenticatedRequest, res: Response) => {
      const db = getDb();
      const session = db.gameSessions.find((s) => s.id === req.params.sessionId);
      if (!session) {
        res.status(404).json({ error: 'Game session not found.' });
        return;
      }
      if (
        session.userId !== 'guest_session' &&
        session.userId !== req.currentUser?.id
      ) {
        res.status(403).json({ error: 'You cannot submit another learner’s game session.' });
        return;
      }
      if (session.submittedAt !== null) {
        res.status(400).json({ error: 'This game session has already been graded.' });
        return;
      }

      const answers = req.body?.answers;
      if (!answers || typeof answers !== 'object') {
        res.status(400).json({ error: 'Answers payload is required.' });
        return;
      }

      const graded = gradeGameSubmission(session.rounds, answers, session.difficulty);
      const prevBest = req.currentUser
        ? Math.max(
            -1,
            ...db.gameSessions
              .filter(
                (s) =>
                  s.userId === req.currentUser!.id &&
                  s.gameId === session.gameId &&
                  s.submittedAt !== null
              )
              .map((s) => s.score ?? -1)
          )
        : -1;

      const improvementBonus =
        prevBest >= 0 && graded.score > prevBest ? 10 : 0;
      const xpEarned = 15 + graded.score * 6 + improvementBonus;
      const coinsEarned = 8 + graded.score * 4;

      session.score = graded.score;
      session.total = graded.total;
      session.submittedAt = new Date().toISOString();
      session.xpAwarded = xpEarned;
      session.coinsAwarded = coinsEarned;
      saveDb(db);

      let totalPoints = xpEarned;
      let coinsBalance = coinsEarned;

      if (req.currentUser) {
        awardPointsOnce(db, {
          userId: req.currentUser.id,
          activityType: 'game_complete',
          referenceId: session.gameId,
          description: `Completed ${session.gameTitle} (${graded.score}/${graded.total})`,
          points: xpEarned,
          idempotencyKey: `edugame:${session.id}`,
        });
        const coinRes = awardCoinsOnce(db, {
          userId: req.currentUser.id,
          delta: coinsEarned,
          reason: `Completed ${session.gameTitle}`,
          idempotencyKey: `edugame_coins:${session.id}`,
        });
        totalPoints = getUserTotalPoints(db, req.currentUser.id);
        coinsBalance = coinRes.balance;
      }

      res.json({
        sessionId: session.id,
        gameId: session.gameId,
        gameTitle: session.gameTitle,
        category: session.category,
        score: graded.score,
        total: graded.total,
        xpAwarded: xpEarned,
        coinsAwarded: coinsEarned,
        improvementBonus,
        recommendedNextDifficulty: graded.recommendedNextDifficulty,
        totalPoints,
        coinsBalance,
        review: graded.review,
      });
    }
  );

  app.post('/api/games/complete', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const { gameId, gameTitle, score, total, sessionKey } = req.body ?? {};
    const cleanId = typeof gameId === 'string' ? gameId.trim() : '';
    const cleanTitle = typeof gameTitle === 'string' ? gameTitle.trim() : '';
    const cleanSession = typeof sessionKey === 'string' ? sessionKey.trim() : '';
    const numScore = Math.max(0, Math.min(100, Number(score) || 0));
    const numTotal = Math.max(1, Math.min(100, Number(total) || 1));

    if (!cleanId || !cleanTitle || !cleanSession) {
      res.status(400).json({ error: 'Game session metadata is required.' });
      return;
    }

    const db = getDb();
    const earnedPoints = 10 + Math.round((numScore / numTotal) * 15);
    const result = awardPointsOnce(db, {
      userId: req.currentUser!.id,
      activityType: 'game_complete',
      referenceId: cleanId,
      description: `Completed practice game: ${cleanTitle} (${numScore}/${numTotal})`,
      points: earnedPoints,
      idempotencyKey: `game_complete:${req.currentUser!.id}:${cleanId}:${cleanSession}`,
    });

    res.json({
      awarded: result.awarded,
      pointsEarned: result.awarded ? result.transaction.points : 0,
      totalPoints: getUserTotalPoints(db, req.currentUser!.id),
    });
  });

  // ---------------------------------------------------------------------------
  // Flashcard Spaced Repetition Session Reward
  // ---------------------------------------------------------------------------

  app.post('/api/flashcards/complete', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const { deckTitle, reviewedCount, sessionKey } = req.body ?? {};
    const cleanTitle = typeof deckTitle === 'string' ? deckTitle.trim() : 'Flashcard Review';
    const cleanKey = typeof sessionKey === 'string' ? sessionKey.trim() : '';
    const count = Math.max(1, Math.min(100, Number(reviewedCount) || 1));
    if (!cleanKey) {
      res.status(400).json({ error: 'Flashcard session key is required.' });
      return;
    }
    const db = getDb();
    const xp = Math.min(30, 10 + count * 2);
    const ptRes = awardPointsOnce(db, {
      userId: req.currentUser!.id,
      activityType: 'flashcard_review',
      referenceId: cleanKey,
      description: `Reviewed ${count} flashcard(s): ${cleanTitle}`,
      points: xp,
      idempotencyKey: `flashcard:${req.currentUser!.id}:${cleanKey}`,
    });
    const coinRes = awardCoinsOnce(db, {
      userId: req.currentUser!.id,
      delta: 10,
      reason: `Spaced repetition session: ${cleanTitle}`,
      idempotencyKey: `flashcard_coins:${req.currentUser!.id}:${cleanKey}`,
    });
    res.json({
      awarded: ptRes.awarded,
      pointsEarned: ptRes.awarded ? ptRes.transaction.points : 0,
      totalPoints: getUserTotalPoints(db, req.currentUser!.id),
      coinsBalance: coinRes.balance,
    });
  });

  // ---------------------------------------------------------------------------
  // Progress Dashboard & Report Analysis (FR-07, FR-08, FR-09)
  // ---------------------------------------------------------------------------

  app.get('/api/me/progress', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const userId = req.currentUser!.id;

    const attempts = db.quizAttempts
      .filter((a) => a.userId === userId && a.submittedAt !== null)
      .sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''))
      .map((a) => {
        const quiz = db.quizzes.find((q) => q.id === a.quizId);
        const topic = quiz ? db.topics.find((t) => t.id === quiz.topicId) : undefined;
        const subject = topic ? db.subjects.find((s) => s.id === topic.subjectId) : undefined;
        return {
          ...a,
          quizTitle: quiz?.title || 'Quiz',
          topicName: topic?.name || '',
          subjectName: subject?.name || '',
        };
      });

    // Aggregate topic & subject accuracy
    const topicBucket = new Map<
      string,
      { topicName: string; subjectName: string; correct: number; total: number; attempts: number }
    >();
    const subjectBucket = new Map<
      string,
      { subjectName: string; correct: number; total: number; attempts: number }
    >();

    for (const att of attempts) {
      const key = att.topicName || 'General';
      const curr = topicBucket.get(key) || {
        topicName: key,
        subjectName: att.subjectName || 'General',
        correct: 0,
        total: 0,
        attempts: 0,
      };
      curr.correct += att.score || 0;
      curr.total += att.total;
      curr.attempts += 1;
      topicBucket.set(key, curr);

      const subKey = att.subjectName || 'General';
      const subCurr = subjectBucket.get(subKey) || {
        subjectName: subKey,
        correct: 0,
        total: 0,
        attempts: 0,
      };
      subCurr.correct += att.score || 0;
      subCurr.total += att.total;
      subCurr.attempts += 1;
      subjectBucket.set(subKey, subCurr);
    }

    const topicBreakdown = Array.from(topicBucket.values()).map((tb) => ({
      ...tb,
      accuracy: tb.total > 0 ? Math.round((tb.correct / tb.total) * 100) : 0,
    }));

    const subjectMastery = Array.from(subjectBucket.values()).map((sb) => ({
      ...sb,
      accuracy: sb.total > 0 ? Math.round((sb.correct / sb.total) * 100) : 0,
    }));

    const scoreTrend = [...attempts]
      .reverse()
      .map((att, idx) => ({
        label: `#${idx + 1}`,
        quizTitle: att.quizTitle,
        accuracy: att.total > 0 ? Math.round(((att.score || 0) / att.total) * 100) : 0,
        score: att.score || 0,
        total: att.total,
        date: att.submittedAt || att.startedAt,
      }));

    const strengths = topicBreakdown
      .filter((t) => t.accuracy >= 75)
      .map((t) => ({ topicName: t.topicName, subjectName: t.subjectName, accuracy: t.accuracy }));
    const focusAreas = topicBreakdown
      .filter((t) => t.accuracy < 75)
      .map((t) => ({ topicName: t.topicName, subjectName: t.subjectName, accuracy: t.accuracy }));

    const transactions = db.pointTransactions
      .filter((t) => t.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const completedResourcesCount = transactions.filter(
      (t) => t.activityType === 'resource_read'
    ).length;
    const gamesPlayedCount = transactions.filter(
      (t) => t.activityType === 'game_complete'
    ).length;
    const notesSavedCount = transactions.filter(
      (t) => t.activityType === 'note_saved'
    ).length;

    const totalCorrect = attempts.reduce((sum, a) => sum + (a.score || 0), 0);
    const totalQuestions = attempts.reduce((sum, a) => sum + a.total, 0);

    res.json({
      totalPoints: getUserTotalPoints(db, userId),
      completedQuizzesCount: attempts.length,
      completedResourcesCount,
      gamesPlayedCount,
      notesSavedCount,
      overallAccuracy: totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0,
      topicBreakdown,
      subjectMastery,
      scoreTrend,
      strengths,
      focusAreas,
      recentAttempts: attempts,
      pointLedger: transactions,
    });
  });

  // ---------------------------------------------------------------------------
  // Personal Notes & Safe File Upload (FR-10)
  // ---------------------------------------------------------------------------

  const ALLOWED_NOTE_TYPES = new Set([
    'text/plain',
    'text/markdown',
    'application/pdf',
  ]);
  const ALLOWED_NOTE_EXTENSIONS = new Set(['.txt', '.md', '.pdf']);
  const MAX_NOTE_SIZE = 1000 * 1024 * 1024; // 1000 MB
  const NOTES_UPLOAD_DIR = path.resolve(process.cwd(), '.data', 'note-uploads');
  fs.mkdirSync(NOTES_UPLOAD_DIR, { recursive: true });

  const noteUploadStorage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      fs.mkdirSync(NOTES_UPLOAD_DIR, { recursive: true });
      cb(null, NOTES_UPLOAD_DIR);
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      const safeExt = ALLOWED_NOTE_EXTENSIONS.has(ext) ? ext : '.bin';
      cb(null, `${crypto.randomUUID()}${safeExt}`);
    },
  });

  const noteUploadMiddleware = multer({
    storage: noteUploadStorage,
    limits: { fileSize: MAX_NOTE_SIZE },
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      if (!ALLOWED_NOTE_EXTENSIONS.has(ext)) {
        cb(new Error('Unsupported file format. Only .txt, .md, and .pdf files are accepted.'));
        return;
      }
      cb(null, true);
    },
  });

  function formatNoteForClient(note: ReturnType<typeof getDb>['personalNotes'][number]) {
    const { storedFileKey, ...publicFields } = note;
    return {
      ...publicFields,
      hasAttachment: Boolean(storedFileKey),
      downloadUrl: storedFileKey ? `/api/notes/${encodeURIComponent(note.id)}/file` : undefined,
    };
  }

  app.get('/api/me/notes', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const notes = db.personalNotes
      .filter((n) => n.userId === req.currentUser!.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(formatNoteForClient);
    res.json({ items: notes });
  });

  app.post('/api/notes/upload', (req: AuthenticatedRequest, res: Response) => {
    noteUploadMiddleware.single('file')(req, res, (uploadErr: unknown) => {
      if (uploadErr) {
        if (uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_SIZE') {
          res.status(400).json({
            error: 'File exceeds the 1000 MB limit for personal study notes.',
          });
          return;
        }
        const message =
          uploadErr instanceof Error ? uploadErr.message : 'Unable to process uploaded file.';
        res.status(400).json({ error: message });
        return;
      }

      const uploadedFile = req.file;
      const cleanupUploadedFile = () => {
        if (uploadedFile && fs.existsSync(uploadedFile.path)) {
          try {
            fs.unlinkSync(uploadedFile.path);
          } catch {
            // ignore cleanup errors
          }
        }
      };

      const { title, topicLabel, contentText } = req.body ?? {};
      const fallbackTitle = uploadedFile
        ? path.basename(uploadedFile.originalname, path.extname(uploadedFile.originalname))
        : '';
      const cleanTitle =
        typeof title === 'string' && title.trim() ? title.trim() : fallbackTitle.trim();
      const cleanTopic =
        typeof topicLabel === 'string' && topicLabel.trim()
          ? topicLabel.trim().slice(0, 80)
          : 'Personal Study';

      if (cleanTitle.length < 2 || cleanTitle.length > 120) {
        cleanupUploadedFile();
        res.status(400).json({ error: 'Note title must be between 2 and 120 characters.' });
        return;
      }

      let cleanContent = typeof contentText === 'string' ? contentText.trim() : '';
      const ext = uploadedFile
        ? path.extname(uploadedFile.originalname || '').toLowerCase()
        : '';

      if (!cleanContent && uploadedFile) {
        if (ext === '.txt' || ext === '.md') {
          try {
            const fd = fs.openSync(uploadedFile.path, 'r');
            const previewBuf = Buffer.alloc(16384);
            const bytesRead = fs.readSync(fd, previewBuf, 0, previewBuf.length, 0);
            fs.closeSync(fd);
            cleanContent = previewBuf.subarray(0, bytesRead).toString('utf8').trim();
          } catch {
            cleanContent = `Attached study file: ${path.basename(uploadedFile.originalname)}`;
          }
        } else {
          const mb = (uploadedFile.size / (1024 * 1024)).toFixed(2);
          cleanContent = `Attached PDF reference: ${path.basename(uploadedFile.originalname)} (${mb} MB).`;
        }
      }

      if (!cleanContent) {
        cleanupUploadedFile();
        res.status(400).json({ error: 'Please include note text or attach a supported file.' });
        return;
      }
      if (cleanContent.length > 200000) {
        cleanContent = cleanContent.slice(0, 200000);
      }

      const resolvedMime = uploadedFile
        ? ext === '.pdf'
          ? 'application/pdf'
          : ext === '.md'
            ? 'text/markdown'
            : 'text/plain'
        : 'text/plain';

      const db = getDb();
      const note = {
        id: `note_${crypto.randomUUID().slice(0, 10)}`,
        userId: req.currentUser ? req.currentUser.id : 'guest_session',
        title: cleanTitle,
        topicLabel: cleanTopic,
        fileName: uploadedFile
          ? path.basename(uploadedFile.originalname).slice(0, 120)
          : 'study-note.md',
        mimeType: resolvedMime,
        sizeBytes: uploadedFile ? uploadedFile.size : Buffer.byteLength(cleanContent, 'utf8'),
        contentText: cleanContent,
        storedFileKey: uploadedFile ? uploadedFile.filename : undefined,
        createdAt: new Date().toISOString(),
      };

      db.personalNotes.push(note);
      saveDb(db);

      let pointsAwarded = 10;
      let totalPoints = 10;
      if (req.currentUser) {
        const ledger = awardPointsOnce(db, {
          userId: req.currentUser.id,
          activityType: 'note_saved',
          referenceId: note.id,
          description: `Saved personal study note: ${note.title}`,
          points: 10,
          idempotencyKey: `note_saved:${note.id}`,
        });
        pointsAwarded = ledger.awarded ? ledger.transaction.points : 0;
        totalPoints = getUserTotalPoints(db, req.currentUser.id);
      }

      res.status(201).json({
        note: formatNoteForClient(note),
        pointsAwarded,
        totalPoints,
      });
    });
  });

  app.get('/api/notes/:id/file', (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const note = db.personalNotes.find((n) => n.id === req.params.id);
    if (!note || !note.storedFileKey) {
      res.status(404).json({ error: 'Uploaded file not found.' });
      return;
    }
    if (
      note.userId !== 'guest_session' &&
      note.userId !== req.currentUser?.id &&
      req.currentUser?.role !== 'admin'
    ) {
      res.status(403).json({ error: 'You do not have permission to download this file.' });
      return;
    }

    const safeFileName = path.basename(note.storedFileKey);
    const fullPath = path.join(NOTES_UPLOAD_DIR, safeFileName);
    if (!fs.existsSync(fullPath)) {
      res.status(404).json({ error: 'Uploaded file is no longer available on disk.' });
      return;
    }
    res.download(fullPath, note.fileName);
  });

  app.post('/api/me/notes', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const { title, topicLabel, fileName, mimeType, sizeBytes, contentText } = req.body ?? {};

    const cleanTitle = typeof title === 'string' ? title.trim() : '';
    const cleanTopic = typeof topicLabel === 'string' ? topicLabel.trim() : 'Personal Study';
    const cleanFileName =
      typeof fileName === 'string' && fileName.trim()
        ? path.basename(fileName.trim()).slice(0, 120)
        : 'study-note.txt';
    const cleanMime = typeof mimeType === 'string' ? mimeType.trim() : 'text/plain';
    const numericSize = typeof sizeBytes === 'number' ? sizeBytes : 0;
    const cleanContent = typeof contentText === 'string' ? contentText.trim() : '';

    if (cleanTitle.length < 2 || cleanTitle.length > 120) {
      res.status(400).json({ error: 'Note title must be between 2 and 120 characters.' });
      return;
    }
    if (!ALLOWED_NOTE_TYPES.has(cleanMime)) {
      res.status(400).json({
        error: 'Unsupported file format. Only .txt, .md, and .pdf files are accepted.',
      });
      return;
    }
    if (numericSize > MAX_NOTE_SIZE) {
      res.status(400).json({ error: 'File exceeds the 1000 MB limit for personal study notes.' });
      return;
    }
    if (!cleanContent || cleanContent.length > 200000) {
      res.status(400).json({
        error: 'Note text must be non-empty and under 200,000 characters.',
      });
      return;
    }

    const db = getDb();
    const note = {
      id: `note_${crypto.randomUUID().slice(0, 10)}`,
      userId: req.currentUser!.id,
      title: cleanTitle,
      topicLabel: cleanTopic || 'Personal Study',
      fileName: cleanFileName,
      mimeType: cleanMime,
      sizeBytes: numericSize || Buffer.byteLength(cleanContent, 'utf8'),
      contentText: cleanContent,
      createdAt: new Date().toISOString(),
    };

    db.personalNotes.push(note);
    saveDb(db);

    const ledger = awardPointsOnce(db, {
      userId: req.currentUser!.id,
      activityType: 'note_saved',
      referenceId: note.id,
      description: `Saved personal study note: ${note.title}`,
      points: 10,
      idempotencyKey: `note_saved:${note.id}`,
    });

    res.status(201).json({
      note: formatNoteForClient(note),
      pointsAwarded: ledger.awarded ? ledger.transaction.points : 0,
      totalPoints: getUserTotalPoints(db, req.currentUser!.id),
    });
  });

  app.delete('/api/notes/:id', (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const idx = db.personalNotes.findIndex((n) => n.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Note not found.' });
      return;
    }
    const target = db.personalNotes[idx];
    if (target.userId !== 'guest_session' && target.userId !== req.currentUser?.id) {
      res.status(403).json({ error: 'You can only delete your own personal notes.' });
      return;
    }
    if (target.storedFileKey) {
      const fullPath = path.join(NOTES_UPLOAD_DIR, path.basename(target.storedFileKey));
      if (fs.existsSync(fullPath)) {
        try {
          fs.unlinkSync(fullPath);
        } catch {
          // ignore cleanup errors
        }
      }
    }
    db.personalNotes.splice(idx, 1);
    saveDb(db);
    res.json({ ok: true });
  });

  app.delete('/api/me/notes/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const idx = db.personalNotes.findIndex((n) => n.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Note not found.' });
      return;
    }
    const target = db.personalNotes[idx];
    if (target.userId !== req.currentUser!.id) {
      res.status(403).json({ error: 'You can only delete your own personal notes.' });
      return;
    }
    if (target.storedFileKey) {
      const fullPath = path.join(NOTES_UPLOAD_DIR, path.basename(target.storedFileKey));
      if (fs.existsSync(fullPath)) {
        try {
          fs.unlinkSync(fullPath);
        } catch {
          // ignore cleanup errors
        }
      }
    }
    db.personalNotes.splice(idx, 1);
    saveDb(db);
    res.json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // Grounded Study Explanation & Summary (FR-11, Section 13)
  // ---------------------------------------------------------------------------

  app.post('/api/study-help', rateLimitAuth(20, 60_000), async (req: AuthenticatedRequest, res: Response) => {
    const { resourceId, mode, question } = req.body ?? {};
    const cleanMode = mode === 'summarize' ? 'summarize' : 'explain';
    const cleanQuestion = typeof question === 'string' ? question.trim().slice(0, 400) : '';

    if (cleanMode === 'explain' && cleanQuestion.length < 3) {
      res.status(400).json({ error: 'Please write a short question about this lesson.' });
      return;
    }

    const db = getDb();
    const resource = db.resources.find(
      (r) => r.id === resourceId && r.status === 'published'
    );
    if (!resource) {
      res.status(404).json({ error: 'Published lesson not found.' });
      return;
    }

    const topic = db.topics.find((t) => t.id === resource.topicId);
    const subject = topic ? db.subjects.find((s) => s.id === topic.subjectId) : undefined;
    const level = subject ? db.levels.find((l) => l.id === subject.levelId) : undefined;
    const band = level ? db.learningBands.find((b) => b.id === level.learningBandId) : undefined;

    try {
      const answer = await generateGroundedStudyNote({
        mode: cleanMode,
        resourceTitle: resource.title,
        topicName: topic?.name || 'Study Topic',
        bandName: band?.name || 'School',
        resourceContent: resource.content,
        question: cleanQuestion,
      });

      res.json({
        answer,
        sourceTitle: resource.title,
        cautionNote:
          'This explanation is based on the lesson above. Double-check key formulas and dates against your course material.',
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to prepare study explanation right now.';
      res.status(502).json({ error: message });
    }
  });

  // ---------------------------------------------------------------------------
  // Administrator Content & Report Routes (FR-05, Section 12)
  // ---------------------------------------------------------------------------

  app.get('/api/admin/resources', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const topicMap = new Map(db.topics.map((t) => [t.id, t]));
    const subjectMap = new Map(db.subjects.map((s) => [s.id, s]));
    const items = db.resources.map((r) => {
      const topic = topicMap.get(r.topicId);
      const subject = topic ? subjectMap.get(topic.subjectId) : undefined;
      return {
        ...r,
        topicName: topic?.name || '',
        subjectName: subject?.name || '',
      };
    });
    res.json({ items });
  });

  app.post('/api/admin/resources', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const {
      topicId,
      title,
      resourceType,
      summary,
      content,
      difficulty,
      language,
      readMinutes,
      source,
      status,
    } = req.body ?? {};

    const db = getDb();
    const topic = db.topics.find((t) => t.id === topicId);
    if (!topic) {
      res.status(400).json({ error: 'Please select a valid topic.' });
      return;
    }

    const cleanTitle = typeof title === 'string' ? title.trim() : '';
    const cleanSummary = typeof summary === 'string' ? summary.trim() : '';
    const cleanContent = typeof content === 'string' ? content.trim() : '';

    if (cleanTitle.length < 3 || cleanContent.length < 20) {
      res.status(400).json({ error: 'Title and full lesson content are required.' });
      return;
    }

    const validTypes: ResourceType[] = ['note', 'guide', 'practice', 'reference'];
    const validDiffs: DifficultyLevel[] = ['Beginner', 'Intermediate', 'Advanced'];
    const validStatuses: PublicationStatus[] = ['draft', 'published', 'archived'];

    const newResource = {
      id: `res_${crypto.randomUUID().slice(0, 10)}`,
      topicId: topic.id,
      title: cleanTitle.slice(0, 140),
      resourceType: validTypes.includes(resourceType) ? resourceType : 'guide',
      summary: (cleanSummary || cleanContent.slice(0, 140)).slice(0, 220),
      content: cleanContent.slice(0, 20000),
      difficulty: validDiffs.includes(difficulty) ? difficulty : 'Intermediate',
      language: typeof language === 'string' && language.trim() ? language.trim() : 'English',
      readMinutes: Math.max(1, Math.min(60, Number(readMinutes) || 5)),
      source:
        typeof source === 'string' && source.trim()
          ? source.trim().slice(0, 80)
          : 'EduAna Editorial Desk',
      status: validStatuses.includes(status) ? status : 'draft',
      createdBy: req.currentUser!.id,
      updatedAt: new Date().toISOString(),
    };

    db.resources.unshift(newResource);
    db.auditEvents.unshift({
      id: `aud_${crypto.randomUUID().slice(0, 10)}`,
      actorId: req.currentUser!.id,
      actorName: req.currentUser!.name,
      action: 'CREATE_RESOURCE',
      targetType: 'resource',
      targetId: newResource.id,
      summary: `Created "${newResource.title}" (${newResource.status})`,
      createdAt: new Date().toISOString(),
    });
    saveDb(db);

    res.status(201).json({ resource: newResource });
  });

  app.patch('/api/admin/resources/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const resource = db.resources.find((r) => r.id === req.params.id);
    if (!resource) {
      res.status(404).json({ error: 'Resource not found.' });
      return;
    }

    const { title, summary, content, status, difficulty, resourceType } = req.body ?? {};
    const validStatuses: PublicationStatus[] = ['draft', 'published', 'archived'];
    const validDiffs: DifficultyLevel[] = ['Beginner', 'Intermediate', 'Advanced'];
    const validTypes: ResourceType[] = ['note', 'guide', 'practice', 'reference'];

    if (typeof title === 'string' && title.trim().length >= 3) {
      resource.title = title.trim().slice(0, 140);
    }
    if (typeof summary === 'string' && summary.trim()) {
      resource.summary = summary.trim().slice(0, 220);
    }
    if (typeof content === 'string' && content.trim().length >= 20) {
      resource.content = content.trim().slice(0, 20000);
    }
    if (validStatuses.includes(status)) {
      resource.status = status;
    }
    if (validDiffs.includes(difficulty)) {
      resource.difficulty = difficulty;
    }
    if (validTypes.includes(resourceType)) {
      resource.resourceType = resourceType;
    }
    resource.updatedAt = new Date().toISOString();

    db.auditEvents.unshift({
      id: `aud_${crypto.randomUUID().slice(0, 10)}`,
      actorId: req.currentUser!.id,
      actorName: req.currentUser!.name,
      action: 'UPDATE_RESOURCE',
      targetType: 'resource',
      targetId: resource.id,
      summary: `Updated "${resource.title}" (${resource.status})`,
      createdAt: new Date().toISOString(),
    });
    saveDb(db);

    res.json({ resource });
  });

  app.get('/api/admin/quizzes', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const topicMap = new Map(db.topics.map((t) => [t.id, t]));
    const items = db.quizzes.map((q) => ({
      ...q,
      topicName: topicMap.get(q.topicId)?.name || '',
      questionCount: db.questions.filter((qn) => qn.quizId === q.id).length,
    }));
    res.json({ items });
  });

  app.post('/api/admin/quizzes', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const { topicId, title, difficulty, status, timeLimitMinutes, questions } = req.body ?? {};
    const db = getDb();
    const topic = db.topics.find((t) => t.id === topicId);
    if (!topic) {
      res.status(400).json({ error: 'Select a valid topic for the quiz.' });
      return;
    }
    const cleanTitle = typeof title === 'string' ? title.trim() : '';
    if (cleanTitle.length < 3) {
      res.status(400).json({ error: 'Quiz title is required.' });
      return;
    }
    if (!Array.isArray(questions) || questions.length === 0) {
      res.status(400).json({ error: 'Add at least one question with answer choices.' });
      return;
    }

    const validDiffs: DifficultyLevel[] = ['Beginner', 'Intermediate', 'Advanced'];
    const validStatuses: PublicationStatus[] = ['draft', 'published', 'archived'];

    const quizId = `quiz_${crypto.randomUUID().slice(0, 10)}`;
    const newQuiz = {
      id: quizId,
      topicId: topic.id,
      title: cleanTitle.slice(0, 140),
      difficulty: validDiffs.includes(difficulty) ? difficulty : 'Intermediate',
      status: validStatuses.includes(status) ? status : 'published',
      timeLimitMinutes: Math.max(3, Math.min(60, Number(timeLimitMinutes) || 10)),
    };

    for (const qn of questions) {
      const qText = typeof qn.questionText === 'string' ? qn.questionText.trim() : '';
      const opts = Array.isArray(qn.options)
        ? qn.options.map((o: unknown) => String(o).trim()).filter(Boolean)
        : [];
      const correct = typeof qn.correctAnswer === 'string' ? qn.correctAnswer.trim() : '';
      const expl = typeof qn.explanation === 'string' ? qn.explanation.trim() : '';

      if (qText.length < 5 || opts.length < 2 || !opts.includes(correct)) {
        res.status(400).json({
          error: 'Each question needs text, at least two choices, and a matching correct answer.',
        });
        return;
      }

      db.questions.push({
        id: `q_${crypto.randomUUID().slice(0, 10)}`,
        quizId,
        questionText: qText,
        options: opts,
        correctAnswer: correct,
        explanation: expl || 'Review the corresponding topic guide for full steps.',
      });
    }

    db.quizzes.unshift(newQuiz);
    db.auditEvents.unshift({
      id: `aud_${crypto.randomUUID().slice(0, 10)}`,
      actorId: req.currentUser!.id,
      actorName: req.currentUser!.name,
      action: 'CREATE_QUIZ',
      targetType: 'quiz',
      targetId: newQuiz.id,
      summary: `Created quiz "${newQuiz.title}" with ${questions.length} question(s)`,
      createdAt: new Date().toISOString(),
    });
    saveDb(db);

    res.status(201).json({ quiz: newQuiz });
  });

  app.patch('/api/admin/quizzes/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const quiz = db.quizzes.find((q) => q.id === req.params.id);
    if (!quiz) {
      res.status(404).json({ error: 'Quiz not found.' });
      return;
    }
    const { status } = req.body ?? {};
    const validStatuses: PublicationStatus[] = ['draft', 'published', 'archived'];
    if (validStatuses.includes(status)) {
      quiz.status = status;
    }
    db.auditEvents.unshift({
      id: `aud_${crypto.randomUUID().slice(0, 10)}`,
      actorId: req.currentUser!.id,
      actorName: req.currentUser!.name,
      action: 'UPDATE_QUIZ_STATUS',
      targetType: 'quiz',
      targetId: quiz.id,
      summary: `Set "${quiz.title}" status to ${quiz.status}`,
      createdAt: new Date().toISOString(),
    });
    saveDb(db);
    res.json({ quiz });
  });

  app.post('/api/admin/taxonomy', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const { kind, parentId, name, description } = req.body ?? {};
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanDesc = typeof description === 'string' ? description.trim() : '';
    if (cleanName.length < 2) {
      res.status(400).json({ error: 'Please enter a valid name.' });
      return;
    }
    const db = getDb();

    if (kind === 'subject') {
      if (!db.levels.some((l) => l.id === parentId)) {
        res.status(400).json({ error: 'Select a valid level.' });
        return;
      }
      const subject = {
        id: `sub_${crypto.randomUUID().slice(0, 8)}`,
        levelId: parentId,
        name: cleanName.slice(0, 80),
      };
      db.subjects.push(subject);
      db.auditEvents.unshift({
        id: `aud_${crypto.randomUUID().slice(0, 10)}`,
        actorId: req.currentUser!.id,
        actorName: req.currentUser!.name,
        action: 'CREATE_SUBJECT',
        targetType: 'subject',
        targetId: subject.id,
        summary: `Added subject "${subject.name}"`,
        createdAt: new Date().toISOString(),
      });
      saveDb(db);
      res.status(201).json({ item: subject });
      return;
    }

    if (kind === 'topic') {
      if (!db.subjects.some((s) => s.id === parentId)) {
        res.status(400).json({ error: 'Select a valid subject.' });
        return;
      }
      const topic = {
        id: `top_${crypto.randomUUID().slice(0, 8)}`,
        subjectId: parentId,
        name: cleanName.slice(0, 80),
        description: cleanDesc.slice(0, 180) || 'Curriculum topic',
      };
      db.topics.push(topic);
      db.auditEvents.unshift({
        id: `aud_${crypto.randomUUID().slice(0, 10)}`,
        actorId: req.currentUser!.id,
        actorName: req.currentUser!.name,
        action: 'CREATE_TOPIC',
        targetType: 'topic',
        targetId: topic.id,
        summary: `Added topic "${topic.name}"`,
        createdAt: new Date().toISOString(),
      });
      saveDb(db);
      res.status(201).json({ item: topic });
      return;
    }

    res.status(400).json({ error: 'Unsupported taxonomy type.' });
  });

  app.get('/api/admin/reports', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const learners = db.users.filter((u) => u.role === 'learner');
    const submittedAttempts = db.quizAttempts.filter((a) => a.submittedAt !== null);
    const totalScore = submittedAttempts.reduce((acc, a) => acc + (a.score || 0), 0);
    const totalQuestions = submittedAttempts.reduce((acc, a) => acc + a.total, 0);

    res.json({
      summary: {
        totalLearners: learners.length,
        publishedResources: db.resources.filter((r) => r.status === 'published').length,
        draftResources: db.resources.filter((r) => r.status === 'draft').length,
        publishedQuizzes: db.quizzes.filter((q) => q.status === 'published').length,
        submittedAttempts: submittedAttempts.length,
        averageQuizAccuracy:
          totalQuestions > 0 ? Math.round((totalScore / totalQuestions) * 100) : 0,
      },
      learners: learners.map((u) => {
        const profile = db.profiles.find((p) => p.userId === u.id);
        const band = db.learningBands.find((b) => b.id === profile?.learningBandId);
        return {
          ...toPublicUser(u),
          learningBandName: band?.name || 'Unassigned',
          totalPoints: getUserTotalPoints(db, u.id),
          quizzesCompleted: submittedAttempts.filter((a) => a.userId === u.id).length,
        };
      }),
      auditEvents: db.auditEvents.slice(0, 15),
    });
  });

  // ---------------------------------------------------------------------------
  // Frontend Serving (Vite dev middleware in dev, dist/ in production)
  // ---------------------------------------------------------------------------

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const httpServer = http.createServer(app);
  httpServer.requestTimeout = 0;
  attachMultiplayerWs(httpServer);

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`EduAna server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start EduAna server:', err);
  process.exit(1);
});
