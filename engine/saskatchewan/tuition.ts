// Schedule SK(S11), 5008-S11 E (25), and SK428 page 2. Checked 2026-12-23.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s11/5008-s11-25e.pdf
import type { Draft } from '../draft';
import { ratesFor, show, worksheet, type LineAmount } from '../federal/worksheet';
import type { SupportedTaxInput } from '../input/types';
import { cents, floorAtZero, minCents, multiplyDivide, subtract } from '../money';
import type { RateFiles } from '../rate-file';

export const skStudentLoanInterestAmount = (_input: SupportedTaxInput) => (draft: Draft): LineAmount | null => {
  const interest = draft.find('T1', '31900');
  if (interest === null) return null;
  return worksheet(draft.taxYear, 'SK428', undefined, draft.lines).money('58520',
    'Interest paid on your student loans (amount from line 31900 of your return)', interest.amount, 'T1 line 31900', [interest]);
};

export const saskatchewanTuitionAmount = (input: SupportedTaxInput, rateFiles: RateFiles) => (draft: Draft): LineAmount | null => {
  if (input.tuition === null) return null;
  const rates = ratesFor('saskatchewan', rateFiles.saskatchewan, draft.taxYear);
  const s = worksheet(draft.taxYear, 'Schedule SK(S11)', undefined, draft.lines);
  const l1 = s.money('1', 'Unused tuition and education amounts:', input.tuition.unusedSaskatchewan,
    'Unused Saskatchewan tuition and education from your 2024 notice of assessment or reassessment; you lived in Saskatchewan at the end of 2024',
    [{ input: 'tuition.unusedSaskatchewan' }, { input: 'tuition.livedInSaskatchewanAtEndOf2024' }]);
  const taxable = draft.get('T1', '26000');
  const tax = draft.get('SK428', '8');
  const threshold = rates.amount('tuitionIncomeThreshold');
  const rate = rates.rate('tuitionTaxRate');
  const l2 = taxable.amount <= threshold.amount
    ? s.money('2', 'Line 2', taxable.amount, `T1 line 26000 is ${show(threshold.amount)} or less`, [taxable, threshold])
    : s.money('2', 'Line 2', multiplyDivide(tax.amount, cents(Number(rate.rate.denominator)), cents(Number(rate.rate.numerator))),
      `SK428 line 8: ${show(tax.amount)} divided by ${rate.rate.text}`, [taxable, threshold, tax, rate]);
  const credits = draft.get('SK428', '38');
  const l3 = s.money('3', 'Enter the amount from line 38 of your Form SK428.', credits.amount, 'SK428 line 38', [credits]);
  const l4 = s.money('4', 'Line 2 minus line 3 (if negative, enter "0")', floorAtZero(subtract(l2.amount, l3.amount)),
    `${show(l2.amount)} minus ${show(l3.amount)}, not below zero`, [l2, l3]);
  const l5 = s.money('5', 'Your unused Saskatchewan tuition and education amounts claimed for 2025', minCents(l1.amount, l4.amount),
    `The lesser of ${show(l1.amount)} and ${show(l4.amount)}`, [l1, l4]);
  const l6 = s.money('6', 'Amount from line 1 above', l1.amount, 'Schedule SK(S11) line 1', [l1]);
  const l7 = s.money('7', 'Amount from line 5 above', l5.amount, 'Schedule SK(S11) line 5', [l5]);
  s.money('8', 'Unused provincial tuition and education amounts available to carry forward to a future year', subtract(l6.amount, l7.amount),
    `${show(l6.amount)} minus ${show(l7.amount)}`, [l6, l7]);
  return worksheet(draft.taxYear, 'SK428', undefined, draft.lines).money('58560',
    'Your unused tuition and education amounts (attach Schedule SK(S11))', l5.amount, 'Schedule SK(S11) line 5', [l5]);
};
