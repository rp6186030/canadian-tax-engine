import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { add, cents, multiplyDivide, parseDollars, subtract, type Cents } from '../../engine/money';
import { applyRate, parseRate } from '../../engine/rate';
import { parseRateFile, type RateValue } from '../../engine/rate-file';

const FEDERAL_2025_PATH = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../data/2025/federal.json',
);

const rateFile = parseRateFile(JSON.parse(readFileSync(FEDERAL_2025_PATH, 'utf8')));

const EXPECTED_IDS = [
  'cppMonthlyProrationTable',
  'cppBasicExemption',
  'cppPerSlipMaxPensionableEarnings',
  'cppMaxContributoryEarnings',
  'cppBaseContributionSplitRate',
  'cppBaseRate',
  'cppMaxBaseContribution',
  'cppFirstAdditionalRate',
  'cppMaxFirstAdditionalContribution',
  'cppSecondAdditionalRate',
  'cppMaxSecondAdditionalContribution',
  'cppMaxEnhancedDeduction',
  'eiInsurableEarningsThreshold',
  'eiMaxInsurableEarnings',
  'eiRate',
  'eiMaxPremium',
  'eiOverpaymentThreshold',
  'rrspContributionPeriod1Start',
  'rrspContributionPeriod1End',
  'rrspContributionPeriod2Start',
  'rrspContributionPeriod2End',
  'federalTaxBrackets',
  'federalBasicPersonalAmountMax',
  'federalBasicPersonalAmountMin',
  'federalBasicPersonalAmountSupplement',
  'federalBasicPersonalAmountThreshold',
  'federalBasicPersonalAmountUpperThreshold',
  'federalBasicPersonalAmountPhaseOutSpan',
  'topUpTaxCreditThreshold',
  'topUpTaxCreditRate',
  'canadaEmploymentAmountMax',
  'federalNonRefundableCreditRate',
  'balanceOwingDueDate',
  'politicalCreditColumns',
  'politicalCreditMaximumAt',
  'politicalCreditMaximum',
] as const;

const SPECIFIC_2025_FORM_URLS = new Set<string>([
  'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf',
  'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf',
  'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf',
  'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf',
  'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf',
]);

function getValue(id: (typeof EXPECTED_IDS)[number]): RateValue {
  const entry = rateFile.values[id];
  if (entry === undefined) {
    throw new Error(`Missing rate value: ${id}`);
  }
  return entry;
}

function getAmount(id: (typeof EXPECTED_IDS)[number]): Cents {
  const entry = getValue(id);
  if (entry.kind !== 'amount') {
    throw new Error(`Expected ${id} to be kind "amount", got "${entry.kind}"`);
  }
  return entry.amount;
}

function getRate(id: (typeof EXPECTED_IDS)[number]) {
  const entry = getValue(id);
  if (entry.kind !== 'rate') {
    throw new Error(`Expected ${id} to be kind "rate", got "${entry.kind}"`);
  }
  return entry.rate;
}

function getDate(id: (typeof EXPECTED_IDS)[number]): string {
  const entry = getValue(id);
  if (entry.kind !== 'date') {
    throw new Error(`Expected ${id} to be kind "date", got "${entry.kind}"`);
  }
  return entry.date;
}

describe('data/2025/federal.json', () => {
  test('parses with parseRateFile, has year 2025 and federal jurisdiction, and contains exact expected IDs', () => {
    expect(rateFile.year).toBe(2025);
    expect(rateFile.jurisdiction).toBe('federal');
    expect(Object.keys(rateFile.values).sort()).toEqual([...EXPECTED_IDS].sort());
  });

  test('every source URL is a specific 2025 CRA form PDF, not a general landing page', () => {
    for (const [id, entry] of Object.entries(rateFile.values)) {
      expect(SPECIFIC_2025_FORM_URLS.has(entry.source.url), `${id}: ${entry.source.url}`).toBe(true);
      expect(entry.source.form).toContain('(25)');
    }
  });

  // 5000-D1 E (25) page 8, "Line 41000". Row 2 is the amount subtracted, row 4 the percentage, row 6 the amount added.
  test('political credit values match 5000-D1 E (25)', () => {
    const columns = rateFile.values['politicalCreditColumns'];
    expect(columns?.kind === 'brackets' && columns.brackets).toEqual([
      // column 1: $400 or less
      { over: parseDollars('0.00'), upTo: parseDollars('400.00'), rate: parseRate('75%'), constant: parseDollars('0.00') },
      // column 2: more than $400 but not more than $750
      { over: parseDollars('400.00'), upTo: parseDollars('750.00'), rate: parseRate('50%'), constant: parseDollars('300.00') },
      // column 3: more than $750
      { over: parseDollars('750.00'), upTo: null, rate: parseRate('33.33%'), constant: parseDollars('475.00') },
    ]);
    // Sentence above the columns: "or more" than $1,275, enter $650.
    expect(rateFile.values['politicalCreditMaximumAt']).toMatchObject({ amount: parseDollars('1275.00') });
    expect(rateFile.values['politicalCreditMaximum']).toMatchObject({ amount: parseDollars('650.00') });
  });

  test('Schedule 8 monthly proration table matches 5000-S8 E (25) page 3 (with project-decision row 0)', () => {
    const table = getValue('cppMonthlyProrationTable');
    expect(table.kind).toBe('monthTable');
    if (table.kind !== 'monthTable') return;

    expect(table.description).toContain('DECISIONS.md');
    expect(table.columns).toEqual([
      'maxPensionableEarnings',
      'maxSecondAdditionalEarnings',
      'additionalMaxPensionableEarnings',
      'maxBasicExemption',
    ]);

    const expectedRows: readonly (readonly [string, string, string, string])[] = [
      // Row 0: 0.00 in every column by Raj's project decision (DECISIONS.md); CRA prints no row 0.
      ['0.00', '0.00', '0.00', '0.00'],
      // 5000-S8 E (25) p. 3, Part 2, Monthly proration for 2025, months 1..12:
      ['5941.67', '825.00', '6766.67', '291.67'],
      ['11883.33', '1650.00', '13533.33', '583.33'],
      ['17825.00', '2475.00', '20300.00', '875.00'],
      ['23766.67', '3300.00', '27066.67', '1166.67'],
      ['29708.33', '4125.00', '33833.33', '1458.33'],
      ['35650.00', '4950.00', '40600.00', '1750.00'],
      ['41591.67', '5775.00', '47366.67', '2041.67'],
      ['47533.33', '6600.00', '54133.33', '2333.33'],
      ['53475.00', '7425.00', '60900.00', '2625.00'],
      ['59416.67', '8250.00', '67666.67', '2916.67'],
      ['65358.33', '9075.00', '74433.33', '3208.33'],
      ['71300.00', '9900.00', '81200.00', '3500.00'],
    ];

    expect(table.rows).toEqual(
      expectedRows.map(row => row.map(amount => parseDollars(amount))),
    );
  });

  test('Schedule 8 and T1 line 22215 CPP values match 5000-S8 E (25) and 5000-R E (25)', () => {
    // 5000-S8 E (25) p. 3, Part 2, line E
    expect(getAmount('cppBasicExemption')).toBe(parseDollars('3500.00'));
    // 5000-S8 E (25) p. 4, Part 3, line 1 (50339)
    expect(getAmount('cppPerSlipMaxPensionableEarnings')).toBe(parseDollars('81200.00'));
    // 5000-S8 E (25) p. 4, Part 3, line 7
    expect(getAmount('cppMaxContributoryEarnings')).toBe(parseDollars('67800.00'));
    // 5000-S8 E (25) p. 4, Part 3, line 9
    expect(getRate('cppBaseContributionSplitRate')).toEqual(parseRate('83.1933%'));
    // 5000-S8 E (25) p. 4, Part 3, line 11
    expect(getRate('cppBaseRate')).toEqual(parseRate('4.95%'));
    expect(getAmount('cppMaxBaseContribution')).toBe(parseDollars('3356.10'));
    // 5000-S8 E (25) p. 4, Part 3, line 12
    expect(getRate('cppFirstAdditionalRate')).toEqual(parseRate('1%'));
    expect(getAmount('cppMaxFirstAdditionalContribution')).toBe(parseDollars('678.00'));
    // 5000-S8 E (25) p. 4, Part 3, line 22
    expect(getRate('cppSecondAdditionalRate')).toEqual(parseRate('4%'));
    expect(getAmount('cppMaxSecondAdditionalContribution')).toBe(parseDollars('396.00'));
    // 5000-R E (25) p. 4, Step 3, line 22215 (row 48)
    expect(getAmount('cppMaxEnhancedDeduction')).toBe(parseDollars('1074.00'));
  });

  test('Form T2204 EI values match T2204 E (25) page 1', () => {
    // T2204 E (25) p. 1, line 7 and footnote (1)
    expect(getAmount('eiInsurableEarningsThreshold')).toBe(parseDollars('2000.00'));
    // T2204 E (25) p. 1, line 3
    expect(getAmount('eiMaxInsurableEarnings')).toBe(parseDollars('65700.00'));
    // T2204 E (25) p. 1, line 10
    expect(getRate('eiRate')).toEqual(parseRate('1.64%'));
    expect(getAmount('eiMaxPremium')).toBe(parseDollars('1077.48'));
    // T2204 E (25) p. 1, line 15
    expect(getAmount('eiOverpaymentThreshold')).toBe(parseDollars('1.00'));
  });

  test('Schedule 7 RRSP contribution window dates match 5000-S7 E (25) page 2', () => {
    // 5000-S7 E (25) p. 2, Part A, line 2
    expect(getDate('rrspContributionPeriod1Start')).toBe('2025-03-04');
    expect(getDate('rrspContributionPeriod1End')).toBe('2025-12-31');
    // 5000-S7 E (25) p. 2, Part A, line 3
    expect(getDate('rrspContributionPeriod2Start')).toBe('2026-01-01');
    expect(getDate('rrspContributionPeriod2End')).toBe('2026-03-02');
  });

  test('T1 federal tax brackets match 5000-R E (25) page 5, Step 5, Part A, lines 70 to 76', () => {
    const entry = getValue('federalTaxBrackets');
    expect(entry.kind).toBe('brackets');
    if (entry.kind !== 'brackets') return;

    expect(entry.brackets).toEqual([
      // 5000-R E (25) p. 5, Step 5, Part A, column 1
      {
        over: parseDollars('0.00'),
        upTo: parseDollars('57375.00'),
        rate: parseRate('14.5%'),
        constant: parseDollars('0.00'),
      },
      // 5000-R E (25) p. 5, Step 5, Part A, column 2
      {
        over: parseDollars('57375.00'),
        upTo: parseDollars('114750.00'),
        rate: parseRate('20.5%'),
        constant: parseDollars('8319.38'),
      },
      // 5000-R E (25) p. 5, Step 5, Part A, column 3
      {
        over: parseDollars('114750.00'),
        upTo: parseDollars('177882.00'),
        rate: parseRate('26%'),
        constant: parseDollars('20081.25'),
      },
      // 5000-R E (25) p. 5, Step 5, Part A, column 4
      {
        over: parseDollars('177882.00'),
        upTo: parseDollars('253414.00'),
        rate: parseRate('29%'),
        constant: parseDollars('36495.57'),
      },
      // 5000-R E (25) p. 5, Step 5, Part A, column 5
      {
        over: parseDollars('253414.00'),
        upTo: null,
        rate: parseRate('33%'),
        constant: parseDollars('58399.85'),
      },
    ]);
  });

  test('5000-D1 lines 30000 and 34990, T1 Part B credits, and Step 6 due date match official forms', () => {
    // 5000-D1 E (25) p. 3, Line 30000, intro and line 11
    expect(getAmount('federalBasicPersonalAmountMax')).toBe(parseDollars('16129.00'));
    // 5000-D1 E (25) p. 3, Line 30000, intro and line 1
    expect(getAmount('federalBasicPersonalAmountMin')).toBe(parseDollars('14538.00'));
    // 5000-D1 E (25) p. 3, Line 30000, lines 2 and 8
    expect(getAmount('federalBasicPersonalAmountSupplement')).toBe(parseDollars('1591.00'));
    // 5000-D1 E (25) p. 3, Line 30000, intro and line 4
    expect(getAmount('federalBasicPersonalAmountThreshold')).toBe(parseDollars('177882.00'));
    // 5000-D1 E (25) p. 3, Line 30000, intro
    expect(getAmount('federalBasicPersonalAmountUpperThreshold')).toBe(parseDollars('253414.00'));
    // 5000-D1 E (25) p. 3, Line 30000, line 6
    expect(getAmount('federalBasicPersonalAmountPhaseOutSpan')).toBe(parseDollars('75532.00'));
    // 5000-D1 E (25) p. 7, Line 34990, line 4
    expect(getAmount('topUpTaxCreditThreshold')).toBe(parseDollars('8319.38'));
    // 5000-D1 E (25) p. 7, Line 34990, line 6
    expect(getRate('topUpTaxCreditRate')).toEqual(parseRate('3.45%'));
    // 5000-R E (25) p. 6, Step 5, Part B, line 31260 (row 92)
    expect(getAmount('canadaEmploymentAmountMax')).toBe(parseDollars('1471.00'));
    // 5000-R E (25) p. 6, Step 5, Part B, line 114
    expect(getRate('federalNonRefundableCreditRate')).toEqual(parseRate('14.5%'));
    // 5000-R E (25) p. 8, Step 6, line 48500
    expect(getDate('balanceOwingDueDate')).toBe('2026-04-30');
  });

  test('internal consistency supported by the forms (including documented $0.01 bracket 3 rounding difference)', () => {
    // Federal tax brackets: exact cumulative unrounded tax rounded half-up once matches all 5 printed constants.
    const bracketsEntry = getValue('federalTaxBrackets');
    expect(bracketsEntry.kind).toBe('brackets');
    if (bracketsEntry.kind !== 'brackets') return;
    const brackets = bracketsEntry.brackets;

    // Exact unrounded cumulative tax in 1/1000ths of a cent (all federal rates have at most 1 decimal place -> denominator <= 1000).
    let cumulativeThousandthsOfCent = 0n;
    for (let i = 0; i < brackets.length; i += 1) {
      const bracket = brackets[i];
      if (bracket === undefined) throw new Error('Missing bracket');
      const exactRounded = Number(
        cumulativeThousandthsOfCent / 1000n
          + (2n * (cumulativeThousandthsOfCent % 1000n) >= 1000n ? 1n : 0n),
      );
      expect(bracket.constant).toBe(cents(exactRounded));

      if (bracket.upTo !== null) {
        const width = BigInt(subtract(bracket.upTo, bracket.over));
        cumulativeThousandthsOfCent += (width * bracket.rate.numerator * 1000n) / bracket.rate.denominator;
      }
    }

    // Step-by-step rounded check (previous printed constant + applyRate(width, rate)):
    // Columns 2, 4, and 5 reconcile exactly; column 3 ($20,081.25 printed) is $0.01 less than
    // $8,319.38 + round_half_up($57,375.00 * 20.5% = $11,761.88) = $20,081.26 because both halves are .005.
    const [b0, b1, b2, b3, b4] = brackets;
    if (
      b0 === undefined || b1 === undefined || b2 === undefined || b3 === undefined || b4 === undefined
      || b0.upTo === null || b1.upTo === null || b2.upTo === null || b3.upTo === null
    ) {
      throw new Error('Expected 5 federal brackets with upper bounds on brackets 0..3');
    }

    const stepConstant1 = add(b0.constant, applyRate(subtract(b0.upTo, b0.over), b0.rate));
    expect(stepConstant1).toBe(b1.constant);

    const stepConstant2 = add(b1.constant, applyRate(subtract(b1.upTo, b1.over), b1.rate));
    expect(subtract(stepConstant2, b2.constant)).toBe(parseDollars('0.01'));

    const stepConstant3 = add(b2.constant, applyRate(subtract(b2.upTo, b2.over), b2.rate));
    expect(stepConstant3).toBe(b3.constant);

    const stepConstant4 = add(b3.constant, applyRate(subtract(b3.upTo, b3.over), b3.rate));
    expect(stepConstant4).toBe(b4.constant);

    // Schedule 8 monthly table and caps
    const table = getValue('cppMonthlyProrationTable');
    expect(table.kind).toBe('monthTable');
    if (table.kind !== 'monthTable') return;

    const row12 = table.rows[12];
    if (row12 === undefined) throw new Error('Missing month 12 row');
    const [ympe, maxCpp2Earnings, yampe, basicExemption] = row12;
    if (
      ympe === undefined || maxCpp2Earnings === undefined
      || yampe === undefined || basicExemption === undefined
    ) {
      throw new Error('Incomplete month 12 row');
    }

    expect(add(ympe, maxCpp2Earnings)).toBe(yampe);
    expect(yampe).toBe(getAmount('cppPerSlipMaxPensionableEarnings'));
    expect(basicExemption).toBe(getAmount('cppBasicExemption'));
    expect(subtract(ympe, basicExemption)).toBe(getAmount('cppMaxContributoryEarnings'));

    for (let m = 1; m <= 12; m += 1) {
      const row = table.rows[m];
      if (row === undefined) throw new Error(`Missing month ${m} row`);
      const [colB, colC, colD, colE] = row;
      if (colB === undefined || colC === undefined || colD === undefined || colE === undefined) {
        throw new Error(`Incomplete month ${m} row`);
      }
      expect(add(colB, colC)).toBe(colD);
      expect(colB).toBe(multiplyDivide(ympe, cents(m), cents(12)));
      expect(colC).toBe(multiplyDivide(maxCpp2Earnings, cents(m), cents(12)));
      expect(colD).toBe(multiplyDivide(yampe, cents(m), cents(12)));
      expect(colE).toBe(multiplyDivide(basicExemption, cents(m), cents(12)));
    }

    const maxContributory = getAmount('cppMaxContributoryEarnings');
    expect(applyRate(maxContributory, getRate('cppBaseRate'))).toBe(getAmount('cppMaxBaseContribution'));
    expect(applyRate(maxContributory, getRate('cppFirstAdditionalRate'))).toBe(
      getAmount('cppMaxFirstAdditionalContribution'),
    );
    expect(applyRate(maxCpp2Earnings, getRate('cppSecondAdditionalRate'))).toBe(
      getAmount('cppMaxSecondAdditionalContribution'),
    );
    expect(
      add(getAmount('cppMaxFirstAdditionalContribution'), getAmount('cppMaxSecondAdditionalContribution')),
    ).toBe(getAmount('cppMaxEnhancedDeduction'));

    // T2204 EI cap
    expect(applyRate(getAmount('eiMaxInsurableEarnings'), getRate('eiRate'))).toBe(
      getAmount('eiMaxPremium'),
    );

    // 5000-D1 Line 30000 (BPA)
    expect(
      add(getAmount('federalBasicPersonalAmountMin'), getAmount('federalBasicPersonalAmountSupplement')),
    ).toBe(getAmount('federalBasicPersonalAmountMax'));
    expect(
      subtract(
        getAmount('federalBasicPersonalAmountUpperThreshold'),
        getAmount('federalBasicPersonalAmountThreshold'),
      ),
    ).toBe(getAmount('federalBasicPersonalAmountPhaseOutSpan'));
    expect(getAmount('federalBasicPersonalAmountThreshold')).toBe(b2.upTo);
    expect(getAmount('federalBasicPersonalAmountUpperThreshold')).toBe(b3.upTo);

    // 5000-D1 Line 34990 and T1 Part B credit rate
    expect(getAmount('topUpTaxCreditThreshold')).toBe(b1.constant);
    expect(getRate('federalNonRefundableCreditRate')).toEqual(b0.rate);
  });
});
