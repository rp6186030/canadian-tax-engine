// What this tool cannot handle yet. Reasons that belong to one slip or claim are in sections/.
// Sources: docs/line-map-2025-sk.md sections 7 and 8, PLAN.md and DECISIONS.md.
import { DEDUCTION_QUESTIONS } from './questions/deductions';
import { FEDERAL_CREDIT_QUESTIONS } from './questions/federal-credits';
import { INCOME_QUESTIONS } from './questions/income';
import { SASKATCHEWAN_QUESTIONS } from './questions/saskatchewan';
import { SITUATION_QUESTIONS } from './questions/situation';
import type { Reason } from './reason';

export type { Reason } from './reason';

// --- Map 8.1 #1: age 65+ credits are not covered (working default) ---
// Line 30100 is for people born in 1960 or earlier (65 or older at the end of 2025).
export const UNSUPPORTED_FROM_AGE = 65;
export const AGE_REASON: Reason = {
  code: 'AGE_65_OR_OLDER', cra: 'T1 line 30100; SK428 lines 58080 and 58220',
  lines: ['T1 30100', 'SK428 58080', 'SK428 58220'],
  message: 'The age credits for people 65 or older are not covered yet, so the return would be incomplete.',
};

// Every question must be answered. Yes means unsupported.
export const QUESTIONS = {
  ...INCOME_QUESTIONS,
  ...DEDUCTION_QUESTIONS,
  ...FEDERAL_CREDIT_QUESTIONS,
  ...SASKATCHEWAN_QUESTIONS,
  ...SITUATION_QUESTIONS,
} as const;
export type QuestionId = keyof typeof QUESTIONS;

export const TAX_YEAR_REASON: Reason = {
  code: 'TAX_YEAR_NOT_COVERED', cra: 'T1 2025 (5000-R E (25))',
  message: 'Only the 2025 tax year is covered.',
};
export const RESIDENCY_REASON: Reason = {
  code: 'NOT_SASKATCHEWAN_ALL_YEAR', cra: 'T1 page 1; SK428',
  lines: ['T1 44000'],
  message: 'Only people who lived in Saskatchewan for all of 2025 are covered.',
};
export const MARITAL_REASON: Reason = {
  code: 'NOT_SINGLE', cra: 'T1 page 1; Schedule 5',
  lines: ['T1 30300', 'T1 32600', 'SK428 58120', 'SK428 58640'],
  message: 'Only the marital status "single" is covered.',
};
export const DEPENDANTS_REASON: Reason = {
  code: 'DEPENDANTS', cra: 'Schedule 5; T1 lines 30400 to 30500',
  lines: ['T1 30400', 'T1 30425', 'T1 30450', 'T1 30499', 'T1 30500', 'SK428 58160', 'SK428 58200', 'SK428 58209', 'SK428 58210', 'SK428 58400', 'SK479 59800'],
  message: 'Returns with dependants are not covered yet.',
};
