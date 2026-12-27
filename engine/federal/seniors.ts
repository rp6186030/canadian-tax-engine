// 5000-R (25) pp. 3–5, 5000-D1 (25) pp. 2–3. See docs/seniors-2025.md.
import { t4esWithAmounts } from '../input/sections/eiSocialBenefits';
import type { AddedLine } from '../added-lines';
import type { Draft } from '../draft';
import { EntryError } from '../entry-error';
import { add, floorAtZero, minCents, subtract, ZERO } from '../money';
import { applyRate } from '../rate';
import { UnsupportedError } from '../unsupported-error';
import { rdsp, rdspCents } from './rdsp';
import { eiChart } from './ei-social-benefits';
import { federalRates, show, worksheet, type LineAmount, type Source } from './worksheet';

export const cppBenefits: AddedLine = input => draft => {
  const slip = input.t4aP;
  if (!slip || slip.box20 === null) return null;
  const t1 = worksheet(draft.taxYear, 'T1', undefined, draft.lines);
  if (slip.box16 !== null) t1.money('11410', 'Disability benefits included on line 11400 (box 16 of the T4A(P) slip)',
    slip.box16, 'T4A(P) box 16, already in box 20', [{ input: 't4aP.box16' }]);
  return t1.money('11400', 'CPP or QPP benefits (box 20 of the T4A(P) slip)', slip.box20,
    'T4A(P) box 20 includes the individual benefits', [{ input: 't4aP.box20' }]);
};

export const supplements: AddedLine = input => draft => {
  const amount = input.t4aOas?.box21;
  if (amount == null) return null;
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('14600',
    'Net federal supplements paid (box 21 of the T4A(OAS) slip)', floorAtZero(amount),
    amount < ZERO ? 'T4A(OAS) box 21 is negative, so enter zero' : 'T4A(OAS) box 21', [{ input: 't4aOas.box21' }]);
};

const uccb = { input: 'questions.universalChildCareBenefit' };
const rdspQuestion = { input: 'questions.rdspIncome' };
const deductions = { input: 'questions.otherDeductions' };
const chart = (draft: Draft, line: string) => worksheet(draft.taxYear, '5000-D1', `Line ${line} worksheet`, draft.lines);

export const socialRepayment: AddedLine = (input, files) => draft => {
  const pension = draft.find('T1', '11300');
  const supplements = draft.find('T1', '14600');
  const ei = draft.find('T1', '11900');
  if (!pension && !supplements && !ei && !input.t4eSlips.length) return null;
  const t = worksheet(draft.taxYear, 'T1', undefined, draft.lines);
  const rates = federalRates(files.federal, draft.taxYear);
  const before = draft.get('T1', '23400');
  const threshold = rates.amount('eiRepaymentThreshold');
  const label = 'Social benefits repayment';
  const payment = (amount: LineAmount['amount'], working: string, sources: Source[]) =>
    t.money('23500', label, amount, working, sources);
  // T1 p. 4 and D1 p. 2 use unadjusted income. CRA line 23500 also requires
  // the worksheet when adding a repayment crosses a threshold. T4E uses only adjusted income.
  const amounts = rdsp(input, draft);
  const adjusted = rdspCents(BigInt(before.amount) - BigInt(amounts.income) + BigInt(amounts.repaid));
  const eiRequired = ei && (before.amount > threshold.amount || adjusted > threshold.amount);
  const repayment = adjusted > threshold.amount && input.t4eSlips.length
    ? eiChart(input, rates, draft, before, adjusted, amounts) : null;
  if (!pension && !supplements && !ei) return null;
  // Explicit zeros still appear on the T1. They do not trigger the OAS worksheet.
  // Keep the existing box 22 check. Quebec withholding in box 23 affects only 43700.
  const oas = input.t4aOas;
  const noOas = (!pension && !supplements) || (oas && !oas.box18 && !oas.box20 && !oas.box21 && !oas.box22);
  if (noOas && !(eiRequired && amounts.sources.length)) {
    if (!ei) return payment(ZERO, 'No EI benefits, OAS pension or federal supplements, so zero',
      [{ input: 't4aOas' }, { input: 't4eSlips' }]);
    if (!eiRequired) return payment(ZERO, `Line 23400 is at or below ${show(threshold.amount)}, so zero`, [before, threshold, ...amounts.sources]);
    if (repayment) return payment(repayment.amount, 'T4E repayment chart, line 4', [repayment]);
    const rate = rates.rate('eiRepaymentRate');
    return payment(ZERO, `No T4E with amounts shows ${rate.rate.text} in box 7, so zero`,
      [...t4esWithAmounts(input.t4eSlips).map(({ index }) => ({ input: `t4eSlips[${index}].box7` })), rate]);
  }

  const base = rates.amount('oasBase');
  if (!eiRequired && before.amount <= base.amount && adjusted <= base.amount) return payment(ZERO,
    'Line 23400 does not exceed any applicable repayment threshold, so zero',
    [before, pension ?? { input: 't4aOas.box18' }, supplements ?? { input: 't4aOas.box21' }, base, ...(ei ? [ei, threshold] : []), ...amounts.sources]);

  const w = chart(draft, '23500');
  const one = w.money('1', 'Old age security (OAS) pension from line 11300 of your return', pension?.amount ?? ZERO,
    pension ? 'T1 line 11300' : 'Line 11300 is blank', [pension ?? { input: 't4aOas.box18' }]);
  const two = w.money('2', 'Net federal supplements paid from line 14600 of your return', supplements?.amount ?? ZERO,
    supplements ? 'T1 line 14600' : 'Line 14600 is blank', [supplements ?? { input: 't4aOas.box21' }]);
  const three = w.money('3', 'Line 1 plus line 2', add(one.amount, two.amount), `${show(one.amount)} plus ${show(two.amount)}`, [one, two]);
  const recovery = input.t4aOas?.box20;
  const four = w.money('4', 'Overpayment of OAS benefits recovered (box 20 of your T4A(OAS) slip)', recovery ?? ZERO,
    recovery == null ? 'Box 20 is blank' : 'T4A(OAS) box 20', [{ input: 't4aOas.box20' }]);
  const five = w.money('5', 'Line 3 minus line 4 (if negative, enter "0")', floorAtZero(subtract(three.amount, four.amount)),
    `${show(three.amount)} minus ${show(four.amount)}, not below zero`, [three, four]);
  const six = w.money('6', 'Net income before adjustments from line 23400 of your return', before.amount, 'T1 line 23400', [before]);
  const seven = w.money('7', 'EI benefits repayment from line 4 of the repayment chart on your T4E slip, if any',
    repayment?.amount ?? ZERO, repayment ? 'T4E repayment chart, line 4' : 'No EI repayment applies',
    repayment ? [repayment] : [{ input: 't4eSlips' }, before, threshold, rates.rate('eiRepaymentRate'), ...amounts.sources]);
  const nine = amounts.income ? w.money('9', 'Registered disability savings plan (RDSP) income from line 12500 of your return',
    amounts.income, 'T1 line 12500', [amounts.incomeSource]) : null;
  const ten = nine ? w.money('10', 'Add lines 7 to 9.', rdspCents(BigInt(seven.amount) + BigInt(nine.amount), 't4aSlips'),
    'Line 7 plus line 9. Line 8 is blank', [seven, uccb, nine])
    : w.money('10', 'Add lines 7 to 9.', seven.amount, 'Line 7. Lines 8 and 9 are blank', [seven, uccb, rdspQuestion]);
  const eleven = w.money('11', 'Line 6 minus line 10', rdspCents(BigInt(six.amount) - BigInt(ten.amount)),
    `${show(six.amount)} minus ${show(ten.amount)}`, [six, ten]);
  const thirteen = amounts.repaid ? w.money('13', 'RDSP income repayment (included in the amount on line 23200 of your return)',
    amounts.repaid, 'RDSP part of T1 line 23200', [amounts.repaymentSource]) : null;
  const fourteen = thirteen ? w.money('14', 'Line 12 plus line 13', thirteen.amount, 'Line 13. Line 12 is blank', [uccb, thirteen])
    : w.money('14', 'Line 12 plus line 13', ZERO, 'No UCCB or RDSP repayment', [uccb, deductions]);
  const fifteen = w.money('15', 'Adjusted net income', add(eleven.amount, fourteen.amount), 'Line 11 plus line 14', [eleven, fourteen]);
  const sixteen = w.money('16', 'OAS benefits base amount', base.amount, 'Printed base amount', [base]);
  const seventeen = w.money('17', 'Line 15 minus line 16 (if negative, enter "0")', fifteen.amount > sixteen.amount ? subtract(fifteen.amount, sixteen.amount) : ZERO,
    `${show(fifteen.amount)} minus ${show(sixteen.amount)}, not below zero`, [fifteen, sixteen]);
  const rate = rates.rate('oasRepaymentRate');
  const eighteen = w.money('18', 'Amount from line 17', applyRate(seventeen.amount, rate.rate),
    `${show(seventeen.amount)} times ${rate.rate.text}`, [seventeen, rate]);
  const nineteen = w.money('19', 'Enter whichever is less: amount from line 5 or line 18.', minCents(five.amount, eighteen.amount),
    `Lesser of ${show(five.amount)} and ${show(eighteen.amount)}`, [five, eighteen]);
  const twenty = w.money('20', 'Amount from line 7, if any', seven.amount, 'Line 7', [seven]);
  const total = w.money('21', 'Line 19 plus line 20. Enter this amount on line 23500 and line 42200 of your return.',
    add(nineteen.amount, twenty.amount), `${show(nineteen.amount)} plus ${show(twenty.amount)}`, [nineteen, twenty]);
  return payment(total.amount, 'Federal Worksheet for line 23500, line 21', [total]);
};

export const otherPaymentsDeduction: AddedLine = (input, files) => draft => {
  const supplement = draft.find('T1', '14600');
  if (!supplement && !draft.find('T1', '14400') && !draft.find('T1', '14500')) return null;
  const payments = draft.get('T1', '14700');
  const prior = BigInt(draft.find('T1', '24400')?.amount ?? ZERO) + BigInt(draft.find('T1', '24900')?.amount ?? ZERO);
  if (prior + BigInt(payments.amount) > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new EntryError('t4Slips', 'The deductions on lines 24400, 24900 and 25000 are too large together. Check your slips.');
  }
  const t = worksheet(draft.taxYear, 'T1', undefined, draft.lines);
  const label = 'Other payments deduction (enter the amount from line 14700 if you did not enter an amount on line 14600; otherwise, use Federal Worksheet)';
  if (!supplement) return t.money('25000', label, payments.amount, 'Line 14700. Line 14600 is blank', [payments]);
  if (!supplement.amount) return t.money('25000', label, payments.amount, 'Line 14700. Line 14600 is zero', [payments, supplement]);

  const w = chart(draft, '25000');
  const before = draft.get('T1', '23400');
  const one = w.money('1', 'Amount from line 23400 of your return (if negative, enter "0")', floorAtZero(before.amount),
    'T1 line 23400, not below zero', [before]);
  const amounts = rdsp(input, draft);
  const three = amounts.income ? w.money('3', 'Amount from line 12500 of your return',
    amounts.income, 'T1 line 12500', [amounts.incomeSource]) : null;
  const four = three ? w.money('4', 'Line 2 plus line 3', three.amount, 'Line 3. Line 2 is blank', [uccb, three])
    : w.money('4', 'Line 2 plus line 3', ZERO, 'No UCCB or RDSP income', [uccb, rdspQuestion]);
  const five = w.money('5', 'Line 1 minus line 4', subtract(one.amount, four.amount), 'Line 1 minus line 4', [one, four]);
  const seven = amounts.repaid ? w.money('7', 'RDSP income repayment (included in the amount on line 23200 of your return)',
    amounts.repaid, 'RDSP part of T1 line 23200', [amounts.repaymentSource]) : null;
  const eight = seven ? w.money('8', 'Line 6 plus line 7', seven.amount, 'Line 7. Line 6 is blank', [uccb, seven])
    : w.money('8', 'Line 6 plus line 7', ZERO, 'No UCCB or RDSP repayment', [uccb, deductions]);
  const nine = w.money('9', 'Line 5 plus line 8', add(five.amount, eight.amount), 'Line 5 plus line 8', [five, eight]);
  const limit = federalRates(files.federal, draft.taxYear).amount('oasBase');
  if (nine.amount > limit.amount) throw new UnsupportedError({
    code: 'SUPPLEMENT_DEDUCTION', field: 't4aOas.box21', cra: '5000-D1 line 25000, row 9',
    message: 'Your income is above the federal supplements deduction threshold. Check CRA line 25000. BrightTax cannot calculate this deduction.',
  });
  return t.money('25000', label, payments.amount, `Line 14700 because worksheet line 9 is at or below ${show(limit.amount)}`,
    [payments, nine, limit]);
};
