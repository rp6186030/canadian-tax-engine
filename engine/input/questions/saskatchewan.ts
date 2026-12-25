// Yes means unsupported. When an item is built, remove its question here in the same pull request.
// Saskatchewan credits (5008-C E (25) and 5008-TC E (25)). Those tied to a federal claim are in federal-credits.ts.
import type { Question } from '../reason';

export const SASKATCHEWAN_QUESTIONS = {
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
  saskatchewanCredits: {
    code: 'SASKATCHEWAN_CREDITS', cra: 'SK428; Form SK479',
    lines: ['SK479 59800'],
    ask: 'Do you want to claim any other Saskatchewan credit that these questions do not name? Leave out the active families benefit if you listed children. Check it separately on Form SK479. Answer yes if you are unsure.',
    message: 'That Saskatchewan credit is not covered yet.',
  },
} as const satisfies Readonly<Record<string, Question>>;
