// Puts an invented $100.00 on each line the forms ask for and checks where it lands. The totals and
// signs come from the printed forms: 5000-R E (25) pages 3 to 8 and 5008-C E (25).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, test, vi } from 'vitest';
import type { addedLinesFor } from '../../engine/added-lines';
import type { AddedLines, MainForm } from '../../engine/draft';
import { show, worksheet } from '../../engine/federal/worksheet';
import { NO_ENTRIES } from '../../engine/input/sections/index';
import { QUESTIONS } from '../../engine/input/scope';
import { cents } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt, type FormId } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

const invented = vi.hoisted(() => ({ lines: {} as AddedLines }));
vi.mock('../../engine/added-lines', () => ({ addedLinesFor: () => invented.lines }));
// These invented amounts are on lines Form T691 cannot check yet, so its check is left out here.
// tests/engine/federal/minimum-tax.test.ts covers it.
vi.mock('../../engine/federal/minimum-tax', () => ({ checkMinimumTax: () => ({ owed: false }) }));
afterEach(() => { invented.lines = {}; });

const read = (path: string): unknown => JSON.parse(readFileSync(resolve(process.cwd(), path), 'utf8'));
const rateFiles = { federal: parseRateFile(read('data/2025/federal.json')), saskatchewan: parseRateFile(read('data/2025/saskatchewan.json')) };
const entries = {
  ...NO_ENTRIES,
  taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false, residentOfSaskatchewanAllYear: true,
  questions: Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false])),
  t4Slips: [{
    box10: 'SK', box14: '100000.00', box16: '4034.10', box16A: '396.00', box18: '1077.48', box20: null, box22: '20000.00',
    box24: null, box26: null, box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null, box55: null,
    hasOtherBoxesOrCodes: false,
  }],
};

const amounts = (names: readonly string[], amountOf: (index: number) => number): AddedLines => Object.fromEntries(names.map((name, index) => {
  const [form, line] = name.split(' ') as [MainForm, string];
  return [name, draft => worksheet(2025, form, undefined, draft.lines).money(line, 'Invented', cents(amountOf(index)), 'Invented', [{ input: 'test' }])];
}));
const $100 = (names: readonly string[]): AddedLines => amounts(names, () => 10_000);

function result(added: readonly string[] = []) {
  invented.lines = $100(added);
  const answer = calculateReturn(entries, rateFiles);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer.result;
}
const change = (added: readonly string[], form: FormId, total: string): number =>
  moneyAt(result(added), { form, line: total }) - moneyAt(result(), { form, line: total });

const all = (form: FormId, lines: string): string[] => lines.trim().split(/\s+/).map(line => `${form} ${line}`);

describe('each added line reaches its printed total', () => {
  // [lines, the total they belong to, +1 if added or -1 if subtracted]
  test.each<[string, FormId, string, string, 1 | -1]>([
    ['income, lines 2 to 20', 'T1', '10400 11400 11500 11600 11700 12000 12100 12200 12500 12600 12700 12800 12900 12905 12906 13000 13010', '15000', 1],
    ['self-employment, lines 22 to 26', 'T1', '13500 13700 13900 14100 14300', '15000', 1],
    ['deductions, lines 35 to 52', 'T1', '20805 21000 21300 21400 21500 21700 21900 22000 22100 22200 22400 22900 23100 23200', '23600', -1],
    ['deductions, lines 58 to 67', 'T1', '24400 24900 25000 25100 25200 25300 25395 25400 25500 25600', '26000', -1],
    ['credit amounts, lines 78 to 112', 'T1', '30100 30300 30400 30425 30450 30500 31000 31217 31220 31240 31270 31285 31300 31400 31600 31800 31900 32300 32400 32600 33200', '33500', 1],
    ['credits, lines 123 and 124', 'T1', '40425 40427', '42900', -1],
    ['foreign tax credit, line 129', 'T1', '40500', '40600', -1],
    ['credits, lines 135 to 137', 'T1', '41000 41200 41400', '42000', -1],
    ['taxes, lines 140 and 141', 'T1', '41500 41800', '42000', 1],
    ['payable, lines 144 and 145', 'T1', '42100 42120', '43500', 1],
    ['payments and credits, lines 154 to 165', 'T1', '45200 45300 45350 45355 45400 45600 45700 46900 47555 47556 47600 47900', '48200', 1],
    ['Saskatchewan amounts, lines 10 to 50', 'SK428', '58080 58120 58160 58200 58210 58220 58280 58305 58315 58316 58317 58340 58357 58360 58400 58440 58480 58520 58560 58640 58769', '58800', 1],
    ['Saskatchewan donations, line 56', 'SK428', '58969', '61500', 1],
    ['Saskatchewan split income and minimum tax', 'SK428', '61510 68', '82', 1],
    ['Saskatchewan credits, lines 59 to 81', 'SK428', '61499 61520 61540 70 73 63557 79 63640', '82', -1],
  ])('%s', (_name, form, lines, total, sign) => {
    for (const name of all(form, lines)) expect([name, change([name], form, total)]).toEqual([name, sign * 10_000]);
    const count = all(form, lines).length;
    expect(change(all(form, lines), form, total)).toBe(sign * 10_000 * count);
  });

  test('lines for information change nothing', () => {
    const extra = all('T1', '10105 10120 10130');
    for (const total of ['15000', '23300', '26000', '43500', '167']) expect(change(extra, 'T1', total)).toBe(0);
    expect(moneyAt(result(extra), { form: 'T1', line: '10130' })).toBe(10_000);
  });

  test('line 31260 uses line 1 plus line 2', () => {
    const line = result(['T1 10400']).lines.find(row => row.ref.line === '31260')!;
    expect(line.working).toBe('Lesser of $100,000.00 + $100.00 and $1,471.00');
    expect(line.basis.slice(0, 2)).toEqual([{ kind: 'line', ref: { form: 'T1', line: '10100' } }, { kind: 'line', ref: { form: 'T1', line: '10400' } }]);
  });

  test('a social benefits repayment lowers net income and is paid back on line 42200', () => {
    const added = ['T1 11900', 'T1 23500'];
    expect(change(added, 'T1', '15000')).toBe(10_000);
    expect(change(added, 'T1', '23600')).toBe(0); // $100.00 of benefits, all repaid
    expect(moneyAt(result(added), { form: 'T1', line: '42200' })).toBe(10_000);
  });

  test('each benefit reaches line 14700 and total income', () => {
    for (const line of ['14400', '14500', '14600']) {
      const added = [`T1 ${line}`, 'T1 23500', 'T1 25000'];
      expect([line, change(added, 'T1', '15000')]).toEqual([line, 10_000]);
      expect(moneyAt(result(added), { form: 'T1', line: '14700' })).toBe(10_000);
    }
  });

  const huge = (form: MainForm, line: string): AddedLines => amounts([`${form} ${line}`], () => 20_000_000);
  const totalWith = (added: AddedLines, form: FormId, total: string): number => {
    invented.lines = added;
    const answer = calculateReturn(entries, rateFiles);
    if (answer.status !== 'estimate') throw new Error(answer.status);
    return moneyAt(answer.result, { form, line: total });
  };

  test('deductions cannot take taxable income below zero', () => {
    expect(totalWith(huge('T1', '25500'), 'T1', '26000')).toBe(0);
  });

  // T1 row 130 and SK428 row 60 have no "if negative, enter 0".
  test.each<[MainForm, string, string, string]>([['T1', '40500', '128', '130'], ['SK428', '61499', '58', '60']])(
    '%s line %s can take the next row below zero, as printed', (form, line, above, row) => {
      expect(totalWith(huge(form, line), form, row)).toBe(moneyAt(result(), { form, line: above }) - 20_000_000);
    });

  test('credits cannot take tax below zero', () => {
    // "if negative, enter 0" on T1 lines 42900, 40600 and 41700, and on SK428 rows 67, 71, 74, 78, 80 and 82.
    for (const [line, total] of [['40425', '42900'], ['40500', '40600'], ['41000', '41700']] as const) expect(totalWith(huge('T1', line), 'T1', total)).toBe(0);
    for (const [line, total] of [['61520', '67'], ['70', '71'], ['73', '74'], ['63557', '78'], ['79', '80'], ['63640', '82']] as const) {
      expect(totalWith(huge('SK428', line), 'SK428', total)).toBe(0);
    }
  });
});

describe('a half-built item stops the return', () => {
  test.each([
    ['EI benefits without line 23500', ['T1 11900'], 'line 23500 must be worked out when line 11900'],
    ['OAS without line 23500', ['T1 11300'], 'line 23500 must be worked out when line 11300'],
    ['federal supplements without line 23500', ['T1 14600'], 'line 23500 must be worked out when line 14600'],
    ['social assistance without line 25000', ['T1 14500'], 'line 25000 must be worked out when line 14700'],
    // These also change other lines, so the forms do not ask for them yet.
    ['employer PRPP contributions, which lower the RRSP limit', ['T1 20810'], 'never used in the return: T1 20810'],
    ['donations without Schedule 9', ['T1 34900'], 'Schedule 9 line 22 is needed'],
    ['split income', ['T1 40424'], 'never used in the return: T1 40424'],
    ['a line that is not on the form', ['T1 99999'], 'never used in the return: T1 99999'],
  ])('%s', (_name, added, message) => {
    expect(() => result(added)).toThrow(message);
  });
});

// Every line the forms ask for, in the order it is printed, with a different amount on each.
const T1_ORDER = all('T1', `10105 10120 10130 10400 11300 11400 11500 11600 11700 11900 12000 12100 12200 12500 12600 12700 12800 12900
  12905 12906 13000 13010 13500 13700 13900 14100 14300 14400 14500 14600 20600 20805 21000 21200 21300 21400 21500 21700 21900 22000
  22100 22200 22400 22900 23100 23200 23500 24400 24900 25000 25100 25200 25300 25395 25400 25500 25600 30100 30300 30400 30425 30450
  30500 31000 31217 31220 31240 31270 31285 31300 31400 31600 31800 31900 32300 32400 32600 33200 40425 40427 40500 41000 41200 41400
  41500 41800`);
const SK428_ORDER = all('SK428', `58080 58120 58160 58200 58210 58220 58280 58305 58315 58316 58317 58340 58357 58360 58400 58440 58480
  58520 58560 58640 58769 58969 61499 61510 61520 61540 68 70 73 63557 79 63640`);
const STEP6_ORDER = all('T1', '42100 42120 45200 45300 45350 45355 45400 45600 45700 46900 47555 47556 47600 47900');

describe('added lines appear in printed order', () => {
  const order = [...T1_ORDER, ...SK428_ORDER, ...STEP6_ORDER];
  const FROM_T4 = ['T1 20600', 'T1 21200']; // the T4 in this file already gives these
  const everything = () => {
    invented.lines = amounts(order.filter(name => !FROM_T4.includes(name)), index => 101 + index);
    const answer = calculateReturn(entries, rateFiles);
    if (answer.status !== 'estimate') throw new Error(answer.status);
    return answer.result.lines;
  };

  test('in the return', () => {
    expect(everything().map(line => `${line.ref.form} ${line.ref.line}`).filter(name => order.includes(name))).toEqual(order);
  });

  // [form, total, the lines it adds as printed]
  test.each<[MainForm, string, string]>([
    ['T1', '21', '10100 10400 11300 11400 11500 11600 11700 11900 12000 12100 12200 12500 12600 12700 12800 12900 12905 12906 13000 13010'],
    ['T1', '27', '13500 13700 13900 14100 14300'],
    ['T1', '14700', '14400 14500 14600'],
    ['T1', '23300', '20700 20800 20805 21000 21200 21300 21400 21500 21700 21900 22000 22100 22200 22215 22400 22900 23100 23200'],
    ['T1', '25700', '24400 24900 25000 25100 25200 25300 25395 25400 25500 25600'],
    ['T1', '84', '30000 30100 30300 30400 30425 30450 30500'],
    ['T1', '96', '30800 31000 31200 31217 31220 31240 31260 31270 31285 31300'],
    ['T1', '98', '85 96 31400'],
    ['T1', '101', '98 31600 31800'],
    ['T1', '106', '101 31900 32300 32400 32600'],
    ['T1', '33500', '106 33200'],
    ['T1', '125', '122 40425 40427'],
    ['T1', '41600', '41000 41200 41400'],
    ['T1', '42000', '41700 41500 41800'],
    ['T1', '43500', '143 42100 42120 42200 42800'],
    ['T1', '48200', '43700 45200 45300 45350 45355 45400 45600 45700 46900 47555 47556 47600 47900'],
    ['SK428', '20', '58040 58080 58120 58160 58200 58210 58220'],
    ['SK428', '31', '58240 58280 58300 58305 58315 58316 58317 58340 58357'],
    ['SK428', '35', '32 58360 58400'],
    ['SK428', '38', '35 58440 58480'],
    ['SK428', '42', '38 58520 58560 58640'],
    ['SK428', '66', '63 61520 61540'],
  ])('%s line %s', (form, total, expected) => {
    const lines = everything();
    const at = (line: string) => lines.find(row => row.ref.form === form && row.ref.line === line && row.ref.part === undefined)!;
    const parts = expected.split(' ');
    expect(at(total).basis).toEqual(parts.map(line => ({ kind: 'line', ref: { form, line } })));
    const shown = parts.map(line => { const { value } = at(line); return value.kind === 'money' ? show(value.amount) : ''; });
    expect(at(total).working).toBe(`${shown.join(' + ')}. Any other line in this total is blank`);
  });
});

describe('the real list of added lines', () => {
  test('every registered line gets this person and these rates', async () => {
    const real = await vi.importActual<{ addedLinesFor: typeof addedLinesFor }>('../../engine/added-lines');
    const calls: unknown[] = [];
    const calculation = () => null;
    const made = real.addedLinesFor(entries as never, rateFiles, {
      'T1 12100': (...given) => { calls.push(given); return calculation; }, 'SK428 73': () => calculation,
    });
    expect(made).toEqual({ 'T1 12100': calculation, 'SK428 73': calculation });
    expect(calls).toEqual([[entries, rateFiles]]);
  });
});
