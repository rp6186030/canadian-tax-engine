// The whole 2025 return: checks the entries, runs every form in order, then T1 Step 6.
// Step 6: 5000-R E (25) pages 7 and 8.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf
// Lines the form leaves blank are left out, such as line 48500 when there is a refund.
import { addedLinesFor } from './added-lines';
import { buildChecklist, type ChecklistItem } from './checklist';
import { createDraft, type Draft } from './draft';
import { UnsupportedError } from './unsupported-error';
import { EntryError } from './entry-error';
import { calculateCpp, type CppResult } from './federal/cpp';
import { otherPersonSplitIncomeReason } from './federal/other-person-split-income';
import { calculateBenefits, type BenefitResult } from './federal/benefits';
import { partnerNet, writePartnerDetails } from './federal/partner';
import { medicalSupplementReasons } from './federal/medical';
import { calculateEi, type EiResult } from './federal/ei';
import { employmentTotal, hasEmployment, hasEmploymentCpp } from './federal/employment';
import { foreignTotals } from './federal/foreign-income';
import { calculateIncome } from './federal/income';
import { checkMinimumTax, MINIMUM_TAX_OWED } from './federal/minimum-tax';
import { farmLossWarnings } from './federal/farm-loss';
import { t4Warnings } from './federal/t4-amounts';
import { optionWarnings } from './federal/security-options';
import { checkBusinessInvestmentCarry } from './federal/business-investment-loss';
import { lossChecklist } from './federal/other-year-losses';
import { rentalGain, rentalPrices } from './federal/rental-sale';
import { rentalCcaWarnings } from './federal/rental-cca';
import { calculateFederalTax } from './federal/tax';
import { addLines, federalRates, show, worksheet, type LineAmount } from './federal/worksheet';
import { checkInput } from './input/check-input';
import { checkDividendTotals } from './input/dividend-totals';
import { reasonAt } from './input/section';
import { feedsOf } from './input/sections/index';
import type { InputCheck, Problem, UnsupportedReason } from './input/types';
import { add, subtract, ZERO, type Cents } from './money';
import type { RateFiles } from './rate-file';
import { createResult, type Result } from './result';
import { calculateSaskatchewanTax } from './saskatchewan/tax';

export const ESTIMATE_NOTICE =
  'This is an estimate, not a filed return. BrightTax is not certified by the CRA and cannot file. Check every amount before you file with certified software.';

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
      readonly benefits?: BenefitResult;
      readonly checklist: readonly ChecklistItem[];
    };

type Step6Inputs = {
  readonly hasEmployment: boolean;
  readonly netFederalTax: LineAmount; // line 42000
  readonly socialBenefitsRepayment: LineAmount; // line 23500
  readonly saskatchewanTax: LineAmount; // SK428 line 82
  readonly cppOverpayment: LineAmount | null; // Schedule 8
  readonly eiOverpayment: LineAmount | null; // T2204 line 15
};

// Line 43700 accepts every kind of Canadian slip. Check both sums before narrowing to cents.
function checkCreditTotal(parts: readonly { amount: Cents; input?: string }[]): void {
  let total = 0n;
  for (const part of parts) {
    total += BigInt(part.amount);
    if (total > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new EntryError(part.input ?? 'input', 'The total tax deducted and credits are too large. Check the slips and payments.');
    }
  }
}

function calculateStep6(from: Step6Inputs, draft: Draft): Outcome {
  const t1 = worksheet(draft.taxYear, 'T1', undefined, draft.lines);

  const row143 = t1.money('143', 'Amount from line 42000', from.netFederalTax.amount, 'Line 42000', [from.netFederalTax]);
  const payable = [row143, ...draft.askEach('T1', ['42100', '42120'])];
  if (from.socialBenefitsRepayment.amount !== ZERO) {
    payable.push(t1.money('42200', 'Social benefits repayment (amount from line 23500)', from.socialBenefitsRepayment.amount, 'Line 23500', [from.socialBenefitsRepayment]));
  }
  const l42800 = t1.money('42800', 'Provincial or territorial tax', from.saskatchewanTax.amount, 'Form SK428, line 82', [from.saskatchewanTax]);
  const l43500 = addLines(t1, '43500', 'Total payable', [...payable, l42800]);
  const row149 = t1.money('149', 'Enter the amount from line 148 of the previous page.', l43500.amount, 'Line 43500', [l43500]);

  checkCreditTotal(draft.fed('43700'));
  const credits = [...draft.askEach('T1', ['43700'])];
  if (from.cppOverpayment !== null) {
    credits.push(t1.money('44800', 'CPP or QPP overpayment', from.cppOverpayment.amount,
      `Schedule 8, ${from.cppOverpayment.ref.part}, line ${from.cppOverpayment.ref.line}`, [from.cppOverpayment]));
  }
  if (from.eiOverpayment !== null) {
    credits.push(t1.money('45000', 'Employment insurance (EI) overpayment', from.eiOverpayment.amount,
      `Form T2204, line ${from.eiOverpayment.ref.line}`, [from.eiOverpayment]));
  }
  credits.push(...draft.askEach('T1', [
    '45200', '45300', '45350', '45355', '45400', '45600', '45700', '46900', '47555', '47556', '47600', '47900',
  ]));
  checkCreditTotal(credits);
  const l48200 = employmentTotal(from.hasEmployment, t1, '48200', 'Total credits', credits);

  const row167 = t1.money('167', 'Refund or balance owing', subtract(row149.amount, l48200.amount),
    `${show(row149.amount)} minus ${show(l48200.amount)}`, [row149, l48200]);
  if (row167.amount < 0) {
    const refund = t1.money('48400', 'Refund', subtract(ZERO, row167.amount), 'Line 167 is negative, so it is a refund', [row167]);
    return { kind: 'refund', amount: refund.amount };
  }
  if (row167.amount > 0) {
    const owing = t1.money('48500', 'Balance owing', row167.amount, 'Line 167 is positive, so it is a balance owing', [row167]);
    return { kind: 'balanceOwing', amount: owing.amount };
  }
  return { kind: 'zero' };
}

// entries is whatever the person typed. It is checked here, so nothing unchecked is calculated.
export function calculateReturn(entries: unknown, rateFiles: RateFiles): TaxReturn {
  const check = checkInput(entries);
  const answer = calculateCheckedReturn(check, rateFiles);
  if (answer.status !== 'estimate' || check.status !== 'supported') return answer;
  if (!check.input.netCapitalLosses?.available && !check.input.nonCapitalLosses?.available && !check.input.restrictedFarmLosses?.available) return answer;
  // Compare only if needed. Reuse the checked entries and the same worksheets, including minimum tax.
  const notes = lossChecklist(check.input, answer.result, key =>
    calculateCheckedReturn({ ...check, input: { ...check.input, [key]: null } }, rateFiles));
  return { ...answer, checklist: [...answer.checklist, ...notes] };
}

function calculateCheckedReturn(check: InputCheck, rateFiles: RateFiles): TaxReturn {
  try {
    return workThroughForms(check, rateFiles);
  } catch (error) {
    if (error instanceof UnsupportedError) return { status: 'unsupported', reasons: [error.reason] };
    if (!(error instanceof EntryError)) throw error;
    return { status: 'invalid', problems: [{ field: error.field, message: error.message }] };
  }
}

function workThroughForms(check: InputCheck, rateFiles: RateFiles): TaxReturn {
  if (check.status === 'invalid') return { status: 'invalid', problems: check.problems };
  if (check.status === 'unsupported') return { status: 'unsupported', reasons: check.reasons };
  const { input } = check;
  const { taxYear } = input;
  const dividendProblem = checkDividendTotals(input, rateFiles.federal);
  if (dividendProblem !== undefined) return { status: 'invalid', problems: [dividendProblem] };

  const draft = createDraft(taxYear, feedsOf(input), addedLinesFor(input, rateFiles));
  writePartnerDetails(input, draft);
  let ei: EiResult | undefined;
  let cpp: CppResult | undefined;
  const contributionsFor = (net?: LineAmount) => {
    cpp = calculateCpp(check, rateFiles.federal, net);
    ei = calculateEi(check, rateFiles.federal, net);
    draft.lines.push(...cpp.lines, ...ei.lines);
    return cpp.enhancedDeduction;
  };
  const income = calculateIncome(input, input.selfEmployment || input.farming ? contributionsFor : contributionsFor(), rateFiles.federal, draft);
  if (input.businessInvestmentLoss) checkBusinessInvestmentCarry(draft);
  if (!cpp || !ei) throw new Error('CPP and EI contributions were not checked.');
  const { employmentIncome, otherEmploymentIncome, netIncome, taxableIncome } = income;
  const contributions = { baseCpp: cpp.baseContributions, eiPremiums: ei.premiumCredit, hasEmployment: hasEmployment(input),
    hasEmploymentCpp: hasEmploymentCpp(input) };
  const federal = calculateFederalTax({ taxYear, employmentIncome, otherEmploymentIncome, netIncome, taxableIncome, ...contributions }, rateFiles.federal, draft);
  // A T1206 adjustment to a federal credit could reverse a positive T691 Part 5 row 11.
  const federalSplitIncome = otherPersonSplitIncomeReason(input, draft, 'beforeMinimumTax');
  const foreign = foreignTotals(input);
  const rentalCapitalGain = rentalGain(rentalPrices(input.rentalIncome?.cca, rateFiles.federal));
  const checkMinimum = (adjustment: Cents) => checkMinimumTax(draft, rateFiles.federal,
    contributions.hasEmployment, foreign.income, foreign.nonTaxableGains, adjustment, rentalCapitalGain);
  const minimum = checkMinimum(ZERO);
  if (minimum.owed) {
    if (federalSplitIncome) return { status: 'unsupported', reasons: [federalSplitIncome] };
    if (minimum.part1[7]) return { status: 'unsupported', reasons: [reasonAt('rentalIncome', {
      code: 'RENTAL_MINIMUM_TAX', cra: 'Form T691 line 67830; T1 line 41700',
      message: 'Alternative minimum tax may apply. BrightTax checked the full rental loss because the exact carrying charges are unknown. Check Form T691 before relying on an estimate.',
    })] };
    return { status: 'unsupported', reasons: [reasonAt('input', MINIMUM_TAX_OWED)] };
  }
  const loss = input.nonCapitalLosses;
  const farm = input.restrictedFarmLosses;
  const ordinaryAdjustment = loss?.rentalOrResource === false ? ZERO : loss?.claimed ?? ZERO;
  const farmAdjustment = farm?.rentalOrResource === false ? ZERO : farm?.claimed ?? ZERO;
  const adjustment = add(ordinaryAdjustment, farmAdjustment);
  if (adjustment && checkMinimum(adjustment).owed) {
    const key = farmAdjustment ? 'restrictedFarmLosses' : 'nonCapitalLosses';
    return { status: 'unsupported', reasons: [federalSplitIncome ?? reasonAt(key + '.rentalOrResource', {
      code: 'NON_CAPITAL_LOSS_MINIMUM_TAX', cra: 'Form T691 row 41; T1 line 41700',
      message: farm?.claimed ? 'Alternative minimum tax may apply. Check whether any losses you claimed on line 25200 came from rental or leasing property, certified films, resource expenditures or depletion allowances. Answer no for each claim where none did. If unsure, check Form T691 or leave out the affected claim.'
        : 'Alternative minimum tax may apply. BrightTax tested your whole claim because losses from rental or leasing property, certified films, resource expenditures or depletion allowances can need an adjustment on Form T691. If none of your loss came from these, answer no to that question. Otherwise, check Form T691 or enter 0.00 on line 25200 to leave out this claim.',
    })] };
  }
  const medicalReasons = medicalSupplementReasons(input, rateFiles, draft);
  if (medicalReasons.length > 0) return { status: 'unsupported', reasons: medicalReasons };
  const saskatchewan = calculateSaskatchewanTax({ taxYear, taxableIncome, ...contributions,
    baseCpp: contributions.hasEmployment && !contributions.hasEmploymentCpp ? draft.get('T1', '30800') : contributions.baseCpp }, rateFiles.saskatchewan, draft);
  const outcome = calculateStep6({
    hasEmployment: contributions.hasEmployment,
    netFederalTax: federal.netFederalTax,
    socialBenefitsRepayment: income.socialBenefitsRepayment,
    saskatchewanTax: saskatchewan.saskatchewanTax,
    cppOverpayment: cpp.overpayment,
    eiOverpayment: ei.overpayment,
  }, draft);
  draft.finish();
  const splitIncome = otherPersonSplitIncomeReason(input, draft);
  if (splitIncome) return { status: 'unsupported', reasons: [splitIncome] };
  const capitalResult = draft.lines.find(({ ref }) => ref.form === 'Schedule 3' && ref.line === '19900')?.value;

  const result = createResult(draft.lines);
  const benefits = input.benefits && calculateBenefits(input.benefits, input, rateFiles.federal, result,
    netIncome, input.partner ? partnerNet(draft) : null);
  return {
    status: 'estimate',
    notice: ESTIMATE_NOTICE,
    taxYear,
    outcome,
    result,
    ...(benefits && { benefits }),
    checklist: buildChecklist({
      estimatedCgeb: benefits?.status === 'estimate' && benefits.cgeb.status === 'estimate',
      input,
      // T2125, T2042 and T1175 note 3. Other income on 8230, 9600 or 9575 alone does not indicate recapture.
      hasEquipmentRecapture: !!(input.farmCca || input.businessCca) && draft.lines.some(({ ref, value }) =>
        (ref.form === 'T2125' || ref.form === 'T2042' || ref.form === 'T1175') && ref.part?.startsWith('Area A, Class ')
        && ref.line === '7' && value.kind === 'money' && value.amount < ZERO),
      warnings: [...check.warnings, ...farmLossWarnings(draft), ...optionWarnings(input, draft), ...t4Warnings(input, draft), ...rentalCcaWarnings(draft.lines, input.rentalIncome?.cca)],
      unusedForeignTax: foreign.hasDirectTax && foreign.paid > add(draft.find('T1', '40500')?.amount ?? ZERO, draft.find('SK428', '70')?.amount ?? ZERO),
      // Without a program amount, 13010 is present exactly when box 105 exceeds the basic exemption.
      scholarshipBasic: draft.find('T1', '13010') === null ? null
        : federalRates(rateFiles.federal, taxYear).amount('scholarshipBasicExemption').amount,
      hasNetCapitalLoss: capitalResult?.kind === 'money' && capitalResult.amount < ZERO,
      netIncomeBeforeAdjustments: income.netIncomeBeforeAdjustments.amount,
      childCareDeduction: draft.find('T1', '21400')?.amount,
      childCareStudyApplied: !!input.childCare?.study && draft.lines.some(({ ref }) => ref.form === 'T778' && ref.line === '25'),
      disabilitySupportsDeduction: draft.find('T1', '21500')?.amount,
      rrspCarryforward: income.rrspCarryforward?.amount ?? null,
      businessCarryforward: input.selfEmployment?.homeOffice ? draft.get('T2125', '7O').amount
        : input.farming?.agriPrograms ? draft.lines.find(r => r.ref.form === 'T1163' && r.ref.line === '9934')
          ? draft.get('T1163', '9934').amount : ZERO
        : input.farming?.homeOffice ? draft.get('T2042', '7O').amount : ZERO,
      homeOfficeCarryforward: input.employmentExpenses?.homeOffice ? draft.get('T777', '55').amount : null,
      owes: outcome.kind === 'balanceOwing',
    }),
  };
}
