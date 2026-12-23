// Home buyers' amount (T1 line 31270), home accessibility expenses (5000-D1 Line 31285 worksheet
// and T1 line 31285) and adoption expenses (T1 line 31300).
// Labels: 5000-R E (25) page 6, rows 93 to 95; 5000-D1 E (25) page 4, "Line 31285".
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf
// Adoption per-child maximum: canada.ca "Line 31300 - Adoption expenses" (checked 2026-12-23).
import type { Draft } from '../draft';
import type { AdoptionChildInput } from '../input/sections/adoptions';
import type { SupportedTaxInput } from '../input/types';
import { add, minCents, subtract, ZERO, type Cents } from '../money';
import type { RateFiles } from '../rate-file';
import { federalRates, show, worksheet, type LineAmount, type Source } from './worksheet';

export const federalHomeBuyersAmount = (input: SupportedTaxInput, rateFiles: RateFiles) => (draft: Draft): LineAmount | null => {
  const claim = input.homeBuyers?.federal ?? ZERO;
  if (claim === ZERO) return null;
  const maximum = federalRates(rateFiles.federal, draft.taxYear).amount('homeBuyersAmountMax');
  if (claim > maximum.amount) throw new Error(`T1 line 31270 exceeds maximum ${show(maximum.amount)}.`);
  const working = claim === maximum.amount
    ? `Claim ${show(maximum.amount)}`
    : `Your claimed share of ${show(claim)} (maximum ${show(maximum.amount)})`;
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money(
    '31270', 'Home buyers\' amount', claim, working, [{ input: 'homeBuyers.federal' }, maximum],
  );
};

export const homeAccessibilityExpenses = (input: SupportedTaxInput, rateFiles: RateFiles) => (draft: Draft): LineAmount | null => {
  const claim = input.homeAccessibility;
  if (claim === null || claim.expenses === ZERO) return null;
  const maximum = federalRates(rateFiles.federal, draft.taxYear).amount('homeAccessibilityExpensesMax');
  const sheet = worksheet(draft.taxYear, '5000-D1', 'Line 31285 worksheet', draft.lines);
  const l1 = sheet.money('1', 'Total eligible expenses', claim.expenses,
    'Your eligible home accessibility expenses for 2025', [{ input: 'homeAccessibility.expenses' }]);
  const l2 = sheet.money('2', 'Enter whichever is less: amount from line 1 or $20,000.', minCents(l1.amount, maximum.amount),
    `Lesser of ${show(l1.amount)} and ${show(maximum.amount)}`, [l1, maximum]);
  const l3 = sheet.money('3',
    'Enter the amount claimed by other qualifying individuals and eligible individuals living in the same eligible dwelling from line 31285 of their return.',
    claim.claimedByOthers, 'Amount claimed by others for the same dwelling', [{ input: 'homeAccessibility.claimedByOthers' }]);
  if (l3.amount > l2.amount) throw new Error('Line 31285 worksheet: line 3 exceeds line 2.');
  const l4 = sheet.money('4', 'Home accessibility expenses', subtract(l2.amount, l3.amount),
    `${show(l2.amount)} minus ${show(l3.amount)}`, [l2, l3]);
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money(
    '31285', 'Home accessibility expenses (use Federal Worksheet)', l4.amount, '5000-D1, Line 31285 worksheet, line 4', [l4],
  );
};

function describeChild(child: AdoptionChildInput, net: Cents, allowed: Cents, maximum: Cents): string {
  let text = child.reimbursed === ZERO
    ? show(child.expenses)
    : `${show(child.expenses)} minus ${show(child.reimbursed)} reimbursed = ${show(net)}`;
  if (net > maximum) text = `${text}, limited to ${show(maximum)}`;
  if (child.claimedByOtherParent !== ZERO) {
    text = `${text}, minus ${show(child.claimedByOtherParent)} claimed by other parent = ${show(allowed)}`;
  }
  return text;
}

export const adoptionExpenses = (input: SupportedTaxInput, rateFiles: RateFiles) => (draft: Draft): LineAmount | null => {
  const { adoptions } = input;
  if (adoptions.length === 0 || adoptions.every(child => child.expenses === ZERO)) return null;
  const maximum = federalRates(rateFiles.federal, draft.taxYear).amount('adoptionExpensesMaxPerChild');
  const amounts: Cents[] = [];
  const descriptions: string[] = [];
  const sources: Source[] = [];

  adoptions.forEach((child, index) => {
    if (child.reimbursed > child.expenses) throw new Error(`adoptions[${index}]: reimbursements exceed expenses.`);
    const net = subtract(child.expenses, child.reimbursed);
    const capped = minCents(net, maximum.amount);
    if (child.claimedByOtherParent > capped) throw new Error(`adoptions[${index}]: other parent's claim exceeds child limit.`);
    const allowed = subtract(capped, child.claimedByOtherParent);
    amounts.push(allowed);
    descriptions.push(describeChild(child, net, allowed, maximum.amount));
    sources.push(
      { input: `adoptions[${index}].expenses` },
      { input: `adoptions[${index}].reimbursed` },
      { input: `adoptions[${index}].claimedByOtherParent` },
    );
  });

  const total = add(...amounts);
  const working = descriptions.length === 1
    ? descriptions[0]!
    : `${descriptions.map((text, index) => `Child ${index + 1}: ${text}`).join('; ')} (total ${show(total)})`;
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money(
    '31300', 'Adoption expenses', total, working, [...sources, maximum],
  );
};
