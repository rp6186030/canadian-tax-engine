// Invented entries. Sources and rounding decisions in docs/business-cca-2025.md.
import { expect, test } from 'vitest';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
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
    const a = estimate(cca([equipment('50', z, '11.' + String(i).padStart(2, '0'))]));
    expect(a.column('50', '17')).toBe(900 + Math.floor((9 * i + 5) / 11));
    expect(a.column('50', '21')).toBe(1100 + i);
    expect(a.column('50', '22')).toBe(0);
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

test('an opening balance alone needs no 2025 purchase', () => {
  expect(question(cca([equipment('8', '10.00', z)]))).toBe(`Can you confirm these statements for your equipment claim? Answer no if unsure. Check Guide T4002, Chapter 4.
- I included only equipment I own to earn income from this business. I kept the cost out of my other expenses.
- I used only the business share. For any shared use, I used the regular method in Guide T4002 with the same business share each year.
- I used one pool per class. I left out any property in a separate class by election.
- I counted all days of my business fiscal period, even if I bought equipment partway through it.
- I took each opening balance from column 19 of my 2024 Form T2125, Area A.
- I subtracted any investment tax credits for that class claimed or refunded in 2024 and any 2024 credits carried back to earlier years.
- I used Class 8 for equipment such as furniture, appliances and ordinary tools costing $500.00 or more each that belong in no other class.
- Class 8 also includes photocopiers, fax machines and electronic telephone equipment. General-purpose computers bought in 2025 belong in Class 50.`);
});
