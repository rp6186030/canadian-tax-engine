import { describe, expect, test } from 'vitest';
import { cents } from '../../engine/money';
import { parseRate } from '../../engine/rate';
import { parseRateFile } from '../../engine/rate-file';

describe('grossUpRate has a separate field and a bounded opt-in', () => {
  const file = (value: Record<string, unknown>) => validRateFile({ values: {
    gross: { description: 'Invented gross-up', source: validSource(), ...value },
  } });
  test.each(['100%', '115%', '138%', '200%'])('accepts %s exactly', grossUpRate => {
    const parsed = parseRateFile(file({ kind: 'grossUpRate', grossUpRate }));
    expect(parsed.values['gross']).toMatchObject({ kind: 'grossUpRate', grossUpRate: parseRate(grossUpRate, { kind: 'grossUpRate' }) });
  });
  test.each(['99.99%', '200.01%', 138, null, undefined, '-138%', 'private-value'])('rejects %s', grossUpRate => {
    expect(() => parseRateFile(file({ kind: 'grossUpRate', grossUpRate }))).toThrow('values.gross.grossUpRate');
  });
  test('requires its own field, not the ordinary rate field', () => {
    expect(() => parseRateFile(file({ kind: 'grossUpRate', rate: '138%' }))).toThrow('grossUpRate: missing required key');
    expect(() => parseRateFile(file({ kind: 'rate', grossUpRate: '138%' }))).toThrow('rate: missing required key');
  });
  test('ordinary rates and brackets still refuse 100.01%', () => {
    expect(() => parseRateFile(file({ kind: 'rate', rate: '100.01%' }))).toThrow('between 0% and 100%');
    expect(() => parseRateFile(file({ kind: 'brackets', brackets: [{ over: '0.00', upTo: null, rate: '100.01%', constant: '0.00' }] })))
      .toThrow('between 0% and 100%');
  });
});

function validSource(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    url: 'https://www.canada.ca/en/example-form-only',
    form: 'FORM-EXAMPLE',
    location: 'Page 1, line 10',
    dateChecked: '2026-12-22',
    ...overrides,
  };
}

function validMonthRows(columnCount = 2): Record<string, unknown>[] {
  return Array.from({ length: 13 }, (_, months) => ({
    months,
    amounts: Array.from({ length: columnCount }, (__, col) => `${months * (col + 1)}.00`),
  }));
}

function validRateFile(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    year: 2099,
    jurisdiction: 'federal',
    values: {
      exampleAmount: {
        kind: 'amount',
        description: 'Invented sample credit amount',
        source: validSource(),
        amount: '1234.50',
      },
      exampleRate: {
        kind: 'rate',
        description: 'Invented sample rate',
        source: validSource({ url: 'https://www.saskatchewan.ca/example-tax-page' }),
        rate: '12.5%',
      },
      exampleDate: {
        kind: 'date',
        description: 'Invented sample deadline',
        source: validSource(),
        date: '2099-04-30',
      },
      exampleBrackets: {
        kind: 'brackets',
        description: 'Invented sample tax brackets',
        source: validSource(),
        brackets: [
          { over: '0.00', upTo: '10000.00', rate: '10%', constant: '0.00' },
          { over: '10000.00', upTo: '25000.00', rate: '20%', constant: '999.99' },
          { over: '25000.00', upTo: null, rate: '30%', constant: '4000.01' },
        ],
      },
      exampleTable: {
        kind: 'monthTable',
        description: 'Invented sample monthly table',
        source: validSource(),
        columns: ['colA', 'colB'],
        rows: validMonthRows(2),
      },
    },
    ...overrides,
  };
}

function captureError(input: unknown): string {
  try {
    parseRateFile(input);
  } catch (err) {
    if (err instanceof Error) return err.message;
    throw err;
  }
  throw new Error('Expected parseRateFile to throw');
}

describe('parseRateFile valid inputs', () => {
  test('parses all five kinds and preserves printed bracket constants without cross-checking', () => {
    const parsed = parseRateFile(validRateFile());
    expect(parsed.year).toBe(2099);
    expect(parsed.jurisdiction).toBe('federal');

    expect(parsed.values['exampleAmount']).toEqual({
      kind: 'amount',
      description: 'Invented sample credit amount',
      source: validSource(),
      amount: cents(123_450),
    });
    expect(parsed.values['exampleRate']).toEqual({
      kind: 'rate',
      description: 'Invented sample rate',
      source: validSource({ url: 'https://www.saskatchewan.ca/example-tax-page' }),
      rate: parseRate('12.5%'),
    });
    expect(parsed.values['exampleDate']).toEqual({
      kind: 'date',
      description: 'Invented sample deadline',
      source: validSource(),
      date: '2099-04-30',
    });
    // Constants 999.99 and 4000.01 intentionally differ from naive sums to prove no cross-check.
    expect(parsed.values['exampleBrackets']).toEqual({
      kind: 'brackets',
      description: 'Invented sample tax brackets',
      source: validSource(),
      brackets: [
        { over: cents(0), upTo: cents(1_000_000), rate: parseRate('10%'), constant: cents(0) },
        { over: cents(1_000_000), upTo: cents(2_500_000), rate: parseRate('20%'), constant: cents(99_999) },
        { over: cents(2_500_000), upTo: null, rate: parseRate('30%'), constant: cents(400_001) },
      ],
    });
    expect(parsed.values['exampleTable']).toEqual({
      kind: 'monthTable',
      description: 'Invented sample monthly table',
      source: validSource(),
      columns: ['colA', 'colB'],
      rows: Array.from({ length: 13 }, (_, m) => [cents(m * 100), cents(m * 200)]),
    });
  });

  test('accepts saskatchewan jurisdiction, single flat bracket, and leap-day dates', () => {
    const parsed = parseRateFile({
      year: 2024,
      jurisdiction: 'saskatchewan',
      values: {
        flat: {
          kind: 'brackets',
          description: 'Single flat bracket',
          source: validSource({ url: 'https://saskatchewan.ca/page', dateChecked: '2024-02-29' }),
          brackets: [{ over: '0.00', upTo: null, rate: '15%', constant: '0.00' }],
        },
        leap: {
          kind: 'date',
          description: 'Century leap day',
          source: validSource({ url: 'https://canada.ca:443/en?tab=1#top', dateChecked: '2000-02-29' }),
          date: '2024-02-29',
        },
      },
    });
    expect(parsed.jurisdiction).toBe('saskatchewan');
    expect(parsed.values['leap']?.kind).toBe('date');
  });
});

describe('parseRateFile top-level and structural validation', () => {
  test.each([null, undefined, 'text', 42, []])('rejects non-object root %j', input => {
    expect(captureError(input)).toContain('root:');
  });

  test('collects multiple problems across the entire file in one error', () => {
    const message = captureError({
      year: 2025.5,
      jurisdiction: 'ontario',
      extraTop: true,
      values: {
        badAmount: {
          kind: 'amount',
          description: '   ',
          source: {
            url: 'http://evilcanada.ca/page',
            form: '',
            location: '',
            dateChecked: '2025-02-30',
            extraSource: 1,
          },
          amount: 1234.5,
          extraValue: 2,
        },
        badRate: {
          kind: 'rate',
          description: 'Numeric rate',
          source: validSource(),
          rate: 14.5,
        },
      },
    });

    expect(message).toContain('year:');
    expect(message).toContain('jurisdiction:');
    expect(message).toContain('extraTop: unknown key');
    expect(message).toContain('values.badAmount.description:');
    expect(message).toContain('values.badAmount.source.url:');
    expect(message).toContain('values.badAmount.source.form:');
    expect(message).toContain('values.badAmount.source.location:');
    expect(message).toContain('values.badAmount.source.dateChecked:');
    expect(message).toContain('values.badAmount.source.extraSource: unknown key');
    expect(message).toContain('values.badAmount.amount:');
    expect(message).toContain('values.badAmount.extraValue: unknown key');
    expect(message).toContain('values.badRate.rate:');
  });

  test('rejects missing top-level keys and empty values', () => {
    const missingMsg = captureError({});
    expect(missingMsg).toContain('year: missing required key');
    expect(missingMsg).toContain('jurisdiction: missing required key');
    expect(missingMsg).toContain('values: missing required key');

    const emptyValuesMsg = captureError({ year: 2099, jurisdiction: 'federal', values: {} });
    expect(emptyValuesMsg).toContain('values:');
  });

  test.each(['2099', 2099.1, NaN, Infinity, 0, -2099, 999, 10000])(
    'rejects invalid year %j', year => {
      expect(captureError(validRateFile({ year }))).toContain('year:');
    },
  );

  test('rejects unknown kind and missing common fields', () => {
    const msg = captureError({
      year: 2099,
      jurisdiction: 'federal',
      values: {
        badKind: { kind: 'unknownFactor', amount: '10.00' },
        noKind: { description: 'Missing kind', source: validSource() },
      },
    });
    expect(msg).toContain('values.badKind.kind:');
    expect(msg).toContain('values.badKind.description: missing required key');
    expect(msg).toContain('values.badKind.source: missing required key');
    expect(msg).toContain('values.noKind.kind: missing required key');
  });

  test('rejects invalid value ids including spaces, pipe, line break, __proto__, and empty id', () => {
    const entry = {
      kind: 'amount',
      description: 'Valid payload under invalid id',
      source: validSource(),
      amount: '1.00',
    };
    const rawFromJson = JSON.parse(
      JSON.stringify({
        year: 2099,
        jurisdiction: 'federal',
        values: {
          '': entry,
          'bad id': entry,
          'bad|id': entry,
          'bad\nid': entry,
          '1startsWithDigit': entry,
          'has_underscore': entry,
        },
      }).replace('"values":{', '"values":{"__proto__":' + JSON.stringify(entry) + ','),
    ) as unknown;

    const msg = captureError(rawFromJson);
    expect(msg).toContain('values[""]: value id must match ^[A-Za-z][A-Za-z0-9]*$');
    expect(msg).toContain('values["bad id"]: value id must match ^[A-Za-z][A-Za-z0-9]*$');
    expect(msg).toContain('values["bad|id"]: value id must match ^[A-Za-z][A-Za-z0-9]*$');
    expect(msg).toContain('values["bad\\nid"]: value id must match ^[A-Za-z][A-Za-z0-9]*$');
    expect(msg).toContain('values.__proto__: value id must match ^[A-Za-z][A-Za-z0-9]*$');
    expect(msg).toContain('values.1startsWithDigit: value id must match ^[A-Za-z][A-Za-z0-9]*$');
    expect(msg).toContain('values.has_underscore: value id must match ^[A-Za-z][A-Za-z0-9]*$');
  });

  test('rejects money/rate format errors delegated to parseDollars and parseRate', () => {
    const msg = captureError({
      year: 2099,
      jurisdiction: 'federal',
      values: {
        a: { kind: 'amount', description: 'd', source: validSource(), amount: '$1,000.00' },
        b: { kind: 'rate', description: 'd', source: validSource(), rate: '105%' },
      },
    });
    expect(msg).toContain('values.a.amount:');
    expect(msg).toContain('values.b.rate:');
  });

  test('rejects negative money in amount, brackets (over, upTo, constant), and monthTable', () => {
    const rowsWithNegative = validMonthRows(2);
    rowsWithNegative[3] = { months: 3, amounts: ['10.00', '-0.01'] };
    rowsWithNegative[4] = { months: 4, amounts: ['-0.00', '20.00'] };

    const msg = captureError({
      year: 2099,
      jurisdiction: 'federal',
      values: {
        negAmount: {
          kind: 'amount',
          description: 'Negative amount',
          source: validSource(),
          amount: '-1.00',
        },
        negZeroAmount: {
          kind: 'amount',
          description: 'Negative zero amount',
          source: validSource(),
          amount: '-0.00',
        },
        negBrackets: {
          kind: 'brackets',
          description: 'Brackets with negative money fields',
          source: validSource(),
          brackets: [
            { over: '-10.00', upTo: '-5.00', rate: '10%', constant: '-1.00' },
            { over: '-5.00', upTo: null, rate: '20%', constant: '-0.01' },
          ],
        },
        negTable: {
          kind: 'monthTable',
          description: 'Month table with negative entries',
          source: validSource(),
          columns: ['colA', 'colB'],
          rows: rowsWithNegative,
        },
      },
    });

    expect(msg).toContain('values.negAmount.amount: must be zero or positive');
    expect(msg).toContain('values.negZeroAmount.amount: must be zero or positive');
    expect(msg).toContain('values.negBrackets.brackets[0].over: must be zero or positive');
    expect(msg).toContain('values.negBrackets.brackets[0].upTo: must be zero or positive');
    expect(msg).toContain('values.negBrackets.brackets[0].constant: must be zero or positive');
    expect(msg).toContain('values.negBrackets.brackets[1].over: must be zero or positive');
    expect(msg).toContain('values.negBrackets.brackets[1].constant: must be zero or positive');
    expect(msg).toContain('values.negTable.rows[3].amounts[1]: must be zero or positive');
    expect(msg).toContain('values.negTable.rows[4].amounts[0]: must be zero or positive');
  });
});

describe('parseRateFile URL validation', () => {
  test.each([
    'https://canada.ca',
    'https://canada.ca/en/revenue-agency.html',
    'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf',
    'https://apps.sub.canada.ca/path?a=1&b=2#frag',
    'https://saskatchewan.ca/residents/taxes',
    'https://www.saskatchewan.ca/residents',
    'https://publications.saskatchewan.ca/api/v1/products/123',
    'https://WWW.CANADA.CA/en',
    'HTTPS://www.canada.ca/en',
    'https://www.canada.ca:443/en',
    'https://www.canada.ca/en/page:1?ref=https://example.com#section',
  ])('accepts official URL %s', url => {
    const parsed = parseRateFile({
      year: 2099,
      jurisdiction: 'federal',
      values: {
        item: { kind: 'amount', description: 'Test', source: validSource({ url }), amount: '1.00' },
      },
    });
    expect(parsed.values['item']?.source.url).toBe(url);
    const std = new URL(url);
    expect(std.protocol).toBe('https:');
    expect(std.username).toBe('');
    expect(std.password).toBe('');
    expect(
      std.hostname === 'canada.ca'
      || std.hostname.endsWith('.canada.ca')
      || std.hostname === 'saskatchewan.ca'
      || std.hostname.endsWith('.saskatchewan.ca'),
    ).toBe(true);
  });

  test.each([
    '',
    'http://www.canada.ca/en',
    'ftp://www.canada.ca/en',
    'javascript:alert(1)',
    'https://',
    'https:///www.canada.ca/en',
    'https://evilcanada.ca/en',
    'https://evilsaskatchewan.ca/en',
    'https://canada.ca.evil.com/en',
    'https://saskatchewan.ca.evil.com/en',
    'https://user@www.canada.ca/en',
    'https://user:pass@www.canada.ca/en',
    'https://canada.ca@evil.com/en',
    'https://canada.ca:443@evil.com/en',
    'https://evil.com/@canada.ca',
    'https://evil.com?@canada.ca',
    'https://evil.com#@canada.ca',
    'https://@www.canada.ca/en',
    'https://www.canada.ca\\@evil.com/en',
    'https://evil.com\\www.canada.ca/en',
    'https://www.canada.ca/path with spaces',
    ' https://www.canada.ca/en',
    'https://www.canada.ca/en\n',
    'https://.canada.ca/en',
    'https://canada.ca./en',
    'https://www..canada.ca/en',
    'https://-www.canada.ca/en',
    'https://www.canada.ca:/en',
    'https://www.canada.ca:0/en',
    'https://www.canada.ca:65536/en',
    'https://www.canada.ca:abc/en',
    'https://canada.ca%2f.evil.com/en',
    'https://c\u0430nada.ca/en', // Cyrillic 'а' homoglyph
  ])('rejects untrusted or malformed URL %j', url => {
    const msg = captureError({
      year: 2099,
      jurisdiction: 'federal',
      values: {
        item: { kind: 'amount', description: 'Test', source: validSource({ url }), amount: '1.00' },
      },
    });
    expect(msg).toContain('values.item.source.url:');
  });
});

describe('parseRateFile calendar date validation', () => {
  test.each([
    '2025-02-29', // non-leap year
    '2025-02-30',
    '2100-02-29', // century non-leap year
    '2025-04-31',
    '2025-00-10',
    '2025-13-01',
    '2025-01-00',
    '0000-01-01',
    '2025-2-01',
    '2025/02/01',
    '2025-02-01T00:00:00Z',
    ' 2025-02-01',
    '',
  ])('rejects invalid date %j in both date and dateChecked', badDate => {
    const msg = captureError({
      year: 2099,
      jurisdiction: 'federal',
      values: {
        deadline: {
          kind: 'date',
          description: 'Deadline',
          source: validSource({ dateChecked: badDate }),
          date: badDate,
        },
      },
    });
    expect(msg).toContain('values.deadline.source.dateChecked:');
    expect(msg).toContain('values.deadline.date:');
  });
});

describe('parseRateFile brackets validation', () => {
  test('rejects empty brackets', () => {
    const msg = captureError({
      year: 2099,
      jurisdiction: 'federal',
      values: {
        tax: { kind: 'brackets', description: 'Tax', source: validSource(), brackets: [] },
      },
    });
    expect(msg).toContain('values.tax.brackets:');
  });

  test('rejects non-zero start, non-increasing bounds, gaps, premature null, and non-null end', () => {
    const msg = captureError({
      year: 2099,
      jurisdiction: 'federal',
      values: {
        tax: {
          kind: 'brackets',
          description: 'Broken brackets',
          source: validSource(),
          brackets: [
            { over: '100.00', upTo: '100.00', rate: '10%', constant: '0.00', extra: 1 },
            { over: '150.00', upTo: null, rate: '20%', constant: '5.00' },
            { over: '150.00', upTo: '300.00', rate: '30%', constant: '10.00' },
          ],
        },
      },
    });
    expect(msg).toContain('values.tax.brackets[0].extra: unknown key');
    expect(msg).toContain('values.tax.brackets[0].over: first bracket must start at 0.00');
    expect(msg).toContain('values.tax.brackets[0].upTo: must be greater than over');
    expect(msg).toContain('values.tax.brackets[1].over: must equal previous bracket upTo');
    expect(msg).toContain('values.tax.brackets[1].upTo: only the last bracket may have upTo null');
    expect(msg).toContain('values.tax.brackets[2].upTo: last bracket must have upTo null');
  });

  test('rejects overlapping brackets and numeric money/rate fields inside brackets', () => {
    const msg = captureError({
      year: 2099,
      jurisdiction: 'federal',
      values: {
        tax: {
          kind: 'brackets',
          description: 'Overlap',
          source: validSource(),
          brackets: [
            { over: '0.00', upTo: '1000.00', rate: '10%', constant: '0.00' },
            { over: '999.99', upTo: null, rate: 20, constant: 100 },
          ],
        },
      },
    });
    expect(msg).toContain('values.tax.brackets[1].over: must equal previous bracket upTo');
    expect(msg).toContain('values.tax.brackets[1].rate:');
    expect(msg).toContain('values.tax.brackets[1].constant:');
  });
});

describe('parseRateFile monthTable validation', () => {
  test('rejects empty or duplicate column names, wrong row count, out-of-order months, and mismatched amounts', () => {
    const badRows = validMonthRows(2).slice(0, 12);
    badRows[0] = { months: 1, amounts: ['0.00'], extraRowKey: true };
    badRows[1] = { months: 1.5, amounts: ['1.00', 2] };

    const msg = captureError({
      year: 2099,
      jurisdiction: 'federal',
      values: {
        tbl: {
          kind: 'monthTable',
          description: 'Broken table',
          source: validSource(),
          columns: ['B', '', 'B'],
          rows: badRows,
        },
      },
    });

    expect(msg).toContain('values.tbl.columns[1]: must be a non-empty string');
    expect(msg).toContain('values.tbl.columns[2]: duplicate column name "B"');
    expect(msg).toContain('values.tbl.rows: must contain exactly 13 rows');
    expect(msg).toContain('values.tbl.rows[0].extraRowKey: unknown key');
    expect(msg).toContain('values.tbl.rows[0].months: must be integer 0');
    expect(msg).toContain('values.tbl.rows[0].amounts: expected 3 amounts');
    expect(msg).toContain('values.tbl.rows[1].months: must be integer 1');
    expect(msg).toContain('values.tbl.rows[1].amounts[1]:');
  });

  test('rejects empty columns array', () => {
    const msg = captureError({
      year: 2099,
      jurisdiction: 'federal',
      values: {
        tbl: {
          kind: 'monthTable',
          description: 'No columns',
          source: validSource(),
          columns: [],
          rows: validMonthRows(0),
        },
      },
    });
    expect(msg).toContain('values.tbl.columns:');
  });
});

test("deeply freezes all parsed rate data without freezing input", () => {
  const input = validRateFile();
  const result = parseRateFile(input);
  function check(value: unknown): void {
    if (typeof value !== "object" || value === null) return;
    expect(Object.isFrozen(value)).toBe(true);
    for (const key of Object.keys(value)) {
      expect(Reflect.set(value, key, "changed")).toBe(false);
    }
    for (const child of Object.values(value)) check(child);
  }
  check(result);
  expect(Object.isFrozen(input)).toBe(false);
  expect(Object.isFrozen(input["values"])).toBe(false);
  input["year"] = 2100;
  expect(result.year).toBe(2099);
});
