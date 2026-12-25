// Expectations use 5000-R, 5000-D1, Schedule 6, SK428 and T691 E (25).
import { describe, expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { checkInput } from '../../engine/input/check-input';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { TIPS_CONDITIONS_QUESTION } from '../../engine/input/sections/otherEmploymentIncome';
import { formatDollars, parseDollars as dollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { calculateReturn } from '../../engine/return';
import type { FormId } from '../../engine/result';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(saskatchewan) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const claim = (tips: unknown, occasionalEarnings: unknown = '0.00', meetsConditions: unknown = true) =>
  ({ tips, occasionalEarnings, meetsConditions });
const pay = (box14: string, changes: Record<string, unknown> = {}) => ({
  box10: 'SK', box14, box16: null, box16A: null, box18: null, box20: null, box22: null, box24: null, box26: null,
  box44: null, box52: null, box55: null, box28: { cppQpp: false, ei: false, ppip: false }, hasOtherBoxesOrCodes: false, ...changes,
});
const medical = { expenses: '1000.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false };
const cwb = { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true, advancedBasic: '0.00', advancedDisability: '0.00' };
const entries = (otherEmploymentIncome: unknown = null, changes: Record<string, unknown> = {}) => ({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions, otherEmploymentIncome, ...changes,
});
function estimate(raw: ReturnType<typeof entries>) {
  const answer = calculateReturn(raw, files);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
type Answer = ReturnType<typeof estimate>;
const row = (answer: Answer, line: string, form: FormId = 'T1', part?: string) =>
  answer.result.lines.find(found => found.ref.form === form && found.ref.part === part && found.ref.line === line);
const money = (amount: string) => ({ kind: 'money', amount: dollars(amount) });
const from = (line: string, form: FormId = 'T1', part?: string) =>
  ({ kind: 'line', ref: { form, line, ...(part === undefined ? {} : { part }) } });
const input = (name: string) => ({ kind: 'input', name });
const rate = (id: string) => ({ kind: 'rate', year: 2025, jurisdiction: 'federal', id });

describe('T1 10400', () => {
  test.each([
    ['350.25', '50.75', '401.00'],
    ['350.25', '0.00', '350.25'],
    ['0.00', '50.75', '50.75'],
    ['100.00', '100.00', '200.00'],
    ['0.01', '0.00', '0.01'],
  ])('adds %s and %s, even if equal or one is zero', (tips, occasional, total) => {
    // T1 page 3 row 2 and CRA line 10400: add the two amounts. With no other
    // income or deductions the same total reaches lines 15000, 23600 and 26000.
    const answer = estimate(entries(claim(tips, occasional)));
    expect(row(answer, '10400')).toEqual({
      ref: { form: 'T1', line: '10400' }, label: 'Other employment income', value: money(total),
      working: `Tips and gratuities ${formatDollars(dollars(tips))} plus occasional earnings ${formatDollars(dollars(occasional))}`,
      basis: [input('otherEmploymentIncome.tips'), input('otherEmploymentIncome.occasionalEarnings')],
    });
    for (const line of ['15000', '23600', '26000']) expect(row(answer, line)?.value).toEqual(money(total));
    expect(row(answer, '21')?.basis).toEqual([from('10400')]);
    expect(answer.outcome).toEqual({ kind: 'zero' });
    for (const line of ['10100', '22215', '30800', '31000', '31200', '42100', '44800', '45000']) {
      expect(row(answer, line)).toBeUndefined();
    }
    expect(answer.result.lines.some(({ ref }) => ref.form === 'S8' || ref.form === 'T2204')).toBe(false);
  });

  test.each([{ t4Slips: [] }, { t4Slips: [pay('0.00')] }, { t4Slips: [pay('4390.00')] }])('zero and none produce identical full returns with T4 list $t4Slips', ({ t4Slips }) => {
    const changes = { t4Slips, medicalExpenses: medical, canadaWorkersBenefit: cwb };
    const before = estimate(entries(null, changes));
    expect(row(before, '10400')).toBeUndefined();
    if (t4Slips.length === 0) expect(row(before, '31260')).toBeUndefined();
    for (const answer of [true, false]) {
      expect(estimate(entries(claim('0.00', '0.00', answer), changes))).toEqual(before);
    }
  });

  test('tips only affect the final balance with no T4', () => {
    // T1 p5–6: 30,000 × 14.5% = 4,350.00; (16,129 + 1,471) × 14.5% = 2,552.00.
    // SK428 p1–2: 30,000 × 10.5% - round(19,491 × 10.5%) = 3,150.00 - 2,046.56.
    // Balance = 1,798.00 + 1,103.44 = 2,901.44.
    const answer = estimate(entries(claim('30000.00')));
    expect(row(answer, '42000')?.value).toEqual(money('1798.00'));
    expect(row(answer, '42800')?.value).toEqual(money('1103.44'));
    expect(answer.outcome).toEqual({ kind: 'balanceOwing', amount: dollars('2901.44') });
  });
});

describe('line 31260 and Schedule 6 working income', () => {
  test.each(['tips only', 'T4 only', 'both'])('%s around the 31260 maximum', mode => {
    // 5000-R row 92: min(1,471, 10100 + 10400), at 1,470.99 / 1,471.00 / 1,471.01.
    for (const [total, extra, expected] of [
      ['1470.99', '470.99', '1470.99'], ['1471.00', '471.00', '1471.00'], ['1471.01', '471.01', '1471.00'],
    ] as const) {
      const both = mode === 'both';
      const hasT4 = mode !== 'tips only';
      const tips = mode === 'T4 only' ? null : claim(both ? extra : total);
      const answer = estimate(entries(tips, { t4Slips: hasT4 ? [pay(both ? '1000.00' : total)] : [] }));
      const employment = both ? `$1,000.00 + ${formatDollars(dollars(extra))}` : formatDollars(dollars(total));
      const sources = [...(hasT4 ? [from('10100')] : []), ...(tips === null ? [] : [from('10400')])];
      expect(row(answer, '31260')).toEqual({
        ref: { form: 'T1', line: '31260' }, label: 'Canada employment amount', value: money(expected),
        working: `Lesser of ${employment} and $1,471.00`, basis: [...sources, rate('canadaEmploymentAmountMax')],
      });
    }
  });

  test.each(['tips only', 'T4 only', 'both'])('%s reaches Schedule 6 row 1 and the refund', mode => {
    // Schedule 6 rows 1 and 5: income is 3,500. Row 18: 3,500 - 3,000 = 500.
    // 5000-S6 E (25), page 4 row 19 prints 27%. Row 20 is 500 × 27% = 135,
    // below the maximum, and there is no reduction or tax payable.
    const both = mode === 'both';
    const hasT4 = mode !== 'tips only';
    const tips = mode === 'T4 only' ? null : claim(both ? '500.00' : '3500.00');
    const answer = estimate(entries(tips, { t4Slips: hasT4 ? [pay(both ? '3000.00' : '3500.00')] : [], canadaWorkersBenefit: cwb }));
    const sources = [...(hasT4 ? [from('10100')] : []), ...(tips === null ? [] : [from('10400')])];
    const working = both ? '$3,000.00 + $500.00' : `T1 line ${hasT4 ? '10100' : '10400'}`;
    expect(row(answer, '1', 'Schedule 6')).toEqual({
      ref: { form: 'Schedule 6', line: '1' }, label: 'Employment income and other employment income from line 10100 and line 10400 of the return',
      value: money('3500.00'), working: `${working}. Any other line in this total is blank`, basis: sources,
    });
    expect(row(answer, '45300')?.value).toEqual(money('135.00'));
    expect(answer.outcome).toEqual({ kind: 'refund', amount: dollars('135.00') });
  });

  test.each([['2999.99', false], ['3000.00', false], ['3000.01', true]])('Schedule 6 Step 2 starts strictly above $3,000 (%s)', (tips, starts) => {
    // Schedule 6 page 2: strictly more than $3,000. A cent over qualifies,
    // but $0.01 × 27% rounds to zero so no refund is paid.
    const answer = estimate(entries(claim(tips), { canadaWorkersBenefit: cwb }));
    expect(row(answer, '16', 'Schedule 6') !== undefined).toBe(starts);
    expect(answer.outcome).toEqual({ kind: 'zero' });
  });
});

describe('Federal Worksheet line 45200', () => {
  const label = 'Refundable medical expense supplement (use Federal Worksheet)';
  const early = [input('birthYear'), input('residentOfSaskatchewanAllYear'), rate('medicalSupplementBornBy'),
    from('33200'), from('23600'), rate('medicalSupplementNetLimit')];
  const last = [rate('medicalSupplementEarnedMinimum'), input('medicalExpenses.wageLossPlanIncome')];

  test.each(['tips only', 'T4 only', 'both'])('%s around the supplement earned-income minimum', mode => {
    // 5000-D1 p9: $4,389.99 fails, $4,390.00 and $4,390.01 qualify.
    // T1 p6: all three net incomes × 3% round to $131.70, leaving $868.30 medical.
    // 5000-D1 rows 11–16: $868.30 × 25% rounds to $217.08, under the cap, with no reduction.
    for (const [total, extra, qualifies] of [
      ['4389.99', '1389.99', false], ['4390.00', '1390.00', true], ['4390.01', '1390.01', true],
    ] as const) {
      const both = mode === 'both';
      const hasT4 = mode !== 'tips only';
      const tips = mode === 'T4 only' ? null : claim(both ? extra : total);
      const answer = estimate(entries(tips, { t4Slips: hasT4 ? [pay(both ? '3000.00' : total)] : [], medicalExpenses: medical }));
      const eligible = formatDollars(dollars(total));
      const employment = both ? `$3,000.00 + ${formatDollars(dollars(extra))}` : eligible;
      const sources = [...(hasT4 ? [from('10100')] : []), ...(tips === null ? [] : [from('10400')]),
        ...(hasT4 ? [from('20700'), from('21200')] : []), ...last];
      const computed = from('16', '5000-D1', 'Line 45200 worksheet');
      expect(row(answer, '45200')).toEqual({
        ref: { form: 'T1', line: '45200' }, label, value: money(qualifies ? '217.08' : '0.00'),
        working: qualifies
          ? `5000-D1, Line 45200 worksheet, line 16. Earned income: ${employment} minus $0.00 for lines 20700, 21200, 22900 and 23100, not below zero, is ${eligible}; at least $4,390.00. Age and full-year residence tests met`
          : 'Employment income less lines 20700, 21200, 22900 and 23100 is below the earned-income minimum, so no supplement',
        basis: [...(qualifies ? [computed] : []), ...early, ...sources],
      });
      expect(answer.outcome).toEqual(qualifies ? { kind: 'refund', amount: dollars('217.08') } : { kind: 'zero' });
    }
  });

  test.each([['1489.99', '0.00'], ['1490.00', '217.08']])('deducts both RPP contributions and dues before testing eligibility (%s)', (tips, expected) => {
    // 5000-D1 p9: 3,000 + tips - 60 RPP - 40 dues. One cent below the minimum
    // gives zero. At the minimum there is $868.30 eligible medical × 25% = $217.08.
    const answer = estimate(entries(claim(tips), { t4Slips: [pay('3000.00', { box20: '60.00', box44: '40.00' })], medicalExpenses: medical }));
    expect(row(answer, '45200')?.value).toEqual(money(expected));
  });

  test('separating T4 wage-loss payments matters only if the verified earnings do not already qualify', () => {
    const wageLoss = { ...medical, wageLossPlanIncome: true };
    const changes = { medicalExpenses: wageLoss, t4Slips: [pay('1000.00')] };
    // At $4,389.99 verified pay, counting any of the $1,000 of T4 pay may change eligibility.
    expect(calculateReturn(entries(claim('4389.99'), changes), files)).toEqual({
      status: 'unsupported', reasons: [{
        field: 'medicalExpenses.wageLossPlanIncome', code: 'MEDICAL_WAGE_LOSS_PLAN', cra: 'T1 line 45200; 5000-D1 page 9',
        message: 'Wage-loss replacement plan income must be excluded from the supplement earned-income test. Enter the payments and contributions in the wage-loss section so BrightTax can separate them from your other T4 pay.',
      }],
    });
    // At $4,390.00 verified pay, the T4's composition cannot alter eligibility. It still
    // counts in net income: $5,390 × 3% = $161.70; ($1,000 - $161.70) × 25% = $209.58.
    const answer = estimate(entries(claim('4390.00'), changes));
    expect(row(answer, '45200')?.value).toEqual(money('209.58'));
    expect(row(answer, '45200')?.basis).toContainEqual(from('10400'));
    expect(row(answer, '45200')?.basis).not.toContainEqual(from('10100'));
    expect(answer.outcome).toEqual({ kind: 'refund', amount: dollars('209.58') });
  });

  test('dues can put tips just above the earned-income minimum back below it', () => {
    // 5000-D1 page 9: $4,390.01 less $0.02 of line 21200 dues leaves $4,389.99.
    // Counting the $1,000 of T4 pay would clear $4,390 and produce a positive
    // supplement: $1,000 medical less $161.70 (3% of $5,389.99), times 25% = $209.58.
    const answer = calculateReturn(entries(claim('4390.01'), {
      t4Slips: [pay('1000.00', { box44: '0.02' })],
      medicalExpenses: { ...medical, wageLossPlanIncome: true },
    }), files);
    expect(answer).toEqual({ status: 'unsupported', reasons: [
      expect.objectContaining({ code: 'MEDICAL_WAGE_LOSS_PLAN', field: 'medicalExpenses.wageLossPlanIncome' }),
    ] });
  });
});

describe('invalid or unsupported tips and other employment income', () => {
  const secret = 'private-value-8675309';

  test('missing emergency volunteer pay blocks the return even without a volunteer credit claim', () => {
    const missingPay = { questions: { ...questions, employmentIncomeNotOnT4: true } };
    for (const t4Slips of [[], [pay('45000.00')]]) {
      expect(calculateReturn(entries(claim('0.00', '500.00'), { ...missingPay, t4Slips }), files)).toEqual({
        status: 'unsupported', reasons: [{
          field: 'questions.employmentIncomeNotOnT4', code: 'EMPLOYMENT_INCOME_NOT_ON_T4', cra: 'T1 lines 10100, 10105 and 10400',
          message: 'Check your T4 entries for missing pay. If your box 87 pay is taxable, move it to box 14 as the T4 help explains. If a T4 is missing or unclear, ask your employer.',
        }],
      });
    }
  });

  test('a volunteer with taxable pay already in box 14, or with no pay, can still receive an estimate', () => {
    const volunteer = { claim: 'firefighter', had200EligibleHours: true, receivedExemptPay: false };
    for (const t4Slips of [[], [pay('500.00')]]) {
      // Either amount is below both basic personal amounts. No refundable credit is claimed.
      const answer = estimate(entries(null, { volunteer, t4Slips }));
      expect(row(answer, '10400')).toBeUndefined();
      expect(answer.outcome).toEqual({ kind: 'zero' });
    }
  });

  test('clergy housing on an entered T4 preserves the existing box 14 estimate', () => {
    // Existing T4 handling takes the full $50,000 of box 14 once, including the housing.
    const box14Only = estimate(entries(null, { t4Slips: [pay('50000.00')] }));
    const withBox30 = estimate(entries(null, { t4Slips: [pay('50000.00', { box30: '5000.00' })] }));
    expect(withBox30).toEqual(box14Only);
    expect(row(withBox30, '15000')?.value).toEqual(money('50000.00'));
    expect(row(withBox30, '10400')).toBeUndefined();
  });

  test.each([
    [undefined, 'otherEmploymentIncome'], [secret, 'otherEmploymentIncome'], [[], 'otherEmploymentIncome'],
    [claim(undefined), 'otherEmploymentIncome.tips'], [claim(null), 'otherEmploymentIncome.tips'],
    [claim(''), 'otherEmploymentIncome.tips'], [claim('1.2'), 'otherEmploymentIncome.tips'],
    [claim('-12.34'), 'otherEmploymentIncome.tips'], [claim(12.34), 'otherEmploymentIncome.tips'],
    [claim(secret), 'otherEmploymentIncome.tips'], [claim('90071992547409.92'), 'otherEmploymentIncome.tips'],
    [claim('0.00', null), 'otherEmploymentIncome.occasionalEarnings'],
    [claim('0.00', secret), 'otherEmploymentIncome.occasionalEarnings'],
    [claim('0.00', '0.00', null), 'otherEmploymentIncome.meetsConditions'],
    [claim('0.00', '0.00', secret), 'otherEmploymentIncome.meetsConditions'],
    [{ ...claim('3.00'), [secret]: secret }, 'otherEmploymentIncome'],
  ])('returns a field problem for malformed section %j', (raw, field) => {
    const answer = calculateReturn(entries(raw, { otherEmploymentIncome: raw }), files);
    expect(answer).toEqual({ status: 'invalid', problems: [{ field, message: expect.any(String) }] });
    expect(JSON.stringify(answer)).not.toContain(secret);
  });

  test('missing amounts and confirmation are required', () => {
    expect(checkInput(entries({}))).toEqual({
      status: 'invalid', problems: [
        { field: 'otherEmploymentIncome.tips', message: 'An amount is required. Enter "0.00" if it is zero.' },
        { field: 'otherEmploymentIncome.occasionalEarnings', message: 'An amount is required. Enter "0.00" if it is zero.' },
        { field: 'otherEmploymentIncome.meetsConditions', message: 'Answer yes or no.' },
      ],
    });
  });

  test.each([claim('723.12', '0.00', false), claim('0.00', '723.12', false)])('no or unsure on an active claim refuses the return', raw => {
    const answer = calculateReturn(entries(raw), files);
    expect(answer).toEqual({
      status: 'unsupported', reasons: [{
        field: 'otherEmploymentIncome.meetsConditions', code: 'TIPS_CONDITIONS_NOT_MET', cra: 'T1 line 10400; Form CPT20',
        message: 'These tips or occasional earnings need a check. Confirm when you received them, whether you earned them as an employee in Canada, whether they are already on a T4 or T4A, and whether you want to pay CPP on them.',
      }],
    });
    expect(JSON.stringify(answer)).not.toContain('723.12');
  });

  test.each([
    ['employmentIncomeNotOnT4', 'EMPLOYMENT_INCOME_NOT_ON_T4', 'T1 lines 10100, 10105 and 10400', 'Check your T4 entries for missing pay. If your box 87 pay is taxable, move it to box 14 as the T4 help explains. If a T4 is missing or unclear, ask your employer.'],
    ['wageLossReplacement', 'WAGE_LOSS_REPLACEMENT', 'T1 lines 10130 and 10400', 'Check the wage-loss section. BrightTax covers one plan with payments included in box 14 of your T4 slips.'],
    ['otherLine10400Income', 'OTHER_LINE_10400_INCOME', 'T1 line 10400', 'These other sources of employment income need rules that BrightTax does not cover yet.'],
    ['cpt20Election', 'CPT20_ELECTION', 'Schedule 8 lines 50373 and 50399; Form CPT20', 'Paying additional CPP contributions is not covered yet.'],
  ])('an otherwise supported tips return still refuses %s', (id, code, cra, message) => {
    expect(calculateReturn(entries(claim('723.12'), { questions: { ...questions, [id]: true } }), files)).toEqual({
      status: 'unsupported', reasons: [{ field: `questions.${id}`, code, cra, message }],
    });
  });

  test('the full condition question and block questions match their source comparison in docs/tips-2025.md', () => {
    expect(TIPS_CONDITIONS_QUESTION.split('\n')).toEqual([
      'Do all these statements apply to the amounts you entered? Answer no if any do not apply or you are unsure.',
      'Occasional earnings are payments such as a bonus or honorarium from employment that are not shown on a T4.',
      '- You received the amounts in 2025, even if you did the work earlier.',
      '- You earned them as an employee, not through self-employment.',
      '- The amounts are outside box 14 of all your T4 slips.',
      '- The amounts are not on a T4A you entered.',
      '- You earned them in Canada.',
      '- None of the amount is pay for emergency volunteer work.',
      '- You do not want to pay CPP on these amounts using Form CPT20.',
    ]);
    expect(QUESTIONS.wageLossReplacement.ask.split('\n')).toEqual([
      'Does either statement apply to your wage-loss replacement payments? Answer no if you had none. Answer yes if unsure.',
      '- You received taxable payments from a wage-loss replacement plan in 2025 outside your entered T4 slips.',
      '- You received payments from more than one plan, or you left out payments or contributions in the wage-loss section.',
    ]);
    expect(QUESTIONS.otherLine10400Income.ask.split('\n')).toEqual([
      'Did you receive any of these in 2025? Answer yes if any apply or you are unsure.',
      '- Did you receive a research grant to report after eligible expenses?',
      '- Did you receive a clergy housing allowance or an amount for eligible utilities that is not on a T4 you entered?',
      '- Did you receive foreign employment income?',
      '- Did you receive a GST/HST or QST rebate for previously deducted employment expenses or dues? Include rebates for professional dues and capital cost allowance.',
      '- Did you receive royalties for a work or an invention?',
      '- Did you receive payments from a supplementary unemployment benefit plan?',
      '- Did you receive taxable group term life insurance, medical premium benefits or other taxable premiums to report separately from T4 pay?',
      '- Did you receive Wage Earner Protection Program payments?',
      '- Did you receive a bankruptcy settlement, taxable veterans’ benefits or employee profit-sharing plan income to report on line 10400?',
    ]);
  });
});

describe('safe cent totals', () => {
  // Storage limit: 2^53 - 1 cents. The CRA prints no cap for T1 10400 itself.
  const max = '90071992547409.91';
  const nearMax = '90071992547409.90';
  const otherInterest = { creditedNotReceived: '0.00', onTaxRefund: '0.00', noSlip: nearMax };
  test('the exact maximum is representable, including a combined total', () => {
    expect(row(estimate(entries(claim(nearMax, '0.01'))), '10400')?.value).toEqual(money(max));
    expect(row(estimate(entries(claim('0.01'), { otherInterest })), '15000')?.value).toEqual(money(max));
  });

  test('one cent above the tips total limit returns a field error', () => {
    expect(calculateReturn(entries(claim(max, '0.01')), files)).toEqual({
      status: 'invalid', problems: [{
        field: 'otherEmploymentIncome',
        message: 'The tips and occasional earnings make a total too large to calculate safely. Check the amounts.',
      }],
    });
  });

  test.each([
    { t4Slips: [pay(nearMax)] },
    { otherInterest },
    { t5Slips: [{ box13: nearMax, hasOtherBoxesOrCodes: false }] },
    { dividendsWithoutSlip: { eligible: '0.00', other: '1.00' } },
    { rrspRepayments: { hbpRequired: '1.00', hbpDesignated: '0.00', llpRequired: '0.00', llpDesignated: '0.00' } },
  ])('a combined income overflow returns a field error with %j', changes => {
    const answer = calculateReturn(entries(claim(max), changes), files);
    expect(answer).toEqual({ status: 'invalid', problems: [{
      field: 'otherEmploymentIncome.tips', message: 'These amounts make a total too large to calculate safely. Check the entries.',
    }] });
    expect(JSON.stringify(answer)).not.toContain(max);
  });
});

describe('Form T691 minimum tax', () => {
  test('tips and the Canada employment amount reach the existing minimum-tax rows', () => {
    const answer = estimate(entries(claim('30000.00')));
    const draft = createDraft(2025);
    draft.lines.push(...answer.result.lines);
    const result = checkMinimumTax(draft, files.federal, false);
    // Part 1 row 1 = T1 26000 = $30,000; row 98 = $2,552 × 50% = $1,276.
    // Part 2 row 1 = $30,000 × 14.5% and row 2 = ($16,129 + $1,471) × 14.5%.
    expect(result.part1).toMatchObject({ 1: dollars('30000.00'), 98: dollars('1276.00') });
    expect(result.part2).toMatchObject({ 1: dollars('4350.00'), 2: dollars('2552.00') });
    expect(result.owed).toBe(false);
  });

  test('positive minimum tax is refused on a tips-only return', () => {
    // T1 page 5: $58,399.85 + ($1,000,000 - $253,414) × 33% = $304,773.23.
    // Schedule 11 uses the tuition carryforward to eliminate ordinary federal tax.
    // T691 Part 1 row 97: ($1,000,000 - $177,882) × 20.5% = $168,534.19.
    // Half of $304,773.23 rounds to $152,386.62, leaving $16,147.57.
    const tuition = {
      canadianFees: '0.00', foreignFees: '0.00', unusedFederal: '3000000.00', unusedSaskatchewan: '0.00',
      trainingCreditLimit: '0.00', trainingCreditClaimed: '0.00', transferredOut: '0.00',
      monthsPartTime: 0, monthsFullTime: 0, disabilityOrImpairment: false, livedInSaskatchewanAtEndOf2024: true,
    };
    expect(calculateReturn(entries(claim('1000000.00'), { tuition }), files)).toEqual({
      status: 'unsupported', reasons: [{
        field: 'input', code: 'MINIMUM_TAX_OWED', cra: 'Form T691; T1 line 41700',
        message: 'You owe alternative minimum tax (Form T691). BrightTax cannot calculate it yet, so no amount is shown.',
      }],
    });
  });
});
