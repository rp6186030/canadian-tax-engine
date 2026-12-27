// T1032 E (25) pp. 1–4. The filer supplies only one side of a joint election.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { PENSION_SPLIT_QUESTIONS } from '../../engine/input/sections/pensionSplit';
import { parseRateFile } from '../../engine/rate-file';
import { calculateReturn } from '../../engine/return';

type Fields = Record<string, unknown>;
const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const zero = '0.00';
const max = '90071992547409.91';
const secret = 'PrivateMarker';
const giving = { role: 'transferring', splitAmount: '1000.00', monthsTogether: 12, meetsConditions: true };
const receiving = { role: 'receiving', splitAmount: '1000.00', taxDeducted: zero, pensionAmountFromSplit: '1000.00', meetsConditions: true };
const slip = { hasOtherBoxes: false, box016: '3000.00' };
const rsp = { hasOtherAmounts: false, meetsConditions: true, box16: '2000.00' };
const run = (pensionSplit: unknown, changes: Fields = {}) => calculateReturn({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1960, birthMonth: 12, maritalStatus: 'commonLaw',
  partner: { netIncome: '24000.00', claimPartnerAmount: false, meetsConditions: false },
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions, t4aSlips: [slip], pensionSplit, ...changes,
}, files);
function invalid(field: string, split: unknown, changes: Fields = {}) {
  const answer = run(split, changes);
  expect(answer).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field })] });
  for (const value of [secret, max, '876.54']) expect(JSON.stringify(answer)).not.toContain(value);
}

test('each role has exactly its own fields and no personal information', () => {
  for (const raw of [undefined, [], false, secret, { ...giving, [secret]: secret }, { ...giving, taxDeducted: zero },
    { ...giving, pensionAmountFromSplit: zero }, { ...receiving, monthsTogether: 1 }, { ...receiving, sin: secret },
    { ...giving, address: secret }, { ...receiving, name: secret }]) invalid('pensionSplit', raw);
  for (const role of [secret, undefined, null, false, 'both']) invalid('pensionSplit.role', { ...receiving, role });
  for (const monthsTogether of [undefined, null, secret, -1, 0, 13, 1.5, '6', NaN, Infinity]) {
    invalid('pensionSplit.monthsTogether', { ...giving, monthsTogether });
  }
  for (const split of [giving, receiving]) {
    for (const meetsConditions of [undefined, null, secret, 1]) invalid('pensionSplit.meetsConditions', { ...split, meetsConditions });
    for (const field of split === giving ? ['splitAmount'] : ['splitAmount', 'taxDeducted', 'pensionAmountFromSplit']) {
      for (const bad of [undefined, null, secret, '', 0, '-0.01', '0', '0.001', '90071992547409.92']) {
        invalid('pensionSplit.' + field, { ...split, [field]: bad });
      }
    }
  }
});

test('a zero election is identical to none even with false conditions, no partner or ambiguous tax', () => {
  // Step 5: zero on line 22 moves no tax and Step 4 moves no pension credit.
  for (const changes of [{}, { maritalStatus: 'single', partner: null }, { t4aSlips: [] },
    { t4aSlips: [{ ...slip, box028: '250.00', box022: '200.00' }] }]) {
    const none = run(null, changes);
    expect(none.status).toBe('estimate');
    expect(run({ ...giving, splitAmount: zero, meetsConditions: false }, changes)).toEqual(none);
    expect(run({ ...receiving, splitAmount: zero, pensionAmountFromSplit: zero, meetsConditions: false }, changes)).toEqual(none);
  }
  invalid('pensionSplit.taxDeducted', { ...receiving, splitAmount: zero, pensionAmountFromSplit: zero, taxDeducted: '0.01' });
  invalid('pensionSplit.pensionAmountFromSplit', { ...receiving, splitAmount: zero, pensionAmountFromSplit: '0.01' });
});

test('line 33 can be reduced only under age 65 with line 32 below $2,000', () => {
  // With RCA payments excluded, 30 = 22. Step 4 note 1 cannot increase it.
  const field = 'pensionSplit.pensionAmountFromSplit';
  const reduced = { ...receiving, pensionAmountFromSplit: '876.54' };
  invalid(field, reduced, { t4aSlips: [] });
  invalid(field, reduced, { birthYear: 1961, t4aSlips: [{ ...slip, box016: '2000.00' }] });
  invalid(field, { ...receiving, pensionAmountFromSplit: '1000.01' }, { birthYear: 1961, t4aSlips: [] });
  expect(run(reduced, { birthYear: 1961, t4aSlips: [{ ...slip, box016: '1999.99' }] }).status).toBe('estimate');
  // A copied row 36 has no printed dollar cap at row 22.
  expect(run({ ...receiving, taxDeducted: '1000.01' }).status).toBe('estimate');
});

test('only a supported couple with confirmed conditions can elect', () => {
  for (const election of [giving, receiving]) {
    expect(run({ ...election, meetsConditions: false })).toEqual({ status: 'unsupported', reasons: [{
      code: 'PENSION_SPLIT_CONDITIONS', field: 'pensionSplit.meetsConditions', cra: 'Form T1032, Steps 1 to 4',
      message: 'Check the joint election, eligible income, separation and your partner’s income after the split. BrightTax cannot handle a partner who died in 2025, either person being non-resident on December 31, or a split involving veterans benefits (T4A box 128), retirement compensation arrangements (T4A-RCA box 17) or foreign pensions that need a foreign tax credit calculation.',
    }] });
    for (const maritalStatus of ['single', 'widowed', 'separated', 'divorced']) {
      expect(run(election, { maritalStatus, partner: null })).toEqual({ status: 'unsupported', reasons: [{
        code: 'PENSION_SPLIT_PARTNER', field: 'pensionSplit', cra: 'Form T1032, page 1',
        message: 'Pension splitting needs a spouse or common-law partner. BrightTax cannot handle the death of a partner in 2025.',
      }] });
    }
    for (const key of ['partnerNonResident', 'partnerApart', 'pensionIncome', 'rrifExceptions', 'spousalPlanIncome']) {
      expect(run(election, { questions: { ...questions, [key]: true } })).toEqual({
        status: 'unsupported', reasons: [expect.objectContaining({ field: 'questions.' + key })],
      });
    }
    for (const changes of [{ statusChangedIn2025: true }, { residentOfSaskatchewanAllYear: false },
      { pensionFromSpouseDeath: true }, { t4aSlips: [{ ...slip, hasOtherBoxes: true }] }]) {
      expect(run(election, changes).status).toBe('unsupported');
    }
  }
});

test('line 35 cannot allocate positive withholding across pension and non-pension income', () => {
  const blocked = (changes: Fields, field: string) => {
    const answer = run(giving, changes);
    expect(answer).toEqual({ status: 'unsupported', reasons: expect.arrayContaining([{
      code: 'PENSION_SPLIT_MIXED_TAX', field, cra: 'Form T1032, line 35',
      message: 'This slip includes eligible pension and non-pension income. Form T1032 does not explain how to divide the tax deducted between them. Check with the CRA.',
    }]) });
    expect(JSON.stringify(answer)).not.toContain('876.54');
  };
  for (const key of ['box020', 'box028', 'box042', 'box048', 'box105', 'box130', 'box131']) {
    blocked({ t4aSlips: [{ ...slip, [key]: '876.54', box022: '0.01' }] }, 't4aSlips[0].box022');
  }
  for (const key of ['box22', 'box26', 'box28']) {
    blocked({ t4rspSlips: [{ ...rsp, [key]: '876.54', box30: '0.01' }] }, 't4rspSlips[0].box30');
  }
  for (const tax of [null, zero]) {
    expect(run(giving, { t4aSlips: [{ ...slip, box028: '1.00', box022: tax }],
      t4rspSlips: [{ ...rsp, box22: '1.00', box30: tax }] }).status).toBe('estimate');
  }
  const mixed = { t4aSlips: [slip, { hasOtherBoxes: false, box024: '2000.00', box028: '1.00', box022: '10.00' }],
    t4rspSlips: [{ ...rsp, box28: '1.00', box30: '10.00' }] };
  // No eligible amount on those two slips before 65. A recipient's own tax never enters row 35.
  expect(run(giving, { ...mixed, birthYear: 1961 }).status).toBe('estimate');
  expect(run(receiving, mixed).status).toBe('estimate');
  expect(run(null, mixed).status).toBe('estimate');
});

test('unsafe totals never become estimates or arithmetic exceptions', () => {
  // One cent above safe cents on 15000, T1032 rows 34, 35 (mixed denominator), 42 and T1 48200.
  const loss = { grossRents: '1.00', personalPortion: zero, otherIncome: zero, meetsConditions: true,
    expenses: { advertising: zero, insurance: '2.00', interestAndBankCharges: zero, office: zero, professionalFees: zero,
      management: zero, repairs: zero, salaries: zero, propertyTaxes: zero, travel: zero, utilities: zero, other: zero } };
  const cent = { ...receiving, splitAmount: '0.01', pensionAmountFromSplit: '0.01' };
  invalid('pensionSplit.splitAmount', cent,
    { t4aSlips: [], t4aOas: { box18: max, box20: null, box21: null, box22: null } });
  invalid('pensionSplit.pensionAmountFromSplit', cent, { rentalIncome: loss, t4aSlips: [{ ...slip, box016: max }] });
  invalid('t4aSlips[0].box022', giving, { rentalIncome: loss, t4aSlips: [
    { ...slip, box016: max, box018: '0.01', box018Plan: 'no', box022: '10.00' },
  ] });
  invalid('pensionSplit.taxDeducted', { ...receiving, taxDeducted: '0.01' }, { t4aSlips: [{ ...slip, box022: max }] });
  // 21000 and 23200 together exceed safe cents on 23300.
  invalid('input', { ...giving, splitAmount: '0.01' }, { t4aOas: { box18: null, box20: max, box21: null, box22: null } });
  invalid('input', { ...receiving, taxDeducted: max }, { taxInstalments: '0.01' });
  expect(run({ ...receiving, taxDeducted: max }).status).toBe('estimate');
});

test('T1032 pages 1–4, directions for both roles and what to do when unsure', () => {
  expect(PENSION_SPLIT_QUESTIONS).toEqual({
    role: `Are you and your spouse or common-law partner jointly choosing to split eligible pension income for 2025?
- Choose transferring if you are giving part of your pension income to your partner.
- Choose receiving if your partner is giving you part of theirs.
- Leave this section blank if you are not splitting. If unsure, check Form T1032 before choosing.`,
    splitAmount: 'Enter the amount you both chose on line 22 of Form T1032. Use the same amount on both copies. If unsure, check the limit on line 21 with your partner.',
    monthsTogether: `Enter 12 unless you married, became common-law or got back together in 2025.
- If you did, copy the number of months from box 68030 on line 18 of Form T1032.
- The form does not explain how to count part of a month in these cases. Check with the CRA if unsure.`,
    taxDeducted: 'Copy the tax deducted from line 36 of your completed joint Form T1032. Enter "0.00" for zero. If unsure, check Step 5 with your partner.',
    pensionAmountFromSplit: 'Copy line 33 of your completed joint Form T1032. Enter "0.00" for zero. If unsure, check note 1 in Step 4 with your partner. You may qualify for only part of the split or none of it.',
    meetsConditions: `Are all these statements true? Answer no if you are unsure.
- This is our only joint pension splitting election for 2025. We both agree on who is transferring and how much.
- Neither of us died in 2025. We were both residents of Canada for tax purposes on December 31, 2025.
- There was no period of 90 or more days in a row that included December 31, 2025, when we lived apart because of a relationship breakdown.
- The person transferring received eligible pension income in 2025. If I am receiving, I checked that line 22 does not exceed line 21 on our completed Form T1032.
- Our split involves no veterans benefits (T4A box 128) or retirement compensation arrangement payments (T4A-RCA box 17).
- If we split a foreign pension, none of the foreign tax on it counts for the Canadian foreign tax credit.
- If I am receiving a share of a foreign pension and claiming a foreign tax credit, the treaty exempts that pension in the country that paid it or I paid no tax to that country.
- I used my partner’s net income from line 23600 after the split.`,
  });
});

test('the election replaces the omitted-split reminder with partner income and filing instructions', () => {
  for (const election of [giving, receiving, null]) {
    const answer = run(election);
    if (answer.status !== 'estimate') throw new Error('Expected an estimate');
    expect(answer.checklist.filter(item => item.code.startsWith('PENSION_SPLIT'))).toEqual(election ? [
      { field: 'partner.netIncome', cra: null, code: 'PENSION_SPLIT_INCOME',
        message: 'Use your partner’s line 23600 after the split. BrightTax does not choose the best split. You can compare estimates for both returns using different amounts.' },
      { field: 'pensionSplit', cra: null, code: 'PENSION_SPLIT_SIGN',
        message: 'Both of you must sign Form T1032 by the filing due date. Keep it if filing electronically. Attach identical signed copies to both paper returns.' },
    ] : [{ field: 'partner', cra: null, code: 'PENSION_SPLIT_OMITTED',
      message: 'You and your spouse or common-law partner may be able to jointly elect to split eligible pension income on Form T1032. This estimate leaves that choice out.' }]);
  }
});

test('note 1 caps only a reduced line 33', () => {
  // $4,000 or more remaining means the whole line 30. Otherwise at most
  // $3,999.99 × 12/12 × 50% = $2,000.00 after rounding the half cent.
  const changes = { birthYear: 1961, t4aSlips: [] };
  const entry = (pensionAmountFromSplit: string) => ({ ...receiving, splitAmount: '3000.00', pensionAmountFromSplit });
  for (const value of ['1999.99', '2000.00', '3000.00']) expect(run(entry(value), changes).status).toBe('estimate');
  expect(run(entry('2000.01'), changes)).toEqual({ status: 'invalid', problems: [{
    field: 'pensionSplit.pensionAmountFromSplit',
    message: 'If line 33 is less than line 22, it cannot exceed $2,000.00. Check note 1 in Step 4 of Form T1032.',
  }] });
});
