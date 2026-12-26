// SK428 E (25), page 3, lines 65 and 68. See docs/minimum-tax-2025.md.
import type { AddedLine } from '../added-lines';
import { line } from '../federal/minimum-tax-lines';
import { ratesFor, show, worksheet } from '../federal/worksheet';
import { subtract } from '../money';
import { applyRate } from '../rate';

export const skCarryover: AddedLine = (_, files) => draft => {
  const used = draft.find('T1', '40427');
  if (!used) return null;
  const rate = ratesFor('saskatchewan', files.saskatchewan, draft.taxYear).rate('minimumTaxRate');
  return worksheet(draft.taxYear, 'SK428', undefined, draft.lines).money('61540', 'Saskatchewan minimum tax carryover:',
    applyRate(used.amount, rate.rate), `T1 line 40427: ${show(used.amount)} times ${rate.rate.text}`, [used, rate]);
};

export const skAdditionalTax: AddedLine = (_, files) => draft => {
  if (!draft.lines.some(l => l.ref.form === 'T691' && l.ref.part === 'Part 7')) return null;
  const first = line(draft, 7, 1);
  const second = line(draft, 7, 2);
  const rate = ratesFor('saskatchewan', files.saskatchewan, draft.taxYear).rate('minimumTaxRate');
  return worksheet(draft.taxYear, 'SK428', undefined, draft.lines).money('68', 'Saskatchewan additional tax for minimum tax purposes:',
    applyRate(subtract(first.amount, second.amount), rate.rate),
    `Form T691 Part 7: (${show(first.amount)} minus ${show(second.amount)}) times ${rate.rate.text}`, [first, second, rate]);
};
