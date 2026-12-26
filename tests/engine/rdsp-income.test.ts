// Invented amounts, in cents in the checks. See docs/rdsp-income-2025.md for the printed (25) forms.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { RDSP_REPAYMENT } from '../../engine/input/sections/rdspRepayment';
import { parseRateFile } from '../../engine/rate-file';
import { getLine, moneyAt, type LineRef, type Result } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

type Fields = Record<string, unknown>;
const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const run = (changes: Fields) => calculateReturn({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions, ...changes,
}, files);
function estimate(changes: Fields) {
  const answer = run(changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
const t = (line: string): LineRef => ({ form: 'T1', line });
const d = (id: string, second = false) => (line: string): LineRef =>
  ({ form: '5000-D1', part: 'Line ' + id + ' worksheet' + (second ? ', column 2' : ''), line });
const s = (line: string, second = false): LineRef => ({ form: 'Schedule 6', line, ...(second && { part: 'Column 2' }) });
const chart: LineRef = { form: 'T4E', part: 'Repayment chart', line: '1' };
const input = (name: string) => ({ kind: 'input', name });
const prior = (ref: LineRef) => ({ kind: 'line', ref });
const uccb = input('questions.universalChildCareBenefit');
const repaid = input('rdspRepayment.amount');
function check(result: Result, ref: LineRef, amount: number, label: string, working: string, ...basis: object[]) {
  expect(getLine(result, ref)).toEqual({ ref, value: { kind: 'money', amount }, label, working, basis });
}
const z = '0.00';
const max = '90071992547409.91';
const slip = (box131: unknown, box022: unknown = null) => ({ box131, box022, hasOtherBoxes: false });
const claim = (amount: unknown, meetsConditions = true) => ({ amount, meetsConditions });
const couple = (netIncome: string, rdspIncome: unknown = null, rdspRepayment: unknown = null) => ({
  maritalStatus: 'married', partner: { netIncome, rdspIncome, rdspRepayment, claimPartnerAmount: true, meetsConditions: true },
});
const interest = (noSlip: string) => ({ noSlip, creditedNotReceived: z, onTaxRefund: z });
const tips = (tips: string) => ({ tips, occasionalEarnings: z, meetsConditions: true });
const ei = { box14: '5000.00', box15: '5000.00', box7: '30%', hasStoppingBoxes: false };
const oas = { box18: '8000.00', box20: '1000.00', box21: null, box22: null };
const basic = { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true };
const spouse = { workingIncome: '5000.00', isEligibleSpouse: true, hasDisabilityTaxCredit: false, advancedBasic: z };
const medicalExpenses = { expenses: '7000.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false };
const benefits = { stable: true, partnerSplitIncome: 'no', cgebPartner: 'yes', ccb: 'yes', cgeb: 'yes',
  children: [{ birthYear: 2023, birthMonth: 1, sharedCustody: false, ccb: true, cgeb: true, disabilityTaxCredit: 'none' }] };
const label = 'Registered disability savings plan (RDSP) income (box 131 of the T4A slip)';

test('T4A pages 1–2, both slips included once, and T1 pages 3–8', () => {
  // 21,000 - 1,000. Federal 2,900 - 2,338.71, SK 2,100 - 2,046.56.
  // $614.73 before withholding. Two boxes 022 give a $385.27 refund.
  const data = { t4aSlips: [slip('20000.00', '400.00'), slip('1000.00', '600.00')], rdspRepayment: claim('1000.00') };
  const { result, outcome } = estimate(data);
  check(result, t('12500'), 2100000, label, 'Sum of slips: $20,000.00 + $1,000.00',
    input('t4aSlips[0].box131'), input('t4aSlips[1].box131'));
  check(result, t('23200'), 100000, 'Other deductions (specify):', 'Sum of slips: $1,000.00', repaid);
  check(result, t('43700'), 100000, 'Total income tax deducted (amounts from all Canadian slips)', 'Sum of slips: $400.00 + $600.00',
    input('t4aSlips[0].box022'), input('t4aSlips[1].box022'));
  expect(['15000', '23600', '26000', '43500'].map(id => moneyAt(result, t(id)))).toEqual([2100000, 2000000, 2000000, 61473]);
  expect(outcome).toEqual({ kind: 'refund', amount: 38527 });
  expect(estimate({ t4aSlips: [slip('20000.00', '400.00')] }).outcome).toEqual({ kind: 'balanceOwing', amount: 21473 });
});

test('T1032 page 4 counts separate RDSP tax only on line 37', () => {
  // $1,000 of $4,000 transferred. 1/4 of $400 pension tax moves to the partner.
  // $200 on the separate RDSP slip stays with this person. $600 - $100 = $500.
  const data = { ...couple('35000.00'), pensionSplit: { role: 'transferring', splitAmount: '1000.00', monthsTogether: 12, meetsConditions: true } };
  const { result } = estimate({ ...data, t4aSlips: [{ ...slip(z, '400.00'), box016: '4000.00' }, slip('2000.00', '200.00')] });
  expect(['35', '36', '37', '39'].map(line => moneyAt(result, { form: 'T1032', line }))).toEqual([40000, 10000, 60000, 50000]);
  expect(moneyAt(result, t('43700'))).toBe(50000);
  for (const tax of [null, z]) {
    const mixed = estimate({ ...data, t4aSlips: [{ ...slip('2000.00', tax), box016: '4000.00' }] });
    expect(moneyAt(mixed.result, { form: 'T1032', line: '35' })).toBe(0);
  }
});

test('blank, omitted and zero, including a repayment from an earlier year without a current slip', () => {
  expect(estimate({ t4aSlips: [slip(null)], rdspRepayment: claim(z, false) })).toEqual(estimate({ t4aSlips: [{ hasOtherBoxes: false }] }));
  check(estimate({ t4aSlips: [slip(z)] }).result, t('12500'), 0, label, 'Sum of slips: $0.00', input('t4aSlips[0].box131'));
  const { result } = estimate({ rdspRepayment: claim('0.01') });
  expect(moneyAt(result, t('23400'))).toBe(-1);
  expect(moneyAt(result, t('23600'))).toBe(0);
  expect(result.lines.some(l => l.ref.line === '12500')).toBe(false);
});

test('CRA line 23200 requires a repayment of reported income, separate from a plan’s return of assistance', () => {
  expect(RDSP_REPAYMENT).toBe(`Enter the RDSP income you repaid in 2025. Leave this blank if you repaid none.
Are both statements true? Answer no if you are unsure.
- I included this amount in RDSP income on my 2025 return or an earlier return.
- I counted only what I paid back. I left out any grants or bonds the plan returned to the government.`);
  expect(run({ rdspRepayment: claim('0.01', false) })).toEqual({ status: 'unsupported', reasons: [{
    code: 'RDSP_REPAYMENT', field: 'rdspRepayment.meetsConditions', cra: 'T1 line 23200',
    message: 'Check that you repaid the amount in 2025 and reported it as RDSP income for 2025 or an earlier year. BrightTax cannot deduct an unconfirmed repayment.',
  }] });
  expect(run({ questions: { ...questions, rdspIncome: true } })).toEqual({ status: 'unsupported', reasons: [{
    code: 'RDSP_INCOME', field: 'questions.rdspIncome', cra: 'T1 line 12500',
    message: 'BrightTax needs the taxable amount on your 2025 T4A. It cannot handle a T4A in your own name for an RDSP payment made after the beneficiary died, a plan that lost its registration, retirement savings rolled into your RDSP or a T4A for another year.',
  }] });
});

test.each([
  ['rdspRepayment', { rdspRepayment: undefined }], ['rdspRepayment', { rdspRepayment: { ...claim(z), PrivateText: true } }],
  ['rdspRepayment.amount', { rdspRepayment: claim(null) }], ['rdspRepayment.amount', { rdspRepayment: claim('-0.01') }],
  ['rdspRepayment.meetsConditions', { rdspRepayment: { amount: '1.00' } }],
  ['rdspRepayment.meetsConditions', { rdspRepayment: { amount: z, meetsConditions: 'PrivateText' } }],
  ['t4aSlips[0].box131', { t4aSlips: [slip('PrivateText')] }], ['t4aSlips[0].box131', { t4aSlips: [slip('-0.01')] }],
  ['partner.rdspIncome', couple(z, 99)], ['partner.rdspRepayment', couple(z, null, '-1.00')],
  ['partner', { ...couple(z), partner: { ...couple(z).partner, signedNetIncome: 'PrivateText' } }],
  ['t4aSlips[1].box131', { t4aSlips: [slip(max), slip('0.01')] }],
  ['t4aSlips[0].box131', { t4aSlips: [slip(max)], otherEmploymentIncome: tips('0.01') }],
  ['t4aSlips[1].box022', { t4aSlips: [slip(null, max), slip(null, '0.01')] }],
  ['rdspRepayment.amount', { birthYear: 1958, t4aOas: oas, rdspRepayment: claim(max) }],
  ['partner.rdspRepayment', { ...couple(max, null, '0.01'), medicalExpenses, otherEmploymentIncome: tips('5000.00') }],
  ['partner.rdspRepayment', { ...couple(max, null, '0.01'), canadaWorkersBenefit: { ...basic, partner: spouse }, otherEmploymentIncome: tips('5000.00') }],
] as const)('mistakes and oversized totals name the field %s', (field, changes) => {
  const answer = run(changes);
  expect(answer).toEqual({ status: 'invalid', problems: expect.arrayContaining([expect.objectContaining({ field })]) });
  expect(JSON.stringify(answer)).not.toContain('PrivateText');
});

test('T691 Part 1 row 1 through Part 5 row 11, equality and one cent payable', () => {
  // 1,000 on each of 12500 and 23200 cancels. Half of either gain rounded is 162,489.09.
  // Federal 20,081.25 + 26% over 114,750 less 14.5% of 32,258 = 27,816.
  // (Full gain - 177,882) × 20.5% less half of 4,677.41 = 27,816.00 / 27,816.01.
  const gain = (box18: string) => ({ ...couple(z), t4aSlips: [slip('1000.00')], rdspRepayment: claim('1000.00'),
    t5Slips: [{ box18, hasOtherBoxesOrCodes: false }] });
  expect(moneyAt(estimate(gain('324978.17')).result, t('42000'))).toBe(2781600);
  expect(run(gain('324978.18'))).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'MINIMUM_TAX_OWED' })] });
});

test('D1 pages 4–5 and SK428 use ordinary net income for age, no pension or working income', () => {
  // $50,000 exceeds the federal and SK age thresholds by 4,478 and 6,934. Each loses 15%.
  const { result } = estimate({ birthYear: 1958, t4aSlips: [slip('50000.00')], canadaWorkersBenefit: basic, medicalExpenses });
  expect(moneyAt(result, t('30100'))).toBe(835630);
  expect(moneyAt(result, { form: 'SK428', line: '58080' })).toBe(474490);
  expect(result.lines.filter(l => ['31400', '11500', '58360'].includes(l.ref.line))).toEqual([]);
  for (const ref of [s('5'), s('12'), t('45300'), t('45200')]) expect(moneyAt(result, ref)).toBe(0);
  // T778 page 2 excludes RDSP. 2/3 of $3,000 tips is $2,000.
  const care = estimate({ t4aSlips: [slip('50000.00')], otherEmploymentIncome: tips('3000.00'),
    dependentChildren: [{ netIncome: z, claim: 'none' }],
    childCare: { childrenBorn2019OrLater: 1, childrenBorn2009To2018: 0, expenses: '5000.00', otherPerson: null, meetsConditions: true } });
  expect(moneyAt(care.result, t('21400'))).toBe(200000);
  expect(care.checklist.some(item => item.code === 'ACTIVE_FAMILIES_OMITTED')).toBe(true);
});

test('D1 page 2 and the T4E chart isolate RDSP from OAS recovery and deduct EI before OAS', () => {
  // 88,000 + 5,000 EI + 8,000 OAS + 4,000 RDSP - 1,000 OAS recovery - 500 repayment.
  // EI base = 103,500 - 4,000 + 500 = 100,000. Repay 30% of 5,000.
  // OAS base = 98,500, repay 15% of 5,046 = 756.90. Combined 2,256.90.
  const { result } = estimate({ birthYear: 1958, otherInterest: interest('88000.00'), t4aOas: oas,
    t4eSlips: [ei], t4aSlips: [slip('4000.00')], rdspRepayment: claim('500.00') });
  const w = d('23500');
  check(result, t('23200'), 150000, 'Other deductions (specify):', 'Sum of slips: $1,000.00 + $500.00', input('t4aOas.box20'), repaid);
  check(result, chart, 10000000, 'Total of amounts on lines 21300 and 23400 plus the amount of RDSP included on line 23200 of your return, minus the amounts on lines 11700 and 12500',
    'Line 23400 minus RDSP income on line 12500 plus the RDSP repayment on line 23200, treating blanks as zero',
    prior(t('23400')), uccb, input('questions.otherDeductions'), input('questions.rdspIncome'), prior(t('12500')), repaid);
  check(result, w('9'), 400000, 'Registered disability savings plan (RDSP) income from line 12500 of your return',
    'T1 line 12500', prior(t('12500')));
  check(result, w('10'), 550000, 'Add lines 7 to 9.', 'Line 7 plus line 9. Line 8 is blank', prior(w('7')), uccb, prior(w('9')));
  check(result, w('13'), 50000, 'RDSP income repayment (included in the amount on line 23200 of your return)',
    'RDSP part of T1 line 23200', repaid);
  check(result, w('14'), 50000, 'Line 12 plus line 13', 'Line 13. Line 12 is blank', uccb, prior(w('13')));
  expect([w('15'), w('19'), t('23500'), t('42200')].map(ref => moneyAt(result, ref))).toEqual([9850000, 75690, 225690, 225690]);
});

test('D1 page 3 tests income before EI, excluding RDSP but retaining the OAS recovery', () => {
  // 81,000 + 5,000 + 8,000 + 454 - 1,000 = 93,454. One cent more stops.
  const data = { birthYear: 1958, t4aOas: { ...oas, box21: '454.00' }, t4eSlips: [ei],
    t4aSlips: [slip('4000.00')], rdspRepayment: claim('500.00') };
  const { result } = estimate({ ...data, otherInterest: interest('81000.00') });
  const w = d('25000');
  check(result, w('3'), 400000, 'Amount from line 12500 of your return', 'T1 line 12500', prior(t('12500')));
  check(result, w('4'), 400000, 'Line 2 plus line 3', 'Line 3. Line 2 is blank', uccb, prior(w('3')));
  check(result, w('7'), 50000, 'RDSP income repayment (included in the amount on line 23200 of your return)',
    'RDSP part of T1 line 23200', repaid);
  check(result, w('8'), 50000, 'Line 6 plus line 7', 'Line 7. Line 6 is blank', uccb, prior(w('7')));
  expect([w('9'), t('25000'), t('23500')].map(ref => moneyAt(result, ref))).toEqual([9345400, 45400, 150000]);
  expect(moneyAt(estimate({ ...data, otherInterest: interest('80999.99') }).result, w('9'))).toBe(9345399);
  expect(run({ ...data, otherInterest: interest('81000.01') })).toMatchObject({ status: 'unsupported', reasons: [{ code: 'SUPPLEMENT_DEDUCTION' }] });
});

// T4E tests adjusted income alone. With a $1,000 repayment, raw 23400 stays below.
// With $1,000 of income instead it stays above. Compare the same cents on either side.
test.each([
  ['77124.99', false, 0], ['77125.00', false, 0], ['77125.01', true, 0], ['77125.02', true, 1],
] as const)('EI threshold with $5,000 EI and %s interest', (amount, over, due) => {
  for (const adjustment of [{ rdspRepayment: claim('1000.00') }, { t4aSlips: [slip('1000.00')] }]) {
    const { result } = estimate({ ...adjustment, t4eSlips: [ei], otherInterest: interest(amount) });
    expect(result.lines.some(l => l.ref.form === 'T4E')).toBe(over);
    expect(result.lines.some(l => l.ref.part === 'Line 23500 worksheet')).toBe(over || !!adjustment.t4aSlips);
    expect(moneyAt(result, t('23500'))).toBe(due);
  }
});

test('two EI charts stop only when the adjusted test is met', () => {
  const data = { t4eSlips: [ei, ei], otherInterest: interest('72125.00') };
  expect(moneyAt(estimate({ ...data, t4aSlips: [slip('1.00')] }).result, t('23500'))).toBe(0);
  expect(run({ ...data, otherInterest: interest('72125.01'), rdspRepayment: claim('1.00') }))
    .toMatchObject({ status: 'unsupported', reasons: [{ code: 'T4E_MULTIPLE_REPAYMENTS' }] });
});

// $8,000 less $1,000 recovered. OAS on $0.04 above $93,454 rounds to $0.01.
test.each([
  ['86453.99', false, 0], ['86454.00', false, 0], ['86454.01', true, 0], ['86454.04', true, 1],
] as const)('OAS before and after adjustments at %s interest', (amount, over, due) => {
  for (const adjustment of [{ rdspRepayment: claim('1000.00') }, { t4aSlips: [slip('1000.00')] }]) {
    const { result } = estimate({ ...adjustment, birthYear: 1958, t4aOas: oas, otherInterest: interest(amount) });
    expect(result.lines.some(l => l.ref.part === 'Line 23500 worksheet')).toBe(over || !!adjustment.t4aSlips);
    expect(moneyAt(result, t('23500'))).toBe(due);
  }
});

const family = { ...couple('14000.00', '6000.00', '1000.00'), benefits,
  canadaWorkersBenefit: { ...basic, partner: spouse }, otherEmploymentIncome: tips('30000.00'),
  t4aSlips: [slip('40000.00')], rdspRepayment: claim('1500.00'), medicalExpenses };
const net = prior({ form: 'T1', line: 'Partner net income', part: 'Step 1 – Identification and other information' });
const partnerCheck = input('questions.partnerMedicalAdjustments');
const partnerRepayment = input('partner.rdspRepayment');
const partnerIncome = input('partner.rdspIncome');

test('both columns of D1 page 9 and Schedule 6 page 3, including the income test before the worksheet', () => {
  // Signed net $68,500 + $1,500 - $40,000 = $30,000. Partner $14,000 + $1,000 - $6,000 = $9,000.
  // D1 $39,000. 3% medical floor on $68,500 = $2,055. 25% of $4,945 less 5% of $5,706.
  // Schedule 6 removes $5,000 working income. $2,813 less 15% of ($34,000 - $30,639).
  const { result } = estimate(family);
  for (const second of [false, true]) {
    const w = d('45200', second);
    const c = (line: string) => s(line, second);
    const who = second ? 'Partner’s ' : '';
    const repayment = second ? partnerRepayment : repaid;
    const income = second ? partnerIncome : prior(t('12500'));
    const medical = second ? [partnerCheck] : [uccb];
    const workers = second ? [input('questions.cwbPartnerExemptIncome'), partnerCheck] : [uccb];
    const repaymentText = who + 'RDSP repayment on line 23200. Line 21300 is blank';
    const incomeText = who + 'RDSP income on line 12500. Line 11700 is blank';
    check(result, w('2'), second ? 100000 : 150000,
      'Total of the universal child care benefit (UCCB) repayment (line 21300 of the return) and the registered disability savings plan (RDSP) income repayment (included in the amount on line 23200 of the return)',
      repaymentText, repayment, ...medical);
    check(result, c('9'), second ? 100000 : 150000,
      'Total of universal child care benefit (UCCB) repayment (line 21300 of the return) and registered disability savings plan (RDSP) income repayment (included on line 23200 of the return)',
      repaymentText, repayment, ...workers);
    const sum = (second ? '$14,000.00 + $1,000.00' : '$68,500.00 + $1,500.00') + '. Any other line in this total is blank';
    check(result, w('3'), second ? 1500000 : 7000000, 'Line 1 plus line 2', sum, prior(w('1')), prior(w('2')));
    check(result, c('10'), second ? 1500000 : 7000000, 'Add lines 7 to 9.', sum, prior(c('7')), prior(c('9')));
    check(result, w('4'), second ? 600000 : 4000000, 'Total of the UCCB income (line 11700 of the return) and the RDSP income (line 12500 of the return)',
      incomeText, income, ...medical);
    check(result, c('11'), second ? 600000 : 4000000, 'Total of UCCB (line 11700 of the return) and RDSP income (line 12500 of the return)',
      incomeText, income, ...workers);
    check(result, w('5'), second ? 900000 : 3000000, 'Line 3 minus line 4 (if negative, enter "0")',
      'Line 3 minus line 4, treating blanks as zero, not below zero', prior(w('3')), prior(w('4')));
    check(result, c(second ? '38110' : '12'), second ? 900000 : 3000000, 'Line 10 minus line 11 (if negative, enter "0")',
      'Line 10 minus line 11, treating blanks as zero, not below zero', prior(c('10')), prior(c('11')));
  }
  expect([s('5'), s('6'), s('13'), s('14'), s('15'), t('45300')].map(ref => moneyAt(result, ref)))
    .toEqual([3000000, 3500000, 3900000, 500000, 3400000, 230885]);
  expect([t('108'), t('33200'), d('45200')('6'), t('45200')].map(ref => moneyAt(result, ref))).toEqual([205500, 494500, 3900000, 95095]);
  // Partner amounts use the whole $14,000. 16,129 - 14,000 and 21,440 - 14,000.
  expect(moneyAt(result, t('30300'))).toBe(212900);
  expect(moneyAt(result, { form: 'SK428', line: '58120' })).toBe(744000);
});

test('CCB, disability and groceries use both reported 23600 amounts, with both adjustments every period', () => {
  // 68,500 + 14,000 - 40,000 - 6,000 + 1,500 + 1,000 = 39,000.
  // 8,157 - 7% of 763 = 8,103.59. Two adults and a child get 445 + 445 + 234.
  const b = estimate(family).benefits;
  if (b?.status !== 'estimate') throw new Error('Missing benefits');
  expect(b.ccb).toMatchObject({ status: 'estimate', annual: 810359 });
  expect(b.cgeb).toMatchObject({ status: 'estimate', annual: 112400 });
  for (const form of ['CCB', 'CGEB'] as const) {
    for (let month = 0; month < 12; month += form === 'CCB' ? 1 : 3) {
      const part = new Date(Date.UTC(2026, 6 + month)).toISOString().slice(0, 7);
      for (const line of form === 'CCB' ? ['4', '8', '15'] : ['5', '10']) {
        check(b.result, { form, part, line }, 3900000, 'Adjusted family net income',
          'Family net income from line 23600 minus RDSP income plus RDSP repayments',
          prior(t('23600')), net, partnerCheck, input('benefits.partnerSplitIncome'), input('maritalStatus'),
          input('benefits.stable'), uccb, input('questions.rdspIncome'), prior(t('12500')), repaid, partnerIncome, partnerRepayment);
      }
    }
  }
});

test('line 45200 tests the signed loss before adding back a large RDSP repayment', () => {
  // 5000-D1 p. 9, rows 1–6. $40,000 tips less $70,000 repaid leaves a $30,000 loss.
  // Adding $70,000 to the signed amount gives $40,000, below $63,374. Starting
  // at the zero on 23600 would wrongly rule out the supplement. Rows 8–16 give
  // min(25% × $7,000, $1,504) less 5% × ($40,000 - $33,294) = $1,168.70.
  const { result } = estimate({ otherEmploymentIncome: tips('40000.00'), rdspRepayment: claim('70000.00'), medicalExpenses });
  const w = d('45200');
  expect(moneyAt(result, t('23600'))).toBe(0);
  expect([w('1'), w('2'), w('6'), t('45200')].map(ref => moneyAt(result, ref)))
    .toEqual([-3000000, 7000000, 4000000, 116870]);
});

test('the spousal RRIF share stays in family income while RDSP income comes out on line 45200', () => {
  // T2205 rows 21–22. The partner reports the lesser of $4,500 excess and $3,500
  // contributions. At 65 the filer reports $6,000 - $3,500 = $2,500 on 11500.
  // 5000-D1 p. 9. $72,500 net less $40,000 RDSP plus $3,500 partner = $36,000.
  // 25% × ($7,000 - 3% × $72,500) less 5% × ($36,000 - $33,294) = $1,070.95.
  const { result } = estimate({ ...couple('3500.00'), birthYear: 1960, otherEmploymentIncome: tips('30000.00'),
    t4aSlips: [slip('40000.00')], medicalExpenses,
    t4rifSlips: [{ spousal: true, box16: '6000.00', box22: null, box24: '4500.00', box28: null }],
    spousalPlan: { line10: z, line21: z, meetsConditions: true,
      received: { contributions2023: z, contributions2024: z, contributions2025: '3500.00', prior: null } } });
  expect(moneyAt(result, { form: 'T2205', line: '21' })).toBe(350000);
  expect(moneyAt(result, { form: 'T2205', line: '22' })).toBe(250000);
  const w = d('45200');
  expect([t('11500'), t('12500'), t('23600'), w('4'), w('5'), w('6'), t('45200')].map(ref => moneyAt(result, ref)))
    .toEqual([250000, 4000000, 7250000, 4000000, 3250000, 3600000, 107095]);
});

test('signed filer loss and a partner with RDSP income above net income', () => {
  // 30,000 - 40,000 = -10,000. Adding 40,000 to the signed amount restores only 30,000.
  // Partner 1,000 - 4,000 floors to zero. Secondary earner exemption is zero too.
  // Benefits instead use 0 + 1,000 - 4,000 + 40,000 = 37,000.
  const { result, benefits: b } = estimate({ ...family, ...couple('1000.00', '4000.00'), rdspRepayment: claim('40000.00'), t4aSlips: [] });
  for (const ref of [d('45200')('6'), s('15')]) expect(moneyAt(result, ref)).toBe(3000000);
  for (const ref of [d('45200', true)('5'), s('38110', true), s('14')]) expect(moneyAt(result, ref)).toBe(0);
  if (b?.status !== 'estimate') throw new Error('Missing benefits');
  expect(moneyAt(b.result, { form: 'CCB', part: '2026-07', line: '4' })).toBe(3700000);
});

test('partner zero may hide a loss. Only a positive adjustment needs the unknown signed income', () => {
  const partner = couple(z, '1000.00', '1000.01');
  for (const overrides of [{ medicalExpenses: null }, { canadaWorkersBenefit: null }]) {
    expect(run({ ...family, ...partner, ...overrides })).toEqual({ status: 'unsupported', reasons: [{
      code: 'RDSP_PARTNER_NET', field: 'partner.rdspRepayment', cra: 'Schedule 6 line 7 and 5000-D1 line 45200, row 1',
      message: 'Your partner’s line 23600 is zero. Their RDSP repayment could change the result if they had a loss. BrightTax needs their net income before it was set to zero.',
    }] });
  }
  // No signed worksheet needed for benefits alone. An ineligible spouse has no Schedule 6 column.
  expect(estimate({ ...partner, benefits }).benefits?.status).toBe('estimate');
  expect(estimate({ ...family, ...partner, medicalExpenses: null,
    canadaWorkersBenefit: { ...basic, partner: { ...spouse, isEligibleSpouse: false } } }).status).toBe('estimate');
  for (const amount of ['999.99', '1000.00']) {
    const { result } = estimate({ ...family, ...couple(z, '1000.00', amount) });
    const w = d('45200', true);
    const text = 'Partner’s line 23600 is zero and RDSP income covers the repayment, so zero or a loss gives zero';
    check(result, w('5'), 0, 'Line 3 minus line 4 (if negative, enter "0")', text, net, prior(w('2')), prior(w('4')));
    check(result, s('38110', true), 0, 'Line 10 minus line 11 (if negative, enter "0")', text, net, prior(s('9', true)), prior(s('11', true)));
  }
});

test('benefit-only overflow leaves tax intact', () => {
  const { benefits: b } = estimate({ ...couple('1.00', null, max), benefits });
  expect(b).toMatchObject({ status: 'unsupported', reasons: [{ code: 'BENEFITS_INCOME', field: 'benefits' }] });
});

// CWB Step 2 stops at $37,742 even though 15% of the excess already rounds to the
// maximum just below the limit. Check whether the worksheet actually ran.
test.each([['37741.99', true], ['37742.00', false], ['37742.01', false]] as const)('Schedule 6 gate at adjusted %s', (pay, eligible) => {
  const { result } = estimate({ otherEmploymentIncome: tips(pay), t4aSlips: [slip('5000.00')], canadaWorkersBenefit: basic });
  expect(result.lines.some(l => l.ref.form === 'Schedule 6' && l.ref.line === '28')).toBe(eligible);
});

// D1 p. 9 requires less than $63,374. $1,000 repaid reduces reported income only.
// $4,390 in tips plus interest gives the adjusted amount. The $1,504 cap is fully phased out here.
test.each([['58983.99', true], ['58984.00', false], ['58984.01', false]] as const)('supplement limit at %s interest', (amount, eligible) => {
  const { result } = estimate({ otherEmploymentIncome: tips('4390.00'), otherInterest: interest(amount),
    rdspRepayment: claim('1000.00'), medicalExpenses });
  expect(result.lines.some(l => l.ref.part === 'Line 45200 worksheet')).toBe(eligible);
  expect(moneyAt(result, t('45200'))).toBe(0);
});

test('a large negative adjusted amount floors at D1 page 2 row 17 before conversion to cents', () => {
  // Total income is MAX_SAFE_INTEGER cents. Dues leave $82,126 on 23400, so D1 runs.
  // Subtracting 12500 and then $93,454 would exceed the negative range before the zero floor.
  // Half the dues still cause minimum tax, which must give a reason rather than throw.
  const data = { t4eSlips: [ei], t4aSlips: [slip('90071992542409.91')], otherDues: claim('90071992465283.91') };
  expect(run(data)).toMatchObject({ status: 'unsupported', reasons: [{ code: 'MINIMUM_TAX_OWED' }] });
});
