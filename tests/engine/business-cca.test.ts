// Invented entries. Sources and rounding decisions in docs/business-cca-2025.md.
import { expect, test } from 'vitest';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { equipment9936 } from '../../engine/federal/business-cca';
import { worksheet } from '../../engine/federal/worksheet';
import { cents, ZERO } from '../../engine/money';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { checkInput } from '../../engine/input/check-input';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { businessCcaConditionsQuestion } from '../../engine/input/sections/businessCca';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt, type FormId } from '../../engine/result';
import { calculateReturn } from '../../engine/return';
import { rates } from './federal/helpers';

const files = { federal: rates, saskatchewan: parseRateFile(saskatchewan) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
type Fields = Record<string, unknown>;
const z = '0.00';
const max = '90071992547409.91';
const expenses = { advertising: z, meals: z, badDebts: z, insurance: z, interestAndBankCharges: z, taxesLicencesMemberships: z,
  office: z, supplies: z, professionalFees: z, management: z, rent: z, repairs: z, salaries: z, propertyTaxes: z,
  travel: z, utilities: z, fuel: z, delivery: z, other: z };
const business = { kind: 'business', sales: '4600.00', otherIncome: z, expenses, goodsSold: null, homeOffice: null, meetsConditions: true };
const equipment = (number: string, openingUcc: string, additions: string, claim: string | null = null) =>
  ({ class: number, openingUcc, additions, claim });
const cca = (classes: unknown[], days = 365, meetsConditions = true) => ({ classes, days, meetsConditions });
const software = (amount: string, claim: string | null = null) => cca([equipment('12', z, amount, claim)]);
const entries = (businessCca: unknown, changes: Fields = {}) => ({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, questions, selfEmployment: business, businessCca, ...changes,
});
const run = (claim: unknown, changes?: Fields) => calculateReturn(entries(claim, changes), files);
function estimate(claim: unknown, changes?: Fields) {
  const a = run(claim, changes);
  if (a.status !== 'estimate') throw new Error(JSON.stringify(a));
  const amount = (line: string, form: FormId = 'T2125', part?: string) => moneyAt(a.result, part ? { form, line, part } : { form, line });
  return { ...a, amount, t1: (line: string) => amount(line, 'T1'),
    column: (number: string, line: string) => amount(line, 'T2125', 'Area A, Class ' + number) };
}

const eight = equipment('8', '1200.00', '900.00');
const twelve = equipment('12', '25.00', '499.99');
const fifty = equipment('50', '110.00', '111.11');
test.each([
  [1, 140, 144, 47], [214, 29901, 30780, 10062], [364, 50860, 52355, 17114], [365, 51000, 52499, 17161],
])('T2125 Area A with three classes for %i days', (days, tools, small, computers) => {
  // 8: (1200 + 900 + 450) × 20%. 12: (25 + 499.99) × 100%.
  // 50: 111.11 × 9/11 = 90.91, then (110 + 111.11 + 90.91) × 55%.
  // Multiply each by days/365 before rounding, then add column 21. Column 22 uses 7, never 19.
  const a = estimate(cca([eight, twelve, fifty], days));
  const total = tools + small + computers;
  expect(a.amount('9925', 'T2125', 'Area B')).toBe(151110);
  expect(a.amount('ii', 'T2125', 'Area A')).toBe(total);
  expect(a.amount('9936')).toBe(total);
  expect(a.amount('9368')).toBe(total);
  expect(a.t1('13500')).toBe(460000 - total);
  expect(['8', '12', '50'].map(n => a.column(n, '21'))).toEqual([tools, small, computers]);
  expect(['8', '12', '50'].map(n => a.column(n, '22'))).toEqual([210000 - tools, 52499 - small, 22111 - computers]);
});

test('every Class 50 cent ending gets exactly its cost for a full year', () => {
  // 9/11 times cost rounded to cents differs by at most 5/11 of a cent.
  // At 55% the resulting error is at most 1/4 cent. The exact product is cost × 20/11 × 55% = cost.
  for (let i = 0; i < 100; i++) {
    const form = worksheet(2025, 'T2125');
    equipment9936(form, rates, { days: 365, meetsConditions: true,
      classes: [{ class: '50', openingUcc: ZERO, additions: cents(1100 + i), claim: null }] });
    const column = (line: string) => form.lines.find(r => r.ref.line === line)?.value;
    expect(column('17')).toEqual({ kind: 'money', amount: 900 + Math.floor((9 * i + 5) / 11) });
    expect(column('21')).toEqual({ kind: 'money', amount: 1100 + i });
    expect(column('22')).toEqual({ kind: 'money', amount: 0 });
  }
});

test('round at 17, then only after prorating at 21', () => {
  // 31 + round(15.5) = 47 cents. 47 × .2 × 214/365 = 5.51 cents.
  // 23 + round(207/11) = 42. 42 × .55 × 214/365 = 13.54 cents.
  const a = estimate(cca([equipment('8', z, '0.31'), equipment('50', z, '0.23')], 214));
  expect(['17', '19', '21', '22'].map(line => a.column('8', line))).toEqual([16, 47, 6, 25]);
  expect(['17', '19', '21', '22'].map(line => a.column('50', line))).toEqual([19, 42, 14, 9]);
});

test.each([
  ['8', '510.00', '510.01', 51000, eight], ['12', '524.99', '525.00', 52499, twelve],
  ['50', '171.61', '171.62', 17161, fifty],
] as const)('Class %s allows any choice up to the full-year maximum above', (number, limit, over, cents, item) => {
  for (const [claim, expected] of [[null, cents], [limit, cents], ['0.01', 1], [z, 0]] as const) {
    const a = estimate(cca([{ ...item, claim }]));
    expect(a.column(number, '21')).toBe(expected);
    expect(a.amount('9936')).toBe(expected);
    expect(a.column(number, '22')).toBe(a.column(number, '7') - expected);
  }
  expect(run(cca([{ ...item, claim: over }]))).toEqual({ status: 'invalid', problems: [{
    field: 'businessCca.classes[0].claim', message: 'The claim exceeds the maximum for this class. Choose a smaller amount or use the maximum.',
  }] });
});

test.each([
  ['100.05', -5, 117293], ['100.01', -1, 117294], ['100.00', 0, 117294], ['99.99', 1, 117295],
] as const)('T691 boundary with %s chosen for CCA', (claim, taxable, gross) => {
  // 4600 - claim + 362707.36 - 367137.86 - 69.50 = signed row 1.
  // S8 base credit 49.50, deduction 69.50. Row 80 = (367137.86 + 69.50)/2.
  // Row 97 = (row 1 + 183603.68 - 177882) × 20.5%. Row 98 = round(16178.50 × 14.5%)/2.
  // Regular tax zero. One cent more on 97 than 98 gives one cent on Part 5 line 11.
  const changes = { otherInterest: { noSlip: '362707.36', creditedNotReceived: z, onTaxRefund: z },
    investmentExpenses: { carryingCharges: z, interestExpenses: '367137.86', otherExpenses: z, meetsConditions: true } };
  const entry = software('125.00', claim);
  if (gross > 117294) {
    expect(run(entry, changes)).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'MINIMUM_TAX_OWED' })] });
    return;
  }
  const a = estimate(entry, changes);
  const draft = createDraft(2025);
  draft.lines.push(...a.result.lines);
  const check = checkMinimumTax(draft, rates, false);
  expect(check.part1).toMatchObject({ 1: taxable, 5: 0, 6: 0, 7: 0, 12: taxable, 57: 6950, 58: 0,
    68: 36713786, 80: 18360368, 97: gross, 98: 117294, 103: 0 });
  expect(check.part5[11]).toBe(0);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 11900 });
});

test('required entry, zero rows, no business and very large totals', () => {
  expect(run(undefined)).toMatchObject({ status: 'invalid', problems: [{ field: 'businessCca' }] });
  expect(run(cca([equipment('8', z, z)], 365, false))).toEqual(run(null));
  expect(run({ ...software('1.00', z), meetsConditions: false })).toEqual(run(null));
  expect(run(software('1.00'), { selfEmployment: null })).toEqual({ status: 'invalid', problems: [{
    field: 'businessCca', message: 'Enter your business details before claiming equipment depreciation.',
  }] });
  expect(run(cca([equipment('8', max, '0.01')]))).toMatchObject({ status: 'invalid', problems: [{ field: 'businessCca.classes[0]' }] });
});

function question(claim: unknown) {
  const check = checkInput(entries(claim));
  if (check.status !== 'supported' || !check.input.businessCca) throw new Error('Expected an equipment entry');
  return businessCcaConditionsQuestion(check.input.businessCca);
}

const base = `Are these statements true for the equipment you entered? Answer no if any is false or you are unsure. You can leave out an item you are unsure about and claim the rest. It still has to be shown on your Form T2125, and the balance shown here for next year will not include it.
- I own this equipment and use it in my business. I did not also claim its cost as another expense.
- I entered only the business share. For example, for a laptop used 70% for work, I entered 70% of its cost.
- I did not file an election to put any of it in a separate class.`;
const fullYear = '\n- My business ran from January 1 to December 31, 2025.';
const shortYear = '\n- My business started or stopped in 2025. I counted every day it ran in 2025, including the first and last, not the days I owned the equipment. For example, June 1 to December 31 is 214 days.';
const opening = `
- Each opening balance comes from column 19 of Area A on my 2024 Form T2125. I still owned equipment in that class when my 2025 business year ended.
- I subtracted any investment tax credit for this equipment that I claimed or was refunded in 2024, or carried back from 2024. I can confirm this if I had none.
- My business share of anything I also use personally has not changed.`;

test('an opening balance alone needs no purchase or class confirmation', () => {
  for (const number of ['8', '12', '50']) {
    expect(question(cca([equipment(number, '10.00', z)]))).toBe(base + fullYear + opening);
  }
});

const ref = (line: string, part?: string) => part ? { form: 'T2125', line, part } : { form: 'T2125', line };
const from = (line: string, part?: string) => ({ kind: 'line', ref: ref(line, part) });
const input = (key: string) => ({ kind: 'input', name: 'businessCca.' + key });
const rate = (key: string) => ({ kind: 'rate', year: 2025, jurisdiction: 'federal', id: 'businessCca' + key });
const row = (part: string, line: string, amount: number, label: string, working: string, ...basis: unknown[]) =>
  ({ ref: ref(line, part), value: { kind: 'money', amount }, label, working, basis });
const area8 = 'Area A, Class 8';
const area12 = 'Area A, Class 12';
const area50 = 'Area A, Class 50';
const confirmed = input('meetsConditions');
const vehicle = { businessKm: '1', totalKm: '1', fuel: z, insurance: z, licence: z, maintenance: z, electricity: z,
  other: z, interest: null, parking: '1.00', supplementaryInsurance: z, meetsConditions: true };
const lines = (a: ReturnType<typeof estimate>) => a.result.lines.filter(r => r.ref.form === 'T2125' && (r.ref.part || r.ref.line === '9936'));

test('full Area A and B lines, basis and workings, with Chart A and line 9270 on either side', () => {
  // The Class 8 maximum is $510.00 as above. Claiming $100 leaves $2,000, not $2,450.
  const a = estimate(cca([{ ...eight, claim: '100.00' }]), { businessVehicle: vehicle,
    selfEmployment: { ...business, expenses: { ...expenses, other: '2.00' } } });
  const at = (line: string) => from(line, area8);
  const field = (key: string) => input('classes[0].' + key);
  expect(lines(a)).toEqual([
    row(area8, '2', 120000, 'Undepreciated capital cost (UCC) at the start of the year', 'Adjusted closing balance from 2024',
      field('class'), field('openingUcc')),
    row(area8, '3', 90000, 'Cost of additions in the year (see Areas B and C below)', 'Business part from Area B, column 5',
      field('class'), field('additions')),
    row(area8, '7', 210000, 'UCC after additions and dispositions', 'Opening balance plus purchases. No dispositions', at('2'), at('3')),
    row(area8, '10', 90000, 'Cost of remaining additions after immediate expensing', 'Column 3. No immediate expensing', at('3')),
    row(area8, '12', 90000, 'Cost of remaining additions from column 10 that are RIIPs or ZEVs acquired after 2024',
      'All additions qualify as RIIPs', at('10'), confirmed),
    row(area8, '13', 210000, 'Remaining UCC after immediate expensing', 'Column 7. No immediate expensing', at('7')),
    row(area8, '17', 45000, 'UCC adjustment for current-year additions of RIIPs and ZEVs acquired after 2024',
      'Column 12 times 50%, rounded to cents', at('12'), rate('Factor8')),
    row(area8, '19', 255000, 'Base amount for CCA', 'Column 13 plus column 17. No half-year reduction', at('13'), at('17')),
    row(area8, '21', 10000, 'CCA for the year',
      'Chosen claim. Limit is column 19 times 20% times 365/365, rounded once to cents, up to column 7 ($510.00 maximum)',
      at('19'), rate('Rate8'), input('days'), rate('YearDays'), at('7'), field('claim'), confirmed),
    row(area8, '22', 200000, 'UCC at the end of the year', '$2,100.00 minus $100.00', at('7'), at('21')),
    row('Area B', '9925', 90000, 'Total equipment additions in the year: Total of column 5', '$900.00', at('3')),
    row('Area A', 'ii', 10000, 'Total CCA claim for the year: Total of column 21', '$100.00', at('21')),
    row('', '9936', 10000, 'Capital cost allowance (CCA)',
      'Area A amount ii. Personal use and business-use-of-home CCA are already excluded', from('ii', 'Area A'), confirmed),
  ]);
  expect(a.result.lines.find(r => r.ref.line === '9368')).toEqual(row('', '9368', 10300, 'Total expenses',
    '$1.00 + $100.00 + $2.00. Any other line in this total is blank', from('9281'), from('9936'), from('9270')));
});

test('opening only, empty class, additions only and multiple sources', () => {
  // 100 × 55% leaves 45. The zero row contributes nothing and the opening class has no 9925.
  const a = estimate(cca([equipment('8', z, z), equipment('50', '100.00', z)]));
  const at = (line: string) => from(line, area50);
  expect(lines(a).map(r => r.ref.line)).toEqual(['2', '7', '13', '19', '21', '22', 'ii', '9936']);
  expect(lines(a).slice(0, 6)).toEqual([
    row(area50, '2', 10000, 'Undepreciated capital cost (UCC) at the start of the year', 'Adjusted closing balance from 2024',
      input('classes[1].class'), input('classes[1].openingUcc')),
    row(area50, '7', 10000, 'UCC after additions and dispositions', 'Opening balance plus purchases. No dispositions', at('2')),
    row(area50, '13', 10000, 'Remaining UCC after immediate expensing', 'Column 7. No immediate expensing', at('7')),
    row(area50, '19', 10000, 'Base amount for CCA', 'Column 13. No additions', at('13')),
    row(area50, '21', 5500, 'CCA for the year',
      'Maximum claimed. Limit is column 19 times 55% times 365/365, rounded once to cents, up to column 7 ($55.00 maximum)',
      at('19'), rate('Rate50'), input('days'), rate('YearDays'), at('7'), input('classes[1].claim'), confirmed),
    row(area50, '22', 4500, 'UCC at the end of the year', '$100.00 minus $55.00', at('7'), at('21')),
  ]);
  // $11 × 9/11 = $9, then $20 × 55% = $11. Class 12 adds no adjustment, claiming all $5.
  const b = lines(estimate(cca([equipment('50', z, '11.00'), equipment('12', z, '5.00')])));
  expect(b.filter(r => r.ref.line === '2')).toEqual([]);
  expect(b.filter(r => ['7', '17', '21', '9925', 'ii'].includes(r.ref.line))).toEqual([
    row(area50, '7', 1100, 'UCC after additions and dispositions', 'Opening balance plus purchases. No dispositions', at('3')),
    row(area50, '17', 900, 'UCC adjustment for current-year additions of RIIPs and ZEVs acquired after 2024',
      'Column 12 times 9/11, rounded to cents', at('12'), rate('Factor50Numerator'), rate('Factor50Denominator')),
    row(area50, '21', 1100, 'CCA for the year',
      'Maximum claimed. Limit is column 19 times 55% times 365/365, rounded once to cents, up to column 7 ($11.00 maximum)',
      at('19'), rate('Rate50'), input('days'), rate('YearDays'), at('7'), input('classes[0].claim'), confirmed),
    row(area12, '7', 500, 'UCC after additions and dispositions', 'Opening balance plus purchases. No dispositions', from('3', area12)),
    row(area12, '17', 0, 'UCC adjustment for current-year additions of RIIPs and ZEVs acquired after 2024',
      'Column 12 times 0%, rounded to cents', from('12', area12), rate('Factor12')),
    row(area12, '21', 500, 'CCA for the year',
      'Maximum claimed. Limit is column 19 times 100% times 365/365, rounded once to cents, up to column 7 ($5.00 maximum)',
      from('19', area12), rate('Rate12'), input('days'), rate('YearDays'), from('7', area12), input('classes[1].claim'), confirmed),
    row('Area B', '9925', 1600, 'Total equipment additions in the year: Total of column 5', '$11.00 + $5.00', at('3'), from('3', area12)),
    row('Area A', 'ii', 1600, 'Total CCA claim for the year: Total of column 21', '$11.00 + $5.00', at('21'), from('21', area12)),
  ]);
});

test('ask about the fiscal period and only the classes with additions', () => {
  const purchases = `
- I bought each new entry in 2025, new or second-hand. It was ready to use in my business before my 2025 business year ended.
- I bought it from a store or someone who is not a relative or otherwise connected to me. As far as I know, no relative or connected business owned it before. I did not own it before either.
- I took off any GST/HST I claimed back and any rebate or grant before working out the business share.`;
  const general = '\n- Class 8: I entered furniture, appliances, printers, photocopiers, phones (including cell phones), tools costing $500.00 or more each, or other equipment that has no class of its own.';
  const small = '\n- Class 12: I entered tools, kitchen utensils or medical or dental instruments costing less than $500.00 each, or software I bought outright. I left out monthly or yearly software fees, which are not equipment. I also left out computers, phones and operating systems, whatever they cost.';
  const computers = '\n- Class 50: I entered computers, such as laptops and desktops, or their operating systems. Printers and phones belong in Class 8, not here. I left out network equipment, such as routers, and equipment used mainly to control or monitor machines or communications.';
  const printer = equipment('8', z, '200.00');
  const tools = equipment('12', z, '499.99');
  const laptop = equipment('50', z, '499.99');
  expect(question(cca([tools, laptop], 214))).toBe(base + shortYear + purchases + small + computers);
  expect(question(cca([tools]))).toBe(base + fullYear + purchases + small);
  expect(question(cca([laptop, equipment('8', z, z)]))).toBe(base + fullYear + purchases + computers);
  expect(question(cca([printer, laptop]))).toBe(base + fullYear + purchases + general + computers);
  expect(question(cca([eight, twelve, fifty]))).toBe(base + fullYear + opening + purchases + general + small + computers);
  expect(question(cca([equipment('50', '10.00', z), printer], 364))).toBe(base + shortYear + opening + purchases + general);
  // T2125: Class 8 adds half of $200, then $300 × 20% = $60.
  expect(estimate(cca([printer])).amount('9936')).toBe(6000);
});

test('a zero choice cannot hide an unconfirmed positive claim in a different class', () => {
  const saved = equipment('8', '100.00', z, z);
  const claimed = equipment('12', z, '90.00', '0.01');
  for (const classes of [[saved, claimed], [claimed, saved]]) {
    expect(run(cca(classes, 365, false))).toEqual({ status: 'unsupported', reasons: [
      expect.objectContaining({ code: 'BUSINESS_CCA_CONDITIONS', field: 'businessCca.meetsConditions' }),
    ] });
  }
});

test('raising personal use of a business item needs a check even without CCA', () => {
  expect(QUESTIONS.selfEmployment.ask.split('\n')).toContain('- You increased the personal share of an item you were already using for business. Answer yes even if you still use it partly for business and claim no CCA.');
  expect(run(null, { questions: { ...questions, selfEmployment: true } })).toEqual({ status: 'unsupported',
    reasons: [expect.objectContaining({ code: 'SELF_EMPLOYMENT', field: 'questions.selfEmployment' })] });
});

test('unconfirmed positive claims and reported self-employment exceptions stop the estimate', () => {
  for (const claim of ['0.01', null]) {
    expect(run(cca([equipment('8', '1.00', z, claim)], 365, false))).toEqual({ status: 'unsupported', reasons: [{
      code: 'BUSINESS_CCA_CONDITIONS', field: 'businessCca.meetsConditions', cra: 'Form T2125, Area A and Guide T4002, Chapter 4',
      message: 'Check the equipment classes, balances, purchases and fiscal period with the CRA. To continue without this deduction, leave out the claim or choose zero for each class.',
    }] });
  }
  for (const entry of [null, software('1.00'), software('1.00', z), cca([], 365, false)]) {
    expect(run(entry, { questions: { ...questions, selfEmployment: true } })).toEqual({ status: 'unsupported',
      reasons: [expect.objectContaining({ code: 'SELF_EMPLOYMENT', field: 'questions.selfEmployment' })] });
  }
  // Even with a zero deduction, keep verified purchases on 9925 and in next year's balance.
  const a = estimate(software('100.00', z));
  expect([a.amount('9925', 'T2125', 'Area B'), a.amount('9936'), a.column('12', '22')]).toEqual([10000, 0, 10000]);
  expect(a.outcome).toEqual(estimate(null).outcome);
  const empty = { selfEmployment: { ...business, sales: z, meetsConditions: false } };
  for (const entry of [cca([], 365, false), cca([equipment('8', z, z, z)], 1, false),
    cca([equipment('50', z, '5.00', z), equipment('12', z, z)], 365, false)]) {
    expect(run(entry, empty)).toEqual(run(null, empty));
  }
});

test('checklist identifies omitted costs, unused room and closing balances', () => {
  const notes = (entry: unknown, changes?: Fields) => estimate(entry, changes).checklist
    .filter(i => ['BUSINESS_COSTS_OMITTED', 'BUSINESS_CCA_BALANCES'].includes(i.code)).map(i => i.message);
  const balances = 'Keep column 22 of Area A for each class next year. If you chose less than the maximum, a larger claim may reduce your tax or CPP now. Claiming more leaves less for future years.';
  for (const claim of [null, z, '0.01']) {
    const entry = software('1.00', claim);
    expect(notes(entry)).toEqual([
      balances, 'This estimate leaves out motor vehicle expenses and CCA on anything you did not enter. Check whether claiming eligible costs would reduce your tax.',
    ]);
    expect(notes(entry, { businessVehicle: vehicle })).toEqual([
      balances, 'This estimate leaves out vehicle lease costs and CCA on anything you did not enter. Check whether claiming eligible costs would reduce your tax.',
    ]);
  }
  expect(notes(null)).toEqual(['This estimate leaves out capital cost allowance (CCA) and motor vehicle expenses. You may choose to claim no CCA. Check whether claiming eligible costs would reduce your tax.']);
});

function invalid(entry: unknown, field: string, changes?: Fields) {
  const answer = run(entry, changes);
  expect(answer).toMatchObject({ status: 'invalid', problems: [{ field }] });
  expect(answer).not.toHaveProperty('result');
  expect(answer).not.toHaveProperty('outcome');
  expect(JSON.stringify(answer)).not.toContain('private-value');
}

test('reject missing, sparse, duplicate, invalid and unknown entries without echoing them', () => {
  const group = cca([eight]);
  const list = 'businessCca.classes';
  const first = list + '[0]';
  for (const value of ['private-value', [], { ...group, 'private-value': 1 }]) invalid(value, 'businessCca');
  for (const key of Object.keys(group)) invalid({ ...group, [key]: undefined }, 'businessCca.' + key);
  for (const key of Object.keys(eight)) invalid(cca([{ ...eight, [key]: undefined }]), first + '.' + key);
  for (const days of [null, 'private-value', '365', 0, -1, 1.1, 366, Infinity, NaN]) invalid({ ...group, days }, 'businessCca.days');
  expect(run(cca([eight], 366), { taxYear: 2024 })).toMatchObject({ status: 'unsupported', reasons: [{ field: 'taxYear' }] });
  invalid({ ...group, meetsConditions: 'private-value' }, 'businessCca.meetsConditions');
  for (const classes of [null, 'private-value', {}, [eight, twelve, fifty, eight]]) invalid({ ...group, classes }, list);
  for (const item of [null, 'private-value', [], { ...eight, 'private-value': 'private-value' }]) invalid(cca([item]), first);
  invalid(cca(new Array(1)), first);
  for (const number of [8, 'private-value', '10', '10.1', '43', '54', '08']) invalid(cca([{ ...eight, class: number }]), first + '.class');
  for (const item of [eight, twelve, fifty]) invalid(cca([item, item]), list + '[1].class');
  for (const key of ['openingUcc', 'additions', 'claim']) {
    for (const value of ['private-value', '0.001', '-0.01', 2, '90071992547409.92', '']) invalid(cca([{ ...eight, [key]: value }]), first + '.' + key);
    if (key !== 'claim') invalid(cca([{ ...eight, [key]: null }]), first + '.' + key);
  }
  invalid(cca([equipment('8', z, z, '0.01')]), first + '.claim');
  // After the 214-day proration, the Class 8 limit is $299.01. Sources retain skipped empty rows.
  invalid(cca([equipment('12', z, z), { ...eight, claim: '299.02' }], 214), list + '[1].claim');
  expect(estimate(cca([{ ...eight, claim: '299.01' }], 214)).amount('9936')).toBe(29901);
});

test('size checks at column 19, 9925, ii, 9368 and T1 15000', () => {
  // Each input fits. These sums exceed safe cents even for a small or zero chosen claim.
  for (const number of ['8', '50']) invalid(cca([equipment(number, z, max, z)]), 'businessCca.classes[0]');
  invalid(cca([equipment('12', z, max, z), equipment('8', z, '0.01', z)]), 'businessCca.classes');
  invalid(cca([equipment('12', max, z), equipment('50', '0.01', z)]), 'businessCca.classes');
  invalid(software(max), 'selfEmployment.expenses', { selfEmployment: { ...business, expenses: { ...expenses, rent: '0.01' } } });
  // One cent of profit beyond row 21 is too much. Exactly zero profit fits.
  const changes = { selfEmployment: { ...business, sales: '1.00' }, otherInterest: { noSlip: max, creditedNotReceived: z, onTaxRefund: z } };
  invalid(software('1.00', '0.99'), 'selfEmployment', changes);
  expect(estimate(software('1.00'), changes).t1('15000')).toBe(Number.MAX_SAFE_INTEGER);
  expect(estimate(software(max, z)).column('12', '22')).toBe(Number.MAX_SAFE_INTEGER);
});

test.each([
  ['business', '13499', '13500'], ['professional', '13699', '13700'], ['commission', '13899', '13900'],
] as const)('CCA on %s income changes a balance to a refund through Schedule 8', (kind, gross, net) => {
  // $4600 less $100 of Class 12 leaves $1000 over the exemption. Part 4 gives $99 base + $20 additional.
  // With no income tax and $120 instalments, $130.90 - $120 becomes $119 - $120 on T1 row 167.
  const changes = { selfEmployment: { ...business, kind }, taxInstalments: '120.00' };
  expect(estimate(null, changes).outcome).toEqual({ kind: 'balanceOwing', amount: 1090 });
  const a = estimate(software('100.00'), changes);
  expect([a.t1(gross), a.t1(net), a.t1('27'), a.t1('15000')]).toEqual([460000, 450000, 450000, 450000]);
  expect([a.t1('42100'), a.t1('31000'), a.t1('22200'), a.t1('48400')]).toEqual([11900, 4950, 6950, 100]);
  expect(a.outcome).toEqual({ kind: 'refund', amount: 100 });
});

test.each([
  ['1100.01', 349999, 0, 0], ['1100.00', 350000, 0, 0], ['1099.99', 350001, 1, 0],
  ['1099.95', 350005, 5, 0], ['1099.94', 350006, 6, 1],
] as const)('Schedule 8 exemption after a %s deduction', (claim, earnings, excess, due) => {
  // 4600 less 9936, then subtract 3500 (Part 2 E). 5 cents × 9.9% rounds down and 6 rounds up.
  const a = estimate(software('1200.00', claim));
  expect([a.amount('1', 'S8', 'Part 4'), a.amount('9', 'S8', 'Part 4'), a.t1('42100')]).toEqual([earnings, excess, due]);
  expect(a.outcome).toEqual(due ? { kind: 'balanceOwing', amount: due } : { kind: 'zero' });
});

const homeOffice = { heat: '50.00', electricity: z, insurance: z, maintenance: z, mortgageInterest: z,
  propertyTaxes: z, other: z, personalPart: z, carriedForward: z };
test.each([['49.99', 5001, 5000, 0, 1], ['50.00', 5000, 5000, 0, 0], ['50.01', 4999, 4999, 1, 0]] as const)(
  'Part 7 after %s on line 9936', (claim, net, allowed, carry, profit) => {
    // 5D = 100 - 9936. 7P = lesser of 50 and 5D. Excess goes to 7O.
    const a = estimate(software('60.00', claim), { selfEmployment: { ...business, sales: '100.00', homeOffice } });
    expect(['9369', '5D', '7N', '7P', '9945', '7O', '9946'].map(line => a.amount(line))).toEqual([net, net, net, allowed, allowed, carry, profit]);
    expect(a.checklist.some(i => i.code === 'BUSINESS_HOME_CARRYFORWARD')).toBe(carry > 0);
  });

test('CCA can be the only cost or create a loss, with a lower choice at the T1A boundary', () => {
  const otherInterest = { noSlip: '1.00', creditedNotReceived: z, onTaxRefund: z };
  const only = estimate(software('1.00'), { selfEmployment: { ...business, sales: z }, otherInterest });
  expect([only.t1('13500'), only.t1('15000')]).toEqual([-100, 0]);
  // $10 - $11 = -$1. All $50 carries forward. The dollar of interest just covers the loss.
  const changes = { selfEmployment: { ...business, sales: '10.00', homeOffice }, otherInterest };
  const loss = estimate(software('11.01', '11.00'), changes);
  expect(['5D', '7N', '7O', '9946'].map(line => loss.amount(line))).toEqual([-100, 0, 5000, -100]);
  expect(loss.t1('15000')).toBe(0);
  // Another cent on 9936 or 21200 makes T1A Part 2 D - E - C negative.
  for (const answer of [run(software('11.01'), changes),
    run(software('11.00'), { ...changes, otherDues: { amount: '0.01', meetsConditions: true } })]) {
    expect(answer).toEqual({ status: 'unsupported', reasons: [{
      code: 'BUSINESS_LOSS_CARRY', field: 'selfEmployment', cra: 'Form T1A Part 2',
      message: 'The business loss leaves total income below zero or may create a non-capital loss. Check Form T1A before estimating your tax. You can claim less CCA on business equipment or choose zero. This may leave more income to cover the loss.',
    }] });
  }
});

test('a rental loss can also make a lower business claim useful', () => {
  // $10 of business sales less $9 CCA covers a $1 rental loss. A cent more on 9936 makes total income negative.
  const rentalIncome = { grossRents: '10.00', otherIncome: z, personalPortion: z, meetsConditions: true, expenses: {
    advertising: z, insurance: '11.00', interestAndBankCharges: z, office: z, professionalFees: z, management: z,
    repairs: z, salaries: z, propertyTaxes: z, travel: z, utilities: z, other: z,
  } };
  const changes = { selfEmployment: { ...business, sales: '10.00' }, rentalIncome };
  const a = estimate(software('9.01', '9.00'), changes);
  expect([a.t1('12600'), a.t1('13500'), a.t1('15000')]).toEqual([-100, 100, 0]);
  expect(a.checklist.filter(i => i.code === 'RENTAL_NO_CCA').map(i => i.message)).toEqual([
    'This estimate leaves out rental CCA. You cannot use CCA to create or increase a rental loss.',
  ]);
  expect(run(software('9.01'), changes)).toEqual({ status: 'unsupported', reasons: [{
    code: 'RENTAL_LOSS_CARRY', field: 'rentalIncome', cra: 'T1 lines 15000, 23600 and 25000; Form T1A Part 2',
    message: 'Your rental loss leaves total income below zero or may create a non-capital loss to carry to another year. BrightTax cannot calculate this. Check Form T1A. You can claim less CCA on business equipment or choose zero. This may leave more income to cover the loss.',
  }] });
});
