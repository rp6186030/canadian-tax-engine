// Disability amount for self (T1 line 31600 and SK428 line 58440). Every expected amount is worked
// by hand from 5000-R E (25) page 6, 5000-D1 E (25) page 5, 5008-C E (25) page 2, 5008-D E (25)
// page 2, 5008-PC, and Form T691 E (25) pages 5 and 6.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import { QUESTIONS } from '../../engine/input/scope';
import { DISABILITY_CONDITIONS_QUESTION } from '../../engine/input/sections/disabilityAmount';
import { NO_ENTRIES } from '../../engine/input/sections/index';
import { formatDollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { lineKey, moneyAt, type FormId, type LineRef, type Result, type ResultLine } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

type Loose = Record<string, unknown>;

const read = (path: string): unknown => JSON.parse(readFileSync(resolve(process.cwd(), path), 'utf8'));
const rateFiles = {
  federal: parseRateFile(read('data/2025/federal.json')),
  saskatchewan: parseRateFile(read('data/2025/saskatchewan.json')),
};

const baseQuestions = (changes: Loose = {}): Loose => ({
  ...Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false])),
  ...changes,
});

// An invented person with one T4. With no disability claim, $60,000 of pay gives:
// T1 line 42000 $5,641.47, SK428 line 82 $3,916.59, line 43500 $9,558.06, $9,000.00 deducted -> $558.06 owing.
const entries = (disabilityAmount: unknown, slip: Loose = {}, changes: Loose = {}): Loose => ({
  ...NO_ENTRIES,
  taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false, residentOfSaskatchewanAllYear: true,
  questions: baseQuestions(),
  t4Slips: [{
    box10: 'SK', box14: '60000.00', box16: '3361.75', box16A: null, box18: '984.00', box20: null, box22: '9000.00',
    box24: null, box26: null, box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null, box55: null,
    hasOtherBoxesOrCodes: false, ...slip,
  }],
  disabilityAmount,
  ...changes,
});

const CLAIM = { meetsConditions: true };

function estimate(disabilityAmount: unknown, slip: Loose = {}, changes: Loose = {}) {
  const answer = calculateReturn(entries(disabilityAmount, slip, changes), rateFiles);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
const find = (result: Result, form: FormId, line: string): ResultLine | undefined =>
  result.lines.find(found => lineKey(found.ref) === lineKey({ form, line }));
const money = (result: Result, form: FormId, line: string): string | null => {
  const found = find(result, form, line);
  return found === undefined || found.value.kind !== 'money' ? null : formatDollars(found.value.amount);
};
const at = (result: Result, form: FormId, line: string): number => moneyAt(result, { form, line } as LineRef);

describe('the effect on the return', () => {
  // $60,000 pay, born 1990-06: CPP base 2,796.75, enhanced 565.00, EI 984.00, taxable income 59,435.00.
  // Federal: tax 8,319.38 + (59,435 - 57,375) x 20.5% = 8,741.68.
  //   Row 98 = 16,129 + 2,796.75 + 984 + 1,471 = 21,380.75. Line 31600 = 10,138.00.
  //   Row 101 = line 33500 = 31,518.75. Line 33800 = 31,518.75 x 14.5% = 4,570.21875 -> 4,570.22.
  //   Line 34990 = 0.00 (< 8,319.38). Line 35000 = 4,570.22. Line 42000 = 8,741.68 - 4,570.22 = 4,171.46.
  // Saskatchewan: tax 5,613.62 + (59,435 - 53,463) x 12.5% = 6,360.12.
  //   Row 35 = 19,491 + 2,796.75 + 984 = 23,271.75. Line 58440 = 13,986.00.
  //   Row 38 = line 58800 = 37,257.75. Line 58840 = line 61500 = 37,257.75 x 10.5% = 3,912.06375 -> 3,912.06.
  //   Line 67 = line 82 = 6,360.12 - 3,912.06 = 2,448.06.
  // Step 6: payable 4,171.46 + 2,448.06 = 6,619.52; deducted 9,000.00 -> line 167 = -2,380.48, refund 2,380.48.
  test('claiming the disability amount turns a balance owing into a refund', () => {
    const answer = estimate(CLAIM);
    const { result } = answer;
    expect(money(result, 'T1', '31600')).toBe('$10,138.00');
    expect(money(result, 'T1', '101')).toBe('$31,518.75');
    expect(money(result, 'T1', '33500')).toBe('$31,518.75');
    expect(money(result, 'T1', '33800')).toBe('$4,570.22');
    expect(money(result, 'T1', '35000')).toBe('$4,570.22');
    expect(money(result, 'T1', '42000')).toBe('$4,171.46');
    expect(money(result, 'SK428', '58440')).toBe('$13,986.00');
    expect(money(result, 'SK428', '38')).toBe('$37,257.75');
    expect(money(result, 'SK428', '58800')).toBe('$37,257.75');
    expect(money(result, 'SK428', '58840')).toBe('$3,912.06');
    expect(money(result, 'SK428', '61500')).toBe('$3,912.06');
    expect(money(result, 'SK428', '82')).toBe('$2,448.06');
    expect(money(result, 'T1', '43500')).toBe('$6,619.52');
    expect(money(result, 'T1', '167')).toBe('-$2,380.48');
    expect(answer.outcome).toEqual({ kind: 'refund', amount: 238048 });
  });

  // $25,000 pay: CPP base 1,064.25, enhanced 215.00, EI 410.00, taxable income 24,785.00.
  // Federal tax 24,785 x 14.5% = 3,593.83. Credits with disability: (19,074.25 + 10,138) x 14.5% = 4,235.78 -> line 42900 = 0.00.
  // SK tax 24,785 x 10.5% = 2,602.43. Credits with disability: (20,965.25 + 13,986) x 10.5% = 3,669.88 -> line 67 = 0.00.
  // Without disability: federal 828.06 + SK 401.08 = 1,229.14 payable, 1,000.00 deducted -> 229.14 owing.
  // With disability: 0.00 payable, 1,000.00 deducted -> refund is capped at the 1,000.00 deducted.
  test('the amounts are not refundable at low income', () => {
    const low = { box14: '25000.00', box16: '1279.25', box18: '410.00', box22: '1000.00' };
    expect(estimate(null, low).outcome).toEqual({ kind: 'balanceOwing', amount: 22914 });
    const withClaim = estimate(CLAIM, low);
    expect(at(withClaim.result, 'T1', '42900')).toBe(0);
    expect(at(withClaim.result, 'T1', '42000')).toBe(0);
    expect(at(withClaim.result, 'SK428', '67')).toBe(0);
    expect(at(withClaim.result, 'SK428', '82')).toBe(0);
    expect(withClaim.outcome).toEqual({ kind: 'refund', amount: 100000 });
  });

  // $300,000 pay: net income 298,926.00 (>= 253,414.00, so line 30000 drops to 14,538.00).
  // Disability amounts are not reduced by income: 31600 = 10,138.00 and SK428 58440 = 13,986.00.
  // Federal 33500 = 14,538 + 3,356.10 + 1,077.48 + 1,471 + 10,138 = 30,580.58; 33800 = 4,434.18.
  test('high income does not reduce line 31600 or SK428 line 58440', () => {
    const high = { box14: '300000.00', box16: '4034.10', box16A: '396.00', box18: '1077.48', box22: '100000.00' };
    const { result } = estimate(CLAIM, high);
    expect(money(result, 'T1', '30000')).toBe('$14,538.00');
    expect(money(result, 'T1', '31600')).toBe('$10,138.00');
    expect(money(result, 'T1', '33800')).toBe('$4,434.18');
    expect(money(result, 'SK428', '58440')).toBe('$13,986.00');
  });
});

describe('blank leaves both lines out and the return unchanged', () => {
  test('null means no claim', () => {
    const answer = estimate(null);
    expect(find(answer.result, 'T1', '31600')).toBeUndefined();
    expect(find(answer.result, 'SK428', '58440')).toBeUndefined();
    expect(answer.outcome).toEqual({ kind: 'balanceOwing', amount: 55806 });
    expect(answer.checklist.filter(item => item.code === 'CWB_DISABILITY_SUPPLEMENT_CHECK')).toEqual([]);
  });
});

describe('age boundaries on December 31, 2025', () => {
  const noCpp = { box16: null, box16A: null, box26: '0.00' };

  test.each([
    ['born January 2007 (18 on Dec 31, 2025)', 2007, 1],
    ['born November 2007 (18 on Dec 31, 2025)', 2007, 11],
    ['born December 2007 (18 on Dec 31, 2025, no CPP)', 2007, 12],
    ['born January 1961 (64 on Dec 31, 2025)', 1961, 1],
  ])('%s gets the full 18+ amounts', (_label, birthYear, birthMonth) => {
    const { result } = estimate(CLAIM, noCpp, { birthYear, birthMonth });
    expect(money(result, 'T1', '31600')).toBe('$10,138.00');
    expect(money(result, 'SK428', '58440')).toBe('$13,986.00');
  });

  test.each([
    ['born January 2008 (17 on Dec 31, 2025)', 2008, 1],
    ['born December 2008 (17 on Dec 31, 2025)', 2008, 12],
  ])('%s gives a reason and no number when claiming', (_label, birthYear, birthMonth) => {
    expect(calculateReturn(entries(CLAIM, noCpp, { birthYear, birthMonth }), rateFiles)).toEqual({
      status: 'unsupported',
      reasons: [expect.objectContaining({ code: 'DISABILITY_UNDER_18', field: 'disabilityAmount' })],
    });
  });

  test('under 18 with no disability claim is not blocked by disability', () => {
    const { result } = estimate(null, noCpp, { birthYear: 2008, birthMonth: 1 });
    expect(find(result, 'T1', '31600')).toBeUndefined();
    expect(find(result, 'SK428', '58440')).toBeUndefined();
  });

  test('age 65 on December 31, 2025 gets both adult disability amounts', () => {
    const { result } = estimate(CLAIM, {}, { birthYear: 1960, birthMonth: 12 });
    expect(money(result, 'T1', '31600')).toBe('$10,138.00');
    expect(money(result, 'SK428', '58440')).toBe('$13,986.00');
  });
});

describe('blocked cases and questions', () => {
  test('conditions not met gives a reason and no number', () => {
    expect(calculateReturn(entries({ meetsConditions: false }), rateFiles)).toEqual({
      status: 'unsupported',
      reasons: [expect.objectContaining({
        code: 'DISABILITY_CONDITIONS_NOT_MET',
        field: 'disabilityAmount.meetsConditions',
      })],
    });
  });

  test('under 18 and conditions not met reports both reasons', () => {
    const noCpp = { box16: null, box16A: null, box26: '0.00' };
    const answer = calculateReturn(entries({ meetsConditions: false }, noCpp, { birthYear: 2008, birthMonth: 6 }), rateFiles);
    expect(answer).toEqual({
      status: 'unsupported',
      reasons: [
        expect.objectContaining({ code: 'DISABILITY_CONDITIONS_NOT_MET', field: 'disabilityAmount.meetsConditions' }),
        expect.objectContaining({ code: 'DISABILITY_UNDER_18', field: 'disabilityAmount' }),
      ],
    });
  });

  test('transfers from other dependants stay blocked on the narrowed question', () => {
    expect(QUESTIONS.disabilityAmount.lines).toEqual([]);
    expect(QUESTIONS.disabilityAmount.ask).toBe('Do you want to claim a disability transfer on line 31800 or 58480 from a dependant outside the child disability and adult care sections? Leave out your spouse or common-law partner. Use child disability for a listed child who was under 18 at year-end or died in 2025 before turning 18. Answer no if none. Answer yes if unsure.');
    expect(calculateReturn(entries(CLAIM, {}, { questions: baseQuestions({ disabilityAmount: true }) }), rateFiles)).toEqual({
      status: 'unsupported',
      reasons: [expect.objectContaining({ code: 'DISABILITY_AMOUNT', field: 'questions.disabilityAmount' })],
    });
  });

  test('medical expenses for others remain blocked alongside a disability claim', () => {
    expect(calculateReturn(entries(CLAIM, {}, { questions: baseQuestions({ medicalExpensesForOthers: true }) }), rateFiles)).toEqual({
      status: 'unsupported',
      reasons: [expect.objectContaining({ code: 'MEDICAL_EXPENSES_FOR_OTHERS', field: 'questions.medicalExpensesForOthers' })],
    });
    expect(calculateReturn(entries(CLAIM, { box85: '100.00' }), rateFiles).status).toBe('estimate');
  });

  test.each([
    ['newly widowed', { maritalStatus: 'widowed', statusChangedIn2025: true }, 'PARTNER_STATUS_CHANGED'],
    ['dependants', { hasDependants: true }, 'DEPENDANTS'],
    ['not Saskatchewan all year', { residentOfSaskatchewanAllYear: false }, 'NOT_SASKATCHEWAN_ALL_YEAR'],
    ['died in 2025', { questions: baseQuestions({ diedIn2025: true }) }, 'DEATH_IN_YEAR'],
  ])('out-of-scope return (%s) still shows no number', (_label, changes, code) => {
    expect(calculateReturn(entries(CLAIM, {}, changes), rateFiles)).toEqual({
      status: 'unsupported',
      reasons: [expect.objectContaining({ code })],
    });
  });

  test('the conditions question states every CRA condition in full sentences', () => {
    const sentences = [
      'Answer yes only if all of this is true.',
      'You had a severe and prolonged impairment in physical or mental functions during 2025.',
      'The CRA approved your Form T2201, Disability Tax Credit Certificate, certified by a medical practitioner, and that approval covers 2025.',
      // 5000-D1 E (25) page 5: both prior-year T2201 renewal triggers must stay required.
      'If you were eligible for 2024 and still meet the eligibility requirements in 2025, you do not need a new Form T2201 unless your previous period of approval ended before 2025 or the CRA asked you to send one.',
      // Guide RC4065(E) 25 chart and "Choosing what is more beneficial": incompatible options by anyone,
      // the permitted $10,000 salaries-and-wages option, the separate group-home and specialized-care rules,
      // and what to answer when unsure which option another person used.
      'Neither you nor anyone else is claiming medical expenses for you on line 33099 or 33199 under an option that does not allow the disability amount: fees paid for full-time care in a nursing home; a full-time attendant at home; salaries and wages for one full-time attendant outside a self-contained domestic establishment; or more than $10,000 in salaries and wages for attendant care given in Canada.',
      'A claim limited to salaries and wages for attendant care given in Canada, up to $10,000, does not rule out the disability amount, including the salary and wage part of full-time care at home or in a nursing home.',
      'A claim for salaries and wages for care or supervision in a group home in Canada (without the $10,000 limit), or for care, or training and care, at a school, institution, or other place (such as a detoxification clinic), also does not rule out the disability amount (see the chart in Guide RC4065, "Attendant care and care in a facility").',
      'If another person claimed care expenses for you and you are unsure which option they used, answer no, and no estimate is shown.',
    ];
    for (const sentence of sentences) {
      expect(DISABILITY_CONDITIONS_QUESTION).toContain(sentence);
    }
    expect(DISABILITY_CONDITIONS_QUESTION).toBe(sentences.join(' '));
  });

  test('checklist keeps the Canada workers benefit and notes the disability supplement when claimed', () => {
    const answer = estimate(CLAIM);
    expect(answer.checklist).toContainEqual(expect.objectContaining({ code: 'CANADA_WORKERS_BENEFIT' }));
    expect(answer.checklist).toContainEqual({
      code: 'CWB_DISABILITY_SUPPLEMENT_CHECK',
      field: 'disabilityAmount',
      cra: null,
      message: expect.stringContaining('Canada workers benefit disability supplement'),
    });
  });
});

describe('minimum tax (Form T691)', () => {
  // CPP/EI exempt person with $1,000,000 pay and $593,751.16 union dues (T = 406,248.84, row 82 = 703,124.42,
  // row 95 = 525,242.42, row 97 = 107,674.70, regular line 40400 = 108,835.35).
  // Without disability: 33800 = 35000 = 2,321.31 -> T691 row 98 = 1,160.66 -> row 103 = 106,514.04;
  //   regular line 42000 = 106,514.04 -> Part 5 row 11 = 0.00 (estimate allowed).
  // With disability: 33500 = 26,147.00, 33800 = 35000 = 3,791.32 -> T691 row 98 = 1,895.66 -> row 103 = 105,779.04;
  //   regular line 42000 = 108,835.35 - 3,791.32 = 105,044.03 -> Part 5 row 11 = 735.01 > 0 -> refused.
  const borderlineSlip = {
    box14: '1000000.00', box16: null, box16A: null, box18: null, box22: null,
    box24: '0.00', box26: '0.00', box44: '593751.16',
  };

  test('a return that owes minimum tax is still refused, including when line 31600 pushes it over', () => {
    expect(calculateReturn(entries(null, borderlineSlip), rateFiles).status).toBe('estimate');
    expect(calculateReturn(entries(CLAIM, borderlineSlip), rateFiles)).toEqual({
      status: 'unsupported',
      reasons: [{
        code: 'MINIMUM_TAX_OWED',
        field: 'input',
        cra: 'Form T691; T1 line 41700',
        message: 'You owe alternative minimum tax (Form T691). BrightTax cannot calculate it yet, so no amount is shown.',
      }],
    });
  });

  test('a return already owing minimum tax remains refused when claiming disability', () => {
    const amtSlip = { ...borderlineSlip, box14: '600000.00', box44: '500000.00' };
    expect(calculateReturn(entries(CLAIM, amtSlip), rateFiles)).toEqual({
      status: 'unsupported',
      reasons: [expect.objectContaining({ code: 'MINIMUM_TAX_OWED', field: 'input' })],
    });
  });
});

describe('labels, workings and sources', () => {
  const basis = (line: ResultLine): string => line.basis.map(source => {
    if (source.kind === 'rate') return `${source.jurisdiction}:${source.id}`;
    if (source.kind === 'input') return source.name;
    return `${source.ref.form} ${source.ref.line}`;
  }).join(', ');
  const shown = (result: Result, form: FormId, line: string) => {
    const found = find(result, form, line)!;
    return [found.label, found.working, basis(found)];
  };

  test('every new line and the totals it enters', () => {
    const { result } = estimate(CLAIM);
    expect(shown(result, 'T1', '31600')).toEqual([
      'Disability amount for self',
      '18 years of age or older on December 31, 2025, so claim $10,138.00',
      'disabilityAmount.meetsConditions, federal:disabilityAmount',
    ]);
    expect(shown(result, 'SK428', '58440')).toEqual([
      'Disability amount for self',
      'Line 31600 of your return is claimed and you were 18 or older on December 31, 2025, so enter $13,986.00',
      'T1 31600, saskatchewan:disabilityAmount',
    ]);
    expect(shown(result, 'T1', '101')).toEqual([
      'Add lines 98 to 100.',
      '$21,380.75 + $10,138.00. Any other line in this total is blank',
      'T1 98, T1 31600',
    ]);
    expect(shown(result, 'SK428', '38')).toEqual([
      'Add lines 35 to 37.',
      '$23,271.75 + $13,986.00. Any other line in this total is blank',
      'SK428 35, SK428 58440',
    ]);
  });
});

describe('wrong entries and privacy', () => {
  const problems = (raw: unknown): string[] => {
    const answer = calculateReturn(raw, rateFiles);
    if (answer.status !== 'invalid') throw new Error(`expected invalid, got ${answer.status}`);
    return answer.problems.map(problem => problem.field);
  };

  test('a missing disabilityAmount entry is not the same as none', () => {
    const raw = entries(null);
    delete raw['disabilityAmount'];
    expect(problems(raw)).toEqual(['disabilityAmount']);
  });

  test.each([
    ['a string', 'yes', ['disabilityAmount']],
    ['a boolean', true, ['disabilityAmount']],
    ['a number', 10138, ['disabilityAmount']],
    ['a list', [], ['disabilityAmount']],
    ['an empty object', {}, ['disabilityAmount.meetsConditions']],
    ['meetsConditions as text', { meetsConditions: 'yes' }, ['disabilityAmount.meetsConditions']],
    ['meetsConditions as null', { meetsConditions: null }, ['disabilityAmount.meetsConditions']],
    ['meetsConditions as number', { meetsConditions: 1 }, ['disabilityAmount.meetsConditions']],
    ['an extra field', { meetsConditions: true, t2201Year: 2025 }, ['disabilityAmount']],
  ])('%s', (_label, value, fields) => {
    expect(problems(entries(value))).toEqual(fields);
  });

  // Made-up personal text in a field name and in a value. It must never appear in any message.
  const marker = 'Zzyzx Invented Person 000 000 000';
  test.each([
    ['unknown field name', { meetsConditions: true, [marker]: marker }, ['disabilityAmount']],
    ['typed value for disabilityAmount', marker, ['disabilityAmount']],
    ['typed value for meetsConditions', { meetsConditions: marker }, ['disabilityAmount.meetsConditions']],
  ])('personal text in %s is never repeated back', (_label, value, fields) => {
    const answer = calculateReturn(entries(value), rateFiles);
    expect(problems(entries(value))).toEqual(fields);
    expect(JSON.stringify(answer)).not.toContain('Zzyzx');
  });
});
