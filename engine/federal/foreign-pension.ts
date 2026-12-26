// CRA lines 11500 and 25600. See docs/foreign-pension-2025.md.
import type { AddedLine } from '../added-lines';
import { EntryError } from '../entry-error';
import { usSocialSecurity } from '../input/sections/foreignPensions';
import type { SupportedTaxInput } from '../input/types';
import { add, ZERO } from '../money';
import { applyRate } from '../rate';
import type { RateFile } from '../rate-file';
import { federalRates, show, worksheet, type Source } from './worksheet';

export function foreignPayments(input: SupportedTaxInput) {
  return input.foreignPensions.flatMap((p, i) => p.amount
    ? [{ input: `foreignPensions[${i}].amount`, conditions: `foreignPensions[${i}].meetsConditions`, amount: p.amount }] : []);
}

// T1032 needs D1 row 2 before Step 4. Calculate from the same entries both times.
// One rate for the year's combined Social Security benefits, rounded once.
export function treatyDeduction(input: SupportedTaxInput, federal: RateFile) {
  let gross = ZERO, entered = ZERO, longTerm = false;
  const sources: Source[] = [];
  const parts: string[] = [];
  input.foreignPensions.forEach((p, i) => {
    if (!p.amount) return;
    const field = (key: string) => ({ input: `foreignPensions[${i}].${key}` });
    sources.push(field('country'), field('kind'));
    if (usSocialSecurity(p)) {
      gross = add(gross, p.amount);
      longTerm = p.longTerm === true;
      sources.push(field('amount'), field('longTerm'));
    } else {
      entered = add(entered, p.exemptAmount!);
      parts.push(show(p.exemptAmount!));
      sources.push(field('exemptAmount'));
    }
  });
  if (!sources.length) return null;
  let amount = entered;
  if (gross) {
    const rate = federalRates(federal, input.taxYear).rate(longTerm ? 'usSocialSecurityLongTermRate' : 'usSocialSecurityExemptionRate');
    amount = add(entered, applyRate(gross, rate.rate));
    parts.unshift(`${rate.rate.text} of ${show(gross)} in U.S. Social Security`);
    sources.push(rate, { rateId: 'usSocialSecurityContinuityDate', jurisdiction: 'federal' });
  }
  return { amount, applies: !!(gross || entered), working: 'Foreign pension treaty exemption: ' + parts.join(' + '), sources };
}

export const foreignPensionDeduction: AddedLine = (input, { federal }) => draft => {
  const deduction = treatyDeduction(input, federal);
  // Last deduction in Step 4. Check 25700 even when only 25400 applies.
  if (!deduction?.applies && !draft.find('T1', '25400')) return null;
  const total = ['24400', '24900', '25000', '25100', '25200', '25300', '25395', '25400', '25500']
    .reduce((sum, id) => sum + BigInt(draft.find('T1', id)?.amount ?? ZERO), BigInt(deduction?.amount ?? ZERO));
  if (total > BigInt(Number.MAX_SAFE_INTEGER)) {
    if (deduction?.amount) throw new EntryError('foreignPensions',
      'The deductions on line 25700 are too large together. Check the treaty amount and your other deductions.');
    throw new EntryError('capitalGainsDeduction',
      'The deductions on line 25700 are too large together. Check the capital gains deduction and your other deductions.');
  }
  if (!deduction?.applies) return null;
  return worksheet(input.taxYear, 'T1', undefined, draft.lines).money('25600', 'Additional deductions (specify):',
    deduction.amount, deduction.working, [draft.get('T1', '11500'), ...deduction.sources]);
};
