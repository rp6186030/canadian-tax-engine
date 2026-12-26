import { cents, formatDollars, type Cents } from './money';
import type { Jurisdiction } from './rate-file';

export const FORM_IDS = ['T1', 'T1-M', 'T1223', 'T2222', 'S7', 'S8', 'Schedule 15', 'T2204', '5000-D1', 'SK428', '5008-D', 'Schedule SK(S12)', 'SK479', 'Schedule 11', 'Schedule SK(S11)', 'Schedule 9', 'Schedule 12', 'Schedule 2', 'Schedule SK(S2)', 'Schedule 5', 'Schedule 6', 'T4E', 'Schedule 3', 'T2091(IND)', 'T1436', 'T657', 'T936', 'T1212', 'T777', 'T778', 'T929', 'T776', 'T2125', 'T2042', 'T1163', 'T1175', 'T1A', 'GST370', 'T1032', 'T2205', 'T2209', 'T2036', 'T691', 'CCB', 'CGEB'] as const;
export type FormId = (typeof FORM_IDS)[number];
// part is the complete printed name, such as Part 3 or Line 30000 worksheet.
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
declare const resultBrand: unique symbol;
export type Result = { readonly [resultBrand]: true; readonly lines: readonly ResultLine[] };

export function lineKey(ref: LineRef): string {
  // Tuple encoding escapes separators and distinguishes absent parts from empty ones.
  return JSON.stringify([ref.form, ref.part ?? null, ref.line]);
}

// The same answer as comparing two keys, without building them for every line that is searched.
export const sameLine = (a: LineRef, b: LineRef): boolean =>
  a.line === b.line && a.form === b.form && a.part === b.part;

function visible(text: string): string {
  return text.trim() === "" ? JSON.stringify(text) : text;
}

function lineName(ref: LineRef): string {
  return `${ref.form}${ref.part === undefined ? "" : `, ${visible(ref.part)}`}, line ${visible(ref.line)}`;
}

function invalid(value: never, field: string, owner: LineRef): never {
  throw new Error(`${lineName(owner)}: ${field} is invalid (${JSON.stringify(value)})`);
}

function dense(values: readonly unknown[], field: string): void {
  for (let index = 0; index < values.length; index++) {
    if (!Object.hasOwn(values, index)) throw new Error(`${field}[${index}]: missing entry (sparse array)`);
  }
}

function requireText(text: string, field: string, owner: LineRef): void {
  if (text.replace(/[\s\p{Cf}]/gu, "").length === 0) throw new Error(`${lineName(owner)}: ${field} must not be empty`);
  if (/[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069|]/u.test(text)) throw new Error(`${lineName(owner)}: ${field} contains a control character or separator`);
  if (text !== text.trim()) throw new Error(`${lineName(owner)}: ${field} has surrounding whitespace`);
}

function copyRef(ref: LineRef, field: string, owner: LineRef): LineRef {
  if (!FORM_IDS.includes(ref.form)) throw new Error(`${lineName(owner)}: ${field}.form is invalid (${JSON.stringify(ref.form)})`);
  requireText(ref.line, `${field}.line`, owner);
  if (ref.part !== undefined) requireText(ref.part, `${field}.part`, owner);
  return Object.freeze(ref.part === undefined
    ? { form: ref.form, line: ref.line }
    : { form: ref.form, part: ref.part, line: ref.line });
}

export function createResult(lines: readonly ResultLine[]): Result {
  return checkedResult(lines, new Set());
}

// The completed tax return is an earlier source, but none of its lines belongs in the benefit ledger.
export function createBenefitResult(tax: Result, lines: readonly ResultLine[]): Result {
  if (lines.some(({ ref }) => ref.form !== 'CCB' && ref.form !== 'CGEB')) throw new Error('Expected benefit lines only.');
  return checkedResult(lines, new Set(tax.lines.map(({ ref }) => lineKey(ref))));
}

function checkedResult(lines: readonly ResultLine[], seen: Set<string>): Result {
  dense(lines, "lines");
  const copies = lines.map(line => {
    const ref = copyRef(line.ref, 'ref', line.ref);
    const key = lineKey(ref);
    if (seen.has(key)) throw new Error(`${lineName(ref)}: duplicate line key`);
    requireText(line.label, 'label', ref);
    requireText(line.working, 'working', ref);
    const raw = line.value;
    let value: LineValue;
    switch (raw.kind) {
      case "money": value = { kind: "money", amount: raw.amount }; break;
      case "count": value = { kind: "count", count: raw.count }; break;
      default: return invalid(raw, "value.kind", ref);
    }
    if (value.kind === 'money' && !Number.isSafeInteger(value.amount)) {
      throw new Error(`${lineName(ref)}: value.amount must be a safe integer`);
    }
    if (value.kind === 'count' && (!Number.isSafeInteger(value.count) || value.count < 0)) {
      throw new Error(`${lineName(ref)}: value.count must be a non-negative safe integer`);
    }
    dense(line.basis, `${lineName(ref)}: basis`);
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
          if (!Number.isInteger(entry.year) || entry.year < 1000 || entry.year > 9999) {
            throw new Error(`${lineName(ref)}: ${field}.year must be a 4-digit integer`);
          }
          switch (entry.jurisdiction) {
            case "federal": case "saskatchewan": break;
            default: invalid(entry.jurisdiction, `${field}.jurisdiction`, ref);
          }
          requireText(entry.id, `${field}.id`, ref);
          return Object.freeze({ kind: 'rate', year: entry.year, jurisdiction: entry.jurisdiction, id: entry.id });
        case 'input':
          requireText(entry.name, `${field}.name`, ref);
          return Object.freeze({ kind: 'input', name: entry.name });
        default: return invalid(entry, `${field}.kind`, ref);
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
  return Object.freeze({ lines: Object.freeze(copies) }) as Result;
}

export function getLine(result: Result, ref: LineRef): ResultLine {
  const line = result.lines.find(candidate => sameLine(candidate.ref, ref));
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
