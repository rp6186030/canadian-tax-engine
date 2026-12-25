// Invented examples from T1223, T1, SK428 and T691 E (25). All amounts below are cents.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { clergyForm } from '../../engine/federal/clergy-residence';
import { checkInput } from '../../engine/input/check-input';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax, T691_T1_LINES } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { CLERGY_QUESTIONS, clergyFollowUpQuestions } from '../../engine/input/sections/clergyResidence';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt, type FormId } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const z = '0.00';
const max = '90071992547409.91';
const slip = (box14 = '50000.00', box30 = '12000.00') => ({
  box10: 'SK', box14, box30, box16: null, box16A: null, box18: null, box20: null, box22: '7800.00',
  box24: z, box26: z, box28: { cppQpp: false, ei: false, ppip: false }, box44: null,
  box52: null, box55: null, hasOtherBoxesOrCodes: false,
});
const base = { ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions, t4Slips: [slip()] };
const supplied = { statusConfirmed: true, functionConfirmed: true, amountsConfirmed: true,
  clergyBox30: '10000.00', providedBenefit: '10000.00', ownedOrRented: null };
const home = { qualifyingIncome: '28000.00', monthsOccupied: 6, qualifyingMonths: 12, partMonths: 0,
  rentOrValue: '13000.00', otherClaims: '500.00', costsConfirmed: true };
const own = (changes = {}) => ({ ...supplied, clergyBox30: z, providedBenefit: z, ownedOrRented: { ...home, ...changes } });
const run = (clergyResidence: unknown, extra = {}) => calculateReturn({ ...base, clergyResidence, ...extra }, files);
function estimate(claim: unknown, extra = {}) {
  const a = run(claim, extra);
  if (a.status !== 'estimate') throw new Error(JSON.stringify(a));
  const money = (line: string, form: FormId = 'T1') => moneyAt(a.result, { form, line });
  const draft = createDraft(2025);
  draft.lines.push(...a.result.lines);
  return { ...a, money, minimum: checkMinimumTax(draft, files.federal, true),
    rows: a.result.lines.filter(l => l.ref.form === 'T1223' || l.ref.line === '23100') };
}
const input = (name: string) => ({ kind: 'input', name });
const entry = (name: string) => input('clergyResidence.' + name);
const b = (name: string) => entry('ownedOrRented.' + name);
const rate = (id: string) => ({ kind: 'rate', jurisdiction: 'federal', year: 2025, id: 'clergy' + id });
const prior = (line: string) => ({ kind: 'line', ref: { form: 'T1223', line } });
const row = (line: string, amount: number, label: string, working: string, ...basis: object[]) => ({
  ref: { form: line.length === 5 ? 'T1' : 'T1223', line }, label, working, basis,
  value: line === '3' || line === 'monthsOccupied' ? { kind: 'count', count: amount } : { kind: 'money', amount },
});
const confirmed = [entry('statusConfirmed'), entry('functionConfirmed'), entry('amountsConfirmed')];
const result = (line: string, amount: number) => row('23100', amount, 'Clergy residence deduction (complete Form T1223)',
  'Form T1223, ' + (line === '10' ? 'line 10' : '(' + line + ')'), prior(line));
const a = row('A', 1000000, '(A)', 'Employer-provided home and eligible utilities included in T4 box 30',
  entry('providedBenefit'), entry('clergyBox30'), ...confirmed);
const full = 'Full months in all qualifying jobs, counting each month once';
const months = (n: number, working = full) => row('3', n, 'Number of months in qualifying employment', working, b('qualifyingMonths'), b('partMonths'));

test('A moves only the clergy part of box 30. T1 and SK428 turn the balance into a refund', () => {
  // P5–8, SK428 pp1–3. 14.5% × (50,000 − 16,129 − 1,471) = 4,698.
  // 10.5% × 50,000 − rounded 10.5% × 19,491 = 3,203.44. Less 7,800 = 101.44.
  // A = 10,000. Income falls to 40,000. Tax falls by 1,450 + 1,050.
  const original = estimate(null);
  expect(original.outcome).toEqual({ kind: 'balanceOwing', amount: 10144 });
  expect(original.rows).toEqual([]);
  expect(original.money('10100')).toBe(5000000);
  const claim = estimate(supplied);
  expect(claim.rows).toEqual([a, result('A', 1000000)]);
  expect(claim.result.lines).toContainEqual(row('10100', 4000000, 'Employment income (box 14 of all T4 slips)',
    'Sum of slips: $50,000.00 minus clergy housing and utilities moved to line 10400 of $10,000.00',
    input('t4Slips[0].box14'), entry('clergyBox30'), entry('amountsConfirmed')));
  expect(claim.result.lines).toContainEqual(row('10400', 1000000, 'Other employment income',
    'T4 box 30 clergy housing and utilities $10,000.00', entry('clergyBox30'), entry('amountsConfirmed'), input('t4Slips[0].box30')));
  expect(claim.money('15000')).toBe(5000000);
  expect(claim.money('23300')).toBe(1000000);
  expect(claim.money('23600')).toBe(4000000);
  expect(claim.outcome).toEqual({ kind: 'refund', amount: 239856 });
  expect(claim.checklist).toContainEqual(expect.objectContaining({ code: 'CLERGY_RECORDS',
    message: 'Keep Form T1223 with a signed Part B from each employer. Check that you included every qualifying job and all eligible utilities. Missing amounts could reduce your deduction.' }));
});

test('B and C, every line in order with wording and sources. Fewer occupied months do not shorten line 3', () => {
  // 28,000 / 3 = 9,333.33. 12 × 1,000 capped at 10,000 wins. 13,000 − 500
  // leaves 12,500 so B = 10,000. A + B = 20,000, below the 28,000 limit.
  const ledger = [
    row('monthsOccupied', 6, 'How many months did you ordinarily occupy this residence during the year?',
      'Months ordinarily occupied, separate from months in qualifying employment', b('monthsOccupied')),
    row('1', 2800000, 'Income from qualifying employment from all eligible employers (see note 1)',
      'Qualifying T4 pay including taxable benefits and allowances once, excluding wage-loss and CPP or QPP disability payments',
      b('qualifyingIncome'), ...confirmed, b('costsConfirmed'), input('t4Slips[0].box14')),
    row('2', 933333, 'Amount from line 1 multiplied by 1/3', '$28,000.00 × 1/3, rounded once to cents', prior('1'), rate('Numerator'), rate('Denominator')),
    months(12),
    row('4', 1000000, 'Line 3 multiplied by $1,000 (maximum $10,000)', '12 × $1,000.00, maximum $10,000.00', prior('3'), rate('Monthly'), rate('Maximum')),
    row('5', 1000000, 'Enter whichever is more: line 2 or line 4.', 'Greater of $9,333.33 and $10,000.00', prior('2'), prior('4')),
    row('6', 1300000, 'Actual rent and eligible utilities paid or, if residence is owned, fair rental value including eligible utilities for the total period in the year that the residence was owned or rented and you were in qualifying employment (see note 2 and note 3)',
      'Rent or fair rental value with eligible utilities for the qualifying period', b('rentOrValue'), b('costsConfirmed')),
    row('7', 50000, 'All amounts claimed by you, or any person, for the accommodation (see note 4)',
      'Other deductions for the same home and period, including any prior claim by a partner', b('otherClaims'), b('costsConfirmed')),
    row('8', 1250000, 'Line 6 minus line 7', '$13,000.00 minus $500.00', prior('6'), prior('7')),
    row('9', 1000000, 'Enter whichever is less: Line 5 or line 8.', 'Lesser of $10,000.00 and $12,500.00', prior('5'), prior('8')),
    row('10', 1000000, 'Enter whichever is less: Line 1 or line 9. Enter this amount on line 23100 of your return.',
      'Lesser of $28,000.00 and $10,000.00', prior('1'), prior('9')),
  ];
  expect(estimate(own()).rows).toEqual([...ledger, result('10', 1000000)]);
  expect(estimate({ ...supplied, ownedOrRented: home }).rows).toEqual([a, ...ledger,
    row('C', 2000000, '(C)', '$10,000.00 plus $10,000.00, limited to qualifying income of $28,000.00', prior('A'), prior('10'), prior('1')),
    result('C', 2000000)]);
});

// Row 4 capped from month 10. Either side of the 1/3 tie, increments of
// one and two cents in pay round to zero and one cent on line 2.
test.each([
  [1, '24000.00', 800000], [9, '24000.00', 900000], [10, '24000.00', 1000000],
  [11, '24000.00', 1000000], [12, '30000.00', 1000000], [12, '30000.01', 1000000],
  [12, '30000.02', 1000001], [12, '36000.00', 1200000], [1, '999.99', 99999],
  [1, '1000.00', 100000], [1, '1000.01', 100000], [1, '0.01', 1],
] as const)('lines 2 to 10 with %i months and %s of qualifying pay', (qualifyingMonths, qualifyingIncome, expected) => {
  expect(estimate(own({ qualifyingMonths, qualifyingIncome })).money('23100')).toBe(expected);
});

test('line 7 and C boundaries, including an unsafe uncapped sum', () => {
  // 13,000 less 3,000.01 leaves 9,999.99. Equal claims leave zero.
  for (const [otherClaims, expected] of [['2999.99', 1000000], ['3000.00', 1000000], ['3000.01', 999999], ['12999.99', 1], ['13000.00', 0]]) {
    expect(estimate(own({ otherClaims })).money('23100')).toBe(expected);
  }
  // A 10,000 + B 10,000 is limited to line 1. Cap before adding at MAX too.
  for (const [qualifyingIncome, expected] of [['19999.99', 1999999], ['20000.00', 2000000], ['20000.01', 2000000]]) {
    expect(estimate({ ...supplied, ownedOrRented: { ...home, qualifyingIncome } }).money('23100')).toBe(expected);
  }
  const large = { ...supplied, providedBenefit: max, clergyBox30: max, ownedOrRented: { ...home, qualifyingIncome: max } };
  const extra = { t4Slips: [slip(max, max)] };
  const checked = checkInput({ ...base, clergyResidence: large, ...extra });
  if (checked.status !== 'supported' || !checked.input.clergyResidence) throw new Error('Expected valid T1223 inputs');
  expect(clergyForm(checked.input.clergyResidence, checked.input, createDraft(2025), files.federal).amount).toBe(Number.MAX_SAFE_INTEGER);
  // The full return has zero ordinary tax but half of MAX enters T691 row 80.
  expect(run(large, extra)).toMatchObject({ status: 'unsupported', reasons: [{ code: 'MINIMUM_TAX_OWED' }] });
});

test('part months can affect row 4 without affecting row 10', () => {
  // 9 vs 10 months changes 9,333.33 to 10,000 unless line 8 is at most 9,333.33.
  const mixed = { qualifyingMonths: 9, partMonths: 1, monthsOccupied: 0 };
  const same = estimate(own({ ...mixed, rentOrValue: '9833.33' }));
  expect(same.rows).toContainEqual(months(9, 'Full months only. Counting the part months would give the same amount on line 10'));
  expect(same.money('23100')).toBe(933333);
  expect(run(own({ ...mixed, rentOrValue: '9833.34' }))).toMatchObject({ status: 'unsupported', reasons: [{ code: 'CLERGY_PART_MONTHS' }] });
  // At ten full months row 4 already hits its maximum. At zero, one third of 28,000 beats 1,000.
  expect(estimate(own({ qualifyingMonths: 10, partMonths: 2 })).money('23100')).toBe(1000000);
  expect(estimate(own({ qualifyingMonths: 0, partMonths: 1 })).money('23100')).toBe(933333);
});

// T1223 lines 2–10. September 15: 10,500 / 3 beats 3 × 1,000 but not 4 × 1,000.
// December 10: 2,100 / 3 beats zero. With one month the rent caps 1,000 at 900.
test.each([
  ['September 15', '10500.00', '5250.00', 3, 350000, 400000],
  ['December 10', '2100.00', '900.00', 0, 70000, 90000],
] as const)('hired %s, with or without a CRA answer about line 3', (_, qualifyingIncome, rentOrValue, qualifyingMonths, no, yes) => {
  const details = { qualifyingIncome, rentOrValue, qualifyingMonths, partMonths: 1, otherClaims: z };
  for (const claim of [own(details), own({ ...details, partMonthsCount: null })]) {
    expect(run(claim)).toMatchObject({ status: 'unsupported', reasons: [{ code: 'CLERGY_PART_MONTHS',
      field: 'clergyResidence.ownedOrRented.partMonthsCount', message: 'Counting your part months changes the deduction on line 10, and Form T1223 does not say how to count them. Ask the CRA, then answer the question about part months.' }] });
  }
  for (const partMonthsCount of [true, false]) {
    const ret = estimate(own({ ...details, partMonthsCount }));
    const n = qualifyingMonths + Number(partMonthsCount);
    expect(ret.rows).toContainEqual(row('3', n, 'Number of months in qualifying employment',
      partMonthsCount ? 'Full months plus part months, as the CRA told you' : 'Full months without part months, as the CRA told you',
      b('qualifyingMonths'), b('partMonths'), b('partMonthsCount')));
    expect(ret.rows).toContainEqual(row('4', n * 100000, 'Line 3 multiplied by $1,000 (maximum $10,000)',
      n + ' × $1,000.00, maximum $10,000.00', prior('3'), rate('Monthly'), rate('Maximum')));
    expect(ret.money('10', 'T1223')).toBe(partMonthsCount ? yes : no);
    expect(ret.money('23100')).toBe(partMonthsCount ? yes : no);
  }
});

test('line 10 can change without changing (C)', () => {
  // A = 7,000. Both 7,000 + 3,500 and 7,000 + 4,000 reach the 10,500 limit.
  // At 6,999.99 the first falls a cent short, so the CRA answer matters.
  const both = { ...own({ qualifyingIncome: '10500.00', rentOrValue: '5250.00', qualifyingMonths: 3, partMonths: 1, otherClaims: z }),
    clergyBox30: '7000.00', providedBenefit: '7000.00' };
  const ret = estimate(both);
  expect(ret.rows).toContainEqual(months(3, 'Full months only. Counting the part months would give the same amount on line 23100'));
  expect(ret.money('10', 'T1223')).toBe(350000);
  expect(ret.money('C', 'T1223')).toBe(1050000);
  expect(ret.money('23100')).toBe(1050000);
  const counted = estimate({ ...both, ownedOrRented: { ...both.ownedOrRented, partMonthsCount: true } });
  expect(counted.money('10', 'T1223')).toBe(400000);
  expect(counted.money('23100')).toBe(1050000);
  expect(run({ ...both, providedBenefit: '6999.99' })).toMatchObject({ status: 'unsupported', reasons: [{ code: 'CLERGY_PART_MONTHS' }] });
});

test('T691 Part 1 row 60 tips a one-cent boundary. Owing minimum tax leaves no estimate', () => {
  // T4 and A both 1,000. S3 rounds both half gains to 169,118.09.
  // Regular = 20,081.25 + 26% × (169,118.09 − 114,750) − 14.5% × (16,129 + 1,000)
  // = 31,733.24. T691 restores the remaining gain and half of A. Minimum =
  // 20.5% × (gain + 500 − 177,882) − half of 2,483.71 = 31,733.24 then 31,733.25.
  const claim = { ...supplied, providedBenefit: '1000.00', clergyBox30: '1000.00' };
  const gain = (box18: string) => ({ t4Slips: [slip('1000.00', '1000.00')], t5Slips: [{ box18, hasOtherBoxesOrCodes: false }] });
  expect(T691_T1_LINES['23100']).toBe('used');
  const { minimum } = estimate(claim, gain('338236.17'));
  expect(minimum.part1).toMatchObject({ 1: 16911809, 60: 100000, 63: 100000, 78: 100000, 80: 50000, 82: 33873617, 103: 3173324 });
  expect(minimum.part3[15]).toBe(3173324);
  expect(minimum.part5[11]).toBe(0);
  expect(run(claim, gain('338236.18'))).toEqual({ status: 'unsupported', reasons: [{
    field: 'input', code: 'MINIMUM_TAX_OWED', cra: 'Form T691; T1 line 41700',
    message: 'You owe alternative minimum tax (Form T691). BrightTax cannot calculate it yet, so no amount is shown.',
  }] });
});

test('Part B questions 1 and 3 are alternatives within each group. Part C and notes 1–4 apply only where relevant', () => {
  expect(CLERGY_QUESTIONS).toEqual({
    statusConfirmed: [
      'Did each employer for this claim complete and sign a separate Part B of Form T1223 and tick at least one box below in question 1? Answer no if unsure.',
      '- You were a member of the clergy.',
      '- You were a regular minister of a religious denomination.',
      '- You were a member of a religious order.',
      'Check that each employer completed the questions that apply and included the required documents.',
    ],
    functionConfirmed: [
      'Did each of those employers tick at least one of these in question 3? Answer no if unsure.',
      '- You were in charge of a diocese, parish or congregation.',
      '- You ministered to a diocese, parish or congregation.',
      '- You worked exclusively in full-time administration by appointment of a religious order or religious denomination.',
    ],
    amountsConfirmed: [
      'Is all of this true for your pay and housing? Skip points that do not apply. Answer no if unsure.',
      '- All my pay from qualifying jobs is on my T4 slips, and I combined those jobs in one claim.',
      '- I entered all clergy housing and utilities that are in both box 30 and box 14. I left out other board and lodging.',
      '- The only utilities I counted are electricity, heating, water and sewer.',
      '- I entered the part for a home my employer provided that I did not own or rent, including any eligible utility allowance. If I owned or rented the home, I used section (B), even with an allowance.',
      '- If I used both sections, the periods do not overlap.',
      'Enter zero for amounts you did not receive. Do not enter box 30 again as tips or occasional earnings. A deduction for a vow of perpetual poverty belongs under other deductions on line 25600.',
    ],
    costsConfirmed: [
      'Is all of this true for your pay, months and home? Skip points that do not apply. Answer no if unsure.',
      '- Line 1 is all box 14 pay from qualifying jobs, with taxable benefits and allowances counted once. It leaves out other jobs, wage-loss payments and CPP or QPP disability benefits.',
      '- This was my main home. I entered the months I normally lived there separately from my months in qualifying work.',
      '- I counted each calendar month of qualifying work once, even with two jobs.',
      '- A part month is one where I held qualifying jobs for only part of the month. I entered part months separately, or zero if there were none.',
      '- Line 6 covers only time I lived there and was in qualifying work.',
      '- If I rented, line 6 is the rent and utilities I paid. If I or my spouse or common-law partner owned the home, it is what the home would rent for unfurnished, including utilities.',
      '- The only utilities I counted are electricity, heating, water and sewer, each counted once.',
      '- Line 7 includes every other job or business deduction anyone claimed for this home for the same period, including home office amounts deducted on T777, T2125 or T2042. It is zero if there were none.',
      '- Line 7 leaves out home office costs carried to another year and my own clergy deduction.',
      '- If my spouse or common-law partner is also a clergy member, line 6 is still the full rent or rental value.',
      '- If we both claim, the person with the higher salary goes first. Answer no if you have not settled the order.',
      '- If I go second, line 7 includes my partner\'s clergy deduction for the same period. If I go first, it leaves theirs out.',
    ],
    homeOfficeOtherJob: [
      'Does your home office serve only a job that is not part of this clergy claim? Answer no if it also serves a qualifying job, or if you are unsure.',
    ],
    partMonthsCount: [
      'Did the CRA tell you that your part months count as months on line 3? Answer yes if they count and no if they do not. If only some count, add those to your full months, take them out of your part months, and answer no. Leave this blank if you have not asked the CRA.',
    ],
    newWorkplaceDeduction: [
      'How much of line 23100 relates to your new workplace?',
      'Answer only for a moving claim when some but not all T4 pay came from the new workplace.',
      'Include T4 clergy pay on line 10400 in workplace pay. Enter zero for an unrelated claim. If unsure, leave the share blank and check with the CRA.',
    ],
  });
  expect(QUESTIONS.otherLine10400Income.ask.split('\n')).toContain('- Did you receive a clergy housing allowance or an amount for eligible utilities that is not on a T4 you entered?');
});

const secret = 'PRIVATE-VALUE';
function invalid(claim: unknown, field: string, changes = {}) {
  const answer = run(claim, changes);
  expect(answer).toMatchObject({ status: 'invalid', problems: expect.arrayContaining([expect.objectContaining({ field })]) });
  expect(JSON.stringify(answer)).not.toContain(secret);
  expect(JSON.stringify(answer)).not.toContain(max);
}
test('blank section is required, no estimate for wrong types, missing entries, unknown fields or unsafe sums', () => {
  const root = 'clergyResidence';
  invalid(undefined, root);
  for (const bad of [secret, 1, []]) {
    invalid({ ...supplied, homeOfficeOtherJob: bad }, root + '.homeOfficeOtherJob');
    invalid(own({ partMonthsCount: bad }), root + '.ownedOrRented.partMonthsCount');
  }
  invalid([], root);
  invalid({ ...supplied, [secret]: secret }, root);
  invalid(own({ [secret]: secret }), root + '.ownedOrRented');
  for (const key of Object.keys(supplied)) {
    for (const bad of [undefined, secret]) invalid({ ...supplied, [key]: bad }, root + '.' + key);
  }
  for (const key of Object.keys(home)) {
    for (const bad of [undefined, secret, null]) invalid(own({ [key]: bad }), root + '.ownedOrRented.' + key);
  }
  for (const key of ['partMonths', 'monthsOccupied', 'qualifyingMonths']) {
    for (const bad of [-1, 0.5, 13, '1']) invalid(own({ [key]: bad }), root + '.ownedOrRented.' + key);
  }
  for (const bad of ['-0.01', '90071992547409.92', '2.222', secret, 500]) {
    invalid({ ...supplied, newWorkplaceDeduction: bad }, root + '.newWorkplaceDeduction');
    invalid(own({ otherClaims: bad }), root + '.ownedOrRented.otherClaims');
  }
  invalid(own({ partMonths: 1 }), root + '.ownedOrRented.partMonths');
  invalid(own({ qualifyingMonths: 0 }), root + '.ownedOrRented.qualifyingMonths');
  invalid(own({ qualifyingIncome: '50000.01' }), root + '.ownedOrRented.qualifyingIncome');
  invalid({ ...own(), clergyBox30: '12000.01' }, root + '.clergyBox30');
  invalid({ ...own({ qualifyingIncome: '9999.99' }), clergyBox30: '10000.00' }, root + '.ownedOrRented.qualifyingIncome');
  invalid({ ...supplied, providedBenefit: '10000.01' }, root + '.providedBenefit');
  invalid({ ...supplied, providedBenefit: z }, root + '.ownedOrRented');
  invalid({ ...supplied, newWorkplaceDeduction: '0.01' }, root + '.newWorkplaceDeduction');
  invalid(supplied, root + '.clergyBox30', { t4Slips: [] });
  invalid(supplied, root + '.clergyBox30', { t4Slips: [slip('9999.99'), slip('5000.00', z)] });
  invalid(supplied, root + '.clergyBox30', { wageLossReplacement: { payments: '40000.01', contributions: z, unusedContributions: z, meetsConditions: true } });
  // Check box 14 totals, 10400, combined pay and 23300 independently at MAX + a positive amount.
  invalid(supplied, 't4Slips[1].box14', { t4Slips: [slip(max), slip('0.01', z)] });
  invalid(supplied, root + '.clergyBox30', { otherEmploymentIncome: { tips: max, occasionalEarnings: z, meetsConditions: true } });
  invalid(own(), 'otherEmploymentIncome.tips', { t4Slips: [slip(max)], otherEmploymentIncome: { tips: '0.01', occasionalEarnings: z, meetsConditions: true } });
  invalid(supplied, 'input', { investmentExpenses: { carryingCharges: max, interestExpenses: z, otherExpenses: z, meetsConditions: true } });
});

test('zero amounts and false answers leave every line and checklist item alone', () => {
  const blank = { statusConfirmed: false, functionConfirmed: false, amountsConfirmed: false, clergyBox30: z, providedBenefit: z, ownedOrRented: null };
  expect(run(blank)).toEqual(run(null));
  expect(run({ ...blank, newWorkplaceDeduction: z, ownedOrRented: {
    qualifyingIncome: z, monthsOccupied: 0, qualifyingMonths: 0, partMonths: 0, rentOrValue: z, otherClaims: z, costsConfirmed: false,
  } })).toEqual(run(null));
});

test('unsupported claims and unconfirmed conditions give reasons without numbers', () => {
  for (const [claim, code, changes] of [
    [{ ...supplied, statusConfirmed: false }, 'CLERGY_STATUS', {}],
    [{ ...supplied, functionConfirmed: false }, 'CLERGY_FUNCTION', {}],
    [{ ...supplied, ownedOrRented: home, amountsConfirmed: false }, 'CLERGY_AMOUNTS', {}],
    [own({ costsConfirmed: false }), 'CLERGY_COSTS', {}],
    [{ ...supplied, ownedOrRented: { ...home, otherClaims: '13000.01' } }, 'CLERGY_NO_REMAINDER', {}],
    [own({ otherClaims: '13000.01' }), 'CLERGY_NO_REMAINDER', {}],
    [supplied, 'OTHER_LINE_10400_INCOME', { questions: { ...questions, otherLine10400Income: true } }],
    [supplied, 'OTHER_DEDUCTIONS', { questions: { ...questions, otherDeductions: true } }],
  ] as const) {
    const answer = run(claim, changes);
    expect(answer).toMatchObject({ status: 'unsupported', reasons: [{ code }] });
    expect(answer).not.toHaveProperty('result');
    expect(answer).not.toHaveProperty('outcome');
    if (code === 'CLERGY_STATUS') expect(answer).toMatchObject({ reasons: [{ message:
      'Check your status in question 1 and the signed Part B with each employer. If you do not meet the conditions, remove this claim to continue.' }] });
    if (code === 'CLERGY_FUNCTION') expect(answer).toMatchObject({ reasons: [{ message:
      'Check your duties in question 3 of Part B with each employer. If you do not meet the conditions, remove this claim to continue.' }] });
    if (code === 'CLERGY_NO_REMAINDER') expect(answer).toMatchObject({ reasons: [{ message:
      'Other claims exceed the housing amount on line 6, so nothing is left for this home. If your employer provided a home for another part of the year, keep that claim and remove only this home. Otherwise remove the whole clergy claim.' }] });
  }
});

const move = (newWorkIncome: string) => ({ movingExpenses: {
  oldHomeToNewWorkKm: '50', newHomeToNewWorkKm: '10', transportationAndStorage: '45000.00',
  travel: z, travelAccommodation: z, travelMeals: z, temporaryAccommodation: z, temporaryMeals: z,
  leaseCancellation: z, incidentalCosts: z, vacantHomeCosts: z, realEstateCommission: z, sellingLegalFees: z,
  advertising: z, otherSellingCosts: z, buyingLegalFees: z, transferTaxes: z, soldOldHomeBecauseOfMove: false,
  reimbursementNotInIncome: z, newWorkIncome, newWorkDeductions: z, meetsConditions: true,
} });
const tips = (tips: string) => ({ otherEmploymentIncome: { tips, occasionalEarnings: z, meetsConditions: true } });
test('T1-M line 28 subtracts only the new workplace share and keeps slip pay from 10400', () => {
  // T1-M line 27 = 45,000. All pay there gives 50,000 − 10,000 = 40,000.
  // Split gives 20,000 − 4,000 = 16,000, or 20,000 if unrelated. No pay carries all costs.
  const split = { ...supplied, newWorkplaceDeduction: '4000.00' };
  for (const [claim, income, eligible] of [
    [supplied, '50000.00', 4000000], [supplied, z, 0], [split, '20000.00', 1600000],
    [{ ...supplied, newWorkplaceDeduction: z }, '20000.00', 2000000],
    [{ ...supplied, ownedOrRented: home }, '50000.00', 3000000], [own(), '50000.00', 4000000],
  ] as const) {
    const ret = estimate(claim, { ...move(income), ...tips('5.00') });
    expect(ret.money('28', 'T1-M')).toBe(eligible);
    expect(ret.money('21900')).toBe(eligible);
    expect(ret.money('30', 'T1-M')).toBe(4500000 - eligible);
    expect(ret.minimum.part1[56]).toBe(eligible);
    expect(ret.rows.filter(l => l.ref.line === '23100')).toHaveLength(1);
  }
  const moving = estimate(split, move('20000.00'));
  const line = moving.result.lines.find(l => l.ref.line === '28' && l.ref.form === 'T1-M');
  expect(line?.working).toBe('$20,000.00 minus $0.00 minus $0.00 from line 22215 minus $4,000.00 from line 23100 for this workplace. No enhanced CPP or employment expenses apply');
  expect(line?.basis).toEqual(expect.arrayContaining([entry('newWorkplaceDeduction'), prior('A'), { kind: 'line', ref: { form: 'T1', line: '10400' } }]));
  const field = 'clergyResidence.newWorkplaceDeduction';
  invalid(supplied, field, move('20000.00'));
  invalid({ ...supplied, newWorkplaceDeduction: '10000.01' }, field, move('20000.00'));
  invalid(split, field, move(z));
  invalid(split, field, move('50000.00'));
  invalid(supplied, 'movingExpenses.newWorkIncome', { ...move('50000.01'), ...tips('1.00') });
  expect(run(split, move('3999.99'))).toMatchObject({ status: 'unsupported', reasons: [{ code: 'MOVING_NEGATIVE_INCOME' }] });
});

const office = (relatedIncome: string, costs = {}) => ({ employmentExpenses: {
  legalFees: z, lodging: z, parking: z, officeSupplies: z, otherExpenses: z, vehicle: null, meetsConditions: true,
  homeOffice: { utilities: '5000.00', maintenance: z, other: z, employmentUsePercent: '10', relatedIncome, relatedDeductions: z, ...costs },
} });

test('ask the two extra questions only for the relevant entries', () => {
  const ask = (clergyResidence: unknown, extra = {}) => {
    const checked = checkInput({ ...base, clergyResidence, ...extra });
    if (checked.status !== 'supported') throw new Error('Expected valid claims');
    return clergyFollowUpQuestions(checked.input);
  };
  const both = office('15000.00');
  const part = own({ qualifyingMonths: 3, partMonths: 1 });
  const { homeOfficeOtherJob, partMonthsCount } = CLERGY_QUESTIONS;
  expect(ask(null, both)).toEqual({});
  expect(ask(own())).toEqual({});
  expect(ask(supplied, both)).toEqual({ homeOfficeOtherJob });
  expect(ask(part)).toEqual({ partMonthsCount });
  expect(ask(part, both)).toEqual({ homeOfficeOtherJob, partMonthsCount });
  expect(run(own({ partMonthsCount: true }))).toEqual(run(own()));
});

test('a pastor uses the home office only for a second job', () => {
  // T4044: that job pays 15,000. T777 deducts 6.25% of 16,000 rent = 1,000.
  // T1223: 45,000 / 3 = 15,000, equal to 16,000 less 1,000 on line 7.
  // S8 splits 3,153.50 CPP into 2,623.50 base and 530 enhanced. Taxable = 60,000 − 1,000 − 15,000 − 530.
  // Federal: 14.5% × 43,470 less rounded 14.5% × (17,600 + 2,623.50 + 984) = 3,228.06.
  // SK: 10.5% × 43,470 less rounded 10.5% × (19,491 + 2,623.50 + 984) = 2,139.01.
  const job = (pay: string, box16: string, box18: string) => ({ ...slip(pay, z), box16, box18, box22: null, box24: pay, box26: pay });
  const extra = { t4Slips: [job('45000.00', '2469.25', '738.00'), job('15000.00', '684.25', '246.00')],
    ...office('15000.00', { utilities: z, other: '16000.00', employmentUsePercent: '6.25' }) };
  const claim = own({ qualifyingIncome: '45000.00', monthsOccupied: 12, rentOrValue: '16000.00', otherClaims: '1000.00' });
  for (const entry of [claim, { ...claim, homeOfficeOtherJob: null }, { ...claim, homeOfficeOtherJob: false }]) {
    expect(run(entry, extra)).toMatchObject({ status: 'unsupported', reasons: [{ code: 'CLERGY_HOME_OFFICE',
      message: 'The clergy deduction could change the home office limit, and the CRA forms do not say which comes first. If your home office serves only a job outside this clergy claim, answer yes to that question. Otherwise check with the CRA. To continue without the home office, remove it. If you included it on Form T1223 line 7, take it off there too.' }] });
  }
  const ret = estimate({ ...claim, homeOfficeOtherJob: true }, extra);
  expect(ret.money('22900')).toBe(100000);
  expect(ret.money('7', 'T1223')).toBe(100000);
  expect(ret.money('23100')).toBe(1500000);
  expect(ret.money('26000')).toBe(4347000);
  expect(ret.outcome).toEqual({ kind: 'balanceOwing', amount: 536707 });
});

test('T777 home office limit in both orders, at equality and one cent short', () => {
  // 10% × 5,000 = 500 claimed once. Line 7 reduces 10,500 to 10,000.
  // 10,500 − 10,000 still covers 500, but 10,499.99 − 10,000 does not.
  const claim = { ...own({ rentOrValue: '10500.00' }), clergyBox30: '5000.00' };
  for (const income of ['10500.00', '50000.00']) {
    const ret = estimate(claim, office(income));
    expect(ret.money('54', 'T777')).toBe(50000);
    expect(ret.money('7', 'T1223')).toBe(50000);
    expect(ret.money('23100')).toBe(1000000);
  }
  expect(run(claim, office('10499.99'))).toMatchObject({ status: 'unsupported', reasons: [{ code: 'CLERGY_HOME_OFFICE' }] });
  // No tips. T4 pay on 10400 does not make T777 costs uncertain at the new workplace.
  const moved = estimate(claim, { ...office('50000.00'), ...move('50000.00') });
  expect(moved.money('21900')).toBe(3950000);
});

test('T1223 notes 2–4, partner goes first and business or farm workspace enters line 7 once', () => {
  // 13,000 full rental value − (8,000 partner claim + 500 same-period home office) = 4,500.
  // Part 7 of either statement limits 600 heat to 500 profit. The remaining 100 stays out.
  const homeOffice = { heat: '600.00', electricity: z, insurance: z, maintenance: z, mortgageInterest: z, propertyTaxes: z,
    other: z, personalPart: z, carriedForward: z };
  const expenses = { advertising: z, meals: z, badDebts: z, insurance: z, interestAndBankCharges: z, taxesLicencesMemberships: z,
    office: z, supplies: z, professionalFees: z, management: z, rent: z, repairs: z, salaries: z, propertyTaxes: z, travel: z, utilities: z, fuel: z, delivery: z, other: z };
  const business = { kind: 'business', sales: '500.00', otherIncome: z, expenses, goodsSold: null, homeOffice, meetsConditions: true };
  const farm = { agriPrograms: false, method: 'cash', income: { 9371: '500.00' }, expenses: {}, inventory: null, homeOffice, meetsConditions: true };
  const partner = { maritalStatus: 'married', partner: { netIncome: '60000.00', claimPartnerAmount: false, meetsConditions: false } };
  for (const [form, extra] of [['T2125', { selfEmployment: business }], ['T2042', { farming: farm }]] as const) {
    const claim = own({ otherClaims: '8500.00' });
    const ret = estimate(claim, { ...partner, ...extra });
    expect(run({ ...claim, homeOfficeOtherJob: true }, { ...partner, ...extra })).toEqual(run(claim, { ...partner, ...extra }));
    expect(ret.money('9945', form)).toBe(50000);
    expect(ret.money('23100')).toBe(450000);
  }
});

// T4002 chapter 5: deduct the whole 9,200 or 2,500 + half of 6,700 = 5,850.
// From 50,000 less that loss and 10,000 in (A), tax the remainder at 14.5% and 10.5%.
// Federal credits = 14.5% × 17,600. SK credits = 10.5% × 19,491 rounded to 2,046.56.
// Refund = 7,800 − (1,914 + 1,187.44) or 7,800 − (2,399.75 + 1,539.19).
test.each([
  ['main', -920000, 3080000, 469856],
  ['restricted', -585000, 3415000, 386106],
] as const)('a clergy home beside a %s farm loss', (lossType, allowed, taxable, refund) => {
  const farming = { agriPrograms: false, method: 'accrual', income: {}, expenses: { 9811: '9200.00' },
    inventory: null, homeOffice: null, meetsConditions: true, lossType };
  const ret = estimate(supplied, { farming });
  expect(ret.money('9946', 'T2042')).toBe(-920000);
  expect(ret.money('14100')).toBe(allowed);
  expect(ret.money('23100')).toBe(1000000);
  expect(ret.money('26000')).toBe(taxable);
  expect(ret.outcome).toEqual({ kind: 'refund', amount: refund });
});

const medical = (wageLossPlanIncome: boolean) => ({ medicalExpenses: { expenses: '10000.00', meetsConditions: true,
  attendantOrFacilityCare: false, wageLossPlanIncome } });
test('5000-D1 page 9 takes 23100 off earned income. Do not treat clergy pay as outside a T4', () => {
  // 14,390 − 10,000 = 4,390, exactly the minimum. 25% of costs net of the
  // 3% threshold exceeds 1,504 and family income is below the reduction threshold.
  for (const [pay, expected] of [['14390.00', 150400], ['14389.99', 0]] as const) {
    expect(estimate(supplied, { t4Slips: [slip(pay)], ...medical(false) }).money('45200')).toBe(expected);
  }
  // Excluding all T4 pay leaves just tips. A cash allowance of 10,000 on 10400
  // cannot prove eligibility if actual tips less the 1,000 deduction fall short.
  const cash = { ...own({ rentOrValue: '1500.00' }), clergyBox30: '10000.00' };
  const small = { t4Slips: [slip('28000.00')], ...medical(true) };
  expect(run(cash, { ...small, ...tips('5389.99') })).toMatchObject({ status: 'unsupported', reasons: [{ code: 'MEDICAL_WAGE_LOSS_PLAN' }] });
  const enough = estimate(cash, { ...small, ...tips('5390.00') });
  expect(enough.money('45200')).toBe(150400);
  expect(enough.result.lines.find(l => l.ref.line === '45200')?.working).toBe(
    '5000-D1, Line 45200 worksheet, line 16. Earned income: $15,390.00 minus $10,000.00 of T4 pay on line 10400 minus $1,000.00 for lines 20700, 21200, 22900 and 23100, not below zero, is $4,390.00; at least $4,390.00. Age and full-year residence tests met');
});

test('multiple employers, unrelated tips and wage-loss plan. The allowance is already in qualifying income', () => {
  // 20,000 + 10,000 pay, less 2,000 wage-loss = 28,000 qualifying. A third job
  // and 100 tips are unrelated. 500 unused contributions reduce 10100 only.
  const extra = { ...tips('100.00'), t4Slips: [slip('20000.00', '500.00'), slip('10000.00', '700.00'), slip('3000.00', z)],
    wageLossReplacement: { payments: '2000.00', contributions: '500.00', unusedContributions: '500.00', meetsConditions: true } };
  const claim = { ...own(), clergyBox30: '1200.00' };
  const ret = estimate(claim, extra);
  expect(ret.money('10100')).toBe(3130000);
  expect(ret.result.lines).toContainEqual(row('10400', 130000, 'Other employment income',
    'Tips and gratuities $100.00 plus occasional earnings $0.00 plus T4 box 30 clergy housing and utilities $1,200.00',
    input('otherEmploymentIncome.tips'), input('otherEmploymentIncome.occasionalEarnings'), entry('clergyBox30'),
    entry('amountsConfirmed'), input('t4Slips[0].box30'), input('t4Slips[1].box30')));
  expect(ret.money('1', 'T1223')).toBe(2800000);
  expect(ret.rows[1]?.basis).toEqual([b('qualifyingIncome'), ...confirmed, b('costsConfirmed'),
    input('t4Slips[0].box14'), input('t4Slips[1].box14'), input('t4Slips[2].box14'), input('wageLossReplacement.payments')]);
  expect(ret.money('23600')).toBe(2260000);
  invalid(own({ qualifyingIncome: '31000.01' }), 'clergyResidence.ownedOrRented.qualifyingIncome', extra);
});

test('working and earned income retain T4 housing. Net income includes the deduction', () => {
  // 10100 + 10400 = 50,000. Net after 23100 = 40,000. T778 row 6 rounds
  // 2/3 × 50,000 to 33,333.33. T929 recalculates net without its own deduction.
  const cwb = { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true, advancedBasic: z, advancedDisability: z };
  const workers = estimate(supplied, { canadaWorkersBenefit: cwb });
  expect(workers.money('5', 'Schedule 6')).toBe(5000000);
  expect(workers.money('7', 'Schedule 6')).toBe(4000000);
  const childCare = { childrenBorn2019OrLater: 1, childrenBorn2009To2018: 0, expenses: '1000.00', otherPerson: null, meetsConditions: true };
  const care = estimate(supplied, { childCare, dependentChildren: [{ netIncome: z, claim: 'none' }] });
  expect(care.money('6', 'T778')).toBe(3333333);
  expect(care.money('23600')).toBe(3900000);
  const disabilitySupports = { paid: '1000.00', reimbursed: z, schoolWeeks: 1, meetsConditions: true, otherEarnedIncome: false };
  const supports = estimate(supplied, { disabilitySupports, ...medical(false) });
  expect(supports.money('4', 'T929')).toBe(5000000);
  expect(supports.money('5', 'T929')).toBe(4000000);
  // T2222 line 12 = 20% of 5,000. Zone A basic of 365 × 11 exceeds that.
  const northernResidents = { qualifies: true, daysA: 365, daysB: 0, additionalDaysA: 0, additionalDaysB: 0, travellers: [], board: null };
  const north = estimate(supplied, { northernResidents, t4Slips: [slip('15000.00')] });
  expect(north.money('25500')).toBe(100000);
  expect(north.minimum.part1[62]).toBe(100000);
});

test('Schedule 8 stays on the slip. A zero deduction with a box 30 transfer leaves tax and benefits unchanged', () => {
  // T1223 line 6 = line 7. CPP remains based on 50,000 in box 26.
  const t4Slips = [{ ...slip(), box26: '50000.00', box16: '2766.75' }];
  const benefits = { stable: true, ccb: 'yes', cgeb: 'yes', children: [] };
  const changes = { t4Slips, benefits };
  const original = estimate(null, changes);
  const transfer = estimate({ ...own({ otherClaims: '13000.00' }), clergyBox30: '10000.00' }, changes);
  expect(transfer.result.lines.filter(l => l.ref.form === 'S8')).toEqual(original.result.lines.filter(l => l.ref.form === 'S8'));
  expect(transfer.money('22215')).toBe(46500); // (50,000 − 3,500) × 1%
  expect(transfer.outcome).toEqual(original.outcome);
  expect(transfer.benefits).toEqual(original.benefits);
  expect(transfer.benefits?.status).toBe('estimate');
  expect(estimate(supplied, changes).benefits).not.toEqual(original.benefits);
});
