// CRA T4 slip (25), box 85; RC4065 (2025), private health services plan premiums.
// Checked 2026-12-23; URLs and the reminder-only rule: docs/t4-box85-2025.md.
import { add, ZERO } from '../money';
import type { MedicalExpensesInput } from './sections/medicalExpenses';
import type { T4Slip } from './sections/t4';
import type { Warning } from './types';

const eligibility = 'Your T4 box 85 premiums may be eligible medical expenses if they were paid to a private health services plan. Check the CRA eligibility rules and your selected 12-month period.';
export const T4_MEDICAL_REMINDERS = {
  noClaim: `${eligibility} If eligible, include them in your medical expense total, once. They are not added automatically.`,
  claim: `${eligibility} Check that eligible premiums are included in your medical expense total, once. They are not added automatically.`,
  below: `Your medical expense total is less than the total in box 85 of your T4 slips. ${eligibility} Check that eligible premiums are included in your medical expense total, once. They are not added automatically.`,
} as const;

export function t4MedicalWarnings(slips: readonly T4Slip[], medical: MedicalExpensesInput | null): Warning[] {
  // The T4 reader has already checked this total against the storage limit.
  const total = add(...slips.map(slip => slip.box85));
  if (total === ZERO) return [];
  const expenses = medical?.expenses ?? ZERO;
  const message = expenses === ZERO ? T4_MEDICAL_REMINDERS.noClaim
    : expenses < total ? T4_MEDICAL_REMINDERS.below : T4_MEDICAL_REMINDERS.claim;
  return [{ code: 'T4_MEDICAL_PREMIUMS', field: 'medicalExpenses.expenses', message }];
}
