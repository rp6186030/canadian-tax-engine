// Expected amounts are worked from the 2025 forms, never from engine output or return fixtures.
import { expectMinimumTax, expectNegativeBasic } from './minimum-tax-assertions';
import { describe, expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { addedLinesFor } from '../../engine/added-lines';
import { createDraft } from '../../engine/draft';
import { checkDeductionTotal } from '../../engine/federal/deduction-total';
import { calculateIncome } from '../../engine/federal/income';
import { checkMinimumTax, T691_T1_LINES } from '../../engine/federal/minimum-tax';
import { worksheet } from '../../engine/federal/worksheet';
import { checkInput } from '../../engine/input/check-input';
import { QUESTIONS } from '../../engine/input/scope';
import { feedsOf, NO_ENTRIES } from '../../engine/input/sections';
import { OTHER_DUES_AMOUNT_QUESTION, OTHER_DUES_CONDITIONS_QUESTION } from '../../engine/input/sections/otherDues';
import { parseDollars as dollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { calculateReturn } from '../../engine/return';
import type { FormId, ResultLine } from '../../engine/result';

type Loose = Record<string, unknown>;
const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(saskatchewan) };
const claim = (amount: unknown = '1000.00', meetsConditions: unknown = true) => ({ amount, meetsConditions });
const slip = (changes: Loose = {}) => ({
  box10: 'SK', box14: '50000.00', box16: null, box16A: null, box18: null, box20: null, box22: '7800.00',
  box24: '0.00', box26: '0.00', box28: { cppQpp: false, ei: false, ppip: false }, box44: null,
  box52: null, box55: null, hasOtherBoxesOrCodes: false, ...changes,
});
const entries = (otherDues: unknown = claim(), changes: Loose = {}) => ({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true,
  questions: Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false])),
  t4Slips: [slip()], otherDues, ...changes,
});
function estimate(raw = entries()) {
  const answer = calculateReturn(raw, files);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
const row = (lines: readonly ResultLine[], line: string, form: FormId = 'T1') =>
  lines.find(found => found.ref.form === form && found.ref.part === undefined && found.ref.line === line);
const amount = (lines: readonly ResultLine[], line: string, form: FormId = 'T1') => row(lines, line, form)?.value;
const money = (value: string) => ({ kind: 'money', amount: dollars(value) });

describe('line 21200: every working, source and full printed label', () => {
  const label = 'Annual union, professional, or like dues (receipts and box 44 of all T4 slips)';
  // T1 p4 row39: simply add receipts and every box44. No fixed cap or income cap is printed.
  test('multiple T4s and receipts are added once, with every source', () => {
    const result = estimate(entries(claim('300.75'), { t4Slips: [slip({ box44: '100.25' }), slip({ box14: '0.00', box22: null, box44: '200.50' })] }));
    expect(row(result.result.lines, '21200')).toEqual({
      ref: { form: 'T1', line: '21200' }, label, value: money('601.50'),
      working: 'T4 box 44 amounts and eligible dues from receipts: $100.25 + $200.50 + $300.75',
      basis: [{ kind: 'input', name: 't4Slips[0].box44' }, { kind: 'input', name: 't4Slips[1].box44' }, { kind: 'input', name: 'otherDues.amount' }],
    });
  });
  test('receipts alone do not require a T4', () => {
    const result = estimate(entries(claim('123.45'), { t4Slips: [] }));
    expect(row(result.result.lines, '21200')).toEqual({
      ref: { form: 'T1', line: '21200' }, label, value: money('123.45'),
      working: 'T4 box 44 amounts and eligible dues from receipts: $123.45',
      basis: [{ kind: 'input', name: 'otherDues.amount' }],
    });
    // p4: 0 - 123.45 = -123.45; line23600 floors to zero. No income tax or refundable credit.
    expect(amount(result.result.lines, '23400')).toEqual(money('-123.45'));
    expect(amount(result.result.lines, '23600')).toEqual(money('0.00'));
    expect(result.outcome).toEqual({ kind: 'zero' });
  });
  test('T4-only working is unchanged', () => {
    const result = estimate(entries(null, { t4Slips: [slip({ box44: '12.34' })] }));
    expect(row(result.result.lines, '21200')).toEqual({
      ref: { form: 'T1', line: '21200' }, label, value: money('12.34'),
      working: 'Sum of slips: $12.34', basis: [{ kind: 'input', name: 't4Slips[0].box44' }],
    });
  });
  test('separate eligible receipt and T4 payments may have equal amounts', () => {
    // Two distinct payments of $100 are $200; equal amounts are not proof of duplication.
    const result = estimate(entries(claim('100.00'), { t4Slips: [slip({ box44: '100.00' })] }));
    expect(amount(result.result.lines, '21200')).toEqual(money('200.00'));
  });
  test.each([true, false])('zero with conditions %s changes nothing, with or without a T4', meetsConditions => {
    for (const t4Slips of [[], [slip()]]) {
      expect(estimate(entries(claim('0.00', meetsConditions), { t4Slips }))).toEqual(estimate(entries(null, { t4Slips })));
    }
  });
  test('no T4 and no dues leave the line blank', () => {
    expect(row(estimate(entries(null, { t4Slips: [] })).result.lines, '21200')).toBeUndefined();
  });
  test.each(['0.01', '49999.99', '50000.00', '50000.01', '90071992547409.91'])(
    'the eligible amount %s has no invented cap', dues => {
      // Receipts alone: 21200 = dues, 23300 = dues, 23400 = -dues; 23600/26000 = 0.
      const result = estimate(entries(claim(dues), { t4Slips: [] }));
      expect(amount(result.result.lines, '21200')).toEqual(money(dues));
      expect(amount(result.result.lines, '23300')).toEqual(money(dues));
      expect(amount(result.result.lines, '23400')).toEqual(money(`-${dues}`));
      expect(amount(result.result.lines, '26000')).toEqual(money('0.00'));
    });
});

describe('entry and scope checks never echo a typed value', () => {
  test.each([undefined, {}, [], 'private-text', 1, { amount: '1.00' }, { meetsConditions: true }])('rejects a missing or wrong claim %j', value => {
    const result = calculateReturn({ ...entries(), otherDues: value }, files);
    expect(result.status).toBe('invalid');
    expect(JSON.stringify(result)).not.toContain('private-text');
  });
  test.each([null, undefined, '', '-0.01', '-0.00', '0', '1.0', '1.001', '1,000.00', '$1.00', ' 1.00', '1e2', 100, true, '90071992547409.92', 'private-text'])(
    'rejects an invalid amount %j', value => {
      const result = calculateReturn(entries({ amount: value, meetsConditions: true }), files);
      expect(result).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field: 'otherDues.amount' })] });
      expect(JSON.stringify(result)).not.toContain('private-text');
      if (value === '90071992547409.92') expect(JSON.stringify(result)).not.toContain(value);
    });
  test.each([undefined, null, 'private-text', 1, {}, []])('requires an explicit boolean %j', value => {
    const result = calculateReturn(entries({ amount: '1.00', meetsConditions: value }), files);
    expect(result).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field: 'otherDues.meetsConditions' })] });
    expect(JSON.stringify(result)).not.toContain('private-text');
  });
  test('does not accept unknown fields or inherited amounts', () => {
    for (const value of [{ ...claim(), 'private-field': 'private-text' }, Object.assign(Object.create({ amount: '123.45' }), { meetsConditions: true })]) {
      const result = calculateReturn(entries(value), files);
      expect(result.status).toBe('invalid');
      expect(JSON.stringify(result)).not.toMatch(/private-field|private-text|123\.45/);
    }
  });
  test.each(['0.01', '9876.54'])('a positive amount with false conditions gets no number (%s)', dues => {
    const result = calculateReturn(entries(claim(dues, false)), files);
    expect(result).toEqual({ status: 'unsupported', reasons: [{
      code: 'OTHER_DUES_CONDITIONS_NOT_MET', field: 'otherDues.meetsConditions', cra: 'T1 line 21200',
      message: 'The dues claim needs the applicable conditions in the question. No estimate is shown. Check the eligible amount and conditions with the CRA or the organization that issued your receipt, or say that you have no claim.',
    }] });
    expect(JSON.stringify(result)).not.toContain(dues);
  });
  test('out-of-scope GST/HST rebates and employment pay missing from T4s stay blocked', () => {
    for (const [question, code] of [['gstHstRebate', 'GST_HST_REBATE'], ['employmentIncomeNotOnT4', 'EMPLOYMENT_INCOME_NOT_ON_T4']]) {
      const raw = entries();
      const result = calculateReturn({ ...raw, questions: { ...raw.questions, [question!]: true } }, files);
      expect(result.status).toBe('unsupported');
      if (result.status === 'unsupported') expect(result.reasons.map(reason => reason.code)).toContain(code);
    }
  });
});

describe('safe representation of totals', () => {
  const max = '90071992547409.91';
  test('box 44 plus receipts can be exactly the safe-cent maximum', () => {
    const result = estimate(entries(claim('90071992547409.90'), { t4Slips: [slip({ box14: '0.00', box22: null, box44: '0.01' })] }));
    expect(amount(result.result.lines, '21200')).toEqual(money(max));
  });
  test('one cent beyond the maximum in combined dues is a field error', () => {
    const result = calculateReturn(entries(claim(max), { t4Slips: [slip({ box44: '0.01' })] }), files);
    expect(result).toEqual({ status: 'invalid', problems: [{ field: 'otherDues.amount',
      message: 'The combined dues are too large to calculate safely. Check the dues and T4 box 44 entries.' }] });
    expect(JSON.stringify(result)).not.toContain(max);
  });
  test('T4-only aggregate overflow also gives a field error', () => {
    const result = calculateReturn(entries(null, { t4Slips: [slip({ box44: max }), slip({ box14: '0.00', box44: '0.01' })] }), files);
    expect(result).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field: 't4Slips[1].box44' })] });
  });
  test('safe dues plus another deduction cannot overflow line 23300', () => {
    const result = calculateReturn(entries(claim(max), { t4Slips: [slip({ box20: '0.01' })] }), files);
    expect(result).toEqual({ status: 'invalid', problems: [{ field: 'input',
      message: 'The deductions on line 23300 total more than this calculator can safely handle. Check the deduction entries.' }] });
    expect(JSON.stringify(result)).not.toContain(max);
  });
  test('the general guard covers all deduction lines, including 20805 and later deductions', () => {
    for (const line of ['20700', '20800', '20805', '21000', '21200', '21300', '21400', '21500', '21700', '21900', '22000', '22100', '22200', '22215', '22400', '22900', '23100', '23200']) {
      const source = (amount: string) => ({ ref: { form: 'T1' as const, line }, amount: dollars(amount) });
      expect(() => checkDeductionTotal([null, source(max)])).not.toThrow();
      expect(() => checkDeductionTotal([source(max), source('0.01')])).toThrow('line 23300');
    }
    const negative = { ref: { form: 'T1' as const, line: '23200' }, amount: dollars('-90071992547409.91') };
    expect(() => checkDeductionTotal([negative])).not.toThrow();
    expect(() => checkDeductionTotal([negative, { ...negative, amount: dollars('-0.01') }])).toThrow('line 23300');
  });
  test.each(['20805', '23200'])('income checks the actual added line %s before summing', line => {
    const checked = checkInput(entries(claim(max), { t4Slips: [] }));
    if (checked.status !== 'supported') throw new Error('Expected valid entries');
    const draft = createDraft(2025, feedsOf(checked.input), {
      ...addedLinesFor(checked.input, files),
      [`T1 ${line}`]: draft => worksheet(2025, 'T1', undefined, draft.lines).money(line, 'Test deduction', dollars('0.01'), 'Test deduction', [{ input: 'test' }]),
    });
    expect(() => calculateIncome(checked.input, null, files.federal, draft)).toThrow('line 23300');
  });
});

describe('effect on the final return and existing credits', () => {
  test.each([['49999.99', '0.01'], ['50000.00', '0.00'], ['50000.01', '-0.01']])('dues %s straddle zero net income without an income cap', (dues, signed) => {
    // T1 p4: row54=$50,000-dues, signed; row56 floors at zero. Credits eliminate the penny of tax.
    const result = estimate(entries(claim(dues)));
    expect(amount(result.result.lines, '23400')).toEqual(money(signed!));
    expect(amount(result.result.lines, '23600')).toEqual(money(signed === '-0.01' ? '0.00' : signed!));
    expect(result.outcome).toEqual({ kind: 'refund', amount: dollars('7800.00') });
  });
  // 5000-R p5-6: $50,000 x14.5% - (16,129+1,471)x14.5% = 4,698.00.
  // SK428 p1: $50,000 x10.5% - rounded(19,491x10.5%) = 3,203.44.
  // Total = 7,901.44, less 7,800 withheld = 101.44 owing. $1,000 dues saves 145+105=250.
  test('dues turn a balance owing into a refund', () => {
    expect(estimate(entries(null)).outcome).toEqual({ kind: 'balanceOwing', amount: dollars('101.44') });
    const result = estimate();
    expect(amount(result.result.lines, '23300')).toEqual(money('1000.00'));
    expect(amount(result.result.lines, '23400')).toEqual(money('49000.00'));
    expect(amount(result.result.lines, '23600')).toEqual(money('49000.00'));
    expect(amount(result.result.lines, '26000')).toEqual(money('49000.00'));
    expect(amount(result.result.lines, '42000')).toEqual(money('4553.00'));
    expect(amount(result.result.lines, '42800')).toEqual(money('3098.44'));
    expect(amount(result.result.lines, '43500')).toEqual(money('7651.44'));
    expect(result.outcome).toEqual({ kind: 'refund', amount: dollars('148.56') });
  });
  test('receipts without a T4 reduce taxable income, with no employment credit', () => {
    // $49,000 x14.5% - rounded(16,129x14.5%) = 4,766.29; SK = 3,098.44; total 7,864.73.
    const result = estimate(entries(claim(), { t4Slips: [], otherInterest: { creditedNotReceived: '0.00', onTaxRefund: '0.00', noSlip: '50000.00' } }));
    expect(row(result.result.lines, '31260')).toBeUndefined();
    expect(result.outcome).toEqual({ kind: 'balanceOwing', amount: dollars('7864.73') });
  });
  test('dues reduce CWB net income, not Schedule 6 working income', () => {
    // Schedule6 p2-4: working=30,000 both times; maximum 1,633 less 15% of net over 26,855.
    // Without dues: 1,633 - 471.75 = 1,161.25. With dues: 1,633 - 321.75 = 1,311.25.
    const changes = { t4Slips: [slip({ box14: '30000.00', box22: null })], canadaWorkersBenefit: {
      claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true, advancedBasic: '0.00', advancedDisability: '0.00',
    } };
    const base = estimate(entries(null, changes));
    const result = estimate(entries(claim(), changes));
    expect(amount(base.result.lines, '45300')).toEqual(money('1161.25'));
    expect(amount(result.result.lines, '5', 'Schedule 6')).toEqual(money('30000.00'));
    expect(amount(result.result.lines, '15', 'Schedule 6')).toEqual(money('29000.00'));
    expect(amount(result.result.lines, '45300')).toEqual(money('1311.25'));
    // Ordinary tax falls $250, CWB increases $150: balance falls $400.
    expect(base.outcome).toEqual({ kind: 'balanceOwing', amount: dollars('1740.19') });
    expect(result.outcome).toEqual({ kind: 'balanceOwing', amount: dollars('1340.19') });
  });
  test.each([['609.99', '1504.00'], ['610.00', '1504.00'], ['610.01', '0.00']])('medical earned-income boundary with dues %s', (dues, supplement) => {
    // 5000-D1 p9: earned=5,000-dues; minimum 4,390 inclusive. $7,000 expenses less
    // 3% of net gives over $6,000; 25% exceeds maximum $1,504. Income tax is already zero.
    const result = estimate(entries(claim(dues), { t4Slips: [slip({ box14: '5000.00', box22: null })], medicalExpenses: {
      expenses: '7000.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false,
    } }));
    expect(amount(result.result.lines, '45200')).toEqual(money(supplement!));
    expect(result.outcome).toEqual(supplement === '0.00' ? { kind: 'zero' } : { kind: 'refund', amount: dollars(supplement!) });
  });
  test('medical thresholds and supplement phase-out use the reduced net income', () => {
    // $49,000 net: 3%=1,470; medical 5,000-1,470=3,530. Credits gain 30x(14.5%+10.5%)=7.50.
    // Supplement: 3,530x25% - (49,000-33,294)x5% = 882.50-785.30=97.20.
    // Federal = 7,105 - (17,600+3,530)x14.5%=4,041.15; SK = 5,145-(19,491+3,530)x10.5%=2,727.79.
    const result = estimate(entries(claim(), { medicalExpenses: {
      expenses: '5000.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false,
    } }));
    expect(amount(result.result.lines, '33200')).toEqual(money('3530.00'));
    expect(amount(result.result.lines, '58769', 'SK428')).toEqual(money('3530.00'));
    expect(amount(result.result.lines, '45200')).toEqual(money('97.20'));
    expect(result.outcome).toEqual({ kind: 'refund', amount: dollars('1128.26') });
  });
});

describe('T691 reads the combined line 21200', () => {
  test('line 21200 remains used and row 51 includes both sources', () => {
    const result = estimate(entries(claim('300.75'), { t4Slips: [slip({ box44: '100.25' })] }));
    const draft = createDraft(2025); draft.lines.push(...result.result.lines);
    const check = checkMinimumTax(draft, files.federal);
    expect(T691_T1_LINES['21200']).toBe('used');
    // T691 p3 row51=401; p4 row78=401, row80=401x50%=200.50.
    expect(check.part1).toMatchObject({ 51: dollars('401.00'), 53: dollars('401.00'), 78: dollars('401.00'), 80: dollars('200.50') });
  });
  test.each([['600000.00', '500000.00'], ['1000000.00', '900000.00'], ['1000000.00', '1100000.00']])(
    'minimum tax on pay %s and receipt dues %s', (pay, dues) => {
      // T691 row82=pay-dues+50% dues. First two:350,000/550,000; less177,882,
      // x20.5%, less50% of credit2,552 =>34,008.19/75,008.19; regular tax14,505.51.
      // Last: signed row1=-100,000; row82=450,000, minimum positive; regular tax zero.
      const answer = calculateReturn(entries(claim(dues), { t4Slips: [slip({ box14: pay, box22: null })] }), files);
      if (dues === '1100000.00') expectNegativeBasic(answer);
      else expectMinimumTax(answer, (pay === '600000.00' ? 3400819 : 7500819) - 1450551);
    });
  test.each([['593751.16', 'estimate'], ['593751.17', 'owed']])('one-cent minimum-tax boundary at receipt dues %s', (dues, status) => {
    // $1m pay: T1 credit=(14,538+1,471)x14.5%=2,321.31; AMT credit=1,160.66.
    // At d=593,751.17: row82=703,124.42; min=(row82-177,882)x20.5%-1,160.66=106,514.04.
    // Regular=58,399.85+(406,248.83-253,414)x33%-2,321.31=106,514.03.
    // d one cent lower: regular=106,514.04, equal to minimum, so no minimum tax owed.
    const result = calculateReturn(entries(claim(dues), { t4Slips: [slip({ box14: '1000000.00', box22: null })] }), files);
    if (result.status !== 'estimate') throw new Error('Expected a tax estimate');
    if (status === 'owed') expectMinimumTax(result, 1);
    else expect(result.result.lines.some(l => l.ref.form === 'T691')).toBe(false);
  });
  test('negative income is retained for T691 instead of causing a false refusal', () => {
    // $600k pay - $900k dues = -$300k; plus $450k add-back = $150k, below $177,882.
    const result = estimate(entries(claim('900000.00'), { t4Slips: [slip({ box14: '600000.00', box22: null })] }));
    expect(amount(result.result.lines, '23400')).toEqual(money('-300000.00'));
    expect(result.outcome).toEqual({ kind: 'zero' });
  });
  test('no T4 does not bypass minimum tax', () => {
    // T691: $600,000 interest - $500,000 eligible receipt dues + 50% dues = $350,000.
    // AMT=(350,000-177,882)x20.5%-rounded(2,338.71x50%)=34,114.83.
    // Regular=8,319.38+rounded(42,625x20.5%)-2,338.71=14,718.80, below AMT.
    expectMinimumTax(calculateReturn(entries(claim('500000.00'), { t4Slips: [],
      otherInterest: { creditedNotReceived: '0.00', onTaxRefund: '0.00', noSlip: '600000.00' },
    }), files), 3411483 - 1471880);
  });
});

test('the amount question and every full condition sentence match the CRA source comparison', () => {
  expect(OTHER_DUES_AMOUNT_QUESTION).toBe('What eligible dues did you pay in 2025 that are not in box 44 of any T4 you entered? Include the GST/HST already included on your receipts. Enter zero if you have no other eligible dues.');
  // Each list item is compared with its source paragraph in docs/other-dues-2025.md.
  expect(OTHER_DUES_CONDITIONS_QUESTION.split('\n')).toEqual([
    'Does your claim meet these conditions? Answer yes only if all applicable conditions are met. If you are unsure, answer no and check with the CRA or the organization that issued your receipt.',
    '- The amount relates to your employment and is reasonable in the circumstances.',
    '- You paid it in 2025, or it was paid for you in 2025 and reported as your income.',
    '- You were not reimbursed and are not entitled to reimbursement for the dues.',
    '- It includes only the following eligible amounts:',
    '  - Annual dues needed to maintain membership in a trade union or an association of public servants. The association\'s main purpose must be to improve its members\' employment or working conditions. This also includes dues withheld under a collective agreement even if you are not a member.',
    '  - Professional board dues required by provincial or territorial law.',
    '  - Annual professional membership dues or professional or malpractice liability insurance needed to maintain a professional status recognized by law.',
    '  - Dues to a parity or advisory committee, or a similar body, required by provincial or territorial law.',
    '- Membership dues exclude initiation fees, licences, special assessments, and charges outside the organization\'s ordinary operating costs.',
    '- They exclude pension, annuity and other insurance or benefit-plan charges. Professional or malpractice liability insurance needed to maintain a professional status recognized by law is allowed.',
    '- Professional membership dues exclude examination fees, tuition, training, student dues before becoming a member, criminal record checks, Canadian Forces mess dues, and voluntary off-duty firearm practice fees.',
    '- You have receipts and have not included any amount already entered in T4 box 44 or claimed twice. Keep the receipts in case the CRA asks for them.',
  ]);
});
