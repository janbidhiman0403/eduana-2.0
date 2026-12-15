import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { hashPassword } from './auth.ts';
import type {
  ActivityType,
  CoinTransactionRecord,
  EduAnaDatabase,
  PointTransaction,
} from './types.ts';

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'eduana.json');

function createSeedDatabase(): EduAnaDatabase {
  const adminId = 'usr_admin_arjun';
  const learnerId = 'usr_learner_maya';
  const now = new Date('2026-12-10T09:30:00.000Z').toISOString();

  const learningBands = [
    {
      id: 'band_early',
      name: 'Early Learning (Preschool–UKG)',
      description: 'Colours, letter recognition, rhythms, everyday shapes, stories, and gentle curiosity.',
      displayOrder: 1,
    },
    {
      id: 'band_foundation',
      name: 'Foundation School',
      description: 'Core reading comprehension, sentence building, everyday numeracy, and word puzzles.',
      displayOrder: 2,
    },
    {
      id: 'band_middle',
      name: 'Middle School',
      description: 'Structured science, history, geography, logical reasoning, and introductory coding.',
      displayOrder: 3,
    },
    {
      id: 'band_secondary',
      name: 'Secondary School',
      description: 'Board-aligned mathematics, sciences, humanities, grammar mastery, and structured revision.',
      displayOrder: 4,
    },
    {
      id: 'band_senior',
      name: 'Senior Secondary',
      description: 'Stream-focused physics, chemistry, calculus, economics, and university entrance readiness.',
      displayOrder: 5,
    },
    {
      id: 'band_college',
      name: 'College & Undergraduate',
      description: 'Course-based computer science, systems design, analytical writing, and past-paper synthesis.',
      displayOrder: 6,
    },
    {
      id: 'band_aspirant',
      name: 'Competitive-Exam Aspirants',
      description: 'Quantitative aptitude, verbal reasoning, current affairs, and timed practice sets.',
      displayOrder: 7,
    },
  ];

  const levels = [
    { id: 'lvl_ukg', learningBandId: 'band_early', name: 'Kindergarten & UKG', description: 'Ages 4–6 foundational recognition' },
    { id: 'lvl_grade4', learningBandId: 'band_foundation', name: 'Grades 3–5', description: 'Primary reading and arithmetic fluency' },
    { id: 'lvl_grade7', learningBandId: 'band_middle', name: 'Grades 6–8', description: 'Middle school core sciences and logic' },
    { id: 'lvl_grade10', learningBandId: 'band_secondary', name: 'Grades 9–10', description: 'Secondary board preparation' },
    { id: 'lvl_grade12', learningBandId: 'band_senior', name: 'Grades 11–12', description: 'Senior secondary specialization' },
    { id: 'lvl_ug_cs', learningBandId: 'band_college', name: 'Undergraduate Studies', description: 'Degree coursework and core concepts' },
    { id: 'lvl_aptitude', learningBandId: 'band_aspirant', name: 'General Aptitude Track', description: 'Quantitative and logical reasoning' },
  ];

  const subjects = [
    { id: 'sub_early_patterns', levelId: 'lvl_ukg', name: 'Shapes & Everyday Patterns' },
    { id: 'sub_found_lang', levelId: 'lvl_grade4', name: 'Grammar & Expression' },
    { id: 'sub_mid_science', levelId: 'lvl_grade7', name: 'Life & Earth Science' },
    { id: 'sub_mid_code', levelId: 'lvl_grade7', name: 'Programming Foundations' },
    { id: 'sub_sec_math', levelId: 'lvl_grade10', name: 'Algebra & Geometry' },
    { id: 'sub_sec_history', levelId: 'lvl_grade10', name: 'Modern World History' },
    { id: 'sub_sen_physics', levelId: 'lvl_grade12', name: 'Mechanics & Thermodynamics' },
    { id: 'sub_col_systems', levelId: 'lvl_ug_cs', name: 'Data Structures & Systems' },
    { id: 'sub_asp_quant', levelId: 'lvl_aptitude', name: 'Quantitative Aptitude' },
  ];

  const topics = [
    { id: 'top_colours_shapes', subjectId: 'sub_early_patterns', name: 'Repeating Shapes & Sequences', description: 'Spotting what comes next in visual patterns.' },
    { id: 'top_parts_speech', subjectId: 'sub_found_lang', name: 'Parts of Speech in Context', description: 'How nouns, verbs, and adjectives work together in clear sentences.' },
    { id: 'top_photosynthesis', subjectId: 'sub_mid_science', name: 'How Plants Convert Light', description: 'Chloroplasts, water transport, and glucose production.' },
    { id: 'top_loops_logic', subjectId: 'sub_mid_code', name: 'Loops & Conditional Logic', description: 'Controlling program flow step by step without repetition.' },
    { id: 'top_quadratics', subjectId: 'sub_sec_math', name: 'Quadratic Equations', description: 'Factoring, roots, and interpreting parabolic graphs.' },
    { id: 'top_industrial_rev', subjectId: 'sub_sec_history', name: 'The Industrial Transition', description: 'Steam power, urbanization, and shifts in everyday labour.' },
    { id: 'top_laws_motion', subjectId: 'sub_sen_physics', name: 'Newtonian Dynamics', description: 'Force, inertia, momentum conservation, and free-body diagrams.' },
    { id: 'top_graphs_trees', subjectId: 'sub_col_systems', name: 'Trees, Graphs & Traversal', description: 'Breadth-first and depth-first traversal trade-offs.' },
    { id: 'top_ratios_rates', subjectId: 'sub_asp_quant', name: 'Ratios, Proportions & Work Rates', description: 'Solving multi-step rate and mixture problems cleanly.' },
  ];

  const resources = [
    {
      id: 'res_photosynthesis_guide',
      topicId: 'top_photosynthesis',
      title: 'How Leaves Turn Sunlight into Stored Energy',
      resourceType: 'guide' as const,
      summary: 'A clear walkthrough of light absorption, stomatal gas exchange, and sugar formation in green plants.',
      content: `Inside every green leaf sit thousands of microscopic structures called chloroplasts. They hold chlorophyll, a pigment that absorbs red and blue wavelengths of sunlight while reflecting green light back to our eyes.\n\n1. Gathering Raw Materials\nRoots draw water upward through xylem vessels, while tiny pores on the underside of the leaf—called stomata—open to let carbon dioxide diffuse in from the surrounding air.\n\n2. Capturing Light Energy\nInside the thylakoid membranes, absorbed light splits water molecules into hydrogen ions, electrons, and oxygen gas. The oxygen exits through the stomata as a welcome by-product.\n\n3. Building Glucose\nIn the surrounding fluid (stroma), the plant uses the captured chemical energy to combine carbon dioxide and hydrogen into glucose (C6H12O6). The plant burns some of this sugar immediately for growth and stores the rest as starch in roots, seeds, and stems.\n\nKey Checkpoints:\n• Equation summary: 6 CO2 + 6 H2O + light -> C6H12O6 + 6 O2.\n• Guard cells swell or shrink to open and close stomata so the leaf does not lose too much water on dry afternoons.\n• Rate limits: Light intensity, carbon dioxide concentration, and temperature each act as limiting factors—raising one helps only until another becomes scarce.`,
      difficulty: 'Beginner' as const,
      language: 'English',
      readMinutes: 5,
      source: 'EduAna Curriculum Desk',
      status: 'published' as const,
      createdBy: adminId,
      updatedAt: '2026-12-02T10:00:00.000Z',
    },
    {
      id: 'res_loops_guide',
      topicId: 'top_loops_logic',
      title: 'Thinking in Loops and Branching Decisions',
      resourceType: 'guide' as const,
      summary: 'Why programs use conditions and bounded iteration instead of copying lines of code.',
      content: `When you write instructions for a computer, repeating the same command ten times by hand creates clutter and invites mistakes. Loops let you state the rule once and repeat it cleanly.\n\n1. Definite vs. Conditional Loops\nUse a for-loop when you know how many items you need to inspect—for example, checking every test score in a list of 30 students. Use a while-loop when repetition depends on a changing condition, such as waiting until a user enters a valid PIN.\n\n2. Guarding Against Endless Loops\nEvery while-loop needs a step inside its body that moves the condition closer to becoming false. Without that update, the program stalls forever.\n\n3. Branching with If / Else\nConditions evaluate to either true or false. Order your checks from most specific to most general so an early broad match does not accidentally shadow a stricter rule.\n\nPractice Tip:\nTrace a small loop on paper with three rows of a variable table before running it. Writing down the value of your counter on each pass catches off-by-one errors immediately.`,
      difficulty: 'Beginner' as const,
      language: 'English',
      readMinutes: 4,
      source: 'EduAna Computing Notes',
      status: 'published' as const,
      createdBy: adminId,
      updatedAt: '2026-12-03T11:20:00.000Z',
    },
    {
      id: 'res_quadratics_notes',
      topicId: 'top_quadratics',
      title: 'Reading Quadratic Curves and Finding Roots',
      resourceType: 'note' as const,
      summary: 'Connecting the algebraic discriminant (b² - 4ac) to where a parabola crosses the x-axis.',
      content: `A quadratic equation takes the standard form ax² + bx + c = 0, where a is not zero. Visually, y = ax² + bx + c draws a U-shaped curve called a parabola.\n\nThree Paths to the Roots:\n1. Factoring: Best when integer pairs multiply to a·c and add to b. Fast and exact.\n2. Completing the Square: Rewrites the expression into vertex form a(x - h)² + k, revealing the minimum or maximum point directly.\n3. Quadratic Formula: x = (-b ± √(b² - 4ac)) / 2a works for every quadratic, even when roots are irrational.\n\nWhat the Discriminant Tells You Before You Solve:\n• b² - 4ac > 0: Two distinct real x-intercepts.\n• b² - 4ac = 0: The vertex touches the x-axis at exactly one repeated root.\n• b² - 4ac < 0: The parabola never crosses the x-axis; roots are complex conjugates.`,
      difficulty: 'Intermediate' as const,
      language: 'English',
      readMinutes: 6,
      source: 'Secondary Mathematics Panel',
      status: 'published' as const,
      createdBy: adminId,
      updatedAt: '2026-12-04T08:15:00.000Z',
    },
    {
      id: 'res_newton_dynamics',
      topicId: 'top_laws_motion',
      title: 'Free-Body Diagrams and Momentum Conservation',
      resourceType: 'reference' as const,
      summary: 'A step-by-step method for isolating forces on inclined planes and multi-body collisions.',
      content: `Before writing F = ma, draw the object alone as a simple box or dot and sketch every external push or pull acting directly on it.\n\nChecklist for Clean Diagrams:\n• Weight (mg) always points straight toward Earth's center.\n• Normal force (N) pushes perpendicular to the contact surface—never assume N = mg on a ramp; resolve weight into mg·cos(θ) perpendicular to the slope and mg·sin(θ) down the slope.\n• Friction opposes impending or actual sliding motion: f_max = μ_s · N.\n\nWhen Forces Cancel vs. Accelerate:\nIf the net force along an axis is zero, velocity along that axis remains constant (either resting or gliding steadily). Acceleration occurs strictly in the direction of the net unbalanced force.\n\nMomentum in Collisions:\nWhen two carts collide with no external horizontal push, total momentum p = m₁v₁ + m₂v₂ stays identical before and after impact, even if kinetic energy turns into sound and heat during an inelastic crash.`,
      difficulty: 'Advanced' as const,
      language: 'English',
      readMinutes: 7,
      source: 'Senior Physics Reference',
      status: 'published' as const,
      createdBy: adminId,
      updatedAt: '2026-12-05T14:00:00.000Z',
    },
    {
      id: 'res_graphs_traversal',
      topicId: 'top_graphs_trees',
      title: 'Choosing Between Breadth-First and Depth-First Traversal',
      resourceType: 'guide' as const,
      summary: 'Comparing queue-based shortest paths against stack-based structural exploration in graphs.',
      content: `Graphs model relationships: road intersections, package dependencies, or social connections. Picking the right traversal changes both memory cost and what the search discovers first.\n\n1. Breadth-First Search (BFS)\nBFS explores neighbors layer by layer using a FIFO queue. Because it finishes every node at distance k before touching distance k + 1, the first time BFS reaches a target in an unweighted graph, it guarantees the shortest hop count.\nMemory note: Wide graphs require holding an entire frontier layer in the queue.\n\n2. Depth-First Search (DFS)\nDFS commits down one branch until hitting a dead end, then backtracks using recursion or an explicit stack. It excels at detecting cycles, finding topological orderings in build systems, and checking connected components.\n\nRule of Thumb:\nNeed fewest steps on an unweighted map? Reach for BFS. Need to inspect every path structure, dependency order, or detect loops? Reach for DFS—and always maintain a visited set so cycles do not trap your traversal.`,
      difficulty: 'Advanced' as const,
      language: 'English',
      readMinutes: 6,
      source: 'Undergraduate CS Notes',
      status: 'published' as const,
      createdBy: adminId,
      updatedAt: '2026-12-06T16:40:00.000Z',
    },
    {
      id: 'res_ratios_practice',
      topicId: 'top_ratios_rates',
      title: 'Work Rates and Proportional Scaling Worksheet',
      resourceType: 'practice' as const,
      summary: 'Worked examples for combined work rates, pipe filling, and mixture ratios without guesswork.',
      content: `Rather than memorizing separate formulas for pipes, painters, and trains, translate every rate problem into "fraction of the job completed per hour."\n\nExample 1 — Combined Work\nIf Maya paints a fence in 6 hours and Leo paints the same fence in 4 hours, Maya finishes 1/6 per hour and Leo finishes 1/4 per hour.\nWorking together: 1/6 + 1/4 = 2/12 + 3/12 = 5/12 of the fence per hour.\nTotal time together: 12/5 = 2.4 hours (2 hours and 24 minutes).\n\nExample 2 — Ratio Adjustment\nA 30-litre syrup mixture has sugar and water in the ratio 2:3 (12 L sugar, 18 L water). To make the ratio 1:2 while only adding water, keep sugar fixed at 12 L. Water must reach 24 L, so add 24 - 18 = 6 litres of water.\n\nKey Habit:\nIdentify which quantity stays unchanged during a mixture step, anchor your calculation to that constant quantity, and solve the new proportion in one step.`,
      difficulty: 'Intermediate' as const,
      language: 'English',
      readMinutes: 5,
      source: 'Aptitude Practice Desk',
      status: 'published' as const,
      createdBy: adminId,
      updatedAt: '2026-12-07T09:00:00.000Z',
    },
    {
      id: 'res_parts_speech',
      topicId: 'top_parts_speech',
      title: 'Building Clear Sentences with Nouns, Verbs, and Modifiers',
      resourceType: 'note' as const,
      summary: 'Spotting how the same word shifts roles depending on where it sits in a sentence.',
      content: `Words do not carry a single fixed label in isolation—their job inside a sentence determines their part of speech.\n\nCompare these two lines:\n• "Please water the garden before dusk." Here, "water" is an action verb.\n• "Cold water filled the pitcher." Here, "water" is a noun.\n\nQuick Anchor Questions:\n1. Noun: Names a person, place, object, or idea. Can you put "the" or "a" in front of it?\n2. Verb: Shows action or a state of being. Does it change when you shift from today to yesterday?\n3. Adjective: Describes a noun (which kind, how many, whose?).\n4. Adverb: Modifies a verb, adjective, or another adverb (how, when, where, to what extent?).`,
      difficulty: 'Beginner' as const,
      language: 'English',
      readMinutes: 4,
      source: 'Foundation Language Guide',
      status: 'published' as const,
      createdBy: adminId,
      updatedAt: '2026-12-07T11:00:00.000Z',
    },
    {
      id: 'res_early_patterns',
      topicId: 'top_colours_shapes',
      title: 'Spotting Colour and Shape Rhythms Around Us',
      resourceType: 'note' as const,
      summary: 'A guided hands-on activity for early learners to recognize AB, ABB, and ABC sequences.',
      content: `Patterns are everywhere—on striped shirts, tiled floors, and garden fences. Helping young learners say a pattern aloud builds strong early math intuition.\n\n1. The Clap-and-Tap Game (AB Pattern)\nCircle, Square, Circle, Square... Ask: "What comes right after Square?" Saying the shape names out loud helps children hear the rhythm.\n\n2. Three-Step Patterns (ABC)\nRed leaf, Blue pebble, Yellow flower, Red leaf, Blue pebble... Invite the learner to place the missing piece from three choices on the table.\n\nActivity Prompt:\nLook around your room and find two repeating patterns—one made of colours and one made of shapes.`,
      difficulty: 'Beginner' as const,
      language: 'English',
      readMinutes: 3,
      source: 'Early Childhood Desk',
      status: 'published' as const,
      createdBy: adminId,
      updatedAt: '2026-12-08T08:30:00.000Z',
    },
    {
      id: 'res_industrial_draft',
      topicId: 'top_industrial_rev',
      title: 'Railways, Coal, and Shifting Town Populations (Draft)',
      resourceType: 'guide' as const,
      summary: 'Upcoming secondary history module currently under editorial review before release.',
      content: `Working draft covering steam locomotion, canal freight versus rail freight, and nineteenth-century municipal sanitation reforms.`,
      difficulty: 'Intermediate' as const,
      language: 'English',
      readMinutes: 5,
      source: 'History Editorial Review',
      status: 'draft' as const,
      createdBy: adminId,
      updatedAt: '2026-12-09T12:00:00.000Z',
    },
  ];

  const quizzes = [
    {
      id: 'quiz_photosynthesis',
      topicId: 'top_photosynthesis',
      title: 'Photosynthesis & Leaf Mechanics Check',
      difficulty: 'Beginner' as const,
      status: 'published' as const,
      timeLimitMinutes: 8,
    },
    {
      id: 'quiz_loops',
      topicId: 'top_loops_logic',
      title: 'Loops, Counters & Branching Quiz',
      difficulty: 'Beginner' as const,
      status: 'published' as const,
      timeLimitMinutes: 8,
    },
    {
      id: 'quiz_quadratics',
      topicId: 'top_quadratics',
      title: 'Quadratic Roots & Discriminant Practice',
      difficulty: 'Intermediate' as const,
      status: 'published' as const,
      timeLimitMinutes: 10,
    },
    {
      id: 'quiz_newton',
      topicId: 'top_laws_motion',
      title: 'Forces, Ramps & Momentum Assessment',
      difficulty: 'Advanced' as const,
      status: 'published' as const,
      timeLimitMinutes: 12,
    },
    {
      id: 'quiz_graphs',
      topicId: 'top_graphs_trees',
      title: 'BFS vs. DFS Graph Traversal Check',
      difficulty: 'Advanced' as const,
      status: 'published' as const,
      timeLimitMinutes: 10,
    },
    {
      id: 'quiz_ratios',
      topicId: 'top_ratios_rates',
      title: 'Rates & Proportions Timed Drill',
      difficulty: 'Intermediate' as const,
      status: 'published' as const,
      timeLimitMinutes: 10,
    },
    {
      id: 'quiz_early_patterns',
      topicId: 'top_colours_shapes',
      title: 'Shapes & Colour Rhythms Picture Check',
      difficulty: 'Beginner' as const,
      status: 'published' as const,
      timeLimitMinutes: 5,
    },
    {
      id: 'quiz_foundation_grammar',
      topicId: 'top_parts_speech',
      title: 'Nouns, Verbs & Modifiers Quick Check',
      difficulty: 'Beginner' as const,
      status: 'published' as const,
      timeLimitMinutes: 6,
    },
  ];

  const questions = [
    // Photosynthesis
    {
      id: 'q_photo_1',
      quizId: 'quiz_photosynthesis',
      questionText: 'Through which tiny leaf structures does carbon dioxide enter from the surrounding air?',
      options: ['Xylem vessels', 'Stomata', 'Root hairs', 'Phloem tubes'],
      correctAnswer: 'Stomata',
      explanation: 'Stomata are microscopic pores usually on the underside of leaves guarded by two guard cells that regulate gas exchange.',
    },
    {
      id: 'q_photo_2',
      quizId: 'quiz_photosynthesis',
      questionText: 'Why do most plant leaves appear green to our eyes?',
      options: [
        'Chlorophyll absorbs green light completely',
        'Chlorophyll reflects green wavelengths while absorbing red and blue light',
        'Water inside xylem vessels is tinted green',
        'Carbon dioxide turns green when heated',
      ],
      correctAnswer: 'Chlorophyll reflects green wavelengths while absorbing red and blue light',
      explanation: 'We see the wavelengths that bounce back off the leaf; chlorophyll captures red and blue light energy for photosynthesis.',
    },
    {
      id: 'q_photo_3',
      quizId: 'quiz_photosynthesis',
      questionText: 'Which gas is released as a by-product when water molecules are split during the light stage?',
      options: ['Nitrogen', 'Carbon monoxide', 'Oxygen', 'Methane'],
      correctAnswer: 'Oxygen',
      explanation: 'Splitting H2O frees hydrogen ions and electrons for sugar synthesis and releases O2 gas through the stomata.',
    },
    {
      id: 'q_photo_4',
      quizId: 'quiz_photosynthesis',
      questionText: 'What happens if you keep increasing light intensity while carbon dioxide remains very scarce?',
      options: [
        'Photosynthesis accelerates indefinitely',
        'The rate levels off because carbon dioxide acts as a limiting factor',
        'Leaves stop absorbing water immediately',
        'The plant converts oxygen back into soil minerals',
      ],
      correctAnswer: 'The rate levels off because carbon dioxide acts as a limiting factor',
      explanation: 'Whichever required input is scarcest sets the ceiling on the reaction rate.',
    },

    // Loops & Logic
    {
      id: 'q_loop_1',
      quizId: 'quiz_loops',
      questionText: 'When is a for-loop usually clearer than a while-loop?',
      options: [
        'When you already know the exact list or count of items to visit',
        'When you want the loop to run forever without stopping',
        'When you do not want to use any variables',
        'Only when working with negative numbers',
      ],
      correctAnswer: 'When you already know the exact list or count of items to visit',
      explanation: 'For-loops naturally express bounded iteration over a known range or collection.',
    },
    {
      id: 'q_loop_2',
      quizId: 'quiz_loops',
      questionText: 'What causes an infinite while-loop?',
      options: [
        'Using descriptive variable names',
        'Nothing inside the loop updates the state tested by the loop condition',
        'Running the loop on a weekend',
        'Placing an if-statement inside the loop',
      ],
      correctAnswer: 'Nothing inside the loop updates the state tested by the loop condition',
      explanation: 'If the loop condition stays true on every iteration, execution never reaches the exit condition.',
    },
    {
      id: 'q_loop_3',
      quizId: 'quiz_loops',
      questionText: 'How many times does a loop with counter i starting at 1 and running while i <= 4 (incrementing i by 1) execute?',
      options: ['3 times', '4 times', '5 times', '0 times'],
      correctAnswer: '4 times',
      explanation: 'The counter takes the values 1, 2, 3, and 4 before i becomes 5 and the condition i <= 4 fails.',
    },
    {
      id: 'q_loop_4',
      quizId: 'quiz_loops',
      questionText: 'In an if / else-if chain checking scores (90+ = A, 75+ = B), why should 90+ come first?',
      options: [
        'Because computers read bottom-up',
        'Because a score of 95 also satisfies 75+, so placing 75+ first would wrongly assign B',
        'Because else-if only works with numbers under 80',
        'It makes no difference which comes first',
      ],
      correctAnswer: 'Because a score of 95 also satisfies 75+, so placing 75+ first would wrongly assign B',
      explanation: 'The first true branch in an if/else-if chain executes and skips the rest, so stricter checks belong first.',
    },

    // Quadratics
    {
      id: 'q_quad_1',
      quizId: 'quiz_quadratics',
      questionText: 'If the discriminant b² - 4ac equals zero, how many real x-intercepts does the parabola have?',
      options: ['None', 'Exactly one repeated root', 'Two distinct roots', 'Infinitely many'],
      correctAnswer: 'Exactly one repeated root',
      explanation: 'When b² - 4ac = 0, the square root vanishes, leaving x = -b / (2a), where the vertex touches the x-axis.',
    },
    {
      id: 'q_quad_2',
      quizId: 'quiz_quadratics',
      questionText: 'What are the solutions to x² - 5x + 6 = 0?',
      options: ['x = -2 and x = -3', 'x = 2 and x = 3', 'x = 1 and x = 6', 'x = -1 and x = 6'],
      correctAnswer: 'x = 2 and x = 3',
      explanation: 'Factoring gives (x - 2)(x - 3) = 0, since (-2) + (-3) = -5 and (-2)(-3) = 6.',
    },
    {
      id: 'q_quad_3',
      quizId: 'quiz_quadratics',
      questionText: 'In y = a(x - h)² + k, what point on the parabola does (h, k) represent?',
      options: ['The y-intercept', 'The vertex (minimum or maximum)', 'Always the origin', 'The discriminant'],
      correctAnswer: 'The vertex (minimum or maximum)',
      explanation: 'Vertex form centers the squared term at x = h, where y reaches its extreme value k.',
    },
    {
      id: 'q_quad_4',
      quizId: 'quiz_quadratics',
      questionText: 'For 2x² + 4x + 5 = 0, what is the value of the discriminant b² - 4ac?',
      options: ['-24 (no real roots)', '16 (two real roots)', '0 (one root)', '56 (two real roots)'],
      correctAnswer: '-24 (no real roots)',
      explanation: '4² - 4(2)(5) = 16 - 40 = -24, which is negative so the curve stays above the x-axis.',
    },

    // Newton Dynamics
    {
      id: 'q_newt_1',
      quizId: 'quiz_newton',
      questionText: 'On a frictionless ramp tilted at angle θ above horizontal, what is the magnitude of the normal force on a block of mass m?',
      options: ['mg', 'mg sin(θ)', 'mg cos(θ)', 'mg tan(θ)'],
      correctAnswer: 'mg cos(θ)',
      explanation: 'Perpendicular to the slope, the normal force balances the perpendicular component of weight, mg cos(θ).',
    },
    {
      id: 'q_newt_2',
      quizId: 'quiz_newton',
      questionText: 'Which quantity is always conserved in an isolated collision between two carts, whether elastic or inelastic?',
      options: ['Kinetic energy', 'Total linear momentum', 'Velocity of the heavier cart', 'Friction heat'],
      correctAnswer: 'Total linear momentum',
      explanation: 'With zero net external impulse, total momentum m₁v₁ + m₂v₂ remains constant even when kinetic energy dissipates.',
    },
    {
      id: 'q_newt_3',
      quizId: 'quiz_newton',
      questionText: 'A crate moves across a flat floor at steady constant velocity while being pushed horizontally. What must the net horizontal force be?',
      options: ['Equal to the crate weight', 'Zero', 'Increasing every second', 'Double the friction force'],
      correctAnswer: 'Zero',
      explanation: 'Constant velocity means zero acceleration, so by F_net = ma, the push and friction balance out to zero net force.',
    },

    // Graphs
    {
      id: 'q_graph_1',
      quizId: 'quiz_graphs',
      questionText: 'Which data structure drives Breadth-First Search (BFS) to ensure shortest hop counts on unweighted graphs?',
      options: ['A LIFO stack', 'A FIFO queue', 'A hash-only array with no ordering', 'A binary search tree'],
      correctAnswer: 'A FIFO queue',
      explanation: 'A First-In, First-Out queue processes every vertex at depth k before any vertex at depth k + 1.',
    },
    {
      id: 'q_graph_2',
      quizId: 'quiz_graphs',
      questionText: 'Why must graph traversal maintain a visited set?',
      options: [
        'To sort vertices alphabetically',
        'To prevent revisiting nodes infinitely when the graph contains cycles',
        'To double memory usage intentionally',
        'Because trees cannot have roots',
      ],
      correctAnswer: 'To prevent revisiting nodes infinitely when the graph contains cycles',
      explanation: 'Unlike trees, general graphs can loop back to earlier vertices; tracking visited nodes stops infinite cycling.',
    },
    {
      id: 'q_graph_3',
      quizId: 'quiz_graphs',
      questionText: 'Which task naturally fits Depth-First Search (DFS) over BFS?',
      options: [
        'Finding minimum flight hops between two airports',
        'Generating a topological ordering of build dependencies',
        'Broadcasting to immediate neighbors one ring at a time',
        'Measuring shortest unweighted distance',
      ],
      correctAnswer: 'Generating a topological ordering of build dependencies',
      explanation: 'DFS post-order finishes all prerequisites before recording a dependent task, yielding topological sort cleanly.',
    },

    // Ratios
    {
      id: 'q_rat_1',
      quizId: 'quiz_ratios',
      questionText: 'Tap A fills a tank in 3 hours and Tap B fills it in 6 hours. Working together, how long do they take?',
      options: ['4.5 hours', '2 hours', '1.5 hours', '3 hours'],
      correctAnswer: '2 hours',
      explanation: 'Combined rate is 1/3 + 1/6 = 3/6 = 1/2 tank per hour, so the full tank takes 2 hours.',
    },
    {
      id: 'q_rat_2',
      quizId: 'quiz_ratios',
      questionText: 'A 20 L juice blend is fruit and water in a 3:2 ratio. How many litres of fruit are in the blend?',
      options: ['8 L', '10 L', '12 L', '15 L'],
      correctAnswer: '12 L',
      explanation: '3 + 2 = 5 equal parts of 4 L each; 3 parts fruit equals 3 × 4 = 12 litres.',
    },
    {
      id: 'q_rat_3',
      quizId: 'quiz_ratios',
      questionText: 'If 5 notebooks cost 175, how much do 8 identical notebooks cost?',
      options: ['260', '280', '300', '245'],
      correctAnswer: '280',
      explanation: 'One notebook costs 175 / 5 = 35, so 8 notebooks cost 8 × 35 = 280.',
    },

    // Early Learning Patterns
    {
      id: 'q_early_1',
      quizId: 'quiz_early_patterns',
      questionText: 'In the pattern: Circle, Square, Circle, Square, Circle — what shape comes next?',
      options: ['Triangle', 'Square', 'Star', 'Circle'],
      correctAnswer: 'Square',
      explanation: 'Circle and Square take turns one after the other (AB pattern), so Square follows Circle.',
    },
    {
      id: 'q_early_2',
      quizId: 'quiz_early_patterns',
      questionText: 'Look at this colour rhythm: Red, Blue, Yellow, Red, Blue, ... Which colour finishes the group?',
      options: ['Green', 'Yellow', 'Red', 'Blue'],
      correctAnswer: 'Yellow',
      explanation: 'Every group of three repeats Red, Blue, Yellow.',
    },
    {
      id: 'q_early_3',
      quizId: 'quiz_early_patterns',
      questionText: 'Which set shows an AAB repeating rhythm?',
      options: [
        'Clap, Clap, Tap, Clap, Clap, Tap',
        'Clap, Tap, Clap, Tap',
        'Red, Blue, Green, Orange',
        'One, Two, Three, Four',
      ],
      correctAnswer: 'Clap, Clap, Tap, Clap, Clap, Tap',
      explanation: 'Two of the first sound followed by one of the second makes an AAB rhythm.',
    },

    // Foundation Grammar
    {
      id: 'q_found_1',
      quizId: 'quiz_foundation_grammar',
      questionText: 'In the sentence "Please water the plants before noon", what role does the word "water" play?',
      options: ['Noun', 'Action verb', 'Adjective', 'Pronoun'],
      correctAnswer: 'Action verb',
      explanation: 'Here "water" tells someone what action to perform on the plants, so it acts as a verb.',
    },
    {
      id: 'q_found_2',
      quizId: 'quiz_foundation_grammar',
      questionText: 'Which word in "The bright lantern lit the quiet street" is an adjective describing the lantern?',
      options: ['lit', 'bright', 'street', 'the'],
      correctAnswer: 'bright',
      explanation: '"Bright" describes the noun "lantern" by telling what kind of lantern it is.',
    },
    {
      id: 'q_found_3',
      quizId: 'quiz_foundation_grammar',
      questionText: 'What question does an adverb usually answer?',
      options: [
        'Who owns the book?',
        'How, when, or where an action happens',
        'How many letters are in the alphabet',
        'Only the colour of an object',
      ],
      correctAnswer: 'How, when, or where an action happens',
      explanation: 'Adverbs modify verbs, adjectives, or other adverbs by explaining how, when, or where.',
    },
  ];

  // Seed Maya's historical activity so Report Analysis & Ledger show multi-session continuity
  const pastAttemptId = 'att_seed_maya_1';
  const pastAttemptId2 = 'att_seed_maya_2';
  const quizAttempts = [
    {
      id: pastAttemptId,
      quizId: 'quiz_photosynthesis',
      userId: learnerId,
      score: 3,
      total: 4,
      startedAt: '2026-12-09T15:00:00.000Z',
      submittedAt: '2026-12-09T15:04:12.000Z',
    },
    {
      id: pastAttemptId2,
      quizId: 'quiz_loops',
      userId: learnerId,
      score: 2,
      total: 4,
      startedAt: '2026-12-11T16:10:00.000Z',
      submittedAt: '2026-12-11T16:15:30.000Z',
    },
  ];

  const userAnswers = [
    { id: 'ans_seed_1', attemptId: pastAttemptId, questionId: 'q_photo_1', answer: 'Stomata', isCorrect: true },
    {
      id: 'ans_seed_2',
      attemptId: pastAttemptId,
      questionId: 'q_photo_2',
      answer: 'Chlorophyll reflects green wavelengths while absorbing red and blue light',
      isCorrect: true,
    },
    { id: 'ans_seed_3', attemptId: pastAttemptId, questionId: 'q_photo_3', answer: 'Oxygen', isCorrect: true },
    {
      id: 'ans_seed_4',
      attemptId: pastAttemptId,
      questionId: 'q_photo_4',
      answer: 'Photosynthesis accelerates indefinitely',
      isCorrect: false,
    },
  ];

  const pointTransactions: PointTransaction[] = [
    {
      id: 'pt_seed_1',
      userId: learnerId,
      activityType: 'resource_read',
      referenceId: 'res_photosynthesis_guide',
      description: 'Completed study guide: How Leaves Turn Sunlight into Stored Energy',
      points: 15,
      createdAt: '2026-12-09T14:55:00.000Z',
      idempotencyKey: `resource_read:${learnerId}:res_photosynthesis_guide`,
    },
    {
      id: 'pt_seed_2',
      userId: learnerId,
      activityType: 'quiz_complete',
      referenceId: pastAttemptId,
      description: 'Completed quiz: Photosynthesis & Leaf Mechanics Check (3/4)',
      points: 35,
      createdAt: '2026-12-09T15:04:12.000Z',
      idempotencyKey: `quiz_complete:${pastAttemptId}`,
    },
    {
      id: 'pt_seed_3',
      userId: learnerId,
      activityType: 'quiz_complete',
      referenceId: pastAttemptId2,
      description: 'Completed quiz: Loops, Counters & Branching Quiz (2/4)',
      points: 30,
      createdAt: '2026-12-11T16:15:30.000Z',
      idempotencyKey: `quiz_complete:${pastAttemptId2}`,
    },
    {
      id: 'pt_seed_4',
      userId: learnerId,
      activityType: 'game_complete',
      referenceId: 'game_logic_trace',
      description: 'Completed practice game: Code Flow & Loop Tracer (4/5)',
      points: 20,
      createdAt: '2026-12-12T10:20:00.000Z',
      idempotencyKey: `game_complete:${learnerId}:game_logic_trace:seed`,
    },
  ];

  const personalNotes = [
    {
      id: 'note_seed_1',
      userId: learnerId,
      title: 'Photosynthesis Equation Flash Note',
      topicLabel: 'Life & Earth Science',
      fileName: 'photosynthesis-summary.md',
      mimeType: 'text/markdown',
      sizeBytes: 214,
      contentText:
        '6 CO2 + 6 H2O + Sunlight -> C6H12O6 + 6 O2.\nRemember: Stomata let CO2 in and O2 out; guard cells close when the leaf loses too much water.',
      createdAt: '2026-12-09T15:10:00.000Z',
    },
  ];

  const auditEvents = [
    {
      id: 'aud_seed_1',
      actorId: adminId,
      actorName: 'Arjun Mehta',
      action: 'PUBLISH_RESOURCE',
      targetType: 'resource',
      targetId: 'res_early_patterns',
      summary: 'Published "Spotting Colour and Shape Rhythms Around Us"',
      createdAt: '2026-12-08T08:31:00.000Z',
    },
  ];

  return {
    users: [
      {
        id: learnerId,
        name: 'Maya Patel',
        email: 'maya.patel@eduana.local',
        passwordHash: hashPassword('LearnerPass!2026'),
        role: 'learner',
        status: 'active',
        createdAt: now,
      },
      {
        id: adminId,
        name: 'Arjun Mehta',
        email: 'arjun.mehta@eduana.local',
        passwordHash: hashPassword('AdminPass!2026'),
        role: 'admin',
        status: 'active',
        createdAt: now,
      },
    ],
    profiles: [
      {
        userId: learnerId,
        learningBandId: 'band_middle',
        levelId: 'lvl_grade7',
        preferredLanguage: 'English',
        studyGoal: 'Strengthen science concepts and introductory coding logic',
      },
      {
        userId: adminId,
        learningBandId: 'band_secondary',
        levelId: 'lvl_grade10',
        preferredLanguage: 'English',
        studyGoal: 'Curriculum review and quality assurance',
      },
    ],
    learningBands,
    levels,
    subjects,
    topics,
    resources,
    quizzes,
    questions,
    quizAttempts,
    userAnswers,
    pointTransactions,
    personalNotes,
    auditEvents,
    passwordResets: [],
    gameSessions: [],
    coinTransactions: [
      {
        id: 'coin_seed_maya',
        userId: learnerId,
        delta: 40,
        reason: 'Starter practice coin reserve',
        createdAt: now,
        idempotencyKey: 'seed:coins:maya',
      },
    ],
    dailyChallengeAttempts: [],
  };
}

let cachedDb: EduAnaDatabase | null = null;

function ensureSeedCurriculum(db: EduAnaDatabase): boolean {
  const seed = createSeedDatabase();
  let changed = false;

  if (!Array.isArray(db.gameSessions)) {
    db.gameSessions = [];
    changed = true;
  }
  if (!Array.isArray(db.coinTransactions)) {
    db.coinTransactions = [];
    changed = true;
  }
  if (!Array.isArray(db.dailyChallengeAttempts)) {
    db.dailyChallengeAttempts = [];
    changed = true;
  }

  const mergeMissing = <T extends { id: string }>(target: T[], source: T[]) => {
    const existing = new Set(target.map((x) => x.id));
    for (const item of source) {
      if (!existing.has(item.id)) {
        target.push(item);
        changed = true;
      }
    }
  };

  mergeMissing(db.learningBands, seed.learningBands);
  mergeMissing(db.levels, seed.levels);
  mergeMissing(db.subjects, seed.subjects);
  mergeMissing(db.topics, seed.topics);
  mergeMissing(db.resources, seed.resources);
  mergeMissing(db.quizzes, seed.quizzes);
  mergeMissing(db.questions, seed.questions);
  mergeMissing(db.quizAttempts, seed.quizAttempts);
  mergeMissing(db.pointTransactions, seed.pointTransactions);
  mergeMissing(db.coinTransactions, seed.coinTransactions);

  return changed;
}

export function getDb(): EduAnaDatabase {
  if (cachedDb) return cachedDb;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      cachedDb = JSON.parse(raw) as EduAnaDatabase;
      if (ensureSeedCurriculum(cachedDb)) {
        saveDb(cachedDb);
      }
      return cachedDb;
    } catch {
      // Fall back to fresh seed if JSON was corrupted
    }
  }
  cachedDb = createSeedDatabase();
  saveDb(cachedDb);
  return cachedDb;
}

export function saveDb(db: EduAnaDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
  cachedDb = db;
}

export function awardPointsOnce(
  db: EduAnaDatabase,
  params: {
    userId: string;
    activityType: ActivityType;
    referenceId: string;
    description: string;
    points: number;
    idempotencyKey: string;
  }
): { awarded: boolean; transaction: PointTransaction } {
  const existing = db.pointTransactions.find(
    (t) => t.idempotencyKey === params.idempotencyKey
  );
  if (existing) {
    return { awarded: false, transaction: existing };
  }

  const tx: PointTransaction = {
    id: `pt_${crypto.randomUUID().slice(0, 10)}`,
    userId: params.userId,
    activityType: params.activityType,
    referenceId: params.referenceId,
    description: params.description,
    points: params.points,
    createdAt: new Date().toISOString(),
    idempotencyKey: params.idempotencyKey,
  };
  db.pointTransactions.push(tx);
  saveDb(db);
  return { awarded: true, transaction: tx };
}

export function getUserTotalPoints(db: EduAnaDatabase, userId: string): number {
  return db.pointTransactions
    .filter((t) => t.userId === userId)
    .reduce((sum, t) => sum + t.points, 0);
}

export function getUserCoins(db: EduAnaDatabase, userId: string): number {
  return Math.max(
    0,
    db.coinTransactions
      .filter((c) => c.userId === userId)
      .reduce((sum, c) => sum + c.delta, 0)
  );
}

export function awardCoinsOnce(
  db: EduAnaDatabase,
  params: {
    userId: string;
    delta: number;
    reason: string;
    idempotencyKey: string;
  }
): { applied: boolean; balance: number } {
  const existing = db.coinTransactions.find(
    (c) => c.idempotencyKey === params.idempotencyKey
  );
  if (existing) {
    return { applied: false, balance: getUserCoins(db, params.userId) };
  }
  const tx: CoinTransactionRecord = {
    id: `coin_${crypto.randomUUID().slice(0, 10)}`,
    userId: params.userId,
    delta: params.delta,
    reason: params.reason,
    createdAt: new Date().toISOString(),
    idempotencyKey: params.idempotencyKey,
  };
  db.coinTransactions.push(tx);
  saveDb(db);
  return { applied: true, balance: getUserCoins(db, params.userId) };
}
