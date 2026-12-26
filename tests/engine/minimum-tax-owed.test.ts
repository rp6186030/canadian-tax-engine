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
    '- You may have unused minimum tax from 2018 to 2024 and cannot confirm the balance or how much is from 2018.',
    '- You need the section 119 credit for a former resident of Canada.',
    '- You have resource property or flow-through shares to report in Part 9 of Form T691.',
    '- You earned business income outside Saskatchewan or have to pay income tax to more than one province or territory.',
    '- You need the federal surtax on income earned outside Canada or the federal logging tax credit.',
    '- You have a certified film property or tax shelter adjustment on Form T691.',
  ]);
  expect(minimumTaxQuestions).toEqual({
    available: [
      'How much unused alternative minimum tax do you have from 2018 to 2024?',
      '- Check your latest CRA notice of assessment or reassessment.',
      '- Leave this section blank if you have none. If you are unsure, answer yes to the minimum tax exceptions question.',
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
      '- Leave out bank service fees, loan principal and depreciation (CCA).',
      '- Enter 0.00 if none apply. If unsure, leave this blank and check Part 1, line 5 with the CRA.',
    ].join('\n'),
  });
  blocked({ questions: { ...questions, minimumTaxExceptions: true } }, 'MINIMUM_TAX_EXCEPTIONS', 'questions.minimumTaxExceptions');
});

test('a blank or zero section cannot change any amount, note or refusal', () => {
  for (const fields of [interest(), gain()]) {
    const expected = run(fields);
    expect(run({ ...fields, minimumTaxCarryover: undefined })).toEqual(expected);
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
