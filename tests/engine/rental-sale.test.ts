// Invented sales. T776 E (25) pp. 2–4 and 7, T4036 Ch. 4, Schedule 3 Parts 1, 3–5.
import { expectMinimumTax } from './minimum-tax-assertions';
import { expect, test } from 'vitest';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { checkInput } from '../../engine/input/check-input';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { rentalCcaConditionsQuestion } from '../../engine/input/sections/rentalCca';
import { rentalSaleConditions, rentalSaleHelp } from '../../engine/input/sections/rentalSales';
import { parseDollars as dollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { getLine, moneyAt, type Basis, type FormId, type Result } from '../../engine/result';
import { calculateReturn } from '../../engine/return';
import { rates as federal } from './federal/helpers';

const files = { federal, saskatchewan: parseRateFile(saskatchewan) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const z = '0.00';
const max = '90071992547409.91';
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

const flat = { ...land, proceeds: '20000.00' };
const soldAt = (proceeds: string, changes: Fields = {}, row: Fields = {}) =>
  one({ proceeds, sellingExpenses: z, land: flat, ...changes }, row);
const absent = (result: Result, line: string, form = 'T776') => expect(result.lines.some(r => r.ref.form === form && r.ref.line === line)).toBe(false);

test('T4036 Calculation A includes additions made before the sale in line 9', () => {
  // Lines 3, 7 and 8: 80,000 + 45,000 = 125,000, less min(45,000, 20,000) = 105,000.
  // Line 9: 90,000 + 10,000 = 100,000. Lines 11 and 12: max(80,000, min(100,000, 100,000)).
  // Line 13: min(105,000, 100,000) clears the class. Line 16: 125,000 - 100,000 = 25,000.
  // Only land has a gain on Schedule 3: 25,000 - 20,000 = 5,000.
  const a = estimate([soldAt('80000.00', { land: { ...land, proceeds: '45000.00' } }, { additions: '10000.00' })]);
  expect(a.amount('9', table)).toBe(10000000);
  expect(a.amount('13', table)).toBe(10000000);
  expect(a.amount('16', table)).toBe(2500000);
  expect(a.amount('7', area)).toBe(0);
  absent(a.result, '9948');
  absent(a.result, '9947');
  expect(a.schedule('13800')).toBe(500000);
});

test('the balance note lists only classes still held, including a fully depreciated one', () => {
  const balances = (rows: unknown[]) => estimate(rows).checklist.filter(n => n.code === 'RENTAL_CCA_BALANCES');
  // Recapture, break-even and terminal loss all close the class when nothing remains.
  for (const sale of [sold, soldAt('90000.00'), soldAt('89000.00')]) expect(balances([sale])).toEqual([]);
  // A zero claim leaves 1,000 for the second building. Class 8 still owns an item after
  // the 500 sale clears its 500 balance, so it needs the zero carried forward.
  const kept = { class: '1', openingUcc: '1000.00', additions: z, claim: z };
  const pool = { ...sold, class: '8', openingUcc: '500.00', hasPropertyAtYearEnd: true, dispositions: [machine] };
  expect(balances([sold, kept, pool]).map(n => n.message)).toEqual([
    'Rental CCA cannot create or increase a loss. BrightTax reserves your chosen claims first, then uses the remaining rental income in entry order for maximum claims. You can split the claim differently. This estimate leaves out CCA on anything you did not enter. A larger allowable claim may reduce tax now but leaves less for later. If you already pay no income tax, consider claiming less. Keep these Form T776 column 24 balances for next year. Class 1, building 2 $1,000.00. Class 8 $0.00.',
  ]);
  expect(estimate([pool]).checklist).toContainEqual({ field: 'rentalIncome.cca', code: 'RENTAL_SALES', cra: null,
    message: 'Report each sale on Schedule 3 and Form T776. Keep records of how you split the price and costs. If this was your last year renting, mark the final year in Part 1 of Form T776. Check any eligible costs you left out as they may reduce your tax.' });
});

test.each([
  // Area A 7 = 90000 - min(100000, price). Land sold at cost. 13800 only above 100000.
  ['89999.99', 1, 1, 0, 0], ['90000.00', 0, 0, 0, 0], ['90000.01', -1, 0, 1, 0],
  ['99999.99', -999999, 0, 999999, 0], ['100000.00', -1000000, 0, 1000000, 0], ['100000.01', -1000000, 0, 1000000, 1],
] as const)('one cent around UCC and capital cost at %s', (price, ucc, loss, recapture, gain) => {
  const a = estimate([soldAt(price)]);
  expect(a.amount('7', area)).toBe(ucc);
  expect(a.amount('24', area)).toBe(0);
  expect(a.result.lines.some(r => r.ref.part === table)).toBe(loss > 0);
  if (loss) expect(a.amount('9948')).toBe(loss);
  else absent(a.result, '9948');
  if (recapture) expect(a.amount('9947')).toBe(recapture);
  else absent(a.result, '9947');
  expect(a.schedule('13800')).toBe(gain);
  if (gain) expect(a.t1('12700')).toBe(1);
  else absent(a.result, '12700', 'T1');
});

test.each([
  // Calculation A lines 7, 8, 12 and 13. Move at most 10000, only when the price exceeds land cost.
  ['19999.99', 8000000, -1], ['20000.00', 8000000, 0], ['20000.01', 8000001, 0],
  ['29999.99', 8999999, 0], ['30000.00', 9000000, 0], ['30000.01', 9000000, 1],
] as const)('both limits on the land reallocation at %s', (proceeds, price, gain) => {
  // Building fees reduce Area A only. Even at the upper limit the building has no capital gain.
  for (const sellingExpenses of [z, '1000.00']) {
    const a = estimate([soldAt('80000.00', { land: { ...land, proceeds }, sellingExpenses })], { grossRents: '12000.00' });
    expect(a.amount('13', table)).toBe(price);
    expect(a.amount('5', area)).toBe(price - dollars(sellingExpenses));
    expect(a.schedule('13800')).toBe(gain);
    expect(a.schedule('13599')).toBe(8000000 + dollars(proceeds));
  }
});

test('gross price decides Calculation A, fees reduce CCA proceeds and the separate land result', () => {
  // At 90,000 gross no chart. The dollar of fees creates a terminal loss, 5,000 land gain stays.
  const ordinary = estimate([one({ proceeds: '90000.00', sellingExpenses: '1.00' })]);
  expect(ordinary.amount('9948')).toBe(100);
  expect(ordinary.schedule('13800')).toBe(500000);
  expect(ordinary.result.lines.some(r => r.ref.part === table)).toBe(false);
  // Chart but no move. 80,000 - 1,000 = 79,000. Land 20,000 - 20,000 - 50 = -50.
  const a = estimate([soldAt('80000.00', { sellingExpenses: '1000.00', land: { ...flat, sellingExpenses: '50.00' } })],
    { grossRents: '12000.00' });
  expect(a.amount('13', table)).toBe(8000000);
  expect(a.amount('9948')).toBe(1100000);
  expect(a.amount('9924', 'Area F')).toBe(2000000);
  expect(a.schedule('13800')).toBe(-5000);
  expect(a.schedule('19900')).toBe(-2500);
  // One cent below UCC, shift one cent before deducting one cent. Land keeps 4,999.99.
  const moved = estimate([one({ proceeds: '89999.99', sellingExpenses: '0.01' })]);
  expect(moved.amount('13', table)).toBe(9000000);
  expect(moved.amount('9948')).toBe(1);
  expect(moved.schedule('13800')).toBe(499999);
});

test('T4037 UCC uses the deemed price less the commission once, with separate land costs', () => {
  // T4036 lines 8/12/13: min(80,000 + 25,000 - 20,000, 90,000) = 85,000.
  // T776: 90,000 - (85,000 - 1,000) = 6,000 loss. S3 land 20,000 - 20,000 - 200 = -200.
  // Rent 36,000 - 6,000 = 30,000. T1: 4,350 - 2,338.71. SK428: 3,150 - 2,046.56.
  const a = estimate([one({ proceeds: '80000.00', land: { ...land, sellingExpenses: '200.00' } })], { grossRents: '36000.00' });
  const e = check(a.result, detail);
  e('3', 8400000, 'Proceeds of disposition (should not be more than the capital cost)',
    'Add the lesser of capital cost and proceeds less selling expenses for each item', input(row + '.class'), conditions,
    at('capitalCost'), from('13', table), at('sellingExpenses'), at('meetsConditions'));
  e('5', 8400000, 'Rental portion (col. 3 minus col. 4)', 'Column 3. No personal use', from('3', detail), conditions);
  check(a.result, 'Area E')('9928', 8400000, 'Total building dispositions in the year: Total of column 5', '$84,000.00', from('5', detail));
  check(a.result, 'Area F')('9924', 2000000, 'Total proceeds from all land dispositions in the year', '$20,000.00', from('16', table));
  const col = check(a.result, area);
  col('5', 8400000, 'Proceeds of dispositions in the year (see Areas D and E below)', 'Rental part from Area E, column 5', from('5', detail));
  col('7', 600000, 'UCC after additions and dispositions', 'Opening balance plus purchases minus proceeds', from('2', area), from('5', area));
  const main = check(a.result);
  main('9948', 600000, 'Terminal loss (co-owners: enter your share of the amount)',
    'Terminal losses from positive amounts in Area A column 7 with no property left', from('7', area), left);
  main('5', 3000000, 'Subtotal', '$36,000.00 minus $6,000.00', from('4'), from('9948'));
  main('6', 3000000, 'Net income (loss)', '$30,000.00 minus $0.00', from('5'), from('9936'));
  main('9946', 3000000, 'Your net income (loss)', 'Amount 6 for a sole owner', from('6'));
  const s3 = check(a.result, undefined, 'Schedule 3');
  s3('13599', 10500000, 'Total proceeds of disposition', '$85,000.00 + $20,000.00',
    at('yearAcquired'), from('13', table), at('meetsConditions'), from('16', table));
  s3('13800', -20000, 'Total gain or loss', '$85,000.00 minus $100,000.00 minus $1,000.00, not below zero = $0.00. $20,000.00 minus $20,000.00 minus $200.00 = -$200.00',
    from('13599', undefined, 'Schedule 3'), at('capitalCost'), at('sellingExpenses'), at('land.adjustedCostBase'), at('land.sellingExpenses'));
  expect(a.schedule('19900')).toBe(-10000);
  absent(a.result, '12700', 'T1');
  expect(a.t1('12600')).toBe(3000000);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 311473 });
});

test('selling costs can exceed the original price by up to the land gain transferred', () => {
  // Calculation A: 80,000 + 5,000 = 85,000. Costs up to 85,000 leave at least zero in Area E.
  const sale = (sellingExpenses: string) => one({ proceeds: '80000.00', sellingExpenses });
  const rent = { grossRents: '90000.00' };
  for (const [cost, net] of [['79999.99', 500001], ['80000.00', 500000], ['80000.01', 499999],
    ['84999.99', 1], ['85000.00', 0]] as const) {
    const a = estimate([sale(cost)], rent);
    expect(a.amount('9928', 'Area E')).toBe(net);
    expect(a.amount('9948')).toBe(9000000 - net);
    expect(a.t1('12600')).toBe(net);
  }
  expect(run([sale('85000.01')], rent)).toEqual({ status: 'unsupported', reasons: [{
    field: path + '.sellingExpenses', code: 'RENTAL_SALE_COSTS', cra: 'Guide T4036, Calculation A line 13 and Area E',
    message: 'Selling costs exceed the building proceeds after any land adjustment. Ask the CRA how to report these costs.',
  }] });
  expect(run([soldAt('80000.00', { sellingExpenses: '80000.01' })])).toMatchObject({
    status: 'unsupported', reasons: [{ code: 'RENTAL_SALE_COSTS' }],
  });
});

const fieldSale = { yearAcquired: 2010, proceeds: '40000.00', adjustedCostBase: '20000.00', outlaysAndExpenses: z,
  use: 'farm', qualified: 'yes', meetsConditions: true };

test('sale costs above line 13 stop before an unanswered farm gain deduction choice', () => {
  // Lines 3 less 7 give 20,500 - 20,000 = 500 or 25,500 - 20,000 = 5,500.
  // Both are below line 12 ($90,000). The first extra cent fails on the building in both cases.
  const sale = (parcel: typeof land, sellingExpenses: string) =>
    run([soldAt('500.00', { land: parcel, sellingExpenses })], {}, { farmLandSales: [fieldSale] });
  expect(sale(flat, '500.01')).toEqual({ status: 'unsupported', reasons: [{
    field: path + '.sellingExpenses', code: 'RENTAL_SALE_COSTS', cra: 'Form T776, Guide T4036 Chapter 4 and Schedule 3',
    message: 'Selling costs exceed the price of the building or equipment. Ask the CRA how to report these costs on Form T776.',
  }] });
  expect(sale(land, '5500.01')).toEqual({ status: 'unsupported', reasons: [{
    field: path + '.sellingExpenses', code: 'RENTAL_SALE_COSTS', cra: 'Guide T4036, Calculation A line 13 and Area E',
    message: 'Selling costs exceed the building proceeds after any land adjustment. Ask the CRA how to report these costs.',
  }] });
  for (const costs of ['499.99', '500.00']) expect(sale(flat, costs)).toMatchObject({
    status: 'invalid', problems: [{ field: 'capitalGainsDeduction' }],
  });
  for (const costs of ['5499.99', '5500.00']) expect(sale(land, costs)).toMatchObject({
    status: 'invalid', problems: [{ field: 'capitalGainsDeduction' }],
  });
});

test('a deemed building price with selling costs leaves the land gain that triggers minimum tax', () => {
  // Building 80,000 + 10,000 moved - 1,000 fees leaves 1,000 loss, covered by rent.
  // Land 370,769.53 - 10,000 moved - 20,000 ACB - 200 fees = 340,569.53. Half = 170,284.77.
  // T1: 20,081.25 + 55,534.77 × 26% - 2,338.71 = 32,181.58 after rounding.
  // T691: (340,569.53 - 177,882) × 20.5% - 1,169.36 = 32,181.58. Next cent gives 32,181.59.
  // SK428: 18,024.49 + 17,534.77 × 14.5% - 2,046.56 = 18,520.47. Row 68 adds half the excess, rounded.
  const sale = (proceeds: string) => estimate([one({ proceeds: '80000.00', land: { ...land, proceeds, sellingExpenses: '200.00' } })],
    { grossRents: '1000.00' });
  const tie = sale('370769.53');
  expect(tie.t1('41700')).toBe(3218158);
  expect(tie.t1('42800')).toBe(1852047);
  expect(tie.outcome).toEqual({ kind: 'balanceOwing', amount: 5070205 });
  expect(minimum(tie.result, '340569.53').part5[11]).toBe(0);
  const a = sale('370769.54');
  expectMinimumTax(a, 1);
  expect(a.amount('9948')).toBe(100000);
  expect(a.t1('12600')).toBe(0);
  expect(a.schedule('19700')).toBe(34056954);
  expect(a.t1('12700')).toBe(17028477);
  check(a.result, 'Part 1', 'T691')('6', 17028477,
    'Net income from rental and leasing property before CCA and carrying charges (if negative, enter "0") (3)',
    '$0.00 plus $0.00 plus $340,569.54 times 50% for rental gains, not below zero',
    from('12600', undefined, 'T1'), from('5', 'Part 1', 'T691'), input(list), rate('capitalGainsInclusionRate'));
  expect(a.t1('41700')).toBe(3218159);
  expect(a.t1('42800')).toBe(1852048);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 5070207 });
});

function saleQuestion(sale: unknown) {
  const read = checkInput(entries([sale]));
  if (read.status !== 'supported' || !read.input.rentalIncome?.cca) throw new Error('Expected a sale');
  return rentalSaleConditions(read.input.rentalIncome.cca.classes[0]!);
}

const necessary = '- I sold the building in 2025 with the land it stands on and any adjoining land needed to use it.';
const earlier = '- In the 3 years before this sale, neither I nor anyone connected to me had a gain on a transfer of this land to me or someone connected to me. Count changes of use. Check Guide T4036, Calculation A, line 5 if unsure.';
const connected = '- No one connected to me sold any of the land needed to use the building in 2025.';
const help = 'Use Farm land sales only for actual farm land. If no section covers the extra land or a separately depreciable item you sold, answer No. Keep the whole sale for your tax return.';
const only = '- I entered only the land needed to use the building. I kept separately depreciable items, such as a Class 6 fence, out of the land and building amounts.';
const split = '- I split the price, cost and selling costs reasonably between that land and any extra land.';
const covered = '- BrightTax covers the sale of every separately depreciable item I sold, and I entered each item in the section that covers it.';
const separate = '- If I sold extra land, I entered it separately in a BrightTax section that covers the sale.';
const refusal = 'If BrightTax has no entry for the extra land or a separately depreciable item you sold, that sale is outside this estimate. If you kept any necessary land or sold it in a different transaction, check with the CRA which building calculation applies. If you answered No for another reason, check that condition before estimating.';
const limited = "- Class 1. I checked whether the depreciation cost of any item in this class was limited because I got it from a relative, a connected business or anyone else I did not deal with at arm's length, or because I changed how I used it. I checked items I sold and items I kept. None of those limits applies.";
const classCostHelp = 'Use only your share of the capital cost of every item in this class just before the sale, before depreciation. Include your share of the building you sold, improvements and anything you kept. Leave out land. If you inherited or were given any of these items, confirm the capital cost and depreciation balance that apply to you with the CRA or your tax preparer.';
const lossCheck = `- Check the land loss rules if you sold at a loss or if moving part of the land price to the building could leave a loss after selling costs. If you are unsure, do the check. Check whether you or an affiliated person bought or had the right to buy the same or identical land from 30 calendar days before through 30 calendar days after the sale.
- If that happened and any of you still owned it or had that right 30 days after the sale, answer no unless you confirmed an exception in Guide T4037. Affiliated people include your spouse or common-law partner and a company you control.`;
const ordinary = rentalSaleConditions(true).replace(earlier + '\n', '');
const chart = help + '\n' + ordinary.replace(' I sold the land with the building.', '\n' + necessary)
  .replace(/- Only for a land loss[\s\S]+$/, [earlier, connected, only, split, covered, separate].join('\n'));
const retained = { openingUcc: '30000.00', hasPropertyAtYearEnd: true, classCapitalCost: '50000.00' };

const rentBeforeSale = { grossRents: '100000.00', expenses: { ...expenses, insurance: '490.00' } };

test('check for a superficial loss after line 16 and land selling costs, even on an apparent gain', () => {
  // $25,000 less $20,000 and $2,000 looks like a $3,000 gain. Line 13 moves $5,000 to the
  // building. Land loses $2,000 and the building has a $90,000 - ($75,000 - $1,000) loss.
  const sale = (meetsConditions: boolean) => one({ proceeds: '70000.00', meetsConditions,
    land: { ...land, sellingExpenses: '2000.00' } });
  const other = { farmLandSales: [{ ...fieldSale, qualified: 'no', use: 'rental' }] };
  expect(saleQuestion(sale(true))).toBe(chart + '\n' + lossCheck);
  expect(run([sale(false)], rentBeforeSale, other)).toMatchObject({
    status: 'unsupported', reasons: [{ field: path + '.meetsConditions', code: 'RENTAL_SALE_CONDITIONS' }],
  });
  // If confirmed, 99,510 - 16,000 + (20,000 - 2,000)/2 = 92,510.
  // T1: 8,319.38 + 35,135 × 20.5% - 2,338.71. SK428: 5,613.62 + 39,047 × 12.5% - 2,046.56.
  // A denied loss would add $1,000 × (20.5% + 12.5%) = $330. Stop instead of assuming it.
  const a = estimate([sale(true)], rentBeforeSale, other);
  expect(a.amount('16', table)).toBe(2000000);
  expect(a.amount('9948')).toBe(1600000);
  expect(a.schedule('13800')).toBe(1800000);
  expect(a.t1('167')).toBe(2163129);
  // At $87,000, line 13 is capped at $90,000. The $22,000 left covers $2,000 in fees exactly.
  for (const sellingExpenses of ['1999.99', '2000.00', '2000.01']) {
    expect(saleQuestion(one({ proceeds: '87000.00', land: { ...land, sellingExpenses } })))
      .toBe(sellingExpenses === '2000.01' ? chart + '\n' + lossCheck : chart);
  }
});

test('a 50% owner uses their share for the entire class, including the building kept', () => {
  const rent = { ...rentBeforeSale, ownershipPercent: '50', coOwnerExpenses: z };
  const sale = (classCapitalCost: string) => soldAt('12000.00', { capitalCost: '20000.00', land },
    { ...retained, classCapitalCost });
  expect(rentalSaleHelp.classCapitalCost).toBe(classCostHelp);
  expect(saleQuestion(sale('40000.00'))).toBe(chart.replace(earlier, limited + '\n' + earlier));
  // 30 × 20/40 = 15 thousand. $3,000 moves. T1 income = 99,510/2 - 15,000 × 4% + 2,000/2.
  // 50,155 × (14.5% and 10.5%), round each tax, then subtract 2,338.71 and 2,046.56.
  const a = estimate([sale('40000.00')], rent);
  expect(a.amount('9', table)).toBe(1500000);
  expect(a.amount('13', table)).toBe(1500000);
  expect(a.t1('167')).toBe(815349);
  // Entering both owners' cost would give a $7,500 share and no transfer. Taxable income
  // rises by 3,000/2 - 3,000 × 4% = 1,380. The additional tax is $345.
  const wrongShare = estimate([sale('80000.00')], rent);
  expect(wrongShare.amount('9928', 'Area E')).toBe(1200000);
  expect(wrongShare.t1('167')).toBe(849849);
});

test('a separately depreciable rental fence cannot be entered as yard proceeds', () => {
  // Yard alone moves $25,000 - $20,000 = $5,000. Adding a $6,000 fence to the yard
  // would move $11,000 and cut the $90,000 - $75,000 loss to $9,000.
  const yard = soldAt('70000.00', { land });
  expect(saleQuestion(yard)).toBe(chart);
  expect(estimate([yard], rentBeforeSale).amount('9948')).toBe(1500000);
  const fence = soldAt('70000.00', { land: { ...land, proceeds: '31000.00' }, meetsConditions: false });
  expect(run([fence], rentBeforeSale)).toEqual({ status: 'unsupported', reasons: [{
    field: path + '.meetsConditions', code: 'RENTAL_SALE_CONDITIONS', cra: 'Form T776, Guide T4036 Chapter 4 and Schedule 3',
    message: 'Only land needed to use the building counts here. BrightTax cannot cover extra land unless another section covers its sale. Check which land you and anyone connected to you sold in 2025 and any earlier gains. Check the sale conditions with the CRA. Keep the sale in your return even if you claimed no depreciation. ' + refusal,
  }] });
});

test('the class cost includes a gift or inheritance kept in the pool even when the sale needs no land adjustment', () => {
  // The $19,000 price covers the recorded share ($30,000 × 30/50 = $18,000).
  // A limited cost in the pool still needs checking because the price is below the whole balance.
  expect(rentalSaleHelp.classCapitalCost).toBe(classCostHelp);
  const sale = soldAt('19000.00', { capitalCost: '30000.00', meetsConditions: false }, retained);
  expect(run([sale])).toEqual({ status: 'unsupported', reasons: [{
    field: path + '.meetsConditions', code: 'RENTAL_SALE_CONDITIONS', cra: 'Form T776, Guide T4036 Chapter 4 and Schedule 3',
    message: 'A limit on the cost of any item in the class, even one you kept, can change the price split. Check the sale conditions with the CRA. Keep the sale in your return even if you claimed no depreciation.',
  }] });
});

test('Folio 1.86–1.94 checks use gross price before fees and two different class limits', () => {
  expect(saleQuestion(sold)).toBe(ordinary); // $116,000 price, $100,000 cost, $90,000 UCC.
  // No pool. The lesser is UCC in the first case and capital cost in the second.
  for (const [openingUcc, prices] of [
    ['90000.00', ['89999.99', '90000.00', '90000.01']],
    ['110000.00', ['99999.99', '100000.00', '100000.01']],
  ] as const) {
    for (const [i, proceeds] of prices.entries()) {
      expect(saleQuestion(one({ proceeds }, { openingUcc }))).toBe(i === 0 ? chart : ordinary);
    }
  }
  // 1.88 and 1.93 apply even at or below ACB. The apparent land gain can be incomplete.
  for (const proceeds of ['19999.99', '20000.00', '20000.01']) {
    expect(saleQuestion(one({ proceeds: '80000.00', land: { ...land, proceeds } }))).toBe(
      proceeds === '19999.99' ? chart + '\n' + lossCheck : chart);
  }
  // UCC of 30,000, 40,000 and 25,000 times 30/50 gives shares of 18,000, 24,000 and 15,000.
  // The 1.90 check uses the whole UCC or cost if less, even above the calculated share.
  for (const [openingUcc, additions, prices] of [
    ['25000.00', '5000.00', ['17999.99', '18000.00', '18000.01', '29999.99', '30000.00', '30000.01']],
    ['30000.00', '10000.00', ['23999.99', '24000.00', '24000.01', '29999.99', '30000.00', '30000.01']],
    ['20000.00', '5000.00', ['14999.99', '15000.00', '15000.01', '24999.99', '25000.00', '25000.01']],
  ] as const) {
    for (const [i, proceeds] of prices.entries()) {
      const sale = one({ proceeds, capitalCost: '30000.00' }, { ...retained, openingUcc, additions });
      const base = i === 0 ? chart : ordinary;
      const position = i === 0 ? earlier : '- Only for a land loss';
      expect(saleQuestion(sale)).toBe(i < 4 ? base.replace(position, limited + '\n' + position) : base);
      // Only the first price gains a cent. All six pay the full $1,000 commission.
      const a = estimate([sale]);
      expect(a.result.lines.some(r => r.ref.part === table)).toBe(i === 0);
      expect(a.amount('9928', 'Area E')).toBe(dollars(proceeds) - 100000 + (i === 0 ? 1 : 0));
    }
  }
  expect(saleQuestion({ ...sold, class: '8', dispositions: [machine] })).toBe(rentalSaleConditions(false));
});

test('each applicable rental statement needs confirmation, even without a CCA claim', () => {
  // One shared answer per sale. Each case below assumes just the named point is false or missing.
  const rent = { grossRents: '60000.00' };
  const yard = { proceeds: '70000.00', sellingExpenses: z };
  const pool = { capitalCost: '30000.00', sellingExpenses: z, land: { ...land, proceeds: '30000.00' } };
  const cases: [string, Fields, Fields][] = [
    // 1.88. Own half alone would give 20 + (30 - 10) = 40. Both halves give 20 + (60 - 20) = 60.
    [connected, { proceeds: '20000.00', sellingExpenses: z, land: { ...pool.land, adjustedCostBase: '10000.00' } }, { openingUcc: '80000.00' }],
    // 1.90. Kept cost limited to 20 instead of 30 makes 30 × 30/50 = 18 instead of 15. No 2 transfer.
    [limited, { ...pool, proceeds: '16000.00' }, retained],
    // Sold cost limited to 30 instead of 40 gives 18 instead of 30 × 40/60 = 20. A 1 transfer is missed.
    [limited, { ...pool, proceeds: '19000.00' }, retained],
    // 1.93. Needed yard gain 25 - 20 = 5. Extra land 40 - 20 = 20 would wrongly clear all 90 of UCC.
    [only, { ...yard, land: { ...land, proceeds: '65000.00', adjustedCostBase: '40000.00' } }, {}],
    // Extra loss 15 - 20 = -5 cancels the apparent gain, hiding a required 5 transfer.
    [split, { ...yard, land: { ...land, proceeds: '40000.00', adjustedCostBase: '40000.00' } }, {}],
    [covered, yard, {}],
    [lossCheck.split('\n')[0]!, { ...yard, land: { ...land, sellingExpenses: '2000.00' } }, {}],
    [separate, yard, {}],
    // 1.94. If only excess land sold, main could use 70 + 25 - 20 = 75 and deduct 15.
    // T4036 B gives 70 + (90 - 70)/2 = 80, loss 10. A retained necessary driveway also needs review.
    [necessary, yard, {}],
    [earlier, { ...yard, land: flat }, {}],
  ];
  for (const [point, changes, group] of cases) {
    const sale = (meetsConditions: unknown) => one({ ...changes, meetsConditions }, { ...group, claim: z });
    const question = saleQuestion(sale(true)).split('\n');
    expect(question).toContain(point);
    const reason = [
      ...question.includes(necessary) ? [
        'Only land needed to use the building counts here. BrightTax cannot cover extra land unless another section covers its sale.',
        'Check which land you and anyone connected to you sold in 2025 and any earlier gains.',
      ] : [],
      ...point === limited ? ['A limit on the cost of any item in the class, even one you kept, can change the price split.'] : [],
      'Check the sale conditions with the CRA. Keep the sale in your return even if you claimed no depreciation.',
      ...question.includes(necessary) ? [refusal] : [],
    ].join(' ');
    const field = path + '.meetsConditions';
    expect(run([sale(false)], rent)).toEqual({ status: 'unsupported', reasons: [{
      field, code: 'RENTAL_SALE_CONDITIONS', cra: 'Form T776, Guide T4036 Chapter 4 and Schedule 3', message: reason,
    }] });
    expect(run([sale(undefined)], rent)).toEqual({ status: 'invalid', problems: [{ field, message: 'Answer yes or no.' }] });
  }
});

test('1.93 splits a separately covered rented farm parcel from the yard before Calculation A', () => {
  // Only the yard can move 25 - 20 = 5 to the 70 building. No building costs.
  // Extra rented farm land has gain 40 - 20 = 20, or loss 15 - 20 = -5. Include it once on each form.
  for (const [proceeds, totalLand, gain] of [['40000.00', 6000000, 2000000], ['15000.00', 3500000, -500000]] as const) {
    const parcel = { yearAcquired: 2010, proceeds, adjustedCostBase: '20000.00', outlaysAndExpenses: z,
      use: 'rental', qualified: 'no', meetsConditions: true };
    const a = estimate([soldAt('70000.00', { land })], { grossRents: '60000.00' }, { farmLandSales: [parcel] });
    expect(a.amount('13', table)).toBe(7500000);
    expect(a.amount('9948')).toBe(1500000);
    expect(a.amount('9924', 'Area F')).toBe(totalLand);
    expect(a.schedule('13599')).toBe(7500000 + totalLand);
    expect(a.schedule('13800')).toBe(gain);
  }
});

test('a pool keeps its balance but a separate class can end', () => {
  // UCC 30000.01 x 20000/40000 = 15000.005 -> 15000.01. Move 1000.01 to the building.
  // Continuing class: UCC 15000.00 x 4% = 600.00. Separate class: UCC 90000 - 89000 = 1000 loss.
  const pool = soldAt('14000.00', { capitalCost: '20000.00', land },
    { classCapitalCost: '40000.00', openingUcc: '30000.01', hasPropertyAtYearEnd: true });
  const a = estimate([pool, soldAt('89000.00')]);
  check(a.result, table)('9', 1500001, 'Cost amount of the building just before you disposed of it',
    'Opening UCC plus additions, times building cost divided by class cost, rounded to cents',
    input(row + '.openingUcc'), input(row + '.additions'), left, at('capitalCost'), input(row + '.classCapitalCost'));
  expect(a.amount('5', area)).toBe(1500001);
  expect(a.amount('23', area)).toBe(60000);
  expect(a.amount('24', area)).toBe(1440000);
  expect(a.amount('13', table + ', building 2')).toBe(8900000);
  expect(a.amount('9948')).toBe(100000);
  expect(a.amount('9928', 'Area E')).toBe(10400001);
  expect(a.schedule('13800')).toBe(399999);
  expect(a.t1('12600')).toBe(840000);
});

test('equipment sales are capped separately before reducing the incentive on additions', () => {
  // 1,200 - 50, capped at 1,000, plus 500 = 1,500. UCC 1,000 + 2,000 - 1,500 = 1,500.
  // Column 17 = (2000 - 1500) / 2 = 250. Claim .20 x 1750 = 350. Capital gain = 150.
  const a = estimate([{ ...sold, class: '8', openingUcc: '1000.00', additions: '2000.00', hasPropertyAtYearEnd: true,
    dispositions: [{ ...machine, proceeds: '1200.00', sellingExpenses: '50.00' }, machine] }]);
  const d = 'Area D, Class 8';
  const part = 'Area A, Class 8';
  const ref = (id: string) => from(id, part);
  check(a.result, d)('3', 150000, 'Proceeds of disposition (should not be more than the capital cost)',
    'Add the lesser of capital cost and proceeds less selling expenses for each item', input(row + '.class'), conditions,
    ...[0, 1].flatMap(i => ['capitalCost', 'proceeds', 'sellingExpenses', 'meetsConditions'].map(key => input(row + '.dispositions[' + i + '].' + key))));
  check(a.result, d)('5', 150000, 'Rental portion (col. 3 minus col. 4)', 'Column 3. No personal use', from('3', d), conditions);
  check(a.result, 'Area D')('9926', 150000, 'Total equipment dispositions in the year: Total of column 5', '$1,500.00', from('5', d));
  const col = check(a.result, part);
  col('5', 150000, 'Proceeds of dispositions in the year (see Areas D and E below)', 'Rental part from Area D, column 5', from('5', d));
  col('7', 150000, 'UCC after additions and dispositions', 'Opening balance plus purchases minus proceeds', ref('2'), ref('3'), ref('5'));
  col('14', 150000, 'Proceeds of dispositions available to reduce additions of AIIPs, RIIPs, and ZEVs',
    'Column 5 minus column 10 plus column 12, not below zero. Column 11 is blank', ref('5'), ref('10'), ref('12'));
  col('16', 150000, 'Proceeds of dispositions available to reduce additions of RIIPs and ZEVs acquired after 2024',
    'Column 14 minus blank column 11, not below zero', ref('14'));
  col('17', 25000, 'UCC adjustment for current-year additions of RIIPs and ZEVs acquired after 2024',
    'Column 12 minus column 16, not below zero, times 50%, rounded to cents', ref('12'), ref('16'), rate('rentalCcaFactor'));
  col('18', 0, 'Adjustment for current-year additions subject to the half-year rule',
    'Column 10 minus columns 11, 12 and 5, not below zero, then multiply by 50%. All additions qualify as RIIPs',
    ref('10'), ref('12'), ref('5'), rate('rentalCcaHalfYear'));
  col('19', 175000, 'Base amount for CCA', 'Column 13 plus column 17 minus column 18', ref('13'), ref('17'), ref('18'));
  col('21', 35000, 'Available CCA for the year',
    'Maximum within $10,000.00 of rental income left after chosen and earlier automatic claims. Class limit is column 19 times 20%, rounded to cents, up to column 7 ($350.00 maximum)',
    ref('19'), rate('businessCcaRate8'), ref('7'), left, input(row + '.claim'), conditions, from('5'), input(list));
  expect(a.amount('24', part)).toBe(115000);
  expect(a.schedule('13599')).toBe(170000);
  expect(a.schedule('13800')).toBe(15000);
  absent(a.result, '17905', 'Schedule 3');
});

test('own share of recapture and loss goes to the chosen rental group only once', () => {
  // First rental 10000 plus 10000 recapture. Second 10000 x 25% - 500 - 3000 = -1000.
  // Combined amount 5 = 19000. Class 3 kept: .05 x 500000 capped at 19000.
  const first = { ...sold, rentalGroup: 1 };
  const second = soldAt('87000.00', {}, { class: '6', rentalGroup: 2 });
  const keep = { class: '3', openingUcc: '500000.00', additions: z, claim: null };
  const a = estimate([first, second, keep], { additionalProperties: [{ ...group, ownershipPercent: '25', coOwnerExpenses: '500.00' }] });
  check(a.result, 'Rental 1')('9947', 1000000, 'Recaptured capital cost allowance (co-owners: enter your share of the amount)',
    'Recapture from negative amounts in Area A column 7', from('7', area), input(row + '.rentalGroup'));
  check(a.result, 'Rental 2')('9948', 300000, 'Terminal loss (co-owners: enter your share of the amount)',
    'Terminal losses from positive amounts in Area A column 7 with no property left', from('7', 'Area A, Class 6'),
    input(list + '[1].hasPropertyAtYearEnd'), input(list + '[1].rentalGroup'));
  expect(a.amount('5', 'Rental 2')).toBe(-100000);
  expect(a.amount('5')).toBe(1900000);
  expect(a.amount('9936')).toBe(1900000);
  expect(a.t1('12599')).toBe(2000000);
  expect(a.t1('12600')).toBe(0);
  expect(a.schedule('13599')).toBe(24800000);
  expect(a.t1('12700')).toBe(1000000);
});

test.each(['1', '3', '6', '8', '12'])('Class %s, fully depreciated and never claimed', number => {
  // No earlier deduction: net sale 500 on 1000 cost gives 500 loss. Zero UCC: 500 recaptured.
  const item = ['8', '12'].includes(number) ? machine : { ...machine, yearAcquired: 1986, land: flat, housingUnit: false };
  const base = { ...sold, class: number, dispositions: [item] };
  const a = estimate([{ ...base, openingUcc: '1000.00' }]);
  expect(a.amount('9948')).toBe(50000);
  absent(a.result, '17905', 'Schedule 3');
  const b = estimate([{ ...base, openingUcc: z }], { grossRents: z });
  expect(b.amount('9947')).toBe(50000);
  expect(b.t1('12600')).toBe(50000);
  expect(b.result.lines.some(r => r.ref.part === 'Area A, Class ' + number && r.ref.line === '2')).toBe(false);
  absent(b.result, '12700', 'T1');
});

test.each([
  // UCC = 100 + 500 - price. Class 8 adds half of any positive excess of 500 over price.
  ['8', '499.99', 1, 2000], ['8', '500.00', 0, 2000], ['8', '500.01', 0, 2000],
  ['12', '499.99', 0, 10001], ['12', '500.00', 0, 10000], ['12', '500.01', 0, 9999],
] as const)('Class %s, incentive with price %s', (number, proceeds, adjustment, claim) => {
  const a = estimate([{ ...sold, class: number, openingUcc: '100.00', additions: '500.00', hasPropertyAtYearEnd: true,
    dispositions: [{ ...machine, proceeds }] }]);
  expect(a.amount('17', 'Area A, Class ' + number)).toBe(adjustment);
  expect(a.amount('9936')).toBe(claim);
});

test('a recapture can occur with property left and a loss can exceed rent', () => {
  const item = { ...sold, class: '8', openingUcc: '499.99', hasPropertyAtYearEnd: true, dispositions: [machine] };
  expect(estimate([item]).amount('9947')).toBe(1);
  // 500 - 500 = 0, 500.01 - 500 = 0.01 which remains in a continuing class.
  for (const openingUcc of ['500.00', '500.01']) {
    const a = estimate([{ ...item, openingUcc }]);
    absent(a.result, '9947');
    absent(a.result, '9948');
    expect(a.amount('24', 'Area A, Class 8')).toBe(openingUcc === '500.00' ? 0 : 1);
  }
  // Terminal loss 10,000.01 with 10,000 rent. A cent of interest uses up the loss.
  const loss = soldAt('79999.99');
  expect(run([loss])).toMatchObject({ status: 'unsupported', reasons: [{ code: 'RENTAL_LOSS_CARRY' }] });
  const a = estimate([loss], {}, { otherInterest: { noSlip: '0.01', creditedNotReceived: z, onTaxRefund: z } });
  expect(a.t1('12600')).toBe(-1);
  expect(a.t1('15000')).toBe(0);
});

const recent = { yearAcquired: 2024, held365Days: false, lifeEvents: [6, 9] };
test('combine life events once and do not lose the investment land sale', () => {
  const homeSales = [
    { ...recent, type: 'home', designatedYears: [], proceeds: '50000.00', adjustedCostBase: '50000.00',
      outlaysAndExpenses: z, meetsConditions: true, lifeEvents: [1, 6] },
    { type: 'investmentLand', yearAcquired: 2010, proceeds: '30000.00', adjustedCostBase: '40000.00',
      outlaysAndExpenses: '500.00', meetsConditions: true },
  ];
  const a = estimate([one(recent)], {}, { homeSales });
  // Property proceeds 141000 + 30000, gain 20000 - 10500 = 9500. Personal home has no gain.
  expect(a.schedule('13599')).toBe(17100000);
  expect(a.schedule('13800')).toBe(950000);
  expect(a.schedule('19700')).toBe(950000);
  expect(a.t1('12700')).toBe(475000);
  const tick = { form: 'Schedule 3', line: '17905' } as const;
  expect(getLine(a.result, tick)).toEqual({ ref: tick,
    label: 'Did you dispose of a housing unit, or a right to acquire a housing unit, located in Canada (including a rental property) that was not considered inventory and was owned for less than 365 consecutive days before the disposition?',
    value: { kind: 'count', count: 1 }, working: 'Yes. Check the life events on line 17906',
    basis: [input('homeSales[0].type'), input('homeSales[0].held365Days'), at('housingUnit'), at('held365Days')] });
  expect(a.result.lines.filter(l => l.ref.line === '17906')).toEqual([1, 6, 9].map(n => ({
    ref: { form: 'Schedule 3', line: '17906', part: 'Box ' + n },
    label: 'Was the disposition due to, or in anticipation of, any of the following life events? (Tick the boxes that apply, if any.)',
    value: { kind: 'count', count: 1 }, working: 'Box ' + n + ' applies',
    basis: [from('17905', undefined, 'Schedule 3'), ...n !== 9 ? [input('homeSales[0].lifeEvents')] : [], ...n !== 1 ? [at('lifeEvents')] : []],
  })));
  expect(minimum(a.result, '20000.00').part1).toMatchObject({ 6: 3000000, 15: 950000, 21: 475000 });
});

test('365 days, a new purchase with a life event, and a flip', () => {
  const old = estimate([sold]);
  const held = estimate([one({ yearAcquired: 2024, held365Days: true })]);
  for (const [a, key] of [[old, 'yearAcquired'], [held, 'held365Days']] as const) {
    expect(getLine(a.result, { form: 'Schedule 3', line: '17905' })).toMatchObject({
      working: 'No. Each home was held for at least 365 consecutive days', value: { kind: 'count', count: 0 },
      basis: [at('housingUnit'), at(key)],
    });
    absent(a.result, '17906', 'Schedule 3');
  }
  // Bought and sold in 2025. 100000 - 100000 = 0. No opening UCC and no recapture.
  const a = estimate([one({ ...recent, yearAcquired: 2025 }, { openingUcc: z, additions: '100000.00' })]);
  expect(a.amount('7', area)).toBe(0);
  expect(a.amount('9927', 'Area C')).toBe(10000000);
  absent(a.result, '9947');
  expect(run([one({ ...recent, lifeEvents: [] })])).toEqual({ status: 'unsupported', reasons: [{
    field: path + '.lifeEvents', code: 'FLIPPED_PROPERTY', cra: 'Schedule 3, lines 17905 and 17906',
    message: 'Without a qualifying life event, this short ownership period means the flipping rule applies. Check business income on Form T2125.',
  }] });
});

test('T691 note 3 adds only rental taxable gains, even with other gains and a terminal loss', () => {
  // Rent 10000 less 15000 loss = -5000. Equipment sold at 7000.01 on cost and UCC 1000.
  // Net taxable rental gain 6000.01 / 2 = 3000.01. Other gain 20000 / 2 = 10000.
  // Bound 5000 - 3000.01 = 1999.99. Row 12 = 8000.01 + 1999.99 = 10000.
  const a = estimate([soldAt('75000.00'), { ...sold, class: '8', openingUcc: '1000.00', dispositions: [{ ...machine, proceeds: '7000.01' }] }],
    {}, { capitalGains: { meetsConditions: true, dispositions: [{ type: 'shares', adjustedCostBase: '5000.00', proceeds: '25000.00', outlaysAndExpenses: z }] } });
  expect(a.t1('12600')).toBe(-500000);
  expect(a.schedule('19700')).toBe(2600001);
  expect(minimum(a.result, '6000.01').part1).toMatchObject({ 1: 800001, 5: 500000, 6: 300001, 7: 199999, 12: 1000000,
    15: 2600001, 21: 1300001, 23: 1300000, 27: 2300000 });
});

test('T691 Part 5 line 11, one cent payable', () => {
  // At zero net rent and no earlier CCA, building gain 340569.53. 50% rounds to 170284.77.
  // Regular tax = 20081.25 + round(55534.77 x .26) - 2338.71 = 32181.58.
  // AMT = round((340569.53 - 177882) x .205) - round(2338.71 / 2) = 32181.58.
  // A cent more raises AMT to 32181.59 without changing the taxable half.
  const sale = (proceeds: string) => soldAt(proceeds, {}, { openingUcc: '100000.00' });
  const a = estimate([sale('440569.53')], { grossRents: z });
  const check = minimum(a.result, '340569.53');
  expect(check.part1).toMatchObject({ 1: 17028477, 5: 0, 6: 17028477, 7: 0, 15: 34056953, 21: 17028477, 23: 17028476, 103: 3218158 });
  expect(check.part5[11]).toBe(0);
  const owing = estimate([sale('440569.54')], { grossRents: z });
  expectMinimumTax(owing, 1);
  expect(getLine(owing.result, { form: 'T691', part: 'Part 1', line: '6' })).toEqual({
    ref: { form: 'T691', part: 'Part 1', line: '6' }, value: { kind: 'money', amount: 17028477 },
    label: 'Net income from rental and leasing property before CCA and carrying charges (if negative, enter "0") (3)',
    working: '$0.00 plus $0.00 plus $340,569.54 times 50% for rental gains, not below zero',
    basis: [{ kind: 'line', ref: { form: 'T1', line: '12600' } }, { kind: 'line', ref: { form: 'T691', part: 'Part 1', line: '5' } },
      { kind: 'input', name: 'rentalIncome.cca.classes' }, { kind: 'rate', id: 'capitalGainsInclusionRate', jurisdiction: 'federal', year: 2025 }],
  });
});

test('recapture raises OAS repayment and reduces the workers benefit without adding working income', () => {
  const recapture = soldAt('100000.00');
  // D1 p. 2: rent 74454 + recapture 10000 + OAS 10000 = 94454. 15% x 1000 = 150.
  const a = estimate([recapture], { grossRents: '74454.00' }, { birthYear: 1958, t4aOas: { box18: '10000.00', box20: null, box21: null, box22: null } });
  expect(a.t1('23500')).toBe(15000);
  expect(a.t1('42200')).toBe(15000);
  expect(a.t1('23600')).toBe(9430400);
  // Schedule 6 pp. 2–4: 1,633 - (30000 - 26855) x 15% = 1161.25.
  const b = estimate([recapture], { grossRents: z }, {
    t4Slips: [{ box10: 'SK', box14: '20000.00', box16: null, box16A: null, box18: null, box20: null,
      box22: null, box24: z, box26: z, box28: { cppQpp: false, ei: false, ppip: false },
      box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false }],
    canadaWorkersBenefit: { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true, advancedBasic: z, advancedDisability: z },
  });
  expect(b.amount('5', undefined, 'Schedule 6')).toBe(2000000);
  expect(b.amount('15', undefined, 'Schedule 6')).toBe(3000000);
  expect(b.t1('45300')).toBe(116125);
});

test('the minimum tax decision uses note 3 in the actual return', () => {
  // Net rent -10000 and other interest 10000 cancel. Only the rental gain enters T691 row 6.
  // At the tie above the full 10000 bound on row 5 is offset. With the same gain on shares it is not.
  const loss = soldAt('70000.00');
  const earned = { otherInterest: { noSlip: '10000.00', onTaxRefund: z, creditedNotReceived: z } };
  const gain = { ...sold, class: '8', openingUcc: '1000.00', dispositions: [{ ...machine, proceeds: '341569.53' }] };
  const rent = { grossRents: '20000.00', expenses: { ...expenses, interestAndBankCharges: '10000.00' } };
  expect(estimate([loss, gain], rent, earned).t1('12600')).toBe(-1000000);
  expect(run([loss], rent, { ...earned, capitalGains: { meetsConditions: true,
    dispositions: [{ type: 'shares', proceeds: '341569.53', adjustedCostBase: '1000.00', outlaysAndExpenses: z }] } }))
    .toMatchObject({ status: 'unsupported', reasons: [{ code: 'RENTAL_MINIMUM_TAX' }] });
});

function invalid(rows: unknown[], field: string, rent?: Fields, other?: Fields) {
  const answer = run(rows, rent, other);
  expect(answer).toEqual({ status: 'invalid', problems: expect.arrayContaining([expect.objectContaining({ field })]) });
  expect(JSON.stringify(answer)).not.toMatch(/private|8675309|90071992547409/);
}

test('missing, misplaced, sparse and malformed inputs never repeat personal text', () => {
  for (const key of ['yearAcquired', 'capitalCost', 'proceeds', 'sellingExpenses', 'meetsConditions', 'housingUnit', 'land']) {
    for (const value of [null, undefined, 'private']) invalid([one({ [key]: value })], path + '.' + key);
  }
  for (const key of ['adjustedCostBase', 'proceeds', 'sellingExpenses']) {
    for (const value of [null, undefined, 'private', '-1.00']) invalid([one({ land: { ...land, [key]: value } })], path + '.land.' + key);
  }
  for (const key of ['capitalCost', 'proceeds', 'sellingExpenses']) invalid([one({ [key]: '-1.00' })], path + '.' + key);
  for (const value of [null, undefined, 'private', {}]) invalid([{ ...sold, dispositions: value }], row + '.dispositions');
  invalid([{ ...sold, dispositions: Array(1) }], path);
  invalid([one({ private: '8675309.00' })], path);
  invalid([one({ land: { ...land, private: '8675309.00' } })], path + '.land');
  invalid([{ ...sold, class: '8' }], path);
  invalid([{ ...sold, hasPropertyAtYearEnd: undefined }], row + '.hasPropertyAtYearEnd');
  invalid([{ ...sold, dispositions: [] }], row + '.hasPropertyAtYearEnd');
  invalid([{ ...sold, rentalGroup: 1 }], row + '.rentalGroup');
  for (const value of [0, 1.1, 3, undefined]) invalid([{ ...sold, rentalGroup: value }], row + '.rentalGroup', { additionalProperties: [group] });
  invalid([{ ...sold, classCapitalCost: '100000.00' }], row + '.classCapitalCost');
  for (const value of [undefined, null, z, '99999.99']) invalid([{ ...sold, hasPropertyAtYearEnd: true, classCapitalCost: value }], row + '.classCapitalCost');
  invalid([one({ yearAcquired: 2026 })], path + '.yearAcquired');
  invalid([one({ yearAcquired: 2024 })], path + '.held365Days');
  invalid([one({ held365Days: true })], path + '.held365Days');
  invalid([one({ lifeEvents: [3] })], path + '.lifeEvents');
  invalid([one({ yearAcquired: 2025, held365Days: true })], path + '.held365Days');
  invalid([one({ ...recent, lifeEvents: undefined })], path + '.lifeEvents');
  for (const value of [0, 10, 1.5, 'private', 6]) invalid([one({ ...recent, lifeEvents: [6, value] })], path + '.lifeEvents[1]');
  invalid([one({ ...recent, yearAcquired: 2025 }, { openingUcc: z, additions: '99999.99' })], row + '.additions');
  invalid([one({ ...recent, yearAcquired: 2025 }, { additions: '100000.00' })], row + '.openingUcc');
  invalid([{ ...sold, additions: '100000.01' }], row + '.hasPropertyAtYearEnd');
  invalid([{ ...sold, claim: '0.01' }], row + '.claim');
  invalid([soldAt('80000.00', {}, { claim: '0.01' })], row + '.claim');
});

test('a sale must survive zero claims and false answers, an empty row changes nothing', () => {
  const zero = { ...machine, capitalCost: z, proceeds: z, meetsConditions: false };
  const blank = { ...sold, class: '12', openingUcc: z, claim: z, dispositions: [zero] };
  expect(run([], { grossRents: z, meetsConditions: false, cca: { ...cca([blank]), meetsConditions: false } }))
    .toEqual(run([], { cca: null, grossRents: z }));
  const keep = { class: '1', openingUcc: '90000.00', additions: z, claim: null };
  expect(run([{ ...keep, dispositions: [] }])).toEqual(run([keep]));
  const sale = { ...sold, claim: z };
  expect(run([], { cca: { ...cca([sale]), meetsConditions: false } })).toEqual({ status: 'unsupported', reasons: [{
    field: 'rentalIncome.cca.meetsConditions', code: 'RENTAL_CCA_CONDITIONS', cra: 'Form T776, Area A and Guide T4036, Chapter 4',
    message: 'Check your rental classes, balances and sales with the CRA. You must report sales even when you claim no depreciation.',
  }] });
  expect(run([sale], { grossRents: z, meetsConditions: false })).toMatchObject({ status: 'unsupported', reasons: [{ code: 'RENTAL_CONDITIONS' }] });
  expect(run([one({ meetsConditions: false }, { claim: z })])).toEqual({ status: 'unsupported', reasons: [{
    field: path + '.meetsConditions', code: 'RENTAL_SALE_CONDITIONS', cra: 'Form T776, Guide T4036 Chapter 4 and Schedule 3',
    message: 'Check the sale conditions and your share of the costs and price with the CRA. BrightTax cannot estimate a sale outside these conditions. Keep the sale in your return even if you claimed no depreciation.',
  }] });
  expect(run([{ ...sale, dispositions: [building, building] }])).toEqual({ status: 'unsupported', reasons: [{
    field: row + '.dispositions', code: 'RENTAL_BUILDING_POOL', cra: 'Form T776, Guide T4036 Chapter 4 and Schedule 3',
    message: 'BrightTax covers one building sale per pool. Use separate rows only for buildings in separate classes. Check the sale order and balances with the CRA.',
  }] });
  expect(run([one({ sellingExpenses: '116000.01' })])).toEqual({ status: 'unsupported', reasons: [{
    field: path + '.sellingExpenses', code: 'RENTAL_SALE_COSTS', cra: 'Form T776, Guide T4036 Chapter 4 and Schedule 3',
    message: 'Selling costs exceed the price of the building or equipment. Ask the CRA how to report these costs on Form T776.',
  }] });
  for (const key of ['rentalExceptions', 'capitalGains', 'selfEmployment']) {
    expect(run([sale], {}, { questions: { ...questions, [key]: true } })).toMatchObject({ status: 'unsupported', reasons: [{ field: 'questions.' + key }] });
  }
});

test('oversized printed amounts, Schedule 3 or combined income produce field errors', () => {
  // MAX_SAFE_INTEGER cents + one is unrepresentable. Exercise both signs, including totals before offsets.
  invalid([soldAt('80000.00', { land: { ...land, proceeds: max } })], path);
  invalid([one({ land: { adjustedCostBase: max, proceeds: z, sellingExpenses: '0.01' } })], path + '.land');
  invalid([one({ proceeds: max })], list);
  invalid([{ ...sold, openingUcc: max, additions: '0.01' }], row);
  invalid([sold], 'rentalIncome', { grossRents: max });
  invalid([soldAt('80000.00')], 'rentalIncome', { grossRents: z, expenses: { ...expenses, repairs: max } });
  const item = { ...sold, class: '12', openingUcc: z, dispositions: [{ ...machine, proceeds: max, capitalCost: max }, machine] };
  invalid([item], row + '.dispositions');
  invalid([soldAt('100000.02', {}, { openingUcc: '100000.00' })], list, { grossRents: max });
  invalid([soldAt('100000.02', {}, { openingUcc: '100000.00' })], 't4aOas.box21',
    { grossRents: '90071992547409.90' }, { birthYear: 1950, t4aOas: { box18: null, box20: null, box21: '0.01', box22: null } });
});

test('the person sees sale costs, rent, pooling and holding instructions separately', () => {
  expect(rentalSaleHelp).toEqual({
    yearAcquired: 'Enter the year you became the owner. For a pre-construction purchase, use the year ownership passed to you. For a building you built on your land, use the year you acquired the land. Check how long you owned the finished building separately.',
    rent: 'Enter rent and expenses for the time you rented the property in 2025. Use zero if you had none. Keep reporting rent and shared expenses for all owners. Leave out sale proceeds, recapture and terminal losses.',
    amounts: 'For the sale, enter only your share in Canadian dollars. Split the price and selling costs reasonably between land, building and any equipment. Keep records supporting the split. Include the land that comes with a condo.',
    capitalCost: 'Use the cost before depreciation. Include buying costs and capital improvements. Keep land separate. Enter selling costs such as commissions and legal fees separately.',
    proceeds: 'Enter your share of the full sale price, before selling costs and before paying off any mortgage. Include any part the buyer will pay after 2025. Enter the building, land and any equipment separately.',
    openingUcc: 'Use your confirmed balance for the whole class. Leave out land. For a building in its own class that you rented before 2025 with no other adjustments, use your share of the building cost before 2025, without land, less the depreciation you claimed. If you never claimed any, use that building cost. Use zero for a fully depreciated class. If unsure, ask the CRA for the balance.',
    claim: 'Enter zero if nothing was left in the class at year-end or the class has recapture. Otherwise, leave the claim blank for the maximum or choose a smaller amount. Keep every sale even if you choose zero.',
    classCapitalCost: classCostHelp,
    hasPropertyAtYearEnd: 'Did you still own anything in this class on December 31, 2025? Count fully depreciated items. Leave out buildings in separate classes. If unsure, check your records before answering.',
    rentalGroup: 'Which rental group does this sale belong to? The first group is 1. For equipment from different groups in one class, check which group should report any recapture or terminal loss.',
    housingUnit: 'Did the building include a housing unit? If unsure, check with the CRA before answering.',
    held365Days: 'Did you own the housing unit for at least 365 consecutive days before the sale? If unsure, check the dates before answering.',
    lifeEvents: `Was the sale because of, or in anticipation of, any of these events? Select every box that applies. Leave the list empty if none apply or you are unsure.
1. The death of the owner or a related person.
2. A related person joined your household or you joined theirs, including a birth or adoption.
3. Your marriage or common-law relationship broke down and you lived apart from your partner for at least 90 days before the sale.
4. Your safety or a related person’s safety was threatened.
5. You or a related person had a serious disability or illness.
6. You or your spouse or common-law partner made an eligible move, generally for work, business or full-time post-secondary studies. Your new home was at least 40 kilometres closer to the new work location or school.
7. You or your spouse or common-law partner lost a job involuntarily.
8. You became insolvent.
9. Your property was destroyed or expropriated.
An exception does not turn a business sale into a capital gain.`,
  });
});

test('ask the building questions only for buildings, and keep a sale even without a claim', () => {
  const common = `Can you confirm these points for this sale? Skip points that do not apply. Answer no if any applicable point is false or you are unsure.
- I owned the property directly in Canada, alone or with others. I used it only to earn rent. I was a Canadian tax resident throughout.
- I sold my entire share at market value in 2025. I did not buy for resale or sell as a business.
- I used my share of the price and costs. I counted each cost once and left selling costs out of rental expenses.
- I used the same cost before depreciation for both the capital gain and the depreciation calculation. No special valuation or earlier capital gains election applies.
- If I inherited the property or received it as a gift, I confirmed my cost and depreciation balance with the CRA or my tax preparer.
- For any family sale I confirmed market value. No special transfer, attribution or loss restriction applies.
- This sale did not involve a gift to the buyer, foreclosure, repossession, insurance proceeds, replacement property or tax deferral.
- I entered the full price, even if the buyer pays part of it after 2025. I am not claiming a reserve, which can spread the gain over later years when part of the price is still unpaid.
- I included this sale only here, even if I never claimed depreciation.`;
  expect(rentalSaleConditions(false)).toBe(common);
  expect(rentalSaleConditions(true)).toBe(common + `
- The building was never my principal residence. There was no change of use. I sold the land with the building.
- If you built or placed housing on land you already owned and the holding question was skipped, answer no unless you owned the finished unit for at least 365 consecutive days.
- I split the price using the market value of each part. I made any additions in this class before the sale.
- I counted repairs made only to sell the property once, in selling costs. I left them out of improvements and rental expenses. Repairs I would have made anyway can still qualify as rental expenses.
- I left any penalty for paying off the mortgage early because of this sale out of both selling costs and rental expenses.
- In the 3 years before this sale, neither I nor anyone connected to me had a gain on a transfer of this land to me or someone connected to me. Count changes of use. Check Guide T4036, Calculation A, line 5 if unsure.
- Only for a land loss, check whether you or an affiliated person bought or had the right to buy the same or identical land from 30 calendar days before through 30 calendar days after the sale.
- If that happened and any of you still owned it or had that right 30 days after the sale, answer no unless you confirmed an exception in Guide T4037. Affiliated people include your spouse or common-law partner and a company you control.`);
  const question = (rows: unknown[]) => {
    const read = checkInput(entries(rows));
    if (read.status !== 'supported' || !read.input.rentalIncome?.cca) throw new Error('Expected rental classes');
    return rentalCcaConditionsQuestion(read.input.rentalIncome.cca);
  };
  const sale = `Are these statements true for the classes you entered? Answer no if unsure. Keep every sale even if you choose zero depreciation.
- CCA cannot create or increase a rental loss. BrightTax limits the total claim to combined net rental income before CCA.
- If I claim depreciation, my rentals can use one limit. If equipment rented separately needs its own limit or I am unsure, I chose zero for all claims and still reported all sales, rent and expenses.
- My tax year covers all of 2025. Buying a property or starting to rent it during the year does not shorten my tax year.
- I included every sale and all additions in each class with a sale. I excluded land from depreciation and left out vehicles and leasehold interests.
- I checked the classes in Guide T4036 or Guide T4002, Chapter 4. I did not also deduct these costs as expenses.
- I confirmed the rental share of each opening balance, including any adjustment for investment tax credits. I used zero only for a new class or a confirmed zero balance.
- I counted everything left in each class at year-end, even fully depreciated items. I kept buildings in separate classes where required.`;
  expect(question([sold])).toBe(sale);
  expect(question([sold, { class: '8', openingUcc: '1000.00', additions: z, claim: z }])).toBe(sale + `
- I still owned something at year-end in each class I entered without a sale.
- I grouped equipment by class. I did not choose a separate class for any of it.`);
  expect(question([{ ...sold, additions: '10.00' }])).toBe(sale + `
- I bought the items or paid for the eligible improvements in 2025. For purchases, I dealt at arm's length with each seller. We were unrelated for tax purposes and each acted independently. A previous landlord can have claimed CCA.
- No purchase involved a transfer that postponed tax. As far as I know, neither I nor anyone I did not deal with at arm's length owned or acquired any of these purchases before. I counted a relative, business or partnership only if we did not deal at arm's length.
- If I inherited property in 2025 and sold it in 2025 from a class with nothing left at year-end, the two purchase points above do not apply to it. I entered its confirmed cost in additions. Its cost and starting depreciation balance were the same, and no rule postponed tax when it passed to me.
- I subtracted any government grants, subsidies, rebates and taxes I claimed back before calculating my rental share. I left out my own labour.
- I entered buildings and improvements complete or at least 90% rented by the end of 2025. I checked improvements separately.
- If unfinished work does not meet this test in a class with a sale, answer no. Keep the sale and ask the CRA how to report the work.
- If I improved an older building, I checked Guide T4036 for costs I may have to split between classes.`);
  expect(estimate([sold]).checklist).toContainEqual({ field: 'rentalIncome.cca', code: 'RENTAL_SALES', cra: null,
    message: 'Report each sale on Schedule 3 and Form T776. Keep records of how you split the price and costs. If this was your last year renting, mark the final year in Part 1 of Form T776. Check any eligible costs you left out as they may reduce your tax. The CRA pages we checked do not say how to claim a penalty for paying off a mortgage early because of a sale. Ask the CRA before you file. It could lower your tax.' });
});

test('recapture and taxable gain enter the family income used by both benefit estimates', () => {
  // T1 23600 = 30000 rent + 10000 recapture + 10000 taxable gain. No partner or income adjustments.
  const a = estimate([sold], { grossRents: '30000.00' }, { benefits: { stable: true, ccb: 'yes', cgeb: 'yes',
    children: [{ birthYear: 2023, birthMonth: 1, sharedCustody: false, ccb: true, cgeb: true, disabilityTaxCredit: 'none' }] } });
  if (a.benefits?.status !== 'estimate') throw new Error('Expected family benefit estimates');
  for (const form of ['CCB', 'CGEB'] as const) {
    const lines = a.benefits.result.lines.filter(l => l.ref.form === form && l.label === 'Adjusted family net income');
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) expect(line.value).toEqual({ kind: 'money', amount: 5000000 });
  }
});

test('a chosen claim in a class with sales respects both the class and combined income limits', () => {
  // UCC 1000 minus net sale 500, no additions. Class 8 limit 20% of 500 = 100.
  const item = { ...sold, class: '8', openingUcc: '1000.00', hasPropertyAtYearEnd: true, dispositions: [machine] };
  const chosen = { ...item, claim: '100.00' };
  const part = 'Area A, Class 8';
  const ref = (id: string) => from(id, part);
  const a = estimate([chosen], { grossRents: '100.00' });
  check(a.result, part)('21', 10000, 'Available CCA for the year',
    'Chosen claim. Class limit is column 19 times 20%, rounded to cents, up to column 7 ($100.00 maximum)',
    ref('19'), rate('businessCcaRate8'), ref('7'), left, input(row + '.claim'), conditions, from('5'));
  expect(a.t1('12600')).toBe(0);
  expect(estimate([{ ...item, claim: '99.99' }], { grossRents: '100.00' }).t1('12600')).toBe(1);
  invalid([{ ...item, claim: '100.01' }], row + '.claim');
  invalid([chosen], row + '.claim', { grossRents: '99.99' });
  expect(estimate([item], { grossRents: '99.99' }).amount('9936')).toBe(9999);
});

test('a rental gain offset by other losses still needs a safe T691 row 6', () => {
  // One taxable cent disappears on Schedule 3 against a two-cent share loss, but note 3 still counts it.
  const rental = soldAt('100000.02', {}, { openingUcc: '100000.00' });
  const ans = run([rental], { grossRents: max }, { capitalGains: { meetsConditions: true,
    dispositions: [{ type: 'shares', proceeds: z, adjustedCostBase: '0.02', outlaysAndExpenses: z }] } });
  expect(ans).toEqual({ status: 'invalid', problems: [{ field: 'rentalIncome',
    message: 'Rental income and gains make the minimum tax total too large. Check your entries.' }] });
});
