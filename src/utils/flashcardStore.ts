export type ReviewQuality = 'again' | 'hard' | 'good' | 'easy';

export interface FlashcardItem {
  id: string;
  bandId: string;
  subject: string;
  front: string;
  back: string;
  hint?: string;
  isCustom?: boolean;
}

export interface FlashcardSchedule {
  cardId: string;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  nextDueAt: string;
  lastReviewedAt: string | null;
}

export interface FlashcardWithState extends FlashcardItem {
  schedule: FlashcardSchedule;
  isDue: boolean;
  isMastered: boolean;
}

const STORAGE_KEY = 'eduana_flashcards_v1';

export const STARTER_FLASHCARDS: FlashcardItem[] = [
  {
    id: 'fc_early_1',
    bandId: 'band_early',
    subject: 'Shapes & Colours',
    front: 'Which three colours are known as primary colours in painting?',
    back: 'Red, Blue, and Yellow. Mixing pairs of primary colours creates green, orange, and purple.',
    hint: 'Think of the three colours you cannot mix from other paints.',
  },
  {
    id: 'fc_early_2',
    bandId: 'band_early',
    subject: 'Early Numbers',
    front: 'How many sides does a hexagon have?',
    back: '6 straight sides and 6 corners.',
    hint: 'Count the sides on a honeycomb cell.',
  },
  {
    id: 'fc_found_1',
    bandId: 'band_foundation',
    subject: 'English Grammar',
    front: 'What is the difference between a noun and a verb?',
    back: 'A noun names a person, place, or thing (e.g., library), while a verb expresses an action or state (e.g., read).',
    hint: 'One names things; the other describes what happens.',
  },
  {
    id: 'fc_found_2',
    bandId: 'band_foundation',
    subject: 'Everyday Science',
    front: 'What three things do green plants need for photosynthesis?',
    back: 'Sunlight, Water, and Carbon Dioxide (along with chlorophyll in leaves).',
    hint: 'Two come from the air and soil; one comes from the sky.',
  },
  {
    id: 'fc_mid_1',
    bandId: 'band_middle',
    subject: 'Physics & Optics',
    front: 'State the first law of reflection for light.',
    back: 'The angle of incidence equals the angle of reflection (θi = θr), measured from the normal line.',
    hint: 'Compare the incoming angle and outgoing angle relative to the perpendicular normal.',
  },
  {
    id: 'fc_mid_2',
    bandId: 'band_middle',
    subject: 'Python Basics',
    front: 'In Python, what is the index of the first item in a list `nums = [10, 20, 30]`?',
    back: 'Index 0 (`nums[0]` evaluates to 10). Python lists are zero-indexed.',
    hint: 'Counting in most programming languages starts before 1.',
  },
  {
    id: 'fc_sec_1',
    bandId: 'band_secondary',
    subject: 'Algebra',
    front: 'Write the quadratic formula for solving ax² + bx + c = 0.',
    back: 'x = (-b ± √(b² - 4ac)) / (2a), where (b² - 4ac) is the discriminant.',
    hint: 'Notice the discriminant under the square root sign.',
  },
  {
    id: 'fc_sec_2',
    bandId: 'band_secondary',
    subject: 'Chemistry',
    front: 'What pH range represents an acidic solution at 25°C?',
    back: 'pH less than 7 (0 to 6.9). Neutral pure water has pH 7, and bases are above 7.',
    hint: 'Neutral sits right in the middle of the 0–14 scale.',
  },
  {
    id: 'fc_sen_1',
    bandId: 'band_senior',
    subject: 'Calculus',
    front: 'What is the derivative of sin(x) with respect to x?',
    back: 'cos(x). (Whereas the derivative of cos(x) is -sin(x).)',
    hint: 'No minus sign appears when differentiating sin(x).',
  },
  {
    id: 'fc_sen_2',
    bandId: 'band_senior',
    subject: 'Physics',
    front: 'State Newton’s Second Law of Motion in equation form.',
    back: 'F_net = m × a (Net force equals mass multiplied by acceleration, measured in Newtons).',
    hint: 'Connect force, mass, and rate of change of velocity.',
  },
  {
    id: 'fc_col_1',
    bandId: 'band_college',
    subject: 'Data Structures',
    front: 'What is the worst-case time complexity of Binary Search on a sorted array of n items?',
    back: 'O(log n), because each comparison halves the remaining search interval.',
    hint: 'Each step cuts the candidate list in half.',
  },
  {
    id: 'fc_col_2',
    bandId: 'band_college',
    subject: 'Computer Science',
    front: 'Contrast Stack vs Queue ordering rules.',
    back: 'A Stack follows LIFO (Last-In, First-Out), while a Queue follows FIFO (First-In, First-Out).',
    hint: 'Think of a stack of plates versus a ticket counter line.',
  },
  {
    id: 'fc_asp_1',
    bandId: 'band_aspirant',
    subject: 'Quantitative Aptitude',
    front: 'If a price rises by 25% and then drops by 20%, what is the net percentage change?',
    back: '0% (No net change): 100 × 1.25 = 125; 125 × 0.80 = 100.',
    hint: 'Test with a starting value of 100.',
  },
  {
    id: 'fc_asp_2',
    bandId: 'band_aspirant',
    subject: 'Logical Reasoning',
    front: 'What is the contrapositive of "If P, then Q", and is it logically equivalent?',
    back: '"If not Q, then not P." Yes, a statement and its contrapositive always share the same truth value.',
    hint: 'Negate both sides and reverse the implication arrow.',
  },
];

interface StoredFlashcardData {
  customCards: FlashcardItem[];
  schedules: Record<string, FlashcardSchedule>;
}

function readStore(): StoredFlashcardData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { customCards: [], schedules: {} };
    const parsed = JSON.parse(raw) as Partial<StoredFlashcardData>;
    return {
      customCards: Array.isArray(parsed.customCards) ? parsed.customCards : [],
      schedules:
        parsed.schedules && typeof parsed.schedules === 'object' ? parsed.schedules : {},
    };
  } catch {
    return { customCards: [], schedules: {} };
  }
}

function writeStore(data: StoredFlashcardData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

function defaultSchedule(cardId: string, nowIso: string): FlashcardSchedule {
  return {
    cardId,
    repetitions: 0,
    intervalDays: 0,
    easeFactor: 2.5,
    nextDueAt: nowIso,
    lastReviewedAt: null,
  };
}

export function calculateNextReview(
  current: FlashcardSchedule,
  quality: ReviewQuality,
  now: Date = new Date()
): { next: FlashcardSchedule; label: string } {
  const ease = current.easeFactor || 2.5;
  let repetitions = current.repetitions || 0;
  let intervalDays = current.intervalDays || 0;
  let nextEase = ease;
  let label = '1d';
  const nextDue = new Date(now.getTime());

  if (quality === 'again') {
    repetitions = 0;
    intervalDays = 0;
    nextEase = Math.max(1.3, Number((ease - 0.2).toFixed(2)));
    nextDue.setMinutes(nextDue.getMinutes() + 10);
    label = '10m';
  } else if (quality === 'hard') {
    intervalDays = repetitions === 0 ? 1 : Math.max(1, Math.round(intervalDays * 1.2));
    repetitions += 1;
    nextEase = Math.max(1.3, Number((ease - 0.15).toFixed(2)));
    nextDue.setDate(nextDue.getDate() + intervalDays);
    label = `${intervalDays}d`;
  } else if (quality === 'good') {
    if (repetitions === 0) intervalDays = 1;
    else if (repetitions === 1) intervalDays = 3;
    else intervalDays = Math.max(2, Math.round(intervalDays * ease));
    repetitions += 1;
    nextDue.setDate(nextDue.getDate() + intervalDays);
    label = `${intervalDays}d`;
  } else {
    if (repetitions === 0) intervalDays = 3;
    else if (repetitions === 1) intervalDays = 6;
    else intervalDays = Math.max(4, Math.round(intervalDays * ease * 1.3));
    repetitions += 1;
    nextEase = Math.min(3.0, Number((ease + 0.15).toFixed(2)));
    nextDue.setDate(nextDue.getDate() + intervalDays);
    label = `${intervalDays}d`;
  }

  return {
    label,
    next: {
      cardId: current.cardId,
      repetitions,
      intervalDays,
      easeFactor: nextEase,
      nextDueAt: nextDue.toISOString(),
      lastReviewedAt: now.toISOString(),
    },
  };
}

export function previewIntervals(
  schedule: FlashcardSchedule
): Record<ReviewQuality, string> {
  const now = new Date();
  return {
    again: calculateNextReview(schedule, 'again', now).label,
    hard: calculateNextReview(schedule, 'hard', now).label,
    good: calculateNextReview(schedule, 'good', now).label,
    easy: calculateNextReview(schedule, 'easy', now).label,
  };
}

export function getFlashcardsWithState(now: Date = new Date()): FlashcardWithState[] {
  const store = readStore();
  const nowMs = now.getTime();
  const nowIso = now.toISOString();
  const allCards = [...store.customCards, ...STARTER_FLASHCARDS];

  return allCards.map((card) => {
    const schedule = store.schedules[card.id] || defaultSchedule(card.id, nowIso);
    const dueMs = new Date(schedule.nextDueAt).getTime();
    const isDue = Number.isNaN(dueMs) || dueMs <= nowMs;
    const isMastered = schedule.repetitions >= 2 && schedule.intervalDays >= 3;
    return {
      ...card,
      schedule,
      isDue,
      isMastered,
    };
  });
}

export function recordCardReview(
  cardId: string,
  quality: ReviewQuality
): FlashcardSchedule {
  const store = readStore();
  const now = new Date();
  const current = store.schedules[cardId] || defaultSchedule(cardId, now.toISOString());
  const { next } = calculateNextReview(current, quality, now);
  store.schedules[cardId] = next;
  writeStore(store);
  return next;
}

export function saveCustomFlashcard(input: {
  bandId: string;
  subject: string;
  front: string;
  back: string;
  hint?: string;
}): FlashcardItem {
  const store = readStore();
  const card: FlashcardItem = {
    id: `fc_custom_${Date.now()}`,
    bandId: input.bandId || 'band_middle',
    subject: input.subject.trim() || 'Personal Study',
    front: input.front.trim(),
    back: input.back.trim(),
    hint: input.hint?.trim() || undefined,
    isCustom: true,
  };
  store.customCards.unshift(card);
  writeStore(store);
  return card;
}

export function deleteCustomFlashcard(cardId: string): void {
  const store = readStore();
  store.customCards = store.customCards.filter((c) => c.id !== cardId);
  delete store.schedules[cardId];
  writeStore(store);
}
