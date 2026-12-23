import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// Structural checks only. Deliberately no engine imports or tax arithmetic.
const directory = resolve(process.cwd(), 'tests/returns');
const money = /^(?:0|[1-9]\d*)\.\d{2}$/;
const signedMoney = /^-?(?:0|[1-9]\d*)\.\d{2}$/;
type Line = {
  form: string;
  part?: string;
  line: string;
  amount?: string;
  ratio?: string;
  count?: number;
  working: string;
};
type Return = {
  description: string;
  input: {
    birthYear: number;
    birthMonth: number;
    t4Slips: Record<string, string>[];
    rrsp: Record<string, string | null> | null;
  };
  lines: Line[];
};
const files = readdirSync(directory).filter((name) => name.endsWith('.json')).sort();
const returns = new Map(files.map((name) => [
  name, JSON.parse(readFileSync(resolve(directory, name), 'utf8')) as Return,
]));
function fixture(name: string): Return {
  const result = returns.get(name + '.json');
  expect(result, `missing named coverage return ${name}`).toBeDefined();
  return result!;
}
function line(name: string, form: string, number: string, part?: string): Line {
  const result = fixture(name).lines.find((row) =>
    row.form === form && row.line === number && row.part === part);
  expect(result, `${name}: missing ${form}/${part ?? ''}/${number}`).toBeDefined();
  return result!;
}
const parts: Record<string, string[]> = {
  S8: ['Part 2', 'Part 3', 'Part 3a', 'Part 3b'],
  S7: ['Part A', 'Part B', 'Part C', 'Part D'],
  '5000-D1': ['Line 30000 worksheet', 'Line 34990 worksheet'],
};

describe('independent CRA form return format', () => {
  it('contains at least fourteen distinctly named returns', () => {
    expect(files.length).toBeGreaterThanOrEqual(14);
    expect(new Set(files.map((name) => name.slice(0, 2))).size).toBe(files.length);
  });

  for (const [name, data] of returns) {
    it(name, () => {
      expect(name).toMatch(/^\d{2}-[a-z][a-z0-9]*(?:-[a-z0-9]+)*\.json$/);
      expect(Object.keys(data).sort()).toEqual(['description', 'input', 'lines']);
      expect(data.description.trim().length).toBeGreaterThan(10);
      expect(Object.keys(data.input).sort()).toEqual(['birthMonth', 'birthYear', 'rrsp', 't4Slips']);
      expect(Number.isInteger(data.input.birthYear)).toBe(true);
      expect(data.input.birthYear).toBeGreaterThan(1960);
      expect(data.input.birthYear).toBeLessThanOrEqual(2007);
      expect(Number.isInteger(data.input.birthMonth)).toBe(true);
      expect(data.input.birthMonth).toBeGreaterThanOrEqual(1);
      expect(data.input.birthMonth).toBeLessThanOrEqual(12);
      expect(data.input.t4Slips.length).toBeGreaterThan(0);
      for (const slip of data.input.t4Slips) {
        expect(slip.box10).toBe('SK');
        expect(slip.box14).toMatch(money);
        for (const [box, value] of Object.entries(slip)) {
          expect(['box10', 'box14', 'box16', 'box16A', 'box18', 'box20', 'box22', 'box24', 'box26', 'box44', 'box52']).toContain(box);
          if (box !== 'box10') expect(value).toMatch(money);
        }
      }
      if (data.input.rrsp !== null) {
        expect(Object.keys(data.input.rrsp).sort()).toEqual([
          'amountToDeduct', 'contributionsJan1ToMar2of2026',
          'contributionsMar4ToDec31of2025', 'deductionLimit', 'unusedContributions',
        ]);
        for (const [key, value] of Object.entries(data.input.rrsp)) {
          if (key === 'amountToDeduct' && value === null) continue;
          expect(value).toMatch(money);
        }
      }
      expect(data.lines.length).toBeGreaterThan(0);
      const identities = new Set<string>();
      for (const row of data.lines) {
        expect(['S8', 'T2204', 'S7', '5000-D1', 'T1', 'SK428']).toContain(row.form);
        if (parts[row.form]) expect(parts[row.form]).toContain(row.part);
        else expect(row.part).toBeUndefined();
        const identity = `${row.form}/${row.part ?? ''}/${row.line}`;
        expect(identities.has(identity), `duplicate ${identity}`).toBe(false);
        identities.add(identity);
        expect(row.working.trim().length).toBeGreaterThan(5);
        expect(row.line).toMatch(row.form === 'S8' && row.part === 'Part 2' ? /^[A-E]$/ : /^\d+$/);
        const valueKeys = ['amount', 'count', 'ratio'].filter((key) => key in row);
        expect(valueKeys).toHaveLength(1);
        expect(Object.keys(row).sort()).toEqual([
          'form', 'line', 'working', ...valueKeys, ...(row.part ? ['part'] : []),
        ].sort());
        if (row.form === 'S8' && row.part === 'Part 2' && row.line === 'A') {
          expect(valueKeys).toEqual(['count']);
          expect(Number.isInteger(row.count)).toBe(true);
          expect(row.count).toBeGreaterThanOrEqual(0);
          expect(row.count).toBeLessThanOrEqual(12);
        } else if (row.form === '5000-D1' && row.part === 'Line 30000 worksheet' && row.line === '7') {
          expect(valueKeys).toEqual(['ratio']);
          expect(row.ratio).toMatch(/^(?:0|[1-9]\d*)\.\d{2}\/75532\.00$/);
        } else {
          expect(valueKeys).toEqual(['amount']);
          expect(row.amount).toMatch(signedMoney);
          expect(row.amount).not.toBe('-0.00');
        }
        expect(['T1//73', 'T1//114', 'SK428//5', 'SK428//52', '5000-D1/Line 34990 worksheet/6']).not.toContain(identity);
      }
    });
  }

  it('names fixtures for every required situation without recomputing tax', () => {
    expect(line('01-no-tax', 'T1', '43500').amount).toBe('0.00');
    expect(line('02-low-rounding', 'T1', '48500').amount).toBe('2384.57');
    expect(line('03-federal-boundary', 'T1', '26000').amount).toBe('57375.00');
    // The selected printed lower limits show all five federal columns.
    for (const [name, limit] of [
      ['02-low-rounding', '0.00'], ['14-rrsp-partial', '57375.00'],
      ['04-middle', '114750.00'], ['05-reduced-bpa', '177882.00'], ['06-high', '253414.00'],
    ]) expect(line(name!, 'T1', '71').amount).toBe(limit);
    for (const [name, limit] of [
      ['02-low-rounding', '0.00'], ['04-middle', '53463.00'], ['06-high', '152750.00'],
    ]) expect(line(name!, 'SK428', '3').amount).toBe(limit);
    expect(line('05-reduced-bpa', 'T1', '23600').amount).toBe('209049.45');
    expect(line('05-reduced-bpa', '5000-D1', '7', 'Line 30000 worksheet').ratio).toBe('31167.45/75532.00');
    expect(line('06-high', 'T1', '30000').amount).toBe('14538.00');
    expect(fixture('01-no-tax').input.t4Slips).toHaveLength(1);
    expect(fixture('07-multiple-overpaid').input.t4Slips).toHaveLength(2);
    expect(line('07-multiple-overpaid', 'S8', '20', 'Part 3').amount).toBe('4034.10');
    expect(line('07-multiple-overpaid', 'S8', '23', 'Part 3').amount).toBe('396.00');
    expect(line('07-multiple-overpaid', 'T1', '45000').amount).toBe('1077.48');
    expect(line('08-cpp-short', 'S8', '31', 'Part 3b').amount).toBe('637.92');
    expect(line('09-cpp2-short', 'S8', '45', 'Part 3b').amount).toBe('196.00');
    expect(line('17-cpp-surplus-transfer', 'S8', '46', 'Part 3b').amount).toBe('65.90');
    expect(line('18-cpp2-surplus-transfer', 'S8', '35', 'Part 3b').amount).toBe('28.37');
    expect(line('18-cpp2-surplus-transfer', 'S8', '42', 'Part 3b').amount).toBe('0.63');
    expect(fixture('10-ei-under-2000').input.t4Slips[0]!.box24).toBe('1999.99');
    expect(line('10-ei-under-2000', 'T2204', '1').amount).toBe('0.00');
    expect(line('11-ei-one-dollar', 'T2204', '15').amount).toBe('1.00');
    expect(fixture('11-ei-one-dollar').lines.some((row) => row.form === 'T1' && row.line === '45000')).toBe(false);
    expect(fixture('12-rrsp-limit').input.t4Slips[0]).not.toHaveProperty('box24');
    expect(fixture('12-rrsp-limit').input.t4Slips[0]).not.toHaveProperty('box26');
    expect(fixture('15-deductions-exceed').input.t4Slips[0]).toMatchObject({ box24: '0.00', box26: '0.00' });
    expect(line('12-rrsp-limit', 'S7', '17', 'Part C').amount).toBe('3000.00');
    expect(line('13-rrsp-contributions', 'T1', '20800').amount).toBe('6000.01');
    expect(fixture('13-rrsp-contributions').lines.some((row) => row.form === 'S7')).toBe(false);
    expect(line('14-rrsp-partial', 'S7', '23', 'Part D').amount).toBe('3999.88');
    expect(line('13-rrsp-contributions', 'T1', '20700').amount).toBe('3000.19');
    expect(line('13-rrsp-contributions', 'T1', '21200').amount).toBe('555.57');
    expect(line('15-deductions-exceed', 'T1', '23400').amount).toBe('-200.16');
    expect(fixture('16-turned-eighteen').input).toMatchObject({ birthYear: 2007, birthMonth: 6 });
    expect(line('16-turned-eighteen', 'S8', 'A', 'Part 2').count).toBe(6);
    expect(line('01-no-tax', 'T1', '48400').amount).toBe('250.00');
  });
});

// New-form enrolment values are counts, not monetary amounts.
describe('complete student return enrolment format', () => {
  it('records reported months and only a ticked impairment checkbox', () => {
    const data = JSON.parse(readFileSync(resolve(directory, 'students/01-complete.json'), 'utf8'));
    const tuition = data.input.tuition;
    for (const [number, value] of [
      ['32010', tuition.monthsPartTime], ['32020', tuition.monthsFullTime],
    ] as const) {
      const row = data.lines.find((r: Line) => r.form === 'Schedule 11' && r.line === number);
      expect(row).toBeDefined();
      expect(row.count).toBe(value);
      expect(Number.isInteger(row.count)).toBe(true);
      expect(row.count).toBeGreaterThanOrEqual(0);
      expect(row.count).toBeLessThanOrEqual(12);
      expect(row).not.toHaveProperty('amount');
    }
    const tick = data.lines.find((r: Line) => r.form === 'Schedule 11' && r.line === '32005');
    if (tuition.disabilityOrImpairment) expect(tick?.count).toBe(1);
    else expect(tick).toBeUndefined();
  });
});

// Combined returns deliberately list only relevant form rows. These checks are
// structural and do not import or run any engine calculation.
describe('combined return format', () => {
  const combinedDirectory = resolve(directory, 'combined');
  const combinedFiles = readdirSync(combinedDirectory)
    .filter((name) => name.endsWith('.json')).sort();
  for (const name of combinedFiles) {
    it(`combined/${name}`, () => {
      const data = JSON.parse(readFileSync(resolve(combinedDirectory, name), 'utf8'));
      expect(name).toMatch(/^\d{2}-[a-z][a-z0-9]*(?:-[a-z0-9]+)*\.json$/);
      expect(Object.keys(data).sort()).toEqual(['compare', 'description', 'input', 'lines']);
      expect(data.compare).toBe('listed');
      expect(data.description.trim().length).toBeGreaterThan(10);
      const identities = new Set<string>();
      for (const row of data.lines as Line[]) {
        expect(['S8', 'T2204', '5000-D1', '5008-D', 'T1', 'SK428',
          'Schedule 9', 'Schedule 11', 'Schedule SK(S11)',
          'Schedule SK(S12)', 'SK479', 'T691']).toContain(row.form);
        const identity = `${row.form}/${row.part ?? ''}/${row.line}`;
        expect(identities.has(identity), `duplicate ${identity}`).toBe(false);
        identities.add(identity);
        expect(row.line).toMatch(/^(?:\d+|[A-H])$/);
        expect(row.working.trim().length).toBeGreaterThan(5);
        const valueKeys = ['amount', 'count', 'ratio'].filter((key) => key in row);
        expect(valueKeys).toHaveLength(1);
        expect(Object.keys(row).sort()).toEqual([
          'form', 'line', 'working', ...valueKeys, ...(row.part ? ['part'] : []),
        ].sort());
        if (row.ratio !== undefined) {
          expect(identity).toBe('5000-D1/Line 30000 worksheet/7');
          expect(row.ratio).toMatch(/^(?:0|[1-9]\d*)\.\d{2}\/75532\.00$/);
        } else {
          expect(valueKeys).toEqual(['amount']);
          expect(row.amount).toMatch(signedMoney);
          expect(row.amount).not.toBe('-0.00');
        }
      }
      const balance = data.lines.find((row: Line) => row.form === 'T1' && row.line === '167');
      expect(balance).toBeDefined();
      const outcome = balance.amount.startsWith('-') ? '48400' : '48500';
      if (balance.amount !== '0.00') expect(identities.has(`T1//${outcome}`)).toBe(true);
    });
  }
});
