// Yes means unsupported. When an item is built, remove its question here in the same pull request.
// Situations that change the return as a whole.
import type { Question } from '../reason';

export const SITUATION_QUESTIONS = {
  foreignPropertyReporting: {
    code: 'FOREIGN_PROPERTY', cra: 'T1 line 26600; Form T1135',
    lines: [],
    ask: 'Did you own specified foreign property that you must report on Form T1135?',
    message: 'Foreign property reporting is not covered yet.',
  },
  cppDisabilityPension: {
    code: 'CPP_QPP_DISABILITY', cra: 'Schedule 8 Part 2, condition (b)',
    lines: [],
    ask: 'Did you receive a CPP or QPP disability pension in any month of 2025?',
    message: 'A CPP or QPP disability pension changes your CPP months, which is not covered yet.',
  },
  cpt30ElectionOrRevocation: {
    code: 'CPT30_ELECTION', cra: 'Schedule 8 Part 2, conditions (c), (d) and (e); Form CPT30',
    lines: [],
    ask: 'Did you elect to stop CPP contributions or revoke that election in 2025, or is an earlier election still in effect?',
    message: 'Elections to stop or restart CPP contributions are not covered yet.',
  },
  cpt20Election: {
    code: 'CPT20_ELECTION', cra: 'Schedule 8 lines 50373 and 50399; Form CPT20',
    lines: [],
    ask: 'Are you electing to pay additional CPP contributions on Form CPT20?',
    message: 'Paying additional CPP contributions is not covered yet.',
  },
  diedIn2025: {
    code: 'DEATH_IN_YEAR', cra: 'Schedule 8 Part 2, condition (h)',
    lines: [],
    ask: 'Is this return for a person who died in 2025?',
    message: 'A return for a person who died in the year is not covered.',
  },
} as const satisfies Readonly<Record<string, Question>>;
