// Expected amounts below follow Schedule 9 E (25), 5000-D1 p. 7, 5008-C p. 2 and T691 E (25).
// Fixtures here are invented unit cases, separate from the independently prepared test returns.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { addedLinesFor } from '../../engine/added-lines';
import { createDraft } from '../../engine/draft';
import { calculateFederalCredits } from '../../engine/federal/credits';
import { checkMinimumTax, T691_T1_LINES } from '../../engine/federal/minimum-tax';
import { worksheet } from '../../engine/federal/worksheet';
import { checkInput } from '../../engine/input/check-input';
import { DONATION_FIELDS, DONATIONS_QUESTION, ECOLOGICAL_AND_CULTURAL_QUESTION, ECOLOGICAL_FEB_2014_TO_2015_QUESTION } from '../../engine/input/sections/donations';
import { NO_ENTRIES } from '../../engine/input/sections/index';
import { QUESTIONS } from '../../engine/input/scope';
import { formatDollars, parseDollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { createResult, moneyAt, type FormId, type Result, type ResultLine } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

type Loose = Record<string, unknown>;
const rates = {
  federal: parseRateFile(JSON.parse(readFileSync('data/2025/federal.json', 'utf8'))),
  saskatchewan: parseRateFile(JSON.parse(readFileSync('data/2025/saskatchewan.json', 'utf8'))),
};
const gave = (charities = '0.00', rest: Loose = {}): Loose => ({
  charities, governments: '0.00', foreignUniversities: '0.00', unitedNationsAndForeignCharities: '0.00',
  ecologicalAndCultural: '0.00', ecologicalFeb2014To2015: '0.00', ...rest,
});
const slip = (changes: Loose = {}): Loose => ({
  box10: 'SK', box14: '60000.00', box16: '3361.75', box16A: null, box18: '984.00', box20: null, box22: '9000.00',
  box24: null, box26: null, box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null, box55: null,
  hasOtherBoxesOrCodes: false, ...changes,
});
const entries = (donations: unknown = null, changes: Loose = {}): Loose => ({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, questions: Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false])),
  t4Slips: [slip()], donations, ...changes,
});
const estimate = (donations: unknown = null, changes: Loose = {}) => {
  const answer = calculateReturn(entries(donations, changes), rates);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
};
const row = (result: Result, form: FormId, line: string, part?: string): ResultLine | undefined =>
  result.lines.find(found => found.ref.form === form && found.ref.line === line && found.ref.part === part);
const amount = (result: Result, form: FormId, line: string, part?: string) =>
  formatDollars(moneyAt(result, part === undefined ? { form, line } : { form, line, part }));
const s9 = (result: Result, line: string) => amount(result, 'Schedule 9', line);

// Isolate the schedule from income calculations: the supplied net and taxable incomes are form inputs.
function schedule(donations: unknown, net = '60000.00', taxable = net, t4Slips = [slip()]) {
  const check = checkInput(entries(donations, { t4Slips }));
  if (check.status !== 'supported') throw new Error(JSON.stringify(check));
  const draft = createDraft(2025, [], addedLinesFor(check.input, rates));
  const t = worksheet(2025, 'T1', undefined, draft.lines);
  t.money('23600', 'Net income', parseDollars(net), 'Invented form input', [{ input: 'net' }]);
  t.money('26000', 'Taxable income', parseDollars(taxable), 'Invented form input', [{ input: 'taxable' }]);
  draft.ask('T1', '34900');
  draft.ask('SK428', '58969');
  return { result: createResult(draft.lines), draft };
}

describe('Schedule 9 limits and boundaries', () => {
  // Line 22 = min(gift, 200) x 14.5%; line 21 = remainder x 29% below the high-income threshold.
  // SK rows 54/55 = the same bases x 10.5% / 14.5%. Half cents round up per DECISIONS.md.
  test.each([
    ['0.01', '$0.00', '$0.00'],
    ['0.10', '$0.01', '$0.01'],
    ['1.00', '$0.15', '$0.11'],
    ['199.99', '$29.00', '$21.00'],
    ['200.00', '$29.00', '$21.00'],
    ['200.01', '$29.00', '$21.00'],
    ['201.00', '$29.29', '$21.15'],
    ['1000.00', '$261.00', '$137.00'], // 29 + 800 x .29; 21 + 800 x .145
  ])('first-band boundary %s', (gift, federal, provincial) => {
    const { result } = schedule(gave(gift));
    expect(amount(result, 'T1', '34900')).toBe(federal);
    expect(amount(result, 'SK428', '58969')).toBe(provincial);
  });

  // Net income 1,000 gives a 750 limit. The excess is not included in line 34000.
  test.each([
    ['749.99', '$749.99', '$159.50'],
    ['750.00', '$750.00', '$159.50'],
    ['750.01', '$750.00', '$159.50'],
    ['900.00', '$750.00', '$159.50'],
  ])('75 percent limit with gift %s', (gift, allowed, remainderCredit) => {
    const { result } = schedule(gave(gift), '1000.00');
    expect(s9(result, '6')).toBe('$750.00');
    expect(s9(result, '9')).toBe('$750.00');
    expect(s9(result, '34000')).toBe(allowed);
    expect(s9(result, '21')).toBe(remainderCredit);
  });

  // 0.02 x 75% = .015 -> .02; .03 x 75% = .0225 -> .02. The net-income cap still applies.
  test.each([['0.00', '$0.00'], ['0.01', '$0.01'], ['0.02', '$0.02'], ['0.03', '$0.02']])(
    'zero and fractional-cent limit at net income %s', (net, expected) => {
      const { result } = schedule(gave('100.00'), net);
      expect(s9(result, '9')).toBe(expected);
      expect(s9(result, '34000')).toBe(expected);
    },
  );

  // With 1,000 gifts, the amount above 200 is 800. Only taxable income above 253,414 gets 33%.
  test.each([
    ['253413.99', '$0.00', '$232.00', '$261.00'],
    ['253414.00', '$0.00', '$232.00', '$261.00'],
    ['253414.01', '$0.00', '$232.00', '$261.00'],
    ['253415.00', '$0.33', '$231.71', '$261.04'],
    ['253814.00', '$132.00', '$116.00', '$277.00'],
    ['254213.99', '$264.00', '$0.00', '$293.00'],
    ['254214.00', '$264.00', '$0.00', '$293.00'],
    ['254214.01', '$264.00', '$0.00', '$293.00'],
  ])('high-rate boundary at taxable income %s', (taxable, high, main, total) => {
    const { result } = schedule(gave('1000.00'), '300000.00', taxable);
    expect(s9(result, '20')).toBe(high);
    expect(s9(result, '21')).toBe(main);
    expect(s9(result, '23')).toBe(total);
    expect(amount(result, 'SK428', '58969')).toBe('$137.00');
  });

  // Line 34200 has no net-income limit; line 34210 reduces line 16, not the gift total.
  test.each([
    ['0.00', '$800.00', '$293.00'],
    ['799.99', '$0.01', '$261.00'],
    ['800.00', '$0.00', '$261.00'],
    ['800.01', '$0.00', '$261.00'],
    ['1000.00', '$0.00', '$261.00'],
  ])('old ecological portion %s excludes the 33 percent rate', (old, eligible, total) => {
    const { result } = schedule(gave('0.00', { ecologicalAndCultural: '1000.00', ecologicalFeb2014To2015: old }), '300000.00');
    expect(s9(result, '16')).toBe(eligible);
    expect(s9(result, '23')).toBe(total);
  });

  test('ecological and cultural carryforwards remain claimable with no net income', () => {
    // Ordinary donations: min(900, 0 x .75) = 0. Carryforward: 1,000, hence 29 + 800 x .29 = 261.
    const { result } = schedule(gave('900.00', { ecologicalAndCultural: '1000.00' }), '0.00');
    expect(s9(result, '34000')).toBe('$0.00');
    expect(s9(result, '12')).toBe('$1,000.00');
    expect(s9(result, '23')).toBe('$261.00');
  });

  test('all four ordinary categories and every T4 box 46 are added once', () => {
    // 10 + payroll 20 + payroll 30 + government 40 + university 50 + UN 60 = 210.
    // Federal = 29 + 10 x .29 = 31.90; SK = 21 + 10 x .145 = 22.45.
    const { result } = schedule(gave('10.00', {
      governments: '40.00', foreignUniversities: '50.00', unitedNationsAndForeignCharities: '60.00',
    }), '60000.00', '60000.00', [slip({ box46: '20.00' }), slip({ box46: '30.00' })]);
    expect(s9(result, '1')).toBe('$60.00');
    expect(s9(result, '5')).toBe('$210.00');
    expect(amount(result, 'T1', '34900')).toBe('$31.90');
    expect(amount(result, 'SK428', '58969')).toBe('$22.45');
    expect(row(result, 'Schedule 9', '1')?.basis).toEqual([
      { kind: 'input', name: 'donations.charities' }, { kind: 'input', name: 't4Slips[0].box46' }, { kind: 'input', name: 't4Slips[1].box46' },
    ]);
  });
});

describe('blank claims and final return', () => {
  test.each(['0.00', '60000.00', '200000.00', '300000.00'])(
    'without donations every existing result is unchanged at income %s', income => {
      // The unchanged federal/credits.test.ts literal form ledgers and existing return tests also
      // run unchanged. Here the entire result, outcome and checklist are identical for no claim
      // and every representation of zero/blank, including the new optional payroll box.
      const changes = { t4Slips: [slip({ box14: income, box16: null, box18: null })] };
      const baseline = estimate(null, changes);
      for (const donations of [null, gave()]) {
        for (const box46 of [undefined, null, '0.00']) {
          expect(estimate(donations, { t4Slips: [slip({ box14: income, box16: null, box18: null, box46 })] })).toEqual(baseline);
        }
      }
      expect(baseline.result.lines.some(line => line.ref.form === 'Schedule 9' || line.ref.line === '34900' || line.ref.line === '58969')).toBe(false);
    },
  );

  test.each([['0.00', '0.00'], ['9000.00', '0.00'], ['20000.00', '0.00']])(
    'donations reduce final tax and affect refund or balance, with tax deducted %s', (tax, _zero) => {
      // A 1,000 gift reduces federal tax by 261 and SK tax by 137: final signed tax falls by 398.
      const changes = { t4Slips: [slip({ box22: tax })] };
      const before = estimate(null, changes);
      const after = estimate(gave('1000.00'), changes);
      expect(moneyAt(before.result, { form: 'T1', line: '43500' }) - moneyAt(after.result, { form: 'T1', line: '43500' })).toBe(parseDollars('398.00'));
      const signed = (value: typeof before) => value.outcome.kind === 'zero' ? 0
        : value.outcome.kind === 'refund' ? -value.outcome.amount : value.outcome.amount;
      expect(signed(before) - signed(after)).toBe(parseDollars('398.00'));
    },
  );

  test('claiming more than the tax does not create a refundable credit', () => {
    const changes = { t4Slips: [slip({ box14: '1000.00', box16: null, box18: null, box22: null })] };
    const answer = estimate(gave('1000.00'), changes);
    // At this income both taxes are zero before donations; the 75% limit gives 188.50 credit,
    // but T1 42900/40600/41700 and SK428 67/71/74/78/80/82 floor tax at zero.
    expect(amount(answer.result, 'T1', '34900')).toBe('$188.50');
    expect(amount(answer.result, 'T1', '43500')).toBe('$0.00');
    expect(answer.outcome).toEqual({ kind: 'zero' });
    expect(JSON.stringify(answer.checklist)).toContain('Claiming more than you can use against tax now may waste');
  });

  test('T4 box 46 works without a separate claim and warns against double entry', () => {
    const answer = estimate(null, { t4Slips: [slip({ box46: '1000.00' })] });
    expect(amount(answer.result, 'T1', '34900')).toBe('$261.00');
    expect(JSON.stringify(answer.checklist)).toContain('Do not enter it again');
    expect(JSON.stringify(answer.checklist)).toContain('not refundable');
  });
});

describe('top-up worksheet', () => {
  test.each([
    // 33800 = 57,175 x .145 = 8,290.375 -> 8,290.38; + Schedule 9 row 22 (29) = 8,319.38.
    ['41046.00', '$8,319.38', '$0.00'],
    // One extra dollar x .145 rounds total to 8,290.52; excess .14 x 3.45% rounds to zero.
    ['41047.00', '$8,319.52', '$0.00'],
    // Two extra dollars: 8,290.67 + 29 - 8,319.38 = .29; x .0345 = .010005 -> .01.
    ['41048.00', '$8,319.67', '$0.01'],
    // 60,000 x .145 = 8,700; +29 -8,319.38 =409.62; x .0345=14.13189 ->14.13.
    ['43871.00', '$8,729.00', '$14.13'],
  ])('only Schedule 9 row 22 enters top-up with other credits %s', (extra, base, topUp) => {
    const { draft } = schedule(gave('1000.00'));
    // Reuse only the schedule rows as support for an added line. This synthetic form case
    // exercises the worksheet at a credit level that the present real-world input set cannot reach.
    const donationRows = draft.lines.filter(line => line.ref.form === 'Schedule 9' || line.ref.line === '34900');
    const d = createDraft(2025, [], {
      'T1 34900': current => {
        current.lines.push(...donationRows);
        return current.get('T1', '34900');
      },
      'T1 33200': current => worksheet(2025, 'T1', undefined, current.lines).money('33200', 'Medical expenses', parseDollars(extra), 'Invented form input', [{ input: 'credit' }]),
    });
    const t = worksheet(2025, 'T1', undefined, d.lines);
    const input = (line: string, value: string) => t.money(line, 'Invented form input', parseDollars(value), 'Invented form input', [{ input: line }]);
    const netIncome = input('23600', '60000.00');
    input('26000', '60000.00');
    const employmentIncome = input('10100', '0.00');
    const zero = input('zero', '0.00');
    calculateFederalCredits({ taxYear: 2025, netIncome, employmentIncome, baseCpp: zero, eiPremiums: zero }, rates.federal, d);
    const result = createResult(d.lines);
    expect(amount(result, '5000-D1', '2', 'Line 34990 worksheet')).toBe('$29.00');
    expect(amount(result, '5000-D1', '3', 'Line 34990 worksheet')).toBe(base);
    expect(amount(result, 'T1', '34990')).toBe(topUp);
    expect(moneyAt(result, { form: 'T1', line: '35000' })).toBe(
      moneyAt(result, { form: 'T1', line: '33800' }) + parseDollars('261.00') + parseDollars(topUp.replace(/[$,]/g, '')),
    );
  });
});

describe('minimum tax still refuses a return', () => {
  test('the existing used lines receive the donation credit and the complete total', () => {
    expect(T691_T1_LINES['34900']).toBe('used');
    expect(T691_T1_LINES['35000']).toBe('used');
    const { draft } = schedule(gave('1000.00'), '300000.00');
    const t = worksheet(2025, 'T1', undefined, draft.lines);
    for (const [line, value] of Object.entries({
      '23400': '300000.00', '23500': '0.00', '22215': '0.00', '33800': '2000.00',
      '34990': '100.00', '35000': '2393.00', '40400': '26034.19',
    })) t.money(line, 'Invented form input', parseDollars(value), 'Invented form input', [{ input: line }]);
    // Schedule 9: 29 + 800 x 33% =293. T691: (300,000-177,882) x20.5%=25,034.19;
    // row98=1,000; row99=293 x80%=234.40; row103=23,799.79.
    // Part2 row2=2,000+293+100=2,393; regular tax=26,034.19-2,393=23,641.19.
    // Part5 row11=23,799.79-23,641.19=158.60, owed. The top-up reaches T691 only through 35000.
    const check = checkMinimumTax(draft, rates.federal);
    expect(check.part1[99]).toBe(parseDollars('234.40'));
    expect(check.part1[103]).toBe(parseDollars('23799.79'));
    expect(check.part2[2]).toBe(parseDollars('2393.00'));
    expect(check.part5[11]).toBe(parseDollars('158.60'));
    expect(check.owed).toBe(true);
  });

  test('a donation can turn an otherwise supported full return into a minimum-tax refusal', () => {
    const changes = { t4Slips: [slip({
      box14: '1000000.00', box44: '593751.16', box16: null, box18: null, box24: '0.00', box26: '0.00',
    })] };
    // T=406,248.84; T691 adjusted income=703,124.42, minimum=106,514.04 before donations.
    // T1 regular tax also=106,514.04 (5000-R top bracket and 2,321.31 non-refundable credits).
    // A 200 gift gives 29 credit, of which T691 allows 23.20. Difference=5.80, so no estimate.
    expect(estimate(null, changes).status).toBe('estimate');
    const answer = calculateReturn(entries(gave('200.00'), changes), rates);
    expect(answer).toEqual({ status: 'unsupported', reasons: [{
      code: 'MINIMUM_TAX_OWED', field: 'input', cra: 'Form T691; T1 line 41700',
      message: 'You owe alternative minimum tax (Form T691). BrightTax cannot calculate it yet, so no amount is shown.',
    }] });
  });
});

describe('entries, conditions and privacy', () => {
  test('missing donations is not the same as none', () => {
    const raw = entries();
    delete raw['donations'];
    expect(calculateReturn(raw, rates)).toEqual({ status: 'invalid', problems: [{
      field: 'donations', message: 'This is required. Say that there are none if you have no donation claim beyond your T4 slips.',
    }] });
  });
  test.each(DONATION_FIELDS)('%s rejects blank, missing, malformed and negative amounts without repeating them', field => {
    for (const value of [null, undefined, '-1.00', '1.5', '1,000.00', '$20.00', ' 20.00', 20, 'private-marker', '999999999999999999999999.00']) {
      const answer = calculateReturn(entries(gave('0.00', { [field]: value })), rates);
      expect(answer).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field: `donations.${field}` })] });
      expect(JSON.stringify(answer)).not.toContain('private-marker');
      if (typeof value === 'string' && value !== '1.5') expect(JSON.stringify(answer)).not.toContain(value);
    }
    const missing = gave();
    delete missing[field];
    expect(checkInput(entries(missing)).status).toBe('invalid');
  });
  test.each([false, [], 'private-marker', { ...gave(), 'private-marker': 'private-marker' }])(
    'rejects an invalid claim group or unknown field', value => {
      const answer = calculateReturn(entries(value), rates);
      expect(answer).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field: 'donations' })] });
      expect(JSON.stringify(answer)).not.toContain('private-marker');
    },
  );
  test('the old ecological part cannot exceed the total, even by one cent', () => {
    expect(checkInput(entries(gave('0.00', { ecologicalAndCultural: '10.00', ecologicalFeb2014To2015: '10.00' }))).status).toBe('supported');
    expect(calculateReturn(entries(gave('0.00', { ecologicalAndCultural: '10.00', ecologicalFeb2014To2015: '10.01' })), rates)).toEqual({
      status: 'invalid', problems: [{ field: 'donations.ecologicalFeb2014To2015', message: 'This part cannot be more than the total ecological and cultural gifts.' }],
    });
  });
  test.each(['-1.00', '1.5', 'private-marker', 46])('T4 box 46 validates %s', box46 => {
    const answer = calculateReturn(entries(null, { t4Slips: [slip({ box46 })] }), rates);
    expect(answer).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field: 't4Slips[0].box46' })] });
    expect(JSON.stringify(answer)).not.toContain('private-marker');
  });
  test('the narrowed question has to be answered, even with only payroll donations', () => {
    const raw = entries(null, { t4Slips: [slip({ box46: '100.00' })] });
    delete (raw['questions'] as Loose)['donations'];
    expect(calculateReturn(raw, rates)).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field: 'questions.donations' })] });
  });
  test('every unsupported donation condition stops the return without a number', () => {
    const raw = entries(gave('100.00', { ecologicalAndCultural: '200.00' }));
    (raw['questions'] as Loose)['donations'] = true;
    expect(calculateReturn(raw, rates)).toEqual({ status: 'unsupported', reasons: [{
      code: 'DONATIONS', field: 'questions.donations', cra: QUESTIONS.donations.cra, message: QUESTIONS.donations.message,
    }] });
    expect(QUESTIONS.donations.lines).toEqual([]);
    expect(QUESTIONS.donations.ask).toContain('capital property or depreciable property in 2025, including ecological land, cultural property or securities');
    expect(QUESTIONS.donations.ask).toContain('charities in the United States');
    expect(QUESTIONS.donations.ask).toContain('share a claim with a spouse or partner');
    expect(QUESTIONS.donations.ask).toContain('Answer yes if any condition is not met or you are unsure.');
    expect(QUESTIONS.donations.ask).toContain(DONATIONS_QUESTION);
    expect(QUESTIONS.donations.ask).toContain(ECOLOGICAL_AND_CULTURAL_QUESTION);
  });
  test('the exported questions explain evidence, eligible amounts, certification and carryforwards', () => {
    for (const wording of ['official receipts, slips or certificates', 'after any benefit', 'your own gifts to qualified donees',
      'previous five years, or ten years', 'Use older gifts before current gifts', 'January or February 2025 gifts claimed on your 2024 return', 'T4 box 46']) {
      expect(DONATIONS_QUESTION).toContain(wording);
    }
    for (const wording of ['earlier years', 'Canadian Cultural Property Export Review Board', 'designated at the time',
      'environmental certification and value determination', 'private foundation is not eligible', 'five years', 'ten years', 'in 2025']) {
      expect(ECOLOGICAL_AND_CULTURAL_QUESTION).toContain(wording);
    }
    expect(ECOLOGICAL_FEB_2014_TO_2015_QUESTION).toContain('after February 10, 2014 and before 2016');
    expect(ECOLOGICAL_FEB_2014_TO_2015_QUESTION).toContain('still within the ten-year carryforward period for 2025');
  });
});
