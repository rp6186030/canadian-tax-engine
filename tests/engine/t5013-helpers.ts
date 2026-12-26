// Invented amounts only. Sources and scope in docs/t5013-slips-2025.md.
import { expect } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt, type FormId } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
export const questions = Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false]));
export type Fields = Record<string, unknown>;
export const base = { ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions, t5013Conditions: true };
export const z = '0.00';
export const slip = (values: Fields = {}) => ({ box002: '0', hasOtherBoxesOrCodes: false, ...values });
export const one = (values: Fields) => ({ t5013Slips: [slip(values)] });
export const run = (changes: Fields) => calculateReturn({ ...base, ...changes }, files);
const ref = (form: FormId, line: string, part?: string) => ({ form, line, ...(part ? { part } : {}) });
export const input = (name: string) => ({ kind: 'input', name });
export const box = (key: string, index = 0) => input(`t5013Slips[${index}].${key}`);
export const rate = (id: string) => ({ kind: 'rate', year: 2025, jurisdiction: 'federal', id });
export const prior = (form: FormId, line: string, part?: string) => ({ kind: 'line', ref: ref(form, line, part) });
export function estimate(changes: Fields) {
  const answer = run(changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const amount = (line: string, form: FormId = 'T1', part?: string) => moneyAt(answer.result, ref(form, line, part));
  const check = (form: FormId, part: string | undefined, line: string, value: number, label: string, working: string, ...basis: object[]) =>
    expect(answer.result.lines).toContainEqual({ ref: ref(form, line, part), label, value: { kind: 'money', amount: value }, working, basis });
  const blank = (line: string, form: FormId = 'T1', part?: string) =>
    expect(answer.result.lines.map(row => row.ref)).not.toContainEqual(ref(form, line, part));
  return { ...answer, amount, check, blank };
}
export function invalid(changes: Fields, field?: string) {
  const answer = run(changes);
  expect(answer).toMatchObject({ status: 'invalid', ...(field ? { problems: expect.arrayContaining([expect.objectContaining({ field })]) } : {}) });
  expect(JSON.stringify(answer)).not.toMatch(/PrivateText|987654321|90071992547409|90,071,992,547,409/);
}
export function blocked(changes: Fields, code: string) {
  const answer = run(changes);
  expect(answer).toEqual({ status: 'unsupported', reasons: expect.arrayContaining([expect.objectContaining({ code })]) });
  expect(JSON.stringify(answer)).not.toMatch(/PrivateText|987654321/);
}
