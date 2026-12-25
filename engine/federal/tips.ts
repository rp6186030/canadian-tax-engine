// T1 10400, 5000-R E (25) page 3. See docs/tips-2025.md and docs/clergy-residence-2025.md.
import type { Draft } from '../draft';
import type { SupportedTaxInput } from '../input/types';
import { add, ZERO } from '../money';
import { show, worksheet, type LineAmount, type Source } from './worksheet';

export const tipsIncome = (input: SupportedTaxInput) => (draft: Draft): LineAmount | null => {
  const entry = input.otherEmploymentIncome;
  const housing = input.clergyResidence?.clergyBox30 ?? ZERO;
  const terms: string[] = [];
  const sources: Source[] = [];
  if (entry?.tips || entry?.occasionalEarnings) {
    terms.push(`Tips and gratuities ${show(entry.tips)} plus occasional earnings ${show(entry.occasionalEarnings)}`);
    sources.push({ input: 'otherEmploymentIncome.tips' }, { input: 'otherEmploymentIncome.occasionalEarnings' });
  }
  if (housing) {
    terms.push('T4 box 30 clergy housing and utilities ' + show(housing));
    sources.push({ input: 'clergyResidence.clergyBox30' }, { input: 'clergyResidence.amountsConfirmed' },
      ...input.t4Slips.flatMap((s, i) => s.box30 ? [{ input: `t4Slips[${i}].box30` }] : []));
  }
  if (!terms.length) return null;
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('10400', 'Other employment income',
    add(entry?.tips ?? ZERO, entry?.occasionalEarnings ?? ZERO, housing), terms.join(' plus '), sources);
};
