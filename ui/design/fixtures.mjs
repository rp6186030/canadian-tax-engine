// Build-time only. Mirror tests/returns/engine.test.ts's blank-slip and ledger conventions.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { samples } from './catalog.mjs';

const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
export async function snapshotExamples(load) {
  const { calculateReturn } = await load('return');
  const { lineKey } = await load('result');
  const { parseRateFile } = await load('rate-file');
  const { NO_ENTRIES } = await load('input/sections/index');
  const { QUESTIONS } = await load('input/scope');
  const rates = Object.fromEntries(
    ['federal', 'saskatchewan'].map((k) => [k, parseRateFile(read('data/2025/' + k + '.json'))]),
  );
  function verify(path, hand, result, mode) {
    const actual = new Map(
      result.lines.map(({ ref, value }) => [
        lineKey(ref),
        value.kind === 'money' ? value.amount + ' cents' : 'count ' + value.count,
      ]),
    );
    for (const line of hand) {
      if (line.ratio !== undefined) continue; // Hand-only worksheet explanation.
      const key = lineKey(line);
      const expected =
        line.amount === undefined
          ? 'count ' + line.count
          : line.amount.replace('.', '').replace(/^0+(?=\d)/, '') + ' cents';
      if (mode === 'full' && !actual.has(key) && expected === '0 cents') continue;
      assert.equal(actual.get(key), expected, path + ' ' + key);
      actual.delete(key);
    }
    if (mode !== 'listed')
      for (const [key, value] of actual) assert(mode === 'full' && value === '0 cents', path + ' missing ' + key);
  }
  return Object.entries(samples).map(([path, title]) => {
    const { input, lines, benefitLines, expect, compare } = read('tests/returns/' + path + '.json');
    const answer = calculateReturn(
      {
        ...NO_ENTRIES,
        taxYear: 2025,
        maritalStatus: 'single',
        hasDependants: false,
        residentOfSaskatchewanAllYear: true,
        questions: Object.fromEntries(Object.keys(QUESTIONS).map((id) => [id, false])),
        ...input,
        t4Slips: (input.t4Slips ?? []).map((slip) => ({
          box16: null,
          box16A: null,
          box18: null,
          box20: null,
          box22: null,
          box24: null,
          box26: null,
          box44: null,
          box52: null,
          box55: null,
          box28: { cppQpp: false, ei: false, ppip: false },
          hasOtherBoxesOrCodes: false,
          ...slip,
        })),
      },
      rates,
    );
    if (expect) {
      assert.equal(answer.status, 'unsupported', path);
      assert.deepEqual(
        answer.reasons.map((r) => r.code),
        [expect],
        path,
      );
      return { path, title, input, lines: [], stop: answer.reasons[0].message };
    }
    assert.equal(answer.status, 'estimate', path);
    verify(path, lines, answer.result, compare ?? 'full');
    assert.equal(Boolean(answer.benefits), Boolean(benefitLines), path);
    if (benefitLines) {
      assert.equal(answer.benefits.status, 'estimate', path);
      verify(path, benefitLines, answer.benefits.result, 'exact');
    }
    return { path, title, input, lines, benefitLines, checklist: answer.checklist };
  });
}
