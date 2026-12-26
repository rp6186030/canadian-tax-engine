// Invented amounts, T2042 E (25) pp. 2, 3, 5, 6, 8 and 9. T4002 chapter 4 and rate chart.
import { expectNegativeBasic } from './minimum-tax-assertions';
import { expect, test } from 'vitest';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { checkInput } from '../../engine/input/check-input';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { farmCcaConditionsQuestion, farmCcaHelp } from '../../engine/input/sections/farmCca';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt } from '../../engine/result';
import { calculateReturn } from '../../engine/return';
import { rates } from './federal/helpers';

const files = { federal: rates, saskatchewan: parseRateFile(saskatchewan) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(k => [k, false]));
const z = '0.00';
const max = '90071992547409.91';
const farm = { agriPrograms: false, method: 'cash', income: { 9371: '5000.00' }, expenses: {}, inventory: null,
  homeOffice: null, meetsConditions: true };
type Fields = Record<string, unknown>;
const entries = (farmCca: unknown, changes: Fields = {}) => ({ ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6,
  maritalStatus: 'single', hasDependants: false, residentOfSaskatchewanAllYear: true, questions, farming: farm, farmCca, ...changes });
const sale = (proceeds: string, capitalCost = '200.00', sellingExpenses = z) => ({ proceeds, capitalCost, sellingExpenses });
const item = (number = '10', changes: Fields = {}) => ({ class: number, openingUcc: '100.00', additions: z,
  dispositions: [], hasPropertyAtYearEnd: true, claim: null, ...changes });
const group = (classes: unknown[], days = 365, meetsConditions = true) => ({ classes, days, meetsConditions });
const run = (entry: unknown, changes?: Fields) => calculateReturn(entries(entry, changes), files);
function estimate(entry: unknown, changes?: Fields) {
  const a = run(entry, changes);
  if (a.status !== 'estimate') throw new Error(JSON.stringify(a));
  const amount = (line: string, part?: string) => moneyAt(a.result, part ? { form: 'T2042', part, line } : { form: 'T2042', line });
  return { ...a, amount, t1: (line: string) => moneyAt(a.result, { form: 'T1', line }),
    cols: (n: string, ...lines: string[]) => lines.map(l => amount(l, 'Area A, Class ' + n)),
    note: (code: string) => a.checklist.find(n => n.code === code)?.message };
}

test.each([
  ['6', 5500, 1650], ['8', 5500, 3300], ['10', 5500, 4950], ['12', 0, 11000], ['16', 5500, 6600], ['50', 9000, 11000],
] as const)('new or eligible used property in Class %s', (number, adjustment, claim) => {
  // $110 × 1/2, 0 or 9/11. Multiply the increased base by 10%, 20%, 30%, 100%, 40% or 55%.
  const a = estimate(group([item(number, { openingUcc: z, additions: '110.00' })]));
  expect(a.cols(number, '3', '7', '10', '12', '13', '17', '18', '19', '21', '22'))
    .toEqual([11000, 11000, 11000, 11000, 11000, adjustment, 0, 11000 + adjustment, claim, 11000 - claim]);
  expect(a.amount('9936')).toBe(claim);
  expect(a.result.lines.filter(r => r.ref.part === 'Area A, Class ' + number).map(r => r.ref.line))
    .toEqual(['3', '7', '10', '12', '13', '17', '18', '19', '21', '22']);
});

test.each([
  ['99.99', 10001, 1, 3001], ['100.00', 10000, 0, 3000], ['100.01', 9999, 0, 3000],
] as const)('proceeds %s just below, at or above purchases', (proceeds, balance, extra, claim) => {
  // 7 = 100 + 100 - proceeds. 14 = 5 - 100 + 100. 16 = 14. 17 = half the positive difference
  // rounded ($0.005 → $0.01). 18 = max(0, 100 - 100 - proceeds)/2. 21 = 30% of 7 + 17.
  const a = estimate(group([item('10', { additions: '100.00', dispositions: [sale(proceeds)] })]));
  expect(a.cols('10', '5', '7', '14', '16', '17', '18', '19', '21', '22'))
    .toEqual([20000 - balance, balance, 20000 - balance, 20000 - balance, extra, 0, balance + extra, claim, balance - claim]);
});

test('two trade-ins, including selling expenses, keep the full new price and the allowance separate', () => {
  // $60k opening + $90k purchase - ($10k + $21k - $1k) = $120k.
  // Add half of $60k net purchases. $150k × 30% = $45k. UCC $75k.
  const a = estimate(group([item('10', { openingUcc: '60000.00', additions: '90000.00',
    dispositions: [sale('10000.00', '30000.00'), sale('21000.00', '20000.00', '1000.00')] })]),
  { farming: { ...farm, income: { 9371: '50000.00' } } });
  expect(a.cols('10', '3', '5', '7', '14', '16', '17', '18', '19', '21', '22'))
    .toEqual([9000000, 3000000, 12000000, 3000000, 3000000, 3000000, 0, 15000000, 4500000, 7500000]);
  expect([a.amount('9925', 'Area B'), a.amount('9926', 'Area D'), a.t1('14100')]).toEqual([9000000, 3000000, 500000]);
});

test('recapture even with items left, terminal loss only when empty, neither affected by choosing zero', () => {
  // Sale of $100.01 against $100 recaptures one cent. At $99.99 the last cent is deductible only if empty.
  for (const hasPropertyAtYearEnd of [false, true]) for (const claim of [null, z]) {
    for (const [price, net, ucc] of [['99.99', hasPropertyAtYearEnd ? 0 : -1, hasPropertyAtYearEnd ? 1 : 0],
      ['100.00', 0, 0], ['100.01', 1, 0]] as const) {
      const a = estimate(group([item('10', { dispositions: [sale(price)], hasPropertyAtYearEnd, claim })]));
      expect(a.cols('10', '21', '22')).toEqual([0, ucc]);
      expect(a.t1('14100')).toBe(500000 + net);
    }
  }
  // A fully written-off machine sold for $50 brings back all $50 even with no other farm amounts.
  const only = estimate(group([item('8', { openingUcc: z, dispositions: [sale('50.00')], claim: z })]), { farming: { ...farm, income: {} } });
  expect([only.amount('9600'), only.t1('14099'), only.t1('14100')]).toEqual([5000, 5000, 5000]);
  // A scrapped machine closes the $100 pool. The zero disposal must still reach Area D.
  const scrap = estimate(group([item('8', { dispositions: [sale(z)], hasPropertyAtYearEnd: false })]));
  expect([scrap.amount('9926', 'Area D'), scrap.amount('9790'), scrap.t1('14100')]).toEqual([0, 10000, 490000]);
});

test('T2042 9600, 9790 and 9936 reach CPP, the balance and a refund exactly once', () => {
  // $5,000 + ($10 + $50 recapture) - ($40 + $20 terminal) - $500 Class 8 = $4,500.
  // S8 Part 4: ($4,500 - $3,500) × (9.9% + 2%) = $119. No income tax. T1 47600 $150 leaves $31.
  const entry = group([item('10', { dispositions: [sale('150.00')] }),
    item('16', { dispositions: [sale('80.00')], hasPropertyAtYearEnd: false }), item('8', { openingUcc: '2500.00' })]);
  const farming = { ...farm, income: { ...farm.income, 9600: '10.00' }, expenses: { 9790: '40.00' } };
  const a = estimate(entry, { farming });
  expect([a.amount('9600'), a.amount('9790'), a.amount('9936'), a.t1('14099'), a.t1('14100'), a.t1('27'), a.t1('42100')])
    .toEqual([6000, 6000, 50000, 506000, 450000, 450000, 11900]);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 11900 });
  expect(estimate(entry, { farming, taxInstalments: '150.00' }).outcome).toEqual({ kind: 'refund', amount: 3100 });
});

test('T691 only sees net farm profit, and negative basic federal tax stops the estimate', () => {
  // 5000 - 500 = 4500, less $69.50 CPP deduction. Interest minus expenses leaves row 1 at zero.
  // Row 97 = (half of (22100 + 69.50) - 177882) × 20.5%. Row 98 = half of round(16178.50 × 14.5%) = 1172.94.
  const entry = group([item('8', { openingUcc: '2500.00' })]);
  const changes = (noSlip: string, interestExpenses: string) => ({ otherInterest: { noSlip, creditedNotReceived: z, onTaxRefund: z },
    investmentExpenses: { carryingCharges: z, interestExpenses, otherExpenses: z, meetsConditions: true } });
  const draft = createDraft(2025);
  draft.lines.push(...estimate(entry, changes('362707.36', '367137.86')).result.lines);
  expect(checkMinimumTax(draft, rates, false).part1).toMatchObject({ 1: 0, 5: 0, 7: 0, 8: 0, 41: 0, 57: 6950, 97: 117294, 98: 117294, 103: 0 });
  const stop = run(entry, changes('362707.38', '367137.88'));
  expectNegativeBasic(stop);
  expect(stop).not.toHaveProperty('outcome');
});

test('no depreciation or sale leaves the complete estimate unchanged, even with false answers', () => {
  const blank = item('8', { openingUcc: z, hasPropertyAtYearEnd: false, claim: z });
  for (const entry of [group([]), group([blank], 365, false), group([item('8', { claim: z })], 365, false)]) {
    expect(run(entry)).toEqual(run(null));
  }
  const parsed = checkInput(entries(group([blank, item('10')])));
  if (parsed.status !== 'supported' || !parsed.input.farmCca) throw new Error('Expected a farm class');
  expect(farmCcaConditionsQuestion(parsed.input.farmCca)).not.toContain('Class 8');
  expect(farmCcaHelp).toContain('Enter the allowance for the old machine as sale proceeds.');
  expect(run(group([item('10', { openingUcc: max, additions: '0.01' })])))
    .toMatchObject({ status: 'invalid', problems: [{ field: 'farmCca.classes[0]' }] });
});

const first = 'farmCca.classes[0]';
function invalid(entry: unknown, field: string, changes?: Fields, message?: string) {
  const a = run(entry, changes);
  expect(a).toMatchObject({ status: 'invalid', problems: [{ field, ...message ? { message } : {} }] });
  expect(JSON.stringify(a)).not.toContain('private-value');
  expect(a).not.toHaveProperty('outcome');
}

test('bad shapes, amounts, duplicate classes and answers stay private', () => {
  const valid = group([item()]);
  for (const value of [undefined, [], 'private-value', { ...valid, 'private-value': true }]) invalid(value, 'farmCca');
  for (const key of Object.keys(valid)) invalid({ ...valid, [key]: undefined }, 'farmCca.' + key);
  for (const days of [0, -1, 1.5, 366, 'private-value', NaN]) invalid({ ...valid, days }, 'farmCca.days');
  for (const key of Object.keys(item())) invalid(group([{ ...item(), [key]: undefined }]), first + '.' + key);
  for (const key of Object.keys(sale(z))) invalid(group([item('8', { dispositions: [{ ...sale(z), [key]: 'private-value' }] })]),
    first + '.dispositions[0].' + key);
  for (const key of ['openingUcc', 'additions', 'claim']) invalid(group([item('8', { [key]: '-0.01' })]), first + '.' + key);
  invalid(group([item('private-value')]), first + '.class');
  invalid(group([item(), item()]), 'farmCca.classes[1].class');
  invalid(group(Array(9)), 'farmCca.classes');
  invalid(group(Array(1)), first);
  invalid(group([item('8', { dispositions: Array(1) })]), first + '.dispositions[0]');
  invalid(group([item('8', { dispositions: [{ ...sale(z), 'private-value': true }] })]), first + '.dispositions[0]');
  invalid(valid, 'farmCca', { farming: null }, 'Enter your farm details before reporting farm equipment or sales.');
  invalid(group([item('8', { openingUcc: z, claim: '0.01', hasPropertyAtYearEnd: false })]), first + '.claim');
});

test('check the last item against purchases and disposals, including a same-year purchase and sale', () => {
  const left = first + '.hasPropertyAtYearEnd';
  invalid(group([item('10', { openingUcc: z })]), left, {},
    'There is no balance, purchase or sale here. Enter the missing amounts or leave out this class if everything was fully depreciated.');
  for (const changes of [{}, { openingUcc: z, additions: '1.00' }, { additions: '200.01', dispositions: [sale(z)] }]) {
    invalid(group([item('10', { ...changes, hasPropertyAtYearEnd: false })]), left, {},
      'If nothing was left in this class, include every sale, trade-in or scrapped item, even if you got nothing for it. Otherwise answer yes.');
  }
  // $200 cost less $150 proceeds leaves a $50 terminal loss, without any opening UCC.
  const row = item('10', { openingUcc: z, additions: '200.00', dispositions: [sale('150.00')], hasPropertyAtYearEnd: false });
  expect(estimate(group([row])).amount('9790')).toBe(5000);
  expect(run(group([item('10', { openingUcc: z, dispositions: [sale(z, z)], hasPropertyAtYearEnd: false })], 365, false)))
    .toEqual(run(null));
  for (const proceeds of ['99.99', '100.01']) invalid(group([item('10', { hasPropertyAtYearEnd: false,
    dispositions: [sale(proceeds)], claim: '0.01' })]), first + '.claim', {},
  'You cannot claim depreciation in a class with recapture or a terminal loss. Choose zero.');
});

test('each machine is checked before pooling, even with no depreciation claim', () => {
  // Original cost $200. A $201 sale with $1 expenses is exactly at cost.
  for (const price of ['200.99', '201.00']) {
    const a = estimate(group([item('8', { dispositions: [sale(price, '200.00', '1.00')], claim: z })]));
    expect(a.amount('9600')).toBe(price === '200.99' ? 9999 : 10000);
  }
  // One cent over cost still caps 9600 at $100 and adds a cent on Schedule 3.
  const above = estimate(group([item('10', { dispositions: [sale('201.01', '200.00', '1.00')], claim: z })]));
  expect(above.amount('9600')).toBe(10000);
  expect(moneyAt(above.result, { form: 'Schedule 3', line: '13800' })).toBe(1);
  // Costs equal to proceeds are allowed.
  expect(estimate(group([item('8', { dispositions: [sale('1.00', '2.00', '1.00')] })])).amount('9926', 'Area D')).toBe(0);
  for (const [number, s, ok, code, message] of [
    ['8', sale('0.99', '2.00', '1.00'), true, 'FARM_SALE_COSTS', 'Selling costs exceed what you received. Ask the CRA how to report the costs and the sale on Form T2042.'],
    ['6', sale('10.00'), true, 'FARM_BUILDING_SALE', 'Enter each building or structure separately with its class, year, farm land sale and qualification. For Class 8, say which kind of structure you sold. If unsure, check the class and costs with the CRA.'],
    ['16', sale(z), false, 'FARM_CCA_CONDITIONS', 'Check the class, costs and sales with the CRA. You can leave out a class if you disposed of nothing in it. A sale or trade-in still needs to be reported even if you claim no depreciation.'],
  ] as const) {
    const a = run(group([item(number, { claim: z, dispositions: [sale(z), s] })], 365, ok));
    expect(a).toMatchObject({ status: 'unsupported', reasons: [{ code, message }] });
    expect(a).not.toHaveProperty('result');
    expect(a).not.toHaveProperty('outcome');
  }
  expect(run(group([item()], 365, false))).toMatchObject({ status: 'unsupported', reasons: [{ code: 'FARM_CCA_CONDITIONS' }] });
});

test('short periods, chosen claims and limits down to one cent', () => {
  // Class 10: $365 opening × 30% × days/365. A day gives 30 cents, 214 days $64.20.
  for (const [days, limit, over, expected] of [[1, '0.30', '0.31', 30], [214, '64.20', '64.21', 6420],
    [365, '109.50', '109.51', 10950]] as const) {
    const choose = (claim: string | null) => group([item('10', { openingUcc: '365.00', claim })], days);
    for (const claim of [null, limit]) expect(estimate(choose(claim)).amount('9936')).toBe(expected);
    expect(estimate(choose('0.29')).cols('10', '21', '22')).toEqual([29, 36471]);
    invalid(choose(over), first + '.claim');
  }
  // 19 = 1 cent + half a cent rounded up. 55% of two cents cannot claim more than one cent.
  expect(estimate(group([item('50', { openingUcc: z, additions: '0.01' })])).cols('50', '19', '21', '22')).toEqual([2, 1, 0]);
});

test('a lower claim or a cash inventory adjustment can avoid the farm loss stop', () => {
  // 20% of $25,000.05 = $5,000.01 against $5,000 receipts.
  const choose = (claim: string | null) => group([item('8', { openingUcc: '25000.05', claim })]);
  invalid(choose(null), 'farming.inventory');
  const stock = (v: string) => ({ farming: { ...farm, inventory: { purchasedValue: v, fairMarketValue: v, optional: z } } });
  const a = run(choose(null), stock(z));
  expect(a).toMatchObject({ status: 'unsupported', reasons: [{ code: 'FARM_LOSS',
    message: 'A farm loss remains after inventory adjustments. How much you can deduct depends on whether farming was your main source of income. Check Chapter 5 of Guide T4002 or ask the CRA before claiming the loss. https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-8.html You can also choose a smaller depreciation claim or zero.' }] });
  expect(estimate(choose(null), stock('0.01')).amount('9942')).toBe(1);
  expect(estimate(choose('5000.00')).t1('14100')).toBe(0);
  expect(estimate(choose('4999.99')).t1('14100')).toBe(1);
  expect(estimate(choose(z)).t1('14100')).toBe(500000);
});

test('overflow in purchases, enhanced base, sales, recapture, terminal losses and total income gives a field error', () => {
  // Largest safe cents plus one. No aggregate is narrowed to a number before checking it.
  const big = sale(max, max);
  const cent = sale('0.01');
  const dispose = (number: string, s: ReturnType<typeof sale>) => item(number, { openingUcc: z, dispositions: [s] });
  invalid(group([item('10', { openingUcc: z, additions: max })]), first);
  invalid(group([item('8', { dispositions: [big, cent] })]), first + '.dispositions');
  invalid(group([dispose('10', big), dispose('8', cent)]), 'farmCca.classes');
  invalid(group([dispose('10', big)]), 'farming.income.9600', { farming: { ...farm, income: { 9600: '0.01' } } });
  invalid(group([item('8', { openingUcc: max, hasPropertyAtYearEnd: false, dispositions: [sale(z)] })]),
    'farming.expenses.9790', { farming: { ...farm, expenses: { 9790: '0.01' } } });
  invalid(group([dispose('10', cent)]), 'farming.income', { farming: { ...farm, income: { 9371: max } } });
  invalid(group([dispose('10', big)]), 'farming', { farming: { ...farm, income: {} },
    otherInterest: { noSlip: '0.01', creditedNotReceived: z, onTaxRefund: z } });
  invalid(group([item('12', { openingUcc: z, additions: max, claim: z }), item('10', { additions: '0.01', claim: z })]), 'farmCca.classes');
  invalid(group([item('12', { openingUcc: max }), item('10')]), 'farmCca.classes');
});

const businessCca = group([{ class: '8', openingUcc: z, additions: '100.00', claim: null }]);
const vehicle = { businessKm: '1', totalKm: '2', fuel: z, insurance: z, licence: z, maintenance: z, electricity: z,
  other: z, interest: null, lease: null, parking: z, supplementaryInsurance: z, meetsConditions: true,
  cca: { class: '10.1', passenger: true, cost: z, costBeforeTax: z, openingUcc: '4000.00', days: 365, claim: null } };
test('use one year and one claim per class, including Class 10 vehicles', () => {
  const x = group([item()]);
  invalid(x, first + '.class', { businessVehicle: { ...vehicle, cca: { ...vehicle.cca, class: '10' } } },
    'This class also appears under vehicle depreciation. If you used everything in it only for the farm, enter it all here and remove the vehicle depreciation. You can keep the vehicle’s running costs. If you used any of it personally and disposed of nothing in it, remove the class from both places. If you used any of it personally and disposed of something, ask the CRA how to report it.');
  invalid(group([item('8')]), first + '.class', { businessCca },
    'This class also appears under equipment depreciation. If you used everything in it only for the farm, enter it all here and remove it there. If you used any of it personally and disposed of nothing in it, enter the farm share of the whole class there and remove it here. If you used any of it personally and disposed of something, ask the CRA how to report it.');
  for (const changes of [{ businessVehicle: vehicle }, { businessCca }]) {
    invalid(group([item()], 364), 'farmCca.days', changes, 'Use the same farm year for every depreciation claim.');
  }
  // Tractor $100 opening × 30%, equipment $100 × 1.5 × 20%, car $4,000 × 30% at 1/2 farm use.
  // $1,260 total less $600 personal. $5,000 - $660 leaves $4,340 for home costs.
  const homeOffice = { heat: '4400.00', electricity: z, insurance: z, maintenance: z, mortgageInterest: z, propertyTaxes: z,
    other: z, personalPart: z, carriedForward: z };
  const a = estimate(x, { businessVehicle: vehicle, businessCca, farming: { ...farm, homeOffice } });
  expect([a.amount('ii', 'Area A'), a.amount('9936'), a.amount('9945'), a.amount('7O'), a.t1('14100')])
    .toEqual([126000, 66000, 434000, 6000, 0]);
  expect(a.result.lines.filter(r => r.ref.form === 'T2042' && r.ref.line === '9936')).toHaveLength(1);
  expect(a.note('FARM_OMISSIONS')).toBe('Check for vehicle costs or depreciation you left out, including any whole classes you skipped. Eligible claims may reduce tax or CPP. Check the Saskatchewan farm and small business capital gains tax credit and the final return of fuel charge proceeds to farmers credit on line 47556. This estimate leaves both out. A fuel charge credit you claim also counts as income.');
  const carry = 'Keep column 22 for next year. Claiming less depreciation than allowed may mean paying more tax or CPP now and leaves more to claim later.';
  expect(a.note('FARM_CCA_BALANCES')).toBe(carry);
  const sold = carry + ' List each item on Schedule 3 with its description and the year you acquired it. If part of the price is still unpaid, check whether a reserve could defer tax on a gain.';
  // Area A column 7: $100 less net proceeds. Ordinary 9600 income cannot trigger the recapture note.
  for (const [proceeds, hasPropertyAtYearEnd] of [[z, true], ['99.99', false], ['100.00', false]] as const) {
    const entry = group([item('8', { dispositions: [sale(proceeds)], hasPropertyAtYearEnd })]);
    expect(estimate(entry, { farming: { ...farm, income: { ...farm.income, 9600: '15.00' } } }).note('FARM_CCA_BALANCES')).toBe(sold);
  }
  for (const hasPropertyAtYearEnd of [false, true]) {
    const entry = group([item('8', { dispositions: [sale('100.01')], hasPropertyAtYearEnd, claim: z })]);
    expect(estimate(entry).note('FARM_CCA_BALANCES')).toBe(sold + ' Check whether you can defer any recapture for replacement property.');
  }
});

const ref = (part: string, line: string) => ({ form: 'T2042', line, ...part ? { part } : {} });
const from = (part: string, line: string) => ({ kind: 'line', ref: ref(part, line) });
const field = (name: string) => ({ kind: 'input', name });
const rate = (id: string) => ({ kind: 'rate', year: 2025, jurisdiction: 'federal', id });
const row = (part: string, line: string, amount: number, label: string, working: string, ...basis: unknown[]) =>
  ({ ref: ref(part, line), label, value: { kind: 'money', amount }, working, basis });
const condition = field('farmCca.meetsConditions');
const source = (key: string) => field(first + '.' + key);
const A = 'Area A, Class 10';
const D = 'Area D, Class 10';
const col = (line: string) => from(A, line);
const costLabel = 'Cost of additions in the year (see Areas B and C below)';
const factorLabel = 'UCC adjustment for current-year additions of RIIPs and ZEVs acquired after 2024';
const halfWorking = 'Column 10 minus columns 11, 12 and 5, not below zero, then multiply by 50%. All additions qualify as RIIPs';

test('Area D and every continuing Area A column with a sale and a purchase, including the chosen claim', () => {
  // $100 + $50 - ($21 - $1) = $130. Extra $15. $145 × 30% = $43.50. Choose $40.
  const a = estimate(group([item('10', { additions: '50.00', dispositions: [sale('21.00', '80.00', '1.00')], claim: '40.00' })]));
  const lines = a.result.lines.filter(r => r.ref.form === 'T2042' && (r.ref.part || r.ref.line === '9936'));
  expect(lines).toEqual([
    row(A, '2', 10000, 'Undepreciated capital cost (UCC) at the start of the year', 'Adjusted closing balance from 2024', source('class'), source('openingUcc')),
    row(A, '3', 5000, costLabel, 'Business part from Area B, column 5', source('class'), source('additions')),
    row(D, '3', 2000, 'Proceeds of disposition (should not be more than the capital cost)',
      'Add the lesser of capital cost and proceeds less selling expenses for each item', source('class'), condition,
      source('dispositions[0].capitalCost'), source('dispositions[0].proceeds'), source('dispositions[0].sellingExpenses')),
    row(D, '5', 2000, 'Business part (column 3 minus column 4)', 'Column 3. No personal use', from(D, '3'), condition),
    row(A, '5', 2000, 'Proceeds of dispositions in the year (see Areas D and E below)', 'Business part from Area D, column 5', from(D, '5')),
    row(A, '7', 13000, 'UCC after additions and dispositions', 'Opening balance plus purchases minus proceeds', col('2'), col('3'), col('5')),
    row(A, '10', 5000, 'Cost of remaining additions after immediate expensing', 'Column 3. No immediate expensing', col('3')),
    row(A, '12', 5000, 'Cost of remaining additions from column 10 that are RIIPs or ZEVs acquired after 2024', 'All additions qualify as RIIPs', col('10'), condition),
    row(A, '13', 13000, 'Remaining UCC after immediate expensing', 'Column 7. No immediate expensing', col('7')),
    row(A, '14', 2000, 'Proceeds of dispositions available to reduce additions of AIIPs, RIIPs and ZEVs',
      'Column 5 minus column 10 plus column 12, not below zero. Column 11 is blank', col('5'), col('10'), col('12')),
    row(A, '16', 2000, 'Proceeds of dispositions available to reduce additions of RIIPs and ZEVs acquired after 2024',
      'Column 14 minus blank column 11, not below zero', col('14')),
    row(A, '17', 1500, factorLabel, 'Column 12 minus column 16, not below zero, times 50%, rounded to cents', col('12'), col('16'), rate('farmCcaFactor')),
    row(A, '18', 0, 'Adjustment for current-year additions subject to the half-year rule', halfWorking, col('10'), col('12'), col('5'), rate('farmCcaHalfYear')),
    row(A, '19', 14500, 'Base amount for CCA', 'Column 13 plus column 17 minus column 18', col('13'), col('17'), col('18')),
    row(A, '21', 4000, 'CCA for the year', 'Chosen claim. Limit is column 19 times 30% times 365/365, rounded once to cents, up to column 7 ($43.50 maximum)',
      col('19'), rate('businessCcaRateVehicle'), field('farmCca.days'), rate('businessCcaYearDays'), col('7'), source('claim'), condition, source('hasPropertyAtYearEnd')),
    row(A, '22', 9000, 'UCC at the end of the year', '$130.00 minus $40.00', col('7'), col('21')),
    row('Area D', '9926', 2000, 'Total equipment dispositions in the year: Total of column 5', '$20.00', from(D, '5')),
    row('Area B', '9925', 5000, 'Total equipment additions in the year: Total of column 5', '$50.00', col('3')),
    row('Area A', 'ii', 4000, 'Total CCA claim for the year: Total of column 21', '$40.00', col('21')),
    row('', '9936', 4000, 'Capital cost allowance (CCA)', 'Area A amount ii. Personal use and business-use-of-home CCA are already excluded', from('Area A', 'ii'), condition),
  ]);
});

test('Area C is separate from equipment. Check the maximum, no sale and the 9/11 and zero factors', () => {
  // $100 grain building → 10% of 150. $110 computer less $11 disposal gives $99 × 9/11 = $81.
  const building = 'Area A, Class 6';
  const computer = 'Area A, Class 50';
  const tool = 'Area A, Class 12';
  const a = estimate(group([item('6', { openingUcc: z, additions: '100.00' }),
    item('50', { additions: '110.00', dispositions: [sale('11.00')] }), item('12', { additions: '10.00' })]));
  expect(a.amount('9925', 'Area B')).toBe(12000);
  // Keep the no-sale worksheet in its original order, with 9927 immediately after the Class 6 cost.
  const cost = a.result.lines.findIndex(({ ref }) => ref.part === building && ref.line === '3');
  expect(a.result.lines[cost + 1]?.ref).toEqual({ form: 'T2042', part: 'Area C', line: '9927' });
  expect(a.result.lines).toEqual(expect.arrayContaining([
    row(building, '3', 10000, costLabel, 'Business part from Area C, column 5', source('class'), source('additions')),
    row('Area C', '9927', 10000, 'Total building additions in the year: Total of column 5', '$100.00', from(building, '3')),
    row(building, '7', 10000, 'UCC after additions and dispositions', 'Opening balance plus purchases. No dispositions', from(building, '3')),
    row(building, '17', 5000, factorLabel, 'Column 12 times 50%, rounded to cents', from(building, '12'), rate('farmCcaFactor')),
    row(building, '18', 0, 'Adjustment for current-year additions subject to the half-year rule', halfWorking,
      from(building, '10'), from(building, '12'), rate('farmCcaHalfYear')),
    row(building, '21', 1500, 'CCA for the year', 'Maximum claimed. Limit is column 19 times 10% times 365/365, rounded once to cents, up to column 7 ($15.00 maximum)',
      from(building, '19'), rate('rentalCcaRate6'), field('farmCca.days'), rate('businessCcaYearDays'), from(building, '7'), source('claim'), condition, source('hasPropertyAtYearEnd')),
    row(computer, '17', 8100, factorLabel, 'Column 12 minus column 16, not below zero, times 9/11, rounded to cents',
      from(computer, '12'), from(computer, '16'), rate('businessCcaFactor50Numerator'), rate('businessCcaFactor50Denominator')),
    row(tool, '17', 0, factorLabel, 'Column 12 times 0%, rounded to cents', from(tool, '12'), rate('businessCcaFactor12')),
  ]));
});

test('note 3 ends depreciation and combines recapture and terminal losses with other amounts once', () => {
  // $100 opening and a $120 sale recapture $20, while an $80 last sale leaves a $20 terminal loss.
  const b = 'Area A, Class 8';
  const left = field('farmCca.classes[1].hasPropertyAtYearEnd');
  for (const other of [false, true]) {
    const a = estimate(group([item('10', { dispositions: [sale('120.00')] }),
      item('8', { dispositions: [sale('80.00')], hasPropertyAtYearEnd: false })]),
    other ? { farming: { ...farm, income: { ...farm.income, 9600: '5.00' }, expenses: { 9790: '5.00' } } } : {});
    const suffix = other ? ' plus the other amount entered' : '';
    const total = other ? 2500 : 2000;
    const recapture = 'Recapture on line 9600';
    const loss = 'No property left. Terminal loss on line 9790';
    expect(a.result.lines).toEqual(expect.arrayContaining([
      row(A, '21', 0, 'CCA for the year', recapture, col('7')),
      row(A, '22', 0, 'UCC at the end of the year', recapture, col('7')),
      row(b, '21', 0, 'CCA for the year', loss, from(b, '7'), left),
      row(b, '22', 0, 'UCC at the end of the year', loss, from(b, '7'), left),
      row('', '9600', total, 'Other income (specify):', 'Recapture from negative amounts in Area A column 7' + suffix,
        ...other ? [field('farming.income.9600')] : [], col('7')),
      row('', '9790', total, 'Total other expenses (see column 7 of Area A on page 5)',
        'Terminal losses from positive amounts in Area A column 7 with no property left' + suffix,
        ...other ? [field('farming.expenses.9790')] : [], from(b, '7'), left),
    ]));
    expect(a.result.lines.filter(r => r.ref.part === A).map(r => r.ref.line)).toEqual(['2', '5', '7', '21', '22']);
  }
});

test('farm guidance before entry distinguishes trade-ins, taxes, grants and skipped classes', () => {
  expect(farmCcaHelp).toBe(`Use one row per class. If you claimed depreciation before, use the class numbers on your 2024 Form T2042 or T1175. Include all purchases and disposals in that class, even if you claim zero depreciation.
Class 6 includes frame buildings such as wood-frame barns, as well as log, stucco on frame, galvanized iron or corrugated metal buildings. Include only buildings used to earn farm income. It also includes wood or galvanized steel grain bins, fences and dugouts. Check the CRA class chart for portable buildings, fruit and vegetable storage and greenhouses. Leave out land and your home. Silos are Class 8.
Class 8 includes drawn combines, drawn balers, drawn swathers, seed drills, cultivators, plows, sprayers, grain loaders, grain dryers and ordinary tools costing $500.00 or more each.
Class 10 includes tractors, self-propelled combines, self-propelled balers and swathers, trailers and ordinary farm trucks. Check Class 16 for freight trucks rated above 11788 kg. Class 10.1 is a separate class for costlier passenger vehicles, including some pickups. Those go in the vehicle section.
Class 12 includes ordinary tools costing less than $500.00 each and purchased software other than operating systems. Leave out subscriptions and tools already on line 9820.
Class 16 here covers freight trucks rated above 11788 kg and acquired after December 6, 1991.
Class 50 includes general-purpose computers and their operating systems. Leave out network equipment and equipment used mainly to control machinery or communications.
For Classes 8, 12 and 50, use this section if you used everything in the class only for the farm.
The opening balance is in Area A, column 19 of your 2024 form. If you cannot find it, ask whoever prepared your return. Enter zero only if that form shows zero, the class was fully depreciated or you owned nothing in it before 2025.
If you owned something in the class before 2025 but never claimed depreciation on it, do not enter zero. If you disposed of nothing in the class, you can leave it out. Otherwise enter the total cost of everything you owned in it at the start of 2025, after subtracting sales taxes you recovered, rebates and grants. Do this only if you never deducted that cost as an expense, used everything in the class only for the farm since you bought it and got rid of nothing in the class before 2025. If not, ask the CRA for the opening balance.
When deciding whether anything was left at year-end, count everything you still owned in the class. Include fully depreciated items and any truck or pickup in that class that you entered only for running costs.
For cost, include delivery, installation and sales taxes paid, including PST. Subtract GST/HST claimed back and any grants, subsidies or rebates for the purchase. If you built something, leave out the value of your own labour.
For a trade-in, enter the full cost of the new machine before the trade-in. Enter the allowance for the old machine as sale proceeds. Enter selling costs separately.
Use the full selling price before fees or loan payments, including any amount due later. Leave out any GST/HST or PST you charged the buyer. A sale above cost after fees can give both a capital gain and recapture. Enter the sale only here.
For a scrapped machine, enter its original capital cost and zero proceeds if you got nothing.
Leave recapture and terminal losses out of your entries. BrightTax adds them on lines 9600 and 9790 of T2042 or lines 9575 and 9896 of T1163.
Leave out land, quota and property under the old Part XVII rules for purchases before 1972.
Leave out a whole class here if you used anything in it personally, bought something in it in 2025 from a relative, a connected business or anyone else you did not deal with at arm's length, or bought something in it before 2025 that was first ready to use in 2025. If you used Class 8, 12 or 50 items personally and disposed of nothing in the class, you can enter the farm share of the whole class under equipment depreciation instead.
You can leave out a class only if you disposed of nothing in it. If you sold something outside these rules or are unsure about a sale, answer yes to the self-employment exceptions and ask the CRA.`);
});

test('always confirm the opening balance and check empty classes only when marked empty', () => {
  const ask = (rows: Fields[], days = 365) => {
    const parsed = checkInput(entries(group(rows, days)));
    if (parsed.status !== 'supported' || !parsed.input.farmCca) throw new Error('Expected a farm class');
    return farmCcaConditionsQuestion(parsed.input.farmCca);
  };
  const common = `Are these statements true for the farm classes you entered? Answer no if any is false or you are unsure.
- I included every item in each class I entered. These items were only for my farm business. I did not also claim them under vehicle or equipment depreciation, home costs or other expenses.
- I checked each class in Guide T4002. These entries include no passenger vehicles, zero-emission vehicles or zero-emission machinery. I did not choose a separate class for any item.`;
  const full = '- My farm ran from January 1 to December 31, 2025.';
  const short = '- My farm started or stopped in 2025. I counted every day it ran, including the first and last, regardless of when I bought equipment.';
  const opening = '- Any opening balance above zero comes from Area A, column 19 of my 2024 Form T2042 or T1175 or from the CRA, unless I never claimed depreciation on the class. In that case it is the total cost of everything I owned in it at the start of 2025, after subtracting recovered sales taxes, rebates and grants. I never deducted that cost as an expense, I used everything in the class only for the farm since I bought it, and I got rid of nothing in the class before 2025. I entered zero only if that form shows zero, the class was fully depreciated or I owned nothing in it before 2025.';
  const credit = '- I subtracted any investment tax credit for these items claimed or refunded in 2024 or carried back from 2024.';
  const empty = '- I owned nothing else at year-end in any class I marked as empty. I counted fully depreciated items and any truck or pickup in that class that I entered only for running costs.';
  const purchases = `- I bought or built each addition in 2025. Used items count. Each one was ready for farm use by the end of my farm year. I left out the value of my own labour.
- For anything I bought, I dealt at arm's length with each seller. We were unrelated for tax purposes and each acted independently. No transfer postponed tax. As far as I know, neither I nor anyone I did not deal with at arm's length owned or acquired any of these purchases before. I counted a relative, business or partnership only if we did not deal at arm's length.`;
  const sales = `- I entered every item I sold, traded in or scrapped in these classes, even if I got nothing. I used its capital cost before depreciation.
- For each item I sold, traded in or scrapped, the year I acquired it was 1972 or later. I use the same cost before depreciation to work out any gain on Schedule 3.
- I sold or transferred nothing to my spouse or common-law partner, to a trust for either of us, or to a corporation, partnership or trust that either of us controls. If I sold to another relative, a connected business or anyone else I did not deal with at arm's length, I charged at least what the item was worth on the open market.
- For each sale I entered the full price before fees or loan payments, including any amount due after 2025. I left out any GST/HST or PST I charged the buyer. I counted selling costs only once.
- For any trade-in, I used the dealer allowance for the old item and the full cost of the new one. The allowance was about what the old item was worth.
- None of these sales included land, a building, quota or goodwill.
- None of these disposals involved a gift, insurance payment, foreclosure or repossession.
- I used no special rules for transferring or replacing property. I am not putting off any gain or recapture, including through a reserve for unpaid amounts.
- I left the prices, selling costs, gains, recapture and terminal losses out of my other income and expense entries.`;
  expect(ask([item()])).toBe([common, full, opening, credit].join('\n'));
  expect(ask([item('6', { openingUcc: z, additions: '50.00' })], 1)).toBe([common, short, opening, purchases].join('\n'));
  expect(ask([item('10', { dispositions: [sale(z)] })])).toBe([common, full, opening, credit, sales].join('\n'));
  expect(ask([item('8', { openingUcc: z, hasPropertyAtYearEnd: false }), item()])).toBe([common, full, opening, credit].join('\n'));
  expect(ask([item('6'), item('8'), item('10', { dispositions: [sale(z)], hasPropertyAtYearEnd: false }),
    item('12', { additions: '50.00' }), item('16'), item('50')]))
    .toBe([common, full, opening, credit, empty, purchases, sales].join('\n'));
});

test('a rental loss can use the remaining profit, with a smaller farm claim suggested if it falls short', () => {
  // T1 page 4, 22200 also reduces 23400. From Schedule 8 Part 4 the CPP deduction is
  // ($4,500 - $3,500) × (9.9% / 2 + 2%) = $69.50. Room = $5,000 - $500 - $69.50 = $4,430.50.
  const rent = (repairs: string) => ({ rentalIncome: { grossRents: '100.00', otherIncome: z, personalPortion: z, meetsConditions: true,
    expenses: { advertising: z, insurance: z, interestAndBankCharges: z, office: z, professionalFees: z, management: z,
      repairs, salaries: z, propertyTaxes: z, travel: z, utilities: z, other: z } } });
  const entry = group([item('8', { openingUcc: '2500.00' })]);
  const a = estimate(entry, rent('4530.50'));
  expect([a.t1('15000'), a.t1('22200'), a.t1('23400')]).toEqual([6950, 6950, 0]);
  expect(a.note('RENTAL_NO_CCA')).toBe('This estimate leaves out rental CCA. You cannot use CCA to create or increase a rental loss.');
  for (const repairs of ['4530.51', '4600.00', '4600.01']) expect(run(entry, rent(repairs))).toMatchObject({ status: 'unsupported', reasons: [{ code: 'RENTAL_LOSS_CARRY',
    message: 'Your rental loss leaves total income below zero or may create a non-capital loss to carry to another year. BrightTax cannot calculate this. Check Form T1A. You can claim less CCA on farm property or choose zero. This may leave more income to cover the loss.' }] });
});

test('no sale has a separate column 19 explanation and the computer factor still comes from note 8', () => {
  // Opening only, $100. Class 50 first-year bonus $110 × 9/11 = $90.
  const b = 'Area A, Class 50';
  const a = estimate(group([item(), item('50', { openingUcc: z, additions: '110.00' })]));
  expect(a.result.lines).toContainEqual(row(A, '19', 10000, 'Base amount for CCA', 'Column 13. No additions', col('13')));
  expect(a.result.lines).toContainEqual(row(b, '17', 9000, factorLabel, 'Column 12 times 9/11, rounded to cents', from(b, '12'),
    rate('businessCcaFactor50Numerator'), rate('businessCcaFactor50Denominator')));
});

test('an unclaimed tractor and a fully depreciated pickup still count in Class 10', () => {
  // T4002, column 7. With no prior claim, $50,000 cost less $30,000 proceeds leaves
  // $20,000 on 9790 when the tractor was the last item. No recapture goes to 9600.
  const farming = { ...farm, income: { 9371: '70000.00' } };
  const sold = (openingUcc: string, hasPropertyAtYearEnd: boolean) => group([item('10', {
    openingUcc, dispositions: [sale('30000.00', '50000.00')], hasPropertyAtYearEnd,
  })]);
  const last = estimate(sold('50000.00', false), { farming });
  expect([last.amount('9790'), last.t1('14099'), last.t1('14100')]).toEqual([2000000, 7000000, 5000000]);
  // With a pickup left, ($45,000 - $30,000) × 30% gives $4,500 CCA, not a terminal loss.
  const pickup = { ...vehicle, businessKm: '2', fuel: '100.00', cca: null };
  const kept = estimate(sold('45000.00', true), { farming, businessVehicle: pickup });
  expect(kept.cols('10', '7', '21', '22')).toEqual([1500000, 450000, 1050000]);
  expect(kept.t1('14100')).toBe(6540000);
  expect(kept.result.lines.some(r => r.ref.form === 'T2042' && r.ref.line === '9790')).toBe(false);
});
