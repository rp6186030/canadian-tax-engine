// Schedule 7 (5000-S7 E (25)), Parts A to D: the RRSP deduction for T1 line 20800.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf
// HBP/LLP designations reduce line 10. Transfers and employer PRPP contributions remain refused.
import { hasRrspAmount } from '../input/sections/t4rsp';
import type { SupportedTaxInput } from '../input/types';
import { add, minCents, subtract, ZERO, type Cents } from '../money';
import type { ResultLine } from '../result';
import { show, worksheet, type LineAmount, type Source } from './worksheet';

export type RrspResult = {
  readonly lines: readonly ResultLine[];
  // What goes on T1 line 20800.
  readonly deduction: { readonly amount: Cents; readonly working: string; readonly sources: readonly Source[] };
  readonly carryforward: LineAmount | null; // Part D line 23; null when the schedule is not completed
};

export function calculateRrsp(input: SupportedTaxInput): RrspResult {
  const rrsp = input.rrsp;
  const partE = input.t4rspSlips.some(slip => slip.box25 || slip.box27);
  if (rrsp === null) {
    const working = input.spousalPlan?.line10 || input.t4rspSlips.some(hasRrspAmount)
      ? 'No RRSP contributions were entered' : 'No RRSP amounts were entered';
    return { lines: [], deduction: { amount: ZERO, working, sources: [{ input: 'rrsp' }] }, carryforward: null };
  }

  const unused = rrsp.unusedContributions;
  const first = rrsp.contributionsMar4ToDec31of2025;
  const second = rrsp.contributionsJan1ToMar2of2026;
  const total = add(unused, first, second);
  const hbp = input.rrspRepayments?.hbpDesignated ?? ZERO;
  const llp = input.rrspRepayments?.llpDesignated ?? ZERO;
  const repayments = add(hbp, llp);
  if (repayments > total) throw new Error('Cannot calculate: repayments exceed Schedule 7 contributions.');
  const maximum = minCents(rrsp.deductionLimit, subtract(total, repayments));
  const deducting = rrsp.amountToDeduct ?? maximum;
  if (deducting < 0 || deducting > maximum) throw new Error('Cannot calculate: the RRSP deduction is outside what Schedule 7 allows.');

  // Page 1: a withdrawal alone needs Part E but does not require Parts A to D.
  if (repayments === ZERO && deducting === total) {
    return {
      lines: [],
      deduction: {
        amount: total,
        working: `${show(unused)} unused plus ${show(first)} plus ${show(second)}, all deducted within the limit of ${show(rrsp.deductionLimit)}, so ${partE ? 'only Part E of Schedule 7 is completed' : 'Schedule 7 is not completed'}`,
        sources: ['unusedContributions', 'contributionsMar4ToDec31of2025', 'contributionsJan1ToMar2of2026', 'deductionLimit']
          .map(name => ({ input: `rrsp.${name}` })),
      },
      carryforward: null,
    };
  }

  const lines: ResultLine[] = [];
  const partA = worksheet(input.taxYear, 'S7', 'Part A', lines);
  const l1 = partA.money('1', 'Enter your unused RRSP contributions previously reported and available to deduct for 2025 as shown on your latest notice of assessment or reassessment, or Form T1028 for 2025 (unused RRSP contributions also include your unused PRPP and SPP contributions).', unused,
    'Entered from your notice of assessment or Form T1028', [{ input: 'rrsp.unusedContributions' }]);
  const l2 = partA.money('2', "Enter contributions made to your RRSP, SPP or PRPP, or to your spouse's or common-law partner's RRSP or SPP from March 4, 2025, to December 31, 2025 (attach all receipts).", first,
    'Entered from your receipts', [{ input: 'rrsp.contributionsMar4ToDec31of2025' }]);
  const l3 = partA.money('3', "Enter contributions made to your RRSP, SPP or PRPP, or to your spouse's or common-law partner's RRSP or SPP from January 1, 2026, to March 2, 2026 (attach all receipts).", second,
    'Entered from your receipts', [{ input: 'rrsp.contributionsJan1ToMar2of2026' }]);
  const l4 = partA.money('4', 'Line 2 plus line 3', add(l2.amount, l3.amount),
    `${show(l2.amount)} plus ${show(l3.amount)}`, [l2, l3]);
  const l5 = partA.money('5', 'Total contributions', add(l1.amount, l4.amount),
    `${show(l1.amount)} plus ${show(l4.amount)}`, [l1, l4]);

  const partB = worksheet(input.taxYear, 'S7', 'Part B', lines);
  const l6 = partB.money('6', 'Total contributions from line 5 of the previous page', l5.amount, 'Part A line 5', [l5]);
  const designated = input.rrspRepayments === null ? [] : [
    partB.money('24600', 'Contribution designated as a repayment under the HBP (included at line 24500 of Part A)', hbp,
      'Your designated HBP repayment for 2025 (Schedule 7 row 7)', [{ input: 'rrspRepayments.hbpDesignated' }]),
    partB.money('24620', 'Contribution designated as a repayment under the LLP (included at line 24500 of Part A)', llp,
      'Your designated LLP repayment for 2025 (Schedule 7 row 8)', [{ input: 'rrspRepayments.llpDesignated' }]),
  ];
  const l9 = partB.money('9', 'Total repayments under the HBP and the LLP', repayments,
    designated.length === 0 ? 'No HBP or LLP repayments were entered' : `${show(hbp)} plus ${show(llp)}`,
    designated.length === 0 ? [{ input: 'rrspRepayments' }] : designated);
  const l10 = partB.money('10', 'Contributions available to deduct', subtract(l6.amount, l9.amount),
    `${show(l6.amount)} minus ${show(l9.amount)}`, [l6, l9]);

  const partC = worksheet(input.taxYear, 'S7', 'Part C', lines);
  const l11 = partC.money('11', 'Enter your RRSP deduction limit for 2025 as shown on your latest notice of assessment or reassessment, or Form T1028 for 2025.', rrsp.deductionLimit,
    'Entered from your notice of assessment or Form T1028', [{ input: 'rrsp.deductionLimit' }]);
  const l13 = partC.money('13', 'Line 11 minus line 12', l11.amount,
    'Line 11. Line 12 (employer PRPP contributions) is not covered', [l11, { input: 'questions.employerPrpp' }]);
  const l14 = partC.money('14', 'Contributions available to deduct from line 10 above', l10.amount, 'Part B line 10', [l10]);
  const l16 = partC.money('16', 'Line 14 minus line 15', l14.amount,
    'Line 14. Line 15 (transfers) is not covered', [l14, { input: 'questions.rrspTransfer' }]);
  const l17 = partC.money('17', 'Enter whichever is less: amount from line 13 or line 16.', minCents(l13.amount, l16.amount),
    `Lesser of ${show(l13.amount)} and ${show(l16.amount)}`, [l13, l16]);
  const chosen = rrsp.amountToDeduct !== null;
  const l18 = partC.money('18', 'Enter your RRSP, PRPP, or SPP contributions you are deducting for 2025 (cannot be more than the amount on line 17).', deducting,
    chosen ? `Your choice, at most ${show(l17.amount)}` : `The maximum on line 17, ${show(l17.amount)}`,
    chosen ? [l17, { input: 'rrsp.amountToDeduct' }] : [l17]);
  const l19 = partC.money('19', 'Line 15 plus line 18', l18.amount, 'Line 18. Line 15 (transfers) is not covered', [l18]);
  const l20 = partC.money('20', 'RRSP deduction', minCents(l10.amount, l19.amount),
    `Lesser of ${show(l10.amount)} and ${show(l19.amount)}`, [l10, l19]);

  const partD = worksheet(input.taxYear, 'S7', 'Part D', lines);
  const l21 = partD.money('21', 'Enter your contributions available to deduct from line 10 of the previous page.', l10.amount, 'Part B line 10', [l10]);
  const l22 = partD.money('22', 'Enter your RRSP deduction from line 20 of the previous page.', l20.amount, 'Part C line 20', [l20]);
  const l23 = partD.money('23', 'Your unused contributions available to carry forward to a future year',
    subtract(l21.amount, l22.amount), `${show(l21.amount)} minus ${show(l22.amount)}`, [l21, l22]);

  return {
    lines,
    deduction: { amount: l20.amount, working: 'Schedule 7 Part C line 20', sources: [l20] },
    carryforward: l23,
  };
}
