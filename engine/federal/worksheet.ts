// Shared by the federal and Saskatchewan calculations: who may be calculated, rate lookups and
// writing form lines.
import type { InputCheck, TaxInput } from '../input/types';
import { add, formatDollars, type Cents } from '../money';
import type { GrossUpRate, Rate } from '../rate';
import type { Bracket, Jurisdiction, RateFile, RateValue } from '../rate-file';
import type { Basis, FormId, LineRef, ResultLine } from '../result';

export type LineAmount = { readonly ref: LineRef; readonly amount: Cents };
type RateSource = { readonly rateId: string; readonly jurisdiction: Jurisdiction };
type InputSource = { readonly input: string };
export type Source = { readonly ref: LineRef } | RateSource | InputSource;

export type Rates = {
  readonly amount: (id: string) => RateSource & { readonly amount: Cents };
  readonly rate: (id: string) => RateSource & { readonly rate: Rate };
  readonly grossUpRate: (id: string) => RateSource & { readonly grossUpRate: GrossUpRate };
  // The bracket an income falls in: more than `over`, up to and including `upTo`.
  readonly bracketFor: (id: string, income: Cents) => RateSource & { readonly bracket: Bracket };
  readonly monthRow: (id: string, columns: readonly string[], month: number) => RateSource & { readonly amounts: readonly Cents[] };
};

// Contribution forms are the same at 65 or older; only the age credits are missing from the full
// return. Every other unsupported reason stops here, so a new reason is refused by default.
const REASON_ALLOWED = 'AGE_65_OR_OLDER';

export function inputForContributions(check: InputCheck): TaxInput {
  if (check.status === 'invalid') throw new Error('Cannot calculate: the entry is invalid.');
  if (check.status === 'supported') return check.input;
  const blocked = check.reasons.filter(reason => reason.code !== REASON_ALLOWED).map(reason => reason.code);
  if (blocked.length > 0) throw new Error(`Cannot calculate: not supported (${blocked.join(', ')}).`);
  return check.unsupportedInput;
}

export function federalRates(file: RateFile, taxYear: number): Rates {
  return ratesFor('federal', file, taxYear);
}

export function ratesFor(jurisdiction: Jurisdiction, file: RateFile, taxYear: number): Rates {
  if (file.jurisdiction !== jurisdiction || file.year !== taxYear) {
    throw new Error(`Expected the ${taxYear} ${jurisdiction} rate file, got ${file.year} ${file.jurisdiction}.`);
  }
  function find<K extends RateValue['kind']>(id: string, kind: K): Extract<RateValue, { kind: K }> {
    const value = Object.hasOwn(file.values, id) ? file.values[id] : undefined;
    if (value === undefined || value.kind !== kind) throw new Error(`Rate file: ${id} must be present with kind ${kind}.`);
    return value as Extract<RateValue, { kind: K }>;
  }
  return {
    amount: id => ({ rateId: id, jurisdiction, amount: find(id, 'amount').amount }),
    rate: id => ({ rateId: id, jurisdiction, rate: find(id, 'rate').rate }),
    grossUpRate: id => ({ rateId: id, jurisdiction, grossUpRate: find(id, 'grossUpRate').grossUpRate }),
    bracketFor: (id, income) => {
      if (income < 0) throw new Error(`${id}: income cannot be negative.`);
      const bracket = find(id, 'brackets').brackets.find(b => b.upTo === null || income <= b.upTo);
      if (bracket === undefined) throw new Error(`Rate file: ${id} has no bracket for this income.`);
      return { rateId: id, jurisdiction, bracket };
    },
    monthRow: (id, columns, month) => {
      const table = find(id, 'monthTable');
      const row = table.rows[month];
      if (row === undefined) throw new Error(`Rate file: ${id} has no row for ${month} months.`);
      const amounts = columns.map(column => {
        const amount = row[table.columns.indexOf(column)];
        if (amount === undefined) throw new Error(`Rate file: ${id} has no column ${column}.`);
        return amount;
      });
      return { rateId: id, jurisdiction, amounts };
    },
  };
}

function toBasis(source: Source, year: number): Basis {
  if ('ref' in source) return { kind: 'line', ref: source.ref };
  if ('rateId' in source) return { kind: 'rate', year, jurisdiction: source.jurisdiction, id: source.rateId };
  return { kind: 'input', name: source.input };
}

export type Worksheet = {
  readonly form: FormId;
  readonly lines: ResultLine[];
  readonly money: (line: string, label: string, amount: Cents, working: string, sources: readonly Source[]) => LineAmount;
  readonly count: (line: string, label: string, count: number, working: string, sources: readonly Source[]) => { readonly ref: LineRef };
};

// Writes lines for one part of one form. Parts of the same form can share one list.
export function worksheet(year: number, form: FormId, part?: string, lines: ResultLine[] = []): Worksheet {
  const refTo = (line: string): LineRef => (part === undefined ? { form, line } : { form, part, line });
  return {
    form,
    lines,
    money: (line, label, amount, working, sources) => {
      const ref = refTo(line);
      lines.push({ ref, label, value: { kind: 'money', amount }, working, basis: sources.map(s => toBasis(s, year)) });
      return { ref, amount };
    },
    count: (line, label, count, working, sources) => {
      const ref = refTo(line);
      lines.push({ ref, label, value: { kind: 'count', count }, working, basis: sources.map(s => toBasis(s, year)) });
      return { ref };
    },
  };
}

export const show = formatDollars;

const nameOf = ({ form, part, line }: LineRef, here: FormId): string =>
  `${form === here ? 'Line' : `${form}${part === undefined ? '' : ` ${part}`} line`} ${line}`;

// A printed "Add lines" row. parts are the lines that are not blank, in printed order.
export function addLines(sheet: Worksheet, line: string, label: string, parts: readonly LineAmount[]): LineAmount {
  const [only] = parts;
  if (only === undefined) throw new Error(`Line ${line} has nothing to add.`);
  const working = parts.length === 1 ? nameOf(only.ref, sheet.form) : parts.map(part => show(part.amount)).join(' + ');
  return sheet.money(line, label, add(...parts.map(part => part.amount)), `${working}. Any other line in this total is blank`, parts);
}
