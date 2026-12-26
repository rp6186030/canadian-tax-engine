// Yes means unsupported. When an item is built, remove its question here in the same pull request.
// Situations that change the return as a whole.
import type { Question } from '../reason';
import { SELF_CPP_MONTH_HELP, STARTED_PENSION } from '../sections/seniors';
import { TUITION_PREVIOUS_PROVINCE_REASON } from '../sections/tuition';

export const SITUATION_QUESTIONS = {
  livedOutsideSaskatchewanAtEndOf2024: {
    ...TUITION_PREVIOUS_PROVINCE_REASON,
    lines: [],
    ask: 'On December 31, 2024, did you live outside Saskatchewan? Answer this before saying you have no tuition. Answer yes even if you have no current fees and no unused amounts on your 2024 notice: Saskatchewan may require a separate calculation using your 2016 federal amounts and later claims.',
  },
  tuitionEligibilityUncertain: {
    code: 'TUITION_ELIGIBILITY_UNRESOLVED', cra: 'Schedule 11; CRA Folio S1-F2-C2',
    lines: [],
    ask: 'Are you unable to confirm that a tuition or examination fee qualifies under the instructions, or do you need a special case that the instructions do not cover? Answer yes if you cannot confirm the eligible amount, institution, course, funding or required documents. Do not guess or enter an unverified amount. Answer no if there are no such fees or all entered fees are confirmed.',
    message: 'Tuition eligibility needs to be confirmed before an estimate can be shown. Check the uncertain fees with the school, exam body or CRA using the conditions in the question.',
  },
  foreignPropertyReporting: {
    code: 'FOREIGN_PROPERTY', cra: 'T1 line 26600; Form T1135',
    lines: [],
    ask: [
      'Did you own or hold specified foreign property with a total cost of more than CAN$100,000 at any time in 2025? Answer yes if you are unsure whether you need Form T1135.',
      '- Examples include money in foreign bank accounts and shares of non-resident companies in a non-registered account.',
      '- Count all such property held at the same time, including property you later sold.',
    ].join('\n'),
    message: 'If you owned or held specified foreign property with a total cost of more than CAN$100,000 at any time in 2025, complete Form T1135, Foreign Income Verification Statement. There are substantial penalties for not filing Form T1135 by the due date. BrightTax does not prepare this form.',
  },
  cppPensionStarted: {
    ...STARTED_PENSION, lines: [],
    ask: 'Did you have employment or self-employment income in 2025 and start a CPP or QPP retirement pension in 2025? Include a January start. Answer yes if you had either kind of income and are unsure when the pension started.',
  },
  cppDisabilityPension: {
    code: 'CPP_QPP_DISABILITY', cra: 'Schedule 8 Part 2, condition (b)',
    lines: [],
    ask: 'Did you have employment or self-employment income in 2025 and receive a CPP or QPP disability pension in any month of 2025? Answer yes if you had either kind of income and are unsure.',
    message: 'A CPP or QPP disability pension changes your CPP months, which is not covered yet.',
  },
  cpt30ElectionOrRevocation: {
    code: 'CPT30_ELECTION', cra: 'Schedule 8 Part 1, lines 50372 and 50374, and Part 2 conditions (c) to (e); Form CPT30',
    lines: [],
    ask: [
      'Are any CPP election details missing for your employment or self-employment in 2025? Answer yes if you are unsure.',
      '- Include an earlier election still in effect or a decision to stop or restart contributions in 2025.',
      '- Answer yes if you need a month on Schedule 8 line 50372 or 50374, even if you also gave your employer Form CPT30.',
      '- Answer no if there was no election or you entered all the details and both lines are blank.',
    ].join('\n'),
    message: 'Check the missing CPP election details. For a CPT30 change, check the month you gave the form to your employer. ' + SELF_CPP_MONTH_HELP,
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
