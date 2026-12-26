// T691, T2209, T2036, 5000-R and SK428 E (25). Invented amounts in cents.
import { expect, test } from 'vitest';
import sk from '../../data/2025/saskatchewan.json';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { minimumTaxQuestions } from '../../engine/input/sections/minimumTaxCarryover';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt, type FormId } from '../../engine/result';
import { calculateReturn } from '../../engine/return';
import { rates as federal } from './federal/helpers';

const files = { federal, saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const z = '0.00';
type Fields = Record<string, unknown>;
const base = { ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions };
const run = (changes: Fields) => calculateReturn({ ...base, ...changes }, files);
const interest = (noSlip = '30000.00') => ({ otherInterest: { noSlip, creditedNotReceived: z, onTaxRefund: z } });
const gain = (box18 = '340569.54') => ({ t5Slips: [{ box18, hasOtherBoxesOrCodes: false }] });
const carry = (claimed = z, available = '3000.00', from2018 = '100.00') =>
  ({ minimumTaxCarryover: { available, from2018, claimed, meetsConditions: true } });
const politics = (federal: string) => ({ politicalContributions: { federal, saskatchewan: z } });
const ref = (form: FormId, line: string, part?: string) => ({ form, line, ...(part && { part }) });
function estimate(fields: Fields) {
  const answer = run(fields);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const amount = (line: string, form: FormId = 'T1', part?: string) => moneyAt(answer.result, ref(form, line, part));
  const row = (part: number, n: number) => amount(String(n), 'T691', 'Part ' + part);
  const parts = [...new Set(answer.result.lines.flatMap(l => l.ref.form === 'T691' ? [l.ref.part] : []))].sort();
  const note = answer.checklist.find(i => i.code === 'MINIMUM_TAX_CARRYOVER')?.message;
  return { ...answer, amount, row, parts, note };
}
function invalid(fields: Fields, field: string, message?: string) {
  const answer = run(fields);
  expect(answer).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field, ...(message && { message }) })] });
  expect(JSON.stringify(answer)).not.toMatch(/private|8675309|90071992547409|1936\.30/);
}
function blocked(fields: Fields, code: string, field: string) {
  expect(run(fields)).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code, field })] });
}

test('T691 Part 8, notes 2 and 3, and the exceptions left out of the form', () => {
  expect(QUESTIONS.minimumTaxExceptions.ask.split('\n')).toEqual([
    'Do any of these apply to you for 2025? Answer yes if unsure.',
    '- You paid alternative minimum tax for any year from 2018 to 2024 and cannot confirm how much is still unused or how much is from 2018.',
    '- You need the section 119 credit for a former resident of Canada.',
    '- You have resource property or flow-through shares to report in Part 9 of Form T691.',
    '- Your business had a permanent establishment outside Saskatchewan, such as an office, shop or other fixed place of business, or you have to pay income tax to more than one province or territory. Customers or online sales elsewhere do not count by themselves.',
    '- You need the federal surtax on income earned outside Canada or the federal logging tax credit.',
    '- You have a certified film property or tax shelter adjustment on Form T691.',
  ]);
  expect(minimumTaxQuestions).toEqual({
    available: [
      'How much unused alternative minimum tax do you have from 2018 to 2024?',
      '- Check your latest CRA notice of assessment or reassessment.',
      '- Leave this section blank if you did not pay alternative minimum tax for any of those years or have none left. If you paid it and cannot confirm the balance, answer yes to the minimum tax exceptions question.',
    ].join('\n'),
    from2018: [
      'How much of that balance is from 2018?',
      '- Enter 0.00 if none is from 2018. Check with the CRA if you are unsure.',
      '- BrightTax uses the 2018 balance first because it expires after 2025. This is a choice.',
    ].join('\n'),
    claimed: [
      'How much do you want to use in 2025?',
      '- You can claim up to your balance or Part 8 line 11 of Form T691, whichever is less.',
      '- Enter 0.00 if you owe minimum tax this year or want to save the balance. If unsure, try 0.00 to see your limit.',
    ].join('\n'),
    meetsConditions: 'Have you confirmed both your unused balance and how much is from 2018? Answer no if unsure.',
    minimumTaxCarryingCharges: [
      'How much of your rental expenses was interest or other carrying charges for Form T691?',
      '- Enter only your share for all your rentals after taking out personal use.',
      '- Include qualifying charges in lines 8710, 9270 and 9945 of Form T776. Count each charge once.',
      '- Include interest and financing costs you deducted this year, such as the deductible part of a mortgage processing fee.',
      '- Leave out routine bank account fees, loan principal and depreciation (CCA).',
      '- Enter 0.00 if none apply. If unsure, leave this blank and check Part 1, line 5 with the CRA.',
    ].join('\n'),
  });
  blocked({ questions: { ...questions, minimumTaxExceptions: true } }, 'MINIMUM_TAX_EXCEPTIONS', 'questions.minimumTaxExceptions');
});

test('a blank or zero section cannot change any amount, note or refusal', () => {
  for (const fields of [interest(), gain()]) {
    const expected = run(fields);
    invalid({ ...fields, minimumTaxCarryover: undefined }, 'minimumTaxCarryover');
    expect(run({ ...fields, minimumTaxCarryover: { ...carry(z, z, z).minimumTaxCarryover, meetsConditions: false } })).toEqual(expected);
  }
  expect(estimate(interest()).parts).toEqual([]);
  blocked({ minimumTaxCarryover: { ...carry().minimumTaxCarryover, meetsConditions: false } },
    'MINIMUM_TAX_BALANCE', 'minimumTaxCarryover.meetsConditions');
});

test('malformed entries and one cent above the earlier balance give field errors', () => {
  invalid({ minimumTaxCarryover: 'private' }, 'minimumTaxCarryover');
  for (const key of ['available', 'claimed', 'from2018', 'meetsConditions']) {
    for (const wrong of ['private', null, undefined, 8675309, '-0.01', '90071992547409.92']) {
      invalid({ minimumTaxCarryover: { ...carry().minimumTaxCarryover, [key]: wrong } }, 'minimumTaxCarryover.' + key);
    }
  }
  invalid(carry(z, '8675309.00', '8675309.01'), 'minimumTaxCarryover.from2018');
  invalid(carry('8675309.01', '8675309.00'), 'minimumTaxCarryover.claimed',
    'Your claim cannot exceed the unused balance on your latest CRA assessment or reassessment.');
});

// $30,000 × 14.5% − $2,338.71 = $2,011.29. SK428 $3,150 − $2,046.56 = $1,103.44.
// A $2,011.29 claim takes $1,005.65 off $1,103.44, leaving $97.79.
// Use the 2018 amount first. Part 8 line 16 is the remainder, expiring after 2025.
test.each([
  [z, 10000, 290000, 311473], ['0.01', 9999, 290000, 311471], ['99.99', 1, 290000, 296474],
  ['100.00', 0, 290000, 296473], ['100.01', 0, 289999, 296471], ['2011.29', 0, 98871, 9779],
] as const)('2018 expiry and final balance with a claim of %s', (claim, expired, next, amount) => {
  const a = estimate({ ...interest(), ...carry(claim) });
  expect(a.parts).toEqual(['Part 1', 'Part 2', 'Part 8']);
  expect(a.row(8, 11)).toBe(201129);
  expect(a.row(8, 16)).toBe(expired);
  expect(a.row(8, 17)).toBe(next);
  expect(a.note?.includes('Any unused 2018 amount expires after 2025.')).toBe(expired > 0);
  expect(a.note?.includes('You could claim up to $2,011.29')).toBe(claim !== '2011.29');
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount });
});

test('a political credit limits the claim before T1 row 125 and SK428 halves odd cents', () => {
  // $2,011.29 − $75 = $1,936.29. SK428 $1,103.44 − $968.15 = $135.29.
  const fields = { ...interest(), ...politics('100.00'), taxInstalments: '135.30' };
  invalid({ ...fields, ...carry('1936.30') }, 'minimumTaxCarryover.claimed',
    'You can claim up to $1,936.29 on line 40427. Check Part 8, lines 1 and 11 of Form T691.');
  expect(estimate({ ...fields, ...carry('1936.28') }).outcome).toEqual({ kind: 'balanceOwing', amount: 1 });
  const a = estimate({ ...fields, ...carry('1936.29') });
  expect(a.amount('40427')).toBe(193629);
  expect(a.amount('42900')).toBe(7500);
  expect(a.amount('41700')).toBe(0);
  expect(a.amount('61540', 'SK428')).toBe(96815);
  expect(a.outcome).toEqual({ kind: 'refund', amount: 1 });
  expect(estimate({ ...interest(), ...carry('1.01', '1.01', '1.01') }).row(8, 17)).toBe(0);
  invalid({ ...carry('0.01') }, 'minimumTaxCarryover.claimed');
});

test('the first cent goes to 41700, with another cent in Saskatchewan and one to carry forward', () => {
  // $340,569.54 × 50% = $170,284.77. Federal $34,520.29 − $2,338.71 = $32,181.58.
  // ($340,569.54 − $177,882) × 20.5% − $1,169.36 = $32,181.59.
  // SK $18,024.49 + $17,534.77 × 14.5% − $2,046.56 + $0.01 = $18,520.48.
  expect(estimate(gain('340569.53')).parts).toEqual([]);
  const a = estimate({ ...gain(), taxInstalments: '50702.06' });
  expect(a.parts).toEqual(['Part 1', 'Part 2', 'Part 3', 'Part 5', 'Part 6', 'Part 7', 'Part 8']);
  expect(a.amount('42900')).toBe(3218158);
  expect(a.amount('41700')).toBe(3218159);
  expect(a.amount('42800')).toBe(1852048);
  expect(a.row(8, 17)).toBe(1);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 1 });
  expect(a.note).toBe('Keep Form T691 and attach a copy if you file on paper. Your minimum tax balance for 2026 is $0.01. You may recover minimum tax when regular tax is higher. Each amount lasts 7 years after the year you paid it. Keep track of each year separately. You can use the 2025 amount from 2026 through 2032.');
  blocked({ ...gain(), ...carry('0.01') }, 'MINIMUM_TAX_SAME_YEAR', 'minimumTaxCarryover.claimed');
  expect(estimate({ ...gain(), ...carry() }).row(8, 17)).toBe(290001);
  expect(estimate({ ...gain(), ...carry(z, '90071992547409.90', z) }).row(8, 17)).toBe(Number.MAX_SAFE_INTEGER);
  invalid({ ...gain(), ...carry(z, '90071992547409.91', z) }, 'minimumTaxCarryover.available');
});

test('a political credit can make minimum tax payable without increasing Saskatchewan tax', () => {
  // At .53 the two taxes tie. A $0.75 credit lowers regular tax only. At .39
  // the minimum is one cent lower, so SK428 would have to halve a negative cent.
  const a = estimate({ ...gain('340569.53'), ...politics('1.00') });
  expect(a.row(5, 11)).toBe(75);
  expect(a.row(7, 14)).toBe(75);
  expect(a.amount('41700')).toBe(3218158);
  expect(a.amount('68', 'SK428')).toBe(0);
  blocked({ ...gain('340569.39'), ...politics('1.00') }, 'MINIMUM_TAX_NEGATIVE_SK', 'input');
});

const foreign = (two = false) => ({
  foreignIncomeConditions: true, foreignTaxConditions: true,
  foreignIncome: (two ? ['USA', 'GBR'] : ['USA']).map(country => ({ country, interest: '1000.00', dividends: z, taxPaid: '150.00' })),
});
const fees = (interestExpenses: string) => ({ investmentExpenses: { interestExpenses, carryingCharges: z, otherExpenses: z, meetsConditions: true } });
const abroad = { ...foreign(), ...interest('354195.27'), ...fees('330195.27') };

test('no unused foreign tax reminder when the special and Saskatchewan credits cover the tax paid', () => {
  // T691 Part 4 line 7 = $1,165.85 × 66.6666% = $777.23. This is below
  // the income limit and above the ordinary credit. T2036 covers the remaining $388.62.
  const a = estimate({
    ...interest('321.66'), ...fees('117615.12'), foreignIncomeConditions: true, foreignTaxConditions: true,
    foreignIncome: [{ country: 'USA', interest: '9571.74', dividends: z, taxPaid: '1165.85' }],
    capitalGains: { meetsConditions: true, dispositions: [
      { type: 'shares', proceeds: '250994.48', adjustedCostBase: z, outlaysAndExpenses: z },
    ] },
  });
  expect(a.row(5, 11)).toBeGreaterThan(0);
  expect(a.row(4, 11)).toBe(77723);
  expect(a.amount('70', 'SK428')).toBe(38862);
  expect(a.checklist.map(item => item.code)).not.toContain('FOREIGN_TAX_UNUSED');
});

test('the reminder stays when minimum tax is due and some foreign tax is still unused', () => {
  // The T2036 limit below leaves $150 − $100 − $24.11 = $25.89 unused.
  const a = estimate(abroad);
  expect(a.row(5, 11)).toBe(1);
  expect(a.row(4, 11)).toBe(10000);
  expect(a.amount('70', 'SK428')).toBe(2411);
  expect(a.checklist.map(item => item.code)).toContain('FOREIGN_TAX_UNUSED');
});

test('T2209 starts after the carryover and T2036 uses the ordinary credit without minimum tax', () => {
  // $30,000, of which $1,000 foreign. ($2,011.29 − $1,000) / 30 = $33.71.
  const a = estimate({ ...foreign(), ...interest('29000.00'), ...carry('1000.00') });
  expect(a.amount('42900')).toBe(101129);
  expect(a.amount('40500')).toBe(3371);
  expect(a.amount('2', 'T2036')).toBe(3371);
  expect(a.note).toContain('Using a carryover can reduce your foreign tax credit. Compare a smaller claim before you file.');
});

test('T691 Part 7 line 12 uses the fraction without rounding it, then T2036 uses Part 4', () => {
  // $25,000 net. Federal $1,286.29 less 1/25 = $1,234.84. AMT $1,334.85 less
  // $150 × 66.6666% = $1,234.85. Line 12 = $48.55 × 100 / 150 = $32.37.
  // SK428 68 = $48.56 / 2. Its line 69 is $2,625 − $2,046.56 + $24.28.
  // T2036 gives min($50, $602.72/25) = $24.11. Final $1,234.85 + $578.61.
  const a = estimate(abroad);
  expect(a.row(4, 11)).toBe(10000);
  expect(a.row(7, 12)).toBe(3237);
  expect(a.row(8, 17)).toBe(1619);
  expect(a.amount('68', 'SK428')).toBe(2428);
  expect(a.amount('2', 'T2036')).toBe(10000);
  expect(a.amount('70', 'SK428')).toBe(2411);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 181346 });
  // $25,000 net again. A larger add-back puts the minimum above the regular
  // tax, but the special credit of $200 exceeds two credits of $51.45.
  blocked({ ...foreign(true), ...interest('373000.00'), ...fees('350000.00') }, 'MINIMUM_TAX_FOREIGN_SPLIT', 'foreignIncome');
  // At $200,000 net each country gets the full $150. $450,000 adjusted
  // taxable income makes the minimum greater than ordinary federal tax.
  const two = estimate({ ...foreign(true), ...interest('698000.00'), ...fees('500000.00') });
  expect(two.row(4, 11)).toBe(30000);
  for (const part of ['Country 1', 'Country 2']) expect(two.amount('2', 'T2036', part)).toBe(15000);
});

const expenses = { advertising: z, insurance: z, interestAndBankCharges: '100.00', office: z, professionalFees: z,
  management: z, repairs: z, salaries: z, propertyTaxes: z, travel: z, utilities: z, other: '10.00' };
const rental = { grossRents: '100.00', expenses, personalPortion: '30.00', otherIncome: z, meetsConditions: true,
  ownershipPercent: '50', coOwnerExpenses: '20.00' };

test('T691 line 5 includes the deductible part of a mortgage processing fee', () => {
  // T776 line 8710 = $2,500 interest + $500 deductible financing fee.
  // Net rent = $1,000 − $5,500 − $3,000 = −$7,500. T691 Part 1 line 6
  // floors −$7,500 + $3,000 at zero, so line 7 adds back all $3,000.
  const a = estimate({
    capitalGains: { meetsConditions: true, dispositions: [
      { type: 'shares', proceeds: '601000.00', adjustedCostBase: '1000.00', outlaysAndExpenses: z },
    ] },
    rentalIncome: {
      grossRents: '1000.00', otherIncome: z, personalPortion: z, meetsConditions: true,
      expenses: { ...expenses, interestAndBankCharges: '3000.00', repairs: '5500.00', other: z },
      minimumTaxCarryingCharges: '3000.00',
    },
  });
  expect(a.amount('12600')).toBe(-750000);
  expect([5, 6, 7].map(n => a.row(1, n))).toEqual([300000, 0, 300000]);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 12848309 });
});

test('a rental profit makes the carrying charge split matter only on T691 lines 5 and 6', () => {
  // ($140 − $80) / 2 − $20 = $10 profit. Note 3 adds line 5 back on line 6,
  // so line 7 is zero at both ends of the $0 to $60 range.
  const fields = (minimumTaxCarryingCharges?: string) => ({ ...interest(), ...carry(),
    rentalIncome: { ...rental, grossRents: '140.00', minimumTaxCarryingCharges } });
  expect(run(fields())).toEqual({ status: 'unsupported', reasons: [{
    code: 'RENTAL_MINIMUM_TAX', field: 'rentalIncome.minimumTaxCarryingCharges', cra: 'Form T691 Part 1, lines 5 to 7',
    message: 'Enter your share of rental carrying charges for Form T691. Your rentals made a profit overall. This breakdown changes only lines 5 and 6 on Form T691. Your tax stays the same. Include the qualifying interest and financing costs you deducted this year, such as the deductible part of a mortgage processing fee. Leave out routine bank account fees and depreciation. Enter 0.00 if none apply. If unsure, check with the CRA.',
  }] });
  // ($120 − $80) / 2 − $20 = $0. Do not describe breaking even as a profit.
  expect(run({ ...fields(), rentalIncome: { ...rental, grossRents: '120.00' } })).toMatchObject({
    status: 'unsupported', reasons: [{ code: 'RENTAL_MINIMUM_TAX',
      message: 'Enter your share of rental carrying charges for Form T691. Include the qualifying interest and financing costs you deducted this year, such as the deductible part of a mortgage processing fee. Leave out routine bank account fees and depreciation. Enter 0.00 if none apply. If unsure, check with the CRA.',
    }],
  });
  const none = estimate(fields(z));
  const all = estimate(fields('60.00'));
  expect([5, 6, 7].map(n => none.row(1, n))).toEqual([0, 1000, 0]);
  expect([5, 6, 7].map(n => all.row(1, n))).toEqual([6000, 7000, 0]);
  expect(all.outcome).toEqual(none.outcome);
});

test('Part 1 needs actual carrying charges only when shown, after personal use and including 9945', () => {
  // (110 − 30) / 2 + 20 = 60 ceiling. Net rent −10. At the ceiling line 6 is 50.
  const fields = { ...interest(), ...carry() };
  const rent = (minimumTaxCarryingCharges?: unknown) => ({ rentalIncome: { ...rental, minimumTaxCarryingCharges } });
  expect(estimate({ ...interest(), ...rent() }).parts).toEqual([]);
  blocked({ ...fields, ...rent(null) }, 'RENTAL_MINIMUM_TAX', 'rentalIncome.minimumTaxCarryingCharges');
  for (const bad of ['60.01', '-0.01', 'private', 8675309]) invalid({ ...fields, ...rent(bad) }, 'rentalIncome.minimumTaxCarryingCharges');
  const a = estimate({ ...fields, ...rent('60.00') });
  expect([5, 6, 7].map(n => a.row(1, n))).toEqual([6000, 5000, 1000]);
  expect(estimate({ ...fields, ...rent(z) }).row(1, 7)).toBe(0);
  const none = { ...rental, coOwnerExpenses: z, expenses: { ...expenses, interestAndBankCharges: z, other: z, insurance: '100.00' } };
  expect(estimate({ ...fields, rentalIncome: none }).row(1, 5)).toBe(0);
  const both = { ...rental, additionalProperties: [rental] };
  expect(estimate({ ...fields, rentalIncome: { ...both, minimumTaxCarryingCharges: '120.00' } }).row(1, 7)).toBe(2000);
  invalid({ ...fields, rentalIncome: { ...both, minimumTaxCarryingCharges: '120.01' } }, 'rentalIncome.minimumTaxCarryingCharges');
});

test('line 41 requires confirmation when a balance makes Part 1 necessary', () => {
  const loss = { available: '100.00', claimed: '100.00', meetsConditions: true };
  const fields = { ...interest(), ...carry() };
  blocked({ ...fields, nonCapitalLosses: loss }, 'NON_CAPITAL_LOSS_MINIMUM_TAX', 'nonCapitalLosses.rentalOrResource');
  const a = estimate({ ...fields, nonCapitalLosses: { ...loss, rentalOrResource: false } });
  // None restricted under note 9. The $100 claim reaches the 50% add-back.
  expect([41, 48, 49, 50, 80].map(n => a.row(1, n))).toEqual([0, 10000, 0, 10000, 5000]);
});

// Compare a complete printed row, including the source of each number.
const prior = (form: FormId, line: string, part?: string) => ({ kind: 'line', ref: ref(form, line, part) });
const t = (line: string) => prior('T1', line);
const p = (part: number, n: number | string) => prior('T691', String(n), 'Part ' + part);
const input = (name: string) => ({ kind: 'input', name });
const rate = (id: string, jurisdiction = 'federal') => ({ kind: 'rate', id, jurisdiction, year: 2025 });
const blank = 'All lines in this total are blank';
const sum = (working: string) => working + '. Any other line in this total is blank';
const exceptions = 'questions.minimumTaxExceptions';
const noSurtax = 'No federal surtax applies to this Saskatchewan return';
const surtaxFacts = [input('residentOfSaskatchewanAllYear'), input(exceptions)];
const ratio = 'Line 11 × Foreign taxes* paid for special foreign tax credit (line 9 of Part 4) / Foreign taxes* paid (non-business income tax paid to a foreign country (15) plus business income tax paid to a foreign country (16))';
const limit = 'Maximum carryover that can be applied in 2025: line 9 minus line 10 (if negative, enter "0")';
const balance = 'Minimum tax carryover from previous years (2018 to 2024)';
const used = 'Minimum tax carryover applied in 2025';
const unused = 'Unapplied 2018 minimum tax carryover';
const amount2026 = 'Total minimum tax carryover available for 2026: line 15 minus line 16';
const minimum = 'Minimum amount from line 103 of Part 1';
const basic = 'Basic federal tax from line 7 of Part 2';
const special = 'Special foreign tax credit from line 11 of Part 4';

function ledger(fields: Fields) {
  const { result } = estimate(fields);
  const check = (source: ReturnType<typeof prior>, amount: number, label: string, working: string, ...basis: object[]) =>
    expect(result.lines.find(l => l.ref.form === source.ref.form && l.ref.line === source.ref.line && l.ref.part === source.ref.part))
      .toEqual({ ref: source.ref, value: { kind: 'money', amount }, label, working, basis });
  const part = (n: number) => (row: number | string, amount: number, label: string, working: string, ...basis: object[]) =>
    check(p(n, row), amount, label, working, ...basis);
  return { check, part, rows: result.lines.filter(l => l.ref.form === 'T691') };
}

test('printed copy of the first-cent calculation, from Schedule 3 to both returns', () => {
  // See the first-cent arithmetic above. Half of $2,338.71 rounds to $1,169.36.
  // The gross minimum is $162,687.54 × 20.5% = $33,350.95.
  const { check, part, rows } = ledger(gain());
  const a = part(1);
  const one = (n: number) => p(1, n);
  a(1, 17028477, 'Taxable income from line 26000 of your return (or the amount you would have entered on line 26000 if the instructions for lines 23600 and 26000 said "if negative, show in brackets")',
    '$170,284.77 minus $0.00, keeping any loss', t('23400'), t('23500'));
  a(12, 17028477, 'Add lines 1, 4, 7, and 11.', sum('Line 1'), one(1));
  a(13, 17028477, 'Amount from line 12 of the previous page', 'Part 1 line 12', one(12));
  a(15, 34056954, 'Amount from line 19700 of Schedule 3 (if negative, enter "0" on line 23). Do not include a reserve from any year before 1986.',
    'Schedule 3 line 19700', prior('Schedule 3', '19700'));
  a(19, 0, 'Add lines 16 to 18.', blank, input('capitalGains'), input(exceptions));
  a(20, 34056954, 'Line 15 minus line 19 (if negative, show in brackets)', '$340,569.54 minus $0.00', one(15), one(19));
  a(21, 17028477, 'Amount from line 12700 of your return', 'T1 line 12700', t('12700'));
  a(22, 17028477, 'Line 20 minus line 21 (if negative, do not show in brackets.)', 'Absolute difference between $340,569.54 and $170,284.77', one(20), one(21));
  a(23, 17028477, 'If line 20 is positive, enter the amount from line 22. If line 20 is negative, enter whichever is less: the amount from line 21 or line 22 (show in brackets).',
    'Line 22', one(15), one(20), one(22));
  a(27, 34056954, 'Add lines 13, 14, 23, and 26.', sum('$170,284.77 + $170,284.77'), one(13), one(23));
  a(33, 34056954, 'Line 27 plus line 32', sum('Line 27'), one(27));
  a(34, 34056954, 'Amount from line 33 of the previous page', 'Part 1 line 33', one(33));
  a(43, 0, 'Line 39 or 40, as applicable, plus line 41 and 42', blank, ...['nonCapitalLosses', 'restrictedFarmLosses', 'netCapitalLosses'].map(input));
  a(44, 34056954, 'Add lines 34, 38, and 43.', sum('$340,569.54 + $0.00'), one(34), one(43));
  a(53, 0, 'Add lines 47, 50, 51, and 52.', blank, ...['nonCapitalLosses', 'restrictedFarmLosses', 't4Slips', 'otherDues', 'childCare'].map(input));
  a(54, 0, 'Amount from line 53 of the previous page', 'Part 1 line 53', one(53));
  a(63, 0, 'Add lines 54 to 62.', sum('Line 54'), one(54));
  a(68, 0, 'Add lines 64 to 67 (11)', blank, input('investmentExpenses'));
  a(76, 0, 'Add lines 70 to 75.', blank, input('employmentExpenses'), input('t4Slips'));
  expect(rows.some(r => r.ref.part === 'Part 1' && r.ref.line === '69')).toBe(false);
  a(77, 0, 'Line 69 minus line 76', 'zero (blank) minus $0.00', one(76));
  a(78, 0, 'Add lines 63, 68, and 77.', sum('$0.00 + $0.00 + $0.00'), one(63), one(68), one(77));
  a(80, 0, 'Line 78 multiply by the percentage from line 79', '$0.00 times 50%', one(78), rate('minimumTaxAddBackRate'));
  a(81, 34056954, 'Enter the amount from line 44.', 'Part 1 line 44', one(44));
  a(82, 34056954, 'Line 80 plus line 81', sum('$0.00 + $340,569.54'), one(80), one(81));
  a(83, 34056954, 'Amount from line 82 of the previous page', 'Part 1 line 82', one(82));
  a(86, 0, 'Line 84 plus line 85', blank, ...['t3Slips', 't5Slips', 'dividendsWithoutSlip'].map(input));
  a(88, 0, 'Line 86 plus line 87', sum('Line 86'), one(86));
  a(92, 0, 'Line 88 plus line 91', sum('Line 88'), one(88));
  a(93, 34056954, 'Adjusted taxable income', '$340,569.54 minus $0.00, not below zero', one(83), one(92));
  a(94, 17788200, 'Basic exemption', 'Printed basic exemption', rate('minimumTaxBasicExemption'));
  a(95, 16268754, 'Net adjusted taxable income', '$340,569.54 minus $177,882.00, not below zero', one(93), one(94));
  a(97, 3335095, 'Gross minimum amount: line 95 multiplied by the percentage from line 96.', '$162,687.54 times 20.5%', one(95), rate('minimumTaxRate'));
  a(98, 116936, 'Net non-refundable tax credits (line 33800 of your return)', '$2,338.71 times 50%', t('33800'), rate('minimumTaxCreditRate'));
  a(102, 116936, 'Add lines 98 to 101.', sum('Line 98'), one(98));
  a(103, 3218159, 'Minimum amount', '$33,350.95 minus $1,169.36, not below zero', one(97), one(102));

  const b = part(2);
  b(1, 3452029, 'Enter the amount from line 40400 of your return', 'T1 line 40400', t('40400'));
  b(2, 233871, 'Total non-refundable tax credits (line 35000 of your return)', 'T1 line 35000', t('35000'));
  b(4, 233871, 'Line 2 plus line 3', sum('Line 2'), p(2, 2));
  b(5, 3218158, 'Tax payable before minimum tax carryover', '$34,520.29 minus $2,338.71', p(2, 1), p(2, 4));
  b(7, 3218158, 'Basic federal tax', '$32,181.58 minus zero (blank)', p(2, 5));
  const c = part(3);
  c(1, 3218158, 'Amount from line 7 of Part 2', 'Part 2 line 7', p(2, 7));
  c(4, 0, 'If you have an amount on line 3, enter that amount. If not, and you are a non-resident or deemed resident, enter the amount from line 2. Otherwise, enter "0".', noSurtax, ...surtaxFacts);
  c(6, 3218158, 'Add lines 1, 4, and 5.', sum('$32,181.58 + $0.00'), p(3, 1), p(3, 4));
  c(9, 0, 'Line 7 plus line 8', blank, ...['foreignIncome', 't3Slips', 't5Slips', exceptions].map(input));
  c(10, 3218158, 'Federal tax payable', '$32,181.58 minus $0.00, not below zero', p(3, 6), p(3, 9));
  c(14, 0, 'Add lines 11 to 13.', blank, ...['politicalContributions', 'questions.investmentTaxCredit', 'questions.labourSponsoredFunds'].map(input));
  c(15, 3218158, 'Regular net federal tax payable', '$32,181.58 minus $0.00, not below zero', p(3, 10), p(3, 14));
  const e = part(5);
  e(1, 3218159, minimum, 'Part 1 line 103', one(103));
  e(3, 3218159, 'Net minimum tax payable', '$32,181.59 minus zero (blank), not below zero', p(5, 1));
  e(4, 3218158, 'Regular net federal tax payable from line 15 of Part 3', 'Part 3 line 15', p(3, 15));
  e(6, 3218158, 'Line 4 minus line 5 (if negative, enter "0")', '$32,181.58 minus zero (blank), not below zero', p(5, 4));
  e(7, 1, 'Line 3 minus line 6 (if negative, enter "0")', '$32,181.59 minus $32,181.58, not below zero', p(5, 3), p(5, 6));
  e(10, 0, 'Line 8 minus line 9 (if negative, enter "0")', 'No investment tax credit', input('questions.investmentTaxCredit'));
  e(11, 1, 'Line 7 minus line 10 (if negative, enter "0")', '$0.01 minus $0.00, not below zero', p(5, 7), p(5, 10));
  const f = part(6);
  f(1, 3218158, basic, 'Part 2 line 7', p(2, 7));
  f(3, 3218158, 'Line 1 minus line 2 (if negative, enter "0")', '$32,181.58 minus zero (blank), not below zero', p(6, 1));
  f(4, 3218159, minimum, 'Part 1 line 103', one(103));
  f(5, 3218159, 'Enter whichever is more: amount from line 3 or line 4.', 'Greater of $32,181.58 and $32,181.59', p(6, 3), p(6, 4));
  f(7, 3218159, 'Line 5 plus line 6 (14)', sum('Line 5'), p(6, 5));
  f(8, 3218159, 'Net minimum tax payable from line 3 of Part 5', 'Part 5 line 3', p(5, 3));
  f(11, 0, 'If you have an amount on line 10, enter that amount. If not, and you are a non-resident or deemed resident, enter the amount from line 9. Otherwise, enter "0".', noSurtax, ...surtaxFacts);
  f(12, 3218159, 'Line 8 plus line 11', sum('$32,181.59 + $0.00'), p(6, 8), p(6, 11));
  f(14, 3218159, 'Enter whichever is more: amount from line 12 or line 13. Enter this amount on line 41700 of your return.',
    'Line 12. No tax on split income', p(6, 12), input('questions.splitIncome'));
  check(t('41700'), 3218159, 'Line 134 minus line 138 (if negative, enter "0")', 'Form T691 Part 6 line 14 replaces the regular calculation', p(6, 14));
  const g = part(7);
  g(1, 3218159, minimum, 'Part 1 line 103', one(103));
  g(2, 3218158, basic, 'Part 2 line 7', p(2, 7));
  g(4, 3218158, 'Line 2 plus line 3', sum('Line 2'), p(7, 2));
  g(7, 0, 'Line 5 plus line 6', blank, input(exceptions), input('politicalContributions'));
  g(8, 3218158, 'Line 4 minus line 7', '$32,181.58 minus $0.00', p(7, 4), p(7, 7));
  g(11, 0, 'Line 9 minus line 10 (if negative, enter "0")', 'No foreign tax credit', p(3, 9));
  g(12, 0, ratio, 'No eligible foreign tax paid', p(7, 11));
  g(13, 3218158, 'Line 8 plus line 12', sum('$32,181.58 + $0.00'), p(7, 8), p(7, 12));
  g(14, 1, 'Additional taxes paid for minimum tax carryover', '$32,181.59 minus $32,181.58, not below zero', p(7, 1), p(7, 13));
  check(prior('SK428', '68'), 1, 'Saskatchewan additional tax for minimum tax purposes:',
    'Form T691 Part 7: ($32,181.59 minus $32,181.58) times 50%', p(7, 1), p(7, 2), rate('minimumTaxRate', 'saskatchewan'));
  const h = part(8);
  h(1, 0, balance, 'No earlier balance', input('minimumTaxCarryover'));
  h(2, 3218158, 'Tax payable before minimum tax carryover from line 5 of Part 2', 'Part 2 line 5', p(2, 5));
  h(4, 3218158, 'Line 2 plus line 3', sum('Line 2'), p(8, 2));
  h(8, 0, 'Add lines 5 to 7', blank, input('questions.splitIncome'), input(exceptions), input('politicalContributions'));
  h(9, 3218158, 'Line 4 minus line 8', '$32,181.58 minus $0.00', p(8, 4), p(8, 8));
  h(10, 3218159, minimum, 'Part 1 line 103', one(103));
  h(11, 0, limit, '$32,181.58 minus $32,181.59, not below zero', p(8, 9), p(8, 10));
  h(12, 0, used, 'No earlier balance to claim', p(8, 1), p(8, 11));
  h(13, 0, 'Balance of minimum tax carryover available for later years, if any: line 1 minus line 12', '$0.00 minus $0.00', p(8, 1), p(8, 12));
  h(14, 1, 'Additional 2025 taxes for carryover to later years from line 14 of Part 7', 'Part 7 line 14', p(7, 14));
  h(15, 1, 'Line 13 plus line 14', sum('$0.00 + $0.01'), p(8, 13), p(8, 14));
  h(16, 0, unused, 'No 2018 balance', p(8, 1));
  h(17, 1, amount2026, '$0.01 minus $0.00', p(8, 15), p(8, 16));
  expect(rows).toHaveLength(35 + 5 + 7 + 7 + 9 + 9 + 13);
});

test('the printed credit lines use the assessment, the chosen amount and the actual limit', () => {
  // $75 credit. Use $99.99 of $100 from 2018. One cent expires. $2,900 left.
  const { check, part } = ledger({ ...interest(), ...carry('99.99'), ...politics('100.00') });
  part(2)(6, 9999, 'Minimum tax carryover applied in 2025 from line 12 of Part 8', 'Part 8 line 12', p(8, 12));
  part(2)(7, 191130, 'Basic federal tax', '$2,011.29 minus $99.99', p(2, 5), p(2, 6));
  const h = part(8);
  h(1, 300000, balance, 'Unused balance from the latest assessment or reassessment', input('minimumTaxCarryover.available'), input('minimumTaxCarryover.meetsConditions'));
  h(7, 7500, 'Amount from line 41600 of your return', 'T1 line 41600', t('41600'));
  h(8, 7500, 'Add lines 5 to 7', sum('Line 7'), p(8, 7));
  h(11, 193629, limit, '$1,936.29 minus $0.00, not below zero', p(8, 9), p(8, 10));
  h(12, 9999, used, 'Your choice, limited to the lesser of lines 1 and 11', p(8, 1), p(8, 11), input('minimumTaxCarryover.claimed'));
  h(15, 290001, 'Line 13 plus line 14', sum('Line 13'), p(8, 13));
  h(16, 1, unused, '2018 balance minus line 12, not below zero. BrightTax uses 2018 first by choice', input('minimumTaxCarryover.from2018'), p(8, 12));
  h(17, 290000, amount2026, '$2,900.01 minus $0.01', p(8, 15), p(8, 16));
  check(t('40427'), 9999, 'Minimum tax carryover (complete Form T691)', 'Form T691 Part 8 line 12', p(8, 12));
  check(prior('SK428', '61540'), 5000, 'Saskatchewan minimum tax carryover:', 'T1 line 40427: $99.99 times 50%', t('40427'), rate('minimumTaxRate', 'saskatchewan'));
  const political = ledger({ ...gain(), ...politics('1.00') });
  political.part(3)(11, 75, 'Federal political contribution tax credit from line 41000 of your return', 'T1 line 41000', t('41000'));
  political.part(7)(6, 75, 'Amount from line 41600 of your return', 'T1 line 41600', t('41600'));
});

test('the special credit and the exact share on the printed worksheets', () => {
  // $1,000 × 20.5% = $205. Part 4 uses the lesser of that and $100,
  // then the greater of $100 and $51.45. See the $32.37 fraction above.
  const { check, part } = ledger(abroad);
  part(1)(64, 33019527, 'Interest expenses on money borrowed to earn income or to purchase an annuity contract (included on line 22100 of your return)',
    'Line 22100 worksheet line 2', prior('5000-D1', '2', 'Line 22100 worksheet'));
  part(1)(67, 0, 'Investment counsel fees (included on line 22100 of your return)', 'Line 22100 worksheet line 1', prior('5000-D1', '1', 'Line 22100 worksheet'));
  part(3)(7, 5145, 'Federal foreign tax credit from Form T2209', 'T1 line 40500', t('40500'));
  const d = part(4);
  d(2, 100000, 'Foreign non-business income (on which non-business income tax was paid to a foreign country (12))',
    'Income on which foreign tax was paid, before the T2209 income ceiling', input('foreignIncome'), input('t3Slips'), input('t5Slips'));
  d(4, 100000, 'Total foreign income: add lines 1 to 3 (if negative, enter "0")', sum('Line 2'), p(4, 2));
  d(6, 20500, 'Foreign income limit for special foreign tax credit: line 4 multiplied by the percentage on line 5 (if negative, enter "0").',
    '$1,000.00 times 20.5%', p(4, 4), rate('minimumTaxForeignIncomeRate'));
  d(7, 10000, 'Total non-business income tax paid to a foreign country (12)', '$150.00 times 66.6666%', prior('T2209', '43100'), rate('minimumTaxForeignTaxRate'));
  d(9, 10000, 'Foreign taxes paid for special foreign tax credit: line 7 plus line 8 (if negative, enter "0")', sum('Line 7'), p(4, 7));
  d(10, 10000, 'Enter whichever is less: amount from line 6 or line 9.', 'Lesser of $205.00 and $100.00', p(4, 6), p(4, 9));
  d(11, 10000, 'Special foreign tax credit', 'Greater of $51.45 and $100.00', p(3, 7), p(4, 10));
  part(5)(2, 10000, special, 'Part 4 line 11', p(4, 11));
  part(7)(9, 10000, special, 'Part 4 line 11', p(4, 11));
  part(7)(10, 5145, 'Federal foreign tax credit from line 7 of Part 3', 'Part 3 line 7', p(3, 7));
  part(7)(11, 4855, 'Line 9 minus line 10 (if negative, enter "0")', '$100.00 minus $51.45, not below zero', p(7, 9), p(7, 10));
  part(7)(12, 3237, ratio, '$48.55 times $100.00 divided by $150.00', p(7, 11), p(4, 9), prior('T2209', '43100'));
  const label = 'Enter the amount from line 3 of Form T2209, unless you have to pay minimum tax.(1)';
  check(prior('T2036', '2'), 10000, label, 'Form T691 Part 4 line 11', p(4, 11));
  const two = ledger({ ...foreign(true), ...interest('698000.00'), ...fees('500000.00') });
  for (const country of ['Country 1', 'Country 2']) two.check(prior('T2036', '2', country), 15000, label,
    'Form T2209 line 3 for this country. The total equals Form T691 Part 4 line 11', prior('T2209', '3', country), p(4, 11));
});

test('dividend amounts A to C, the separate percentages and the T3 foreign gain', () => {
  // T3 115 + 138 = 253. Remove $15 and $38. Box 21 less its taxable half
  // leaves more than $100. Part 4 adds back only the $100 foreign half.
  const { part } = ledger({ t3Conditions: true, foreignTaxConditions: true, t3Slips: [{
    hasOtherBoxesOrCodes: false, box23: '100.00', box32: '115.00', box39: '10.38', box49: '100.00', box50: '138.00',
    box51: '20.73', box21: '341145.10', box25: '900.00', box34: '175.00', foreignCapitalGains: '100.00', foreignCountry: 'VARIOUS',
  }] });
  const a = part(1);
  a('A', 25300, 'Line 12000 of your return', 'T1 line 12000', t('12000'));
  a('B', 11500, 'Line 12010 of your return', 'T1 line 12010', t('12010'));
  a('C', 13800, 'Amount A minus Amount B', '$253.00 minus $115.00', p(1, 'A'), p(1, 'B'));
  a(84, 1500, 'Amount B × 13.0435%', '$115.00 times 13.0435%', p(1, 'B'), rate('minimumTaxOtherDividendRate'));
  a(85, 3800, 'Amount C × 27.5362%', '$138.00 times 27.5362%', p(1, 'C'), rate('minimumTaxEligibleDividendRate'));
  a(86, 5300, 'Line 84 plus line 85', sum('$15.00 + $38.00'), p(1, 84), p(1, 85));
  part(2)(3, 3111, 'Dividend tax credit (line 40425 of your return)', 'T1 line 40425', t('40425'));
  part(4)(3, 10000, 'Non-taxable part of foreign capital gains included in adjusted taxable income (cannot be more than line 23 of Part 1)',
    'Eligible foreign gains from T3 slips, limited to Part 1 line 23', input('t3Slips'), p(1, 23));
});

test('printed rows for signed losses and the owner’s rental charges', () => {
  const claim = { available: '100.00', claimed: '100.00', meetsConditions: true };
  const a = ledger({ ...interest(), ...carry(), ...gain('200.00'), rentalIncome: { ...rental, minimumTaxCarryingCharges: '60.00' },
    nonCapitalLosses: { ...claim, rentalOrResource: false }, netCapitalLosses: claim }).part(1);
  // $30,000 − $10 rent + $100 taxable gain − $200 prior losses. Row 7 adds back $10.
  a(1, 2989000, 'Taxable income from line 26000 of your return (or the amount you would have entered on line 26000 if the instructions for lines 23600 and 26000 said "if negative, show in brackets")',
    '$30,090.00 minus $0.00 minus $200.00, keeping any loss', t('23400'), t('23500'), t('25700'));
  a(5, 6000, 'CCA and carrying charges (2) claimed on rental and leasing property (included on line 12600 of your return)',
    'CCA $0.00 plus carrying charges $60.00', input('rentalIncome.minimumTaxCarryingCharges'));
  a(6, 5000, 'Net income from rental and leasing property before CCA and carrying charges (if negative, enter "0") (3)',
    '-$10.00 plus $60.00, not below zero', t('12600'), p(1, 5));
  a(7, 1000, 'Line 5 minus line 6 (if negative, enter "0")', '$60.00 minus $50.00, not below zero', p(1, 5), p(1, 6));
  a(41, 0, 'If you claimed non-capital losses, including restricted farm losses or farm losses, incurred in another year on line 25200 of your 2025 return (9), indicate the difference between those losses and the losses that are deductible for AMT purposes (adjusted to restrict CCA or carrying charges claimed on multiple-unit residential buildings, rental and leasing property, certified feature films or certified productions, as well as the part for resource expenditures and depletion allowances).',
    'No adjustment to the confirmed losses on line 25200', t('25200'), input('nonCapitalLosses.rentalOrResource'));
  a(42, 0, 'If you claimed net capital losses, incurred in another year on line 25300 of your 2025 return, indicate the difference between those losses and the losses that are deductible for AMT purposes. (10)',
    'The same net capital losses are deductible for minimum tax', t('25300'), input('netCapitalLosses.meetsConditions'));
  a(48, 10000, 'The amount of non-capital losses of other years, including restricted farm losses or farm losses (from line 25200 of your return)', 'T1 line 25200', t('25200'));
  a(49, 0, 'Amount from line 41', 'Part 1 line 41', p(1, 41));
  a(50, 10000, 'Line 48 minus line 49', '$100.00 minus $0.00', p(1, 48), p(1, 49));
  const loss = ledger({ ...interest(), ...carry(), capitalGains: { meetsConditions: true,
    dispositions: [{ type: 'shares', proceeds: z, adjustedCostBase: '100.00', outlaysAndExpenses: z }] } }).part(1);
  loss(23, 0, 'If line 20 is positive, enter the amount from line 22. If line 20 is negative, enter whichever is less: the amount from line 21 or line 22 (show in brackets).',
    'Line 15 is negative, so zero', p(1, 15), p(1, 20), p(1, 22));
});

test('T4 options, deferred benefits, commissions, gifts and the two CPP deductions', () => {
  // $100 + $300 for 28, plus half of $4,000 for 29. $200 + $400 for 35.
  // Of $110 in commission expenses, $10 in fees belongs on 71 alone.
  // A $200 gift gives a $29 credit, of which $23.20 remains on line 99.
  const slip = { box10: 'SK', box14: '20000.00', box16: null, box16A: null, box18: null, box20: null, box22: null,
    box24: z, box26: z, box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false };
  const a = ledger({ ...carry(), t4Slips: [
    { ...slip, box38: '600.00', box39: '100.00', box41: '200.00', box43: '600.00', box42: '500.00', box44: '75.00' },
    { ...slip, box90: '1400.00', box91: '300.00', box92: '400.00', box43: '400.00' }],
    deferredSecurityOptions: { openingBalance: '5000.00', benefitsNoLongerDeferred: '4000.00', meetsConditions: true },
    employmentExpenses: { method: 'commission', legalFees: '10.00', advertising: '100.00', lodging: z, parking: z,
      officeSupplies: z, otherExpenses: z, vehicle: null, homeOffice: null, meetsConditions: true },
    donations: { charities: '200.00', governments: z, foreignUniversities: z, unitedNationsAndForeignCharities: z,
      ecologicalAndCultural: z, ecologicalFeb2014To2015: z },
  }).part(1);
  a(28, 40000, 'Total of all amounts in boxes 39 and 91 of your T4 slips', '$100.00 + $300.00', input('t4Slips[0].box39'), input('t4Slips[1].box91'));
  a(29, 200000, 'Amount from line 2 of Form T1212, Statement of Deferred Security Options Benefits (7)',
    '$4,000.00 times 50%', prior('T1212', '65210'), rate('deferredOptionsRate'));
  a(30, 240000, 'Line 28 plus line 29', sum('$400.00 + $2,000.00'), p(1, 28), p(1, 29));
  a(32, 240000, 'Line 30 minus line 31 (if negative, enter "0")', '$2,400.00 minus zero (blank), not below zero', p(1, 30));
  a(35, 60000, 'Security options deduction under paragraph 110(1)(d.1) included on line 24900 of your return: total of all amounts in boxes 41 and 92 of your T4 slips',
    '$200.00 + $400.00', input('t4Slips[0].box41'), input('t4Slips[1].box92'));
  a(38, 60000, 'Add lines 35 to 37.', sum('Line 35'), p(1, 35));
  a(51, 7500, 'Union, professional, or like dues (line 21200 of your return)', 'T1 line 21200', t('21200'));
  a(58, 0, 'Deduction for CPP or QPP enhanced contributions on employment income from line 22215 of your return', 'T1 line 22215', t('22215'));
  a(61, 100000, 'Canadian Armed Forces personnel and police deduction from line 24400 of your return', 'T1 line 24400', t('24400'));
  a(69, 11000, 'Other employment expenses from line 22900 of your return', 'T1 line 22900', t('22900'));
  a(70, 10000, 'Employment expenses claimed and calculated as a commission employee (excluding amounts claimed as a salaried employee)',
    'Deducted commission expenses after the limit, excluding fees on line 71', t('22900'), prior('T777', '17'), t('10120'), prior('T777', '1'));
  a(71, 1000, 'Legal and accounting expenses', 'Fees included in the deduction on line 22900', prior('T777', '1'), t('22900'));
  a(76, 11000, 'Add lines 70 to 75.', sum('$100.00 + $10.00'), p(1, 70), p(1, 71));
  a(77, 0, 'Line 69 minus line 76', '$110.00 minus $110.00', p(1, 69), p(1, 76));
  a(99, 2320, 'Donations and gifts (line 34900 of your return)', '$29.00 times 80%', t('34900'), rate('minimumTaxDonationRate'));
  // Schedule 8 on $4,500 sole proprietor profit. Deduct $49.50 plus $20.
  const business = ledger({ ...carry(), selfEmployment: { kind: 'business', sales: '4500.00', otherIncome: z,
    expenses: { ...expenses, interestAndBankCharges: z, other: z, meals: z, badDebts: z, taxesLicencesMemberships: z,
      supplies: z, rent: z, fuel: z, delivery: z }, goodsSold: null, homeOffice: null, meetsConditions: true } });
  business.part(1)(57, 6950, 'Deduction for CPP or QPP contributions on self-employment income and other earnings from line 22200 of your return',
    'T1 line 22200', t('22200'));
});

test('only eligible dividends leave line 12010 blank', () => {
  const a = ledger({ ...carry(), t3Conditions: true, t3Slips: [{ hasOtherBoxesOrCodes: false, box49: '100.00', box50: '138.00', box51: '20.73' }] });
  a.part(1)('B', 0, 'Line 12010 of your return', 'All dividends are eligible', p(1, 'A'));
});

test('Part 2 line 7 at zero and a cent below it with minimum tax due', () => {
  // At $16,129 the 14.5% tax matches $2,338.71. A cent less gives $2,338.70.
  // Half of $400,000 interest brings the minimum to
  // ($216,129 − $177,882) × 20.5% − $1,169.36 = $6,671.28.
  const a = estimate({ ...interest('416129.00'), ...fees('400000.00') });
  expect(a.row(2, 7)).toBe(0);
  expect(a.amount('41700')).toBe(667128);
  blocked({ ...interest('416128.99'), ...fees('400000.00') }, 'MINIMUM_TAX_NEGATIVE_BASIC', 'input');
  // No tax due, only a balance. Keep the loss in Part 2 and floor the room in Part 8.
  const low = estimate({ ...interest('16128.99'), ...carry() });
  expect([low.row(2, 7), low.row(8, 9), low.row(8, 11), low.amount('42900')]).toEqual([-1, -1, 0, 0]);
});

test('actual rental interest can clear the screen or lead to a bill', () => {
  // Net rent −$200,000. With $25,000 of net income the full add-back
  // gives ($225,000 − $177,882) × 20.5% − $1,169.36 = $8,489.83.
  // $8,489.83 − $1,286.29 = $7,203.54. SK428 takes half of that.
  const fields = (minimumTaxCarryingCharges?: string) => ({ ...interest('225000.00'), rentalIncome: {
    grossRents: z, otherIncome: z, personalPortion: z, meetsConditions: true, minimumTaxCarryingCharges,
    expenses: { ...expenses, interestAndBankCharges: '200000.00', other: z },
  } });
  blocked(fields(), 'RENTAL_MINIMUM_TAX', 'rentalIncome.minimumTaxCarryingCharges');
  expect(estimate(fields('100.00')).parts).toEqual([]);
  const a = estimate(fields('200000.00'));
  expect(a.row(1, 6)).toBe(0);
  expect(a.row(1, 7)).toBe(20000000);
  expect(a.row(5, 11)).toBe(720354);
  expect(a.amount('68', 'SK428')).toBe(360177);
});

test('Part 8 line 11 leaves exactly one cent when the full tax is one cent above the minimum', () => {
  // $20,081.25 + 26% × ($170,284.70 − $114,750) − $2,338.71 = $32,181.56.
  // ($340,569.39 − $177,882) × 20.5% − $1,169.36 = $32,181.55.
  const fields = gain('340569.39');
  const a = estimate({ ...fields, ...carry('0.01') });
  expect([a.row(8, 9), a.row(8, 10), a.row(8, 11), a.amount('42900')]).toEqual([3218156, 3218155, 1, 3218155]);
  invalid({ ...fields, ...carry('0.02') }, 'minimumTaxCarryover.claimed',
    'You can claim up to $0.01 on line 40427. Check Part 8, lines 1 and 11 of Form T691.');
  // At a tie there is no claim room. One cent above the tie is the separate
  // same-year refusal tested earlier.
  invalid({ ...gain('340569.53'), ...carry('0.01') }, 'minimumTaxCarryover.claimed',
    'You can claim up to $0.00 on line 40427. Check Part 8, lines 1 and 11 of Form T691.');
});
