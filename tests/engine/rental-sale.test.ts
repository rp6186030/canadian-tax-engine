// Invented sales. T776 E (25) pp. 2–4 and 7, T4036 Ch. 4, Schedule 3 Parts 1, 3–5.
import { expect, test } from 'vitest';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { parseDollars as dollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { getLine, moneyAt, type Basis, type FormId, type Result } from '../../engine/result';
import { calculateReturn } from '../../engine/return';
import { rates as federal } from './federal/helpers';

const files = { federal, saskatchewan: parseRateFile(saskatchewan) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const z = '0.00';
const expenses = { advertising: z, insurance: z, interestAndBankCharges: z, office: z, professionalFees: z,
  management: z, repairs: z, salaries: z, propertyTaxes: z, travel: z, utilities: z, other: z };
const group = { grossRents: '10000.00', otherIncome: z, personalPortion: z, expenses, meetsConditions: true };
const land = { adjustedCostBase: '20000.00', proceeds: '25000.00', sellingExpenses: z };
const machine = { yearAcquired: 2020, capitalCost: '1000.00', proceeds: '500.00', sellingExpenses: z, meetsConditions: true };
const building = { ...machine, housingUnit: true, land, capitalCost: '100000.00', proceeds: '116000.00', sellingExpenses: '1000.00' };
const sold = { class: '1', openingUcc: '90000.00', additions: z, claim: null, hasPropertyAtYearEnd: false, dispositions: [building] };
type Fields = Record<string, unknown>;
const one = (changes: Fields = {}, row: Fields = {}) => ({ ...sold, dispositions: [{ ...building, ...changes }], ...row });
const cca = (classes: unknown[]) => ({ classes, landAdditions: z, meetsConditions: true });
const entries = (rows: unknown[], rent: Fields = {}, other: Fields = {}) => ({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, questions, rentalIncome: { ...group, cca: cca(rows), ...rent }, ...other,
});
const run = (rows: unknown[], rent?: Fields, other?: Fields) => calculateReturn(entries(rows, rent, other), files);
function estimate(rows: unknown[], rent?: Fields, other?: Fields) {
  const answer = run(rows, rent, other);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const amount = (line: string, part?: string, form: FormId = 'T776') =>
    moneyAt(answer.result, part ? { form, line, part } : { form, line });
  return { ...answer, amount, t1: (line: string) => amount(line, undefined, 'T1'),
    schedule: (line: string) => amount(line, undefined, 'Schedule 3') };
}
function minimum(result: Result, gain: string) {
  const draft = createDraft(2025);
  draft.lines.push(...result.lines);
  return checkMinimumTax(draft, federal, false, dollars(z), dollars(z), 'none', dollars(gain));
}
const list = 'rentalIncome.cca.classes';
const row = list + '[0]';
const path = row + '.dispositions[0]';
const input = (name: string): Basis => ({ kind: 'input', name });
const at = (key: string) => input(path + '.' + key);
const from = (line: string, part?: string, form: FormId = 'T776'): Basis => ({ kind: 'line', ref: part ? { form, part, line } : { form, line } });
const rate = (id: string): Basis => ({ kind: 'rate', id, jurisdiction: 'federal', year: 2025 });
const conditions = input('rentalIncome.cca.meetsConditions');
const left = input(row + '.hasPropertyAtYearEnd');
const area = 'Area A, Class 1';
const table = 'Calculation A, Class 1';
const detail = 'Area E, Class 1';
function check(result: Result, part?: string, form: FormId = 'T776') {
  return (line: string, amount: number, label: string, working: string, ...basis: Basis[]) => {
    const ref = part ? { form, part, line } : { form, line };
    expect(getLine(result, ref)).toEqual({ ref, label, value: { kind: 'money', amount }, working, basis });
  };
}

test('one owner pays tax on rent, recapture and only the gains above cost', () => {
  // T776 min(100000,116000-1000) - 90000 = 10000. S3 (15000 + 5000) x 50% = 10000.
  // T1 pp. 5–6: 30000 x 14.5% - round(16129 x 14.5%) = 2011.29.
  // SK428 pp. 1–3: 30000 x 10.5% - round(19491 x 10.5%) = 1103.44.
  const a = estimate([sold]);
  expect(a.t1('12599')).toBe(1000000);
  expect(a.t1('12600')).toBe(2000000);
  expect(a.t1('12700')).toBe(1000000);
  expect(a.t1('15000')).toBe(3000000);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 311473 });
  expect(estimate([sold], {}, { taxInstalments: '4000.00' }).outcome).toEqual({ kind: 'refund', amount: 88527 });
  const e = check(a.result, detail);
  e('3', 10000000, 'Proceeds of disposition (should not be more than the capital cost)',
    'Add the lesser of capital cost and proceeds less selling expenses for each item', input(row + '.class'), conditions,
    at('capitalCost'), at('proceeds'), at('sellingExpenses'), at('meetsConditions'));
  e('5', 10000000, 'Rental portion (col. 3 minus col. 4)', 'Column 3. No personal use', from('3', detail), conditions);
  check(a.result, 'Area E')('9928', 10000000, 'Total building dispositions in the year: Total of column 5', '$100,000.00', from('5', detail));
  check(a.result, 'Area F')('9924', 2500000, 'Total proceeds from all land dispositions in the year', '$25,000.00', at('land.proceeds'));
  const col = check(a.result, area);
  col('5', 10000000, 'Proceeds of dispositions in the year (see Areas D and E below)', 'Rental part from Area E, column 5', from('5', detail));
  col('7', -1000000, 'UCC after additions and dispositions', 'Opening balance plus purchases minus proceeds', from('2', area), from('5', area));
  col('21', 0, 'Available CCA for the year', 'Recapture on line 9947', from('7', area));
  col('23', 0, 'CCA claim for the year', 'Column 21. Column 22 is blank', from('21', area));
  col('24', 0, 'UCC at the end of the year', 'Recapture on line 9947', from('7', area));
  check(a.result, 'Area A')('ii', 0, 'Total CCA claim for the year: Total of column 23', '$0.00', from('23', area));
  const main = check(a.result);
  main('9936', 0, 'Total CCA claim for the year', 'Area A amount ii. Only the rental share is included', from('ii', 'Area A'), conditions);
  main('9947', 1000000, 'Recaptured capital cost allowance (co-owners: enter your share of the amount)',
    'Recapture from negative amounts in Area A column 7', from('7', area));
  main('4', 2000000, 'Subtotal', '$10,000.00 + $10,000.00', from('3'), from('9947'));
  const s3 = check(a.result, undefined, 'Schedule 3');
  s3('13599', 14100000, 'Total proceeds of disposition', '$116,000.00 + $25,000.00', at('yearAcquired'), at('proceeds'), at('meetsConditions'), at('land.proceeds'));
  s3('13800', 2000000, 'Total gain or loss', '$116,000.00 minus $100,000.00 minus $1,000.00, not below zero = $15,000.00. $25,000.00 minus $20,000.00 minus $0.00 = $5,000.00',
    from('13599', undefined, 'Schedule 3'), at('capitalCost'), at('sellingExpenses'), at('land.adjustedCostBase'), at('land.sellingExpenses'));
  expect(minimum(a.result, '20000.00').part1).toMatchObject({ 1: 3000000, 5: 0, 6: 3000000, 7: 0, 15: 2000000, 21: 1000000, 23: 1000000 });
});

test('T4036 Calculation A moves only the available land gain and leaves a terminal loss', () => {
  // 80 + 25 less 20 = 85 (thousands), below UCC 90. Land 105 - 85 = 20.
  // Deduct 90 - 85 on 9948. Neither a capital loss on the building nor a gain on land remains.
  const { result, schedule } = estimate([one({ proceeds: '80000.00', sellingExpenses: z })]);
  const line = check(result, table);
  const ref = (id: string) => from(id, table);
  line('1', 8000000, 'FMV of the building when you disposed of it', 'Your share of the building price at market value', at('proceeds'), at('meetsConditions'));
  line('2', 2500000, 'FMV of the land just before you disposed of it', 'Your share of the land price at market value', at('land.proceeds'), at('meetsConditions'));
  line('3', 10500000, 'Line 1 plus line 2', '$80,000.00 + $25,000.00', ref('1'), ref('2'));
  line('4', 2000000, "Seller's adjusted cost base of the land", 'Your share of the land cost after adjustments', at('land.adjustedCostBase'));
  line('5', 0, 'Total capital gains (without reserves) from any disposition of the land (such as a change in use) by you, or by a person not dealing at arm’s length with you, in the three-year period before you disposed of the building, to you or to another person not dealing at arm’s length with you',
    'No earlier gains covered by this rule', at('meetsConditions'), rate('rentalLandGainYears'));
  line('6', 2000000, 'Line 4 minus line 5 (if negative, enter "0")', 'Line 5 is zero', ref('4'), ref('5'));
  line('7', 2000000, 'Line 2 or line 6, (whichever amount is less)', 'Lesser of the land price and line 6', ref('2'), ref('6'));
  line('8', 8500000, 'Line 3 minus line 7 (if negative, enter "0")', 'Combined price minus line 7, not below zero', ref('3'), ref('7'));
  line('9', 9000000, 'Cost amount of the building just before you disposed of it', 'Opening UCC plus additions',
    input(row + '.openingUcc'), input(row + '.additions'), left);
  line('10', 10000000, 'Capital cost of the building just before you disposed of it', 'Building cost before depreciation', at('capitalCost'));
  line('11', 9000000, 'Line 9 or line 10, whichever amount is less', 'Lesser of cost amount and capital cost', ref('9'), ref('10'));
  line('12', 9000000, 'Line 1 or line 11, whichever amount is more', 'Greater of building price and line 11', ref('1'), ref('11'));
  line('13', 8500000, 'Deemed proceeds of disposition of the building', 'Lesser of lines 8 and 12', ref('8'), ref('12'));
  line('14', 10500000, 'Proceeds of disposition of the land and building', 'Combined price at market value', ref('3'));
  line('15', 8500000, 'Amount from line 13', 'Deemed building price', ref('13'));
  line('16', 2000000, 'Deemed proceeds of disposition of the land', 'Line 14 minus line 15', ref('14'), ref('15'));
  check(result, 'Area F')('9924', 2000000, 'Total proceeds from all land dispositions in the year', '$20,000.00', ref('16'));
  check(result, detail)('3', 8500000, 'Proceeds of disposition (should not be more than the capital cost)',
    'Add the lesser of capital cost and proceeds less selling expenses for each item', input(row + '.class'), conditions,
    at('capitalCost'), ref('13'), at('sellingExpenses'), at('meetsConditions'));
  const col = check(result, area);
  col('21', 0, 'Available CCA for the year', 'No property left. Terminal loss on line 9948', from('7', area), left);
  col('24', 0, 'UCC at the end of the year', 'No property left. Terminal loss on line 9948', from('7', area), left);
  check(result)('9948', 500000, 'Terminal loss (co-owners: enter your share of the amount)',
    'Terminal losses from positive amounts in Area A column 7 with no property left', from('7', area), left);
  check(result)('5', 500000, 'Subtotal', '$10,000.00 minus $5,000.00', from('4'), from('9948'));
  check(result, undefined, 'Schedule 3')('13599', 10500000, 'Total proceeds of disposition', '$85,000.00 + $20,000.00',
    at('yearAcquired'), ref('13'), at('meetsConditions'), ref('16'));
  expect(schedule('13800')).toBe(0);
});
