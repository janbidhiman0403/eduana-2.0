import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  HelpCircle,
  Layers,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { api } from '../api/client';
import { recordGuestFlashcardSession } from '../api/guestStore';
import {
  deleteCustomFlashcard,
  getFlashcardsWithState,
  previewIntervals,
  recordCardReview,
  saveCustomFlashcard,
  type FlashcardWithState,
  type ReviewQuality,
} from '../utils/flashcardStore';
import type { LearningBand, User } from '../types';

interface FlashcardsViewProps {
  learningBands: LearningBand[];
  activeBandId: string;
  user: User | null;
  onPointsChanged: (totalPoints: number) => void;
}

export function FlashcardsView({
  learningBands,
  activeBandId,
  user,
  onPointsChanged,
}: FlashcardsViewProps) {
  const [selectedBandId, setSelectedBandId] = useState(activeBandId);
  const [studyMode, setStudyMode] = useState<'due' | 'all'>('due');
  const [cards, setCards] = useState<FlashcardWithState[]>(() => getFlashcardsWithState());
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const [sessionReviewed, setSessionReviewed] = useState(0);
  const [sessionKey, setSessionKey] = useState(() => `fc_${Date.now()}`);
  const [sessionRewarded, setSessionRewarded] = useState<{
    pointsEarned: number;
    coinsAwarded: number;
  } | null>(null);

  const [creating, setCreating] = useState(false);
  const [newBandId, setNewBandId] = useState(activeBandId || 'band_middle');
  const [newSubject, setNewSubject] = useState('');
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');
  const [newHint, setNewHint] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    setSelectedBandId(activeBandId);
    if (activeBandId) setNewBandId(activeBandId);
  }, [activeBandId]);

  const refreshCards = useCallback(() => {
    setCards(getFlashcardsWithState());
  }, []);

  const stageCards = useMemo(() => {
    if (!selectedBandId) return cards;
    return cards.filter((c) => c.bandId === selectedBandId);
  }, [cards, selectedBandId]);

  const queue = useMemo(() => {
    const filtered = studyMode === 'due' ? stageCards.filter((c) => c.isDue) : stageCards;
    return filtered;
  }, [stageCards, studyMode]);

  useEffect(() => {
    setCardIndex(0);
    setFlipped(false);
    setShowHint(false);
  }, [selectedBandId, studyMode]);

  const activeCard = queue[cardIndex] || null;
  const dueCount = stageCards.filter((c) => c.isDue).length;
  const masteredCount = stageCards.filter((c) => c.isMastered).length;

  const claimSessionReward = useCallback(
    async (count: number) => {
      if (sessionRewarded || count <= 0) return;
      const bandName =
        learningBands.find((b) => b.id === selectedBandId)?.name || 'All Stages';
      if (!user) {
        const res = recordGuestFlashcardSession({
          deckTitle: bandName,
          reviewedCount: count,
          sessionKey,
        });
        onPointsChanged(res.totalPoints);
        setSessionRewarded({
          pointsEarned: res.pointsEarned,
          coinsAwarded: 10,
        });
      } else {
        try {
          const res = await api.post<{
            awarded: boolean;
            pointsEarned: number;
            totalPoints: number;
          }>('/api/flashcards/complete', {
            deckTitle: bandName,
            reviewedCount: count,
            sessionKey,
          });
          onPointsChanged(res.totalPoints);
          setSessionRewarded({
            pointsEarned: res.pointsEarned,
            coinsAwarded: 10,
          });
        } catch {
          // Non-fatal reward error
        }
      }
    },
    [learningBands, onPointsChanged, selectedBandId, sessionKey, sessionRewarded, user]
  );

  const handleRate = useCallback(
    (quality: ReviewQuality) => {
      if (!activeCard) return;
      recordCardReview(activeCard.id, quality);
      const nextCount = sessionReviewed + 1;
      setSessionReviewed(nextCount);
      setFlipped(false);
      setShowHint(false);

      const updated = getFlashcardsWithState();
      setCards(updated);

      const nextStageCards = selectedBandId
        ? updated.filter((c) => c.bandId === selectedBandId)
        : updated;
      const nextQueue =
        studyMode === 'due' ? nextStageCards.filter((c) => c.isDue) : nextStageCards;

      if (studyMode === 'due') {
        if (nextQueue.length === 0 || nextCount >= 5) {
          void claimSessionReward(nextCount);
        }
        setCardIndex((prev) =>
          nextQueue.length === 0 ? 0 : prev >= nextQueue.length ? 0 : prev
        );
      } else {
        const nextIdx = cardIndex + 1;
        if (nextIdx >= nextQueue.length || nextCount >= 5) {
          void claimSessionReward(nextCount);
        }
        setCardIndex(nextIdx >= nextQueue.length ? 0 : nextIdx);
      }
    },
    [
      activeCard,
      cardIndex,
      claimSessionReward,
      selectedBandId,
      sessionReviewed,
      studyMode,
    ]
  );

  // Keyboard shortcuts: Space to flip, 1-4 to rate
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!activeCard) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped) {
        if (e.key === '1') handleRate('again');
        else if (e.key === '2') handleRate('hard');
        else if (e.key === '3') handleRate('good');
        else if (e.key === '4') handleRate('easy');
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeCard, flipped, handleRate]);

  function handleCreateCard(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    if (newFront.trim().length < 3 || newBack.trim().length < 2) {
      setFormError('Please enter both a front prompt and a back answer.');
      return;
    }
    saveCustomFlashcard({
      bandId: newBandId || 'band_middle',
      subject: newSubject || 'Personal Study',
      front: newFront,
      back: newBack,
      hint: newHint,
    });
    setNewSubject('');
    setNewFront('');
    setNewBack('');
    setNewHint('');
    setCreating(false);
    refreshCards();
  }

  function handleDeleteCustom(cardId: string) {
    deleteCustomFlashcard(cardId);
    refreshCards();
    setCardIndex(0);
    setFlipped(false);
  }

  function handleStartFreshRound() {
    setSessionReviewed(0);
    setSessionRewarded(null);
    setSessionKey(`fc_${Date.now()}`);
    setStudyMode('all');
    setCardIndex(0);
    setFlipped(false);
  }

  const intervals = activeCard ? previewIntervals(activeCard.schedule) : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-medium text-blue-700">
            <Layers className="w-4 h-4" />
            <span>Spaced Repetition Study Mode</span>
          </div>
          <h1 className="font-editorial text-2xl font-semibold text-slate-900">
            Active Recall Flashcards
          </h1>
          <p className="text-sm text-slate-600">
            Flip cards to test your memory, then rate how smoothly you recalled the concept. Cards you miss return sooner; mastered concepts space out over days.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0 tabular-nums">
          <div className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl">
            <p className="text-[11px] text-slate-500">Due now</p>
            <p className="font-mono text-base font-semibold text-slate-900">{dueCount}</p>
          </div>
          <div className="px-4 py-2.5 bg-emerald-50/70 border border-emerald-200 rounded-xl">
            <p className="text-[11px] text-emerald-800">Mastered</p>
            <p className="font-mono text-base font-semibold text-emerald-900">{masteredCount}</p>
          </div>
          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            className="px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {creating ? 'Close editor' : 'New flashcard'}
          </button>
        </div>
      </section>

      {/* Custom Flashcard Form */}
      {creating && (
        <form
          onSubmit={handleCreateCard}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Create custom flashcard</h2>
            <span className="text-xs text-slate-500">Saved locally in your study deck</span>
          </div>

          {formError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="fc-stage" className="block text-xs font-medium text-slate-700">
                Learning stage
              </label>
              <select
                id="fc-stage"
                value={newBandId}
                onChange={(e) => setNewBandId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-600 cursor-pointer"
              >
                {learningBands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="fc-subject" className="block text-xs font-medium text-slate-700">
                Subject / Topic
              </label>
              <input
                id="fc-subject"
                type="text"
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                placeholder="e.g. Organic Chemistry, Python"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="fc-front" className="block text-xs font-medium text-slate-700">
                Front (Question or term)
              </label>
              <textarea
                id="fc-front"
                rows={3}
                value={newFront}
                onChange={(e) => setNewFront(e.target.value)}
                placeholder="What is the prompt you want to recall?"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="fc-back" className="block text-xs font-medium text-slate-700">
                Back (Answer & key takeaway)
              </label>
              <textarea
                id="fc-back"
                rows={3}
                value={newBack}
                onChange={(e) => setNewBack(e.target.value)}
                placeholder="Write the clear answer to check after flipping."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="fc-hint" className="block text-xs font-medium text-slate-700">
              Memory cue / hint (optional)
            </label>
            <input
              id="fc-hint"
              type="text"
              value={newHint}
              onChange={(e) => setNewHint(e.target.value)}
              placeholder="A brief nudge without giving away the answer"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
            >
              Save flashcard
            </button>
          </div>
        </form>
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/75 rounded-xl">
          <button
            type="button"
            onClick={() => setStudyMode('due')}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
              studyMode === 'due'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Due for review ({dueCount})
          </button>
          <button
            type="button"
            onClick={() => setStudyMode('all')}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
              studyMode === 'all'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All cards ({stageCards.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="fc-band-filter" className="text-xs text-slate-500">
            Stage:
          </label>
          <select
            id="fc-band-filter"
            value={selectedBandId}
            onChange={(e) => setSelectedBandId(e.target.value)}
            className="px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 cursor-pointer"
          >
            <option value="">All 7 Learning Stages</option>
            {learningBands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Reward Banner on Session Milestone */}
      {sessionRewarded && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-emerald-950">
                Recall session logged ({sessionReviewed} cards reviewed)
              </p>
              <p className="text-xs text-emerald-800 tabular-nums">
                Earned +{sessionRewarded.pointsEarned} XP and +{sessionRewarded.coinsAwarded} hint
                coins.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleStartFreshRound}
            className="px-3.5 py-2 text-xs font-medium text-emerald-900 bg-white border border-emerald-300 hover:bg-emerald-100/60 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Start new review round
          </button>
        </div>
      )}

      {/* Study Deck Stage */}
      {!activeCard ? (
        <section className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="text-lg font-semibold text-slate-900">
              {stageCards.length === 0
                ? 'No cards in this stage filter yet'
                : 'All due flashcards reviewed for now'}
            </h2>
            <p className="text-sm text-slate-600">
              {stageCards.length === 0
                ? 'Create a custom flashcard or switch to All 7 Learning Stages.'
                : 'Your spaced repetition intervals are up to date. Review the full deck anytime or add your own study cards.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {stageCards.length > 0 && (
              <button
                type="button"
                onClick={() => setStudyMode('all')}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
              >
                Practice all {stageCards.length} cards
              </button>
            )}
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              Create flashcard
            </button>
          </div>
        </section>
      ) : (
        <section className="max-w-3xl mx-auto space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
            <span>
              Card {cardIndex + 1} of {queue.length} · {activeCard.subject}
              {activeCard.isCustom ? ' · Custom' : ''}
            </span>
            <span>Reviewed this session: {sessionReviewed}</span>
          </div>

          {/* Interactive Flip Card */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-6 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600">
                {flipped ? 'Answer & Explanation' : 'Prompt — Think before flipping'}
              </span>
              <div className="flex items-center gap-2">
                {activeCard.hint && !flipped && (
                  <button
                    type="button"
                    onClick={() => setShowHint((h) => !h)}
                    className="text-xs font-medium text-amber-800 hover:text-amber-950 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    {showHint ? 'Hide cue' : 'Show cue'}
                  </button>
                )}
                {activeCard.isCustom && (
                  <button
                    type="button"
                    onClick={() => handleDeleteCustom(activeCard.id)}
                    aria-label="Delete custom flashcard"
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              className="w-full min-h-[240px] p-8 sm:p-10 text-left flex flex-col justify-between gap-6 hover:bg-slate-50/40 transition-colors cursor-pointer"
            >
              <div className="space-y-4">
                <p className="font-editorial text-xl sm:text-2xl font-semibold text-slate-900 leading-snug">
                  {flipped ? activeCard.back : activeCard.front}
                </p>
                {!flipped && showHint && activeCard.hint && (
                  <p className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-xl text-xs text-amber-950">
                    Cue: {activeCard.hint}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between text-xs text-slate-500 pt-4 border-t border-slate-100">
                <span className="inline-flex items-center gap-1.5 font-medium text-blue-700">
                  <Eye className="w-3.5 h-3.5" />
                  {flipped ? 'Click or press Space to view front' : 'Click or press Space to reveal answer'}
                </span>
                <span className="tabular-nums">
                  Repetitions: {activeCard.schedule.repetitions}
                </span>
              </div>
            </button>

            {/* Spaced Repetition Rating Strip */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200">
              {!flipped ? (
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">
                    Recall the answer mentally, then flip to rate difficulty.
                  </span>
                  <button
                    type="button"
                    onClick={() => setFlipped(true)}
                    className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                  >
                    Reveal answer
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <p className="text-xs font-medium text-slate-600">
                    How well did you recall this concept?
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {(
                      [
                        {
                          quality: 'again' as ReviewQuality,
                          label: 'Again',
                          shortcut: '1',
                          tone: 'border-red-200 bg-red-50 text-red-900 hover:bg-red-100',
                        },
                        {
                          quality: 'hard' as ReviewQuality,
                          label: 'Hard',
                          shortcut: '2',
                          tone: 'border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100',
                        },
                        {
                          quality: 'good' as ReviewQuality,
                          label: 'Good',
                          shortcut: '3',
                          tone: 'border-blue-200 bg-blue-50 text-blue-900 hover:bg-blue-100',
                        },
                        {
                          quality: 'easy' as ReviewQuality,
                          label: 'Easy',
                          shortcut: '4',
                          tone: 'border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100',
                        },
                      ] as const
                    ).map((btn) => (
                      <button
                        key={btn.quality}
                        type="button"
                        onClick={() => handleRate(btn.quality)}
                        className={`px-3.5 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${btn.tone}`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold">{btn.label}</span>
                          <span className="font-mono text-[11px] opacity-75 tabular-nums">
                            {intervals?.[btn.quality]}
                          </span>
                        </div>
                        <p className="text-[10px] opacity-70 mt-0.5">Key {btn.shortcut}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
