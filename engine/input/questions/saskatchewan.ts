// Yes means unsupported. When an item is built, remove its question here in the same pull request.
// Saskatchewan credits (5008-C E (25) and 5008-TC E (25)). Those tied to a federal claim are in federal-credits.ts.
import type { Question } from '../reason';

export const SASKATCHEWAN_QUESTIONS = {
  skHomeRenovation: {
    code: 'SK_HOME_RENOVATION', cra: 'SK428 line 58340; Schedule SK(S12)',
    lines: ['SK428 58340'],
    ask: 'Do you want to claim Saskatchewan home renovation expenses?',
    message: 'Saskatchewan home renovation expenses are not covered yet.',
  },
  skPolitical: {
    code: 'SK_POLITICAL', cra: 'SK428 lines 63554 and 73',
    lines: ['SK428 63554', 'SK428 73'],
    ask: 'Do you want to claim Saskatchewan political contributions?',
    message: 'Saskatchewan political contributions are not covered yet.',
  },
  skMineralExploration: {
    code: 'SK_MINERAL_EXPLORATION', cra: 'SK428 line 79; Form T1279',
    lines: ['SK428 79'],
    ask: 'Do you want to claim the Saskatchewan mineral exploration tax credit?',
    message: 'The Saskatchewan mineral exploration tax credit is not covered yet.',
  },
  skGraduateRetention: {
    code: 'SK_GRADUATE_RETENTION', cra: 'SK428 line 63640; Form RC360',
    lines: ['SK428 63640'],
    ask: 'Do you want to claim the Saskatchewan graduate tuition tax credit (Graduate Retention Program)?',
    message: 'The Saskatchewan graduate tuition tax credit is not covered yet.',
  },
  skFertility: {
    code: 'SK_FERTILITY', cra: 'SK479 line 61268; T1 line 47900',
    lines: ['T1 47900', 'SK479 61268'],
    ask: 'Do you want to claim the Saskatchewan fertility treatment tax credit?',
    message: 'The Saskatchewan fertility treatment tax credit is not covered yet.',
  },
  saskatchewanCredits: {
    code: 'SASKATCHEWAN_CREDITS', cra: 'SK428; Form SK479',
    lines: [],
    ask: 'Do you want to claim any other Saskatchewan credit that these questions do not name?',
    message: 'That Saskatchewan credit is not covered yet.',
  },
} as const satisfies Readonly<Record<string, Question>>;
