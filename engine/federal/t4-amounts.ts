// T1 page 3 and T777. Sources checked 2026-12-25 in docs/t4-amounts-2025.md.
import type { AddedLine } from '../added-lines';
import type { Draft } from '../draft';
import { claimsVolunteerCredit } from '../input/sections/volunteer';
import type { SupportedTaxInput, Warning } from '../input/types';
import { add } from '../money';
import { show, worksheet } from './worksheet';

export const volunteerPay = (input: SupportedTaxInput) => input.t4Slips.flatMap((s, i) =>
  s.box87 ? [{ line: '10100' as const, input: `t4Slips[${i}].box87`, amount: s.box87 }] : []);

export const exemptPay: AddedLine = input => draft => {
  const pay = volunteerPay(input);
  if (!pay.length || claimsVolunteerCredit(input)) return null;
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('10105', 'Tax-exempt income for emergency services volunteers',
    add(...pay.map(p => p.amount)), 'Exempt T4 box 87 amounts: ' + pay.map(p => show(p.amount)).join(' + '),
    [...pay.map(p => ({ input: p.input })), { input: 'volunteer' }]);
};

export const planContributions: AddedLine = ({ wageLossReplacement: plan }) => draft => {
  if (!plan?.contributions) return null;
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('10130', 'Wage-loss replacement contributions',
    plan.contributions, 'Total employee contributions shown on the plan records', [{ input: 'wageLossReplacement.contributions' }]);
};

export function t4Warnings(input: SupportedTaxInput, draft: Draft): Warning[] {
  const notes: Warning[] = [];
  if (input.t4Slips.some(slip => slip.box87)) notes.push({
    code: 'VOLUNTEER_CHOICE', field: 't4Slips',
    message: 'If you qualify for a federal firefighter or search and rescue amount, compare it with the exemption. Claiming the amount makes all box 87 pay taxable. You may save more with the other choice.',
  });
  if (draft.find('T1', '10105') && draft.lines.some(({ ref }) => ref.form === 'Schedule 6' && ref.line === '38105')) notes.push({
    code: 'CWB_EXEMPT_CHOICE', field: 'canadaWorkersBenefit.includeExemptIncome',
    message: 'Compare both choices for exempt volunteer pay on Schedule 6. Including it changes both working income and adjusted net income, so either choice could give you a larger benefit.',
  });
  if (input.employmentExpenses?.method === 'commission' && draft.get('T777', '17').amount > draft.get('T1', '10120').amount) notes.push({
    code: 'COMMISSION_LIMIT', field: 'employmentExpenses.method',
    message: 'Your commissions limit this deduction. The salaried method may allow more because it has no commission limit. Compare both methods using only the costs each allows.',
  });
  return notes;
}
