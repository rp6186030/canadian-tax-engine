// Runs the engine on every hand-worked return and compares every line to the cent.
// If this fails, fix the engine or show from the CRA form that the return is wrong. Never copy
// the engine's number into a return.
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import { QUESTIONS } from '../../engine/input/scope';
import { parseRateFile } from '../../engine/rate-file';
import { calculateReturn } from '../../engine/return';
import { lineKey, type FormId } from '../../engine/result';

type HandLine = { form: FormId; part?: string; line: string; amount?: string; count?: number; ratio?: string; working: string };
type HandReturn = {
  input: { birthYear: number; birthMonth: number; t4Slips: Record<string, string>[]; rrsp: Record<string, string | null> | null };
  lines: HandLine[];
};

const read = (path: string): unknown => JSON.parse(readFileSync(resolve(process.cwd(), path), 'utf8'));
const rateFiles = {
  federal: parseRateFile(read('data/2025/federal.json')),
  saskatchewan: parseRateFile(read('data/2025/saskatchewan.json')),
};

// Everyone in these returns is in scope. A box the return leaves out is blank on the slip.
const entries = ({ birthYear, birthMonth, t4Slips, rrsp }: HandReturn['input']) => ({
  taxYear: 2025, birthYear, birthMonth, maritalStatus: 'single', hasDependants: false, residentOfSaskatchewanAllYear: true,
  rrsp, questions: Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false])),
  t4Slips: t4Slips.map(slip => ({
    box16: null, box16A: null, box18: null, box20: null, box22: null, box24: null, box26: null, box44: null, box52: null, box55: null,
    box28: { cppQpp: false, ei: false, ppip: false }, hasOtherBoxesOrCodes: false, ...slip,
  })),
});

const toCents = (text: string): number => Number(text.replace('.', ''));

describe('the engine matches the hand-worked returns', () => {
  const files = readdirSync(resolve(process.cwd(), 'tests/returns')).filter(name => name.endsWith('.json')).sort();
  test('all 18 returns are here', () => expect(files).toHaveLength(18));

  test.each(files)('%s', name => {
    const hand = read(`tests/returns/${name}`) as HandReturn;
    const answer = calculateReturn(entries(hand.input), rateFiles);
    if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));

    const byEngine = Object.fromEntries(answer.result.lines.map(({ ref, value }) =>
      [lineKey(ref), value.kind === 'money' ? `${value.amount} cents` : `count ${value.count}`]));
    const byHand = Object.fromEntries(hand.lines.flatMap(line => {
      const key = lineKey(line.part === undefined ? { form: line.form, line: line.line } : { form: line.form, part: line.part, line: line.line });
      // The one ratio (5000-D1 line 30000 worksheet, row 7) is not an amount. Row 9 uses it.
      if (line.ratio !== undefined) return [];
      return [[key, line.amount === undefined ? `count ${line.count}` : `${toCents(line.amount)} cents`] as const];
    }));

    // Every line both have must match exactly, and a count of months must not turn into money.
    const shared = Object.keys(byHand).filter(key => key in byEngine);
    expect(Object.fromEntries(shared.map(key => [key, byEngine[key]]))).toEqual(Object.fromEntries(shared.map(key => [key, byHand[key]])));
    // A line only one of them wrote down must be zero, such as a claim nobody made.
    const onlyOne = [
      ...Object.keys(byHand).filter(key => !(key in byEngine)).map(key => [key, byHand[key]]),
      ...Object.keys(byEngine).filter(key => !(key in byHand)).map(key => [key, byEngine[key]]),
    ];
    if (process.env['SHOW_LINES']) console.log(name, shared.length, JSON.stringify(onlyOne));
    expect(onlyOne.filter(([, value]) => value !== '0 cents')).toEqual([]);
    expect(shared.length).toBeGreaterThan(130);
  });
});
