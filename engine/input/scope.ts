// What this tool cannot handle yet. Reasons that belong to one slip or claim are in sections/.
// Sources: docs/line-map-2025-sk.md sections 7 and 8, PLAN.md and DECISIONS.md.
import { DEDUCTION_QUESTIONS } from './questions/deductions';
import { FEDERAL_CREDIT_QUESTIONS } from './questions/federal-credits';
import { INCOME_QUESTIONS } from './questions/income';
import { SASKATCHEWAN_QUESTIONS } from './questions/saskatchewan';
import { CHILD_SCOPE } from './questions/children';
import { PARTNER_SCOPE } from './questions/partner';
import { SITUATION_QUESTIONS } from './questions/situation';
import type { Reason } from './reason';

export type { Reason } from './reason';

// Every question must be answered. Yes means unsupported.
export const QUESTIONS = {
  ...INCOME_QUESTIONS,
  ...DEDUCTION_QUESTIONS,
  ...FEDERAL_CREDIT_QUESTIONS,
  ...SASKATCHEWAN_QUESTIONS,
  ...SITUATION_QUESTIONS,
  ...PARTNER_SCOPE,
  ...CHILD_SCOPE,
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
export const DEPENDANTS_REASON: Reason = {
  code: 'DEPENDANTS', cra: 'Schedule 5; T1 lines 30400 to 30500',
  lines: ['T1 30425'],
  message: 'BrightTax cannot estimate this dependant claim. If you had no spouse or common-law partner and lived with an adult you support, check lines 30400 and 58160. BrightTax cannot work out an eligible dependant claim for an infirm adult or split a claim.',
};
