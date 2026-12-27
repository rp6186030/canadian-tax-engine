// T1 (5000-R E (25)) Steps 2 to 4, lines 10100 to 26000, with Schedule 7 ahead of them.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf
// Blank lines are left out. Lines this file does not work out are asked for (see draft.ts).
import { EntryError } from '../entry-error';
import { createDraft, type Draft } from '../draft';
import { feedsOf } from '../input/sections/index';
import type { SupportedTaxInput } from '../input/types';
import { add, floorAtZero, minCents, subtract, ZERO, type Cents } from '../money';
import type { RateFile } from '../rate-file';
import type { ResultLine } from '../result';
import { checkLossClaims } from './other-year-losses';
import { lossColumnDeductions } from './security-options';
import { farmCarry } from './farm-loss';
import { businessGross, checkBusinessLoss } from './self-employment';
import { checkRentalLoss } from './rental';
import { calculateRrsp } from './rrsp';
import { checkDeductionTotal } from './deduction-total';
import { type PensionableNet, employmentLine, employmentTotal, hasEmployment, hasEmploymentCpp, zeroEmploymentCpp } from './employment';
import { addLines, federalRates, show, worksheet, type LineAmount, type Worksheet } from './worksheet';

export type IncomeResult = {
  readonly lines: readonly ResultLine[];
  readonly employmentIncome: LineAmount | null; // line 10100
  readonly otherEmploymentIncome: LineAmount | null; // line 10400
  readonly totalIncome: LineAmount; // line 15000
  readonly socialBenefitsRepayment: LineAmount; // line 23500
  readonly netIncomeBeforeAdjustments: LineAmount; // line 23400, may be negative
  readonly netIncome: LineAmount; // line 23600
  readonly taxableIncome: LineAmount; // line 26000
  readonly rrspCarryforward: LineAmount | null; // Schedule 7 Part D line 23
};

// A sole owner's employment deduction must wait for Schedule 8 Part 5 after row 27.
type EnhancedCpp = LineAmount | null | ((net: PensionableNet) => LineAmount | null);

export function beforeRepayment(
  input: SupportedTaxInput, enhancedCpp: EnhancedCpp, rateFile: RateFile, draft: Draft, comparison = false,
) {
  const rates = federalRates(rateFile, input.taxYear);
  const employed = hasEmployment(input);
  const rrsp = calculateRrsp(input);
  const { lines } = draft;
  lines.push(...rrsp.lines);
  const t1 = worksheet(input.taxYear, 'T1', undefined, lines);
  const given = (line: string): LineAmount | null =>
    employmentLine(employed, draft.ask('T1', line), line, found => found);

  // --- Step 2: total income ---
  const l10100 = given('10100');
  draft.askEach('T1', ['10105', '10120', '10130']); // for information: not added
  const row21 = employmentTotal(employed, t1, '21', 'Add lines 1 to 20.', [l10100, ...draft.askEach('T1', [
    '10400', '11300', '11400', '11500', '11600', '11700', '11900', '12000', '12100', '12200', '12500', '12600',
    '12700', '12800', '12900', '12905', '12906', '13000', '13010',
  ])]);
  const partnership = draft.find('T1', '12200');
  if (input.selfEmployment?.kind !== 'business') businessGross(t1, input);
  const selfEmployment = draft.askEach('T1', ['13500', '13700', '13900', '14100', '14300']);
  const row27 = selfEmployment.length === 0 ? [] : [addLines(t1, '27', 'Net self-employment income', selfEmployment)];
  const row28 = addLines(t1, '28', 'Line 21 plus line 27', [row21, ...row27]);
  const benefits = draft.askEach('T1', ['14400', '14500', '14600']);
  const l14700 = benefits.length === 0 ? [] : [addLines(t1, '14700', 'Add lines 29 to 31 (see line 25000 in Step 4).', benefits)];
  const l15000 = addLines(t1, '15000', 'Total income', [row28, ...l14700]);

  // Refuse before subtracting deductions from an already negative total.
  const rental = draft.find('T1', '12600')?.amount ?? ZERO;
  const business = row27[0]?.amount ?? ZERO;
  const cca = input.farmCca || input.businessCca || input.businessVehicle?.cca ? draft.get(input.farming?.agriPrograms ? 'T1163' : input.farming ? 'T2042' : 'T2125', '9936').amount : ZERO;
  const property = input.farmCca ? 'farm property' : input.businessVehicle?.cca ? 'business property' : 'business equipment';
  const claimNote = cca ? ` You can claim less CCA on ${property} or choose zero. This may leave more income to cover the loss.` : '';
  const checkLosses = (income: Cents, repayment = ZERO, payments = ZERO) => {
    const excess = BigInt(repayment) + BigInt(payments) - BigInt(income);
    if (payments) checkLossClaims(input, draft, rental, business, excess);
    if (input.farming && business < ZERO && excess > 0n) throw farmCarry(input.farming, claimNote);
    checkRentalLoss(rental, income, repayment, payments, claimNote);
    checkBusinessLoss(business, income, repayment, payments, claimNote);
    if (partnership) checkBusinessLoss(partnership.amount, income, repayment, payments, claimNote, 't5013Slips');
  };
  // The line 14500 comparison stops before repayments and loss claims. Only the real
  // return can decide whether a loss needs a carryover.
  if (!comparison) checkLosses(l15000.amount);
  // Schedule 8 prorates the signed sum once. Neither amount changes T1 row 27.
  const net = (): PensionableNet => partnership && row27[0]
    ? { ref: row27[0].ref, amount: add(row27[0].amount, partnership.amount), partnership }
    : partnership ?? draft.get('T1', '27');
  const employmentCpp = typeof enhancedCpp === 'function' ? enhancedCpp(net()) : enhancedCpp;

  // --- Step 3: net income ---
  const row34 = t1.money('34', 'Enter the amount from line 33 of the previous page.', l15000.amount, 'Line 15000', [l15000]);
  draft.ask('T1', '20600'); // for information: not deducted
  // Line 20810 is not asked for: Schedule 7 line 12 takes it off the RRSP limit, so it must be
  // added to Schedule 7 and here together.
  const l20700 = given('20700');
  const l20800 = t1.money('20800', 'RRSP deduction (complete Schedule 7 and attach receipts)', rrsp.deduction.amount, rrsp.deduction.working, rrsp.deduction.sources);
  // T1-M line 28 needs 22215 early. Restore printed order before totalling.
  const cppIndex = lines.length;
  const cppMax = rates.amount('cppMaxEnhancedDeduction');
  const label = 'Deduction for CPP or QPP enhanced contributions on employment income (complete Schedule 8 or Form RC381, whichever applies)';
  const l22215 = employed && !hasEmploymentCpp(input) ? zeroEmploymentCpp(t1, '22215', label)
    : employmentLine(employed, employmentCpp, '22215', source => t1.money('22215', label,
      minCents(source.amount, cppMax.amount),
      `${show(source.amount)} from Schedule 8, maximum ${show(cppMax.amount)}`, [source, cppMax]));
  const beforeCare = draft.askEach('T1', ['20805', '21000', '21200', '21300']);
  const before22215 = draft.askEach('T1', ['21500', '21700', '21900', '22000', '22100', '22200']);
  if (l22215) lines.push(...lines.splice(cppIndex, 1));
  const afterCare = [...before22215, l22215, ...draft.askEach('T1', ['22400', '22900', '23100', '23200'])];
  // T778 compares incomes after all other deductions. Leave their worksheets in place
  // so T778 can cite them, then restore printed order on T1 and in the 23300 addition.
  const l21400 = draft.ask('T1', '21400');
  if (l21400) {
    for (const line of afterCare) {
      if (!line) continue;
      const index = lines.findIndex(({ ref }) => ref.form === 'T1' && !ref.part && ref.line === line.ref.line);
      if (index < 0) throw new Error('Missing T1 deduction ' + line.ref.line);
      lines.push(...lines.splice(index, 1));
    }
  }
  const deductions = [l20700, l20800, ...beforeCare, l21400, ...afterCare];
  checkDeductionTotal(deductions);
  const l23300 = employmentTotal(employed, t1, '23300', 'Add lines 35 to 52.', deductions);
  if (comparison && BigInt(row34.amount) - BigInt(l23300.amount) < BigInt(Number.MIN_SAFE_INTEGER)) {
    throw new EntryError('socialAssistance', 'The deductions and losses make the comparison too large. Check both amounts.');
  }
  const l23400 = t1.money('23400', 'Net income before adjustments', subtract(row34.amount, l23300.amount),
    `${show(row34.amount)} minus ${show(l23300.amount)}`, [row34, l23300]);
  return { t1, l10100, l14700, l15000, l23400, checkLosses, rrsp };
}

export function calculateIncome(
  input: SupportedTaxInput, enhancedCpp: EnhancedCpp, rateFile: RateFile,
  draft: Draft = createDraft(input.taxYear, feedsOf(input)),
): IncomeResult {
  const { lines } = draft;
  const { t1, l10100, l14700, l15000, l23400, checkLosses, rrsp } = beforeRepayment(input, enhancedCpp, rateFile, draft);
  const l23500 = draft.ask('T1', '23500') ?? noRepayment(draft, t1);
  const difference = subtract(l23400.amount, l23500.amount);
  const l23600 = t1.money('23600', 'Net income', floorAtZero(difference),
    `${show(l23400.amount)} minus ${show(l23500.amount)}, not below zero${difference < 0 ? '. You may have a non-capital loss (Form T1A), which is not calculated' : ''}`,
    [l23400, l23500]);

  // --- Step 4: taxable income ---
  const row57 = t1.money('57', 'Enter the amount from line 56 of the previous page.', l23600.amount, 'Line 23600', [l23600]);
  const step4 = draft.askEach('T1', ['24400', '24900', '25000', '25100', '25200', '25300', '25395', '25400', '25500', '25600']);
  if (l14700.length > 0 && draft.find('T1', '25000') === null) {
    throw new Error('T1 line 25000 must be worked out when line 14700 is not blank.');
  }
  let l26000: LineAmount;
  if (step4.length === 0) {
    l26000 = t1.money('26000', 'Taxable income', floorAtZero(row57.amount), 'Line 57. Lines 58 to 68 are blank', [row57]);
  } else {
    const l25700 = addLines(t1, '25700', 'Add lines 58 to 67.', step4);
    l26000 = t1.money('26000', 'Taxable income', floorAtZero(subtract(row57.amount, l25700.amount)),
      `${show(row57.amount)} minus ${show(l25700.amount)}, not below zero`, [row57, l25700]);
  }

  checkLosses(l23400.amount, l23500.amount, lossColumnDeductions(draft));
  return {
    lines,
    employmentIncome: l10100,
    otherEmploymentIncome: draft.find('T1', '10400'),
    totalIncome: l15000,
    netIncomeBeforeAdjustments: l23400,
    socialBenefitsRepayment: l23500,
    netIncome: l23600,
    taxableIncome: l26000,
    rrspCarryforward: rrsp.carryforward,
  };
}

// The form enters "0" on line 23500 only when none of these lines makes a repayment possible.
function noRepayment(draft: Draft, t1: Worksheet): LineAmount {
  const benefits = ['11300', '11900', '14600'].filter(line => draft.find('T1', line) !== null);
  if (benefits.length > 0) throw new Error(`T1 line 23500 must be worked out when line ${benefits.join(', ')} is not blank.`);
  return t1.money('23500', 'Social benefits repayment', ZERO, 'No EI benefits, OAS pension or federal supplements, so zero',
    [{ input: 'questions.oldAgeSecurity' }, { input: 't4eSlips' }]);
}
