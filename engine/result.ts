import { cents, formatDollars, type Cents } from './money';
import type { Jurisdiction } from './rate-file';

export type FormId = 'T1' | 'S7' | 'S8' | 'T2204' | '5000-D1' | 'SK428';
export type LineRef = { readonly form: FormId; readonly part?: string; readonly line: string };
export type Basis =
  | { readonly kind: 'line'; readonly ref: LineRef }
  | { readonly kind: 'rate'; readonly year: number; readonly jurisdiction: Jurisdiction; readonly id: string }
  | { readonly kind: 'input'; readonly name: string };
export type LineValue =
  | { readonly kind: 'money'; readonly amount: Cents }
  | { readonly kind: 'count'; readonly count: number };
export type ResultLine = {
  readonly ref: LineRef;
  readonly label: string;
  readonly value: LineValue;
  readonly working: string;
  readonly basis: readonly Basis[];
};
export type Result = { readonly lines: readonly ResultLine[] };

export function lineKey(ref: LineRef): string {
  // Tuple encoding escapes separators and distinguishes absent parts from empty ones.
  return JSON.stringify([ref.form, ref.part ?? null, ref.line]);
}

function lineName(ref: LineRef): string {
  return `${ref.form}${ref.part === undefined ? '' : ` Part ${ref.part}`} line ${JSON.stringify(ref.line)}`;
}

function requireText(text: string, field: string, owner: LineRef): void {
  if (text.trim().length === 0) throw new Error(`${lineName(owner)}: ${field} must not be empty`);
}

function copyRef(ref: LineRef, field: string, owner: LineRef): LineRef {
  requireText(ref.line, `${field}.line`, owner);
  if (ref.part !== undefined) requireText(ref.part, `${field}.part`, owner);
  return Object.freeze(ref.part === undefined
    ? { form: ref.form, line: ref.line }
    : { form: ref.form, part: ref.part, line: ref.line });
}

export function createResult(lines: readonly ResultLine[]): Result {
  const seen = new Set<string>();
  const copies = lines.map(line => {
    const ref = copyRef(line.ref, 'ref', line.ref);
    const key = lineKey(ref);
    if (seen.has(key)) throw new Error(`${lineName(ref)}: duplicate line key`);
    requireText(line.label, 'label', ref);
    requireText(line.working, 'working', ref);
    const value = line.value;
    if (value.kind === 'money' && !Number.isSafeInteger(value.amount)) {
      throw new Error(`${lineName(ref)}: value.amount must be a safe integer`);
    }
    if (value.kind === 'count' && (!Number.isSafeInteger(value.count) || value.count < 0)) {
      throw new Error(`${lineName(ref)}: value.count must be a non-negative safe integer`);
    }
    if (line.basis.length === 0) throw new Error(`${lineName(ref)}: basis must not be empty`);
    const basis = line.basis.map((entry, index): Basis => {
      const field = `basis[${index}]`;
      switch (entry.kind) {
        case 'line': {
          const basisRef = copyRef(entry.ref, `${field}.ref`, ref);
          if (!seen.has(lineKey(basisRef))) {
            throw new Error(`${lineName(ref)}: ${field}.ref ${lineName(basisRef)} must name an earlier line in the result`);
          }
          return Object.freeze({ kind: 'line', ref: basisRef });
        }
        case 'rate':
          requireText(entry.id, `${field}.id`, ref);
          return Object.freeze({ kind: 'rate', year: entry.year, jurisdiction: entry.jurisdiction, id: entry.id });
        case 'input':
          requireText(entry.name, `${field}.name`, ref);
          return Object.freeze({ kind: 'input', name: entry.name });
      }
    });
    seen.add(key);
    return Object.freeze({
      ref,
      label: line.label,
      value: Object.freeze(value.kind === 'money'
        ? { kind: 'money' as const, amount: cents(value.amount) }
        : { kind: 'count' as const, count: value.count === 0 ? 0 : value.count }),
      working: line.working,
      basis: Object.freeze(basis),
    });
  });
  return Object.freeze({ lines: Object.freeze(copies) });
}

export function getLine(result: Result, ref: LineRef): ResultLine {
  const line = result.lines.find(candidate => lineKey(candidate.ref) === lineKey(ref));
  if (line === undefined) throw new Error(`${lineName(ref)}: line is missing from result`);
  return line;
}

export function moneyAt(result: Result, ref: LineRef): Cents {
  const line = getLine(result, ref);
  if (line.value.kind !== 'money') throw new Error(`${lineName(ref)}: value is a count, not money`);
  return line.value.amount;
}

export function formatResult(result: Result): string {
  return result.lines.map(line => {
    const value = line.value.kind === 'money' ? formatDollars(line.value.amount) : String(line.value.count);
    return `${lineName(line.ref)} | ${line.label} | ${value} | ${line.working}`;
  }).join('\n');
}
