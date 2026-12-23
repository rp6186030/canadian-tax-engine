import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { add, cents, parseDollars, subtract } from '../../engine/money';
import { applyRate, parseRate } from '../../engine/rate';
import { parseRateFile } from '../../engine/rate-file';

const RATE_FILE_PATH = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../data/2025/saskatchewan.json',
);

const FORM_SK428_2025_URL =
  'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf';

function loadSaskatchewan2025() {
  const raw = readFileSync(RATE_FILE_PATH, 'utf8');
  return parseRateFile(JSON.parse(raw));
}

describe('data/2025/saskatchewan.json', () => {
  test('parses with parseRateFile, has year 2025, jurisdiction saskatchewan, and exact value IDs', () => {
    const rateFile = loadSaskatchewan2025();

    expect(rateFile.year).toBe(2025);
    expect(rateFile.jurisdiction).toBe('saskatchewan');
    expect(Object.keys(rateFile.values).sort()).toEqual([
      'basicPersonalAmount',
      'nonRefundableTaxCreditRate',
      'politicalCreditColumns',
      'politicalCreditMaximum',
      'politicalCreditMaximumAt',
      'taxBrackets',
    ]);
  });

  test('matches every 2025 Form SK428 (5008-C E (25)) value typed from the form', () => {
    const rateFile = loadSaskatchewan2025();

    const taxBrackets = rateFile.values['taxBrackets'];
    expect(taxBrackets?.kind).toBe('brackets');
    if (taxBrackets?.kind === 'brackets') {
      expect(taxBrackets.brackets).toEqual([
        {
          // Form SK428 (5008-C E (25)), Page 1 of 3, Part A, column 1 (lines 2–8): $53,463 or less
          over: parseDollars('0.00'),
          upTo: parseDollars('53463.00'),
          rate: parseRate('10.5%'),
          constant: parseDollars('0.00'),
        },
        {
          // Form SK428 (5008-C E (25)), Page 1 of 3, Part A, column 2 (lines 2–8): over $53,463 to $152,750
          over: parseDollars('53463.00'),
          upTo: parseDollars('152750.00'),
          rate: parseRate('12.5%'),
          constant: parseDollars('5613.62'),
        },
        {
          // Form SK428 (5008-C E (25)), Page 1 of 3, Part A, column 3 (lines 2–8): over $152,750
          over: parseDollars('152750.00'),
          upTo: null,
          rate: parseRate('14.5%'),
          constant: parseDollars('18024.49'),
        },
      ]);
    }

    const basicPersonalAmount = rateFile.values['basicPersonalAmount'];
    expect(basicPersonalAmount?.kind).toBe('amount');
    if (basicPersonalAmount?.kind === 'amount') {
      // Form SK428 (5008-C E (25)), Page 1 of 3, Part B, line 9 (58040): Claim $19,491
      expect(basicPersonalAmount.amount).toBe(parseDollars('19491.00'));
    }

    const nonRefundableTaxCreditRate = rateFile.values['nonRefundableTaxCreditRate'];
    expect(nonRefundableTaxCreditRate?.kind).toBe('rate');
    if (nonRefundableTaxCreditRate?.kind === 'rate') {
      // Form SK428 (5008-C E (25)), Page 2 of 3, Part B, line 52: 10.5%
      expect(nonRefundableTaxCreditRate.rate).toEqual(parseRate('10.5%'));
    }
  });

  // 5008-D E (25) page 3, "Line 73". Row 2 is the amount subtracted, row 4 the percentage, row 6 the amount added.
  test('political credit values match 5008-D E (25)', () => {
    const columns = loadSaskatchewan2025().values['politicalCreditColumns'];
    expect(columns?.kind === 'brackets' && columns.brackets).toEqual([
      // column 1: $400 or less
      { over: parseDollars('0.00'), upTo: parseDollars('400.00'), rate: parseRate('75%'), constant: parseDollars('0.00') },
      // column 2: more than $400 but not more than $750
      { over: parseDollars('400.00'), upTo: parseDollars('750.00'), rate: parseRate('50%'), constant: parseDollars('300.00') },
      // column 3: more than $750
      { over: parseDollars('750.00'), upTo: null, rate: parseRate('33.33%'), constant: parseDollars('475.00') },
    ]);
    // Sentence above the columns: "more than" $1,275, enter $650.
    expect(loadSaskatchewan2025().values['politicalCreditMaximumAt']).toMatchObject({ amount: parseDollars('1275.00') });
    expect(loadSaskatchewan2025().values['politicalCreditMaximum']).toMatchObject({ amount: parseDollars('650.00') });
  });

  test('every source points to a specific 2025 form page, not a general landing page', () => {
    const rateFile = loadSaskatchewan2025();

    for (const [id, entry] of Object.entries(rateFile.values)) {
      const url = new URL(entry.source.url);
      if (id.startsWith('politicalCredit')) {
        // The political credit is on Worksheet SK428, not on the form itself.
        expect(entry.source.url).toBe('https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf');
        expect(entry.source.form).toBe('5008-D E (25)');
        expect(entry.source.location).toMatch(/^Page 3, Line 73, /);
        continue;
      }
      expect(entry.source.url).toBe(FORM_SK428_2025_URL);
      expect(url.pathname).toMatch(/\/5008-c-25e\.pdf$/);
      expect(url.pathname).not.toMatch(/\/(?:saskatchewan|5008-c)\.html$/);
      expect(entry.source.form).toBe('5008-C E (25)');
      expect(entry.source.location).toMatch(/Page [123] of 3, Part [ABC], line/);
    }
  });

  test('checks internal consistency of Form SK428 brackets and credit rate', () => {
    const rateFile = loadSaskatchewan2025();
    const taxBrackets = rateFile.values['taxBrackets'];
    const creditRate = rateFile.values['nonRefundableTaxCreditRate'];

    expect(taxBrackets?.kind).toBe('brackets');
    expect(creditRate?.kind).toBe('rate');
    if (taxBrackets?.kind !== 'brackets' || creditRate?.kind !== 'rate') return;

    const [b0, b1, b2] = taxBrackets.brackets;
    expect(b0).toBeDefined();
    expect(b1).toBeDefined();
    expect(b2).toBeDefined();
    if (!b0 || !b1 || !b2 || b0.upTo === null || b1.upTo === null) return;

    // Part B line 52 non-refundable credit rate equals Part A lowest bracket rate (10.5%).
    expect(creditRate.rate).toEqual(b0.rate);

    // Bracket 1 printed constant ($5,613.62) reconciles with prev constant + applyRate(width, rate):
    // $0.00 + round_half_up($53,463.00 * 10.5% = $5,613.615) = $5,613.62.
    const computedB1Constant = add(b0.constant, applyRate(subtract(b0.upTo, b0.over), b0.rate));
    expect(computedB1Constant).toBe(b1.constant);

    // Bracket 2 printed constant ($18,024.49) does NOT equal rounded-step sum:
    // $5,613.62 + round_half_up($99,287.00 * 12.5% = $12,410.875 -> $12,410.88) = $18,024.50 (+$0.01).
    // CRA prints the exact unrounded cumulative sum ($5,613.615 + $12,410.875 = $18,024.49);
    // the printed constant stays verbatim.
    const roundedStepB2Constant = add(b1.constant, applyRate(subtract(b1.upTo, b1.over), b1.rate));
    expect(subtract(roundedStepB2Constant, b2.constant)).toBe(cents(1));

    // Verify exact unrounded cumulative sum in thousandths of a cent equals $18,024.49 exactly:
    // (5346300 * 105 + 9928700 * 125) / 1000 = 1802449000 / 1000 = 1802449 cents.
    const b0Width = BigInt(subtract(b0.upTo, b0.over));
    const b1Width = BigInt(subtract(b1.upTo, b1.over));
    expect(b0.rate.denominator).toBe(1000n);
    expect(b1.rate.denominator).toBe(1000n);
    const exactNumerator = b0Width * b0.rate.numerator + b1Width * b1.rate.numerator;
    expect(exactNumerator % 1000n).toBe(0n);
    expect(cents(Number(exactNumerator / 1000n))).toBe(b2.constant);
  });
});
