import { cents, parseDollars, ZERO, type Cents } from './money';
import { parseRate, type GrossUpRate, type Rate } from './rate';

export type Jurisdiction = 'federal' | 'saskatchewan';
export type Source = {
  readonly url: string;
  readonly form: string;
  readonly location: string;
  readonly dateChecked: string;
};
type Common = { readonly description: string; readonly source: Source };
export type RateValue = Common & (
  | { readonly kind: 'amount'; readonly amount: Cents }
  | { readonly kind: 'rate'; readonly rate: Rate }
  | { readonly kind: 'grossUpRate'; readonly grossUpRate: GrossUpRate }
  | { readonly kind: 'multiplier'; readonly multiplier: { readonly text: string; readonly numerator: Cents; readonly denominator: Cents } }
  | { readonly kind: 'date'; readonly date: string }
  | { readonly kind: 'brackets'; readonly brackets: readonly Bracket[] }
  | {
      readonly kind: 'monthTable';
      readonly columns: readonly string[];
      readonly rows: readonly (readonly Cents[])[];
    }
);
export type Bracket = {
  readonly over: Cents;
  readonly upTo: Cents | null;
  readonly rate: Rate;
  readonly constant: Cents;
};
export type RateFile = {
  readonly year: number;
  readonly jurisdiction: Jurisdiction;
  readonly values: Readonly<Record<string, RateValue>>;
};
export type RateFiles = { readonly federal: RateFile; readonly saskatchewan: RateFile };

type JsonObject = Readonly<Record<string, unknown>>;

const TOP_LEVEL_KEYS = ['year', 'jurisdiction', 'values'] as const;
const SOURCE_KEYS = ['url', 'form', 'location', 'dateChecked'] as const;
const BRACKET_KEYS = ['over', 'upTo', 'rate', 'constant'] as const;
const MONTH_ROW_KEYS = ['months', 'amounts'] as const;
const ALLOWED_HOSTS = ['canada.ca', 'saskatchewan.ca'] as const;
// Value IDs are quoted in calculation results, so keep them plain alphanumeric identifiers.
const VALUE_ID_PATTERN = /^[A-Za-z][A-Za-z0-9]*$/;
const KIND_KEYS: Readonly<Record<RateValue['kind'], readonly string[]>> = {
  amount: ['kind', 'description', 'source', 'amount'],
  rate: ['kind', 'description', 'source', 'rate'],
  grossUpRate: ['kind', 'description', 'source', 'grossUpRate'],
  multiplier: ['kind', 'description', 'source', 'multiplier'],
  date: ['kind', 'description', 'source', 'date'],
  brackets: ['kind', 'description', 'source', 'brackets'],
  monthTable: ['kind', 'description', 'source', 'columns', 'rows'],
};

function isPlainObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function joinPath(base: string, key: string): string {
  const safe = /^[A-Za-z0-9_-]+$/.test(key);
  if (base === '') return safe ? key : `[${JSON.stringify(key)}]`;
  return safe ? `${base}.${key}` : `${base}[${JSON.stringify(key)}]`;
}

function checkObjectKeys(
  obj: JsonObject,
  path: string,
  allowedKeys: readonly string[],
  errors: string[],
): void {
  for (const key of allowedKeys) {
    if (!Object.hasOwn(obj, key)) {
      errors.push(`${joinPath(path, key)}: missing required key`);
    }
  }
  for (const key of Object.keys(obj)) {
    if (!allowedKeys.includes(key)) {
      errors.push(`${joinPath(path, key)}: unknown key`);
    }
  }
}

function parseNonEmptyText(value: unknown, path: string, errors: string[]): string | undefined {
  if (typeof value !== 'string' || value.trim().length === 0) {
    errors.push(`${path}: must be a non-empty string`);
    return undefined;
  }
  return value;
}

function parseMoneyField(value: unknown, path: string, errors: string[]): Cents | undefined {
  if (typeof value !== 'string') {
    errors.push(`${path}: must be a money string (e.g. "57375.00"), got ${describeType(value)}`);
    return undefined;
  }
  let parsed: Cents;
  try {
    parsed = parseDollars(value);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    errors.push(`${path}: ${detail}`);
    return undefined;
  }
  // Reject negative values and "-0.00" because form amounts, brackets, and tables are >= 0.
  if (parsed < ZERO || value.startsWith('-')) {
    errors.push(`${path}: must be zero or positive`);
    return undefined;
  }
  return parsed;
}

function parseRateField(value: unknown, path: string, errors: string[]): Rate | undefined {
  if (typeof value !== 'string') {
    errors.push(`${path}: must be a rate string (e.g. "14.5%"), got ${describeType(value)}`);
    return undefined;
  }
  try {
    return parseRate(value);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    errors.push(`${path}: ${detail}`);
    return undefined;
  }
}

function describeType(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

function parseGrossUpField(value: unknown, path: string, errors: string[]): GrossUpRate | undefined {
  if (typeof value !== 'string') {
    errors.push(`${path}: must be a gross-up percentage string, got ${describeType(value)}`);
    return undefined;
  }
  try {
    return parseRate(value, { kind: 'grossUpRate' });
  } catch (err) {
    errors.push(`${path}: ${err instanceof Error ? err.message : String(err)}`);
    return undefined;
  }
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return isLeap ? 29 : 28;
  }
  if (month === 4 || month === 6 || month === 9 || month === 11) return 30;
  return 31;
}

function parseCalendarDate(value: unknown, path: string, errors: string[]): string | undefined {
  if (typeof value !== 'string') {
    errors.push(`${path}: must be a YYYY-MM-DD date string`);
    return undefined;
  }
  const match = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(value);
  if (match === null) {
    errors.push(`${path}: must be a YYYY-MM-DD calendar date`);
    return undefined;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    errors.push(`${path}: "${value}" is not a real calendar date`);
    return undefined;
  }
  return value;
}

function isAllowedHost(host: string): boolean {
  for (const allowed of ALLOWED_HOSTS) {
    if (host === allowed || host.endsWith(`.${allowed}`)) return true;
  }
  return false;
}

// Strict parser so engine/ stays pure ES2022 without DOM or Node URL types.
function parseOfficialUrl(value: unknown, path: string, errors: string[]): string | undefined {
  if (typeof value !== 'string' || value.length === 0) {
    errors.push(`${path}: must be a non-empty https URL`);
    return undefined;
  }
  // Reject control characters, whitespace, and backslashes to prevent authority-parsing ambiguity.
  if (/[\u0000-\u0020\u007f\\\s]/.test(value)) {
    errors.push(`${path}: must not contain whitespace, control characters, or backslashes`);
    return undefined;
  }
  if (value.slice(0, 8).toLowerCase() !== 'https://') {
    errors.push(`${path}: must use the https:// scheme`);
    return undefined;
  }
  const afterScheme = value.slice('https://'.length);
  const boundaryMatch = /[/?#]/.exec(afterScheme);
  const authority = boundaryMatch === null ? afterScheme : afterScheme.slice(0, boundaryMatch.index);
  if (authority.length === 0) {
    errors.push(`${path}: missing hostname`);
    return undefined;
  }
  if (authority.includes('@')) {
    errors.push(`${path}: must not contain credentials`);
    return undefined;
  }
  const colonIndex = authority.indexOf(':');
  let rawHost = authority;
  if (colonIndex >= 0) {
    rawHost = authority.slice(0, colonIndex);
    const rawPort = authority.slice(colonIndex + 1);
    if (!/^[1-9][0-9]{0,4}$/.test(rawPort) || Number(rawPort) > 65535) {
      errors.push(`${path}: invalid port in URL`);
      return undefined;
    }
  }
  const host = rawHost.toLowerCase();
  const labels = host.split('.');
  const validHost = host.length <= 253
    && labels.every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label));
  if (!validHost) {
    errors.push(`${path}: invalid hostname`);
    return undefined;
  }
  if (!isAllowedHost(host)) {
    errors.push(`${path}: hostname "${host}" must be canada.ca, saskatchewan.ca, or a subdomain`);
    return undefined;
  }
  return value;
}

function parseSource(value: unknown, path: string, errors: string[]): Source | undefined {
  if (!isPlainObject(value)) {
    errors.push(`${path}: must be an object`);
    return undefined;
  }
  checkObjectKeys(value, path, SOURCE_KEYS, errors);
  const url = Object.hasOwn(value, 'url')
    ? parseOfficialUrl(value['url'], `${path}.url`, errors)
    : undefined;
  const form = Object.hasOwn(value, 'form')
    ? parseNonEmptyText(value['form'], `${path}.form`, errors)
    : undefined;
  const location = Object.hasOwn(value, 'location')
    ? parseNonEmptyText(value['location'], `${path}.location`, errors)
    : undefined;
  const dateChecked = Object.hasOwn(value, 'dateChecked')
    ? parseCalendarDate(value['dateChecked'], `${path}.dateChecked`, errors)
    : undefined;
  if (url === undefined || form === undefined || location === undefined || dateChecked === undefined) {
    return undefined;
  }
  return { url, form, location, dateChecked };
}

function parseBrackets(
  value: unknown,
  path: string,
  errors: string[],
): readonly Bracket[] | undefined {
  if (!Array.isArray(value) || value.length === 0) {
    errors.push(`${path}: must be a non-empty array`);
    return undefined;
  }
  const parsed: Bracket[] = [];
  let prevUpTo: Cents | undefined;
  let allValid = true;

  for (let i = 0; i < value.length; i += 1) {
    const item = value[i];
    const itemPath = `${path}[${i}]`;
    const isLast = i === value.length - 1;
    if (!isPlainObject(item)) {
      errors.push(`${itemPath}: must be an object`);
      prevUpTo = undefined;
      allValid = false;
      continue;
    }
    checkObjectKeys(item, itemPath, BRACKET_KEYS, errors);
    const over = Object.hasOwn(item, 'over')
      ? parseMoneyField(item['over'], `${itemPath}.over`, errors)
      : undefined;
    let upTo: Cents | null | undefined;
    if (Object.hasOwn(item, 'upTo')) {
      const rawUpTo = item['upTo'];
      if (rawUpTo === null) {
        upTo = null;
      } else {
        upTo = parseMoneyField(rawUpTo, `${itemPath}.upTo`, errors);
      }
    }
    const rate = Object.hasOwn(item, 'rate')
      ? parseRateField(item['rate'], `${itemPath}.rate`, errors)
      : undefined;
    // Constant is copied from the CRA form; never derive or cross-check it by summing.
    const constant = Object.hasOwn(item, 'constant')
      ? parseMoneyField(item['constant'], `${itemPath}.constant`, errors)
      : undefined;

    if (i === 0 && over !== undefined && over !== ZERO) {
      errors.push(`${itemPath}.over: first bracket must start at 0.00`);
      allValid = false;
    }
    if (i > 0 && over !== undefined && prevUpTo !== undefined && over !== prevUpTo) {
      errors.push(`${itemPath}.over: must equal previous bracket upTo to stay contiguous`);
      allValid = false;
    }
    if (!isLast && upTo === null) {
      errors.push(`${itemPath}.upTo: only the last bracket may have upTo null`);
      allValid = false;
    }
    if (isLast && upTo !== undefined && upTo !== null) {
      errors.push(`${itemPath}.upTo: last bracket must have upTo null`);
      allValid = false;
    }
    if (over !== undefined && upTo !== undefined && upTo !== null && upTo <= over) {
      errors.push(`${itemPath}.upTo: must be greater than over`);
      allValid = false;
    }

    prevUpTo = upTo !== undefined && upTo !== null ? upTo : undefined;
    if (over === undefined || upTo === undefined || rate === undefined || constant === undefined) {
      allValid = false;
      continue;
    }
    parsed.push({ over, upTo, rate, constant });
  }

  return allValid ? parsed : undefined;
}

function parseMonthTable(
  obj: JsonObject,
  path: string,
  errors: string[],
): { readonly columns: readonly string[]; readonly rows: readonly (readonly Cents[])[] } | undefined {
  const columnsPath = `${path}.columns`;
  const rowsPath = `${path}.rows`;

  const columns: string[] = [];
  let expectedColumnCount: number | undefined;
  let columnsValid = true;

  if (Object.hasOwn(obj, 'columns')) {
    const rawColumns = obj['columns'];
    if (!Array.isArray(rawColumns) || rawColumns.length === 0) {
      errors.push(`${columnsPath}: must be a non-empty array of column names`);
      columnsValid = false;
    } else {
      expectedColumnCount = rawColumns.length;
      const seen = new Set<string>();
      for (let i = 0; i < rawColumns.length; i += 1) {
        const col = parseNonEmptyText(rawColumns[i], `${columnsPath}[${i}]`, errors);
        if (col === undefined) {
          columnsValid = false;
        } else if (seen.has(col)) {
          errors.push(`${columnsPath}[${i}]: duplicate column name "${col}"`);
          columnsValid = false;
        } else {
          seen.add(col);
          columns.push(col);
        }
      }
    }
  } else {
    columnsValid = false;
  }

  const rows: (readonly Cents[])[] = [];
  let rowsValid = true;

  if (Object.hasOwn(obj, 'rows')) {
    const rawRows = obj['rows'];
    if (!Array.isArray(rawRows)) {
      errors.push(`${rowsPath}: must be an array of 13 rows for months 0 to 12`);
      rowsValid = false;
    } else {
      if (rawRows.length !== 13) {
        errors.push(`${rowsPath}: must contain exactly 13 rows for months 0 to 12, got ${rawRows.length}`);
        rowsValid = false;
      }
      for (let i = 0; i < rawRows.length; i += 1) {
        const row = rawRows[i];
        const rowPath = `${rowsPath}[${i}]`;
        if (!isPlainObject(row)) {
          errors.push(`${rowPath}: must be an object`);
          rowsValid = false;
          continue;
        }
        checkObjectKeys(row, rowPath, MONTH_ROW_KEYS, errors);
        if (Object.hasOwn(row, 'months')) {
          const rawMonths = row['months'];
          if (i > 12) {
            errors.push(`${rowPath}: unexpected row beyond month 12`);
            rowsValid = false;
          } else if (typeof rawMonths !== 'number' || !Number.isInteger(rawMonths) || rawMonths !== i) {
            errors.push(`${rowPath}.months: must be integer ${i}`);
            rowsValid = false;
          }
        } else {
          rowsValid = false;
        }
        if (Object.hasOwn(row, 'amounts')) {
          const rawAmounts = row['amounts'];
          const amountsPath = `${rowPath}.amounts`;
          if (!Array.isArray(rawAmounts)) {
            errors.push(`${amountsPath}: must be an array of money strings`);
            rowsValid = false;
          } else {
            if (expectedColumnCount !== undefined && rawAmounts.length !== expectedColumnCount) {
              errors.push(
                `${amountsPath}: expected ${expectedColumnCount} amounts to match columns, got ${rawAmounts.length}`,
              );
              rowsValid = false;
            }
            const parsedAmounts: Cents[] = [];
            for (let j = 0; j < rawAmounts.length; j += 1) {
              const amount = parseMoneyField(rawAmounts[j], `${amountsPath}[${j}]`, errors);
              if (amount === undefined) {
                rowsValid = false;
              } else {
                parsedAmounts.push(amount);
              }
            }
            rows.push(parsedAmounts);
          }
        } else {
          rowsValid = false;
        }
      }
    }
  } else {
    rowsValid = false;
  }

  return columnsValid && rowsValid ? { columns, rows } : undefined;
}

function isKnownKind(value: unknown): value is RateValue['kind'] {
  return typeof value === 'string' && Object.hasOwn(KIND_KEYS, value);
}

function parseRateValue(value: unknown, path: string, errors: string[]): RateValue | undefined {
  if (!isPlainObject(value)) {
    errors.push(`${path}: must be an object`);
    return undefined;
  }

  const hasKind = Object.hasOwn(value, 'kind');
  const rawKind = value['kind'];
  const validKind = hasKind && isKnownKind(rawKind);

  if (validKind) {
    checkObjectKeys(value, path, KIND_KEYS[rawKind], errors);
  } else {
    if (!hasKind) {
      errors.push(`${path}.kind: missing required key`);
    } else {
      errors.push(`${path}.kind: unknown kind "${String(rawKind)}"`);
    }
    if (!Object.hasOwn(value, 'description')) {
      errors.push(`${path}.description: missing required key`);
    }
    if (!Object.hasOwn(value, 'source')) {
      errors.push(`${path}.source: missing required key`);
    }
  }

  const description = Object.hasOwn(value, 'description')
    ? parseNonEmptyText(value['description'], `${path}.description`, errors)
    : undefined;
  const source = Object.hasOwn(value, 'source')
    ? parseSource(value['source'], `${path}.source`, errors)
    : undefined;

  if (!validKind) return undefined;

  switch (rawKind) {
    case 'amount': {
      const amount = Object.hasOwn(value, 'amount')
        ? parseMoneyField(value['amount'], `${path}.amount`, errors)
        : undefined;
      if (description === undefined || source === undefined || amount === undefined) return undefined;
      return { kind: 'amount', description, source, amount };
    }
    case 'rate': {
      const rate = Object.hasOwn(value, 'rate')
        ? parseRateField(value['rate'], `${path}.rate`, errors)
        : undefined;
      if (description === undefined || source === undefined || rate === undefined) return undefined;
      return { kind: 'rate', description, source, rate };
    }
    case 'grossUpRate': {
      const grossUpRate = Object.hasOwn(value, 'grossUpRate')
        ? parseGrossUpField(value['grossUpRate'], `${path}.grossUpRate`, errors)
        : undefined;
      if (description === undefined || source === undefined || grossUpRate === undefined) return undefined;
      return { kind: 'grossUpRate', description, source, grossUpRate };
    }
    case 'multiplier': {
      const text = value['multiplier'];
      const valid = typeof text === 'string' && /^(?:0|[1-9][0-9]*)(?:\.[0-9]+)?$/.test(text);
      const numerator = valid ? Number(text.replace('.', '')) : 0;
      const denominator = valid ? 10 ** (text.split('.')[1]?.length ?? 0) : 0;
      if (!valid || numerator <= 0 || !Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator)) {
        errors.push(`${path}.multiplier: expected a positive decimal string with safe integer components`);
        return undefined;
      }
      if (description === undefined || source === undefined) return undefined;
      return { kind: 'multiplier', description, source,
        multiplier: { text, numerator: cents(numerator), denominator: cents(denominator) } };
    }
    case 'date': {
      const date = Object.hasOwn(value, 'date')
        ? parseCalendarDate(value['date'], `${path}.date`, errors)
        : undefined;
      if (description === undefined || source === undefined || date === undefined) return undefined;
      return { kind: 'date', description, source, date };
    }
    case 'brackets': {
      const brackets = Object.hasOwn(value, 'brackets')
        ? parseBrackets(value['brackets'], `${path}.brackets`, errors)
        : undefined;
      if (description === undefined || source === undefined || brackets === undefined) return undefined;
      return { kind: 'brackets', description, source, brackets };
    }
    case 'monthTable': {
      const table = parseMonthTable(value, path, errors);
      if (description === undefined || source === undefined || table === undefined) return undefined;
      return { kind: 'monthTable', description, source, columns: table.columns, rows: table.rows };
    }
  }
}

function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

export function parseRateFile(input: unknown): RateFile {
  const errors: string[] = [];

  if (!isPlainObject(input)) {
    throw new Error('Invalid rate file:\n- root: must be a JSON object');
  }

  checkObjectKeys(input, '', TOP_LEVEL_KEYS, errors);

  let year: number | undefined;
  if (Object.hasOwn(input, 'year')) {
    const rawYear = input['year'];
    if (typeof rawYear !== 'number' || !Number.isSafeInteger(rawYear) || rawYear < 1000 || rawYear > 9999) {
      errors.push('year: must be a 4-digit integer');
    } else {
      year = rawYear;
    }
  }

  let jurisdiction: Jurisdiction | undefined;
  if (Object.hasOwn(input, 'jurisdiction')) {
    const rawJurisdiction = input['jurisdiction'];
    if (rawJurisdiction === 'federal' || rawJurisdiction === 'saskatchewan') {
      jurisdiction = rawJurisdiction;
    } else {
      errors.push('jurisdiction: must be "federal" or "saskatchewan"');
    }
  }

  const values: Record<string, RateValue> = {};
  if (Object.hasOwn(input, 'values')) {
    const rawValues = input['values'];
    if (!isPlainObject(rawValues)) {
      errors.push('values: must be an object');
    } else {
      const keys = Object.keys(rawValues);
      if (keys.length === 0) {
        errors.push('values: must contain at least one value');
      }
      for (const id of keys) {
        const entryPath = joinPath('values', id);
        const validId = VALUE_ID_PATTERN.test(id);
        if (!validId) {
          errors.push(`${entryPath}: value id must match ^[A-Za-z][A-Za-z0-9]*$`);
        }
        const parsed = parseRateValue(rawValues[id], entryPath, errors);
        if (validId && parsed !== undefined) {
          Object.defineProperty(values, id, {
            value: parsed,
            enumerable: true,
            configurable: true,
            writable: false,
          });
        }
      }
    }
  }

  if (errors.length > 0 || year === undefined || jurisdiction === undefined) {
    throw new Error(`Invalid rate file:\n- ${errors.join('\n- ')}`);
  }

  return deepFreeze({ year, jurisdiction, values });
}
