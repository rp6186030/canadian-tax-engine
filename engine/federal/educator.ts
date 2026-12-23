// Eligible educator school supply tax credit, T1 lines 46800 and 46900: 5000-R E (25) page 8, row 161.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf
import type { Draft } from '../draft';
import type { SupportedTaxInput } from '../input/types';
import { minCents, ZERO } from '../money';
import { applyRate } from '../rate';
import type { RateFiles } from '../rate-file';
import { federalRates, show, worksheet, type LineAmount } from './worksheet';

export const educatorSupplyCredit = (input: SupportedTaxInput, rateFiles: RateFiles) => (draft: Draft): LineAmount | null => {
  const expenses = input.educatorSupplies?.expenses ?? ZERO;
  if (expenses === ZERO) return null;
  const rates = federalRates(rateFiles.federal, draft.taxYear);
  const maximum = rates.amount('educatorSupplyExpensesMax');
  const rate = rates.rate('educatorSupplyCreditRate');
  const t1 = worksheet(draft.taxYear, 'T1', undefined, draft.lines);
  const claimed = t1.money('46800', 'Supplies expenses (maximum $1,000)', minCents(expenses, maximum.amount),
    expenses > maximum.amount ? `Your eligible expenses are limited to ${show(maximum.amount)}` : 'Your eligible expenses',
    [{ input: 'educatorSupplies.expenses' }, maximum]);
  return t1.money('46900', 'Eligible educator school supply tax credit', applyRate(claimed.amount, rate.rate),
    `${show(claimed.amount)} times ${rate.rate.text}`, [claimed, rate]);
};
