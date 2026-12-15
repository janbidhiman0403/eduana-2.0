export const VISUAL_ASSETS = {
  heroDesk: '/src/assets/images/hero_study_desk_1797261122096.jpg',
  earlyFoundation: '/src/assets/images/stage_early_foundation_1797261123327.jpg',
  schoolScience: '/src/assets/images/stage_school_science_1797261122043.jpg',
  codingAlgorithms: '/src/assets/images/stage_coding_algorithms_1797261123757.jpg',
  competitiveAptitude: '/src/assets/images/stage_competitive_aptitude_1797261123700.jpg',
  reportMastery: '/src/assets/images/report_mastery_banner_1797261123907.jpg',
} as const;

export function getVisualForBand(bandId?: string, subjectName?: string): {
  src: string;
  alt: string;
} {
  const subj = (subjectName || '').toLowerCase();
  if (
    subj.includes('program') ||
    subj.includes('computer') ||
    subj.includes('data structure') ||
    subj.includes('algorithm')
  ) {
    return {
      src: VISUAL_ASSETS.codingAlgorithms,
      alt: 'Architectural blueprint of modular logic blocks and data pathways',
    };
  }
  if (
    subj.includes('aptitude') ||
    subj.includes('math') ||
    subj.includes('calculus') ||
    subj.includes('quantitative') ||
    subj.includes('reasoning')
  ) {
    return {
      src: VISUAL_ASSETS.competitiveAptitude,
      alt: 'Graph paper, brass ruler, sand timer, and structured study cards',
    };
  }
  if (
    subj.includes('biology') ||
    subj.includes('science') ||
    subj.includes('physics') ||
    subj.includes('chemistry') ||
    subj.includes('optics')
  ) {
    return {
      src: VISUAL_ASSETS.schoolScience,
      alt: 'Scientific botanical leaf cross-section and prism optics illustration',
    };
  }

  switch (bandId) {
    case 'band_early':
    case 'band_foundation':
      return {
        src: VISUAL_ASSETS.earlyFoundation,
        alt: 'Colourful wooden geometric blocks, pattern tiles, and counting beads on a birch table',
      };
    case 'band_middle':
    case 'band_secondary':
    case 'band_senior':
      return {
        src: VISUAL_ASSETS.schoolScience,
        alt: 'Scientific botanical leaf cross-section and prism optics illustration',
      };
    case 'band_college':
      return {
        src: VISUAL_ASSETS.codingAlgorithms,
        alt: 'Isometric technical blueprint of modular logic blocks and stack layers',
      };
    case 'band_aspirant':
      return {
        src: VISUAL_ASSETS.competitiveAptitude,
        alt: 'Graph paper, brass ruler, sand timer, and study index cards',
      };
    default:
      return {
        src: VISUAL_ASSETS.heroDesk,
        alt: 'Wooden study desk with geometry notebook, brass compass, and natural window light',
      };
  }
}

export function getVisualForGame(
  gameId: string,
  category?: string
): {
  src: string;
  alt: string;
} {
  switch (gameId) {
    case 'memory_master':
    case 'pattern_matcher':
    case 'pattern_master':
    case 'picture_logic':
    case 'spot_the_difference':
    case 'maze_runner':
    case 'sequence_memory':
    case 'sudoku_challenge':
    case 'treasure_hunt':
      return {
        src: VISUAL_ASSETS.earlyFoundation,
        alt: 'Wooden geometric blocks and pattern tiles for visual memory and spatial logic',
      };
    case 'word_wizard':
    case 'word_builder':
    case 'spelling_bee':
    case 'story_creator':
    case 'typing_master':
    case 'grammar_detective':
    case 'avatar_academy':
      return {
        src: VISUAL_ASSETS.heroDesk,
        alt: 'Open notebook and fountain pen on a sunlit wooden study desk',
      };
    case 'code_builder':
    case 'bug_hunter':
    case 'predict_output':
    case 'code_tracer':
    case 'binary_battle':
    case 'flowchart_builder':
    case 'sql_detective':
    case 'algorithm_race':
    case 'cyber_escape_room':
    case 'robot_commander':
    case 'custom_generated':
      return {
        src: VISUAL_ASSETS.codingAlgorithms,
        alt: 'Technical blueprint of logic blocks and execution stack layers',
      };
    case 'quiz_arena':
    case 'human_body_explorer':
    case 'space_mission':
    case 'chemistry_lab':
    case 'map_detective':
    case 'eco_hero':
    case 'physics_simulator':
    case 'learning_kingdom':
      return {
        src: VISUAL_ASSETS.schoolScience,
        alt: 'Scientific botanical cross-section and prism illustration',
      };
    case 'budget_boss':
    case 'startup_simulator':
    case 'knowledge_battle':
    case 'team_mission':
    case 'edu_escape_room':
      return {
        src: VISUAL_ASSETS.reportMastery,
        alt: 'Open notebook with geometric compass and ink charts',
      };
    case 'logic_detective':
    case 'math_battle':
    case 'aptitude_sprint':
    case 'number_ninja':
    case 'fraction_pizza':
    case 'equation_balance':
    case 'math_racer':
    case 'geometry_builder':
    case 'calculation_countdown':
      return {
        src: VISUAL_ASSETS.competitiveAptitude,
        alt: 'Graph paper, brass ruler, and sand timer for mathematics and problem solving',
      };
    default: {
      if (category === 'Coding Games') {
        return {
          src: VISUAL_ASSETS.codingAlgorithms,
          alt: 'Technical blueprint of logic blocks and execution stack layers',
        };
      }
      if (category === 'Science & GK') {
        return {
          src: VISUAL_ASSETS.schoolScience,
          alt: 'Scientific botanical cross-section and prism illustration',
        };
      }
      if (category === 'Creativity & Skills') {
        return {
          src: VISUAL_ASSETS.heroDesk,
          alt: 'Open notebook and fountain pen on a sunlit wooden study desk',
        };
      }
      return {
        src: VISUAL_ASSETS.competitiveAptitude,
        alt: 'Graph paper, brass ruler, and sand timer for timed problem solving',
      };
    }
  }
}
