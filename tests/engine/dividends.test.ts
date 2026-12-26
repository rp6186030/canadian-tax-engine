// Expected answers use 5000-D1 E (25) pages 1/8 and 5008-D E (25) page 3, never engine output.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { checkInput } from '../../engine/input/check-input';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections/index';
import { DIVIDEND_BOXES } from '../../engine/input/sections/t5';
import { DIVIDENDS_WITHOUT_SLIP_QUESTION } from '../../engine/input/sections/dividends';
import { parseDollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import type { FormId, Result, ResultLine } from '../../engine/result';
import { calculateReturn } from '../../engine/return';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax, T691_T1_LINES } from '../../engine/federal/minimum-tax';
import { worksheet } from '../../engine/federal/worksheet';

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

  test.each(['private-value', '-1.00', '-0.00', '1', '1.001', '1e2', '90071992547409.92', 100, true, {}, []].map(value => [value]))('wrong money produces only fixed messages: %s', value => {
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

  test('unknown no-slip fields never appear in errors', () => {
    const answer = calculateReturn(entries({ dividendsWithoutSlip: { ...noSlip(), 'private-key': 'private-value' } }), rateFiles);
    expect(answer.status).toBe('invalid');
    expect(JSON.stringify(answer)).not.toContain('private-key');
    expect(JSON.stringify(answer)).not.toContain('private-value');
  });
});

describe('excluded dividends give a reason and no number', () => {
  test.each([2008, 2025])('under 18: birth year %s', birthYear => {
    for (const changes of [{ dividendsWithoutSlip: noSlip('0.01') }, { dividendsWithoutSlip: noSlip('0.00', '0.01') },
      { t5Slips: [t5({ box24: '0.01', box25: '0.01', box26: '0.00' })] },
      { t5Slips: [t5({ box10: '0.01', box11: '0.01', box12: '0.00' })] }]) {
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

  test('the no-slip question specifies actual amounts and no double counting', () => {
    expect(DIVIDENDS_WITHOUT_SLIP_QUESTION).toBe('Enter the actual eligible and other than eligible dividends you received from taxable Canadian corporations in 2025 without an information slip. For joint investments, include your share only. Do not enter a taxable or grossed-up amount. Do not enter dividends already on a slip. If you do not know the dividend type, ask the payer before entering it.');
  });

  test.each(['box17', 'box19'])('unsupported T5 %s still stops even alongside supported dividend boxes', box => {
    const answer = calculateReturn(entries({ t5Slips: [t5({ box10: '100.00', box11: '115.00', box12: '10.38', [box]: '1.00' })] }), rateFiles);
    expect(answer.status).toBe('unsupported');
    expect(answer).not.toHaveProperty('outcome');
  });
});

describe('each complete dividend screening question', () => {
  // Exact sentences protect exclusions, inclusions and yes/no direction, not just topic keywords.
  const questions = {
    dividends: 'Did you receive dividends on a T4PS or T5013 slip? Did you receive capital gains dividends outside T5 box 18? Leave out gains in T3 box 21. Answer yes if either applies or you are unsure.',
    dividendType: 'Leave out T3 slips, T5 box 18 and foreign dividends entered as foreign income for this question. Did you receive dividends from a corporation that is not a taxable Canadian corporation? Are you unsure whether any dividend you received is eligible or other than eligible? Answer yes if either applies.',
    familyDividendTransfers: 'Apart from investments covered by the joint investment question, did any dividends come from money or property lent or given between you and a family member? Check both directions. Include transfers through a trust and anything bought with the money. Answer yes if unsure.',
    relatedBusinessDividends: 'Did any dividends come directly or indirectly from a business involving a relative? Answer yes only for shares that are neither listed on a designated stock exchange nor shares of a mutual fund corporation. Listed shares are shares traded on such a stock exchange.',
    sharedDividends: [
      'Does any of this apply to your investments outside registered plans? Answer yes if any point applies or you are unsure.',
      '- For a joint investment, you cannot work out what share to report.',
      '- You entered a joint investment without marking it as joint, entered more or less than your share or left out a share you must report. Check income and sales even if you had no slip or the joint code was missing.',
      '- You entered an amount from an investment you held for someone else, or an estate or trust was a co-owner. If your name is on an account only to help its owner and none of the money is yours, leave its income out, check that the owner reports it and answer no for this point. A fund that issued your T3 does not count as a co-owner just for issuing the slip.',
      '- You owned private company shares jointly, even if you got them through employee options.',
      '- You have dividends to share with someone else outside the joint amounts entered here.',
      'Answer no if none apply. For joint interest, generally report your share based on how much you contributed. If only one person funded the account, do not split the interest.',
    ].join('\n'),
    minorT5Dividends: 'Were you under 18 at the end of 2025, and did any amount in box 13 or box 14 of a T5 include dividends? Count dividends from a credit union or a mortgage investment corporation. Do not count ordinary interest. Answer no if you were 18 or older, or if these boxes contain no dividends.',
    splitIncomeReserve: 'Did you claim a reserve on line C of your 2024 Form T1206 (Tax on Split Income)? This can require the 2025 form even if you received no dividends or sold no shares in 2025.',
    interestFromPrivateDebtor: 'Was any amount you enter from a T5 slip or without a slip (interest, a dividend or other income) paid by a private company, a partnership or a trust (not a mutual fund)? Do not count bank or credit union deposits, government debt or publicly traded debt. If you were 18 or older at the end of 2025, answer yes only if a relative of yours is involved in that business or owns part of it.',
    otherInvestmentIncome: [
      'Did any of these apply in 2025? Answer yes if any apply or you are unsure. Ignore investments inside registered plans.',
      '- You received a T5013 or T4PS slip, royalties or investment income outside the T3, interest, dividend and Schedule 3 amounts entered here.',
      '- You had foreign employment, pension, business or rental income, or income from a controlled foreign affiliate or foreign trust.',
      '- You had other foreign income to report besides the T3 amounts, foreign interest, dividends, support payments and Schedule 3 amounts entered here.',
      "- You already reported an amount you are entering on an earlier return. Ignore T4A fees or commissions you reported in an earlier year because you count income when you earn it, if you left them out of this year's income.",
    ].join('\n'),
  } as const;

  test.each(Object.keys(questions) as (keyof typeof questions)[])('%s keeps every sentence and stops uncovered answers', key => {
    expect(QUESTIONS[key].ask).toBe(questions[key]);
    const raw = entries();
    (raw.questions as Loose)[key] = true;
    const answer = calculateReturn(raw, rateFiles);
    expect(answer).toEqual({ status: 'unsupported', reasons: [{ field: `questions.${key}`, code: QUESTIONS[key].code,
      cra: QUESTIONS[key].cra, message: QUESTIONS[key].message }] });
  });

  test.each(['box13', 'box14'])('a minor can report ordinary interest in %s, but dividends are stopped', box => {
    const raw = entries({ birthYear: 2008, t5Slips: [t5({ [box]: '100.00' })] }, { box16: null });
    expect(calculateReturn(raw, rateFiles).status).toBe('estimate');
    (raw.questions as Loose).minorT5Dividends = true;
    expect(calculateReturn(raw, rateFiles)).toEqual({ status: 'unsupported', reasons: [{
      field: 'questions.minorT5Dividends', code: 'MINOR_T5_DIVIDENDS', cra: QUESTIONS.minorT5Dividends.cra,
      message: QUESTIONS.minorT5Dividends.message,
    }] });
  });

  test('no dividends, including explicit zeros for a minor, stays supported', () => {
    expect(estimate().status).toBe('estimate');
    expect(estimate({ birthYear: 2008, dividendsWithoutSlip: noSlip(),
      t5Slips: [t5(Object.fromEntries(DIVIDEND_BOXES.map(box => [box, '0.00'])))] }, { box16: null }).status).toBe('estimate');
  });
});

describe('T5 relationships without overriding issuer rounding', () => {
  test.each([['box10', 'box11', 'box12'], ['box24', 'box25', 'box26']] as const)(
    'gross-up bound for %s/%s/%s', (actual, taxable, credit) => {
      const check = (a: string, t: string, c = '0.00') =>
        checkInput(entries({ t5Slips: [t5({ [actual]: a, [taxable]: t, [credit]: c })] }));
      const invalid = { status: 'invalid', problems: [{ field: `t5Slips[0].${taxable}`,
        message: 'These dividend boxes cannot go together. Check the actual and taxable amounts on your T5 slip.',
      }] };
      // This is a conservative inequality, not an annual percentage reconciliation:
      // actual 100, taxable 199.99/200/200.01 => gross-up 99.99/100/100.01.
      expect(check('100.00', '199.99').status).toBe('supported');
      expect(check('100.00', '200.00').status).toBe('supported');
      expect(check('100.00', '200.01')).toEqual(invalid);
      // Misplaced decimal cases from the review, without an invalid credit masking the error.
      expect(check('100.00', '1380.00', '20.73')).toEqual(invalid);
      expect(check('100.00', '1150.00', '10.38')).toEqual(invalid);
      // Isolate zero actual / positive taxable: the zero credit passes all credit checks.
      expect(check('0.00', '1.00', '0.00')).toEqual(invalid);
      expect(check('0.00', '0.00', '0.00').status).toBe('supported');
    });

  test.each([['box10', 'box11', 'box12'], ['box24', 'box25', 'box26']] as const)('%s/%s/%s', (actual, taxable, credit) => {
    for (const values of [['0.00', '0.00', '10000.00'], ['0.00', '1380.00', '207.27'], ['1000.00', '0.00', '0.00'],
      ['100.00', '99.99', '0.00'], ['1.00', '1.38', '1.39'], ['100.00', '138.00', '38.01'], ['1.00', '100.00', '1.01']]) {
      const raw = entries({ t5Slips: [t5({ [actual]: values[0], [taxable]: values[1], [credit]: values[2] })] });
      const answer = calculateReturn(raw, rateFiles);
      expect(answer.status).toBe('invalid');
      if (answer.status !== 'invalid') continue;
      expect(answer.problems.every(problem => problem.field.startsWith('t5Slips[0].'))).toBe(true);
      for (const problem of answer.problems) {
        expect(problem.message).toMatch(/^These dividend boxes cannot go together\. Check the .+ on your T5 slip\.$/);
        for (const value of values) expect(problem.message).not.toContain(value);
      }
    }
  });

  // T4015 E (25), pp. 9/11: gross-up 15%/38%, credit either 9/13 or 6/11 of the gross-up,
  // OR 9.0301%/15.0198% of taxable. Calculate each payment in integer cents, independently
  // from the engine, and aggregate. An issuer can round each payment, so a fixed annual
  // tolerance would wrongly reject these slips. Preserve the issuer's taxable and credit boxes.
  test.each([
    ['box10', 'box11', 'box12', 15n, 9n, 13n, 90301n],
    ['box24', 'box25', 'box26', 38n, 6n, 11n, 150198n],
  ] as const)('both CRA credit methods with repeated payments: %s', (actualBox, taxableBox, creditBox, grossPercent, numerator, denominator, creditPercent) => {
    const round = (n: bigint, d: bigint) => (n + d / 2n) / d;
    const text = (n: bigint) => `${n / 100n}.${(n % 100n).toString().padStart(2, '0')}`;
    for (const payment of [1n, 2n, 3n, 4n, 5n, 6n, 7n, 8n, 9n, 10n, 25n, 100n, 10000n]) {
      const gross = round(payment * grossPercent, 100n);
      expect(gross).toBeLessThanOrEqual(payment);
      const taxable = payment + gross;
      const credits = [round(gross * numerator, denominator), round(taxable * creditPercent, 1000000n)];
      for (const credit of credits) {
        const copies = 379n;
        const result = estimate({ t5Slips: [t5({ [actualBox]: text(payment * copies), [taxableBox]: text(taxable * copies), [creditBox]: text(credit * copies) })] }).result;
        expect(amount(result, 'T1', '12000')).toBe(Number(taxable * copies));
        expect(amount(result, 'T1', '40425')).toBe(Number(credit * copies));
      }
    }
  });
});

describe('dividend totals return field errors instead of unsafe-cent exceptions', () => {
  const message = 'These amounts make a total too large to calculate safely. Check the entries.';
  const zeroPay = { box14: '0.00', box16: null, box18: null, box24: '0.00', box26: '0.00', box22: '0.00' };
  test.each([
    [{ dividendsWithoutSlip: noSlip('90071992547409.91') }, 'dividendsWithoutSlip.eligible'],
    [{ dividendsWithoutSlip: noSlip('0.00', '90071992547409.91') }, 'dividendsWithoutSlip.other'],
    [{ dividendsWithoutSlip: noSlip('40000000000000.00', '40000000000000.00') }, 'dividendsWithoutSlip.other'],
    [{ t5Slips: [t5({ box24: '40000000000000.00', box25: '55200000000000.00', box26: '8290929600000.00' }),
      t5({ box24: '40000000000000.00', box25: '55200000000000.00', box26: '8290929600000.00' })] }, 't5Slips[1].box25'],
    [{ dividendsWithoutSlip: noSlip('0.01'), otherInterest: { creditedNotReceived: '0.00', onTaxRefund: '0.00', noSlip: '90071992547409.91' } }, 'dividendsWithoutSlip.eligible'],
    [{ dividendsWithoutSlip: noSlip('0.01'), t5Slips: [t5({ box13: '90071992547409.91' })] }, 'dividendsWithoutSlip.eligible'],
  ] as const)('rejects an oversized total at %s', (changes, field) => {
    expect(calculateReturn(entries(changes, zeroPay), rateFiles)).toEqual({ status: 'invalid', problems: [{ field, message }] });
  });
  test('includes T4 income in the same bound', () => {
    expect(calculateReturn(entries({ dividendsWithoutSlip: noSlip('0.01') }, { ...zeroPay, box14: '90071992547409.91' }), rateFiles))
      .toEqual({ status: 'invalid', problems: [{ field: 'dividendsWithoutSlip.eligible', message }] });
  });
  // MAX_SAFE_INTEGER cents: interest MAX-1 plus a one-cent actual eligible dividend (grosses to
  // one cent) is exactly representable. One more cent of interest crosses the boundary above.
  test('the exact combined boundary is accepted', () => {
    expect(estimate({ dividendsWithoutSlip: noSlip('0.01'), otherInterest: {
      creditedNotReceived: '0.00', onTaxRefund: '0.00', noSlip: '90071992547409.90',
    } }, zeroPay).status).toBe('estimate');
  });
  test('configuration errors are not caught as entry errors', () => {
    const values = { ...rateFiles.federal.values };
    delete values.dividendEligibleGrossUp;
    expect(() => calculateReturn(entries({ dividendsWithoutSlip: noSlip('1.00') }), {
      ...rateFiles, federal: { ...rateFiles.federal, values },
    })).toThrow('dividendEligibleGrossUp must be present');
  });
});

describe('the final refund or balance', () => {
  // $60,000 T4: enhanced CPP deduction 565, taxable before dividends 59,435.
  // Mixed dividends add 4,266.50: taxable 63,701.50.
  // Federal: 8,319.38 + (63,701.50 - 57,375) x 20.5% = 9,616.31.
  // Credits: (16,129 + 2,796.75 + 984 + 1,471) x 14.5% = 3,100.21; dividend credit 492.71.
  // Federal payable 6,023.39. SK: 5,613.62 + (63,701.50 - 53,463) x 12.5% = 6,893.43.
  // SK credits: (19,491 + 2,796.75 + 984) x 10.5% = 2,443.53; dividend credit 259.62.
  // SK payable 4,190.28; total payable 10,213.67. Deduct tax withheld to get the outcome.
  test.each([['9000.00', 'balanceOwing', '1213.67'], ['11000.00', 'refund', '786.33']] as const)(
    '%s withheld produces a %s', (withheld, kind, expected) => {
      const answer = estimate(mixed, { box22: withheld });
      expect(amount(answer.result, 'T1', '15000')).toBe($('64266.50'));
      expect(amount(answer.result, 'T1', '26000')).toBe($('63701.50'));
      expect(amount(answer.result, 'T1', '42000')).toBe($('6023.39'));
      expect(amount(answer.result, 'T1', '42800')).toBe($('4190.28'));
      expect(amount(answer.result, 'T1', '43500')).toBe($('10213.67'));
      expect(answer.outcome).toEqual({ kind, amount: $(expected) });
    });

  // No CPP/EI, $1,000 of pay and $1,000 actual eligible dividends: taxable 2,380. Federal tax
  // 345.10 is less than BPA/employment credits; SK tax 249.90 is less than its BPA credit.
  // Dividend credits do not create a refund: only the $100 withheld comes back.
  test('unused dividend credits are not refunded', () => {
    const answer = estimate({ dividendsWithoutSlip: noSlip('1000.00') }, {
      box14: '1000.00', box16: null, box18: null, box24: '0.00', box26: '0.00', box22: '100.00',
    });
    expect(amount(answer.result, 'T1', '40425')).toBe($('207.27'));
    expect(amount(answer.result, 'SK428', '61520')).toBe($('151.80'));
    expect(amount(answer.result, 'T1', '43500')).toBe(0);
    expect(answer.outcome).toEqual({ kind: 'refund', amount: $('100.00') });
  });

  test('interest and dividends on the same slip feed separate income lines', () => {
    const answer = estimate({ t5Slips: [t5({ box10: '100.00', box11: '115.00', box12: '10.38', box13: '50.00' })] });
    expect(amount(answer.result, 'T1', '12100')).toBe($('50.00'));
    expect(amount(answer.result, 'T1', '12000')).toBe($('115.00'));
    expect(amount(answer.result, 'T1', '15000')).toBe($('60165.00'));
  });
});

describe('T691 dividend rows and the minimum-tax boundary', () => {
  function check(lines: Record<string, string>) {
    const draft = createDraft(2025);
    const t1 = worksheet(2025, 'T1', undefined, draft.lines);
    const all = { '10100': '0.00', '30800': '0.00', '31200': '0.00', '31260': '0.00', '23400': '0.00', '23500': '0.00', '22215': '0.00', '33800': '0.00', '35000': '0.00', '40400': '0.00', ...lines };
    for (const [line, value] of Object.entries(all)) t1.money(line, 'Invented', $(value), 'Invented', [{ input: 'test' }]);
    return checkMinimumTax(draft, rateFiles.federal);
  }

  test('all three formerly stopped lines are now used', () => {
    for (const line of ['12000', '12010', '40425'] as const) expect(T691_T1_LINES[line]).toBe('used');
  });

  // Form T691 page 5: 2,300 x 13.0435% = 300.0005 -> 300; 1,380 x 27.5362% = 379.99956 -> 380.
  // Rows 86, 88 and 92 = 680. Row 93 = 400,000 - 680 = 399,320.
  // Part 2: row 4 = 2,000 + 414.96 = 2,414.96; rows 5 and 7 = 30,000 - 2,414.96 = 27,585.04.
  test('uses taxable dividends and the printed percentages, then subtracts the credit in Part 2', () => {
    const found = check({ '23400': '400000.00', '12000': '3680.00', '12010': '2300.00',
      '40425': '414.96', '40400': '30000.00', '35000': '2000.00' });
    expect(found.part1).toMatchObject({ 83: $('400000.00'), 84: $('300.00'), 85: $('380.00'), 86: $('680.00'), 88: $('680.00'), 92: $('680.00'), 93: $('399320.00') });
    expect(found.part2).toEqual({ 1: $('30000.00'), 2: $('2000.00'), 3: $('414.96'), 4: $('2414.96'), 5: $('27585.04'), 7: $('27585.04') });
  });

  // Small row rounding: 0.02 x 27.5362% = .00550724 -> .01; .04 x 13.0435% = .0052174 -> .01.
  // The row 93 floor and unfloored Part 2 rows 5/7 remain exactly as printed.
  test('rounds each printed dividend row and preserves the form floors', () => {
    const found = check({ '23400': '0.01', '12000': '0.06', '12010': '0.04', '40425': '0.02' });
    expect(found.part1).toMatchObject({ 84: $('0.01'), 85: $('0.01'), 86: $('0.02'), 93: 0 });
    expect(found.part2[5]).toBe($('-0.02'));
    expect(found.part2[7]).toBe($('-0.02'));
    expect(found.part3[10]).toBe(0);
  });

  // $1m pay, no CPP/EI; actual eligible 1,000 and other 2,000. Taxable dividends 3,680, federal
  // dividend credit 414.96. T1 33800 = (14,538 + 1,471) x 14.5% = 2,321.31; T691 row 98 = 1,160.66.
  // Dues 594,561.89: taxable 409,118.11; T691 row 80 297,280.95; row 82 706,399.06;
  // less rows 84/85 680 => row 93 705,719.06; less 177,882 => row 95 527,837.06.
  // Row 97 = 108,206.60; row 103 = 107,045.94. Regular tax:
  // 58,399.85 + (409,118.11 - 253,414) x 33% - 2,321.31 - 414.96 = 107,045.94. No AMT.
  // Dues 594,561.90: taxable 409,118.10; row 93 705,719.05; row 103 remains 107,045.94.
  // Regular tax rounds to 107,045.93, so Part 5 row 11 is 0.01: refuse the whole return.
  test.each([['594561.89', 'estimate'], ['594561.90', 'unsupported']] as const)('dues %s: %s', (dues, status) => {
    const answer = calculateReturn(entries({ dividendsWithoutSlip: noSlip('1000.00', '2000.00') }, {
      box14: '1000000.00', box44: dues, box16: null, box18: null, box24: '0.00', box26: '0.00', box22: '0.00',
    }), rateFiles);
    expect(answer.status).toBe(status);
    if (answer.status === 'estimate') {
      expect(amount(answer.result, 'T1', '42000')).toBe($('107045.94'));
    } else {
      expect(answer).toEqual({ status: 'unsupported', reasons: [{ code: 'MINIMUM_TAX_OWED', field: 'input',
        cra: 'Form T691; T1 line 41700', message: 'You owe alternative minimum tax (Form T691). BrightTax cannot calculate it yet, so no amount is shown.' }] });
    }
  });
});

describe('every printed label, working and source', () => {
  const income = (line: string) => `5000-D1/${incomePart}/${line}`;
  const credit = (line: string) => `5000-D1/${creditPart}/${line}`;
  const sk = (line: string) => `5008-D/${skPart}/${line}`;
  const meta = (row: ResultLine | undefined) => {
    if (row === undefined) throw new Error('Missing row');
    return [row.label, row.working, row.basis.map(source => source.kind === 'input' ? source.name
      : source.kind === 'rate' ? `${source.year}/${source.jurisdiction}/${source.id}`
        : `${source.ref.form}/${source.ref.part ?? ''}/${source.ref.line}`)];
  };
  const blank = '. Any other line in this total is blank';

  test('all rows of the mixed case have exact labels, workings and sources', () => {
    const { result } = estimate(mixed);
    const table = (form: FormId, part?: string) => Object.fromEntries(result.lines
      .filter(row => row.ref.form === form && row.ref.part === part).map(row => [row.ref.line, meta(row)]));
    expect(table('5000-D1', incomePart)).toEqual({
      3: ['Box 11 of all T5 slips', 'Sum of slips: $115.00 + $57.50', ['t5Slips[0].box11', 't5Slips[1].box11']],
      5: ['Add lines 1 to 4. Enter this amount on line 12010 of your return.', `Line 3${blank}`, [income('3')]],
      8: ['Boxes 11 and 25 of all T5 slips', 'Sum of slips: $115.00 + $276.00 + $57.50 + $138.00',
        ['t5Slips[0].box11', 't5Slips[0].box25', 't5Slips[1].box11', 't5Slips[1].box25']],
      10: ['Add lines 6 to 9. Enter this amount on line 12000 of your return.', `Line 8${blank}`, [income('8')]],
      11: ['Actual amount of eligible dividends received', 'The actual amount received without an information slip', ['dividendsWithoutSlip.eligible']],
      13: ['Line 11 multiplied by the percentage from line 12', '$1,000.00 times 138%', [income('11'), '2025/federal/dividendEligibleGrossUp']],
      14: ['Actual amount of dividends other than eligible dividends received', 'The actual amount received without an information slip', ['dividendsWithoutSlip.other']],
      16: ['Line 14 multiplied by the percentage from line 15. Include this amount on line 12010 of your return.', '$2,000.00 times 115%', [income('14'), '2025/federal/dividendOtherGrossUp']],
      17: ['Line 13 plus line 16. Include this amount on line 12000 of your return.', `$1,380.00 + $2,300.00${blank}`, [income('13'), income('16')]],
    });
    expect(table('5000-D1', creditPart)).toEqual({
      3: ['Boxes 12 and 26 of all T5 slips', 'Sum of slips: $10.38 + $41.45 + $5.19 + $20.73',
        ['t5Slips[0].box12', 't5Slips[0].box26', 't5Slips[1].box12', 't5Slips[1].box26']],
      5: ['Add lines 1 to 4.', `Line 3${blank}`, [credit('3')]],
      A: ['Amount from line 12000 of your return (1)', 'Only dividends not shown on an information slip: lines 12000 and 12010 worksheet line 17', [income('17')]],
      B: ['Amount from line 12010 of your return (1)', 'Only dividends not shown on an information slip: lines 12000 and 12010 worksheet line 16', [income('16')]],
      C: ['Amount A minus amount B', '$3,680.00 minus $2,300.00', [credit('A'), credit('B')]],
      6: ['Line 6', 'Amount B: $2,300.00 times 9.0301%', [credit('B'), '2025/federal/dividendOtherCreditRate']],
      7: ['Line 7', 'Amount C: $1,380.00 times 15.0198%', [credit('C'), '2025/federal/dividendEligibleCreditRate']],
      8: ['Line 6 plus line 7', `$207.69 + $207.27${blank}`, [credit('6'), credit('7')]],
      9: ['Line 5 plus line 8. Enter this amount on line 40425 of your return.', `$77.75 + $414.96${blank}`, [credit('5'), credit('8')]],
    });
    expect(table('5008-D', skPart)).toEqual({
      A: ['Amount from line 12000 of your return', 'T1 line 12000', ['T1//12000']],
      B: ['Amount from line 12010 of your return', 'T1 line 12010', ['T1//12010']],
      C: ['Amount A minus amount B', '$4,266.50 minus $2,472.50', [sk('A'), sk('B')]],
      1: ['Line 1', 'Amount B: $2,472.50 times 2.519%', [sk('B'), '2025/saskatchewan/dividendOtherCreditRate']],
      2: ['Line 2', 'Amount C: $1,794.00 times 11%', [sk('C'), '2025/saskatchewan/dividendEligibleCreditRate']],
      3: ['Line 1 plus line 2. Enter this amount on line 61520 of your Form SK428.', `$62.28 + $197.34${blank}`, [sk('1'), sk('2')]],
    });
    expect(meta(find(result, 'T1', '12010'))).toEqual(['Amount of dividends (other than eligible)', `$172.50 + $2,300.00${blank}`, [income('5'), income('16')]]);
    expect(meta(find(result, 'T1', '12000'))).toEqual(['Amount of dividends (eligible and other than eligible)', `$586.50 + $3,680.00${blank}`, [income('10'), income('17')]]);
    expect(meta(find(result, 'T1', '40425'))).toEqual(['Federal dividend tax credit (use Federal Worksheet)', 'Line 40425 worksheet line 9', [credit('9')]]);
    expect(meta(find(result, 'SK428', '61520'))).toEqual(['Saskatchewan dividend tax credit (use Worksheet SK428)', 'Line 61520 worksheet line 3', [sk('3')]]);
  });

  test('slip-only, no-slip-only and blank other-dividend wording each have the right sources', () => {
    const slipOnly = estimate({ t5Slips: [t5({ box24: '100.00', box25: '138.00', box26: '20.73' })] }).result;
    expect(meta(find(slipOnly, 'T1', '12000'))).toEqual(['Amount of dividends (eligible and other than eligible)',
      `5000-D1 ${incomePart} line 10${blank}`, [income('10')]]);
    expect(meta(find(slipOnly, 'T1', '40425'))).toEqual(['Federal dividend tax credit (use Federal Worksheet)',
      'Line 40425 worksheet line 5; all dividends are shown on information slips', [credit('5')]]);
    expect(meta(find(slipOnly, '5008-D', 'C', skPart))).toEqual(['Amount A minus amount B', 'Amount A. Amount B is blank', [sk('A')]]);
    expect(meta(find(slipOnly, '5008-D', '3', skPart))).toEqual(['Line 1 plus line 2. Enter this amount on line 61520 of your Form SK428.', `Line 2${blank}`, [sk('2')]]);
    expect(meta(find(slipOnly, '5000-D1', '8', incomePart))).toEqual(['Boxes 11 and 25 of all T5 slips', 'Sum of slips: $138.00', ['t5Slips[0].box25']]);
    expect(meta(find(slipOnly, '5000-D1', '3', creditPart))).toEqual(['Boxes 12 and 26 of all T5 slips', 'Sum of slips: $20.73', ['t5Slips[0].box26']]);
    const without = estimate({ dividendsWithoutSlip: noSlip('1000.00', '2000.00') }).result;
    expect(meta(find(without, 'T1', '12000'))).toEqual(['Amount of dividends (eligible and other than eligible)',
      `5000-D1 ${incomePart} line 17${blank}`, [income('17')]]);
    expect(meta(find(without, 'T1', '12010'))).toEqual(['Amount of dividends (other than eligible)',
      `5000-D1 ${incomePart} line 16${blank}`, [income('16')]]);
    expect(meta(find(without, '5000-D1', '9', creditPart))).toEqual(['Line 5 plus line 8. Enter this amount on line 40425 of your return.', `Line 8${blank}`, [credit('8')]]);
    const otherSlip = estimate({ t5Slips: [t5({ box10: '100.00', box11: '115.00', box12: '10.38' })] }).result;
    expect(meta(find(otherSlip, 'T1', '12010'))).toEqual(['Amount of dividends (other than eligible)',
      `5000-D1 ${incomePart} line 5${blank}`, [income('5')]]);
  });

  test('a zero taxable box alone does not invent a missing slip credit', () => {
    const result = estimate({ t5Slips: [t5({ box11: '0.00' })] }).result;
    expect(amount(result, 'T1', '12000')).toBe(0);
    expect(find(result, 'T1', '40425')).toBeUndefined();
    expect(rows(result, '5000-D1', creditPart)).toEqual({});
  });
});
