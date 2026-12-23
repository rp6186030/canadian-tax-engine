// Saskatchewan home renovation expenses, Schedule SK(S12) (5008-S12 E (25)) and SK428 line 58340
// (5008-C E (25) page 2, row 29).
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s12/5008-s12-25e.pdf
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf
// Footnote (1): the $6,000 maximum applies only if you and all eligible family members were 65 or
// older at the end of the year. People 65 or older are still blocked in scope.ts, so that maximum
// is not reachable through calculateReturn yet, but is checked here against birthYear and tested.
import type { Draft } from '../draft';
import { ratesFor, show, worksheet, type LineAmount } from '../federal/worksheet';
import type { SupportedTaxInput } from '../input/types';
import { floorAtZero, minCents, subtract, ZERO } from '../money';
import type { RateFiles } from '../rate-file';

const SENIOR_AGE = 65;

export const skHomeRenovationExpenses = (input: SupportedTaxInput, rateFiles: RateFiles) => (draft: Draft): LineAmount | null => {
  const claim = input.skHomeRenovation;
  if (claim === null || claim.expenses === ZERO) return null;

  const rates = ratesFor('saskatchewan', rateFiles.saskatchewan, draft.taxYear);
  const senior = claim.allFamilyMembers65OrOlder && input.taxYear - input.birthYear >= SENIOR_AGE;
  const maximum = rates.amount(senior ? 'homeRenovationSeniorExpensesMax' : 'homeRenovationExpensesMax');
  const base = rates.amount('homeRenovationBaseAmount');

  const s12 = worksheet(draft.taxYear, 'Schedule SK(S12)', undefined, draft.lines);
  const capped = minCents(claim.expenses, maximum.amount);
  const row1Working = claim.expenses > maximum.amount
    ? (senior
      ? `Your eligible expenses are limited to ${show(maximum.amount)} (you and all eligible family members were 65 or older at the end of the year)`
      : `Your eligible expenses are limited to ${show(maximum.amount)}`)
    : 'Your eligible expenses';
  const l1 = s12.money('1', 'Total eligible expenses', capped, row1Working, [
    { input: 'skHomeRenovation.expenses' },
    { input: 'skHomeRenovation.allFamilyMembers65OrOlder' },
    { input: 'birthYear' },
    maximum,
  ]);
  const l2 = s12.money('2', 'Base amount', base.amount, 'Printed base amount', [base]);
  // The form prints no "if negative, enter 0" on line 3; line 5 floors the result.
  const l3 = s12.money('3', 'Line 1 minus line 2', subtract(l1.amount, l2.amount),
    `${show(l1.amount)} minus ${show(l2.amount)}`, [l1, l2]);
  const l4 = s12.money(
    '4',
    'Amount of eligible expenses included in the amount on line 3 being claimed by other eligible family members',
    claim.claimedByOthers,
    'Eligible expenses claimed by other eligible family members',
    [{ input: 'skHomeRenovation.claimedByOthers' }],
  );
  const l5 = s12.money('5', 'Home renovation expenses', floorAtZero(subtract(l3.amount, l4.amount)),
    `${show(l3.amount)} minus ${show(l4.amount)}, not below zero`, [l3, l4]);

  const sk428 = worksheet(draft.taxYear, 'SK428', undefined, draft.lines);
  return sk428.money('58340', 'Home renovation expenses (attach Schedule SK(S12))', l5.amount,
    'Schedule SK(S12), line 5', [l5]);
};
