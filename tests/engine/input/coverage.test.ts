// Every line printed on the 2025 return must be worked out or kept blocked by a named reason, so
// that building one item can never quietly open another. The codes were copied from the printed
// forms, not from the engine: 5000-R E (25) pages 3 to 8, 5008-C E (25) and 5008-TC E (25).
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { ADDED_LINES } from '../../../engine/added-lines';
import type { Reason } from '../../../engine/input/reason';
import * as scope from '../../../engine/input/scope';

const words = (text: string): string[] => text.trim().split(/\s+/);

const T1_PRINTED = words(`
  10100 10105 10120 10130 10400 11300 11400 11410 11500 11600 11700 11701 11900 11905 12000 12010 12100 12200 12500 12599
  12600 12700 12799 12800 12900 12905 12906 13000 13010 13499 13500 13699 13700 13899 13900 14099 14100 14299 14300 14400
  14500 14600 14700 15000 20600 20700 20800 20805 20810 21000 21200 21300 21400 21500 21699 21700 21900 21999 22000 22100
  22200 22215 22400 22900 23100 23200 23300 23400 23500 23600 24400 24900 25000 25100 25200 25300 25395 25400 25500 25600
  25700 26000 30000 30100 30300 30400 30425 30450 30499 30500 30800 31000 31200 31217 31220 31240 31260 31270 31285 31300
  31400 31600 31800 31900 32300 32400 32600 33099 33199 33200 33500 33800 34900 34990 35000 40400 40424 40425 40427 40500
  40600 40900 41000 41200 41300 41400 41500 41600 41700 41800 42000 42100 42120 42200 42800 42900 43500 43700 44000 44800
  45000 45200 45300 45350 45355 45400 45600 45700 46800 46900 47555 47556 47600 47900 48200 48400 48500
  127 131 133`);
// The last three are tax and claim rows with no code. 48600 to 49000 are for the CRA or a tax professional.

// Rows with no code are listed by row number.
const SK428_PRINTED = words(`
  58040 58080 58120 58160 58200 58209 58210 58220 58240 58280 58300 58305 58315 58316 58317 58340 58357 58360 58400 58440
  58480 58520 58560 58640 58689 58729 58769 58800 58840 54 55 58969 61500 61499 61510 61520 61540 68 70 63554 73 75 76 63557
  79 63640 82`);
const SK479_PRINTED = words('59800 61268');

// Worked out by the engine. When an item is built, add its lines here and remove its question.
const WORKED_OUT = [
  'T1 40427', 'SK428 61540', 'SK428 68', // Form T691
  'T1 12200', // T5013
  'T1 12500', // T4A box 131
  'T1 30425', // caregiver amount for a partner or adult eligible dependant
  'T1 40500', 'SK428 70', // T2209 and T2036
  'T1 30450', 'SK428 58200', 'SK428 58400', // adult dependants
  'T1 32400', 'T1 33199', 'SK428 58729', // other dependants
  'T1 21400', // Form T778
  'T1 21500', // Form T929
  'T1 21699', 'T1 21700', // Form T1436
  'T1 30499', 'T1 30500', 'T1 31800', 'SK428 58480', // children under 18 with a disability
  'T1 30400', 'SK428 58160', 'SK428 58209', 'SK428 58210', // children
  'T1 32600', 'SK428 58640', // Schedule 2 and Schedule SK(S2)
  'T1 30300', 'SK428 58120', // spouse or common-law partner
  'T1 13499', 'T1 13500', 'T1 13699', 'T1 13700', 'T1 13899', 'T1 13900', // T2125
  'T1 14099', 'T1 14100', // T2042 or T1163
  'T1 22200', 'T1 31000', 'T1 42100', 'SK428 58280', // Schedule 8 Parts 4 and 5
  'T1 11600', 'T1 21000', // T1032
  'T1 25600', // foreign pension treaty deduction
  'T1 11500', 'T1 31400', 'SK428 58360', // private pensions and annuities
  'T1 11300', 'T1 11400', 'T1 11410', 'T1 14600', 'T1 23200', 'T1 30100', 'SK428 58080', 'SK428 58220',
  'T1 12599', 'T1 12600', // Form T776, sole owners and co-owners
  'T1 23100', // T1223
  'T1 22900', // T777 and T4 box 77
  'T1 45700', // employee GST370
  'T1 13000', 'T1 13010', // T4As and retiring allowances
  'T1 12700', // Schedule 3, including T5 box 18
  'T1 12799', 'T1 12800', 'T1 21999', 'T1 22000', // support payments
  'T1 24400', 'T1 24900', // Forces, police and security options
  'T1 25200', // Non-capital losses of other years
  'T1 25500', // Northern residents deductions
  'T1 25400', // Qualified farm land, Form T657
  'T1 25300', // Net capital losses of other years
  'T1 10400', // tips, gratuities and occasional earnings outside a T4
  'T1 22100', // investment expense worksheet
  // T1 21200 below includes eligible otherDues receipts as well as T4 box 44 (#80).
  'T1 12905', 'T1 12906', // T4FHSA
  'T1 20805', // Schedule 15, FHSA deduction
  'T1 12900', // T4RSP income and HBP and LLP repayment shortfalls
  'T1 33099', 'T1 33200', 'T1 45200', 'SK428 58689', 'SK428 58769', // medical expenses
  'T1 31900', 'T1 32300', 'T1 45350', 'SK428 58520', 'SK428 58560', // tuition and student loan interest
  ...words(`10100 10105 10120 10130 12100 15000 20600 20700 20800 21200 21900 22215 23300 23400 23500 23600 26000 30000 30800 31200 31260 33500 33800
    34990 35000 40400 40600 41700 42000 42800 42900 43500 43700 44800 45000 48200 48400 48500`).map(line => `T1 ${line}`),
  'T1 11900', 'T1 11905', 'T1 14400', 'T1 14500', 'T1 14700', 'T1 25000', 'T1 25700', 'T1 42200', // T4E and T5007
  ...words('58040 58240 58300 58800 58840 61500 82').map(line => `SK428 ${line}`),
  'T1 45355', // multigenerational home renovation
  // One line for each item built after version 1.
  'T1 41500', 'T1 45300', // Schedule 6, Canada workers benefit
  'T1 12000', 'T1 12010', 'T1 40425', 'SK428 61520', // Canadian dividends
  'T1 31220', 'T1 31240', 'SK428 58315', 'SK428 58316', 'SK428 58317', // volunteer amounts
  'T1 31600', 'SK428 58440', // disability amount for self
  'T1 46800', 'T1 46900', 'T1 47600', // educator supplies and instalments
  'T1 40900', 'T1 41000', 'T1 41600', 'SK428 63554', 'SK428 73', // political contributions
  'T1 34900', 'SK428 54', 'SK428 55', 'SK428 58969', // donations and gifts
  'T1 31270', 'T1 31285', 'T1 31300', 'SK428 58357', // home buyers, home accessibility and adoption
  'SK428 58340', 'SK479 61268', 'T1 47900', // Saskatchewan home renovation and fertility credits
];

// Every reason exported by a file in sections/, alone or in a table, so a new file is never missed.
const SECTIONS_FOLDER = new URL('../../../engine/input/sections/', import.meta.url);
const sectionFiles = readdirSync(fileURLToPath(SECTIONS_FOLDER)).filter(name => name.endsWith('.ts') && name !== 'index.ts');
const modules: object[] = [scope, ...await Promise.all(sectionFiles.map(name => import(new URL(name, SECTIONS_FOLDER).href)))];
const isReason = (item: unknown): item is Reason => typeof item === 'object' && item !== null && 'code' in item && 'message' in item;
const reasons = modules.flatMap(module => Object.values(module) as unknown[])
  .flatMap(item => (isReason(item) || typeof item !== 'object' || item === null ? [item] : Object.values(item) as unknown[]))
  .filter(isReason);
const blocked = new Set(reasons.flatMap(reason => reason.lines ?? []));
const printed = [
  ...T1_PRINTED.map(line => `T1 ${line}`), ...SK428_PRINTED.map(line => `SK428 ${line}`), ...SK479_PRINTED.map(line => `SK479 ${line}`),
];

describe('every printed line has an owner', () => {
  test('reasons are read from every section file', () => {
    expect(sectionFiles).toContain('t4.ts');
    expect(reasons.map(reason => reason.code)).toEqual(expect.arrayContaining(['DONATIONS', 'NEGATIVE_RRSP_LIMIT']));
  });
  test('no line is forgotten', () => {
    expect(printed.filter(line => !blocked.has(line) && !WORKED_OUT.includes(line))).toEqual([]);
  });
  test('no line is both worked out and blocked', () => {
    expect(WORKED_OUT.filter(line => blocked.has(line))).toEqual([]);
  });
  test('reasons and this test name only printed lines', () => {
    expect([...blocked, ...WORKED_OUT].filter(line => !printed.includes(line))).toEqual([]);
    expect(new Set(printed).size).toBe(printed.length);
  });
  // The lists above are only as good as the people who edit them, so compare them with what is built.
  test('every added calculation is listed as worked out', () => {
    expect(Object.keys(ADDED_LINES).filter(line => !WORKED_OUT.includes(line))).toEqual([]);
  });
  test('the hand-worked returns use the lines listed as worked out, and no others', () => {
    const folder = new URL('../../returns/', import.meta.url);
    const used = new Set(readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter(name => name.endsWith('.json')).flatMap(name => {
      const { lines } = JSON.parse(readFileSync(new URL(name, folder), 'utf8')) as { lines: { form: string; part?: string; line: string }[] };
      return lines.filter(({ form, part, line }) => (form === 'T1' || form === 'SK428' || form === 'SK479') && part === undefined && /^\d{5}$/.test(line))
        .map(({ form, line }) => `${form} ${line}`);
    }));
    expect([...used].filter(line => !WORKED_OUT.includes(line))).toEqual([]);
    expect(WORKED_OUT.filter(line => /\d{5}$/.test(line) && !used.has(line))).toEqual([]);
  });
  // Home sales reuse T1 12700, so require the supporting forms too.
  test('the hand-worked home sales cover the designation, partial exemption and investment land', () => {
    const folder = new URL('../../returns/', import.meta.url);
    const used = new Set<string>();
    for (const name of readdirSync(folder, { recursive: true, encoding: 'utf8' })) {
      if (!name.startsWith('home-sale/') || !name.endsWith('.json')) continue;
      const { lines } = JSON.parse(readFileSync(new URL(name, folder), 'utf8'));
      for (const { form, line } of lines) used.add(form + ' ' + line);
    }
    expect(['Schedule 3 17900', 'Schedule 3 13599', 'Schedule 3 13800', 'Schedule 3 15800',
      'T2091(IND) 9955', 'T2091(IND) 9954', 'T2091(IND) 9956', 'T2091(IND) 54'].filter(line => !used.has(line))).toEqual([]);
  });
  test('the hand-worked equipment sales cover both T2125 adjustments and the gain', () => {
    const folder = new URL('../../returns/', import.meta.url);
    const used = new Set<string>();
    for (const name of readdirSync(folder, { recursive: true, encoding: 'utf8' })) {
      if (!name.startsWith('equipment-sale/') || !name.endsWith('.json')) continue;
      const { lines } = JSON.parse(readFileSync(new URL(name, folder), 'utf8'));
      for (const { form, line } of lines) used.add(form + ' ' + line);
    }
    expect(['T2125 9926', 'T2125 8230', 'T2125 9270', 'Schedule 3 13599',
      'Schedule 3 13800', 'Schedule 3 19700', 'T1 12700'].filter(line => !used.has(line))).toEqual([]);
  });
  test('the hand-worked farm building sales cover both farm forms, Schedule 3 and minimum tax', () => {
    const folder = new URL('../../returns/', import.meta.url);
    const used = new Set<string>();
    for (const name of readdirSync(folder, { recursive: true, encoding: 'utf8' })) {
      if (!name.startsWith('farm-building/') || !name.endsWith('.json')) continue;
      const { lines } = JSON.parse(readFileSync(new URL(name, folder), 'utf8'));
      for (const { form, line } of lines) used.add(form + ' ' + line);
    }
    expect(['T2042 9928', 'T2042 9924', 'T1175 9928', 'T1175 9924',
      'T2042 9600', 'T2042 9790', 'T1163 9575', 'T1163 9896', 'Schedule 3 10999', 'Schedule 3 11000',
      'Schedule 3 13599', 'Schedule 3 13800', 'T1 12700', 'T1 25400', 'T1 14100', 'T691 87']
      .filter(line => !used.has(line))).toEqual([]);
  });
  test('the hand-worked farm structure sales cover both forms, equipment and qualified gains', () => {
    const folder = new URL('../../returns/', import.meta.url);
    const used = new Set<string>();
    for (const name of readdirSync(folder, { recursive: true, encoding: 'utf8' })) {
      if (!name.endsWith('.json')) continue;
      const { input, lines } = JSON.parse(readFileSync(new URL(name, folder), 'utf8'));
      if (!input.farmCca?.classes.some((c: { dispositions: object[] }) => c.dispositions.some(s => 'structure' in s))) continue;
      for (const { form, line } of lines) {
        used.add(form + ' ' + line);
        if (form === 'T2042' || form === 'T1175') used.add('Farm ' + line);
      }
    }
    expect(['T2042 9928', 'T2042 9924', 'T1175 9928', 'T1175 9924', 'Farm 9926',
      'Schedule 3 10999', 'Schedule 3 11000', 'Schedule 3 13599', 'Schedule 3 13800',
      'T1 12700', 'T1 14100', 'T1 25400', 'T691 87'].filter(line => !used.has(line))).toEqual([]);
  });
  test('the hand-worked rental sales cover both adjustments, proceeds and Schedule 3', () => {
    const folder = new URL('../../returns/', import.meta.url);
    const used = new Set<string>();
    for (const name of readdirSync(folder, { recursive: true, encoding: 'utf8' })) {
      if (!name.startsWith('rental-sale/') || !name.endsWith('.json')) continue;
      const { lines } = JSON.parse(readFileSync(new URL(name, folder), 'utf8'));
      for (const { form, line } of lines) used.add(form + ' ' + line);
    }
    expect(['T776 9947', 'T776 9948', 'T776 9924', 'T776 9926', 'T776 9928',
      'Schedule 3 17905', 'Schedule 3 13599', 'Schedule 3 13800'].filter(line => !used.has(line))).toEqual([]);
  });
  test('the hand-worked home-from-spouse returns cover the earlier years and carried cost', () => {
    const folder = new URL('../../returns/', import.meta.url);
    const used = new Set<string>();
    for (const name of readdirSync(folder, { recursive: true, encoding: 'utf8' })) {
      if (!name.startsWith('home-from-spouse/') || !name.endsWith('.json')) continue;
      const { lines } = JSON.parse(readFileSync(new URL(name, folder), 'utf8'));
      for (const { form, line } of lines) used.add(form + ' ' + line);
    }
    expect(['Schedule 3 17905', 'Schedule 3 17900', 'T2091(IND) 9955', 'T2091(IND) 9954', 'T2091(IND) 1',
      'T2091(IND) 9956', 'T2091(IND) 7', 'T2091(IND) 10', 'T2091(IND) 54', 'Schedule 3 15800',
      'Schedule 3 19700', 'T1 12700'].filter(line => !used.has(line))).toEqual([]);
  });
  // T1 12599 and 12600 are also used by sole owners. Check the shared rental rows separately.
  test('the hand-worked co-owned rentals cover T776 shares, extra expenses and CCA', () => {
    const folder = new URL('../../returns/', import.meta.url);
    const used = new Set<string>();
    for (const name of readdirSync(folder, { recursive: true, encoding: 'utf8' })) {
      if (!name.startsWith('co-owned-rental/') || !name.endsWith('.json')) continue;
      const { lines } = JSON.parse(readFileSync(new URL(name, folder), 'utf8'));
      for (const { form, part, line } of lines) {
        if (form === 'T776' && (!part || /^Rental [0-9]+$/.test(part))) used.add(line);
      }
    }
    expect(words('2 9945 3 5 9936 9946').filter(line => !used.has(line))).toEqual([]);
  });
  // Part D reuses T1 21400, so the printed-line check alone cannot see it.
  test('the hand-worked study returns cover T778 Part D with and without Part C', () => {
    const folder = new URL('../../returns/', import.meta.url);
    const used = new Set<string>();
    for (const name of readdirSync(folder, { recursive: true, encoding: 'utf8' })) {
      if (!name.startsWith('child-care-study/') || !name.endsWith('.json')) continue;
      const { lines } = JSON.parse(readFileSync(new URL(name, folder), 'utf8'));
      for (const { form, part, line } of lines) if (form === 'T778' && !part) used.add(line);
    }
    expect(words('9 14 15 16 17 67990 19 20 21 22 23 24 25').filter(line => !used.has(line))).toEqual([]);
  });
  // Joint shares reuse existing rows. A sole owner's return cannot show this coverage.
  test('the hand-worked joint investment returns exercise the income and credit lines', () => {
    const folder = new URL('../../returns/', import.meta.url);
    const used = new Set<string>();
    for (const name of readdirSync(folder, { recursive: true, encoding: 'utf8' })) {
      if (!name.startsWith('joint-investments/') || !name.endsWith('.json')) continue;
      const { lines } = JSON.parse(readFileSync(new URL(name, folder), 'utf8'));
      for (const { form, line } of lines) used.add(form + ' ' + line);
    }
    const expected = ['T1 12000', 'T1 12010', 'T1 12100', 'T1 12700', 'T1 13000', 'T1 40425', 'T1 40500',
      'Schedule 3 17400', 'Schedule 3 17600', 'SK428 61520'];
    expect(expected.filter(line => !used.has(line))).toEqual([]);
  });
  // Both roles use existing T1 lines. Check the separate T2205 rows as well.
  test('the hand-worked spousal plan returns cover both parts of T2205', () => {
    const folder = new URL('../../returns/', import.meta.url);
    const used = new Set<string>();
    for (const name of readdirSync(folder, { recursive: true, encoding: 'utf8' })) {
      if (!name.startsWith('spousal-plan/') || !name.endsWith('.json')) continue;
      const { lines } = JSON.parse(readFileSync(new URL(name, folder), 'utf8'));
      for (const { form, part, line } of lines) if (form === 'T2205' && !part) used.add(line);
    }
    expect(words('1 3 5 6 7 8 9 10 11 13 15 16 17 18 19 20 21 22').filter(line => !used.has(line))).toEqual([]);
  });
  // Post-filing benefit rows have their own result, outside the printed return above.
  test('the hand-worked benefit returns cover both annual entitlements', () => {
    const folder = new URL('../../returns/', import.meta.url);
    const used = new Set<string>();
    for (const name of readdirSync(folder, { recursive: true, encoding: 'utf8' })) {
      if (!name.startsWith('benefits/') || !name.endsWith('.json')) continue;
      JSON.parse(readFileSync(new URL(name, folder), 'utf8'), (_, value) => {
        if (value?.line === 'Annual' && !value.part) used.add(value.form + ' Annual');
        return value;
      });
    }
    expect(['CCB Annual', 'CGEB Annual'].filter(line => !used.has(line))).toEqual([]);
  });
  test('every question has its own code, wording and message', () => {
    const questions = Object.values(scope.QUESTIONS);
    for (const field of ['ask', 'message', 'code'] as const) {
      expect(new Set(questions.map(question => question[field])).size).toBe(questions.length);
    }
    expect(questions.filter(question => !question.ask.endsWith('?') && !question.ask.includes('? '))).toEqual([]);
  });
});
