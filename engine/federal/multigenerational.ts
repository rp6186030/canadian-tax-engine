// 5000-S12 E (25), page 3; T1 line 45355. Sources checked 2026-12-23.
import type { Draft } from '../draft';
import type { SupportedTaxInput } from '../input/types';
import { add, minCents, subtract, ZERO } from '../money';
import { applyRate } from '../rate';
import type { RateFiles } from '../rate-file';
import { federalRates, show, worksheet, type LineAmount } from './worksheet';

export const multigenerationalCredit = (input: SupportedTaxInput, rateFiles: RateFiles) => (draft: Draft): LineAmount | null => {
  const rates = federalRates(rateFiles.federal, draft.taxYear);
  const maximum = rates.amount('multigenerationalExpensesMax');
  const parts = input.multigenerationalRenovations.flatMap((item, index) => {
    if (item.expenses === ZERO) return [];
    const sheet = worksheet(draft.taxYear, 'Schedule 12', `Renovation ${index + 1}`, draft.lines);
    const path = `multigenerationalRenovations[${index}]`;
    const l1 = sheet.money('1', 'Total qualifying expenditures', item.expenses,
      'Your qualifying expenses for this renovation, including applicable taxes', [{ input: `${path}.expenses` }]);
    const l2 = sheet.money('2', 'Any amount that can reasonably be considered to be reimbursed (including government assistance received or receivable) included in the amount on line 1',
      item.reimbursed, 'Reimbursements and assistance included in line 1', [{ input: `${path}.reimbursed` }]);
    const l3 = sheet.money('3', 'Line 1 minus line 2 (maximum $50,000 per qualifying renovation)',
      minCents(subtract(l1.amount, l2.amount), maximum.amount),
      `Lesser of ${show(l1.amount)} minus ${show(l2.amount)} and ${show(maximum.amount)}`, [l1, l2, maximum]);
    const l4 = sheet.money('4', 'Maximum amount per qualifying renovation', maximum.amount,
      'Maximum printed on Schedule 12, line 4', [maximum]);
    const l5 = sheet.money('5', 'Amount of eligible expenses being claimed by other eligible individuals', item.claimedByOthers,
      'Other eligible individuals\' expense claims for this renovation', [{ input: `${path}.claimedByOthers` }]);
    const l6 = sheet.money('6', 'Line 4 minus line 5', subtract(l4.amount, l5.amount),
      `${show(l4.amount)} minus ${show(l5.amount)}`, [l4, l5]);
    return [sheet.money('7', 'Your qualifying expenditures for the qualifying renovation', minCents(l3.amount, l6.amount),
      `Lesser of ${show(l3.amount)} and ${show(l6.amount)}`, [l3, l6])];
  });
  if (parts.length === 0) return null;
  const sheet = worksheet(draft.taxYear, 'Schedule 12', undefined, draft.lines);
  const total = sheet.money('45354', 'Your total qualifying expenditures', parts.reduce((total, part) => add(total, part.amount), ZERO),
    'Add line 7 for each qualifying renovation', parts);
  const rate = rates.rate('multigenerationalCreditRate');
  const credit = sheet.money('10', 'Multigenerational home renovation tax credit (maximum $7,250 per qualifying renovation)',
    applyRate(total.amount, rate.rate), `${show(total.amount)} times ${rate.rate.text}`, [total, rate]);
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('45355',
    'Multigenerational home renovation tax credit (MHRTC) (complete Schedule 12)', credit.amount,
    'Schedule 12, line 10', [credit]);
};
