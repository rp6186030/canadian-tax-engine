// Invented amounts from 5000-G, 5000-R, 5000-D1, SK428, 5008-PC, S6 and T691 (25).
import { expectMinimumTax } from './minimum-tax-assertions';
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { SPOUSE_DEATH_QUESTION } from '../../engine/input/sections/pensions';
import { BOX018_QUESTION } from '../../engine/input/sections/t4a';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

type Fields = Record<string, unknown>;
const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const run = (changes: Fields) => calculateReturn({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1960, birthMonth: 12, maritalStatus: 'single',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions, ...changes,
}, files);
function estimate(changes: Fields) {
  const answer = run(changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
const t4a = (fields: Fields) => ({ hasOtherBoxes: false, ...fields });
const rif = (fields: Fields) => ({ box16: null, box22: null, box28: null, ...fields });
const rsp = (fields: Fields) => ({ hasOtherAmounts: false, meetsConditions: true, ...fields });
const t1 = (line: string) => ({ form: 'T1' as const, line });
const province = (line: string) => ({ form: 'SK428' as const, line });
const row = (line: string) => ({ form: '5000-D1' as const, part: 'Line 31400 worksheet', line });
const money = (amount: number) => ({ kind: 'money', amount });
const source = (name: string) => ({ kind: 'input', name });
const prior = (ref: object) => ({ kind: 'line', ref });
const rate = (id: string, jurisdiction = 'federal') => ({ kind: 'rate', year: 2025, jurisdiction, id });
const age = [source('birthYear'), rate('seniorLatestBirthDate'), source('pensionFromSpouseDeath')];
const exclusion = [source('questions.pensionIncome')];
const seven = 'Annuity payments from line 12900 of your return (box 16 of all your T4RSP slips) only if you were 65 years of age or older on December 31, 2025, or you received the payments because of the death of your spouse or common-law partner';

test('December birthday, both kinds of lump sum, several slips and every row of the federal worksheet', () => {
  // 5000-G and footnotes 1, 3. 11500 = 100 + 200 + 300 + 400 + 50. Other lump sum
  // and 028 = 500 + 25. 12900 = 60 + 700 + 90, of which only 150 goes to D1 row 7.
  // 1,050 + 525 + 850 = 2,425 below both basic amounts. Refund all 10 + 20 + 30.
  const { result, outcome } = estimate({
    t4aSlips: [t4a({ box016: '100.00', box018: '200.00', box018Plan: 'yes', box024: '300.00', box022: '20.00' }),
      t4a({ box018: '500.00', box018Plan: 'no', box028: '25.00' })],
    t4rifSlips: [rif({ box16: '400.00', box28: '10.00' }), rif({ box16: '50.00' })],
    t4rspSlips: [rsp({ box16: '60.00', box22: '700.00', box30: '30.00' }), rsp({ box16: '90.00' })],
  });
  expect(result.lines).toContainEqual({ ref: t1('11500'), label: 'Other pensions and superannuation', value: money(105000),
    working: 'Sum of slips: $100.00 + $200.00 + $300.00 + $400.00 + $50.00',
    basis: [...['t4aSlips[0].box016', 't4aSlips[0].box018', 't4aSlips[0].box024', 't4rifSlips[0].box16', 't4rifSlips[1].box16'].map(source),
      ...age, source('t4aSlips[0].box018Plan')] });
  expect(result.lines).toContainEqual({ ref: t1('13000'), label: 'Other income (specify):', value: money(52500),
    working: 'Sum of slips: $25.00 + $500.00',
    basis: [source('t4aSlips[1].box028'), source('t4aSlips[1].box018'), ...age, source('t4aSlips[1].box018Plan')] });
  expect(result.lines).toContainEqual({ ref: t1('12900'), label: 'Registered retirement savings plan (RRSP) income (from all T4RSP slips)',
    value: money(85000), working: 'T4RSP amounts: $60.00 + $700.00 + $90.00',
    basis: ['t4rspSlips[0].box16', 't4rspSlips[0].box22', 't4rspSlips[1].box16'].map(source) });
  expect(result.lines).toContainEqual({ ref: t1('43700'), label: 'Total income tax deducted (amounts from all Canadian slips)',
    value: money(6000), working: 'Sum of slips: $10.00 + $20.00 + $30.00',
    basis: ['t4rifSlips[0].box28', 't4aSlips[0].box022', 't4rspSlips[0].box30'].map(source) });
  expect(result.lines.filter(l => l.ref.part === 'Line 31400 worksheet')).toEqual([
    { ref: row('1'), label: 'Amount from line 11500 of your return', value: money(105000),
      working: 'T1 line 11500', basis: [prior(t1('11500'))] },
    { ref: row('2'), label: 'Foreign pension income included in the amount on line 11500 of your return and deducted on line 25600 of your return',
      value: money(0), working: 'No foreign pension income', basis: exclusion },
    { ref: row('3'), label: 'Income from a U.S. individual retirement account (IRA) included in the amount on line 11500 of your return',
      value: money(0), working: 'No U.S. IRA income', basis: exclusion },
    { ref: row('4'), label: 'Amounts from a registered retirement income fund (RRIF) or a pooled registered pension plan (PRPP) included in the amount on line 11500 of your return and transferred to a registered retirement savings plan (RRSP), a RRIF, a PRPP, or an annuity',
      value: money(0), working: 'No RRIF or PRPP transfers from line 11500', basis: exclusion },
    { ref: row('5'), label: 'Add lines 2 to 4.', value: money(0),
      working: '$0.00 + $0.00 + $0.00. Any other line in this total is blank', basis: ['2', '3', '4'].map(i => prior(row(i))) },
    { ref: row('6'), label: 'Line 1 minus line 5', value: money(105000),
      working: '$1,050.00 minus $0.00', basis: [prior(row('1')), prior(row('5'))] },
    { ref: row('7'), label: seven, value: money(15000), working: 'T4RSP box 16: $60.00 + $90.00',
      basis: [...age, prior(t1('12900')), source('t4rspSlips[0].box16'), source('t4rspSlips[1].box16')] },
    { ref: row('8'), label: 'Line 6 plus line 7', value: money(120000), working: '$1,050.00 + $150.00',
      basis: [prior(row('6')), prior(row('7'))] },
  ]);
  expect(result.lines).toContainEqual({ ref: t1('31400'), label: 'Pension income amount (use Federal Worksheet) (maximum $2,000)',
    value: money(120000), working: 'Lesser of line 8 ($1,200.00) and $2,000.00',
    basis: [prior(row('8')), rate('pensionIncomeMaximum'), source('pensionSplit')] });
  expect(result.lines).toContainEqual({ ref: province('58360'), label: 'Pension income amount (maximum $1,000)',
    value: money(100000), working: 'Lesser of T1 line 31400 ($1,200.00) and $1,000.00',
    basis: [prior(t1('31400')), rate('pensionIncomeMaximum', 'saskatchewan')] });
  expect(moneyAt(result, t1('15000'))).toBe(242500);
  expect(outcome).toEqual({ kind: 'refund', amount: 6000 });
});

test('age 64, box 016 alone qualifies, both types of lump sum and RRIF boxes go to other income', () => {
  // 13000 = 1 + 2 + 4 + 8 + 16, 12900 = 32. Only the 64 pension counts for both credits.
  const { result } = estimate({ birthYear: 1961, birthMonth: 1,
    t4aSlips: [t4a({ box016: '64.00', box018: '1.00', box018Plan: 'yes', box024: '2.00' }),
      t4a({ box018: '4.00', box018Plan: 'no' })],
    t4rifSlips: [rif({ box16: '8.00', box22: '16.00' })], t4rspSlips: [rsp({ box16: '32.00' })] });
  expect(result.lines).toContainEqual({ ref: t1('13000'), label: 'Other income (specify):', value: money(3100),
    working: 'Sum of slips: $1.00 + $2.00 + $4.00 + $8.00 + $16.00',
    basis: [...['t4aSlips[0].box018', 't4aSlips[0].box024', 't4aSlips[1].box018', 't4rifSlips[0].box16', 't4rifSlips[0].box22'].map(source),
      ...age, source('t4aSlips[0].box018Plan'), source('t4aSlips[1].box018Plan')] });
  expect(result.lines).toContainEqual({ ref: row('7'), label: seven, value: money(0),
    working: 'Under 65 and no payments because a spouse or common-law partner died',
    basis: [...age, prior(t1('12900')), source('t4rspSlips')] });
  for (const ref of [t1('11500'), t1('31400'), province('58360')]) expect(moneyAt(result, ref)).toBe(6400);
  expect(moneyAt(result, t1('12900'))).toBe(3200);
  expect(moneyAt(result, t1('15000'))).toBe(12700);
});

// D1 row 8 takes only box 16 even without 11500. Cap first at 2,000 and then at 1,000.
test.each([
  ['0.01', 1, 1], ['999.99', 99999, 99999], ['1000.00', 100000, 100000], ['1000.01', 100001, 100000],
  ['1999.99', 199999, 100000], ['2000.00', 200000, 100000], ['2000.01', 200000, 100000],
] as const)('age 72, RRSP annuity %s', (box16, fed, provincial) => {
  const { result } = estimate({ birthYear: 1953, t4rspSlips: [rsp({ box16 })] });
  expect(result.lines).toContainEqual({ ref: row('1'), label: 'Amount from line 11500 of your return', value: money(0),
    working: 'Line 11500 is blank', basis: [source('t4aSlips'), source('t4rifSlips')] });
  expect(moneyAt(result, t1('31400'))).toBe(fed);
  expect(moneyAt(result, province('58360'))).toBe(provincial);
});

test('no annuity and no CPP or OAS in the pension credit, both age reductions, final balance', () => {
  // 40,000 + 6,000 OAS + 4,000 CPP = 50,000. D1 and SK worksheets reduce 9,028 and 5,785
  // by 15% of 4,478 and 6,934. T1 7,250 - (16,129 + 8,356.30 + 2,000) x 14.5% = 3,409.63.
  // SK 5,250 - (19,491 + 4,744.90 + 2,028 + 1,000) x 10.5% = 2,387.29. Less 5,000 paid.
  const { result, outcome } = estimate({ birthYear: 1953,
    t4aOas: { box18: '6000.00', box20: null, box21: null, box22: null },
    t4aP: { box14: '4000.00', box15: null, box16: null, box18: null, box19: null, box20: '4000.00', box22: null },
    t4rifSlips: [rif({ box16: '40000.00', box28: '5000.00' })] });
  expect(result.lines).toContainEqual({ ref: row('7'), label: seven, value: money(0), working: 'No T4RSP box 16 payments',
    basis: [...age, source('t4rspSlips')] });
  expect(moneyAt(result, row('8'))).toBe(4000000);
  expect(moneyAt(result, t1('30100'))).toBe(835630);
  expect(moneyAt(result, province('58080'))).toBe(474490);
  expect(moneyAt(result, t1('42000'))).toBe(340963);
  expect(moneyAt(result, t1('42800'))).toBe(238729);
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 79692 });
});

// D1 p. 2. $9,000 OAS plus RRIF less $93,454. 15% of 3 cents rounds to zero,
// 4 cents gives one cent and $10 gives $1.50. D1 p. 4 uses the net after repayment.
test.each([
  ['84454.00', 0, 9345400, 183820], ['84454.03', 0, 9345403, 183820],
  ['84454.04', 1, 9345403, 183820], ['84464.00', 150, 9346250, 183692],
] as const)('RRIF %s and OAS recovery', (box16, repayment, net, ageAmount) => {
  const { result } = estimate({ birthYear: 1953, t4rifSlips: [rif({ box16 })],
    t4aOas: { box18: '9000.00', box20: null, box21: null, box22: null } });
  expect(moneyAt(result, t1('23500'))).toBe(repayment);
  if (repayment) expect(moneyAt(result, t1('42200'))).toBe(repayment);
  expect(moneyAt(result, t1('23600'))).toBe(net);
  expect(moneyAt(result, t1('30100'))).toBe(ageAmount);
});

const benefits = {
  canadaWorkersBenefit: { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true },
  medicalExpenses: { expenses: '5000.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false },
};
test('pension income reduces both benefits without qualifying as work', () => {
  // Schedule 6 pp.2–4. 1,633 less 15% of (net - 26,855).
  // D1 p.9. 25% of (5,000 - 3% of net) less 5% of the excess over 33,294.
  const work = { otherEmploymentIncome: { tips: '30000.00', occasionalEarnings: '0.00', meetsConditions: true } };
  const slips = { t4aSlips: [t4a({ box016: '3000.00' })], t4rifSlips: [rif({ box16: '2000.00' })] };
  for (const [fields, net, cwb, medical] of [
    [work, 3000000, 116125, 102500], [{ ...work, ...slips }, 3500000, 41125, 90220],
  ] as const) {
    const { result } = estimate({ ...fields, ...benefits });
    expect(moneyAt(result, { form: 'Schedule 6', line: '5' })).toBe(3000000);
    expect(moneyAt(result, { form: 'Schedule 6', line: '7' })).toBe(net);
    expect(moneyAt(result, t1('45300'))).toBe(cwb);
    expect(moneyAt(result, t1('45200'))).toBe(medical);
  }
  // With no work, the $5,000 alone cannot meet either earned income test.
  const { result } = estimate({ ...slips, ...benefits });
  for (const id of ['45300', '45200']) expect(moneyAt(result, t1(id))).toBe(0);
});

test('T691 Part 5 row 11 changes from zero to one cent', () => {
  // 64 years old. Total 600 pension + 200 RRSP + 200 RRIF + half the gain = 171,361.43.
  // T1 20,081.25 + 26% of (171,361.43 - 114,750) less 14.5% of (16,129 + 600)
  // = 32,374.51. T691 20.5% of (gain + 1,000 - 177,882) less half of 2,425.71,
  // rounded at rows 97 and 98, gives 32,374.51 and 32,374.52. Withholding comes later.
  const sample = (box18: string) => ({
    birthYear: 1961, t4aSlips: [t4a({ box016: '600.00' })], t4rspSlips: [rsp({ box16: '200.00' })],
    t4rifSlips: [rif({ box16: '200.00', box28: '40.00' })], t5Slips: [{ box18, hasOtherBoxesOrCodes: false }],
  });
  const draft = createDraft(2025);
  draft.lines.push(...estimate(sample('340722.85')).result.lines);
  const check = checkMinimumTax(draft, files.federal, false);
  expect(check.part1).toMatchObject({ 1: 17136143, 98: 121286, 103: 3237451 });
  expect(check.part2).toMatchObject({ 1: 3480022, 2: 242571 });
  expect(check.part3[15]).toBe(3237451);
  expect(check.part5[11]).toBe(0);
  expectMinimumTax(run(sample('340722.86')), 1);
});

test('empty, blank or zero pension boxes leave unrelated returns alone', () => {
  const base = { t4rspSlips: [rsp({ box22: '100.00' })] };
  expect(estimate({ ...base, t4rifSlips: [rif({}), rif({ box16: '0.00', box22: '0.00' })],
    t4aSlips: [t4a({}), t4a({ box016: null, box018: null, box024: null }),
      t4a({ box016: '0.00', box018: '0.00', box018Plan: 'unsure', box024: '0.00' })] })).toEqual(estimate(base));
  const { result } = estimate({ t4rifSlips: [rif({ box28: '0.00', box22: '0.00' })],
    t4rspSlips: [rsp({ box16: '0.00', meetsConditions: false })] });
  expect(moneyAt(result, t1('43700'))).toBe(0);
  expect(result.lines.filter(l => ['11500', '12900', '13000', '31400', '58360'].includes(l.ref.line))).toEqual([]);
});

test('T4RSP and T4RIF page 2 exclusions need no entry, including on an otherwise blank slip', () => {
  // A slip with just a direct transfer (35) or ALDA purchase (37) has no reportable amount.
  expect(estimate({ t4rspSlips: [rsp({})], t4rifSlips: [rif({})] })).toEqual(estimate({}));
  for (const box of ['box35', 'box37']) {
    for (const [key, slip] of [['t4rspSlips', rsp], ['t4rifSlips', rif]] as const) {
      expect(run({ [key]: [slip({ [box]: '100.00' })] })).toMatchObject({
        status: 'invalid', problems: [{ field: key + '[0].' + box }],
      });
    }
  }
});

test('box 22 conflict starts at 65 and only for a positive amount', () => {
  for (const birthYear of [1960, 1953]) {
    expect(run({ birthYear, t4rifSlips: [rif({ box22: '0.00' }), rif({ box22: '0.01' })] })).toEqual({
      status: 'unsupported', reasons: [{ code: 'T4RIF_BOX22_CONFLICT', field: 't4rifSlips[1].box22',
        cra: '5000-G, Retirement income summary table and T4RIF, page 2',
        message: 'For someone 65 or older with T4RIF box 22 income unrelated to a death, the CRA guide says line 11500 and the CRA slip instructions say line 13000. Check with the CRA before claiming the pension income amount.' }],
    });
  }
  const { result } = estimate({ birthYear: 1961, t4rifSlips: [rif({ box22: '0.01' })] });
  expect(moneyAt(result, t1('13000'))).toBe(1);
  expect(result.lines.filter(l => ['11500', '31400', '58360'].includes(l.ref.line))).toEqual([]);
});

test('before 65 an unknown plan gives the same full return as either known plan', () => {
  // 5000-G footnote 1. All $725 goes to 13000 without a pension amount.
  const lump = (box018Plan: string) => ({ birthYear: 1961, birthMonth: 1,
    t4aSlips: [t4a({ box018: '725.00', box018Plan, box022: '50.00' })] });
  const unsure = estimate(lump('unsure'));
  for (const plan of ['yes', 'no']) expect(unsure).toEqual(estimate(lump(plan)));
  expect(moneyAt(unsure.result, t1('13000'))).toBe(72500);
  expect(unsure.result.lines.filter(l => ['11500', '31400', '58360'].includes(l.ref.line))).toEqual([]);
  expect(unsure.outcome).toEqual({ kind: 'refund', amount: 5000 });
  expect(run({ ...lump('unsure'), pensionFromSpouseDeath: true })).toEqual({
    status: 'unsupported', reasons: [expect.objectContaining({ code: 'PENSION_SPOUSE_DEATH' })],
  });
});

test.each([1960, 1953])('unknown lump sum plan for birth year %i gives no estimate', birthYear => {
  expect(run({ birthYear, t4aSlips: [t4a({ box018: '725.00', box018Plan: 'unsure' })] })).toEqual({
    status: 'unsupported', reasons: [{ field: 't4aSlips[0].box018Plan', code: 'T4A_LUMP_SUM_PLAN',
      cra: '5000-G, Retirement income summary table, footnote 1',
      message: 'Check with the payer. BrightTax needs to know whether the whole T4A box 018 amount came from a specified pension plan or a money purchase registered pension plan.' }],
  });
});

test.each<[string, Fields]>([
  ['PENSION_SPOUSE_DEATH', { pensionFromSpouseDeath: true }],
  ['T4A_OTHER_BOXES', { t4aSlips: [t4a({ hasOtherBoxes: true })] }],
  ['RRIF_EXCEPTIONS', { questions: { ...questions, rrifExceptions: true } }],
  ['PENSION_INCOME', { questions: { ...questions, pensionIncome: true } }],
  ['RDSP_INCOME', { questions: { ...questions, rdspIncome: true } }],
  ...['box016', 'box018', 'box024'].map((box): [string, Fields] => ['NEGATIVE_T4A_PENSION', { t4aSlips: [t4a({ [box]: '-745.67' })] }]),
])('%s refuses with no number or personal details', (code, fields) => {
  const answer = run({ t4rifSlips: [rif({ box16: '745.67' })], ...fields });
  expect(answer).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code })] });
  expect(JSON.stringify(answer)).not.toContain('745.67');
});

const secret = 'private-7654321';
const max = '90071992547409.91';
const rentalIncome = {
  grossRents: '1.00', personalPortion: '0.00', otherIncome: '0.00', meetsConditions: true,
  expenses: { advertising: '0.00', insurance: '2.00', interestAndBankCharges: '0.00', office: '0.00', professionalFees: '0.00',
    management: '0.00', repairs: '0.00', salaries: '0.00', propertyTaxes: '0.00', travel: '0.00', utilities: '0.00', other: '0.00' },
};
test.each<[string, Fields]>([
  ['t4rifSlips', { t4rifSlips: undefined }], ['t4rifSlips', { t4rifSlips: null }],
  ['t4rifSlips[0]', { t4rifSlips: Array(1) }], ['t4rifSlips[0]', { t4rifSlips: [rif({ [secret]: secret })] }],
  ['t4rifSlips[0].box16', { t4rifSlips: [rif({ box16: undefined })] }],
  ['t4rifSlips[0].box22', { t4rifSlips: [rif({ box22: secret })] }],
  ['t4rifSlips[0].box28', { t4rifSlips: [rif({ box28: 1 })] }],
  ['t4rifSlips[0].box32', { t4rifSlips: [rif({ box32: secret })] }],
  ['pensionFromSpouseDeath', { pensionFromSpouseDeath: undefined }], ['pensionFromSpouseDeath', { pensionFromSpouseDeath: secret }],
  ['t4aSlips[0].box018Plan', { t4aSlips: [t4a({ box018: '1.00' })] }],
  ['t4aSlips[0].box018Plan', { t4aSlips: [t4a({ box018: '1.00', box018Plan: secret })] }],
  ['t4aSlips[0].box016', { t4aSlips: [t4a({ box016: 12 })] }],
  ['t4aSlips[0].box018', { t4aSlips: [t4a({ box018: secret })] }],
  ['t4aSlips[0].box024', { t4aSlips: [t4a({ box024: '1.001' })] }],
  ['t4aSlips[0].box194', { t4aSlips: [t4a({ box194: secret })] }],
  // A cent over safe cents on 11500, 13000, 15000, D1 row 8 and 43700. A $1 loss
  // can conceal the excess in a subtotal. Schedule 3 includes half a two-cent gain.
  ['t4rifSlips[0].box16', { t4aSlips: [t4a({ box016: max })], t4rifSlips: [rif({ box16: '0.01' })] }],
  ['t4rifSlips[0].box22', { birthYear: 1961, rentalIncome, t4aSlips: [t4a({ box028: max })], t4rifSlips: [rif({ box22: '0.01' })] }],
  ['t4aSlips[0].box024', { birthYear: 1961, t5Slips: [{ box18: '0.02', hasOtherBoxesOrCodes: false }], t4aSlips: [t4a({ box024: max })] }],
  ['t4rspSlips[0].box16', { rentalIncome, t4rifSlips: [rif({ box16: max })], t4rspSlips: [rsp({ box16: '0.01' })] }],
  ['t4rifSlips[1].box28', { t4rifSlips: [rif({ box28: max }), rif({ box28: '0.01' })] }],
])('%s gives a field error without quoting the entry', (field, changes) => {
  const answer = run(changes);
  expect(answer).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field })] });
  expect(JSON.stringify(answer)).not.toContain(secret);
  expect(JSON.stringify(answer)).not.toContain(max);
});

test('questions cover the guide exceptions, slip instructions and all three worksheet exclusions', () => {
  expect(SPOUSE_DEATH_QUESTION).toBe('Did you receive any pension, lump sum, RRIF payment or annuity on a T4A, T4RIF or T4RSP because your spouse or common-law partner died? Answer yes if you are unsure.');
  expect(BOX018_QUESTION).toBe(`Was the lump sum in box 018 from a specified pension plan (SPP) or a money purchase registered pension plan (RPP)?
- Choose yes if all of it was from those plans. Choose no if none of it was.
- Choose unsure if only part was from those plans or you do not know. If you were 65 or older at the end of 2025, check with the payer.`);
  expect(QUESTIONS.pensionIncome.ask).toBe(`Does any of this apply to your private pensions, lump sums, RRIF payments or annuities? Answer yes if you are unsure.
Leave out OAS, federal supplements and CPP benefits. BrightTax checks those separately.
- You received income from a U.S. IRA or 401(k), converted an IRA to a Roth IRA or received a payment from a retirement compensation arrangement (T4A-RCA).
- For your 2025 return, you transferred a payment included in your income to an RRSP, RRIF, pooled registered pension plan (PRPP), annuity or registered disability savings plan (RDSP).
- You received a payment because someone other than your spouse or common-law partner died. Leave out regular foreign survivor pensions entered here.
- You want to deduct past-service pension contributions on your 2025 return.
- You have a negative amount or a pension, lump sum, annuity, RRIF payment, slip or tax deduction you could not enter. Leave out a T4RIF with amounts only in box 35 or 37.`);
  expect(QUESTIONS.rrifExceptions.ask).toBe(`Do any of these exceptions apply to a T4RIF or a spousal RRIF? Answer yes if you are unsure.
Leave out box 35, a direct transfer after a marriage or common-law relationship ended. Leave out the annuity purchase in box 37 and do not claim a deduction for it.
- There is an amount in box 18, 20 or 36, or a date in box 30.
Mark a spousal RRIF separately. Boxes 26 and 32 alone do not count here. Never enter a SIN or account number.
- Box 22 shows a deduction in brackets.`);
  expect(QUESTIONS.rdspIncome.ask).toBe(`Does any of this apply to your 2025 return? Answer yes if you are unsure. Answer no if none apply.
- You are the beneficiary of a registered disability savings plan (RDSP) and are missing a T4A for taxable income from it.
- You received a T4A in your own name for an RDSP payment made after the beneficiary died.
- You are the beneficiary and the RDSP lost its registration in 2025. Answer no for this point if the holder chose to close the plan.
- In 2025, money from the RRSP, RRIF or pension plan of a parent or grandparent who died was rolled into your RDSP. Leave out a rollover from a registered education savings plan (RESP).
- You want to include an RDSP T4A for another year on this return.
RDSP income belongs on the beneficiary’s return, even if you hold the plan or the slip was sent to you. If you are the beneficiary, enter box 131 from each 2025 T4A, including a payment when the plan was closed. Enter any RDSP income you repaid separately.`);
});

test.each([
  ['box16', 'BrightTax cannot handle a negative amount in T4RIF box 16. Check the slip with the issuer.'],
  ['box22', 'A deduction in T4RIF box 22 needs a separate calculation on line 23200.'],
  ['box28', 'BrightTax cannot handle a negative amount in T4RIF box 28. Check the slip with the issuer.'],
])('negative T4RIF %s names only the relevant box', (box, message) => {
  expect(run({ t4rifSlips: [rif({}), rif({ [box]: '-745.67' })] })).toEqual({ status: 'unsupported',
    reasons: [{ code: 'NEGATIVE_T4RIF', cra: 'T4RIF, page 2', field: `t4rifSlips[1].${box}`, message }] });
});

test('a withdrawal above the RRIF minimum counts once and gives a single conditional T746 reminder', () => {
  // T4RIF p.2. The $400 excess in box 24 is already in the first $1,400.
  // Add $100 from a second fund. No deduction unless separately established.
  const blank = [rif({}), rif({ box16: '0.00', box28: '1.00' })];
  const code = 'RRIF_UNUSED_REFUND';
  expect(estimate({ t4rifSlips: blank }).checklist.some(note => note.code === code)).toBe(false);
  const { result, checklist } = estimate({ t4rifSlips: [...blank, rif({ box16: '1400.00' }), rif({ box16: '100.00' })] });
  for (const id of ['11500', '15000', '23600', '31400']) expect(moneyAt(result, t1(id))).toBe(150000);
  expect(result.lines.map(l => l.ref)).not.toContainEqual(t1('23200'));
  expect(checklist.filter(note => note.code === code)).toEqual([{ code, field: 't4rifSlips[2].box16', cra: null,
    message: 'Box 16 already includes T4RIF box 24. If box 24 includes a refund of RRSP contributions you could not deduct, check Form T746. You may be able to claim a deduction on line 23200. This estimate includes no such deduction.' }]);
});

test('the six included T4A boxes stay inside their totals and eligible box 135 premiums go to medical expenses once', () => {
  // T4A p.2. A box 108 amount is already in 018. A box 115 amount is already in 024.
  // At 65 the non-qualifying lump sum goes to 13000 and the annuity to 11500.
  // T1 p.6 rows 107–112. Eligible premiums of $500 less 3% of $10,000 leave $200.
  const { result } = estimate({ t4aSlips: [t4a({ box018: '4000.00', box018Plan: 'no', box024: '6000.00' })],
    medicalExpenses: { ...benefits.medicalExpenses, expenses: '500.00' } });
  expect(moneyAt(result, t1('13000'))).toBe(400000);
  expect(moneyAt(result, t1('11500'))).toBe(600000);
  expect(moneyAt(result, t1('15000'))).toBe(1000000);
  expect(moneyAt(result, t1('33099'))).toBe(50000);
  expect(moneyAt(result, t1('33200'))).toBe(20000);
});
