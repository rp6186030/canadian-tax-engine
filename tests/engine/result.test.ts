import { describe, expect, test } from 'vitest';
import { cents, type Cents } from '../../engine/money';
import {
  createResult, formatResult, getLine, lineKey, moneyAt,
  type Basis, type LineRef, type ResultLine, type Result,
} from '../../engine/result';

const first: LineRef = { form: 'T1', line: 'example-A' };
const second: LineRef = { form: 'T1', line: 'example-B' };

function example(overrides: Partial<ResultLine> = {}): ResultLine {
  return {
    ref: first,
    label: 'Invented amount',
    value: { kind: 'money', amount: cents(12345) },
    working: 'Use the invented input amount',
    basis: [{ kind: 'input', name: 'Invented input' }],
    ...overrides,
  };
}

describe('line identity and access', () => {
  test('distinguishes forms, parts, absent parts, and embedded separators', () => {
    const refs: LineRef[] = [
      { form: 'S8', part: '3', line: '8' },
      { form: 'T2204', line: '8' },
      { form: 'SK428', line: '8' },
      { form: 'S8', part: '4', line: '8' },
      { form: 'S8', line: '8' },
      { form: 'S8', part: '', line: '8' },
      { form: 'S8', part: 'a|b', line: 'c' },
      { form: 'S8', part: 'a', line: 'b|c' },
      { form: 'S8', part: 'a:b', line: 'c' },
      { form: 'S8', part: 'a', line: 'b:c' },
      { form: 'S8', part: 'a","b', line: 'c' },
      { form: 'S8', part: 'a', line: 'b","c' },
    ];
    expect(new Set(refs.map(lineKey)).size).toBe(refs.length);
    expect(lineKey({ line: '8', form: 'S8', part: '3' })).toBe(lineKey(refs[0] ?? first));
  });

  test('looks up by ref contents and rejects missing lines and count access as money', () => {
    const result = createResult([
      example(), example({ ref: second, value: { kind: 'count', count: 4 } }),
    ]);
    expect(getLine(result, { ...first })).toBe(result.lines[0]);
    expect(moneyAt(result, first)).toBe(12345);
    expect(() => moneyAt(result, second)).toThrow('T1, line example-B: value is a count');
    const missing: LineRef = { form: 'S8', part: 'invented-part', line: 'missing' };
    expect(() => getLine(result, missing)).toThrow('S8, invented-part, line missing');
    expect(() => moneyAt(result, missing)).toThrow('S8, invented-part, line missing');
  });
});

describe('result validation', () => {
  test('rejects duplicate keys', () => {
    expect(() => createResult([example(), example({ ref: { ...first } })]))
      .toThrow('T1, line example-A: duplicate');
  });

  const invalidText: readonly [string, Partial<ResultLine>][] = [
    ['label', { label: '' }],
    ['working', { working: ' \n' }],
    ['ref.line', { ref: { form: 'T1', line: '' } }],
    ['ref.part', { ref: { ...first, part: ' ' } }],
    ['basis[0].name', { basis: [{ kind: 'input', name: '' }] }],
    ['basis[0].id', { basis: [{ kind: 'rate', year: 2099, jurisdiction: 'federal', id: '' }] }],
    ['basis[0].ref.line', { basis: [{ kind: 'line', ref: { form: 'S7', line: '' } }] }],
    ['basis[0].ref.part', { basis: [{ kind: 'line', ref: { ...first, part: '' } }] }],
  ];
  test.each(invalidText)('rejects empty %s with the owner line', (field, overrides) => {
    const run = () => createResult([example(overrides)]);
    expect(run).toThrow(`${field} must not be empty`);
    expect(run).toThrow('T1');
    expect(run).toThrow(`line ${(overrides.ref?.line === '' ? '""' : overrides.ref?.line ?? first.line)}`);
  });

  test('requires basis even for a zero amount', () => {
    expect(() => createResult([example({ value: { kind: 'money', amount: cents(0) }, basis: [] })]))
      .toThrow('T1, line example-A: basis must not be empty');
    expect(createResult([example({
      value: { kind: 'money', amount: cents(0) },
      basis: [{ kind: 'input', name: 'out of scope in version 1' }],
    })]).lines).toHaveLength(1);
  });

  test('accepts earlier dependencies but rejects missing, later, and self references', () => {
    const dependent = example({ ref: second, basis: [{ kind: 'line', ref: first }] });
    expect(createResult([example(), dependent]).lines).toHaveLength(2);
    for (const lines of [[dependent], [dependent, example()], [example({ basis: [{ kind: 'line', ref: first }] })]]) {
      expect(() => createResult(lines)).toThrow('must name an earlier line');
      expect(() => createResult(lines)).toThrow('example-A');
    }
  });

  test.each([-1, 0.5, NaN, Infinity, -Infinity, Number.MAX_SAFE_INTEGER + 1])('rejects count %s', count => {
    expect(() => createResult([example({ value: { kind: 'count', count } })]))
      .toThrow('T1, line example-A: value.count');
  });

  test.each([0.5, NaN, Infinity, -Infinity, Number.MAX_SAFE_INTEGER + 1, Number.MIN_SAFE_INTEGER - 1])
    ('rejects amount %s even if branded by the caller', amount => {
      expect(() => createResult([example({ value: { kind: 'money', amount: amount as Cents } })]))
        .toThrow('T1, line example-A: value.amount');
    });

  test.each([0, Number.MAX_SAFE_INTEGER])('accepts boundary count %s', count => {
    expect(getLine(createResult([example({ value: { kind: 'count', count } })]), first).value)
      .toEqual({ kind: 'count', count });
  });

  test.each([Number.MIN_SAFE_INTEGER, 0, Number.MAX_SAFE_INTEGER])('accepts boundary amount %s', amount => {
    expect(moneyAt(createResult([example({ value: { kind: 'money', amount: cents(amount) } })]), first)).toBe(amount);
  });
});

test('copies every nested object and deeply freezes the result without freezing caller objects', () => {
  const ref = { form: 'T1' as const, part: 'invented', line: 'example-A' };
  const input = { kind: 'input' as const, name: 'Invented input' };
  const rate = { kind: 'rate' as const, year: 2099, jurisdiction: 'federal' as const, id: 'invented-rate' };
  const basisRef = { ...ref };
  const dependency = { kind: 'line' as const, ref: basisRef };
  const basis: Basis[] = [input, rate];
  const value = { kind: 'money' as const, amount: cents(-1205) };
  const source = { ...example(), ref, value, basis };
  const countValue = { kind: 'count' as const, count: 3 };
  const lines = [source, example({ ref: second, value: countValue, basis: [dependency] })];
  const result = createResult(lines);
  const snapshot = JSON.stringify(result);

  ref.line = 'changed';
  basisRef.part = 'changed';
  input.name = 'changed';
  rate.year = 2100;
  rate.id = 'changed';
  dependency.ref = { ...ref };
  basis.push({ kind: 'input', name: 'extra' });
  value.amount = cents(999);
  countValue.count = 99;
  source.label = 'changed';
  source.working = 'changed';
  lines.pop();
  expect(JSON.stringify(result)).toBe(snapshot);

  function expectFrozenTree(value: unknown): void {
    if (typeof value !== 'object' || value === null) return;
    expect(Object.isFrozen(value)).toBe(true);
    for (const child of Object.values(value)) expectFrozenTree(child);
  }
  expectFrozenTree(result);
  expect(Object.isFrozen(source)).toBe(false);
});

test('formats signed money, counts, labels, working, and full line identities in order', () => {
  const result = createResult([
    example({ ref: { form: 'S8', part: 'invented', line: 'example-A' }, value: { kind: 'money', amount: cents(-1205) } }),
    example({ ref: second, label: 'Invented count', value: { kind: 'count', count: 4 }, working: 'Use four units' }),
  ]);
  expect(formatResult(result)).toBe(
    'S8, invented, line example-A | Invented amount | -$12.05 | Use the invented input amount\n'
    + 'T1, line example-B | Invented count | 4 | Use four units',
  );
  expect(formatResult(createResult([]))).toBe('');
});

test.each([NaN, Infinity, 2025.5, 0, -1, 999, 10000])("rejects rate year %s", year => {
  expect(() => createResult([example({ basis: [{ kind: "rate", year, jurisdiction: "federal", id: "example" }] })])).toThrow("basis[0].year");
});
test("rejects sparse arrays", () => {
  expect(() => createResult(new Array<ResultLine>(1))).toThrow("lines[0]");
  expect(() => createResult([example({ basis: new Array<Basis>(1) })])).toThrow("T1, line example-A: basis[0]");
});
test.each(["a\nb", "a\rb", "a\u202eb", "a\u2066b", "\nT1, line fake | Refund | $9,999.00 | forged", "a|b", "a\u0085b", "a\u2028b", "a\u2029b", "a\u0000b", " x", "x ", "\u200b"])("rejects unsafe text %j", text => {
  for (const patch of [ { label: text }, { working: text }, { ref: { ...first, line: text } },
    { ref: { ...first, part: text } }, { basis: [{ kind: "input", name: text }] },
    { basis: [{ kind: "rate", year: 2099, jurisdiction: "federal", id: text }] } ] satisfies Partial<ResultLine>[]) {
    expect(() => createResult([example(patch)])).toThrow();
  }
});
test("rejects unknown runtime discriminants", () => {
  for (const patch of [ { value: { kind: "other", count: 1 } }, { basis: [{ kind: "other" }] },
    { ref: { ...first, form: "other" } },
    { basis: [{ kind: "rate", year: 2099, jurisdiction: "other", id: "x" }] } ]) {
    expect(() => createResult([example(patch as unknown as Partial<ResultLine>)])).toThrow("line example-A");
  }
});
test("prints complete part names verbatim", () => {
  for (const [ref, expected] of [
    [{ form: "S8", part: "Part 3", line: "8" }, "S8, Part 3, line 8"],
    [{ form: "5000-D1", part: "Line 30000 worksheet", line: "1" }, "5000-D1, Line 30000 worksheet, line 1"],
    [{ form: "T1", line: "10100" }, "T1, line 10100"],
    [{ form: "T1", line: "row 76" }, "T1, line row 76"],
  ] satisfies [LineRef, string][]) expect(formatResult(createResult([example({ ref })]))).toContain(expected);
});
test("normalizes negative zeros and reads numeric getters once", () => {
  for (const value of [{ kind: "money", amount: -0 as Cents }, { kind: "count", count: -0 }] as const) {
    const stored = getLine(createResult([example({ value })]), first).value;
    expect(Object.is(stored.kind === "money" ? stored.amount : stored.count, 0)).toBe(true);
  }
  let reads = 0;
  expect(moneyAt(createResult([example({ value: { kind: "money", get amount() { reads++; return cents(reads); } } })]), first)).toBe(1);
  expect(reads).toBe(1);
});

test("Result requires construction through createResult", () => {
  // @ts-expect-error A plain object lacks the private Result brand.
  const unvalidated: Result = { lines: [] };
  expect(unvalidated.lines).toEqual([]);
});
test("reads a count getter once", () => {
  let reads = 0;
  const value = getLine(createResult([example({ value: { kind: "count", get count() { return ++reads; } } })]), first).value;
  expect(value).toEqual({ kind: "count", count: 1 });
  expect(reads).toBe(1);
});
