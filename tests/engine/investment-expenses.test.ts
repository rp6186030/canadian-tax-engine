// Expected answers below are worked from the printed 2025 forms, not engine output.
import { expectMinimumTax } from './minimum-tax-assertions';
import { describe, expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax, T691_T1_LINES } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { INVESTMENT_EXPENSES_QUESTION } from '../../engine/input/sections/investmentExpenses';
import { parseDollars as dollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { calculateReturn } from '../../engine/return';
import type { FormId, ResultLine } from '../../engine/result';

type Loose = Record<string, unknown>;
const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(saskatchewan) };
const claim = (changes: Loose = {}) => ({ carryingCharges: '0.00', interestExpenses: '1000.00', otherExpenses: '0.00', meetsConditions: true, ...changes });
const slip = (changes: Loose = {}) => ({
  box10: 'SK', box14: '50000.00', box16: null, box16A: null, box18: null, box20: null, box22: '7800.00',
  box24: '0.00', box26: '0.00', box28: { cppQpp: false, ei: false, ppip: false }, box44: null,
  box52: null, box55: null, hasOtherBoxesOrCodes: false, ...changes,
});
const entries = (investmentExpenses: unknown = claim(), changes: Loose = {}) => ({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true,
  questions: Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false])),
  t4Slips: [slip()], investmentExpenses, ...changes,
});
function estimate(raw = entries()) {
  const answer = calculateReturn(raw, files);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
const row = (lines: readonly ResultLine[], line: string, form: FormId = 'T1', part?: string) =>
  lines.find(found => found.ref.form === form && found.ref.part === part && found.ref.line === line);
const money = (value: string) => ({ kind: 'money', amount: dollars(value) });
const amount = (lines: readonly ResultLine[], line: string, form: FormId = 'T1', part?: string) => row(lines, line, form, part)?.value;
const part = 'Line 22100 worksheet';
const ref = (line: string) => ({ form: '5000-D1' as const, part, line });

describe('22100 full ledger and zero entries', () => {
  test('every printed label, working and source for all five new lines', () => {
    // 5000-D1 p2: 100.25 + 200.50 + 300.75 = 601.50, carried to T1 p4 row46.
    const lines = estimate(entries(claim({ carryingCharges: '100.25', interestExpenses: '200.50', otherExpenses: '300.75' }))).result.lines;
    for (const [line, label, name, value] of [
      ['1', 'Total carrying charges', 'carryingCharges', '100.25'],
      ['2', 'Total interest expenses', 'interestExpenses', '200.50'],
      ['3', 'Total other expenses', 'otherExpenses', '300.75'],
    ]) expect(row(lines, line!, '5000-D1', part)).toEqual({ ref: ref(line!), label, value: money(value!),
      working: 'The amount entered', basis: [{ kind: 'input', name: `investmentExpenses.${name}` }] });
    expect(row(lines, '4', '5000-D1', part)).toEqual({ ref: ref('4'),
      label: 'Add lines 1 to 3. Enter this amount on line 22100 of your return.', value: money('601.50'),
      working: '$100.25 + $200.50 + $300.75. Any other line in this total is blank',
      basis: ['1', '2', '3'].map(line => ({ kind: 'line', ref: ref(line) })),
    });
    expect(row(lines, '22100')).toEqual({ ref: { form: 'T1', line: '22100' },
      label: 'Carrying charges, interest expenses and other expenses (use Federal Worksheet)', value: money('601.50'),
      working: '5000-D1, Line 22100 worksheet, line 4', basis: [{ kind: 'line', ref: ref('4') }],
    });
  });
  test.each([true, false])('all-zero claim with conditions %s is identical to no claim', meetsConditions => {
    for (const t4Slips of [[], [slip()]]) {
      expect(estimate(entries(claim({ interestExpenses: '0.00', meetsConditions }), { t4Slips })))
        .toEqual(estimate(entries(null, { t4Slips })));
    }
  });
  test.each(['carryingCharges', 'interestExpenses', 'otherExpenses'])('a single positive %s preserves the zero rows', field => {
    const result = estimate(entries(claim({ interestExpenses: '0.00', [field]: '0.01' })));
    expect(amount(result.result.lines, '22100')).toEqual(money('0.01'));
    expect(row(result.result.lines, '4', '5000-D1', part)?.basis).toHaveLength(3);
  });
  test.each(['0.01', '90071992547409.91'])('no invented income or dollar cap at %s', value => {
    const result = estimate(entries(claim({ interestExpenses: value }), { t4Slips: [] }));
    // T1 23400 is signed, 23600 floors at 0; T691 retains the negative amount before add-back.
    expect(amount(result.result.lines, '22100')).toEqual(money(value));
    expect(amount(result.result.lines, '23400')).toEqual(money(`-${value}`));
    expect(amount(result.result.lines, '23600')).toEqual(money('0.00'));
    expect(result.outcome).toEqual({ kind: 'zero' });
  });
});

describe('entry validation and no private values in messages', () => {
  test.each([undefined, {}, [], 'private-text', 1])('missing or malformed section %j', value => {
    const result = calculateReturn(entries(value), files);
    // Explicit undefined must not invoke the helper default.
    const actual = value === undefined ? calculateReturn({ ...entries(), investmentExpenses: undefined }, files) : result;
    expect(actual.status).toBe('invalid');
    expect(JSON.stringify(actual)).not.toContain('private-text');
  });
  test.each(['carryingCharges', 'interestExpenses', 'otherExpenses'])('invalid values for %s', field => {
    for (const value of [undefined, null, '', '-0.01', '-0.00', '0', '1.0', '1.001', '1,000.00', '$1.00', ' 1.00', '1e2', 100, true, '90071992547409.92', 'private-text']) {
      const result = calculateReturn(entries(claim({ [field]: value })), files);
      expect(result).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field: `investmentExpenses.${field}` })] });
      expect(JSON.stringify(result)).not.toMatch(/private-text|90071992547409\.92/);
    }
  });
  test.each([undefined, null, 'private-text', 1, {}, []])('conditions need a boolean %j', value => {
    const result = calculateReturn(entries(claim({ meetsConditions: value })), files);
    expect(result).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field: 'investmentExpenses.meetsConditions' })] });
    expect(JSON.stringify(result)).not.toContain('private-text');
  });
  test('unknown and inherited values are refused without echo', () => {
    for (const value of [{ ...claim(), 'private-field': 'private-text' }, Object.assign(Object.create({ carryingCharges: '9876.54' }), { interestExpenses: '0.00', otherExpenses: '0.00', meetsConditions: true })]) {
      const result = calculateReturn(entries(value), files);
      expect(result.status).toBe('invalid');
      expect(JSON.stringify(result)).not.toMatch(/private-field|private-text|9876\.54/);
    }
  });
  test.each(['carryingCharges', 'interestExpenses', 'otherExpenses'])('false conditions with positive %s refuse every excluded category', field => {
    const result = calculateReturn(entries(claim({ interestExpenses: '0.00', [field]: '9876.54', meetsConditions: false })), files);
    expect(result).toEqual({ status: 'unsupported', reasons: [{
      code: 'INVESTMENT_EXPENSES_CONDITIONS_NOT_MET', field: 'investmentExpenses.meetsConditions', cra: 'T1 line 22100; Form T691 rows 64 to 68',
      message: 'The investment expense claim needs the conditions and categories in the question. Uncertain or unlisted fees, policy loans, financing expenses, collateral life insurance, support legal fees, resource expenses, costs of earning foreign income, tax shelters and separately paid partnership costs are not covered. Check with the CRA. No estimate is shown.',
    }] });
    expect(JSON.stringify(result)).not.toContain('9876.54');
  });
  test('one cent beyond the combined representation limit gives a field error', () => {
    const result = calculateReturn(entries(claim({ carryingCharges: '90071992547409.91', interestExpenses: '0.01' })), files);
    expect(result).toEqual({ status: 'invalid', problems: [{ field: 'investmentExpenses',
      message: 'The combined investment expenses are too large to calculate safely. Check the expense entries.' }] });
  });
  test('the exact combined maximum is accepted and row 23300 catches other deductions', () => {
    const value = claim({ carryingCharges: '90071992547409.90', interestExpenses: '0.01' });
    expect(amount(estimate(entries(value, { t4Slips: [] })).result.lines, '22100')).toEqual(money('90071992547409.91'));
    expect(calculateReturn(entries(value, { otherDues: { amount: '0.01', meetsConditions: true } }), files))
      .toEqual({ status: 'invalid', problems: [{ field: 'input', message: 'The deductions on line 23300 total more than this calculator can safely handle. Check the deduction entries.' }] });
  });
});

describe('effects on the return', () => {
  test('a deduction changes a balance to a refund', () => {
    // T1: 50,000 x14.5% -(16,129+1,471)x14.5%=4,698. SK:5,250-2,046.56=3,203.44.
    // Less 7,800 withheld =>101.44 owing. 1,000 expenses saves 145+105=250 =>148.56 refund.
    expect(estimate(entries(null)).outcome).toEqual({ kind: 'balanceOwing', amount: dollars('101.44') });
    const result = estimate();
    for (const line of ['23300', '22100']) expect(amount(result.result.lines, line)).toEqual(money('1000.00'));
    for (const line of ['23400', '23600', '26000']) expect(amount(result.result.lines, line)).toEqual(money('49000.00'));
    expect(result.outcome).toEqual({ kind: 'refund', amount: dollars('148.56') });
  });
  test.each([['49999.99', '0.01'], ['50000.00', '0.00'], ['50000.01', '-0.01']])('expense %s straddles zero income', (expense, signed) => {
    // No restriction to current income; T1 row54 retains losses, row56 floors at zero.
    const result = estimate(entries(claim({ interestExpenses: expense })));
    expect(amount(result.result.lines, '23400')).toEqual(money(signed!));
    expect(amount(result.result.lines, '23600')).toEqual(money(signed === '-0.01' ? '0.00' : signed!));
    expect(result.outcome).toEqual({ kind: 'refund', amount: dollars('7800.00') });
  });
  test('CWB working income is unchanged while adjusted net income falls', () => {
    // Schedule6: 30,000 working; 29,000 net. 1,633-15%x(29,000-26,855)=1,311.25.
    const result = estimate(entries(claim(), { t4Slips: [slip({ box14: '30000.00', box22: null })], canadaWorkersBenefit: {
      claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true, advancedBasic: '0.00', advancedDisability: '0.00',
    } }));
    expect(amount(result.result.lines, '5', 'Schedule 6')).toEqual(money('30000.00'));
    expect(amount(result.result.lines, '15', 'Schedule 6')).toEqual(money('29000.00'));
    expect(amount(result.result.lines, '45300')).toEqual(money('1311.25'));
    expect(result.outcome).toEqual({ kind: 'balanceOwing', amount: dollars('1340.19') });
  });
  test('medical thresholds change but line 22100 does not reduce medical earned income', () => {
    // 5000-D1 p9: earned=5,000 (22100 is NOT among 20700,21200,22900,23100).
    // Net=4,000; 7,000-3%x4,000=6,880; 25%=1,720 capped at1,504; no phase-out or tax.
    const result = estimate(entries(claim(), { t4Slips: [slip({ box14: '5000.00', box22: null })], medicalExpenses: {
      expenses: '7000.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false,
    } }));
    expect(amount(result.result.lines, '33200')).toEqual(money('6880.00'));
    expect(amount(result.result.lines, '45200')).toEqual(money('1504.00'));
    expect(result.outcome).toEqual({ kind: 'refund', amount: dollars('1504.00') });
  });
  test('donations limit uses net income after expenses', () => {
    // Schedule9 p1 row6: 75% x49,000=36,750; a 40,000 gift is limited to36,750.
    const result = estimate(entries(claim(), { donations: { charities: '40000.00', governments: '0.00', foreignUniversities: '0.00',
      unitedNationsAndForeignCharities: '0.00', ecologicalAndCultural: '0.00', ecologicalFeb2014To2015: '0.00' } }));
    expect(amount(result.result.lines, '6', 'Schedule 9')).toEqual(money('36750.00'));
    expect(amount(result.result.lines, '34000', 'Schedule 9')).toEqual(money('36750.00'));
    expect(result.outcome).toEqual({ kind: 'refund', amount: dollars('7800.00') });
  });
});

describe('T691 uses only counsel and borrowing interest', () => {
  test('worksheet rows 1+2 enter row68; other expenses never do', () => {
    const result = estimate(entries(claim({ carryingCharges: '100.25', interestExpenses: '200.50', otherExpenses: '300.75' })));
    const draft = createDraft(2025); draft.lines.push(...result.result.lines);
    // 300.75 x50%=150.375 ->150.38, not half of the601.50 total.
    expect(checkMinimumTax(draft, files.federal).part1).toMatchObject({ 68: dollars('300.75'), 80: dollars('150.38') });
    expect(T691_T1_LINES['22100']).toBe('used');
  });
  test.each(['carryingCharges', 'interestExpenses'])('%s can trigger minimum tax', field => {
    // T691:600,000 income-500,000 expenses+250,000 add-back=350,000.
    // (350,000-177,882)x20.5%-50%x2,338.71=34,114.83 > regular14,718.80.
    const result = calculateReturn(entries(claim({ interestExpenses: '0.00', [field]: '500000.00' }), {
      t4Slips: [], otherInterest: { creditedNotReceived: '0.00', onTaxRefund: '0.00', noSlip: '600000.00' },
    }), files);
    expectMinimumTax(result, 3411483 - 1471880);
  });
  test('other expenses do not falsely refuse the same return', () => {
    // A repayment of previously included CRA interest need not match current-year income.
    // Row1=100,000, row68=0, below exemption; regular tax remains payable.
    const result = estimate(entries(claim({ interestExpenses: '0.00', otherExpenses: '500000.00' }), {
      t4Slips: [], otherInterest: { creditedNotReceived: '0.00', onTaxRefund: '0.00', noSlip: '600000.00' },
    }));
    const draft = createDraft(2025); draft.lines.push(...result.result.lines);
    expect(checkMinimumTax(draft, files.federal, false).part1).toMatchObject({ 1: dollars('100000.00'), 68: dollars('0.00'), 80: dollars('0.00') });
    expect(amount(result.result.lines, '42000')).toEqual(money('14718.80'));
  });
  test.each([['593751.16', 'estimate'], ['593751.17', 'owed']])('one-cent AMT boundary at %s', (expense, status) => {
    // $1m pay, expense593,751.17: row82=703,124.42; AMT106,514.04 vs regular106,514.03.
    // At one cent less expense, regular106,514.04 equals AMT; no AMT is owed.
    const result = calculateReturn(entries(claim({ interestExpenses: expense }), { t4Slips: [slip({ box14: '1000000.00', box22: null })] }), files);
    if (result.status !== 'estimate') throw new Error('Expected a tax estimate');
    if (status === 'owed') expectMinimumTax(result, 1);
    else expect(result.result.lines.some(l => l.ref.form === 'T691')).toBe(false);
  });
});

test('every full question sentence matches the documented CRA comparison', () => {
  expect(INVESTMENT_EXPENSES_QUESTION.split('\n')).toEqual([
    'Does your claim meet these conditions? Answer yes only if every applicable condition is met. If an expense fits none of these categories, or you are unsure, answer no and check with the CRA.',
    '- Enter zero for a category with no claim. You paid each expense in 2025. Claim it only once and exclude reimbursed amounts.',
    '- Claim only expenses for taxable interest, dividends or other taxable fund income from Canadian sources. Answer no if any claimed expense relates to foreign income. Having foreign income alone is fine. A T3 slip is fine. Exclude tax shelters, resource expenses, carrying charges on flow-through shares, amounts from a T5013 and costs you paid separately to buy partnership units. Enter slip amounts on the T5013 only.',
    '- In carrying charges, enter reasonable investment counsel fees for advice on buying or selling your specific shares or securities, or for administering or managing them.',
    '- The provider’s main business must be advice on buying or selling specific shares, or include administering or managing shares or securities. Include record-keeping that qualifies as this investment administration here, not in other expenses.',
    '- In interest expenses, enter only interest you were legally required to pay. Claim the lesser of the actual interest paid and a reasonable amount.',
  '- Trace the borrowed money to its use during each period of interest claimed. That use must be to try to earn taxable interest, dividends or other taxable income from a Canadian fund or another covered Canadian investment. Check again after any return of capital.',
  '- Exclude interest for personal use of the money, including returned capital spent personally while you still own the shares or units. Do not include an investment that can produce only capital gains.',
  '- Answer no if you are unsure how to allocate the interest or your claim needs an exception to these conditions.',
    '- In other expenses, enter fees for recording investment income that are not investment counsel fees, and reasonable return-preparation or filing-assistance fees if you have property income and have not already deducted them.',
    '- Other expenses may also include CRA refund interest repaid in 2025 after a reassessment, up to the amount you previously reported as income.',
    '- Do not include management or advice fees for a PRPP, RRIF, RRSP, SPP, TFSA or FHSA.',
    '- Do not include interest on money borrowed to contribute to an RRSP, DPSP, PRPP, RPP, RCA, net income stabilization account, SPP, RESP, RDSP, TFSA or FHSA.',
    '- Do not include safety deposit box charges, student loan interest, financial newspaper, magazine or newsletter subscriptions, or brokerage fees or commissions for buying or selling securities.',
    '- Do not include general financial counselling or planning fees, or legal fees for separation, divorce, custody or visitation.',
    '- BrightTax does not cover policy loan interest, financing expenses, life insurance premiums used as loan collateral, or legal fees relating to support payments. Answer no if you need any of these deductions.',
    '- Keep your supporting documents in case the CRA asks for them.',
  ]);
});
