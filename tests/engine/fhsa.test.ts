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
const ref = (line: string) => ({ form: 'Schedule 15' as const, part: Number(line) >= 41 && Number(line) <= 58 ? 'Step 3' : 'Step 2', line });
const at = (result: Result, line: string) => moneyAt(result, ref(line));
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
    expect(answer.result.lines.filter(line => line.ref.form === 'Schedule 15' || line.ref.line === '20805')).toEqual([]);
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
  expect(FHSA_ENTRY_QUESTIONS.statement).toBe('Leave the statement blank if you opened your first FHSA in 2025. You can also skip it for withdrawals alone if you made no 2025 contributions and have no unused contributions. Otherwise use your latest 2025 FHSA participation room statement for Schedule 15 lines 4, 15, 42, 44 and 52. If unsure, answer yes to the FHSA activity question.');
  expect(FHSA_ENTRY_QUESTIONS.amountToDeduct).toBe('How much do you want to deduct for 2025? Leave this blank to deduct the most allowed. Enter "0.00" to carry all available contributions forward. Your choice cannot exceed either Schedule 15 row 51 or row 56.');
  expect(QUESTIONS.fhsaActivity.ask).toBe(FHSA_ACTIVITY_QUESTION);
  expect(getLine(estimate(claim()).result, { form: 'T1', line: '20805' }).label).toBe('FHSA deduction (complete Schedule 15 and attach receipts)');
});

// Independently transcribed row labels and sources from Schedule 15 pages 2–4.
// Scenario: first FHSA opened 2025, box 18 = 8,000, maximum deduction.
// Without withdrawals or transfers: every adjustment is 0; row 40 = min(8,000,8,000),
// row 45 = 8,000, row 50 = 40,000, row 51 = 8,000, row 56 = 8,000, row 58 = 0.
const FORM_ROWS = [
  ['68935', 800000, 'Total contributions made to your FHSAs in 2025 (box 18 of your 2025 T4FHSA slips)', 'Total of your 2025 T4FHSA box 18 contributions', 'input:fhsa.contributions2025'],
  ['68940', 0, 'Total contributions made to your FHSAs in 2025 after your first qualifying withdrawal', 'No qualifying withdrawal in any year', 'input:questions.fhsaActivity'],
  ['3', 800000, 'Line 1 minus line 2', '$8,000.00 minus $0.00', 'Schedule 15:Step 2:68935,Schedule 15:Step 2:68940'],
  ['4', 0, 'Variable "B" amount of your annual FHSA limit for 2024 (from your 2025 FHSA participation room statement)', 'First FHSA opened in 2025, so no prior-year amount', 'input:fhsa.openedFirstIn2025'],
  ['5', 800000, 'Line 3 plus line 4', '$8,000.00 plus $0.00', 'Schedule 15:Step 2:3,Schedule 15:Step 2:4'],
  ['68945', 0, 'Total designated withdrawals from your FHSAs in 2025 (box 38 of your 2025 T4FHSA slips)', 'No designated withdrawal in any year', 'input:questions.fhsaActivity'],
  ['9', 0, 'Line 7 minus line 8', 'No qualifying withdrawal in any year, so all 2024 contributions were before a first qualifying withdrawal and lines 7 and 8 are equal', 'input:questions.fhsaActivity'],
  ['10', 0, 'Amount from line 2', 'Step 2, line 2 (68940)', 'Schedule 15:Step 2:68940'],
  ['11', 0, 'Line 9 plus line 10', '$0.00 plus $0.00', 'Schedule 15:Step 2:9,Schedule 15:Step 2:10'],
  ['12', 0, 'Line 6 minus line 11 (if negative, enter "0")', '$0.00 minus $0.00, not below zero', 'Schedule 15:Step 2:68945,Schedule 15:Step 2:11'],
  ['13', 800000, 'Line 5 minus line 12 (if negative, enter "0")', '$8,000.00 minus $0.00, not below zero', 'Schedule 15:Step 2:5,Schedule 15:Step 2:12'],
  ['14', 800000, 'Line 14', 'Annual amount printed on Schedule 15', 'rate:2025:federal:fhsaAnnualAmount'],
  ['15', 0, 'Your FHSA carryforward for 2025 (from your 2025 FHSA participation room statement)', 'First FHSA opened in 2025, so no prior-year amount', 'input:fhsa.openedFirstIn2025'],
  ['16', 800000, 'Line 14 plus line 15', '$8,000.00 plus $0.00', 'Schedule 15:Step 2:14,Schedule 15:Step 2:15'],
  ['17', 0, 'Total transfers from your RRSPs to your FHSAs in 2024 and prior years (from your 2025 FHSA participation room statement)', 'No RRSP-to-FHSA transfer in any year', 'input:questions.fhsaActivity'],
  ['68950', 0, 'Total transfers from your RRSPs to your FHSAs in 2025 (boxes 32 and 34 of your 2025 T4FHSA slips)', 'No RRSP-to-FHSA transfer in any year', 'input:questions.fhsaActivity'],
  ['19', 0, 'Line 17 plus line 18', '$0.00 plus $0.00', 'Schedule 15:Step 2:17,Schedule 15:Step 2:68950'],
  ['20', 0, 'Total designated transfers from your FHSAs to your RRSPs or RRIFs in 2024 and prior years (from your 2025 FHSA participation room statement)', 'No designated transfer in any year', 'input:questions.fhsaActivity'],
  ['68955', 0, 'Total designated transfers from your FHSAs to your RRSPs or RRIFs in 2025 (box 36 of your 2025 T4FHSA slips)', 'No designated transfer in any year', 'input:questions.fhsaActivity'],
  ['22', 0, 'Line 20 plus line 21', '$0.00 plus $0.00', 'Schedule 15:Step 2:20,Schedule 15:Step 2:68955'],
  ['23', 0, 'Net RRSP-to-FHSA transfer amount', '$0.00 minus $0.00', 'Schedule 15:Step 2:19,Schedule 15:Step 2:22'],
  ['24', 0, 'Amount from line 23 of the previous page', 'Step 2, line 23', 'Schedule 15:Step 2:23'],
  ['25', 0, 'Amount from line 17 of the previous page', 'Step 2, line 17', 'Schedule 15:Step 2:17'],
  ['26', 0, 'Amount from line 20 of the previous page', 'Step 2, line 20', 'Schedule 15:Step 2:20'],
  ['27', 0, 'Net RRSP-to-FHSA transfer amount for 2024 and prior years: Line 25 minus line 26', '$0.00 minus $0.00', 'Schedule 15:Step 2:25,Schedule 15:Step 2:26'],
  ['28', 0, 'Variable "H" amount of your annual FHSA limit for 2024 (from your 2025 FHSA participation room statement)', 'No transfers in any year, so the prior-year transfer adjustment is zero', 'input:questions.fhsaActivity'],
  ['29', 0, 'Line 27 minus line 28 (if negative, enter "0")', '$0.00 minus $0.00, not below zero', 'Schedule 15:Step 2:27,Schedule 15:Step 2:28'],
  ['33', 0, 'Enter whichever is less: amount from line 29 or line 32.', 'Line 29 is zero and line 32 is non-negative, so the lesser is zero', 'Schedule 15:Step 2:29,input:questions.fhsaActivity'],
  ['34', 0, 'Variable "F" amount of your annual FHSA limit for 2024 (from your 2025 FHSA participation room statement)', 'No transfers in any year, so the cumulative prior-year transfer adjustment is zero', 'input:questions.fhsaActivity'],
  ['35', 0, 'Line 33 plus line 34', '$0.00 plus $0.00', 'Schedule 15:Step 2:33,Schedule 15:Step 2:34'],
  ['36', 0, 'Line 24 minus line 35', '$0.00 minus $0.00', 'Schedule 15:Step 2:24,Schedule 15:Step 2:35'],
  ['37', 800000, 'Amount from line 16 of the previous page', 'Step 2, line 16', 'Schedule 15:Step 2:16'],
  ['38', 0, 'Amount from line 36', 'Step 2, line 36', 'Schedule 15:Step 2:36'],
  ['39', 800000, 'Line 37 minus line 38 (if negative, enter "0")', '$8,000.00 minus $0.00, not below zero', 'Schedule 15:Step 2:37,Schedule 15:Step 2:38'],
  ['40', 800000, 'Annual FHSA limit for 2025', 'Lesser of $8,000.00 and $8,000.00', 'Schedule 15:Step 2:13,Schedule 15:Step 2:39'],
  ['41', 800000, 'Annual FHSA limit from line 40', 'Step 2, line 40', 'Schedule 15:Step 2:40'],
  ['42', 0, 'Your total annual FHSA limits for 2024 and prior years (from your 2025 FHSA participation room statement)', 'First FHSA opened in 2025, so no prior-year amount', 'input:fhsa.openedFirstIn2025'],
  ['43', 800000, 'Line 41 plus line 42', '$8,000.00 plus $0.00', 'Schedule 15:Step 3:41,Schedule 15:Step 3:42'],
  ['44', 0, 'Your total FHSA deductions for 2024 and prior years (from your 2025 FHSA participation room statement)', 'First FHSA opened in 2025, so no prior-year amount', 'input:fhsa.openedFirstIn2025'],
  ['45', 800000, 'Line 43 minus line 44', '$8,000.00 minus $0.00', 'Schedule 15:Step 3:43,Schedule 15:Step 3:44'],
  ['46', 4000000, 'Lifetime FHSA limit', 'Lifetime limit printed on Schedule 15', 'rate:2025:federal:fhsaLifetimeLimit'],
  ['47', 0, 'Your FHSA deduction from line 44', 'Step 3, line 44', 'Schedule 15:Step 3:44'],
  ['48', 4000000, 'Line 46 minus line 47', '$40,000.00 minus $0.00', 'Schedule 15:Step 3:46,Schedule 15:Step 3:47'],
  ['49', 0, 'Net RRSP-to-FHSA transfer amount from line 24', 'Step 2, line 24', 'Schedule 15:Step 2:24'],
  ['50', 4000000, 'Line 48 minus line 49 (if negative, enter "0")', '$40,000.00 minus $0.00, not below zero', 'Schedule 15:Step 3:48,Schedule 15:Step 3:49'],
  ['51', 800000, 'Maximum FHSA deduction available for 2025', 'Lesser of $8,000.00 and $40,000.00', 'Schedule 15:Step 3:45,Schedule 15:Step 3:50'],
  ['52', 0, 'Your unused FHSA contributions available to deduct in future years (from your 2025 FHSA participation room statement)', 'First FHSA opened in 2025, so no prior-year amount', 'input:fhsa.openedFirstIn2025'],
  ['53', 800000, 'Amount from line 3 of page 2', 'Step 2, line 3', 'Schedule 15:Step 2:3'],
  ['54', 800000, 'Line 52 plus line 53', '$0.00 plus $8,000.00', 'Schedule 15:Step 3:52,Schedule 15:Step 3:53'],
  ['55', 0, 'Amount from line 12 of page 2', 'Step 2, line 12', 'Schedule 15:Step 2:12'],
  ['56', 800000, 'Line 54 minus line 55', '$8,000.00 minus $0.00', 'Schedule 15:Step 3:54,Schedule 15:Step 3:55'],
  ['57', 800000, 'FHSA deduction for 2025', 'The lesser of lines 51 and 56', 'Schedule 15:Step 3:51,Schedule 15:Step 3:56'],
  ['58', 0, 'Your unused FHSA contributions available to deduct in future years', '$8,000.00 minus $8,000.00', 'Schedule 15:Step 3:56,Schedule 15:Step 3:57'],
] as const;

test('every new line has its complete printed label, amount, working and sources', () => {
  const { result } = estimate(claim());
  const found = result.lines.filter(line => line.ref.form === 'Schedule 15');
  expect(found.map(line => line.ref)).toEqual(FORM_ROWS.map(([line]) => ref(line)));
  expect(found.map(line => [line.ref.line, line.value.kind === 'money' ? line.value.amount : null, line.label, line.working,
    line.basis.map(source => source.kind === 'input' ? `input:${source.name}`
      : source.kind === 'rate' ? `rate:${source.year}:${source.jurisdiction}:${source.id}` : `${source.ref.form}:${source.ref.part}:${source.ref.line}`).join(',')])).toEqual(FORM_ROWS);
  expect(getLine(result, { form: 'T1', line: '20805' })).toEqual({
    ref: { form: 'T1', line: '20805' }, label: 'FHSA deduction (complete Schedule 15 and attach receipts)',
    value: { kind: 'money', amount: 800000 }, working: 'Schedule 15 Step 3 line 57', basis: [{ kind: 'line', ref: { form: 'Schedule 15', part: 'Step 3', line: '57' } }],
  });
});

test('every alternative wording and source: a statement and an explicit deduction choice', () => {
  // Opened in 2024: contributed 4,000, deducted 1,000. In 2025: carryforward 4,000,
  // contribution 12,000, total available 15,000, choose 2,000, carry 13,000.
  const { result } = estimate(claim({ openedFirstIn2025: false, contributions2025: '12000.00', amountToDeduct: '2000.00',
    statement: statement({ carryforward2025: '4000.00', annualLimitsPriorYears: '4000.00', deductionsPriorYears: '1000.00', unusedContributions: '3000.00' }) }));
  for (const [row, name, amount] of [['4', 'variableB2024', 0], ['15', 'carryforward2025', 400000], ['42', 'annualLimitsPriorYears', 400000], ['44', 'deductionsPriorYears', 100000], ['52', 'unusedContributions', 300000]] as const) {
    expect(getLine(result, ref(row))).toMatchObject({ value: { kind: 'money', amount },
      working: 'From your 2025 FHSA participation room statement', basis: [{ kind: 'input', name: `fhsa.statement.${name}` }] });
  }
  expect(getLine(result, { form: 'Schedule 15', part: 'Step 3', line: '57' })).toMatchObject({ value: { kind: 'money', amount: 200000 },
    working: 'Your chosen deduction, no more than either line 51 or line 56', basis: [
      { kind: 'line', ref: { form: 'Schedule 15', part: 'Step 3', line: '51' } }, { kind: 'line', ref: { form: 'Schedule 15', part: 'Step 3', line: '56' } }, { kind: 'input', name: 'fhsa.amountToDeduct' },
    ] });
  expect(at(result, '58')).toBe(1300000);
});

test('every activity sentence is preserved, including prior years and the answer when unsure', () => {
  expect(FHSA_ACTIVITY_QUESTION.split('\n')).toEqual([
    'Did any of these apply to you in 2025 or earlier? Answer yes if any apply or you are unsure.',
    '',
    'Answer no to the whole list if all of this is true. In 2025 you did not open an FHSA, contribute to one or become entitled to one after a death. You have no 2025 T4FHSA slip. You were not over your FHSA participation room at any time in 2025. You have no earlier FHSA contributions left to deduct.',
    '',
    '- You made a designated withdrawal (box 38) or a designated transfer (box 36).',
    "- Money or property moved directly from an RRSP to your FHSA (box 32 or 34), or from your FHSA to someone else's plan. Leave out direct transfers from your FHSA to your own FHSA, RRSP or RRIF. If you took money out yourself and put it in another plan, that is a withdrawal. Enter it from box 22.",
    '- You became a successor holder or received or became entitled to FHSA property after a death (including box 24 or a beneficiary’s box 26).',
    '- Your FHSA participation period ended before 2025 because you turned 71 before then or made your first qualifying withdrawal in 2023.',
    '- Your contributions and RRSP transfers went over your FHSA participation room at any time, even if you later removed the excess. Before you compare, subtract any taxable withdrawals you had already made that year. If you opened your first FHSA in 2025, your room for 2025 is $8,000. Otherwise use the room on your 2025 CRA statement, which includes room from taxable withdrawals in earlier years.',
    '- You want to claim a deduction on line 23200 for an amount in brackets in box 28.',
    '- You have other FHSA amounts to report that you have not entered here.',
    '- When you opened your first FHSA, you were under 18 or were not a resident of Canada. Also answer yes if you were over 71 at the end of that year.',
    '- Before opening your first FHSA, you lived in a home you owned or jointly owned as your main home. Count only the part of that year before opening and the four preceding calendar years. Include homes outside Canada.',
    '- During that same period, you lived in a main home owned or jointly owned by the spouse or common-law partner you had when you opened your first FHSA. Include homes outside Canada.',
  ]);
});

test('a 2023 buyer who closed the FHSA and has only a T4 for 2025 can skip the list', () => {
  // Schedule 15 p1: no slip, opening, contribution, death entitlement, excess or unused amount.
  // The skip instruction must precede the line about the first withdrawal in 2023.
  const question = QUESTIONS.fhsaActivity.ask;
  expect(question.indexOf('Answer no to the whole list')).toBeGreaterThan(0);
  expect(question.indexOf('first qualifying withdrawal in 2023')).toBeGreaterThan(question.indexOf('Answer no to the whole list'));
  const { result, outcome, checklist } = estimate(null, { questions: { ...entries(null).questions, fhsaActivity: false } });
  expect(result.lines.some(({ ref }) => ref.form === 'Schedule 15' || ['12905', '12906', '20805'].includes(ref.line))).toBe(false);
  expect(checklist.some(item => item.code.startsWith('FHSA'))).toBe(false);
  // The T4-only balance from the federal and Saskatchewan calculation above.
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 55806 });
});

describe('every supported income-dependent item reads the reduced net income', () => {
  const exemptPay = (box14: string) => [{ ...entries(null).t4Slips[0], box14, box16: null, box18: null, box24: '0.00', box26: '0.00' }];
  test('basic personal amount phaseout uses the income after FHSA', () => {
    // 5000-D1 p3: without deduction, 16,129 - round(8,000/75,532 x 1,591) = 15,960.49.
    // Deducting 8,000 leaves exactly 177,882, so the full 16,129 applies.
    const changes = { t4Slips: exemptPay('185882.00') };
    expect(t1(estimate(null, changes).result, '30000')).toBe(1596049);
    expect(t1(estimate(claim(), changes).result, '30000')).toBe(1612900);
  });
  test('donation income limit and both donation credits follow FHSA', () => {
    // Schedule 9 p1: 60,000 - 8,000 = 52,000; 75% = 39,000 donation limit.
    // Federal: 200 x 14.5% + 38,800 x 29% = 11,281. SK428: 21 + 38,800 x 14.5% = 5,647.
    const changes = { t4Slips: exemptPay('60000.00'), donations: { charities: '50000.00', governments: '0.00', foreignUniversities: '0.00', unitedNationsAndForeignCharities: '0.00', ecologicalAndCultural: '0.00', ecologicalFeb2014To2015: '0.00' } };
    const { result } = estimate(claim(), changes);
    expect(moneyAt(result, { form: 'Schedule 9', line: '34000' })).toBe(3900000);
    expect(t1(result, '34900')).toBe(1128100);
    expect(moneyAt(result, { form: 'SK428', line: '58969' })).toBe(564700);
    expect(moneyAt(estimate(null, changes).result, { form: 'Schedule 9', line: '34000' })).toBe(4500000);
  });
  test('medical thresholds and refundable supplement use reduced income, without reducing earned income', () => {
    // T1 p6/SK428 p2: 3% of (50,000 - 8,000) = 1,260, leaving 3,740 eligible.
    // D1 p9: 3,740 x 25% - (42,000 - 33,294) x 5% = 499.70.
    const medicalExpenses = { expenses: '5000.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false };
    const { result } = estimate(claim(), { t4Slips: exemptPay('50000.00'), medicalExpenses });
    expect(t1(result, '33200')).toBe(374000);
    expect(moneyAt(result, { form: 'SK428', line: '58769' })).toBe(374000);
    expect(t1(result, '45200')).toBe(49970);
    // Only 20700/21200/22900/23100 reduce D1 earned income, not FHSA. Earnings 5,000
    // still clear 4,390 although net is -3,000. Threshold 0; 5,000 x 25% = 1,250.
    const low = estimate(claim(), { t4Slips: exemptPay('5000.00'), medicalExpenses }).result;
    expect(t1(low, '45200')).toBe(125000);
    expect(moneyAt(low, { form: '5000-D1', part: 'Line 45200 worksheet', line: '1' })).toBe(-300000);
  });
  test('CWB changes adjusted net income but keeps working income', () => {
    // S6 pp3–4: 40,000 exceeds 37,742; after FHSA, AFNI 32,000.
    // min((40,000 - 3,000) x 27%, 1,633) - (32,000 - 26,855) x 15% = 861.25.
    const canadaWorkersBenefit = { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true, advancedBasic: '0.00', advancedDisability: '0.00' };
    const changes = { t4Slips: exemptPay('40000.00'), canadaWorkersBenefit };
    const { result } = estimate(claim(), changes);
    expect(moneyAt(result, { form: 'Schedule 6', line: '5' })).toBe(4000000);
    expect(moneyAt(result, { form: 'Schedule 6', line: '15' })).toBe(3200000);
    expect(t1(result, '45300')).toBe(86125);
    expect(t1(estimate(null, changes).result, '45300')).toBe(0);
    // Low income: 5,000 working income gives (5,000 - 3,000) x 27% = 540;
    // signed net -3,000 reaches row 7, then row 12 floors it to zero.
    const low = estimate(claim(), { t4Slips: exemptPay('5000.00'), canadaWorkersBenefit }).result;
    expect(moneyAt(low, { form: 'Schedule 6', line: '7' })).toBe(-300000);
    expect(moneyAt(low, { form: 'Schedule 6', line: '15' })).toBe(0);
    expect(t1(low, '45300')).toBe(54000);
  });
  test('tuition use falls with taxable income and leaves more carried forward', () => {
    // Schedule 11 rows 12–17: taxable 20,000 less federal credit amounts 17,600
    // needs 2,400 of tuition. After FHSA, taxable 12,000 needs none of the 5,000 carryforward.
    const tuition = { canadianFees: '0.00', foreignFees: '0.00', unusedFederal: '5000.00', unusedSaskatchewan: '0.00', trainingCreditLimit: '0.00', trainingCreditClaimed: '0.00', transferredOut: '0.00', monthsPartTime: 0, monthsFullTime: 0, disabilityOrImpairment: false, livedInSaskatchewanAtEndOf2024: true };
    const changes = { t4Slips: exemptPay('20000.00'), tuition };
    expect(t1(estimate(null, changes).result, '32300')).toBe(240000);
    const { result } = estimate(claim(), changes);
    expect(t1(result, '32300')).toBe(0);
    expect(moneyAt(result, { form: 'Schedule 11', line: '25' })).toBe(500000);
  });
});
