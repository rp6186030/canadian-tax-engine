// The whole 2025 return: checks the entries, runs every form in order, then T1 Step 6.
// Step 6: 5000-R E (25) pages 7 and 8.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf
// Lines the form leaves blank are left out, such as line 48500 when there is a refund.
import { buildChecklist, type ChecklistItem } from './checklist';
import { calculateCpp } from './federal/cpp';
import { calculateEi } from './federal/ei';
import { calculateIncome } from './federal/income';
import { calculateFederalTax } from './federal/tax';
import { show, worksheet, type LineAmount } from './federal/worksheet';
import { checkInput } from './input/check-input';
import type { Problem, SupportedTaxInput, UnsupportedReason } from './input/types';
import { add, subtract, ZERO, type Cents } from './money';
import type { RateFile } from './rate-file';
import { createResult, type Result, type ResultLine } from './result';
import { calculateSaskatchewanTax } from './saskatchewan/tax';

export const ESTIMATE_NOTICE =
  'This is an estimate, not a filed return. BrightTax is not certified by the CRA and cannot file. Check every amount before you file with certified software.';

export type RateFiles = { readonly federal: RateFile; readonly saskatchewan: RateFile };

export type Outcome =
  | { readonly kind: 'refund'; readonly amount: Cents } // line 48400
  | { readonly kind: 'balanceOwing'; readonly amount: Cents } // line 48500
  | { readonly kind: 'zero' };

// Only 'estimate' has numbers, and it always carries the notice.
export type TaxReturn =
  | { readonly status: 'invalid'; readonly problems: readonly Problem[] }
  | { readonly status: 'unsupported'; readonly reasons: readonly UnsupportedReason[] }
  | {
      readonly status: 'estimate';
      readonly notice: typeof ESTIMATE_NOTICE;
      readonly taxYear: 2025;
      readonly outcome: Outcome;
      readonly result: Result;
      readonly checklist: readonly ChecklistItem[];
    };

type Step6Inputs = {
  readonly netFederalTax: LineAmount; // line 42000
  readonly saskatchewanTax: LineAmount; // SK428 line 82
  readonly cppOverpayment: LineAmount | null; // Schedule 8
  readonly eiOverpayment: LineAmount | null; // T2204 line 15
};

function calculateStep6(input: SupportedTaxInput, from: Step6Inputs): { lines: readonly ResultLine[]; outcome: Outcome } {
  const t1 = worksheet(input.taxYear, 'T1');

  const row143 = t1.money('143', 'Amount from line 42000', from.netFederalTax.amount, 'Line 42000', [from.netFederalTax]);
  const l42800 = t1.money('42800', 'Provincial or territorial tax', from.saskatchewanTax.amount, 'Form SK428, line 82', [from.saskatchewanTax]);
  const l43500 = t1.money('43500', 'Total payable', add(row143.amount, l42800.amount),
    `${show(row143.amount)} plus ${show(l42800.amount)}. Lines 42100, 42120 and 42200 are not covered`, [row143, l42800]);
  const row149 = t1.money('149', 'Enter the amount from line 148 of the previous page.', l43500.amount, 'Line 43500', [l43500]);

  const slips = input.t4Slips;
  const credits = [t1.money('43700', 'Total income tax deducted', add(...slips.map(slip => slip.box22)),
    `Sum of slips: ${slips.map(slip => show(slip.box22)).join(' + ')}`,
    slips.map((_slip, index) => ({ input: `t4Slips[${index}].box22` })))];
  if (from.cppOverpayment !== null) {
    credits.push(t1.money('44800', 'CPP or QPP overpayment', from.cppOverpayment.amount,
      `Schedule 8, ${from.cppOverpayment.ref.part}, line ${from.cppOverpayment.ref.line}`, [from.cppOverpayment]));
  }
  if (from.eiOverpayment !== null) {
    credits.push(t1.money('45000', 'Employment insurance (EI) overpayment', from.eiOverpayment.amount,
      `Form T2204, line ${from.eiOverpayment.ref.line}`, [from.eiOverpayment]));
  }
  const l48200 = t1.money('48200', 'Total credits', add(...credits.map(credit => credit.amount)),
    `${credits.map(credit => show(credit.amount)).join(' + ')}. The other credits on lines 151 to 165 are not covered`, credits);

  const row167 = t1.money('167', 'Refund or balance owing', subtract(row149.amount, l48200.amount),
    `${show(row149.amount)} minus ${show(l48200.amount)}`, [row149, l48200]);
  if (row167.amount < 0) {
    const refund = t1.money('48400', 'Refund', subtract(ZERO, row167.amount), 'Line 167 is negative, so it is a refund', [row167]);
    return { lines: t1.lines, outcome: { kind: 'refund', amount: refund.amount } };
  }
  if (row167.amount > 0) {
    const owing = t1.money('48500', 'Balance owing', row167.amount, 'Line 167 is positive, so it is a balance owing', [row167]);
    return { lines: t1.lines, outcome: { kind: 'balanceOwing', amount: owing.amount } };
  }
  return { lines: t1.lines, outcome: { kind: 'zero' } };
}

// entries is whatever the person typed. It is checked here, so nothing unchecked is calculated.
export function calculateReturn(entries: unknown, rateFiles: RateFiles): TaxReturn {
  const check = checkInput(entries);
  if (check.status === 'invalid') return { status: 'invalid', problems: check.problems };
  if (check.status === 'unsupported') return { status: 'unsupported', reasons: check.reasons };
  const { input } = check;
  const { taxYear } = input;

  const cpp = calculateCpp(check, rateFiles.federal);
  const ei = calculateEi(check, rateFiles.federal);
  const income = calculateIncome(input, cpp.enhancedDeduction, rateFiles.federal);
  const { employmentIncome, netIncome, taxableIncome } = income;
  const contributions = { baseCpp: cpp.baseContributions, eiPremiums: ei.premiumCredit };
  const federal = calculateFederalTax({ taxYear, employmentIncome, netIncome, taxableIncome, ...contributions }, rateFiles.federal);
  const saskatchewan = calculateSaskatchewanTax({ taxYear, taxableIncome, ...contributions }, rateFiles.saskatchewan);
  const step6 = calculateStep6(input, {
    netFederalTax: federal.netFederalTax,
    saskatchewanTax: saskatchewan.saskatchewanTax,
    cppOverpayment: cpp.overpayment,
    eiOverpayment: ei.overpayment,
  });

  return {
    status: 'estimate',
    notice: ESTIMATE_NOTICE,
    taxYear,
    outcome: step6.outcome,
    // createResult refuses duplicate lines and sources that were not calculated earlier.
    result: createResult([...cpp.lines, ...ei.lines, ...income.lines, ...federal.lines, ...saskatchewan.lines, ...step6.lines]),
    checklist: buildChecklist({
      input,
      warnings: check.warnings,
      netIncomeBeforeAdjustments: income.netIncomeBeforeAdjustments.amount,
      rrspCarryforward: income.rrspCarryforward?.amount ?? null,
      owes: step6.outcome.kind === 'balanceOwing',
    }),
  };
}
