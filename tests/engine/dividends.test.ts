// Expected answers use 5000-D1 E (25) pages 1/8 and 5008-D E (25) page 3, never engine output.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { checkInput } from '../../engine/input/check-input';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections/index';
import { DIVIDEND_BOXES } from '../../engine/input/sections/t5';
import { parseDollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import type { FormId, Result, ResultLine } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

type Loose = Record<string, unknown>;
const rateFiles = {
  federal: parseRateFile(JSON.parse(readFileSync('data/2025/federal.json', 'utf8'))),
  saskatchewan: parseRateFile(JSON.parse(readFileSync('data/2025/saskatchewan.json', 'utf8'))),
};
const t5 = (boxes: Loose = {}) => ({ hasOtherBoxesOrCodes: false, ...boxes });
const noSlip = (eligible = '0.00', other = '0.00') => ({ eligible, other });
const entries = (changes: Loose = {}, pay: Loose = {}): Loose => ({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, questions: Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false])),
  t4Slips: [{
    box10: 'SK', box14: '60000.00', box16: '3361.75', box16A: null, box18: '984.00', box20: null,
    box22: '9000.00', box24: null, box26: null, box28: { cppQpp: false, ei: false, ppip: false },
    box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false, ...pay,
  }], ...changes,
});
const estimate = (changes: Loose = {}, pay: Loose = {}) => {
  const answer = calculateReturn(entries(changes, pay), rateFiles);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
};
const find = (result: Result, form: FormId, line: string, part?: string): ResultLine | undefined =>
  result.lines.find(row => row.ref.form === form && row.ref.line === line && row.ref.part === part);
const dollars = (row: ResultLine | undefined) => row?.value.kind === 'money' ? row.value.amount : undefined;
const amount = (result: Result, form: FormId, line: string, part?: string) => dollars(find(result, form, line, part));
const incomePart = 'Lines 12000 and 12010 worksheet';
const creditPart = 'Line 40425 worksheet';
const skPart = 'Line 61520 worksheet';
const rows = (result: Result, form: FormId, part: string) => Object.fromEntries(result.lines
  .filter(row => row.ref.form === form && row.ref.part === part).map(row => [row.ref.line, dollars(row)]));
const $ = parseDollars;
const mixed = {
  t5Slips: [t5({ box10: '100.00', box11: '115.00', box12: '10.38', box24: '200.00', box25: '276.00', box26: '41.45' }),
    t5({ box10: '50.00', box11: '57.50', box12: '5.19', box24: '100.00', box25: '138.00', box26: '20.73' })],
  dividendsWithoutSlip: noSlip('1000.00', '2000.00'),
};

describe('dividend worksheets', () => {
  // Slip income: other 115 + 57.50 = 172.50; total adds 276 + 138 = 586.50.
  // No slip: 1,000 x 138% = 1,380; 2,000 x 115% = 2,300; sum 3,680.
  // Federal slip credits: 10.38 + 41.45 + 5.19 + 20.73 = 77.75.
  // No-slip credits: 2,300 x 9.0301% = 207.69; 1,380 x 15.0198% = 207.27; sum 414.96.
  // SK: 2,472.50 x 2.519% = 62.28; (4,266.50 - 2,472.50) x 11% = 197.34; sum 259.62.
  test('both types, multiple slips, and no-slip amounts are added once', () => {
    const { result } = estimate(mixed);
    expect(rows(result, '5000-D1', incomePart)).toEqual({
      3: $('172.50'), 5: $('172.50'), 8: $('586.50'), 10: $('586.50'),
      11: $('1000.00'), 13: $('1380.00'), 14: $('2000.00'), 16: $('2300.00'), 17: $('3680.00'),
    });
    expect(rows(result, '5000-D1', creditPart)).toEqual({
      3: $('77.75'), 5: $('77.75'), A: $('3680.00'), B: $('2300.00'), C: $('1380.00'),
      6: $('207.69'), 7: $('207.27'), 8: $('414.96'), 9: $('492.71'),
    });
    expect(rows(result, '5008-D', skPart)).toEqual({ A: $('4266.50'), B: $('2472.50'), C: $('1794.00'), 1: $('62.28'), 2: $('197.34'), 3: $('259.62') });
    expect(amount(result, 'T1', '12000')).toBe($('4266.50'));
    expect(amount(result, 'T1', '12010')).toBe($('2472.50'));
    expect(amount(result, 'T1', '40425')).toBe($('492.71'));
    expect(amount(result, 'SK428', '61520')).toBe($('259.62'));
  });

  // Use box 26 verbatim, even when another multiplication would round differently.
  test('a slip-only eligible dividend uses its credit and leaves other/no-slip rows blank', () => {
    const { result } = estimate({ t5Slips: [t5({ box24: '100.00', box25: '138.00', box26: '20.72' })] });
    expect(rows(result, '5000-D1', incomePart)).toEqual({ 8: $('138.00'), 10: $('138.00') });
    expect(rows(result, '5000-D1', creditPart)).toEqual({ 3: $('20.72'), 5: $('20.72') });
    expect(amount(result, 'T1', '12010')).toBeUndefined();
    expect(rows(result, '5008-D', skPart)).toEqual({ A: $('138.00'), C: $('138.00'), 2: $('15.18'), 3: $('15.18') });
  });

  test('a slip-only other dividend does not gross up its taxable box again', () => {
    const { result } = estimate({ t5Slips: [t5({ box10: '100.00', box11: '115.00', box12: '10.38' })] });
    expect(amount(result, 'T1', '12000')).toBe($('115.00'));
    expect(amount(result, 'T1', '12010')).toBe($('115.00'));
    expect(amount(result, 'T1', '40425')).toBe($('10.38'));
    expect(amount(result, 'SK428', '61520')).toBe($('2.90')); // 115 x 2.519% = 2.89685
  });

  // Each printed row rounds once. 0.25 x 138% = 0.345 -> 0.35; 0.10 x 115% = 0.115 -> 0.12.
  // 0.35 x 15.0198% = 0.0525693 -> 0.05; 0.12 x 9.0301% = 0.01083612 -> 0.01.
  test.each([
    ['0.01', '0.00', '0.01', '0.00', '0.00', '0.00'],
    ['0.00', '0.01', '0.00', '0.01', '0.00', '0.00'],
    ['0.25', '0.10', '0.35', '0.12', '0.06', '0.04'],
    // 1,380 x 15.0198% = 207.27324; x 11% = 151.80.
    ['1000.00', '0.00', '1380.00', '0.00', '207.27', '151.80'],
    // 1,150 x 9.0301% = 103.84615; x 2.519% = 28.9685.
    ['0.00', '1000.00', '0.00', '1150.00', '103.85', '28.97'],
  ])('no slip: eligible %s, other %s', (eligible, other, taxableEligible, taxableOther, federal, sk) => {
    const { result } = estimate({ dividendsWithoutSlip: noSlip(eligible, other) });
    expect(amount(result, '5000-D1', '13', incomePart)).toBe($(taxableEligible));
    expect(amount(result, '5000-D1', '16', incomePart)).toBe($(taxableOther));
    expect(amount(result, 'T1', '40425')).toBe($(federal));
    expect(amount(result, 'SK428', '61520')).toBe($(sk));
    expect(find(result, '5000-D1', '3', incomePart)).toBeUndefined();
    expect(find(result, '5000-D1', '5', creditPart)).toBeUndefined();
  });
});

describe('blank, zero, and invalid entries', () => {
  test.each([{}, { t5Slips: [t5()] }, { t5Slips: [t5(Object.fromEntries(DIVIDEND_BOXES.map(box => [box, null])))] }])('blank entries leave dividend lines blank', changes => {
    const { result } = estimate(changes);
    for (const line of ['12000', '12010', '40425']) expect(find(result, 'T1', line)).toBeUndefined();
    expect(find(result, 'SK428', '61520')).toBeUndefined();
    expect(rows(result, '5000-D1', incomePart)).toEqual({});
    expect(rows(result, '5000-D1', creditPart)).toEqual({});
    expect(rows(result, '5008-D', skPart)).toEqual({});
  });

  test('explicit zero amounts are retained as zero, never a positive claim', () => {
    const { result } = estimate({ t5Slips: [t5(Object.fromEntries(DIVIDEND_BOXES.map(box => [box, '0.00'])))], dividendsWithoutSlip: noSlip() });
    for (const part of [incomePart, creditPart]) expect(Object.values(rows(result, '5000-D1', part)).every(value => value === 0)).toBe(true);
    expect(amount(result, 'SK428', '61520')).toBe(0);
    expect(estimate({ dividendsWithoutSlip: noSlip() }).outcome).toEqual(estimate().outcome);
  });

  test.each(DIVIDEND_BOXES)('a positive %s requires both other boxes of its group', box => {
    const answer = calculateReturn(entries({ t5Slips: [t5({ [box]: '1.00' })] }), rateFiles);
    expect(answer.status).toBe('invalid');
    if (answer.status !== 'invalid') return;
    const group = ['box10', 'box11', 'box12'].includes(box) ? ['box10', 'box11', 'box12'] : ['box24', 'box25', 'box26'];
    expect(answer.problems.map(problem => problem.field)).toEqual(group.filter(other => other !== box).map(other => `t5Slips[0].${other}`));
  });

  test.each([undefined, null])('a missing group member is invalid even on another slip', missing => {
    expect(calculateReturn(entries({ t5Slips: [t5(), t5({ box10: '1.00', box11: missing, box12: '0.00' })] }), rateFiles)).toEqual({
      status: 'invalid', problems: [{ field: 't5Slips[1].box11', message: 'Enter all three boxes in this dividend group, including any zero amount.' }],
    });
  });

  test.each([undefined, {}, [], 'private-value', { eligible: '0.00' }, { eligible: null, other: '0.00' }])('a wrong no-slip section is invalid', dividendsWithoutSlip => {
    expect(calculateReturn(entries({ dividendsWithoutSlip }), rateFiles).status).toBe('invalid');
  });

  test.each(['private-value', '-1.00', '-0.00', '1', '1.001', '1e2', 100, true, {}, []].map(value => [value]))('wrong money produces only fixed messages: %s', value => {
    const message = typeof value !== 'string' ? 'Enter the amount as text, for example "1234.56".'
      : value.startsWith('-') ? 'This amount cannot be negative.'
        : 'Enter dollars and cents with two decimals and no $ sign, commas or spaces, for example "1234.56". Very large amounts are not accepted.';
    for (const box of DIVIDEND_BOXES) {
      const answer = calculateReturn(entries({ t5Slips: [t5({ [box]: value })] }), rateFiles);
      expect(answer.status).toBe('invalid');
      if (answer.status === 'invalid') expect(answer.problems.map(problem => problem.message)).toEqual([message]);
    }
    for (const key of ['eligible', 'other']) {
      const answer = checkInput(entries({ dividendsWithoutSlip: { ...noSlip(), [key]: value } }));
      expect(answer).toEqual({ status: 'invalid', problems: [{ field: `dividendsWithoutSlip.${key}`, message }] });
    }
  });

  test.each(['box22', 'box28', 'box29', 'businessNumber', 'private-key'])('private and unknown fields are rejected without echoing their content: %s', field => {
    const answer = calculateReturn(entries({ t5Slips: [t5({ [field]: 'private-value' })] }), rateFiles);
    expect(answer.status).toBe('invalid');
    expect(JSON.stringify(answer)).not.toContain('private-value');
    if (field === 'private-key') expect(JSON.stringify(answer)).not.toContain(field);
  });
});

describe('excluded dividends give a reason and no number', () => {
  test.each([2008, 2025])('under 18: birth year %s', birthYear => {
    for (const changes of [{ dividendsWithoutSlip: noSlip('0.01') }, { t5Slips: [t5({ box24: '0.01', box25: '0.01', box26: '0.00' })] }]) {
      const answer = calculateReturn(entries({ ...changes, birthYear }, { box16: null, box16A: null }), rateFiles);
      expect(answer.status).toBe('unsupported');
      if (answer.status !== 'unsupported') return;
      expect(answer.reasons.map(reason => reason.code)).toContain('DIVIDENDS_UNDER_18');
      expect(answer).not.toHaveProperty('result');
      expect(answer).not.toHaveProperty('outcome');
    }
  });

  test('turning 18 in December is supported, and a minor with no dividends is not stopped by this item', () => {
    expect(estimate({ birthYear: 2007, birthMonth: 12, dividendsWithoutSlip: noSlip('0.01') }, { box16: null }).status).toBe('estimate');
    const answer = calculateReturn(entries({ birthYear: 2008, dividendsWithoutSlip: noSlip() }, { box16: null }), rateFiles);
    expect(answer.status).toBe('estimate');
  });

  test.each(['dividends', 'splitIncome', 'interestFromPrivateDebtor', 'otherInvestmentIncome'] as const)('the %s question still stops a return with dividends', question => {
    const raw = entries(mixed);
    (raw.questions as Loose)[question] = true;
    const answer = calculateReturn(raw, rateFiles);
    expect(answer).toEqual({ status: 'unsupported', reasons: [{ field: `questions.${question}`, code: QUESTIONS[question].code,
      cra: QUESTIONS[question].cra, message: QUESTIONS[question].message }] });
  });

  test('the narrowed question names each excluded situation in plain words', () => {
    for (const phrase of ['T3, T4PS or T5013', 'foreign dividends', 'capital gains dividends', 'family member lent or gave you',
      'you lent or gave a family member', 'through a trust', 'not a taxable Canadian corporation', 'unsure whether your dividends are eligible or other than eligible']) {
      expect(QUESTIONS.dividends.ask).toContain(phrase);
    }
    expect(QUESTIONS.dividends.lines).toEqual([]);
  });

  test.each(['box15', 'box16', 'box18'])('unsupported T5 %s still stops even alongside supported dividend boxes', box => {
    const answer = calculateReturn(entries({ t5Slips: [t5({ box10: '100.00', box11: '115.00', box12: '10.38', [box]: '1.00' })] }), rateFiles);
    expect(answer.status).toBe('unsupported');
    expect(answer).not.toHaveProperty('outcome');
  });
});
