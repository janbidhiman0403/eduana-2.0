import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { EXTENDED_EDU_GAMES_CATALOG } from './gamesCatalogExtended.ts';
import type {
  DifficultyLevel,
  EduGameId,
  GameCategory,
  GameRoundServer,
} from './types.ts';

export interface EduGameMeta {
  id: Exclude<EduGameId, 'custom_generated'>;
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
  featured?: boolean;
  rounds: GameRoundServer[];
}

export const CORE_EDU_GAMES_CATALOG: EduGameMeta[] = [
  {
    id: 'quiz_arena',
    title: 'Quiz Arena',
    category: 'Learning Games',
    difficulty: 'Beginner',
    learningValue: 'Multi-subject recall',
    stageLabel: 'All School & Competitive Stages',
    bandIds: [
      'band_early',
      'band_foundation',
      'band_middle',
      'band_secondary',
      'band_senior',
      'band_college',
      'band_aspirant',
    ],
    description:
      'Cross-disciplinary science, geography, history, and computer science rounds with instant step-by-step explanations.',
    timedSeconds: 120,
    maxXp: 35,
    maxCoins: 20,
    rounds: [
      {
        id: 'qa_1',
        kind: 'multiple_choice',
        prompt: 'Which gas is released by green leaves as a by-product during photosynthesis?',
        options: ['Oxygen', 'Nitrogen', 'Carbon monoxide', 'Argon'],
        correctAnswer: 'Oxygen',
        hint: 'Plants take in carbon dioxide and water, then release the gas humans and animals breathe.',
        explanation:
          'Light splits water molecules inside chloroplasts, releasing oxygen gas (O2) through leaf stomata.',
      },
      {
        id: 'qa_2',
        kind: 'multiple_choice',
        prompt: 'Which river flows through Cairo and empties into the Mediterranean Sea?',
        options: ['The Nile', 'The Amazon', 'The Danube', 'The Mekong'],
        correctAnswer: 'The Nile',
        hint: 'It is the longest river in northeastern Africa.',
        explanation:
          'The Nile flows northward through Sudan and Egypt, passing Cairo before forming a fertile delta on the Mediterranean.',
      },
      {
        id: 'qa_3',
        kind: 'multiple_choice',
        prompt: 'In computing, what does RAM stand for?',
        options: [
          'Random Access Memory',
          'Readily Available Module',
          'Rapid Arithmetic Machine',
          'Remote Archive Memory',
        ],
        correctAnswer: 'Random Access Memory',
        hint: 'Any byte inside this working memory can be read directly without scanning earlier bytes.',
        explanation:
          'RAM (Random Access Memory) holds active instructions and working data while a program runs.',
      },
      {
        id: 'qa_4',
        kind: 'multiple_choice',
        prompt: 'In the 1760s, which invention by James Watt dramatically improved factory power?',
        options: [
          'Separate condenser steam engine',
          'Alternating-current dynamo',
          'Silicon transistor',
          'Pressurized jet turbine',
        ],
        correctAnswer: 'Separate condenser steam engine',
        hint: 'It relied on coal-heated water vapor rather than electricity.',
        explanation:
          'Watt’s separate condenser cut fuel consumption sharply and made steam engines practical for mills and mines.',
      },
    ],
  },
  {
    id: 'math_battle',
    title: 'Math Battle',
    category: 'Learning Games',
    difficulty: 'Beginner',
    learningValue: 'Speed & numerical accuracy',
    stageLabel: 'Foundation through Competitive',
    bandIds: [
      'band_foundation',
      'band_middle',
      'band_secondary',
      'band_senior',
      'band_aspirant',
    ],
    description:
      'Solve arithmetic, ratios, percentages, and quadratic checks cleanly against a focused countdown timer.',
    timedSeconds: 90,
    maxXp: 35,
    maxCoins: 20,
    rounds: [
      {
        id: 'mb_1',
        kind: 'multiple_choice',
        prompt: 'Calculate mentally: 18 × 15 − 30 = ?',
        options: ['240', '270', '210', '255'],
        correctAnswer: '240',
        hint: 'Multiply 18 × 10 = 180 and add half of 180 (90) before subtracting 30.',
        explanation: '18 × 15 = 270; subtracting 30 leaves 240.',
      },
      {
        id: 'mb_2',
        kind: 'multiple_choice',
        prompt: 'A jacket originally priced at 1,200 is discounted by 25%. What is the sale price?',
        options: ['900', '960', '850', '920'],
        correctAnswer: '900',
        hint: '25% equals one quarter (1/4) of the original price.',
        explanation: 'One quarter of 1,200 is 300; 1,200 − 300 = 900.',
      },
      {
        id: 'mb_3',
        kind: 'multiple_choice',
        prompt: 'If 3x + 7 = 28, what is the value of x?',
        options: ['7', '6', '8', '9'],
        correctAnswer: '7',
        hint: 'Subtract 7 from both sides first, then divide by 3.',
        explanation: '3x = 28 − 7 = 21, so x = 21 / 3 = 7.',
      },
      {
        id: 'mb_4',
        kind: 'multiple_choice',
        prompt: 'A cyclist covers 45 km in 1.5 hours. At that steady pace, how far will she travel in 4 hours?',
        options: ['120 km', '105 km', '135 km', '90 km'],
        correctAnswer: '120 km',
        hint: 'Find the hourly speed first: 45 ÷ 1.5.',
        explanation: '45 / 1.5 = 30 km/h, so 4 hours × 30 km/h = 120 km.',
      },
    ],
  },
  {
    id: 'word_wizard',
    title: 'Word Wizard',
    category: 'Learning Games',
    difficulty: 'Beginner',
    learningValue: 'Vocabulary & grammar',
    stageLabel: 'Early, Foundation & School',
    bandIds: ['band_early', 'band_foundation', 'band_middle', 'band_secondary'],
    description:
      'Build sharper language precision with synonyms, antonyms, spelling, and parts of speech challenges.',
    maxXp: 30,
    maxCoins: 18,
    rounds: [
      {
        id: 'ww_1',
        kind: 'multiple_choice',
        prompt: 'Choose the closest synonym for "concise":',
        options: ['Brief and clear', 'Loud and dramatic', 'Endless and detailed', 'Uncertain'],
        correctAnswer: 'Brief and clear',
        hint: 'A concise summary leaves out unnecessary filler words.',
        explanation: '"Concise" describes expressing a clear idea in few, well-chosen words.',
      },
      {
        id: 'ww_2',
        kind: 'multiple_choice',
        prompt: 'In "The silver lantern glowed softly", which word is an adverb?',
        options: ['softly', 'silver', 'lantern', 'glowed'],
        correctAnswer: 'softly',
        hint: 'Look for the word telling HOW the lantern glowed.',
        explanation: '"Softly" modifies the verb "glowed" and explains how the action happened.',
      },
      {
        id: 'ww_3',
        kind: 'multiple_choice',
        prompt: 'Which word is correctly spelled?',
        options: ['Accommodate', 'Acommodate', 'Accomodate', 'Acomodate'],
        correctAnswer: 'Accommodate',
        hint: 'Think of two rooms: double c AND double m.',
        explanation: '"Accommodate" is spelled with double c and double m.',
      },
      {
        id: 'ww_4',
        kind: 'multiple_choice',
        prompt: 'Select the antonym (opposite) of "scarce":',
        options: ['Abundant', 'Fragile', 'Hidden', 'Ancient'],
        correctAnswer: 'Abundant',
        hint: 'Scarce means hard to find because very little exists.',
        explanation: '"Abundant" means existing in plentiful supply, the opposite of scarce.',
      },
    ],
  },
  {
    id: 'memory_master',
    title: 'Memory Master',
    category: 'Brain Games',
    difficulty: 'Beginner',
    learningValue: 'Active visual & concept recall',
    stageLabel: 'All Learning Stages',
    bandIds: [
      'band_early',
      'band_foundation',
      'band_middle',
      'band_secondary',
      'band_senior',
      'band_college',
      'band_aspirant',
    ],
    description:
      'Flip cards on the interactive memory board to pair key terms, symbols, and definitions in as few moves as possible.',
    maxXp: 35,
    maxCoins: 20,
    rounds: [
      {
        id: 'mm_board_1',
        kind: 'memory_pairs',
        prompt: 'Match all 6 academic concept pairs on the card board.',
        pairs: [
          { id: 'p1', term: 'H2O', match: 'Water Molecule' },
          { id: 'p2', term: 'CO2', match: 'Carbon Dioxide' },
          { id: 'p3', term: 'O(1)', match: 'Constant Time' },
          { id: 'p4', term: 'LIFO', match: 'Stack Order' },
          { id: 'p5', term: '3.14', match: 'Pi Ratio' },
          { id: 'p6', term: 'Verb', match: 'Action Word' },
        ],
        correctAnswer: 'ALL_MATCHED',
        hint: 'Focus on pairing chemistry formulas first, then computer science terms.',
        explanation:
          'Pairing linked symbols with definitions strengthens associative visual recall.',
      },
    ],
  },
  {
    id: 'logic_detective',
    title: 'Logic Detective',
    category: 'Brain Games',
    difficulty: 'Intermediate',
    learningValue: 'Deductive & pattern reasoning',
    stageLabel: 'Early Patterns through Exam Prep',
    bandIds: [
      'band_early',
      'band_foundation',
      'band_middle',
      'band_secondary',
      'band_senior',
      'band_college',
      'band_aspirant',
    ],
    description:
      'Uncover hidden number rules, deductive clues, and structured pattern sequences without guessing.',
    maxXp: 40,
    maxCoins: 24,
    rounds: [
      {
        id: 'ld_1',
        kind: 'multiple_choice',
        prompt: 'Find the next number in the sequence: 3, 6, 11, 18, 27, ?',
        options: ['38', '36', '40', '35'],
        correctAnswer: '38',
        hint: 'Write the differences between consecutive numbers: +3, +5, +7, +9...',
        explanation: 'The gaps increase by consecutive odd numbers (+3, +5, +7, +9, +11), so 27 + 11 = 38.',
      },
      {
        id: 'ld_2',
        kind: 'multiple_choice',
        prompt:
          'Clue 1: Maya finished ahead of Leo. Clue 2: Priya finished behind Leo. Clue 3: Sam finished ahead of Maya. Who came first?',
        options: ['Sam', 'Maya', 'Leo', 'Priya'],
        correctAnswer: 'Sam',
        hint: 'Chain the order from fastest to slowest: Sam > Maya > Leo > Priya.',
        explanation: 'Combining all clues yields Sam > Maya > Leo > Priya, placing Sam first.',
      },
      {
        id: 'ld_3',
        kind: 'multiple_choice',
        prompt:
          'Every library badge holder can borrow books. Aarav has a library badge. Which conclusion MUST follow?',
        options: [
          'Aarav can borrow books',
          'Only Aarav visits the library',
          'Aarav wrote a book',
          'Nobody else holds a badge',
        ],
        correctAnswer: 'Aarav can borrow books',
        hint: 'Apply "All X have Y; Aarav is X -> Aarav has Y".',
        explanation: 'Universal rule + specific membership directly implies Aarav can borrow books.',
      },
      {
        id: 'ld_4',
        kind: 'multiple_choice',
        prompt: 'If 24 March falls on a Tuesday, what day of the week is 7 April in the same year?',
        options: ['Tuesday', 'Monday', 'Wednesday', 'Thursday'],
        correctAnswer: 'Tuesday',
        hint: 'March has 31 days. Count how many days separate March 24 and April 7.',
        explanation: '31 − 24 + 7 = 14 days = exactly 2 full weeks, landing back on Tuesday.',
      },
    ],
  },
  {
    id: 'code_builder',
    title: 'Code Builder',
    category: 'Coding Games',
    difficulty: 'Intermediate',
    learningValue: 'Algorithm sequencing',
    stageLabel: 'Middle School through College',
    bandIds: ['band_middle', 'band_secondary', 'band_senior', 'band_college'],
    description:
      'Arrange scrambled programming lines into the exact logical order needed to solve each task cleanly.',
    maxXp: 45,
    maxCoins: 28,
    rounds: [
      {
        id: 'cb_1',
        kind: 'code_sequence',
        prompt: 'Assemble a Python function that computes the sum of even numbers in a list:',
        blocks: [
          '    return total',
          'def sum_evens(nums):',
          '        if n % 2 == 0:',
          '    total = 0',
          '            total += n',
          '    for n in nums:',
        ],
        correctSequence: [
          'def sum_evens(nums):',
          '    total = 0',
          '    for n in nums:',
          '        if n % 2 == 0:',
          '            total += n',
          '    return total',
        ],
        correctAnswer: 'SEQUENCE_MATCH',
        hint: 'Define the function first, initialize total = 0 before the loop, then check n % 2 == 0 inside the loop.',
        explanation:
          'Initialize accumulators before starting the loop and return the result once the loop finishes.',
      },
      {
        id: 'cb_2',
        kind: 'code_sequence',
        prompt: 'Arrange these steps to swap two variables a and b safely using a temporary variable:',
        blocks: [
          'b = temp',
          'a = b',
          'temp = a',
        ],
        correctSequence: ['temp = a', 'a = b', 'b = temp'],
        correctAnswer: 'SEQUENCE_MATCH',
        hint: 'Save the original value of a before overwriting it with b.',
        explanation:
          'Storing a in temp prevents losing its value when a = b runs.',
      },
    ],
  },
  {
    id: 'bug_hunter',
    title: 'Bug Hunter',
    category: 'Coding Games',
    difficulty: 'Intermediate',
    learningValue: 'Debugging & error analysis',
    stageLabel: 'Middle School through College',
    bandIds: ['band_middle', 'band_secondary', 'band_senior', 'band_college'],
    description:
      'Inspect Python, C++, and Java snippets to spot off-by-one bounds, wrong operators, and infinite loops.',
    maxXp: 45,
    maxCoins: 28,
    rounds: [
      {
        id: 'bh_1',
        kind: 'multiple_choice',
        prompt: 'This Python countdown hangs forever. Which fix resolves the bug?',
        codeSnippet: `count = 5\nwhile count > 0:\n    print(count)\n    count += 1`,
        options: [
          'Change count += 1 to count -= 1',
          'Change while count > 0 to while count == 5',
          'Remove print(count)',
          'Change count = 5 to count = 0',
        ],
        correctAnswer: 'Change count += 1 to count -= 1',
        hint: 'Look at the direction count moves on every loop iteration.',
        explanation:
          'Adding 1 pushes count further above 0 forever; subtracting 1 moves count toward 0 so the loop terminates.',
      },
      {
        id: 'bh_2',
        kind: 'multiple_choice',
        prompt: 'This C++ loop causes an out-of-bounds array read on arr[3]. What is the bug?',
        codeSnippet: `int arr[3] = {10, 20, 30};\nfor (int i = 0; i <= 3; i++) {\n    cout << arr[i] << endl;\n}`,
        options: [
          'Use i < 3 instead of i <= 3',
          'Start i at 1 instead of 0',
          'Change int arr[3] to int arr[2]',
          'Replace i++ with i += 2',
        ],
        correctAnswer: 'Use i < 3 instead of i <= 3',
        hint: 'A 3-element array uses valid indices 0, 1, and 2.',
        explanation:
          'With <= 3, the loop accesses index 3, which is one past the final valid element at index 2.',
      },
      {
        id: 'bh_3',
        kind: 'multiple_choice',
        prompt: 'Why does this Java check fail to print "Passing" when score is 50?',
        codeSnippet: `int score = 50;\nif (score > 50) {\n    System.out.println("Passing");\n}`,
        options: [
          'Change score > 50 to score >= 50',
          'Change int score to String score',
          'Remove System.out.println',
          'Change if to while',
        ],
        correctAnswer: 'Change score > 50 to score >= 50',
        hint: 'Strict greater-than excludes the boundary value 50.',
        explanation:
          '50 > 50 evaluates to false; >= includes the passing boundary 50.',
      },
    ],
  },
  {
    id: 'predict_output',
    title: 'Predict the Output',
    category: 'Coding Games',
    difficulty: 'Intermediate',
    learningValue: 'Program tracing',
    stageLabel: 'Middle School through College',
    bandIds: ['band_middle', 'band_secondary', 'band_senior', 'band_college'],
    description:
      'Trace loops, list mutations, and conditionals step by step to predict exact console output.',
    maxXp: 45,
    maxCoins: 28,
    rounds: [
      {
        id: 'po_1',
        kind: 'multiple_choice',
        prompt: 'What does this Python snippet print?',
        codeSnippet: `total = 0\nfor i in range(1, 5):\n    if i % 2 == 1:\n        total += i\nprint(total)`,
        options: ['4', '10', '6', '9'],
        correctAnswer: '4',
        hint: 'range(1, 5) produces 1, 2, 3, 4. Sum only the odd numbers.',
        explanation: 'Odd numbers in [1, 2, 3, 4] are 1 and 3, whose sum is 1 + 3 = 4.',
      },
      {
        id: 'po_2',
        kind: 'multiple_choice',
        prompt: 'What is printed by this Python string slice?',
        codeSnippet: `word = "EduAna"\nprint(word[0:3] + word[-1])`,
        options: ['Edua', 'EduA', 'duAn', 'Edna'],
        correctAnswer: 'Edua',
        hint: 'word[0:3] takes indices 0, 1, 2 ("Edu") and word[-1] is the final character.',
        explanation: '"Edu" + "a" produces "Edua".',
      },
      {
        id: 'po_3',
        kind: 'multiple_choice',
        prompt: 'Trace this C++ loop. What is the final printed value of x?',
        codeSnippet: `int x = 2;\nfor (int k = 0; k < 3; k++) {\n    x = x * 2 + 1;\n}\ncout << x;`,
        options: ['23', '11', '15', '19'],
        correctAnswer: '23',
        hint: 'Step manually: k=0 -> 5, k=1 -> 11, k=2 -> ?',
        explanation: 'k=0: 2*2+1=5; k=1: 5*2+1=11; k=2: 11*2+1=23.',
      },
    ],
  },
];

export const EDU_GAMES_CATALOG: EduGameMeta[] = [
  ...CORE_EDU_GAMES_CATALOG,
  ...EXTENDED_EDU_GAMES_CATALOG,
];

export function sanitizeRoundsForClient(rounds: GameRoundServer[]) {
  return rounds.map((r) => ({
    id: r.id,
    kind: r.kind,
    prompt: r.prompt,
    visualTag: r.visualTag,
    codeSnippet: r.codeSnippet,
    options: r.options,
    blocks: r.blocks,
    pairs: r.pairs,
    config: r.config,
  }));
}

function simulateRobotProgram(
  cfg: {
    rows: number;
    cols: number;
    start: [number, number];
    startDir: 'N' | 'E' | 'S' | 'W';
    goal: [number, number];
    hazards: [number, number][];
  },
  commands: string[]
): { reachedGoal: boolean; finalPos: [number, number]; hitHazard: boolean } {
  const dirs: Array<'N' | 'E' | 'S' | 'W'> = ['N', 'E', 'S', 'W'];
  let dirIdx = dirs.indexOf(cfg.startDir);
  if (dirIdx < 0) dirIdx = 1;
  let r = cfg.start[0];
  let c = cfg.start[1];
  const hazardSet = new Set(cfg.hazards.map(([hr, hc]) => `${hr},${hc}`));

  for (const cmd of commands.slice(0, 40)) {
    if (cmd === 'TURN_LEFT') {
      dirIdx = (dirIdx + 3) % 4;
    } else if (cmd === 'TURN_RIGHT') {
      dirIdx = (dirIdx + 1) % 4;
    } else if (cmd === 'MOVE') {
      const d = dirs[dirIdx];
      const nr = d === 'N' ? r - 1 : d === 'S' ? r + 1 : r;
      const nc = d === 'W' ? c - 1 : d === 'E' ? c + 1 : c;
      if (nr < 0 || nr >= cfg.rows || nc < 0 || nc >= cfg.cols || hazardSet.has(`${nr},${nc}`)) {
        return { reachedGoal: false, finalPos: [r, c], hitHazard: true };
      }
      r = nr;
      c = nc;
    }
  }
  return {
    reachedGoal: r === cfg.goal[0] && c === cfg.goal[1],
    finalPos: [r, c],
    hitHazard: false,
  };
}

export function gradeGameSubmission(
  rounds: GameRoundServer[],
  answers: Record<string, unknown>,
  difficulty: DifficultyLevel
): {
  score: number;
  total: number;
  recommendedNextDifficulty: DifficultyLevel;
  review: Array<{
    roundId: string;
    prompt: string;
    isCorrect: boolean;
    submittedLabel: string;
    expectedLabel: string;
    explanation: string;
  }>;
} {
  let score = 0;

  const review = rounds.map((r) => {
    const raw = answers[r.id];
    let isCorrect = false;
    let submittedLabel = 'No response';
    let expectedLabel = r.correctAnswer;

    if (r.kind === 'code_sequence') {
      const seq = Array.isArray(raw) ? raw.map((x) => String(x)) : [];
      const expected = r.correctSequence || [];
      isCorrect =
        seq.length === expected.length &&
        expected.every((line, idx) => seq[idx] === line);
      submittedLabel = seq.length > 0 ? seq.join(' | ') : 'No order submitted';
      expectedLabel = expected.join(' | ');
    } else if (r.kind === 'memory_pairs') {
      const matchedCount = Number(
        typeof raw === 'object' && raw !== null
          ? (raw as { matchedPairs?: number }).matchedPairs
          : 0
      );
      const totalPairs = r.pairs?.length || 6;
      isCorrect = matchedCount >= totalPairs;
      submittedLabel = `${matchedCount} / ${totalPairs} pairs matched`;
      expectedLabel = `${totalPairs} / ${totalPairs} pairs matched`;
    } else if (r.kind === 'sudoku_grid' || r.kind === 'nonogram_grid') {
      const expectedGrid = Array.isArray(r.serverAnswerData)
        ? (r.serverAnswerData as number[][])
        : [];
      const submittedGrid = Array.isArray(raw) ? (raw as number[][]) : [];
      isCorrect =
        expectedGrid.length > 0 &&
        submittedGrid.length === expectedGrid.length &&
        expectedGrid.every(
          (row, ri) =>
            Array.isArray(submittedGrid[ri]) &&
            submittedGrid[ri].length === row.length &&
            row.every((val, ci) => Number(submittedGrid[ri][ci]) === val)
        );
      submittedLabel = isCorrect ? 'Complete valid grid' : 'Incomplete or mismatched cells';
      expectedLabel = 'All rows, columns & clues satisfied';
    } else if (r.kind === 'spot_diff') {
      const expectedSpots = Array.isArray(r.serverAnswerData)
        ? (r.serverAnswerData as string[])
        : [];
      const found = Array.isArray(raw) ? raw.map((x) => String(x)) : [];
      const foundSet = new Set(found);
      isCorrect =
        expectedSpots.length > 0 && expectedSpots.every((id) => foundSet.has(id));
      submittedLabel = `${foundSet.size} / ${expectedSpots.length} differences spotted`;
      expectedLabel = `${expectedSpots.length} / ${expectedSpots.length} differences spotted`;
    } else if (r.kind === 'maze_nav') {
      const goal = Array.isArray(r.serverAnswerData)
        ? (r.serverAnswerData as [number, number])
        : [5, 5];
      const pos = Array.isArray(raw) ? raw.map(Number) : [-1, -1];
      isCorrect = pos[0] === goal[0] && pos[1] === goal[1];
      submittedLabel = pos[0] >= 0 ? `Reached (${pos[0]}, ${pos[1]})` : 'Did not finish';
      expectedLabel = `Destination (${goal[0]}, ${goal[1]})`;
    } else if (r.kind === 'robot_program') {
      const cfg = r.serverAnswerData as {
        rows: number;
        cols: number;
        start: [number, number];
        startDir: 'N' | 'E' | 'S' | 'W';
        goal: [number, number];
        hazards: [number, number][];
      };
      const cmds = Array.isArray(raw) ? raw.map(String) : [];
      const sim = simulateRobotProgram(cfg, cmds);
      isCorrect = sim.reachedGoal;
      submittedLabel = sim.reachedGoal
        ? `Docked in ${cmds.length} commands`
        : sim.hitHazard
          ? 'Rover hit boundary or hazard'
          : `Stopped at (${sim.finalPos[0]}, ${sim.finalPos[1]})`;
      expectedLabel = `Reach dock at (${cfg.goal[0]}, ${cfg.goal[1]})`;
    } else if (r.kind === 'sequence_memory') {
      const expectedSeq = Array.isArray(r.serverAnswerData)
        ? (r.serverAnswerData as number[])
        : [];
      const userSeq = Array.isArray(raw) ? raw.map(Number) : [];
      isCorrect =
        expectedSeq.length > 0 &&
        userSeq.length === expectedSeq.length &&
        expectedSeq.every((v, idx) => userSeq[idx] === v);
      submittedLabel = isCorrect
        ? `Exact ${expectedSeq.length}-step replay`
        : `${userSeq.length} steps entered`;
      expectedLabel = `Exact ${expectedSeq.length}-step pattern`;
    } else if (
      r.kind === 'fraction_pizza' ||
      r.kind === 'equation_balance' ||
      r.kind === 'binary_bits'
    ) {
      const expectedNum = Number(r.serverAnswerData);
      const userNum = Number(raw);
      isCorrect = Number.isFinite(userNum) && userNum === expectedNum;
      submittedLabel = Number.isFinite(userNum) ? String(userNum) : 'No value';
      expectedLabel = String(expectedNum);
    } else if (r.kind === 'geometry_builder') {
      const target = r.serverAnswerData as { area: number; perimeter: number };
      const grid = Array.isArray(raw) ? (raw as number[][]) : [];
      let area = 0;
      let perimeter = 0;
      const rows = grid.length;
      const cols = rows > 0 && Array.isArray(grid[0]) ? grid[0].length : 0;
      for (let rr = 0; rr < rows; rr++) {
        for (let cc = 0; cc < cols; cc++) {
          if (grid[rr][cc] === 1) {
            area += 1;
            if (rr === 0 || grid[rr - 1][cc] !== 1) perimeter += 1;
            if (rr === rows - 1 || grid[rr + 1][cc] !== 1) perimeter += 1;
            if (cc === 0 || grid[rr][cc - 1] !== 1) perimeter += 1;
            if (cc === cols - 1 || grid[rr][cc + 1] !== 1) perimeter += 1;
          }
        }
      }
      isCorrect = area === target.area && perimeter === target.perimeter;
      submittedLabel = `Area ${area}, Perimeter ${perimeter}`;
      expectedLabel = `Area ${target.area}, Perimeter ${target.perimeter}`;
    } else if (r.kind === 'anatomy_slots' || r.kind === 'eco_sort') {
      const expectedMap = (r.serverAnswerData || {}) as Record<string, string>;
      const submittedMap =
        typeof raw === 'object' && raw !== null ? (raw as Record<string, string>) : {};
      const keys = Object.keys(expectedMap);
      const matched = keys.filter((k) => submittedMap[k] === expectedMap[k]).length;
      isCorrect = keys.length > 0 && matched === keys.length;
      submittedLabel = `${matched} / ${keys.length} placed accurately`;
      expectedLabel = `${keys.length} / ${keys.length} matched`;
    } else if (r.kind === 'physics_circuit') {
      const expectedSwitches = (r.serverAnswerData || {}) as Record<string, boolean>;
      const submittedSwitches =
        typeof raw === 'object' && raw !== null ? (raw as Record<string, boolean>) : {};
      const keys = Object.keys(expectedSwitches);
      isCorrect =
        keys.length > 0 &&
        keys.every((k) => Boolean(submittedSwitches[k]) === expectedSwitches[k]);
      submittedLabel = isCorrect ? 'Circuit switches configured accurately' : 'Incorrect switch states';
      expectedLabel = 'Exact target switch configuration';
    } else if (r.kind === 'map_pins') {
      const chosen = typeof raw === 'string' ? raw : '';
      isCorrect = chosen === String(r.serverAnswerData || r.correctAnswer);
      submittedLabel = chosen || 'No pin selected';
      expectedLabel = String(r.serverAnswerData || r.correctAnswer);
    } else if (r.kind === 'spelling_input') {
      const typed = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
      const expectedWord = r.correctAnswer.trim().toLowerCase();
      isCorrect = typed === expectedWord;
      submittedLabel = typed || 'No word entered';
      expectedLabel = r.correctAnswer;
    } else if (r.kind === 'story_compose') {
      const cfg = r.serverAnswerData as { requiredWords: string[]; minWords: number };
      const story = typeof raw === 'string' ? raw.trim() : '';
      const wordCount = story.split(/\s+/).filter(Boolean).length;
      const lower = story.toLowerCase();
      const hasAll = cfg.requiredWords.every((w) => lower.includes(w.toLowerCase()));
      isCorrect = wordCount >= cfg.minWords && hasAll;
      submittedLabel = `${wordCount} words (${hasAll ? 'all prompt words included' : 'missing prompt words'})`;
      expectedLabel = `${cfg.minWords}+ words containing ${cfg.requiredWords.join(', ')}`;
    } else if (r.kind === 'budget_allocate') {
      const rules = r.serverAnswerData as {
        totalBudget: number;
        essentialsMin: number;
        studyMin: number;
        savingsMin: number;
        wantsMax: number;
      };
      const alloc =
        typeof raw === 'object' && raw !== null
          ? (raw as {
              essentials?: number;
              study?: number;
              savings?: number;
              wants?: number;
            })
          : {};
      const e = Number(alloc.essentials || 0);
      const st = Number(alloc.study || 0);
      const sv = Number(alloc.savings || 0);
      const w = Number(alloc.wants || 0);
      const sum = e + st + sv + w;
      isCorrect =
        sum === rules.totalBudget &&
        e >= rules.essentialsMin &&
        st >= rules.studyMin &&
        sv >= rules.savingsMin &&
        w <= rules.wantsMax;
      submittedLabel = `Total $${sum} (Savings $${sv}, Essentials $${e})`;
      expectedLabel = `Total $${rules.totalBudget} with Savings >= $${rules.savingsMin}`;
    } else if (r.kind === 'typing_sprint') {
      const passage = r.correctAnswer;
      const typed = typeof raw === 'string' ? raw : '';
      let matches = 0;
      const maxLen = Math.max(passage.length, typed.length);
      for (let i = 0; i < Math.min(passage.length, typed.length); i++) {
        if (typed[i] === passage[i]) matches += 1;
      }
      const acc = maxLen > 0 ? Math.round((matches / maxLen) * 100) : 0;
      isCorrect = acc >= 85 && typed.length >= Math.floor(passage.length * 0.8);
      submittedLabel = `${acc}% character accuracy`;
      expectedLabel = '>= 85% accuracy on full passage';
    } else if (r.kind === 'multiplayer_ws') {
      const scoreInfo =
        typeof raw === 'object' && raw !== null
          ? (raw as { completed?: boolean; score?: number; total?: number })
          : {};
      isCorrect = Boolean(scoreInfo.completed);
      submittedLabel = isCorrect
        ? `Live match completed (${scoreInfo.score ?? 0}/${scoreInfo.total ?? 3})`
        : 'Match not completed';
      expectedLabel = 'Complete live multiplayer session';
    } else if (r.kind === 'avatar_mission') {
      const payload =
        typeof raw === 'object' && raw !== null
          ? (raw as { answer?: string })
          : {};
      const chosen = typeof raw === 'string' ? raw : payload.answer || '';
      isCorrect = chosen === r.correctAnswer;
      submittedLabel = chosen || 'No selection';
    } else {
      const chosen = typeof raw === 'string' ? raw : '';
      isCorrect = chosen === r.correctAnswer;
      submittedLabel = chosen || 'No selection';
    }

    if (isCorrect) score += 1;

    return {
      roundId: r.id,
      prompt: r.prompt,
      isCorrect,
      submittedLabel,
      expectedLabel,
      explanation: r.explanation,
    };
  });

  const total = Math.max(1, rounds.length);
  const accuracy = score / total;
  let recommendedNextDifficulty: DifficultyLevel = difficulty;
  if (accuracy >= 0.85) {
    recommendedNextDifficulty =
      difficulty === 'Beginner' ? 'Intermediate' : 'Advanced';
  } else if (accuracy < 0.5) {
    recommendedNextDifficulty =
      difficulty === 'Advanced' ? 'Intermediate' : 'Beginner';
  }

  return {
    score,
    total,
    recommendedNextDifficulty,
    review,
  };
}

function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function generateCustomPracticeRounds(params: {
  subject: string;
  topic: string;
  difficulty: DifficultyLevel;
  gameType: 'predict_output' | 'bug_hunter' | 'logic_detective' | 'quiz_arena';
}): Promise<GameRoundServer[]> {
  const ai = getGenAIClient();
  if (!ai) {
    throw new Error(
      'Custom practice generation requires GEMINI_API_KEY to be configured in Settings > Secrets.'
    );
  }

  const typeGuidance: Record<string, string> = {
    predict_output:
      'Write short, unambiguous Python, Java, or C++ snippets inside codeSnippet and ask the student to predict the exact printed output with 4 plausible options.',
    bug_hunter:
      'Write a short realistic buggy snippet inside codeSnippet (off-by-one, wrong comparison, loop update, or syntax/logic bug) and give 4 concise fix options where only 1 is correct.',
    logic_detective:
      'Create deductive reasoning, sequence, or analytical puzzle questions with 4 distinct options and clear logical proof in explanation.',
    quiz_arena:
      'Create conceptual understanding questions grounded in standard curriculum facts with 4 plausible options.',
  };

  const prompt = [
    `Create exactly 4 educational practice challenges for a student.`,
    `Subject: ${params.subject}`,
    `Topic: ${params.topic}`,
    `Difficulty: ${params.difficulty}`,
    `Format: ${params.gameType} (${typeGuidance[params.gameType]})`,
    `Rules: Each item must have exactly 4 unique options, and correctAnswer MUST be an exact string match to one of the 4 options. Include a brief helpful hint that nudges thinking without giving away the answer, and a concise 1-2 sentence explanation. No emojis.`,
  ].join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'You are an experienced curriculum author creating accurate, age-appropriate multiple-choice practice problems. Output strictly valid JSON matching the schema.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            prompt: { type: Type.STRING },
            codeSnippet: { type: Type.STRING },
            options: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            correctAnswer: { type: Type.STRING },
            hint: { type: Type.STRING },
            explanation: { type: Type.STRING },
          },
          required: ['prompt', 'options', 'correctAnswer', 'hint', 'explanation'],
        },
      },
    },
  });

  const rawText = (response.text ?? '[]').trim();
  const parsed = JSON.parse(rawText) as Array<{
    prompt?: string;
    codeSnippet?: string;
    options?: string[];
    correctAnswer?: string;
    hint?: string;
    explanation?: string;
  }>;

  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('Could not generate practice questions for that topic. Please try again.');
  }

  return parsed.slice(0, 4).map((item, idx) => {
    const opts = Array.isArray(item.options) && item.options.length >= 2
      ? item.options.slice(0, 4)
      : ['Option A', 'Option B', 'Option C', 'Option D'];
    const answer = opts.includes(item.correctAnswer || '')
      ? (item.correctAnswer as string)
      : opts[0];

    return {
      id: `gen_${Date.now()}_${idx}`,
      kind: 'multiple_choice' as const,
      prompt: String(item.prompt || `Challenge ${idx + 1}`).trim(),
      codeSnippet: item.codeSnippet?.trim() || undefined,
      options: opts,
      correctAnswer: answer,
      hint: String(item.hint || 'Break the problem down one step at a time.').trim(),
      explanation: String(
        item.explanation || 'Review each step carefully to verify the expected outcome.'
      ).trim(),
    };
  });
}
