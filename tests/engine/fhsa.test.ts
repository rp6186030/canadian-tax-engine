// Expected answers come from 5000-S15 E (25), not the calculation's output.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import { checkInput } from '../../engine/input/check-input';
import { FHSA_ACTIVITY_QUESTION, FHSA_ENTRY_QUESTIONS } from '../../engine/input/sections/fhsa';
import { NO_ENTRIES } from '../../engine/input/sections/index';
import { QUESTIONS } from '../../engine/input/scope';
import { parseDollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { getLine, moneyAt, type Result } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

type Loose = Record<string, unknown>;
const read = (name: string) => JSON.parse(readFileSync(resolve(`data/2025/${name}.json`), 'utf8'));
const rateFiles = { federal: parseRateFile(read('federal')), saskatchewan: parseRateFile(read('saskatchewan')) };
const statement = (changes: Loose = {}) => ({ variableB2024: '0.00', carryforward2025: '0.00', annualLimitsPriorYears: '0.00', deductionsPriorYears: '0.00', unusedContributions: '0.00', ...changes });
const claim = (changes: Loose = {}) => ({ openedFirstIn2025: true, contributions2025: '8000.00', statement: null, amountToDeduct: null, ...changes });
const entries = (fhsa: unknown, changes: Loose = {}) => ({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false, residentOfSaskatchewanAllYear: true,
  questions: Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false])),
  t4Slips: [{ box10: 'SK', box14: '60000.00', box16: '3361.75', box16A: null, box18: '984.00', box20: null, box22: '9000.00',
    box24: null, box26: null, box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false }],
  fhsa, ...changes,
});
function estimate(fhsa: unknown, changes: Loose = {}) {
  const answer = calculateReturn(entries(fhsa, changes), rateFiles);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
const at = (result: Result, line: string) => moneyAt(result, { form: 'S15', line });
const t1 = (result: Result, line: string) => moneyAt(result, { form: 'T1', line });
const zeroClaim = claim({ openedFirstIn2025: false, contributions2025: '0.00', statement: statement(), amountToDeduct: '0.00' });

describe('Schedule 15 boundaries', () => {
  test.each(['0.01', '7999.99', '8000.00'])('first year contributions %s are fully deductible', amount => {
    // Rows 13 and 56 = contribution; row 39 = 8,000; row 51 = min(contribution, 8,000).
    const { result } = estimate(claim({ contributions2025: amount }));
    for (const line of ['68935', '3', '13', '40', '51', '56', '57']) expect(at(result, line)).toBe(parseDollars(amount));
    expect(at(result, '58')).toBe(0);
    expect(t1(result, '20805')).toBe(parseDollars(amount));
  });
  test.each(['8000.01', '16000.00'])('first year excess %s has no number', amount => {
    expect(calculateReturn(entries(claim({ contributions2025: amount })), rateFiles)).toMatchObject({ status: 'unsupported', reasons: [{ code: 'FHSA_EXCESS' }] });
  });
  test.each(['0.00', '0.01', '7999.99', '8000.00'])('a chosen deduction %s leaves the balance on row 58', amountToDeduct => {
    // Row 58 = 8,000 minus the chosen amount.
    const { result } = estimate(claim({ amountToDeduct }));
    expect(at(result, '57')).toBe(parseDollars(amountToDeduct));
    expect(at(result, '58')).toBe(800000 - parseDollars(amountToDeduct));
  });
  test.each(['8000.01', '9000.00'])('a deduction above row 51/56 is a field error: %s', amountToDeduct => {
    expect(checkInput(entries(claim({ amountToDeduct })))).toMatchObject({ status: 'invalid', problems: [{ field: 'fhsa.amountToDeduct' }] });
  });
  test.each(['15999.99', '16000.00'])('carried participation room permits %s in 2025', contributions2025 => {
    // Opened 2024, contributed nothing: carryforward 8,000; 2025 room 8,000 + 8,000.
    const { result } = estimate(claim({ openedFirstIn2025: false, contributions2025, statement: statement({ carryforward2025: '8000.00' }) }));
    expect(at(result, '39')).toBe(1600000);
    expect(at(result, '57')).toBe(parseDollars(contributions2025));
  });
  test('one cent above carried participation room is refused', () => {
    expect(checkInput(entries(claim({ openedFirstIn2025: false, contributions2025: '16000.01', statement: statement({ carryforward2025: '8000.00' }) })))).toMatchObject({ status: 'unsupported', reasons: [{ code: 'FHSA_EXCESS' }] });
  });
  test('highest real cumulative room: 2023, 2024 and 2025, never a fictional lifetime-limit claim', () => {
    // 8,000 each year, none previously deducted: row 43 = 8,000 + 16,000 = 24,000;
    // row 45 = 24,000, row 50 = 40,000, row 51/56/57 = 24,000, row 58 = 0.
    const { result } = estimate(claim({ openedFirstIn2025: false, statement: statement({ annualLimitsPriorYears: '16000.00', unusedContributions: '16000.00' }) }));
    for (const line of ['43', '45', '51', '54', '56', '57']) expect(at(result, line)).toBe(2400000);
    for (const line of ['46', '48', '50']) expect(at(result, line)).toBe(4000000);
    expect(at(result, '58')).toBe(0);
  });
  test('unused contributions can be deducted without a current contribution', () => {
    // Prior contribution 8,000, prior deduction 3,000: 5,000 remains. Current annual limit zero.
    const { result } = estimate(claim({ openedFirstIn2025: false, contributions2025: '0.00', statement: statement({ annualLimitsPriorYears: '8000.00', deductionsPriorYears: '3000.00', unusedContributions: '5000.00' }) }));
    expect(at(result, '40')).toBe(0);
    expect(at(result, '45')).toBe(500000);
    expect(at(result, '48')).toBe(3700000);
    expect(at(result, '57')).toBe(500000);
  });
  test('available contributions limit a chosen deduction even if statement limits are larger', () => {
    // A lower unused entry is accepted when uncertain; row 56, not row 51, caps the choice.
    const value = claim({ openedFirstIn2025: false, contributions2025: '1.00', statement: statement({ annualLimitsPriorYears: '8000.00', unusedContributions: '2.00' }) });
    expect(at(estimate(value).result, '57')).toBe(300);
    expect(checkInput(entries({ ...value, amountToDeduct: '3.01' }))).toMatchObject({ status: 'invalid', problems: [{ field: 'fhsa.amountToDeduct' }] });
  });
});

describe('blank, zero and refused entries', () => {
  test.each([null, zeroClaim, claim({ contributions2025: '0.00' })])('no amount rows for no contributions or unused contributions', value => {
    const answer = estimate(value);
    expect(answer.result.lines.filter(line => line.ref.form === 'S15' || line.ref.line === '20805')).toEqual([]);
    expect(answer.outcome).toEqual(estimate(null).outcome);
  });
  test('the first-opening tick survives input checking without an invented amount line', () => {
    expect(checkInput(entries(claim({ contributions2025: '0.00' })))).toMatchObject({ status: 'supported', input: { fhsa: { openedFirstIn2025: true } } });
  });
  test.each([undefined, {}, [], 'private-value', 12, claim({ statement: statement() }), claim({ openedFirstIn2025: false }), claim({ amountToDeduct: undefined })])('malformed or inconsistent entry is invalid', value => {
    expect(checkInput(entries(value)).status).toBe('invalid');
  });
  test.each(['', '1', '-1.00', '1.001', 'private-value', null, 5])('invalid contribution amount never repeats the value', contributions2025 => {
    const answer = checkInput(entries(claim({ contributions2025 })));
    expect(answer.status).toBe('invalid');
    if (contributions2025 === 'private-value') expect(JSON.stringify(answer)).not.toContain(contributions2025);
  });
  test('unknown field names and values stay out of messages', () => {
    const answer = checkInput(entries(claim({ 'private-personal-field': 'private-value' })));
    expect(answer.status).toBe('invalid');
    expect(JSON.stringify(answer)).not.toMatch(/private-personal-field|private-value/);
  });
  test.each([
    { carryforward2025: '8000.01' }, { annualLimitsPriorYears: '16000.01' },
    { annualLimitsPriorYears: '16000.00', carryforward2025: '0.01' },
    { annualLimitsPriorYears: '1.00', deductionsPriorYears: '1.01' },
    { annualLimitsPriorYears: '1.00', unusedContributions: '1.01' },
    { unusedContributions: '90071992547409.91' },
    { variableB2024: '90071992547409.91' },
  ])('impossible or overflowing statement gets field errors, never an exception', changes => {
    expect(checkInput(entries(claim({ openedFirstIn2025: false, statement: statement(changes) })))).toMatchObject({ status: 'invalid' });
  });
  test('prior excess indicated by variable B is refused', () => {
    expect(checkInput(entries(claim({ openedFirstIn2025: false, statement: statement({ variableB2024: '0.01', unusedContributions: '0.01' }) })))).toMatchObject({ status: 'unsupported', reasons: [{ code: 'FHSA_EXCESS' }] });
  });
  test.each([2008, 2009])('an active holder born %s is under 18 and refused', birthYear => {
    expect(checkInput(entries(claim(), { birthYear, t4Slips: [] }))).toMatchObject({ status: 'unsupported', reasons: [{ code: 'FHSA_UNDER_18' }] });
  });
  test('an 18-year-old is accepted and a completely empty false claim does not block a child', () => {
    expect(checkInput(entries(claim(), { birthYear: 2007 })).status).toBe('supported');
    expect(checkInput(entries(zeroClaim, { birthYear: 2008, t4Slips: [] })).status).toBe('supported');
  });
  test('other tax years are refused without applying 2025 limits', () => {
    expect(checkInput(entries(claim({ contributions2025: '9000.00' }), { taxYear: 2026 }))).toMatchObject({ status: 'unsupported', reasons: [{ code: 'TAX_YEAR_NOT_COVERED' }] });
  });
  test('the remaining activity question always prevents a number', () => {
    const questions = { ...entries(null).questions, fhsaActivity: true };
    const answer = calculateReturn(entries(null, { questions }), rateFiles);
    expect(answer).toMatchObject({ status: 'unsupported', reasons: [{ code: 'FHSA_ACTIVITY' }] });
    expect(answer).not.toHaveProperty('result');
  });
});

test('the deduction reaches the final refund and negative income is floored only where the T1 says', () => {
  // T1: 60,000 - 565 enhanced CPP - 8,000 FHSA = 51,435 taxable income.
  // Federal: 51,435 x 14.5% = 7,458.08 less 3,100.21 credits = 4,357.87.
  // SK: 51,435 x 10.5% = 5,400.68 less 2,443.53 credits = 2,957.15.
  // Total 7,315.02 less 9,000 withheld = 1,684.98 refund; without FHSA, 558.06 owing.
  const answer = estimate(claim());
  expect(t1(answer.result, '23300')).toBe(856500);
  for (const line of ['23400', '23600', '26000']) expect(t1(answer.result, line)).toBe(5143500);
  expect(t1(answer.result, '42000')).toBe(435787);
  expect(t1(answer.result, '42800')).toBe(295715);
  expect(answer.outcome).toEqual({ kind: 'refund', amount: 168498 });
  expect(estimate(null).outcome).toEqual({ kind: 'balanceOwing', amount: 55806 });
  const noIncome = estimate(claim(), { t4Slips: [] });
  expect(t1(noIncome.result, '23400')).toBe(-800000);
  expect(t1(noIncome.result, '23600')).toBe(0);
});

test('a return owing minimum tax still has no number after the FHSA deduction', () => {
  // CPP/EI-exempt pay 600,000 - dues 500,000 - FHSA 8,000 = 92,000.
  // T691 row 82 = 92,000 + 250,000 = 342,000; row 103 =
  // (342,000 - 177,882) x 20.5% - 1,276 = 32,368.19.
  // Regular federal tax = 8,319.38 + (92,000 - 57,375) x 20.5% - 2,552 = 12,865.51.
  // Part 5 row 11 = 19,502.68, positive: refuse.
  const slip = { ...entries(null).t4Slips[0], box14: '600000.00', box44: '500000.00', box16: null, box18: null, box24: '0.00', box26: '0.00' };
  const answer = calculateReturn(entries(claim(), { t4Slips: [slip] }), rateFiles);
  expect(answer).toEqual({ status: 'unsupported', reasons: [{ code: 'MINIMUM_TAX_OWED', field: 'input', cra: 'Form T691; T1 line 41700', message: 'You owe alternative minimum tax (Form T691). BrightTax cannot calculate it yet, so no amount is shown.' }] });
});

test('entry questions name the form rows and the safe answer when uncertain', () => {
  expect(FHSA_ENTRY_QUESTIONS.openedFirstIn2025).toBe('Did you open your first FHSA in 2025? Answer yes even if you made no contribution. This records the tick in Schedule 15 box 68930.');
  expect(FHSA_ENTRY_QUESTIONS.contributions2025).toBe('Enter the total in box 18 of all your 2025 T4FHSA slips. Include only your own contributions made from January 1 to December 31, 2025. Do not include contributions made in 2026. Enter "0.00" if there were none.');
  expect(FHSA_ENTRY_QUESTIONS.statement).toBe('If you opened your first FHSA before 2025, copy rows 4, 15, 42, 44 and 52 from your 2025 FHSA participation room statement. Use the statement for 2025, including any reassessment. If you opened your first FHSA in 2025, leave the statement blank. If you are unsure which statement or amounts to use, answer yes to the FHSA activity question.');
  expect(FHSA_ENTRY_QUESTIONS.amountToDeduct).toBe('How much do you want to deduct for 2025? Leave this blank to deduct the most allowed. Enter "0.00" to carry all available contributions forward. Your choice cannot exceed either Schedule 15 row 51 or row 56.');
  expect(QUESTIONS.fhsaActivity.ask).toBe(FHSA_ACTIVITY_QUESTION);
  expect(getLine(estimate(claim()).result, { form: 'T1', line: '20805' }).label).toBe('FHSA deduction (complete Schedule 15 and attach receipts)');
});
