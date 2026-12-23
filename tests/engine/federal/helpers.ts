import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect } from 'vitest';
import { checkInput } from '../../../engine/input/check-input';
import { QUESTIONS } from '../../../engine/input/scope';
import { NO_ENTRIES } from '../../../engine/input/sections/index';
import type { InputCheck } from '../../../engine/input/types';
import { formatDollars } from '../../../engine/money';
import { parseRateFile, type RateFile } from '../../../engine/rate-file';
import type { ResultLine } from '../../../engine/result';

type Loose = Record<string, unknown>;

export function rawRates(): { values: Record<string, Loose> } & Loose {
  return JSON.parse(readFileSync(fileURLToPath(new URL('../../../data/2025/federal.json', import.meta.url)), 'utf8'));
}
export const rates: RateFile = parseRateFile(rawRates());

// An invented person. Slips start empty, so each test states every box it relies on.
export function person(slips: readonly Loose[], changes: Loose = {}): InputCheck {
  return checkInput({
    taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
    residentOfSaskatchewanAllYear: true, ...NO_ENTRIES,
    questions: Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false])),
    t4Slips: slips.map(slip => ({
      box10: 'SK', box14: '0.00', box16: null, box16A: null, box18: null, box20: null, box22: null,
      box24: '0.00', box26: '0.00', box28: { cppQpp: false, ei: false, ppip: false },
      box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false, ...slip,
    })),
    ...changes,
  });
}

export function shown(lines: readonly ResultLine[]): Record<string, string | number> {
  const names = lines.map(line => line.ref.line);
  expect(new Set(names).size).toBe(names.length);
  return Object.fromEntries(lines.map(line => [
    line.ref.line, line.value.kind === 'money' ? formatDollars(line.value.amount) : line.value.count,
  ]));
}

// Every line's sources, in short form: "Part 3/7" or "7" for a line, "rate:id", "input:name".
export function sources(lines: readonly ResultLine[]): Record<string, string> {
  return Object.fromEntries(lines.map(line => [line.ref.line, line.basis.map(basis => {
    if (basis.kind === 'rate') return `rate:${basis.year}:${basis.jurisdiction}:${basis.id}`;
    if (basis.kind === 'input') return `input:${basis.name}`;
    return basis.ref.part === undefined ? basis.ref.line : `${basis.ref.part}/${basis.ref.line}`;
  }).join(', ')]));
}

export function workings(lines: readonly ResultLine[]): Record<string, string> {
  return Object.fromEntries(lines.map(line => [line.ref.line, line.working]));
}
