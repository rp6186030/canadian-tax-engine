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
import { CLERGY_QUESTIONS } from '../../engine/input/sections/clergyResidence';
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
      'Can you confirm each point that applies to your pay and housing? Answer no if unsure.',
      '- I combined all qualifying jobs on one Form T1223 calculation.',
      '- I entered all clergy housing and eligible utilities shown in both box 30 and box 14 of my T4 slips. I left out unrelated board and lodging.',
      '- I included only electricity, heating, water and sewer as utilities.',
      '- For a home my employer provided that I did not own or rent, I entered its share of that total, including any eligible utility allowance.',
      '- For a home I owned or rented, I used section (B), even if I received a housing or utility allowance.',
      '- If I used both sections, they cover different periods with no overlap.',
      '- All my pay from qualifying jobs is on my T4 slips. Pay from other jobs does not matter here.',
      'Enter zero for an amount you did not receive. Do not enter box 30 again as tips or occasional earnings.',
      'A deduction for a vow of perpetual poverty belongs under other deductions on line 25600.',
    ],
    costsConfirmed: [
      'Can you confirm each point that applies to your owned or rented home? Answer no if unsure.',
      '- I entered all box 14 pay from qualifying jobs, including taxable benefits and allowances once. I left out other jobs, wage-loss payments and CPP or QPP disability benefits.',
      '- I entered how many months I normally lived in this main home separately from my months in qualifying work.',
      '- I counted each calendar month of qualifying work once across all jobs. I entered full months and part months separately.',
      '- A part month is one where I held qualifying jobs for only part of the month. I entered zero if there were none.',
      '- For line 6 I counted only time I lived there and was in qualifying work.',
      '- For a rental I used actual rent and eligible utilities paid.',
      '- If I or my spouse or common-law partner owned the home, I entered what it would rent for unfurnished, including eligible utilities.',
      '- I counted electricity, heating, water and sewer only, without counting anything twice.',
      '- If we are both clergy, we each used the full rent or rental value on line 6.',
      '- On line 7 I included all other job or business deductions anyone claimed for this home for the same period. I entered zero for none.',
      '- This includes home office amounts actually deducted on T777, T2125 or T2042. I left out costs carried to another year and my own clergy deduction.',
      '- If my spouse or common-law partner and I both claim, the person with the higher salary calculated their deduction first. Answer no if the order is unsettled.',
      '- If I claim second, I included my partner’s clergy deduction for this home and period on line 7. If I claim first, I left theirs out.',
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
    [own({ otherClaims: '13000.01' }), 'CLERGY_NO_REMAINDER', {}],
    [supplied, 'OTHER_LINE_10400_INCOME', { questions: { ...questions, otherLine10400Income: true } }],
    [supplied, 'OTHER_DEDUCTIONS', { questions: { ...questions, otherDeductions: true } }],
  ] as const) {
    const answer = run(claim, changes);
    expect(answer).toMatchObject({ status: 'unsupported', reasons: [{ code }] });
    expect(answer).not.toHaveProperty('result');
    expect(answer).not.toHaveProperty('outcome');
    if (code === 'CLERGY_NO_REMAINDER') expect(answer).toMatchObject({ reasons: [{ message:
      'Other claims exceed the housing amount on line 6. Nothing is left for this home. Remove this part of the claim.' }] });
  }
});
