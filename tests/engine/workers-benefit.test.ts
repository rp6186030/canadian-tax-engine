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
  draft.ask('T1', '41500');
  draft.ask('T1', '45300');
  draft.finish();
  return createResult(draft.lines).lines;
}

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
    expect(find(schedule('3000.00'), 'S6', '16')).toBeUndefined();
    expect(find(schedule('20000.00', '37742.00'), 'S6', '16')).toBeUndefined();
    expect(find(schedule('3000.01'), 'S6', '16')).toBeDefined();
    expect(find(schedule('20000.00', '37741.99'), 'S6', '16')).toBeDefined();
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
    expect(money(both, 'S6', '41')).toBe('$1,633.00');
    expect(money(both, 'T1', '45300')).toBe('$2,476.00'); // 1633 + 843
    const only = schedule('2000.00', '2000.00', { claimDisabilitySupplement: true });
    expect(find(only, 'S6', '28')).toBeUndefined();
    expect(money(only, 'S6', '41')).toBe('$0.00');
    expect(money(only, 'T1', '45300')).toBe('$229.50'); // 850 * .27
  });
  test('page 2 and 3 instructions leave an uncompleted Step 3 blank', () => {
    expect(find(schedule('1150.00', '1150.00', disability), 'S6', '29')).toBeUndefined();
    expect(find(schedule('20000.00', '43360.00', disability), 'S6', '29')).toBeUndefined();
    expect(find(schedule('1150.01', '1150.01', disability), 'S6', '29')).toBeDefined();
  });
});

describe('signed net income and working income', () => {
  test('negative row 7 is kept until row 12, with 23500 subtracted before flooring', () => {
    const rows = schedule('20000.00', '-500.00', {}, '0.00', '100.00');
    expect(money(rows, 'S6', '7')).toBe('-$600.00');
    expect(money(rows, 'S6', '10')).toBe('-$600.00');
    expect(money(rows, 'S6', '12')).toBe('$0.00');
    expect(money(rows, 'S6', '15')).toBe('$0.00');
    expect(money(rows, 'T1', '45300')).toBe('$1,633.00');
  });
  test('both employment lines count', () => {
    const rows = schedule('3000.00', '4000.00', {}, '1000.00');
    expect(money(rows, 'S6', '1')).toBe('$4,000.00');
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
    expect(money(result.lines, 'S6', '43')).toBe('$0.00');
    expect(money(result.lines, 'S6', '48')).toBe('$700.00');
    expect(money(result.lines, 'S6', '49')).toBe('$0.00');
    expect(money(result.lines, 'T1', '41500')).toBe('$0.00');
    expect(find(result.lines, 'T1', '45300')).toBeUndefined();
    expect(find(result.lines, 'S6', '1')).toBeUndefined();
  });
  test('a supplement claim can report basic advances', () => {
    const rows = schedule('20000.00', '20000.00', { claimBasic: false, claimDisabilitySupplement: true, advancedBasic: '900.00' });
    expect(money(rows, 'T1', '41500')).toBe('$843.00');
  });
  test('no entitlement still reports received advances and zero on 41500', () => {
    const rows = schedule('50000.00', '50000.00', { claimDisabilitySupplement: true, advancedBasic: '500.00' });
    expect(money(rows, 'S6', '38120')).toBe('$500.00');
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
});

describe('entries and reasons', () => {
  test.each([null, cwb({ claimBasic: false, meetsConditions: false }), cwb({ claimBasic: false, advancedBasic: null, advancedDisability: null })])(
    'none or zero with no claims leaves every new line blank', claim => {
      const answer = estimate(claim);
      expect(answer.result.lines.filter(row => row.ref.form === 'S6' || ['41500', '45300'].includes(row.ref.line))).toEqual([]);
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
    expect(money(rows, 'S6', '48')).toBe('$90,071,992,547,409.91');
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
  test('spouses, dependants, nonresidents and deceased returns stay blocked', () => {
    for (const changes of [{ maritalStatus: 'married' }, { hasDependants: true }, { residentOfSaskatchewanAllYear: false }]) {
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
  test('every single-person condition on page 1 and the DTC approval condition is present', () => {
    expect(CWB_CONDITIONS_QUESTION.split('\n')).toEqual([
      'Are all the following statements true? Answer no if you are unsure.',
      // Page 1 positive conditions: residence, working income, and age (family exception is out of scope).
      '- You were a resident of Canada throughout 2025.',
      '- You earned working income in 2025.',
      '- You were at least 19 years old on December 31, 2025. This claim covers only a single person with no dependants.',
      // Page 1 exclusions: >13 weeks, a period >=90 days, tax-exempt foreign official/family/employee.
      '- You were not enrolled as a full-time student at a designated educational institution for a total of more than 13 weeks in 2025.',
      '- You were not confined to a prison or similar institution for a period of at least 90 days in 2025.',
      '- You were not exempt from Canadian income tax for any period in 2025 because you were an officer or servant of another country, such as a diplomat residing in Canada, a family member living with that person, or an employee of that person.',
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
