// Expected answers follow Schedule 6 E (25), column 1. No hand-worked return fixtures are read here.
import { describe, expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { advancedWorkersBenefit, workersBenefit } from '../../engine/federal/workers-benefit';
import { worksheet } from '../../engine/federal/worksheet';
import { checkInput } from '../../engine/input/check-input';
import { CWB_ADVANCES_QUESTION, CWB_CONDITIONS_QUESTION } from '../../engine/input/sections/canadaWorkersBenefit';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { parseDollars, formatDollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { createResult, type ResultLine } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

type Loose = Record<string, unknown>;
const rateFiles = { federal: parseRateFile(federal), saskatchewan: parseRateFile(saskatchewan) };
const cwb = (changes: Loose = {}) => ({ claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true, advancedBasic: '0.00', advancedDisability: '0.00', ...changes });
const entries = (claim: unknown = cwb(), slip: Loose = {}, changes: Loose = {}) => ({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, questions: Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false])),
  t4Slips: [{ box10: 'SK', box14: '20000.00', box16: null, box16A: null, box18: null, box20: null,
    box22: null, box24: '0.00', box26: '0.00', box28: { cppQpp: false, ei: false, ppip: false },
    box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false, ...slip }],
  canadaWorkersBenefit: claim, ...changes,
});
function estimate(claim: unknown = cwb(), slip: Loose = {}, changes: Loose = {}) {
  const result = calculateReturn(entries(claim, slip, changes), rateFiles);
  if (result.status !== 'estimate') throw new Error(JSON.stringify(result));
  return result;
}
const find = (lines: readonly ResultLine[], form: string, line: string) => lines.find(row => row.ref.form === form && row.ref.line === line);
const money = (lines: readonly ResultLine[], form: string, line: string) => {
  const row = find(lines, form, line);
  return row?.value.kind === 'money' ? formatDollars(row.value.amount) : null;
};

// Feed invented earlier T1 rows directly so working income and adjusted net income can be varied
// independently. This also checks the 10400 path without unblocking that kind of income.
function schedule(pay: string, net = pay, changes: Loose = {}, other = '0.00', repayment = '0.00') {
  const checked = checkInput(entries(cwb(changes)));
  if (checked.status !== 'supported') throw new Error('Invalid test input');
  const draft = createDraft(2025, [], {
    'T1 41500': advancedWorkersBenefit(checked.input, rateFiles), 'T1 45300': workersBenefit(checked.input, rateFiles),
  });
  const t1 = worksheet(2025, 'T1', undefined, draft.lines);
  for (const [line, amount] of Object.entries({ '10100': pay, '10400': other, '23400': net, '23500': repayment })) {
    t1.money(line, 'Invented earlier row', parseDollars(amount), 'Test entry', [{ input: 'test' }]);
  }
  draft.ask('T1', '13010');
  draft.ask('T1', '41500');
  draft.ask('T1', '45300');
  draft.finish();
  return createResult(draft.lines).lines;
}

describe('CWB with no T4', () => {
  const claims = [
    ['basic', { claimBasic: true, claimDisabilitySupplement: false }],
    ['supplement', { claimBasic: false, claimDisabilitySupplement: true }],
    ['both', { claimBasic: true, claimDisabilitySupplement: true }],
    ['advances only', { claimBasic: false, claimDisabilitySupplement: false }],
  ] as const;
  describe.each(['0.00', '30000.00'])('interest income %s', noSlip => {
    test.each(claims)('%s gives no benefit or advance repayment without working income', (_name, parts) => {
      const changes = { t4Slips: [], otherInterest: { creditedNotReceived: '0.00', onTaxRefund: '0.00', noSlip } };
      for (const advancedBasic of ['0.00', '500.00']) {
        const advancedDisability = advancedBasic === '0.00' ? '0.00' : '200.00';
        const answer = estimate(cwb({ ...parts, advancedBasic, advancedDisability }), {}, changes);
        const rows = answer.result.lines;
        const claiming = parts.claimBasic || parts.claimDisabilitySupplement;
        expect(find(rows, 'T1', '10100')).toBeUndefined();
        expect(find(rows, 'Schedule 6', '1')).toBeUndefined();
        if (claiming) {
          // Schedule 6 p2: no employment or other working income, so rows 5 and 6 are zero.
          // Neither exceeds the working-income base; skip Steps 2 and 3 (p2/p3 instructions).
          expect(find(rows, 'Schedule 6', '5')).toEqual({
            ref: { form: 'Schedule 6', line: '5' }, label: 'Working income',
            value: { kind: 'money', amount: 0 },
            working: 'Nothing was entered for the lines in this total, so zero',
            basis: [{ kind: 'input', name: 't4Slips' }],
          });
          expect(find(rows, 'Schedule 6', '6')).toEqual({
            ref: { form: 'Schedule 6', line: '6' }, label: 'Family working income',
            value: { kind: 'money', amount: 0 },
            working: 'Line 5. Any other line in this total is blank',
            basis: [{ kind: 'line', ref: { form: 'Schedule 6', line: '5' } }],
          });
          expect(money(rows, 'T1', '45300')).toBe('$0.00');
        } else {
          // Advances alone start at Step 4: rows 1-42 are not completed.
          for (const line of ['5', '6', '15']) expect(find(rows, 'Schedule 6', line)).toBeUndefined();
          expect(find(rows, 'T1', '45300')).toBeUndefined();
        }
        for (const line of ['16', '28', '29', '42']) expect(find(rows, 'Schedule 6', line)).toBeUndefined();
        if (advancedBasic !== '0.00') {
          // Step 4: row 43 = 0, row 48 = 500 + 200 = 700, row 49 = min(0, 700) = 0.
          expect(money(rows, 'Schedule 6', '43')).toBe('$0.00');
          expect(money(rows, 'Schedule 6', '48')).toBe('$700.00');
          expect(money(rows, 'T1', '41500')).toBe('$0.00');
        }
        // No CWB or advance repayment changes the ordinary zero/interest-only tax outcome.
        expect(answer.outcome).toEqual(estimate(null, {}, changes).outcome);
      }
    });
  });
  test('a T4 still requires line 10100 even when other employment income is present', () => {
    const checked = checkInput(entries());
    if (checked.status !== 'supported') throw new Error('Invalid test input');
    const draft = createDraft(2025);
    draft.ask('T1', '10100'); // Deliberately missing after its form reached it: guard must reject it.
    worksheet(2025, 'T1', undefined, draft.lines).money('10400', 'Invented earlier row', parseDollars('100.00'), 'Test entry', [{ input: 'test' }]);
    expect(() => advancedWorkersBenefit(checked.input, rateFiles)(draft)).toThrow('T1 line 10100: required when a T4 is entered.');
  });
});

describe('basic CWB boundaries', () => {
  // Step 2: min(27% of (working - 3,000), 1,633), minus 15% of (net - 26,855), floors at zero.
  test.each([
    ['0.00', '$0.00'], ['2999.99', '$0.00'], ['3000.00', '$0.00'], ['3000.01', '$0.00'],
    ['3000.02', '$0.01'], // .02 * .27 = .0054, half up
    ['9048.12', '$1,632.99'], // 6048.12 * .27 = 1632.9924
    ['9048.13', '$1,633.00'], ['9048.14', '$1,633.00'], ['10000.00', '$1,633.00'],
  ])('working income %s', (pay, expected) => expect(money(schedule(pay), 'T1', '45300')).toBe(expected));
  test.each([
    ['26854.99', '$1,633.00'], ['26855.00', '$1,633.00'], ['26855.01', '$1,633.00'],
    ['26855.04', '$1,632.99'], // .04 * .15 = .006 => .01 reduction
    ['37741.60', '$0.01'], ['37741.63', '$0.01'], ['37741.64', '$0.00'],
    ['37741.99', '$0.00'], ['37742.00', '$0.00'], ['37742.01', '$0.00'],
  ])('adjusted net income %s', (net, expected) => expect(money(schedule('20000.00', net), 'T1', '45300')).toBe(expected));
  test('page 2 and 3 instructions leave an uncompleted Step 2 blank', () => {
    expect(find(schedule('3000.00'), 'Schedule 6', '16')).toBeUndefined();
    expect(find(schedule('20000.00', '37742.00'), 'Schedule 6', '16')).toBeUndefined();
    expect(find(schedule('3000.01'), 'Schedule 6', '16')).toBeDefined();
    expect(find(schedule('20000.00', '37741.99'), 'Schedule 6', '16')).toBeDefined();
  });
});

describe('disability supplement boundaries', () => {
  const disability = { claimBasic: false, claimDisabilitySupplement: true };
  // Step 3: min(27% of (working - 1,150), 843), minus 15% of (net - 37,740), floors at zero.
  test.each([
    ['0.00', '$0.00'], ['1149.99', '$0.00'], ['1150.00', '$0.00'], ['1150.01', '$0.00'], ['1150.02', '$0.01'],
    ['4272.20', '$842.99'], ['4272.21', '$843.00'], ['4272.22', '$843.00'], ['4272.23', '$843.00'],
  ])('working income %s', (pay, expected) => expect(money(schedule(pay, pay, disability), 'T1', '45300')).toBe(expected));
  test.each([
    ['37739.99', '$843.00'], ['37740.00', '$843.00'], ['37740.01', '$843.00'], ['37740.04', '$842.99'],
    ['43359.90', '$0.01'], // 5619.90 * .15 = 842.985 => 842.99
    ['43359.96', '$0.01'], ['43359.97', '$0.00'], ['43359.99', '$0.00'], ['43360.00', '$0.00'], ['43360.01', '$0.00'],
  ])('adjusted net income %s', (net, expected) => expect(money(schedule('20000.00', net, disability), 'T1', '45300')).toBe(expected));
  test('both parts add, and a non-completed basic part is zero on row 41', () => {
    const both = schedule('20000.00', '20000.00', { claimDisabilitySupplement: true });
    expect(money(both, 'Schedule 6', '41')).toBe('$1,633.00');
    expect(money(both, 'T1', '45300')).toBe('$2,476.00'); // 1633 + 843
    const only = schedule('2000.00', '2000.00', { claimDisabilitySupplement: true });
    expect(find(only, 'Schedule 6', '28')).toBeUndefined();
    expect(money(only, 'Schedule 6', '41')).toBe('$0.00');
    expect(money(only, 'T1', '45300')).toBe('$229.50'); // 850 * .27
  });
  test('page 2 and 3 instructions leave an uncompleted Step 3 blank', () => {
    expect(find(schedule('1150.00', '1150.00', disability), 'Schedule 6', '29')).toBeUndefined();
    expect(find(schedule('20000.00', '43360.00', disability), 'Schedule 6', '29')).toBeUndefined();
    expect(find(schedule('1150.01', '1150.01', disability), 'Schedule 6', '29')).toBeDefined();
  });
});

describe('signed net income and working income', () => {
  test('negative row 7 is kept until row 12, with 23500 subtracted before flooring', () => {
    const rows = schedule('20000.00', '-500.00', {}, '0.00', '100.00');
    expect(money(rows, 'Schedule 6', '7')).toBe('-$600.00');
    expect(money(rows, 'Schedule 6', '10')).toBe('-$600.00');
    expect(money(rows, 'Schedule 6', '12')).toBe('$0.00');
    expect(money(rows, 'Schedule 6', '15')).toBe('$0.00');
    expect(money(rows, 'T1', '45300')).toBe('$1,633.00');
  });
  test('both employment lines count', () => {
    const rows = schedule('3000.00', '4000.00', {}, '1000.00');
    expect(money(rows, 'Schedule 6', '1')).toBe('$4,000.00');
    expect(money(rows, 'T1', '45300')).toBe('$270.00'); // (4000 - 3000) * 27%
  });
});

describe('RC210 and final return', () => {
  // Step 4 line 49 = min(credit, box 10 + box 11); the boxes need not match which part is claimed.
  test.each([
    ['0.00', '0.00', '$0.00'], ['0.01', '0.00', '$0.01'], ['500.00', '200.00', '$700.00'],
    ['1632.99', '0.00', '$1,632.99'], ['1633.00', '0.00', '$1,633.00'], ['1633.01', '0.00', '$1,633.00'],
    ['0.00', '2000.00', '$1,633.00'],
  ])('boxes %s and %s', (advancedBasic, advancedDisability, expected) => {
    expect(money(schedule('20000.00', '20000.00', { advancedBasic, advancedDisability }), 'T1', '41500')).toBe(expected);
  });
  test.each([true, false])('advances with no claim and meetsConditions %s give zero, not a refusal', meetsConditions => {
    const result = estimate(cwb({ claimBasic: false, meetsConditions, advancedBasic: '500.00', advancedDisability: '200.00' })).result;
    expect(money(result.lines, 'Schedule 6', '43')).toBe('$0.00');
    expect(money(result.lines, 'Schedule 6', '48')).toBe('$700.00');
    expect(money(result.lines, 'Schedule 6', '49')).toBe('$0.00');
    expect(money(result.lines, 'T1', '41500')).toBe('$0.00');
    expect(find(result.lines, 'T1', '45300')).toBeUndefined();
    expect(find(result.lines, 'Schedule 6', '1')).toBeUndefined();
  });
  test('a supplement claim can report basic advances', () => {
    const rows = schedule('20000.00', '20000.00', { claimBasic: false, claimDisabilitySupplement: true, advancedBasic: '900.00' });
    expect(money(rows, 'T1', '41500')).toBe('$843.00');
  });
  test('no entitlement still reports received advances and zero on 41500', () => {
    const rows = schedule('50000.00', '50000.00', { claimDisabilitySupplement: true, advancedBasic: '500.00' });
    expect(money(rows, 'Schedule 6', '38120')).toBe('$500.00');
    expect(money(rows, 'T1', '41500')).toBe('$0.00');
    expect(money(rows, 'T1', '45300')).toBe('$0.00');
  });
  test('both T1 lines reach all their totals and the refund', () => {
    // 20,000 pay, CPP 981.75 (base 816.75, enhanced 165), EI 328, tax withheld 500.
    // Ordinary federal tax = 19,835 * .145 - (16,129+816.75+328+1471)*.145
    // = 2876.08 - 2717.99 = 158.09. Saskatchewan tax is zero.
    // CWB = 1633; advance = 700. Payable = 858.09, credits = 2133; refund = 1274.91.
    const slip = { box16: '981.75', box18: '328.00', box22: '500.00', box24: null, box26: null };
    const answer = estimate(cwb({ advancedBasic: '700.00' }), slip);
    for (const [line, amount] of Object.entries({ '41500': '$700.00', '42000': '$858.09', '43500': '$858.09', '45300': '$1,633.00', '48200': '$2,133.00', '48400': '$1,274.91' })) {
      expect(money(answer.result.lines, 'T1', line)).toBe(amount);
    }
    expect(answer.outcome).toEqual({ kind: 'refund', amount: parseDollars('1274.91') });
    expect(estimate(null, slip).outcome).toEqual({ kind: 'refund', amount: parseDollars('341.91') });
  });
  test('the remaining CWB reduces a balance owing, and full advances cancel it exactly', () => {
    // Same 20,000 employment example above, but no tax withheld: ordinary tax is 158.09.
    // CWB 1633 less advances 1600 leaves 33; balance = 158.09 - 33 = 125.09.
    // Advances at or above the credit cap leave the ordinary 158.09 balance unchanged.
    const slip = { box16: '981.75', box18: '328.00', box24: null, box26: null };
    expect(estimate(cwb({ advancedBasic: '1600.00' }), slip).outcome)
      .toEqual({ kind: 'balanceOwing', amount: parseDollars('125.09') });
    for (const advancedBasic of ['1633.00', '2000.00']) {
      expect(estimate(cwb({ advancedBasic }), slip).outcome)
        .toEqual({ kind: 'balanceOwing', amount: parseDollars('158.09') });
    }
  });
});

describe('entries and reasons', () => {
  const tuition = (changes: Loose = {}) => ({
    canadianFees: '0.00', foreignFees: '0.00', unusedFederal: '0.00', unusedSaskatchewan: '0.00',
    trainingCreditLimit: '0.00', trainingCreditClaimed: '0.00', transferredOut: '0.00',
    monthsPartTime: 0, monthsFullTime: 0, disabilityOrImpairment: false,
    livedInSaskatchewanAtEndOf2024: true, ...changes,
  });
  describe.each([
    ['basic', { claimBasic: true, claimDisabilitySupplement: false }],
    ['supplement', { claimBasic: false, claimDisabilitySupplement: true }],
    ['both', { claimBasic: true, claimDisabilitySupplement: true }],
  ])('full-time study with %s claimed', (_name, choices) => {
    test.each([3, 4, 7, 8, 12])('checks %s full-time months with box 32005 ticked', monthsFullTime => {
      // 32005 confirms DTC OR impairment; neither Schedule 11 nor T2202 (25) says to
      // convert part-time months to full-time. It does not bypass the month check.
      const answer = calculateReturn(entries(cwb(choices), {}, {
        tuition: tuition({ monthsFullTime, disabilityOrImpairment: true }),
      }), rateFiles);
      if (monthsFullTime >= 8) {
        expect(answer).toEqual({ status: 'unsupported', reasons: [
          expect.objectContaining({ code: 'CWB_STUDY_CONFLICT', field: 'canadaWorkersBenefit.meetsConditions' }),
          expect.objectContaining({ code: 'CWB_STUDY_CONFLICT', field: 'tuition.monthsFullTime' }),
        ] });
      } else {
        expect(answer.status).toBe('estimate');
        if (answer.status !== 'estimate') return;
        const warning = answer.checklist.find(item => item.code === 'CWB_STUDY_WEEKS_CHECK');
        if (monthsFullTime === 3) expect(warning).toBeUndefined();
        else expect(warning).toEqual({ code: 'CWB_STUDY_WEEKS_CHECK', field: 'tuition.monthsFullTime', cra: null,
          message: 'Check that your full-time study in 2025 came to 13 weeks or less in total, as confirmed in your CWB conditions answer. Count weeks, not calendar months: a short course can touch several months. If the total was more than 13 weeks, correct your CWB conditions answer before relying on this estimate.',
        });
      }
    });
  });
  test.each([3, 4, 7, 8, 12])('basic claim with box 32005 unticked and %s months uses the same study check', monthsFullTime => {
    const answer = calculateReturn(entries(cwb(), {}, { tuition: tuition({ monthsFullTime }) }), rateFiles);
    expect(answer.status).toBe(monthsFullTime >= 8 ? 'unsupported' : 'estimate');
    if (answer.status === 'unsupported') expect(answer.reasons).toEqual([
      expect.objectContaining({ code: 'CWB_STUDY_CONFLICT', field: 'canadaWorkersBenefit.meetsConditions' }),
      expect.objectContaining({ code: 'CWB_STUDY_CONFLICT', field: 'tuition.monthsFullTime' }),
    ]);
    if (answer.status === 'estimate') expect(answer.checklist.some(item => item.code === 'CWB_STUDY_WEEKS_CHECK')).toBe(monthsFullTime >= 4);
  });
  test('study conflict explains both answers without echoing the entered months', () => {
    const answer = calculateReturn(entries(cwb(), {}, { tuition: tuition({ monthsFullTime: 12 }) }), rateFiles);
    expect(answer).toMatchObject({ status: 'unsupported', reasons: [
      { message: 'Your full-time study months and CWB conditions answer need checking. So many full-time months usually means more than 13 weeks of full-time study in total. Check the total weeks in 2025, the full-time months on your tuition certificates, and both answers. No estimate is shown until these answers are resolved.' },
      { code: 'CWB_STUDY_CONFLICT' },
    ] });
    expect(JSON.stringify(answer)).not.toContain('12');
  });
  test.each([3, 4, 7, 8, 12])('no claim or advances only with %s months never triggers the study check', monthsFullTime => {
    for (const claim of [null, cwb({ claimBasic: false }), cwb({ claimBasic: false, meetsConditions: false }),
      cwb({ claimBasic: false, advancedBasic: '100.00' }), cwb({ claimBasic: false, meetsConditions: false, advancedBasic: '100.00' })]) {
      const answer = estimate(claim, {}, { tuition: tuition({ monthsFullTime }) });
      expect(answer.checklist.some(item => item.code === 'CWB_STUDY_WEEKS_CHECK')).toBe(false);
      // Regression for Gemini mutation M13: a non-null entry without a claim still needs this reminder.
      expect(answer.checklist.map(item => item.code)).toContain('CANADA_WORKERS_BENEFIT');
    }
  });
  test('part-time months and zero tuition do not trigger a full-time study check', () => {
    for (const value of [null, tuition(), tuition({ monthsPartTime: 12 })]) {
      expect(estimate(cwb(), {}, { tuition: value }).checklist.some(item => item.code === 'CWB_STUDY_WEEKS_CHECK')).toBe(false);
    }
  });
  test('conditions answered no retain the eligibility refusal without a second study conflict', () => {
    expect(calculateReturn(entries(cwb({ meetsConditions: false }), {}, { tuition: tuition({ monthsFullTime: 12 }) }), rateFiles))
      .toMatchObject({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'CWB_CONDITIONS_NOT_MET' })] });
  });
  test('the review example refuses contradictory disability answers and identifies both fields', () => {
    const answer = calculateReturn(entries(cwb({ claimDisabilitySupplement: true }), {
      box16: '981.75', box18: '328.00', box24: null, box26: null,
    }, { tuition: tuition({ canadianFees: '4500.00', monthsPartTime: 2 }) }), rateFiles);
    const message = 'Your CWB disability supplement and tuition disability answers disagree. The supplement needs eligibility for the disability tax credit in 2025 and CRA approval of Form T2201 covering 2025. The tuition answer says you were not eligible for that credit and did not have the separately certified impairment. Check your CRA approval and your tuition disability answer, then correct the answer that is wrong. No estimate is shown until they agree.';
    expect(answer).toEqual({ status: 'unsupported', reasons: [
      { code: 'CWB_TUITION_DISABILITY_CONFLICT', cra: 'Schedule 6; Schedule 11 box 32005; Form T2201', field: 'canadaWorkersBenefit.meetsConditions', message },
      { code: 'CWB_TUITION_DISABILITY_CONFLICT', cra: 'Schedule 6; Schedule 11 box 32005; Form T2201', field: 'tuition.disabilityOrImpairment', message },
    ] });
  });
  test.each([
    ['canadianFees', '4500.00'], ['foreignFees', '500.00'], ['unusedFederal', '500.00'],
    ['unusedSaskatchewan', '500.00'], ['trainingCreditClaimed', '100.00'], ['transferredOut', '100.00'],
    ['monthsPartTime', 1], ['monthsFullTime', 1],
  ])('active tuition field %s makes the conflicting answer relevant', (field, value) => {
    const answer = checkInput(entries(cwb({ claimBasic: false, claimDisabilitySupplement: true }), {}, { tuition: tuition({ [field]: value }) }));
    expect(answer).toMatchObject({ status: 'unsupported', reasons: [
      expect.objectContaining({ code: 'CWB_TUITION_DISABILITY_CONFLICT', field: 'canadaWorkersBenefit.meetsConditions' }),
      expect.objectContaining({ code: 'CWB_TUITION_DISABILITY_CONFLICT', field: 'tuition.disabilityOrImpairment' }),
    ] });
  });
  test.each([null, tuition(), tuition({ trainingCreditLimit: '500.00' })])('absent or zero tuition never contradicts a supplement claim', value => {
    const answer = estimate(cwb({ claimBasic: false, claimDisabilitySupplement: true }), {}, { tuition: value });
    expect(money(answer.result.lines, 'T1', '45300')).toBe('$843.00'); // Schedule 6 maximum supplement, net income below reduction base.
  });
  test.each([true, false])('confirmed supplement with basic claim %s does not require line 31600', claimBasic => {
    for (const disabilityAmount of [null, { meetsConditions: true }]) {
      const answer = estimate(cwb({ claimBasic, claimDisabilitySupplement: true }), {}, {
        disabilityAmount, tuition: tuition({ canadianFees: '4500.00', monthsPartTime: 2, disabilityOrImpairment: true }),
      });
      expect(money(answer.result.lines, 'T1', '45300')).toBe(claimBasic ? '$2,476.00' : '$843.00'); // 1633 + 843, or 843 alone.
      if (disabilityAmount === null) expect(find(answer.result.lines, 'T1', '31600')).toBeUndefined();
    }
  });
  test.each([true, false])('tuition answer %s does not itself claim or establish the supplement', disabilityOrImpairment => {
    const changes = { tuition: tuition({ canadianFees: '4500.00', monthsPartTime: 2, disabilityOrImpairment }) };
    expect(money(estimate(cwb(), {}, changes).result.lines, 'T1', '45300')).toBe('$1,633.00');
    expect(estimate(null, {}, changes).status).toBe('estimate');
    expect(estimate(cwb({ claimBasic: false, meetsConditions: false, advancedBasic: '100.00' }), {}, changes).status).toBe('estimate');
    expect(calculateReturn(entries(cwb({ claimDisabilitySupplement: true, meetsConditions: false }), {}, changes), rateFiles))
      .toMatchObject({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'CWB_CONDITIONS_NOT_MET' })] });
  });
  test.each([
    [false, true, true], [true, true, false], [true, false, false], [false, false, false],
  ])('basic %s supplement %s: missing-basic reminder is %s', (claimBasic, claimDisabilitySupplement, reminder) => {
    const checklist = estimate(cwb({ claimBasic, claimDisabilitySupplement })).checklist;
    const found = checklist.find(item => item.code === 'CWB_BASIC_AMOUNT_CHECK');
    if (reminder) expect(found).toEqual({
      code: 'CWB_BASIC_AMOUNT_CHECK', field: 'canadaWorkersBenefit.claimBasic', cra: null,
      message: 'You are claiming only the Canada workers benefit disability supplement. Check whether you also qualify for the basic amount in Schedule 6, Step 2. It is not included in this estimate.',
    });
    else expect(found).toBeUndefined();
  });
  test.each([null, cwb({ claimBasic: false, meetsConditions: false }), cwb({ claimBasic: false, advancedBasic: null, advancedDisability: null })])(
    'none or zero with no claims leaves every new line blank', claim => {
      const answer = estimate(claim);
      expect(answer.result.lines.filter(row => row.ref.form === 'Schedule 6' || ['41500', '45300'].includes(row.ref.line))).toEqual([]);
      expect(answer.outcome).toEqual(estimate(null).outcome);
    });
  test('omitted RC210 boxes mean blank', () => {
    const claim: Loose = cwb();
    delete claim.advancedBasic;
    delete claim.advancedDisability;
    expect(estimate(claim).result).toEqual(estimate(cwb()).result);
  });
  test('a missing section is an error, never none', () => {
    const raw: Loose = entries();
    delete raw.canadaWorkersBenefit;
    expect(calculateReturn(raw, rateFiles)).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field: 'canadaWorkersBenefit' })] });
  });
  test.each(['claimBasic', 'claimDisabilitySupplement', 'meetsConditions'])('missing or wrong %s', field => {
    for (const value of [undefined, null, 'true', 1, [], {}]) {
      expect(calculateReturn(entries(cwb({ [field]: value })), rateFiles)).toMatchObject({
        status: 'invalid', problems: [expect.objectContaining({ field: `canadaWorkersBenefit.${field}` })],
      });
    }
  });
  test.each(['advancedBasic', 'advancedDisability'])('bad amounts in %s', field => {
    for (const value of ['-0.01', '-0.00', '1', '1.1', '1,000.00', ' 1.00', '1.00 ', '$1.00', 1, [], {}, '90071992547409.92']) {
      expect(calculateReturn(entries(cwb({ [field]: value })), rateFiles)).toMatchObject({
        status: 'invalid', problems: [expect.objectContaining({ field: `canadaWorkersBenefit.${field}` })],
      });
    }
  });
  test.each(['wrong', 3, false, []])('wrong section shape', claim => {
    expect(calculateReturn(entries(claim), rateFiles).status).toBe('invalid');
  });
  test('combined advances overflow is a field error, not a crash; the largest safe sum works', () => {
    // 90,071,992,547,409.91 is the largest safely represented cent amount.
    expect(calculateReturn(entries(cwb({ advancedBasic: '90071992547409.91', advancedDisability: '0.01' })), rateFiles))
      .toEqual({ status: 'invalid', problems: [{ field: 'canadaWorkersBenefit', message: 'The total RC210 advance payments are too large. Check the amounts in both boxes.' }] });
    const rows = estimate(cwb({ advancedBasic: '90071992547409.90', advancedDisability: '0.01' })).result.lines;
    expect(money(rows, 'Schedule 6', '48')).toBe('$90,071,992,547,409.91');
    expect(money(rows, 'T1', '41500')).toBe('$1,633.00');
  });
  test('messages never echo typed values or unknown field names', () => {
    const marker = 'InventedPrivateText000000000';
    const claims = [marker, cwb({ [marker]: marker }), ...['claimBasic', 'claimDisabilitySupplement', 'meetsConditions', 'advancedBasic', 'advancedDisability'].map(field => cwb({ [field]: marker }))];
    for (const claim of claims) {
      const answer = calculateReturn(entries(claim), rateFiles);
      expect(answer.status).toBe('invalid');
      expect(JSON.stringify(answer)).not.toContain(marker);
    }
  });
  test.each([{ claimBasic: true }, { claimBasic: false, claimDisabilitySupplement: true }])('unconfirmed active claim is refused', choices => {
    expect(calculateReturn(entries(cwb({ ...choices, meetsConditions: false })), rateFiles)).toMatchObject({
      status: 'unsupported', reasons: [expect.objectContaining({ code: 'CWB_CONDITIONS_NOT_MET' })],
    });
  });
  test('age 18 contradicts an active claim, age 19 is allowed even with a December birthday', () => {
    expect(calculateReturn(entries(cwb(), {}, { birthYear: 2007, birthMonth: 1 }), rateFiles)).toMatchObject({
      status: 'unsupported', reasons: [expect.objectContaining({ code: 'CWB_UNDER_19' })],
    });
    expect(estimate(cwb(), {}, { birthYear: 2006, birthMonth: 12 }).status).toBe('estimate');
    expect(estimate(cwb({ claimBasic: false, meetsConditions: false, advancedBasic: '50.00' }), {}, { birthYear: 2007 }).status).toBe('estimate');
  });
  test('box 87 has its existing blocker and a reason explaining the missing CWB election', () => {
    const answer = calculateReturn(entries(cwb(), { box87: '100.00' }), rateFiles);
    expect(answer).toMatchObject({ status: 'unsupported', reasons: [
      expect.objectContaining({ code: 'EMERGENCY_VOLUNTEER' }),
      expect.objectContaining({ code: 'CWB_EXEMPT_ALLOWANCE', message: expect.stringContaining('optional choice') }),
    ] });
    expect(estimate(cwb(), { box87: '0.00' }).status).toBe('estimate');
  });
  test.each(['scholarships', 'selfEmployment', 'indianActExemptIncome', 'rdspIncome', 'universalChildCareBenefit'])('%s stays blocked', question => {
    const raw = entries(cwb());
    raw.questions[question] = true;
    expect(calculateReturn(raw, rateFiles).status).toBe('unsupported');
  });
  test('dependants, nonresidents and deceased returns stay blocked', () => {
    for (const changes of [{ hasDependants: true }, { residentOfSaskatchewanAllYear: false }]) {
      expect(calculateReturn(entries(cwb(), {}, changes), rateFiles).status).toBe('unsupported');
    }
    const raw = entries(); raw.questions.diedIn2025 = true;
    expect(calculateReturn(raw, rateFiles).status).toBe('unsupported');
  });
  test('the disability reminder appears only without a supplement claim', () => {
    const changes = { disabilityAmount: { meetsConditions: true } };
    for (const claim of [null, cwb(), cwb({ claimBasic: false })]) {
      expect(estimate(claim, {}, changes).checklist.map(item => item.code)).toContain('CWB_DISABILITY_SUPPLEMENT_CHECK');
    }
    const result = estimate(cwb({ claimDisabilitySupplement: true }), {}, changes);
    expect(result.checklist.map(item => item.code)).not.toContain('CWB_DISABILITY_SUPPLEMENT_CHECK');
    expect(result.checklist.map(item => item.code)).not.toContain('CANADA_WORKERS_BENEFIT');
    expect(estimate(null).checklist.map(item => item.code)).toContain('CANADA_WORKERS_BENEFIT');
  });
});

describe('plain questions checked sentence by sentence', () => {
  test('every claimant condition on page 1 and the DTC approval condition is present', () => {
    expect(CWB_CONDITIONS_QUESTION.split('\n')).toEqual([
      'Are all the following statements true? Answer no if you are unsure.',
      // Page 1 positive conditions: residence, working income, and age or living with a partner or child.
      '- You were a resident of Canada throughout 2025.',
      '- You earned working income in 2025.',
      '- On December 31, 2025, you were at least 19 years old or lived with your spouse, common-law partner or child.',
      // Page 1 exclusions: >13 weeks, a period >=90 days, tax-exempt foreign official/family/employee.
      '- If you were enrolled full time at a designated educational institution for more than 13 weeks in total in 2025, you had an eligible dependant for this benefit at year-end.',
      '- If you are claiming the basic benefit for a child, you are the only person claiming it for that child.',
      '- You were not confined to a prison or similar institution for a period of at least 90 days in 2025.',
      '- You were not exempt from Canadian income tax for any period in 2025 as an officer or servant of another country residing in Canada, such as a diplomat.',
      '- You were not exempt from Canadian income tax for any period in 2025 as a family member living with such a person or as their employee.',
      // CRA Who is eligible: DTC eligible with approved T2201 on file; only required for the supplement.
      '- If you are claiming the disability supplement, you were eligible for the disability tax credit for 2025 and the CRA has an approved Form T2201 for you that covers 2025.',
    ]);
    expect(CWB_ADVANCES_QUESTION).toBe('Enter the totals from boxes 10 and 11 of all your RC210 slips for 2025, even if you are not claiming either part of the Canada workers benefit. Leave a box blank if you received no amount for it. If you are unsure, check your slips in CRA My Account before continuing.');
  });
});

describe('minimum tax is still refused', () => {
  // T691 row 1 = -100,000; dues add-back 550,000 -> row 82 = 450,000. Row 95 = 272,118.
  // Row 97 = 55,784.19; row 98 = 1,276; row 103 = 54,508.19. Regular tax is zero, so AMT is owed.
  // CWB would otherwise be 1,633 + 843, but neither refundable credit nor advances changes T691.
  test.each(['0.00', '500.00'])('with advances %s', advancedBasic => {
    const answer = calculateReturn(entries(cwb({ claimDisabilitySupplement: true, advancedBasic }), {
      box14: '1000000.00', box44: '1100000.00',
    }), rateFiles);
    expect(answer).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'MINIMUM_TAX_OWED' })] });
  });
});

describe('every line label, working and source', () => {
  const describeRow = (row: ResultLine) => [row.label, row.working, row.basis.map(source => {
    if (source.kind === 'input') return source.name;
    if (source.kind === 'rate') return `${source.jurisdiction}:${source.id}`;
    return `${source.ref.form} ${source.ref.line}`;
  }).join(', ')];
  const details = (rows: readonly ResultLine[]) => Object.fromEntries(rows
    .filter(row => row.ref.form === 'Schedule 6' || ['41500', '45300'].includes(row.ref.line))
    .map(row => [`${row.ref.form} ${row.ref.line}`, describeRow(row)]));

  test('all completed steps, both claims and both RC210 boxes', () => {
    // At 20,000 working/net income: rows 18/20 = 17,000/4,590, rows 31/33 = 18,850/5,089.50.
    // No phase-out: credit = 1,633 + 843 = 2,476; advances = 500 + 200 = 700, below credit.
    expect(details(schedule('20000.00', '20000.00', { claimDisabilitySupplement: true, advancedBasic: '500.00', advancedDisability: '200.00' }))).toEqual({
      'Schedule 6 1': ['Employment income and other employment income from line 10100 and line 10400 of the return', '$20,000.00 + $0.00. Any other line in this total is blank', 'T1 10100, T1 10400'],
      'Schedule 6 5': ['Working income', 'Line 1. Any other line in this total is blank', 'Schedule 6 1'],
      'Schedule 6 6': ['Family working income', 'Line 5. Any other line in this total is blank', 'Schedule 6 5'],
      'Schedule 6 7': ['Net income from line 23600 of the return (or the amount you would have entered if the instructions on line 23600 said "if negative, show in brackets")', 'T1 line 23400 minus line 23500, keeping a negative result', 'T1 23400, T1 23500'],
      'Schedule 6 10': ['Add lines 7 to 9.', 'Line 7. Any other line in this total is blank', 'Schedule 6 7'],
      'Schedule 6 12': ['Line 10 minus line 11 (if negative, enter "0")', 'Line 10, not below zero. Line 11 is blank', 'Schedule 6 10'],
      'Schedule 6 13': ['Add the amounts from line 12 in columns 1 and 2.', 'Line 12. Any other line in this total is blank', 'Schedule 6 12'],
      'Schedule 6 15': ['Adjusted family net income', 'Line 13. Line 14 is blank because there is no eligible spouse', 'Schedule 6 13'],
      'Schedule 6 16': ['Family working income from line 6', 'Schedule 6, line 6', 'Schedule 6 6'],
      'Schedule 6 17': ['Base amount', 'Printed amount: $3,000.00', 'federal:cwbBasicWorkingBase'],
      'Schedule 6 18': ['Line 16 minus line 17 (if negative, enter "0")', '$20,000.00 minus $3,000.00, not below zero', 'Schedule 6 16, Schedule 6 17'],
      'Schedule 6 20': ['Line 18 multiplied by the percentage from line 19', '$17,000.00 times 27%', 'Schedule 6 18, federal:cwbWorkingRate'],
      'Schedule 6 21': ['Maximum benefit', 'Printed amount: $1,633.00', 'federal:cwbBasicMaximum'],
      'Schedule 6 22': ['Enter whichever is less: amount from line 20 or line 21.', 'Lesser of $4,590.00 and $1,633.00', 'Schedule 6 20, Schedule 6 21'],
      'Schedule 6 23': ['Adjusted family net income from line 15', 'Schedule 6, line 15', 'Schedule 6 15'],
      'Schedule 6 24': ['Base amount', 'Printed amount: $26,855.00', 'federal:cwbBasicReductionBase'],
      'Schedule 6 25': ['Line 23 minus line 24 (if negative, enter "0")', '$20,000.00 minus $26,855.00, not below zero', 'Schedule 6 23, Schedule 6 24'],
      'Schedule 6 27': ['Line 25 multiplied by the percentage from line 26', '$0.00 times 15%', 'Schedule 6 25, federal:cwbReductionRate'],
      'Schedule 6 28': ['Line 22 minus line 27 (if negative, enter "0")', '$1,633.00 minus $0.00, not below zero', 'Schedule 6 22, Schedule 6 27'],
      'Schedule 6 29': ['Amount from line 5 in column 1', 'Schedule 6, line 5', 'Schedule 6 5'],
      'Schedule 6 30': ['Base amount', 'Printed amount: $1,150.00', 'federal:cwbDisabilityWorkingBase'],
      'Schedule 6 31': ['Line 29 minus line 30 (if negative, enter "0")', '$20,000.00 minus $1,150.00, not below zero', 'Schedule 6 29, Schedule 6 30'],
      'Schedule 6 33': ['Line 31 multiplied by the percentage from line 32', '$18,850.00 times 27%', 'Schedule 6 31, federal:cwbWorkingRate'],
      'Schedule 6 34': ['Enter whichever is less: amount from line 33 or $843.', 'Lesser of $5,089.50 and $843.00', 'Schedule 6 33, federal:cwbDisabilityMaximum'],
      'Schedule 6 35': ['Adjusted family net income from line 15', 'Schedule 6, line 15', 'Schedule 6 15'],
      'Schedule 6 36': ['Base amount', 'Printed amount: $37,740.00', 'federal:cwbDisabilityReductionBase'],
      'Schedule 6 37': ['Line 35 minus line 36 (if negative, enter "0")', '$20,000.00 minus $37,740.00, not below zero', 'Schedule 6 35, Schedule 6 36'],
      'Schedule 6 39': ['Line 37 multiplied by the percentage from line 38', '$0.00 times 15%', 'Schedule 6 37, federal:cwbReductionRate'],
      'Schedule 6 40': ['Line 34 minus line 39 (if negative, enter "0")', '$843.00 minus $0.00, not below zero', 'Schedule 6 34, Schedule 6 39'],
      'Schedule 6 41': ['If you completed Step 2, enter the amount from line 28. If not, enter "0".', 'Schedule 6, line 28', 'Schedule 6 28'],
      'Schedule 6 42': ['Line 40 plus line 41', '$843.00 + $1,633.00. Any other line in this total is blank', 'Schedule 6 40, Schedule 6 41'],
      'Schedule 6 43': ['Enter whichever is more: amount from line 28 or line 42. If you are not claiming the basic CWB or the CWB disability supplement, enter "0".', 'Schedule 6, line 42', 'Schedule 6 42'],
      'Schedule 6 38120': ['Total basic ACWB paid to you (box 10 of your RC210 slip)', 'Total from your RC210 box 10', 'canadaWorkersBenefit.advancedBasic'],
      'Schedule 6 46': ['Line 44 plus line 45', 'Line 38120. Any other line in this total is blank', 'Schedule 6 38120'],
      'Schedule 6 38122': ['Total ACWB disability supplement paid to you (box 11 of your RC210 slip)', 'Total from your RC210 box 11', 'canadaWorkersBenefit.advancedDisability'],
      'Schedule 6 48': ['Line 46 plus line 47', '$500.00 + $200.00. Any other line in this total is blank', 'Schedule 6 46, Schedule 6 38122'],
      'Schedule 6 49': ['Advanced Canada workers benefit', 'Lesser of $2,476.00 and $700.00', 'Schedule 6 43, Schedule 6 48'],
      'T1 41500': ['Advanced Canada workers benefit (ACWB) (complete Schedule 6)', 'Schedule 6, line 49', 'Schedule 6 49'],
      'T1 45300': ['Canada workers benefit (CWB) (complete Schedule 6)', 'Schedule 6, line 42', 'Schedule 6 42'],
    });
  });
  test('actual return with 10400 blank, and no advances', () => {
    const rows = details(estimate().result.lines);
    expect(rows['Schedule 6 1']).toEqual(['Employment income and other employment income from line 10100 and line 10400 of the return', 'T1 line 10100. Any other line in this total is blank', 'T1 10100']);
    expect(rows['Schedule 6 49']).toEqual(['Advanced Canada workers benefit', 'No RC210 advance payments, so zero', 'canadaWorkersBenefit.advancedBasic, canadaWorkersBenefit.advancedDisability']);
    expect(rows['T1 45300']).toEqual(['Canada workers benefit (CWB) (complete Schedule 6)', 'Schedule 6, line 28', 'Schedule 6 28']);
  });
  test('basic-only advances use row 28', () => {
    const rows = details(schedule('20000.00', '20000.00', { advancedBasic: '500.00' }));
    expect(rows['Schedule 6 43']).toEqual(['Enter whichever is more: amount from line 28 or line 42. If you are not claiming the basic CWB or the CWB disability supplement, enter "0".', 'Schedule 6, line 28', 'Schedule 6 28']);
  });
  test('row 41 explains zero when Step 2 was not completed', () => {
    const rows = details(schedule('2000.00', '2000.00', { claimDisabilitySupplement: true }));
    expect(rows['Schedule 6 41']).toEqual(['If you completed Step 2, enter the amount from line 28. If not, enter "0".', 'Step 2 was not completed, so zero', 'canadaWorkersBenefit.claimBasic, canadaWorkersBenefit.claimDisabilitySupplement']);
  });
  test('advances-only row 43 explains why it is zero', () => {
    const rows = details(estimate(cwb({ claimBasic: false, advancedBasic: '1.00' })).result.lines);
    expect(rows['Schedule 6 43']).toEqual(['Enter whichever is more: amount from line 28 or line 42. If you are not claiming the basic CWB or the CWB disability supplement, enter "0".', 'Neither part is claimed, so zero', 'canadaWorkersBenefit.claimBasic, canadaWorkersBenefit.claimDisabilitySupplement']);
  });
  test('requested claims outside the limits explain zero with all the limit sources', () => {
    const rows = details(schedule('50000.00', '50000.00', { advancedBasic: '500.00' }));
    const explanation = [
      'No requested part meets the Schedule 6 working-income and adjusted-net-income limits, so zero',
      'Schedule 6 5, Schedule 6 15, canadaWorkersBenefit.claimBasic, canadaWorkersBenefit.claimDisabilitySupplement, federal:cwbBasicWorkingBase, federal:cwbBasicNetLimit, federal:cwbDisabilityWorkingBase, federal:cwbDisabilityNetLimit',
    ];
    expect(rows['Schedule 6 43']).toEqual(['Enter whichever is more: amount from line 28 or line 42. If you are not claiming the basic CWB or the CWB disability supplement, enter "0".', ...explanation]);
    expect(rows['T1 45300']).toEqual(['Canada workers benefit (CWB) (complete Schedule 6)', ...explanation]);
  });
});
