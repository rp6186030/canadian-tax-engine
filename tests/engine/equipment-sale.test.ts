// Invented entries. T2125, T2042, T1163, T1175, Schedules 3, 6 and 8 and T691 E (25).
import { expect, test } from 'vitest';
import sk from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { checkInput } from '../../engine/input/check-input';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { businessCcaConditionsQuestion, businessSaleHelp } from '../../engine/input/sections/businessCca';
import { costKeys } from '../../engine/input/sections/selfEmployment';
import { expenseKeys } from '../../engine/input/sections/rentalIncome';
import { parseDollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { getLine, moneyAt, type Basis, type FormId } from '../../engine/result';
import { calculateReturn } from '../../engine/return';
import { rates as federal } from './federal/helpers';
import { expectMinimumTax, expectNegativeBasic } from './minimum-tax-assertions';

const files = { federal, saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(k => [k, false]));
const z = '0.00';
const max = '90071992547409.91';
const expenses = Object.fromEntries(costKeys.map(k => [k, z]));
const business = { kind: 'business', sales: '4400.00', otherIncome: z, expenses, goodsSold: null, homeOffice: null, meetsConditions: true };
const farm = { agriPrograms: false, method: 'cash', income: { 9371: '4400.00' }, expenses: {}, inventory: null, homeOffice: null, meetsConditions: true };
const program = { ...farm, agriPrograms: true, income: { 9950: '4400.00' } };
const sale = (proceeds: string, capitalCost = '200.00', sellingExpenses = z) => ({ proceeds, capitalCost, sellingExpenses });
type Fields = Record<string, unknown>;
const item = (changes: Fields = {}) => ({ class: '8', openingUcc: '100.00', additions: z, claim: null,
  hasPropertyAtYearEnd: false, dispositions: [sale('1200.00')], ...changes });
const group = (classes: unknown[], days = 365, meetsConditions = true) => ({ classes, days, meetsConditions });
const entries = (businessCca: unknown, changes: Fields = {}) => ({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, questions, selfEmployment: business, businessCca, ...changes,
});
const run = (cca: unknown, changes?: Fields) => calculateReturn(entries(cca, changes), files);
function estimate(cca: unknown, changes?: Fields) {
  const a = run(cca, changes);
  if (a.status !== 'estimate') throw new Error(JSON.stringify(a));
  const amount = (line: string, form: FormId = 'T2125', part?: string) =>
    moneyAt(a.result, part ? { form, line, part } : { form, line });
  const line = (form: FormId, part = '') => (line: string, amount: number, label: string, working: string, ...basis: Basis[]) => {
    const ref = part ? { form, part, line } : { form, line };
    expect(getLine(a.result, ref)).toEqual({ ref, value: { kind: 'money', amount }, label, working, basis });
  };
  return { ...a, amount, line, col: (n: string, ...ids: string[]) => ids.map(id => amount(id, 'T2125', 'Area A, Class ' + n)),
    t1: (id: string) => amount(id, 'T1'), s3: (id: string) => amount(id, 'Schedule 3') };
}
const list = 'businessCca.classes';
const first = list + '[0]';
const sales = first + '.dispositions';
const input = (name: string): Basis => ({ kind: 'input', name });
const source = (key: string) => input(first + '.' + key);
const from = (line: string, part = '', form: FormId = 'T2125'): Basis => ({ kind: 'line', ref: part ? { form, part, line } : { form, line } });
const rate = (id: string): Basis => ({ kind: 'rate', jurisdiction: 'federal', year: 2025, id });
const conditions = input('businessCca.meetsConditions');
const A = 'Area A, Class 8';
const D = 'Area D, Class 8';
const col = (line: string) => from(line, A);
const saleClass = item({ additions: '50.00', hasPropertyAtYearEnd: true,
  dispositions: [sale('12.01', '10.00', '2.00'), sale('11.00', '60.00', '1.00')] });

test('T2125 trade-in and second disposal in one class, price capped before pooling', () => {
  // Area D: min(10, 12.01 - 2) + min(60, 11 - 1) = 20. Schedule 3: 0.01 + 0.
  // 7 = 100 + 50 - 20 = 130. 17 = (50 - 20)/2 = 15. 19 = 145. Maximum 29, choose 20.
  const a = estimate(group([{ ...saleClass, claim: '20.00' }]));
  const d = a.line('T2125', D);
  const c = a.line('T2125', A);
  const at = (i: number, k: string) => input(sales + '[' + i + '].' + k);
  d('3', 2000, 'Proceeds of disposition (should not be more than the capital cost)',
    'Add the lesser of capital cost and proceeds less selling expenses for each item', source('class'), conditions,
    ...[0, 1].flatMap(i => ['capitalCost', 'proceeds', 'sellingExpenses'].map(k => at(i, k))));
  d('5', 2000, 'Business part (column 3 minus column 4)', 'Column 3. No personal use', from('3', D), conditions);
  c('2', 10000, 'Undepreciated capital cost (UCC) at the start of the year', 'Adjusted closing balance from 2024', source('class'), source('openingUcc'));
  c('3', 5000, 'Cost of additions in the year (see Areas B and C below)', 'Business part from Area B, column 5', source('class'), source('additions'));
  c('5', 2000, 'Proceeds of dispositions in the year (see Areas D and E below)', 'Business part from Area D, column 5', from('5', D));
  c('7', 13000, 'UCC after additions and dispositions', 'Opening balance plus purchases minus proceeds', col('2'), col('3'), col('5'));
  c('10', 5000, 'Cost of remaining additions after immediate expensing', 'Column 3. No immediate expensing', col('3'));
  c('12', 5000, 'Cost of remaining additions from column 10 that are RIIPs or ZEVs acquired after 2024', 'All additions qualify as RIIPs', col('10'), conditions);
  c('13', 13000, 'Remaining UCC after immediate expensing', 'Column 7. No immediate expensing', col('7'));
  c('14', 2000, 'Proceeds of dispositions available to reduce additions of AIIPs, RIIPs and ZEVs',
    'Column 5 minus column 10 plus column 12, not below zero. Column 11 is blank', col('5'), col('10'), col('12'));
  c('16', 2000, 'Proceeds of dispositions available to reduce additions of RIIPs and ZEVs acquired after 2024',
    'Column 14 minus blank column 11, not below zero', col('14'));
  c('17', 1500, 'UCC adjustment for current-year additions of RIIPs and ZEVs acquired after 2024',
    'Column 12 minus column 16, not below zero, times 50%, rounded to cents', col('12'), col('16'), rate('businessCcaFactor8'));
  c('18', 0, 'Adjustment for current-year additions subject to the half-year rule',
    'Column 10 minus columns 11, 12 and 5, not below zero, then multiply by 50%. All additions qualify as RIIPs',
    col('10'), col('12'), col('5'), rate('businessCcaHalfYear'));
  c('19', 14500, 'Base amount for CCA', 'Column 13 plus column 17 minus column 18', col('13'), col('17'), col('18'));
  c('21', 2000, 'CCA for the year', 'Chosen claim. Limit is column 19 times 20% times 365/365, rounded once to cents, up to column 7 ($29.00 maximum)',
    col('19'), rate('businessCcaRate8'), input('businessCca.days'), rate('businessCcaYearDays'), col('7'), source('claim'), conditions, source('hasPropertyAtYearEnd'));
  c('22', 11000, 'UCC at the end of the year', '$130.00 minus $20.00', col('7'), col('21'));
  a.line('T2125', 'Area D')('9926', 2000, 'Total equipment dispositions in the year: Total of column 5', '$20.00', from('5', D));
  a.line('T2125', 'Area B')('9925', 5000, 'Total equipment additions in the year: Total of column 5', '$50.00', col('3'));
  a.line('T2125', 'Area A')('ii', 2000, 'Total CCA claim for the year: Total of column 21', '$20.00', col('21'));
  a.line('T2125')('9936', 2000, 'Capital cost allowance (CCA)', 'Area A amount ii. Personal use and business-use-of-home CCA are already excluded', from('ii', 'Area A'), conditions);
  const s = a.line('Schedule 3');
  s('13599', 2301, 'Total proceeds of disposition', '$12.01 + $11.00', at(0, 'proceeds'), at(1, 'proceeds'));
  s('13800', 1, 'Total gain or loss', '$12.01 minus $10.00 minus $2.00, not below zero = $0.01. $11.00 minus $60.00 minus $1.00, not below zero = $0.00',
    from('13599', '', 'Schedule 3'), at(0, 'capitalCost'), at(0, 'sellingExpenses'), at(1, 'capitalCost'), at(1, 'sellingExpenses'));
  expect([a.s3('19700'), a.s3('19900'), a.t1('12700')]).toEqual([1, 1, 1]);
});

test.each([z, '5.00'])('T2125 note 3 preserves the other entries of %s on 8230 and 9270', other => {
  // $100 - $200 = -$100, even if something remains. $100 - $40 gives a $60 terminal loss.
  const a = estimate(group([item({ hasPropertyAtYearEnd: true }), item({ class: '50', dispositions: [sale('40.00')] })]),
    { selfEmployment: { ...business, otherIncome: other, expenses: { ...expenses, other } } });
  const b = 'Area A, Class 50';
  const left = input(list + '[1].hasPropertyAtYearEnd');
  for (const [part, why, basis] of [[A, 'Recapture on line 8230', [col('7')]],
    [b, 'No property left. Terminal loss on line 9270', [from('7', b), left]]] as const) {
    expect(a.result.lines.filter(r => r.ref.part === part).map(r => r.ref.line)).toEqual(['2', '5', '7', '21', '22']);
    a.line('T2125', part)('21', 0, 'CCA for the year', why, ...basis);
    a.line('T2125', part)('22', 0, 'UCC at the end of the year', why, ...basis);
  }
  const t = a.line('T2125');
  const extra = other === z ? 0 : 500;
  const suffix = extra ? ' plus the other amount entered' : '';
  t('8230', 10000 + extra, 'Other income (specify):', 'Recapture from negative amounts in Area A column 7' + suffix,
    ...extra ? [input('selfEmployment.otherIncome')] : [], col('7'));
  t('3O', 10000 + extra, 'Subtotal', 'Line 8230. Line 8290 is blank', from('8230'));
  t('9270', 6000 + extra, 'Other expenses (specify):', 'Terminal losses from positive amounts in Area A column 7 with no property left' + suffix,
    ...extra ? [input('selfEmployment.expenses.other')] : [], from('7', b), left);
  a.line('T2125', 'Area A')('ii', 0, 'Total CCA claim for the year: Total of column 21', '$0.00 + $0.00', col('21'), from('21', b));
  a.line('T2125', 'Area D')('9926', 24000, 'Total equipment dispositions in the year: Total of column 5', '$200.00 + $40.00', from('5', D), from('5', 'Area D, Class 50'));
  expect([a.amount('9936'), a.t1('13499'), a.t1('13500'), a.s3('13599'), a.s3('13800')]).toEqual([0, 450000 + extra, 444000, 124000, 100000]);
});

test.each([
  ['1.00', 0, 10000, 0, 0], ['100.99', 9999, 1, 0, 0], ['101.00', 10000, 0, 0, 0],
  ['101.01', 10001, -1, 1, 0], ['200.99', 19999, -9999, 9999, 0], ['201.00', 20000, -10000, 10000, 0],
  ['201.01', 20000, -10000, 10000, 1],
] as const)('net price one cent around UCC and cost with gross %s', (price, capped, balance, recapture, gain) => {
  // $1 selling costs. Column 5 = min(200, price - 1), 7 = 100 - 5. Gain = max(0, price - 201).
  for (const hasPropertyAtYearEnd of [true, false]) {
    const a = estimate(group([item({ hasPropertyAtYearEnd, dispositions: [sale(price, '200.00', '1.00')] })]));
    expect(a.col('8', '5', '7')).toEqual([capped, balance]);
    expect([a.s3('13800'), a.s3('19900')]).toEqual([gain, gain]);
    expect(a.t1('13500')).toBe(440000 + recapture - (!hasPropertyAtYearEnd && balance > 0 ? balance : hasPropertyAtYearEnd && balance === 10000 ? 2000 : 0));
    expect(a.result.lines.some(l => l.ref.form === 'T2125' && l.ref.line === '9270')).toBe(!hasPropertyAtYearEnd && balance > 0);
  }
});

test.each([[1, '0.08', '0.09', 8], [214, '17.00', '17.01', 1700], [364, '28.92', '28.93', 2892],
  [365, '29.00', '29.01', 2900]] as const)('sale with a %i-day period', (days, limit, over, expected) => {
  // $145 × 20% × days/365, round only at 21.
  for (const claim of [null, limit]) expect(estimate(group([{ ...saleClass, claim }], days)).amount('9936')).toBe(expected);
  invalid(group([{ ...saleClass, claim: over }], days), first + '.claim');
});

function invalid(cca: unknown, field: string, changes?: Fields) {
  const a = run(cca, changes);
  expect(a).toEqual({ status: 'invalid', problems: expect.arrayContaining([expect.objectContaining({ field })]) });
  for (const value of ['private-value', max, '8675309.00']) expect(JSON.stringify(a)).not.toContain(value);
}

test('empty lists preserve the old return and false answers with zero amounts do not block', () => {
  const plain = { class: '8', openingUcc: '100.00', additions: z, claim: null };
  for (const more of [{}, { hasPropertyAtYearEnd: true }]) {
    expect(run(group([{ ...plain, dispositions: [], ...more }]))).toEqual(run(group([plain])));
  }
  const empty = item({ openingUcc: z, dispositions: [sale(z, z)], claim: z });
  for (const flag of [false, true]) expect(run(group([empty], 365, flag))).toEqual(run(null));
  // A real scrapped tool with a $100 balance gives a $100 terminal loss, even at zero proceeds.
  const a = estimate(group([item({ dispositions: [sale(z)], claim: z })]));
  expect([a.amount('9270'), a.s3('13599'), a.s3('13800'), a.t1('13500')]).toEqual([10000, 0, 0, 430000]);
  // A fully depreciated item can still be sold. Keep the source index after an empty class.
  const b = estimate(group([empty, item({ class: '12', openingUcc: z })]));
  b.line('T2125', 'Area A, Class 12')('2', 0, 'Undepreciated capital cost (UCC) at the start of the year', 'Adjusted closing balance from 2024',
    input(list + '[1].class'), input(list + '[1].openingUcc'));
  expect([b.amount('8230'), b.s3('13800')]).toEqual([20000, 100000]);
  b.line('Schedule 3')('13599', 120000, 'Total proceeds of disposition', '$1,200.00', input(list + '[1].dispositions[0].proceeds'));
});

test('missing, malformed and contradictory disposal entries identify the field privately', () => {
  const left = first + '.hasPropertyAtYearEnd';
  const one = sales + '[0]';
  for (const v of [null, undefined, 'private-value', 0, {}]) {
    invalid(group([item({ dispositions: v })]), sales);
    invalid(group([item({ hasPropertyAtYearEnd: v })]), left);
    invalid(group([item({ dispositions: [v] })]), typeof v === 'object' && v !== null ? one + '.capitalCost' : one);
  }
  const { hasPropertyAtYearEnd: _, ...missing } = item();
  invalid(group([missing]), left);
  invalid(group([item({ dispositions: Array(1) })]), one);
  invalid(group([item({ dispositions: [{ ...sale('8675309.00'), 'private-value': 1 }] })]), one);
  for (const key of Object.keys(sale(z))) {
    for (const v of [null, undefined, '', 'private-value', '-0.01', '0.001', 1, '90071992547409.92']) {
      invalid(group([item({ dispositions: [{ ...sale('8675309.00'), [key]: v }] })]), one + '.' + key);
    }
  }
  for (const number of ['6', '10', '10.1', '14.1', '54']) invalid(group([item({ class: number })]), first + '.class');
  invalid(group([item({ dispositions: [] })]), left);
  invalid(group([item({ additions: '200.01' })]), left);
  // All $200 of purchases could have been sold. $200.01 could not.
  expect(estimate(group([item({ additions: '200.00' })])).amount('9270')).toBe(10000);
  for (const price of ['99.99', '100.00', '100.01']) {
    invalid(group([item({ dispositions: [sale(price)], claim: '0.01' })]), first + '.claim');
  }
});

const farmEntry = (farmCca: unknown, farming: typeof farm | typeof program = farm) => ({ selfEmployment: null, farming, farmCca });
test('no estimate outside the equipment and Schedule 3 conditions, even with a zero claim', () => {
  const row = item({ claim: z, dispositions: [sale('8675309.00')] });
  const bad = group([item({ dispositions: [sale('1.00', '8675309.00', '1.01')] })]);
  const blocked = (a: ReturnType<typeof run>, code: string, field: string) => {
    expect(a).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code, field })] });
    expect(JSON.stringify(a)).not.toContain('8675309');
  };
  blocked(run(bad), 'BUSINESS_SALE_COSTS', sales + '[0].sellingExpenses');
  blocked(run(group([row], 365, false)), 'BUSINESS_CCA_CONDITIONS', 'businessCca.meetsConditions');
  blocked(run(group([row]), farmEntry(null)), 'FARM_EQUIPMENT_SECTION', sales);
  blocked(run(null, farmEntry(group([row], 365, false))), 'FARM_CCA_CONDITIONS', 'farmCca.meetsConditions');
  blocked(run(null, farmEntry(group([{ ...row, class: '6' }]))), 'FARM_BUILDING_SALE', 'farmCca.classes[0].dispositions');
  for (const [key, code] of [['capitalGainsDeduction', 'CAPITAL_GAINS_DEDUCTION'], ['capitalGains', 'CAPITAL_GAINS'], ['selfEmployment', 'SELF_EMPLOYMENT']] as const) {
    const flags = { questions: { ...questions, [key]: true } };
    blocked(run(null, { ...farmEntry(group([row])), ...flags }), code, 'questions.' + key);
    blocked(run(group([row]), flags), code, 'questions.' + key);
  }
});

test('overflow in Area D, Schedule 3, T2125 or total income gives a field error', () => {
  // One cent beyond the last exactly representable cent. Test capped proceeds and gross prices separately.
  for (const cost of [max, '1.00']) {
    invalid(group([item({ dispositions: [sale(max, cost), sale('0.01')] })]), sales);
    invalid(group([item({ dispositions: [sale(max, cost)] }), item({ class: '50', dispositions: [sale('0.01')] })]), list);
  }
  invalid(group([item({ openingUcc: max, additions: '0.01' })]), first);
  invalid(group([item()]), 'selfEmployment.otherIncome', { selfEmployment: { ...business, otherIncome: max } });
  invalid(group([item({ dispositions: [sale(z)] })]), 'selfEmployment.expenses.other',
    { selfEmployment: { ...business, expenses: { ...expenses, other: max } } });
  // No recapture. A one-cent gain adds one cent at 12700, before or after adding self-employment income.
  const cent = group([item({ openingUcc: '200.00', dispositions: [sale('200.01')] })]);
  invalid(cent, sales, { otherInterest: { noSlip: max, creditedNotReceived: z, onTaxRefund: z } });
  invalid(cent, 'selfEmployment', { selfEmployment: { ...business, sales: max } });
  // Taxable income fits, but T691 row 27 includes the other half of the gain plus profit.
  invalid(group([item({ dispositions: [sale(max)] })]), 'input');
});

test.each([
  ['12', 0, 13000, 13000, '0%', ['businessCcaFactor12']],
  ['50', 2455, 15455, 8500, '9/11', ['businessCcaFactor50Numerator', 'businessCcaFactor50Denominator']],
] as const)('T2125 Class %s sale and new purchases', (n, adjustment, base, limit, factor, keys) => {
  // $130 UCC. 17 = ($50 - $20) × 0 or 9/11. CCA = 100% of $130 or 55% of $154.55.
  const a = estimate(group([{ ...saleClass, class: n }]));
  const part = 'Area A, Class ' + n;
  a.line('T2125', part)('17', adjustment, 'UCC adjustment for current-year additions of RIIPs and ZEVs acquired after 2024',
    'Column 12 minus column 16, not below zero, times ' + factor + ', rounded to cents',
    from('12', part), from('16', part), ...keys.map(rate));
  expect(a.col(n, '19', '21', '22')).toEqual([base, limit, 13000 - limit]);
});

test('a continuing class with no additions, a separate purchase and a mixed-use car', () => {
  // Class 8: (100 - 40) × 20% = 12. Class 12: $25. Car: $4,000 × 30% = $1,200, half personal.
  const businessVehicle = { businessKm: '1', totalKm: '2', fuel: z, insurance: z, licence: z, maintenance: z, electricity: z,
    other: z, interest: null, lease: null, parking: z, supplementaryInsurance: z, meetsConditions: true,
    cca: { class: '10.1', passenger: true, cost: z, costBeforeTax: z, openingUcc: '4000.00', days: 365, claim: null } };
  const a = estimate(group([item({ hasPropertyAtYearEnd: true, dispositions: [sale('40.00')] }),
    { class: '12', additions: '25.00', openingUcc: z, claim: null }]), { businessVehicle });
  const c = a.line('T2125', A);
  c('7', 6000, 'UCC after additions and dispositions', 'Opening balance plus purchases minus proceeds', col('2'), col('5'));
  c('19', 6000, 'Base amount for CCA', 'Column 13. No additions', col('13'));
  c('21', 1200, 'CCA for the year', 'Maximum claimed. Limit is column 19 times 20% times 365/365, rounded once to cents, up to column 7 ($12.00 maximum)',
    col('19'), rate('businessCcaRate8'), input('businessCca.days'), rate('businessCcaYearDays'), col('7'), source('claim'), conditions, source('hasPropertyAtYearEnd'));
  expect([a.amount('9925', 'T2125', 'Area B'), a.amount('ii', 'T2125', 'Area A'), a.amount('9936')]).toEqual([2500, 123700, 63700]);
  expect(a.result.lines.filter(r => r.ref.part === A).map(r => r.ref.line)).toEqual(['2', '5', '7', '13', '19', '21', '22']);
});

test.each(['8', '10', '12', '16', '50'])('farm Class %s sale on both farm statements and Schedule 3', n => {
  // $200.49 - $100.49 = $100 recapture even when both round down on T1175.
  // A second machine gives a $60 terminal loss. Schedule 3 keeps $1200.50 - $200.49 = $1000.01.
  const rows = group([item({ class: n, openingUcc: '100.49', dispositions: [sale('1200.50', '200.49')] }),
    item({ class: n === '8' ? '10' : '8', dispositions: [sale('40.00')] })]);
  for (const f of [farm, program]) {
    const a = estimate(null, farmEntry(rows, f));
    const agri = f.agriPrograms;
    const form = agri ? 'T1163' : 'T2042';
    expect(a.amount('9926', agri ? 'T1175' : 'T2042', 'Area D')).toBe(agri ? 24000 : 24049);
    expect([a.amount(agri ? '9575' : '9600', form), a.amount(agri ? '9896' : '9790', form)]).toEqual([10000, 6000]);
    if (agri) expect(['9950', 'Total B', 'Total E'].map(id => a.amount(id, 'T1163'))).toEqual([440000, 10000, 6000]);
    expect([a.t1('14099'), a.t1('14100'), a.s3('13599'), a.s3('13800'), a.t1('12700')]).toEqual([450000, 444000, 124050, 100001, 50001]);
  }
});

test('a rental, equipment and investment land share a single Schedule 3 line 5', () => {
  // 13599 = $300.01 + $1,200.01 + $300. Gain = $100.01 + $1,000.01 - $100. Halve only once.
  const rentalIncome = { grossRents: '1000.00', otherIncome: z, personalPortion: z,
    expenses: Object.fromEntries(expenseKeys.map(k => [k, z])), meetsConditions: true,
    cca: { classes: [item({ openingUcc: '200.00', dispositions: [{ ...sale('300.01'), yearAcquired: 2020, meetsConditions: true }] })],
      landAdditions: z, meetsConditions: true } };
  const land = { type: 'investmentLand', yearAcquired: 2010, proceeds: '300.00', adjustedCostBase: '400.00', outlaysAndExpenses: z, meetsConditions: true };
  const equipment = group([item({ dispositions: [sale('1200.01')] })]);
  for (const f of [null, farm, program]) {
    const changes = { rentalIncome, ...f && farmEntry(equipment, f) };
    const a = estimate(f ? null : equipment, { ...changes, homeSales: [land] });
    expect([a.s3('13599'), a.s3('13800'), a.s3('19700'), a.t1('12700')]).toEqual([180002, 100002, 100002, 50001]);
    // Note 3 adds only $50.01 of taxable rental gain to $1,000 rent on T691 row 6.
    const draft = createDraft(2025);
    draft.lines.push(...a.result.lines);
    const zero = parseDollars(z);
    expect(checkMinimumTax(draft, federal, false, zero, zero, 'none', parseDollars('100.01')).part1)
      .toMatchObject({ 5: 0, 6: 105001, 7: 0, 15: 100002, 21: 50001 });
    // $1,101 land loss now exceeds both gains by 98 cents.
    const b = estimate(f ? null : equipment, { ...changes, homeSales: [{ ...land, adjustedCostBase: '1401.00' }] });
    expect([b.s3('13800'), b.s3('19900')]).toEqual([-98, -49]);
    expect(b.result.lines.some(l => l.ref.line === '12700')).toBe(false);
  }
});

test.each([['business', '13500'], ['professional', '13700'], ['commission', '13900'], ['farm', '14100'], ['program', '14100']] as const)(
  '%s recapture counts for CPP and working income. Only the taxable gain enters family income alongside the profit', (kind, net) => {
    // $4,400 + $100 recapture. S8: ($4,500 - $3,500) × (9.9% + 2%) = $119. Half base $49.50 plus $20 deductible.
    // T1 23600 = $4,500 + $500 - $69.50. S6: ($4,500 - $3,000) × 27% = $405. Refund = $405 - $119.
    const row = group([item()]);
    const cca = net === '14100' ? null : row;
    const changes = cca ? { selfEmployment: { ...business, kind } } : farmEntry(row, kind === 'program' ? program : farm);
    const a = estimate(cca, changes);
    expect([a.t1(net), a.amount('1', 'S8', 'Part 4'), a.t1('42100'), a.t1('31000'), a.t1('22200'), a.t1('23600')])
      .toEqual([450000, 450000, 11900, 4950, 6950, 493050]);
    expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 11900 });
    const b = estimate(cca, { ...changes,
      canadaWorkersBenefit: { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true, advancedBasic: z, advancedDisability: z },
      benefits: { stable: true, ccb: 'yes', cgeb: 'yes', children: [{ birthYear: 2023, birthMonth: 1,
        sharedCustody: false, disabilityTaxCredit: 'none', ccb: true, cgeb: true }] } });
    expect([b.amount('3', 'Schedule 6'), b.t1('45300')]).toEqual([450000, 40500]);
    expect(b.outcome).toEqual({ kind: 'refund', amount: 28600 });
    if (b.benefits?.status !== 'estimate') throw new Error('Expected benefits');
    for (const form of ['CCB', 'CGEB']) {
      const rows = b.benefits.result.lines.filter(l => l.ref.form === form && l.label === 'Adjusted family net income');
      expect(rows.length).toBeGreaterThan(0);
      for (const row of rows) expect(row.value).toEqual({ kind: 'money', amount: 493050 });
    }
  });

test.each([null, farm, program])('negative basic tax stops the first cent of minimum tax on equipment (%#)', f => {
  // Row 1 = 4500 + 500 + 361207.36 - 366137.86 - 69.50 = 0. Add $500 and half the deductions.
  // (183603.68 - 177882) × 20.5% = 1172.9444. Row 98 = round(16178.50 × 14.5%)/2 = 1172.94.
  // One cent more on 13599 raises 12700 and row 1 by a cent. Row 97 rounds to $1,172.95.
  const extra = { otherInterest: { noSlip: '361207.36', creditedNotReceived: z, onTaxRefund: z },
    investmentExpenses: { carryingCharges: z, interestExpenses: '366137.86', otherExpenses: z, meetsConditions: true } };
  for (const price of ['1199.99', '1200.00', '1200.01']) {
    const row = group([item({ dispositions: [sale(price)] })]);
    const changes = { ...extra, ...f && farmEntry(row, f) };
    if (price === '1200.01') {
      // Part 2 line 7 is $0.00 tax less $2,345.88 of credits. Its sign matters for SK428.
      expectNegativeBasic(run(f ? null : row, changes));
      continue;
    }
    const a = estimate(f ? null : row, changes);
    const draft = createDraft(2025);
    draft.lines.push(...a.result.lines);
    const check = checkMinimumTax(draft, federal, false);
    const diff = price === '1199.99' ? 1 : 0;
    expect(check.part1).toMatchObject({ 1: 0, 5: 0, 6: 0, 7: 0, 15: 100000 - diff, 21: 50000, 23: 50000 - diff,
      57: 6950, 80: 18310368, 82: 18360368 - diff, 97: 117294, 98: 117294, 103: 0 });
    expect(check.part5[11]).toBe(0);
  }
});

const saleNote = 'Keep column 22 of Area A for each class next year. If you chose less than the maximum, a larger claim may reduce your tax or CPP now. Claiming more leaves less for future years. List each item on Schedule 3 with its description and the year you acquired it. If part of the price is still unpaid, check whether a reserve could defer tax on a gain.';

test('the sale questions apply only to the relevant classes and explain what to do if unsure', () => {
  const ask = (...rows: unknown[]) => {
    const check = checkInput(entries(group(rows)));
    if (check.status !== 'supported' || !check.input.businessCca) throw new Error('Expected business equipment');
    return businessCcaConditionsQuestion(check.input.businessCca);
  };
  const text = `Are these statements true for the equipment you entered? Answer no if any is false or you are unsure. Report sales even if you claim no depreciation.
- I checked the classes in Guide T4002. I owned the equipment and kept its cost out of other expenses.
- For each class with a sale, trade-in or scrapped item, I included the whole class. I used everything in it only for this business.
- I included no vehicles, buildings, land, quota or goodwill in these classes.
- I did not file an election to put any of it in a separate class.
- My business ran from January 1 to December 31, 2025.
- Any positive opening balance comes from Area A, column 19 of my 2024 Form T2125 or the CRA, unless I never claimed depreciation on the class. In that case it is the total cost of everything I owned in it at the start of 2025, after subtracting recovered sales taxes, rebates and grants. I never deducted that cost as an expense, I used everything in the class only for this business since I bought it, and I got rid of nothing in the class before 2025. I used zero only for a new or fully depreciated class or a confirmed zero balance.
- If I had an investment tax credit for this equipment claimed or refunded in 2024 or carried back from 2024, I subtracted it.
- I counted everything I still owned at year-end, including fully depreciated items.
- I entered every item I sold, traded in or scrapped in these classes, even if I got nothing. I used its capital cost before depreciation.
- For each item I sold, traded in or scrapped, the year I acquired it was 1972 or later. I use the same cost before depreciation to work out any gain on Schedule 3.
- I sold or transferred nothing to my spouse or common-law partner, to a trust for either of us, or to a corporation, partnership or trust that either of us controls. If I sold to another relative, a connected business or anyone else I did not deal with at arm's length, I charged at least what the item was worth on the open market.
- For each sale I entered the full price before fees or loan payments, including any amount due after 2025. I left out any GST/HST or PST I charged the buyer. I counted selling costs only once.
- For any trade-in, I used the dealer allowance for the old item and the full cost of the new one. The allowance was about what the old item was worth.
- None of these sales included land, a building, quota or goodwill.
- None of these disposals involved a gift, insurance payment, foreclosure or repossession.
- I used no special rules for transferring or replacing property. I am not putting off any gain or recapture, including through a reserve for unpaid amounts.
- I left the prices, selling costs, gains, recapture and terminal losses out of my other income and expense entries.`;
  expect(ask(item())).toBe(text);
  expect(ask(saleClass, { class: '12', openingUcc: '100.00', additions: z, claim: z })).toBe(text + `
- In classes without sales or disposals, I still owned equipment at year-end. I entered only the business share and that share has not changed for older items.
- I bought each new entry in 2025, new or second-hand. It was ready to use in my business before my 2025 business year ended.
- I dealt at arm's length with each seller. We were unrelated for tax purposes and each acted independently. No transfer postponed tax. As far as I know, neither I nor anyone I did not deal with at arm's length owned or acquired any of these items before. I counted a relative, business or partnership only if we did not deal at arm's length.
- I took off any GST/HST I claimed back and any rebate or grant before working out the business share.
- Class 8: I entered furniture, appliances, printers, photocopiers, phones (including cell phones), tools costing $500.00 or more each, or other equipment that has no class of its own.`);
  expect(estimate(group([saleClass])).checklist).toContainEqual({ field: 'businessCca', code: 'BUSINESS_CCA_BALANCES', cra: null,
    message: saleNote });
});

test('full help for equipment sales', () => {
  expect(businessSaleHelp).toBe(`For a farm, use farm depreciation for the whole class. For a business, use one row per class and include every purchase, sale, trade-in and scrapped item in that class.
Class 8 includes furniture, printers, phones and ordinary tools costing $500.00 or more each. Class 12 includes ordinary tools costing less than $500.00 each and purchased application software. Class 50 includes general-purpose computers and their operating systems.
Use the class balance from Area A, column 19 of your 2024 Form T2125. If you never claimed depreciation on this class, enter the total cost of everything you owned in it at the start of 2025, after subtracting sales taxes you recovered, rebates and grants. Do this only if you never deducted that cost as an expense, used everything in the class only for this business since you bought it and got rid of nothing in the class before 2025. Otherwise, or if you cannot find the balance, ask the CRA. Do not assume it is zero.
Count everything you still owned in that class at year-end, even fully depreciated items. If nothing was left, include everything you got rid of.
For each item, enter its cost before depreciation. Include buying costs and improvements. Subtract any sales taxes you recovered, rebates and grants.
Use the full price before fees or loan payments, including amounts due later. Leave out any GST/HST or PST you charged the buyer. Enter selling costs separately. If you got nothing for a scrapped item, enter zero proceeds.
For a trade-in, enter the dealer allowance as the old item’s price. Include the full new cost in purchases before the trade-in.
Leave these sales out of line 8000. BrightTax adds recapture to 8230, terminal losses to 9270 and gains to Schedule 3. Enter only other amounts on those lines.
If you are unsure about a sale, answer no to the equipment statements and ask the CRA. You cannot skip a sale by claiming zero depreciation.`);
});

test.each([['49.99', 1, 10001], ['50.00', 0, 10000], ['50.01', 0, 9999]] as const)(
  'column 17 stops at zero when proceeds of %s use up the purchases', (price, extra, balance) => {
    // 7 = 100 + 50 - price. 17 = half of any excess of $50 over price, rounded to a cent.
    const a = estimate(group([{ ...saleClass, dispositions: [sale(price)] }]));
    expect(a.col('8', '7', '17', '18', '19')).toEqual([balance, extra, 0, balance + extra]);
  });

test.each([['200.49', 20000, 51], ['200.50', 20100, 50], ['200.51', 20100, 49]] as const)(
  'T1175 rounds the capped price at %s but Schedule 3 keeps each cent', (cost, capped, gain) => {
    // Two sales for $201 each. Round the cost ceiling separately per item for Area D only.
    const row = item({ class: '10', dispositions: [sale('201.00', cost), sale('201.00', cost)] });
    const a = estimate(null, farmEntry(group([row]), program));
    expect([a.amount('9926', 'T1175', 'Area D'), a.amount('9575', 'T1163'), a.s3('13599'), a.s3('13800'), a.t1('12700')])
      .toEqual([2 * capped, 2 * capped - 10000, 40200, 2 * gain, gain]);
  });

test('recapture can be the only business income, with no opening balance and no regular sales', () => {
  // Fully depreciated software. Recapture $4,400. Sale gain $1,000. CPP = ($4,400 - $3,500) × 11.9%.
  const row = group([item({ class: '12', openingUcc: z, dispositions: [sale('5400.00', '4400.00')] })]);
  const a = estimate(row, { selfEmployment: { ...business, sales: z } });
  expect([a.amount('8000'), a.amount('8230'), a.t1('13500'), a.t1('12700'), a.t1('42100')]).toEqual([0, 440000, 440000, 50000, 10710]);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 10710 });
});

test('the self-employment stop points sellers to the equipment entries', () => {
  expect(run(null, { questions: { ...questions, selfEmployment: true } })).toMatchObject({ status: 'unsupported', reasons: [{
    code: 'SELF_EMPLOYMENT', field: 'questions.selfEmployment',
    message: 'BrightTax covers one Saskatchewan sole owner using Form T2125, T2042 or T1163. If you sold or traded in equipment, check whether you can enter it under business equipment depreciation or farm depreciation. Leave sales you enter there out of this question. Any exceptions that still apply need a separate calculation.',
  }] });
});

test('only recapture triggers the business replacement property reminder', () => {
  // T2125 note 3. The $15 of unrelated income on 8230 cannot turn a zero balance or terminal loss into recapture.
  for (const price of ['99.99', '100.00', '100.01']) {
    const a = estimate(group([item({ dispositions: [sale(price)] })]), { selfEmployment: { ...business, otherIncome: '15.00' } });
    const expected = price === '100.01' ? saleNote + ' Check whether you can defer any recapture for replacement property.' : saleNote;
    expect(a.checklist.filter(i => i.code === 'BUSINESS_CCA_BALANCES').map(i => i.message)).toEqual([expected]);
  }
});

test('no previous depreciation or disposals means the full cost opens the class', () => {
  // Folio S3-F4-C1 1.13. One old saw cost $1,000 after recovered tax. No CCA claimed, no earlier sales.
  // $800 sale less $50 costs leaves a $250 terminal loss. No 2025 addition, recapture or capital loss.
  const row = group([item({ openingUcc: '1000.00', dispositions: [sale('800.00', '1000.00', '50.00')] })]);
  for (const f of [null, farm, program]) {
    const a = estimate(f ? null : row, f ? farmEntry(row, f) : {});
    const sheet = !f ? 'T2125' : f.agriPrograms ? 'T1175' : 'T2042';
    const form = sheet === 'T1175' ? 'T1163' : sheet;
    expect(['2', '5', '7', '21', '22'].map(line => a.amount(line, sheet, A))).toEqual([100000, 75000, 25000, 0, 0]);
    expect(a.result.lines.some(l => l.ref.form === sheet && l.ref.part === A && ['3', '17'].includes(l.ref.line))).toBe(false);
    expect(a.amount(!f ? '9270' : f.agriPrograms ? '9896' : '9790', form)).toBe(25000);
    expect([a.s3('13599'), a.s3('13800'), a.t1(f ? '14100' : '13500')]).toEqual([80000, 0, 415000]);
  }
});

test.each([null, farm, program])('T691 needs the rental charges once the equipment sale crosses the boundary (%#)', f => {
  // $100 rent less $200 interest and bank charges. The $100 full loss is only a bound for row 7.
  // At $1,200 the equipment gain is $1,000. Row 1 = 4500 + 500 - 100 + 361107.36 - 365937.86 - 69.50 = 0.
  // Row 82 = 100 + 500 + (365937.86 + 69.50)/2 = 183603.68. Row 97 = (183603.68 - 177882) × 20.5%
  // = 1172.9444, tying row 98 of $1,172.94. A cent more gives $1,172.95. Putting the taxable gain
  // on row 6 would erase the $100 on row 7 and incorrectly allow that second return.
  const changes = {
    rentalIncome: { grossRents: '100.00', otherIncome: z, personalPortion: z, meetsConditions: true,
      expenses: { ...Object.fromEntries(expenseKeys.map(k => [k, z])), interestAndBankCharges: '200.00' } },
    otherInterest: { noSlip: '361107.36', creditedNotReceived: z, onTaxRefund: z },
    investmentExpenses: { carryingCharges: z, interestExpenses: '365937.86', otherExpenses: z, meetsConditions: true },
  };
  const row = group([item()]);
  const a = estimate(f ? null : row, { ...changes, ...f && farmEntry(row, f) });
  expect([a.t1('12600'), a.t1('12700')]).toEqual([-10000, 50000]);
  const draft = createDraft(2025);
  draft.lines.push(...a.result.lines);
  const check = checkMinimumTax(draft, federal, false);
  expect(check.part1).toMatchObject({ 1: 0, 5: 10000, 6: 0, 7: 10000, 15: 100000, 21: 50000, 82: 18360368, 97: 117294, 98: 117294 });
  expect(check.part5[11]).toBe(0);
  const over = group([item({ dispositions: [sale('1200.01')] })]);
  expect(run(f ? null : over, { ...changes, ...f && farmEntry(over, f) })).toEqual({
    status: 'unsupported', reasons: [expect.objectContaining({ field: 'rentalIncome.minimumTaxCarryingCharges', code: 'RENTAL_MINIMUM_TAX' })],
  });
});

test.each([null, farm, program])('equipment recapture and gain reach T691 with and without a rental loss (%#)', f => {
  // Area A column 7 = $100 − $200. Recapture raises profit to $4,500. Schedule 8 Part 4
  // on $1,000 gives $119 payable, $49.50 credit base and $69.50 deduction. Schedule 3
  // halves $1,000.01 to $500.01. Only $500 remains to add back on T691 line 23.
  // Line 1 = 4,500 + 500.01 + 348,686.58 − 328,617.08 − 69.50 = 25,000.01.
  // With rent, reduce income by $100 rent loss and $100 less interest income, and
  // reduce investment expenses by $200. Line 7 adds $100 and line 80 falls by $100.
  // Line 82 = 25,000.01 + 500 + (328,617.08 + 69.50)/2 = 189,843.30 in either case.
  // Line 97 = (189,843.30 − 177,882) × 20.5% = 2,452.07. At $1,200 it is 2,452.06.
  // T1 40400 = $3,625.00, 33800 = (16,129 + 49.50) × 14.5% = $2,345.88.
  // Minimum $2,452.07 − $1,172.94 = $1,279.13 versus regular $1,279.12.
  const rent = { grossRents: '100.00', otherIncome: z, personalPortion: z, meetsConditions: true,
    expenses: { ...Object.fromEntries(expenseKeys.map(k => [k, z])), interestAndBankCharges: '200.00' } };
  for (const rented of [false, true]) {
    const details = (price: string, minimumTaxCarryingCharges?: string) => {
      const row = group([item({ dispositions: [sale(price)] })]);
      return [f ? null : row, {
        ...f && farmEntry(row, f),
        rentalIncome: rented ? { ...rent, minimumTaxCarryingCharges } : null,
        otherInterest: { noSlip: rented ? '348586.58' : '348686.58', creditedNotReceived: z, onTaxRefund: z },
        investmentExpenses: { carryingCharges: z, interestExpenses: rented ? '328417.08' : '328617.08', otherExpenses: z, meetsConditions: true },
      }] as const;
    };
    const tie = estimate(...details('1200.00'));
    expect(tie.result.lines.some(l => l.ref.form === 'T691')).toBe(false);
    expect(tie.t1('41700')).toBe(127912);
    if (rented) {
      expect(run(...details('1200.01'))).toEqual({
        status: 'unsupported', reasons: [expect.objectContaining({ field: 'rentalIncome.minimumTaxCarryingCharges', code: 'RENTAL_MINIMUM_TAX' })],
      });
    }
    const a = estimate(...details('1200.01', '200.00'));
    expectMinimumTax(a, 1);
    const amounts = (part: number, ...rows: number[]) => rows.map(line => a.amount(String(line), 'T691', 'Part ' + part));
    expect(amounts(1, 1, 12, 13)).toEqual(rented ? [2500001, 2510001, 2510001] : [2500001, 2500001, 2500001]);
    // Note 3. Only a rental gain could increase row 6. $200 − ($200 − $100) = $100.
    if (rented) expect(amounts(1, 5, 6, 7)).toEqual([20000, 10000, 10000]);
    else expect(a.result.lines.some(l => l.ref.form === 'T691' && l.ref.part === 'Part 1' && ['5', '6', '7'].includes(l.ref.line))).toBe(false);
    expect(amounts(1, 15, 20, 21, 22, 23)).toEqual([100001, 100001, 50001, 50000, 50000]);
    expect(amounts(1, 27, 33, 34, 44, 81)).toEqual(Array(5).fill(rented ? 2560001 : 2550001));
    expect(amounts(1, 57, 63, 78, 80)).toEqual(rented ? [6950, 6950, 32848658, 16424329] : [6950, 6950, 32868658, 16434329]);
    expect(amounts(1, 82, 83, 93, 95, 97, 98, 102, 103)).toEqual([18984330, 18984330, 18984330, 1196130, 245207, 117294, 117294, 127913]);
    expect(amounts(2, 1, 2, 7)).toEqual([362500, 234588, 127912]);
    expect(amounts(6, 14)).toEqual([127913]);
    expect(amounts(7, 14)).toEqual([1]);
    expect(amounts(8, 17)).toEqual([1]);
    expect(a.checklist.some(note => note.code === 'MINIMUM_TAX_CARRYOVER')).toBe(true);
    expect(a.checklist.some(note => note.message.includes('defer any recapture for replacement property'))).toBe(true);
    // SK428 $2,625 − 10.5% × ($19,491 + $49.50) + half a cent rounded up
    // = $573.26. Add $1,279.13 and $119 CPP for $1,971.39.
    expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 197139 });
  }
});
