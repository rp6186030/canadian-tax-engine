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
import { DONATION_FIELDS, DONATION_RECIPIENTS_QUESTION, DONATIONS_QUESTION, ECOLOGICAL_AND_CULTURAL_QUESTION, ECOLOGICAL_FEB_2014_TO_2015_QUESTION } from '../../engine/input/sections/donations';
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

  test.each(['0.00', '9000.00', '20000.00'])(
    'donations reduce final tax and affect refund or balance, with tax deducted %s', tax => {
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

  test.each([null, gave()])('multiple payroll-only gifts survive when manual charities are zero: %j', claim => {
    // Schedule 9 line 1 =100+200=300; federal credit =200 x14.5%+100 x29%=58;
    // Saskatchewan =200 x10.5%+100 x14.5%=35.50. Both slips must be counted.
    const answer = estimate(claim, { t4Slips: [slip({ box46: '100.00' }), slip({ box46: '200.00' })] });
    expect(s9(answer.result, '1')).toBe('$300.00');
    expect(amount(answer.result, 'T1', '34900')).toBe('$58.00');
    expect(amount(answer.result, 'SK428', '58969')).toBe('$35.50');
    expect(sources(row(answer.result, 'Schedule 9', '1'))).toEqual(['input:t4Slips[0].box46', 'input:t4Slips[1].box46']);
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
      '10100': '0.00', '30800': '0.00', '31200': '0.00', '31260': '0.00',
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
      if (typeof value === 'string') expect(JSON.stringify(answer)).not.toContain(value);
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
    expect(QUESTIONS.donations.ask).toContain('claim any amount already claimed by someone else');
    expect(QUESTIONS.donations.ask).toContain('Answer yes if any condition is not met or you are unsure.');
    expect(QUESTIONS.donations.ask).toContain(DONATIONS_QUESTION);
    expect(QUESTIONS.donations.ask).toContain(ECOLOGICAL_AND_CULTURAL_QUESTION);
  });
  // Whole instructions, not keywords: removing "not" or "must", or reversing the date rule,
  // must fail even when the same condition names are still present.
  test('the entry instructions prohibit prior claims and repeating box 46', () => {
    expect(DONATIONS_QUESTION).toBe('Enter the eligible amounts you choose to claim for 2025 from official receipts, slips or certificates, after any benefit received in return. Include gifts you or your spouse or common-law partner made to the eligible recipients described above. Claim each amount only once across both returns. Include unused gifts from the previous five years, or ten years for ecological gifts, only while they are still eligible. Use older gifts before current gifts. Do not include anything already claimed, including January or February 2025 gifts claimed on your 2024 return. Do not enter your own T4 box 46 again. It is added automatically.');
  });

  test('the old ecological instruction excludes 2014 gifts from 2025', () => {
    expect(ECOLOGICAL_FEB_2014_TO_2015_QUESTION).toBe('Of the ecological and cultural amount above, how much is an unused eligible ecological gift made after February 10, 2014 and before 2016? Include only amounts still within the ten-year carryforward period for 2025. A 2014 gift is outside that period for a 2025 claim. This is part of the amount above, not an extra gift.');
  });

  test('certification and recipient approval instructions distinguish 2015, March 21 and March 22, 2017', () => {
    // Finance 2017 clause43 applies the changes AFTER March21: 2015 and March21 stay on the
    // earlier rule, while March22 requires municipal approval and excludes private foundations.
    expect(ECOLOGICAL_AND_CULTURAL_QUESTION.split('\n')).toEqual([
      'Enter only unused eligible ecological or cultural gifts from earlier years that you choose to claim now. Cultural gifts can be carried forward for five years and ecological gifts for ten years.',
      'Cultural gifts must be certified by the Canadian Cultural Property Export Review Board and given to a Canadian institution or public authority designated by the Minister of Canadian Heritage at the time of the gift.',
      'For ecological gifts, the Minister of Environment and Climate Change Canada or their designated person must certify that the land is ecologically sensitive and important to preserving Canada\'s environmental heritage. The Minister must determine its value. Keep the certificates and use the certified eligible amount.',
      'The ecological recipient must be Canada, a province or territory; a Canadian municipality or municipal or public body performing government functions in Canada; or an eligible registered charity. For a charity, protecting Canada\'s environmental heritage must be one of its main purposes in the Minister\'s opinion. The Minister or their designated person must have approved that charity for the gift.',
      'For gifts made on or before March 21, 2017, including gifts made in 2015, a municipality or municipal or public body does not need the later gift-specific approval. A private foundation may qualify if it meets the registered-charity conditions above.',
      'For gifts made on or after March 22, 2017, the Minister or their designated person must also have approved the gift to a municipality or municipal or public body. A private foundation cannot qualify for these gifts.',
      'A gift of capital property in 2025, including ecological land or cultural property, is not covered yet because its disposition may affect other tax calculations. If you cannot confirm the rules for the year of your gift, answer yes to the stop question below.',
    ]);
  });

  test('all ordinary recipient rules and the CRA list appear before the answer', () => {
    expect(DONATION_RECIPIENTS_QUESTION.split('\n')).toEqual([
      'Charities: registered charities, registered Canadian amateur athletic associations, registered journalism organizations, and registered housing corporations resident in Canada set up only to provide low-cost housing for older people.',
      'Governments: Canada, a province or territory; registered Canadian municipalities; and registered municipal or public bodies performing government functions in Canada.',
      'Foreign universities: the university must be registered with the CRA and ordinarily have students from Canada. An overseas university receipt alone is not enough.',
      'United Nations and foreign charities: the United Nations and its agencies, or a registered foreign charity that has received a gift from the Government of Canada.',
      'Check registration and whether the organization could issue a receipt for your gift on the CRA lists: https://www.canada.ca/en/revenue-agency/services/charities-giving/list-charities/list-charities-other-qualified-donees.html . Canada, provinces, territories, and the United Nations and its agencies qualify without appearing on those lists.',
    ]);
    // The exported strings themselves are checked in full above; this checks placement and
    // the entire yes/no instruction, independently of the production template.
    expect(QUESTIONS.donations.ask.split('\n\n')).toEqual([
      `Before answering, check who received your gifts:\n${DONATION_RECIPIENTS_QUESTION}`,
      `Ecological and cultural carryforwards:\n${ECOLOGICAL_AND_CULTURAL_QUESTION}`,
      `Entry instructions:\n${DONATIONS_QUESTION}`,
      'Stop question: Did you give capital property or depreciable property in 2025, including ecological land, cultural property or securities? Are you claiming such a 2025 gift from your partner? Do you want to claim gifts to charities in the United States, claim any amount already claimed by someone else, or claim gifts that do not meet the conditions above? Answer yes if any condition is not met or you are unsure. Otherwise, answer no.',
    ]);
  });
});

describe('donation totals stay within exact integer-cent storage', () => {
  // The engine storage maximum is 2^53-1 cents, not a tax-rule limit. These are input-validation
  // cases, so they do not derive any expected tax from engine output.
  const maximum = '90071992547409.91';
  test.each([
    ['ordinary total', gave(maximum, { governments: '0.01' }), [slip()], 'donations.governments'],
    ['ordinary plus ecological', gave('0.01', { ecologicalAndCultural: maximum }), [slip()], 'donations.ecologicalAndCultural'],
    ['payroll plus manual', gave(maximum), [slip({ box46: '0.01' })], 't4Slips[0].box46'],
    ['payroll plus ecological', gave('0.00', { ecologicalAndCultural: maximum }), [slip({ box46: '0.01' })], 't4Slips[0].box46'],
    ['payroll only', null, [slip({ box46: maximum }), slip({ box46: '0.01' })], 't4Slips[1].box46'],
    ['payroll with zero manual claim', gave(), [slip({ box46: maximum }), slip({ box46: '0.01' })], 't4Slips[1].box46'],
  ])('%s gives a field error rather than an exception', (_name, claim, slips, field) => {
    const raw = entries(claim, { t4Slips: slips });
    const expected = { status: 'invalid', problems: [{
      field, message: 'The combined donations and T4 box 46 amounts are too large. Check the entries.',
    }] };
    expect(checkInput(raw)).toEqual(expected);
    expect(calculateReturn(raw, rates)).toEqual(expected);
    expect(JSON.stringify(expected)).not.toContain(maximum);
    expect(JSON.stringify(expected)).not.toContain('0.01');
  });

  test.each(['90071992547409.90', maximum])('a representable total %s remains valid', total => {
    expect(checkInput(entries(gave(total))).status).toBe('supported');
    expect(checkInput(entries(null, { t4Slips: [slip({ box46: total })] })).status).toBe('supported');
    // The old ecological amount is part of, not added to, the ecological total.
    expect(checkInput(entries(gave('0.00', { ecologicalAndCultural: total, ecologicalFeb2014To2015: total }))).status).toBe('supported');
  });

  test('the exact sum limit includes all slips without floating-point rounding', () => {
    const raw = entries(gave('0.01'), { t4Slips: [slip({ box46: '90071992547409.89' }), slip({ box46: '0.01' })] });
    expect(checkInput(raw).status).toBe('supported');
    expect(calculateReturn(raw, rates).status).toBe('estimate');
  });
});

const sources = (line: ResultLine | undefined): string[] => (line?.basis ?? []).map(source => {
  if (source.kind === 'input') return `input:${source.name}`;
  if (source.kind === 'rate') return `${source.jurisdiction}:${source.id}`;
  return `${source.ref.form}${source.ref.part === undefined ? '' : `/${source.ref.part}`}:${source.ref.line}`;
});

describe('every new line has its full printed label, working and sources', () => {
  test('complete Schedule 9 and SK428 ledger', () => {
    // Four ordinary gifts of 100 =400; ecological carryforward600 =total1,000; old portion200.
    // 75% x300,000=225,000. First200; excess800; high-rate base min(800-200,300,000-253,414)=600.
    // 600 x33%=198; (800-600) x29%=58; 200 x14.5%=29; credit285.
    // SK: 200 x10.5%=21; 800 x14.5%=116; credit137.
    const { result } = schedule(gave('100.00', {
      governments: '100.00', foreignUniversities: '100.00', unitedNationsAndForeignCharities: '100.00',
      ecologicalAndCultural: '600.00', ecologicalFeb2014To2015: '200.00',
    }), '300000.00');
    const blank = '. Any other line in this total is blank';
    const expected: readonly (readonly [FormId, string, string, string, string, readonly string[]])[] = [
      ['Schedule 9', '1', 'Donations made to registered charities, registered Canadian amateur athletic associations, registered journalism organizations and registered housing corporations resident in Canada set up only to provide low-cost housing for the aged', '$100.00', 'Eligible charities amount plus T4 box 46 donations; do not enter payroll donations twice', ['input:donations.charities']],
      ['Schedule 9', '32900', 'Donations made to the Government of Canada or a province or territory, registered municipalities in Canada, or registered municipal or public bodies performing functions of government in Canada', '$100.00', 'Eligible amount chosen for 2025', ['input:donations.governments']],
      ['Schedule 9', '33300', 'Donations made to registered universities outside Canada', '$100.00', 'Eligible amount chosen for 2025', ['input:donations.foreignUniversities']],
      ['Schedule 9', '33400', 'Donations made to the United Nations and its agencies, and registered foreign charities that have received a gift from the Government of Canada', '$100.00', 'Eligible amount chosen for 2025', ['input:donations.unitedNationsAndForeignCharities']],
      ['Schedule 9', '5', 'Total eligible amount of charitable donations', '$400.00', `$100.00 + $100.00 + $100.00 + $100.00${blank}`, ['Schedule 9:1', 'Schedule 9:32900', 'Schedule 9:33300', 'Schedule 9:33400']],
      ['Schedule 9', 'A', 'Enter your net income from line 23600 of your return.', '$300,000.00', 'T1 line 23600', ['T1:23600']],
      ['Schedule 9', '6', 'Line 6', '$225,000.00', '$300,000.00 times 75%', ['Schedule 9:A', 'federal:donationsNetIncomeLimitRate']],
      ['Schedule 9', '8', 'Line 6 plus line 7', '$225,000.00', 'Line 6; line 7 is blank because current-year capital-property gifts are not covered', ['Schedule 9:6']],
      ['Schedule 9', '9', 'Total charitable donations limit', '$225,000.00', 'Lesser of $300,000.00 and $225,000.00', ['Schedule 9:A', 'Schedule 9:8']],
      ['Schedule 9', '34000', 'Enter whichever is less: amount from line 5 or line 9.', '$400.00', 'Lesser of $400.00 and $225,000.00', ['Schedule 9:5', 'Schedule 9:9']],
      ['Schedule 9', '34200', 'Eligible amount of ecological gifts and cultural gifts (see Guide P113)', '$600.00', 'Eligible amount chosen for 2025', ['input:donations.ecologicalAndCultural']],
      ['Schedule 9', '12', 'Line 10 plus line 11', '$1,000.00', `$400.00 + $600.00${blank}`, ['Schedule 9:34000', 'Schedule 9:34200']],
      ['Schedule 9', '13', 'Enter whichever is less: amount from line 12 or $200.', '$200.00', 'Lesser of $1,000.00 and $200.00', ['Schedule 9:12', 'federal:donationsFirstBand']],
      ['Schedule 9', '14', 'Line 12 minus line 13', '$800.00', '$1,000.00 minus $200.00', ['Schedule 9:12', 'Schedule 9:13']],
      ['Schedule 9', '34210', 'Total ecological gifts made after February 10, 2014, and before 2016 included in the amount on line 11', '$200.00', 'Eligible amount chosen for 2025', ['input:donations.ecologicalFeb2014To2015']],
      ['Schedule 9', '16', 'Line 14 minus line 15 (if negative, enter "0")', '$600.00', '$800.00 minus $200.00, not below zero', ['Schedule 9:14', 'Schedule 9:34210']],
      ['Schedule 9', '17', 'Enter your taxable income from line 26000 of your return.', '$300,000.00', 'T1 line 26000', ['T1:26000']],
      ['Schedule 9', '18', 'Income threshold', '$253,414.00', '$253,414.00', ['federal:donationsHighIncomeThreshold']],
      ['Schedule 9', '19', 'Line 17 minus line 18 (if negative, enter "0")', '$46,586.00', '$300,000.00 minus $253,414.00, not below zero', ['Schedule 9:17', 'Schedule 9:18']],
      ['Schedule 9', 'E', 'Amount from line 14 of the previous page', '$800.00', 'Schedule 9 line 14', ['Schedule 9:14']],
      ['Schedule 9', 'F', 'Enter whichever is less: amount from line 16 or line 19.', '$600.00', 'Lesser of $600.00 and $46,586.00', ['Schedule 9:16', 'Schedule 9:19']],
      ['Schedule 9', '20', 'Line 20', '$198.00', '$600.00 times 33%', ['Schedule 9:F', 'federal:donationsHighRate']],
      ['Schedule 9', 'G', 'Amount E minus amount F', '$200.00', '$800.00 minus $600.00', ['Schedule 9:E', 'Schedule 9:F']],
      ['Schedule 9', '21', 'Line 21', '$58.00', '$200.00 times 29%', ['Schedule 9:G', 'federal:donationsMainRate']],
      ['Schedule 9', 'H', 'Amount from line 13 of the previous page', '$200.00', 'Schedule 9 line 13', ['Schedule 9:13']],
      ['Schedule 9', '22', 'Line 22', '$29.00', '$200.00 times 14.5%', ['Schedule 9:H', 'federal:donationsFirstRate']],
      ['Schedule 9', '23', 'Allowable donations for 2025', '$285.00', `$198.00 + $58.00 + $29.00${blank}`, ['Schedule 9:20', 'Schedule 9:21', 'Schedule 9:22']],
      ['T1', '34900', 'Donations and gifts (complete Schedule 9)', '$285.00', 'Schedule 9 line 23', ['Schedule 9:23']],
      ['SK428', '54', 'Amount from line 13 of your federal Schedule 9', '$21.00', '$200.00 times 10.5%', ['Schedule 9:13', 'saskatchewan:donationsFirstRate']],
      ['SK428', '55', 'Amount from line 14 of your federal Schedule 9', '$116.00', '$800.00 times 14.5%', ['Schedule 9:14', 'saskatchewan:donationsMainRate']],
      ['SK428', '58969', 'Line 54 plus line 55', '$137.00', `$21.00 + $116.00${blank}`, ['SK428:54', 'SK428:55']],
    ];
    expect(result.lines.slice(2).map(line => [line.ref.form, line.ref.line, line.label,
      line.value.kind === 'money' ? formatDollars(line.value.amount) : null, line.working, sources(line)])).toEqual(expected);
  });

  test('every wording branch for missing ordinary or ecological donations', () => {
    const onlyCultural = schedule(gave('0.00', { ecologicalAndCultural: '100.00' })).result;
    expect(row(onlyCultural, 'Schedule 9', '5')).toMatchObject({
      label: 'Total eligible amount of charitable donations', value: { kind: 'money', amount: 0 },
      working: 'Lines 1 to 4 are blank; only ecological or cultural gifts are claimed',
    });
    expect(sources(row(onlyCultural, 'Schedule 9', '5'))).toEqual(['input:donations.ecologicalAndCultural']);
    const ordinary = schedule(gave('100.00')).result;
    expect(row(ordinary, 'Schedule 9', '5')?.working).toBe('Line 1. Any other line in this total is blank');
    expect(sources(row(ordinary, 'Schedule 9', '5'))).toEqual(['Schedule 9:1']);
    expect(row(ordinary, 'Schedule 9', '12')?.working).toBe('Line 34000. Any other line in this total is blank');
    expect(sources(row(ordinary, 'Schedule 9', '12'))).toEqual(['Schedule 9:34000']);
    expect(row(ordinary, 'Schedule 9', '16')?.working).toBe('Line 14; line 15 is blank');
    expect(sources(row(ordinary, 'Schedule 9', '16'))).toEqual(['Schedule 9:14']);
    expect(['32900', '33300', '33400', '34200', '34210'].map(line => row(ordinary, 'Schedule 9', line))).toEqual(Array(5).fill(undefined));
    const onlyPayroll = schedule(null, '60000.00', '60000.00', [slip({ box46: '100.00' })]).result;
    expect(row(onlyPayroll, 'Schedule 9', '1')?.working).toBe('Eligible charities amount plus T4 box 46 donations; do not enter payroll donations twice');
    expect(sources(row(onlyPayroll, 'Schedule 9', '1'))).toEqual(['input:t4Slips[0].box46']);
  });

  test('the new top-up row and both changed totals name all their sources', () => {
    // Schedule 8 base CPP=2,796.75. T1 33800=(16,129+2,796.75+984+1,471)x14.5%=3,100.21.
    // Top-up row3=3,100.21+29=3,129.21 (below8,319.38); T1 35000=3,100.21+261+0=3,361.21.
    const { result } = estimate(gave('1000.00'));
    const top = 'Line 34990 worksheet';
    const l2 = row(result, '5000-D1', '2', top);
    expect([l2?.label, l2?.working, sources(l2)]).toEqual([
      'Amount from line 22 of your Schedule 9', 'Schedule 9 line 22', ['Schedule 9:22'],
    ]);
    const l3 = row(result, '5000-D1', '3', top);
    expect([l3?.label, l3?.working, sources(l3)]).toEqual([
      'Line 1 plus line 2', '$3,100.21 plus $29.00', [`5000-D1/${top}:1`, `5000-D1/${top}:2`],
    ]);
    const total = row(result, 'T1', '35000');
    expect([total?.label, total?.working, sources(total)]).toEqual([
      'Total federal non-refundable tax credits', '$3,100.21 plus $261.00 plus $0.00', ['T1:33800', 'T1:34900', 'T1:34990'],
    ]);
    expect(amount(result, 'T1', '35000')).toBe('$3,361.21');
  });
});
