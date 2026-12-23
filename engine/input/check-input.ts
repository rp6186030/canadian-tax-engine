// Turns unknown data into invalid, unsupported or supported. Calculates no tax.
// No message may repeat a typed value or an unrecognised field name: either could be personal data.
import { parseDollars, ZERO, type Cents } from '../money';
import {
  ADULT_AGE, AGE_REASON, BOX55_REASON, DEPENDANTS_REASON, INFO_BOXES, MARITAL_REASON,
  NEGATIVE_LIMIT_REASON, NORTHERN_BOXES, OTHER_BOX_REASON, OUT_OF_SCOPE_BOXES, OUTSIDE_CANADA_REASON,
  QUEBEC_PROVINCE_REASON, QUESTIONS, RESIDENCY_REASON, TAX_YEAR_REASON, TURNED_18_IN_DECEMBER_CPP_REASON, UNDER_18_CPP_REASON,
  UNSUPPORTED_FROM_AGE,
  type InfoBox, type OutOfScopeBox, type QuestionId, type Reason,
} from './scope';
import {
  DENTAL_CODES, EMPLOYMENT_PROVINCES, MARITAL_STATUSES,
  type InputCheck, type Problem, type RrspInput, type SupportedTaxInput, type T4Slip, type TaxInput,
  type UnsupportedReason, type Warning,
} from './types';

const TAX_YEAR = 2025;

const QUESTION_IDS = Object.keys(QUESTIONS) as QuestionId[];
const OUT_BOX_IDS = Object.keys(OUT_OF_SCOPE_BOXES) as OutOfScopeBox[];
const OPTIONAL_MONEY_BOXES: readonly (InfoBox | OutOfScopeBox)[] = [...INFO_BOXES, ...OUT_BOX_IDS];

const ROOT_KEYS = [
  'taxYear', 'birthYear', 'birthMonth', 'maritalStatus', 'hasDependants',
  'residentOfSaskatchewanAllYear', 't4Slips', 'rrsp', 'questions',
];
const SLIP_KEYS = [
  'box10', 'box14', 'box16', 'box16A', 'box18', 'box20', 'box22', 'box24', 'box26', 'box28',
  'box44', 'box45', 'box52', 'box55', 'hasOtherBoxesOrCodes', ...OPTIONAL_MONEY_BOXES,
];
const BOX28_KEYS = ['cppQpp', 'ei', 'ppip'];
const RRSP_KEYS = [
  'unusedContributions', 'contributionsMar4ToDec31of2025', 'contributionsJan1ToMar2of2026',
  'deductionLimit', 'amountToDeduct',
];

type Obj = Readonly<Record<string, unknown>>;

function join(path: string, key: string): string {
  return path === '' ? key : `${path}.${key}`;
}

// Reads own properties only and collects every problem. A read that fails returns undefined.
class Reader {
  readonly problems: Problem[] = [];

  fail(field: string, message: string): undefined {
    this.problems.push({ field: field === '' ? 'input' : field, message });
    return undefined;
  }

  get(obj: Obj, key: string): unknown {
    return Object.hasOwn(obj, key) ? obj[key] : undefined;
  }

  object(value: unknown, path: string, keys: readonly string[]): Obj | undefined {
    if (value === undefined) return this.fail(path, 'This is required.');
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      return this.fail(path, 'This must be a group of named fields.');
    }
    for (const key of Reflect.ownKeys(value)) {
      if (typeof key === 'string' && keys.includes(key)) continue;
      // A box number cannot hold personal data, so it is safe to name.
      if (typeof key === 'string' && /^box[0-9]{1,2}A?$/.test(key)) {
        this.fail(join(path, key), 'This box is not recognised. Check the box number on the slip.');
      } else {
        this.fail(path, 'There is a field here that is not recognised. Remove it. Names, SINs, addresses and account numbers are never needed.');
      }
    }
    return value as Obj;
  }

  boolean(obj: Obj, key: string, path: string): boolean | undefined {
    const value = this.get(obj, key);
    if (typeof value === 'boolean') return value;
    return this.fail(join(path, key), value === undefined ? 'Answer yes or no.' : 'This must be yes (true) or no (false).');
  }

  choice<T extends string>(obj: Obj, key: string, path: string, choices: readonly T[]): T | undefined {
    const value = this.get(obj, key);
    const found = choices.find(choice => choice === value);
    if (found !== undefined) return found;
    return this.fail(join(path, key), value === undefined ? 'This is required.' : `Choose one of: ${choices.join(', ')}.`);
  }

  integer(obj: Obj, key: string, min: number, max: number, message: string): number | undefined {
    const value = this.get(obj, key);
    if (value === undefined) return this.fail(key, 'This is required.');
    if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
      return this.fail(key, message);
    }
    return value;
  }

  // null is a blank box. allowNegative is only for Schedule 7 line 11.
  money(obj: Obj, key: string, path: string, allowNegative = false): Cents | null | undefined {
    const value = this.get(obj, key);
    const field = join(path, key);
    if (value === null) return null;
    if (value === undefined) return this.fail(field, 'This is required. Say that the box is blank if nothing is there.');
    if (typeof value !== 'string') return this.fail(field, 'Enter the amount as text, for example "1234.56".');
    if (!allowNegative && value.startsWith('-')) return this.fail(field, 'This amount cannot be negative.');
    try {
      return parseDollars(value);
    } catch {
      return this.fail(field, 'Enter dollars and cents with two decimals and no $ sign, commas or spaces, for example "1234.56". Very large amounts are not accepted.');
    }
  }

  requiredMoney(obj: Obj, key: string, path: string, allowNegative = false): Cents | undefined {
    const raw = this.get(obj, key);
    if (raw === undefined || raw === null) {
      return this.fail(join(path, key), 'An amount is required. Enter "0.00" if it is zero.');
    }
    return this.money(obj, key, path, allowNegative) ?? undefined;
  }
}

function readSlip(reader: Reader, raw: unknown, path: string): T4Slip | undefined {
  const obj = reader.object(raw === undefined ? null : raw, path, SLIP_KEYS);
  if (obj === undefined) return undefined;
  const blankAsZero = (key: string): Cents => reader.money(obj, key, path) ?? ZERO;

  const others = Object.fromEntries(OPTIONAL_MONEY_BOXES.map(key => [
    key, Object.hasOwn(obj, key) ? blankAsZero(key) : ZERO,
  ])) as Record<InfoBox | OutOfScopeBox, Cents>;

  const box28Path = join(path, 'box28');
  const box28 = reader.object(reader.get(obj, 'box28'), box28Path, BOX28_KEYS);
  const dental = reader.get(obj, 'box45');

  return {
    ...others,
    box10: reader.choice(obj, 'box10', path, EMPLOYMENT_PROVINCES) ?? 'SK',
    box14: reader.requiredMoney(obj, 'box14', path) ?? ZERO,
    box16: blankAsZero('box16'),
    box16A: blankAsZero('box16A'),
    box18: blankAsZero('box18'),
    box20: blankAsZero('box20'),
    box22: blankAsZero('box22'),
    box24: reader.money(obj, 'box24', path) ?? null,
    box26: reader.money(obj, 'box26', path) ?? null,
    box28: {
      cppQpp: box28 !== undefined && reader.boolean(box28, 'cppQpp', box28Path) === true,
      ei: box28 !== undefined && reader.boolean(box28, 'ei', box28Path) === true,
      ppip: box28 !== undefined && reader.boolean(box28, 'ppip', box28Path) === true,
    },
    box44: blankAsZero('box44'),
    box45: dental === undefined || dental === null ? null : reader.choice(obj, 'box45', path, DENTAL_CODES) ?? null,
    box52: blankAsZero('box52'),
    box55: blankAsZero('box55'),
    hasOtherBoxesOrCodes: reader.boolean(obj, 'hasOtherBoxesOrCodes', path) ?? false,
  };
}

function readRrsp(reader: Reader, raw: unknown, otherYear: boolean): RrspInput | null | undefined {
  if (raw === null) return null;
  if (raw === undefined) return reader.fail('rrsp', 'This is required. Say that there are none if you have no RRSP contributions.');
  const obj = reader.object(raw, 'rrsp', RRSP_KEYS);
  if (obj === undefined) return undefined;
  const unused = reader.requiredMoney(obj, 'unusedContributions', 'rrsp');
  const first = reader.requiredMoney(obj, 'contributionsMar4ToDec31of2025', 'rrsp');
  const second = reader.requiredMoney(obj, 'contributionsJan1ToMar2of2026', 'rrsp');
  const limit = reader.requiredMoney(obj, 'deductionLimit', 'rrsp', true);
  const chosen = Object.hasOwn(obj, 'amountToDeduct') ? reader.money(obj, 'amountToDeduct', 'rrsp') : null;
  if (unused === undefined || first === undefined || second === undefined || limit === undefined || chosen === undefined) {
    return undefined;
  }
  // Schedule 7 line 18 "cannot be more than the amount on line 17", which is at most both
  // line 11 and lines 1 + 2 + 3. BigInt so that huge entries cannot overflow.
  // A negative limit is unsupported instead (map stage 3).
  if (!otherYear && chosen !== null && limit >= 0) {
    const available = BigInt(unused) + BigInt(first) + BigInt(second);
    if (BigInt(chosen) > BigInt(limit) || BigInt(chosen) > available) {
      reader.fail('rrsp.amountToDeduct', 'The amount to deduct cannot be more than your deduction limit or the contributions you have available (Schedule 7 line 18).');
    }
  }
  return {
    unusedContributions: unused,
    contributionsMar4ToDec31of2025: first,
    contributionsJan1ToMar2of2026: second,
    deductionLimit: limit,
    amountToDeduct: chosen,
  };
}

function readInput(reader: Reader, raw: unknown): TaxInput | undefined {
  const obj = reader.object(raw === undefined ? null : raw, '', ROOT_KEYS);
  if (obj === undefined) return undefined;

  const taxYear = reader.integer(obj, 'taxYear', 1000, 9999, 'Enter the tax year as a four-digit number.');
  // Another year is unsupported, so the 2025 limits below do not apply to it.
  const otherYear = taxYear !== undefined && taxYear !== TAX_YEAR;
  const birthYear = otherYear
    ? reader.integer(obj, 'birthYear', 1000, 9999, 'Enter a four-digit year of birth.')
    : reader.integer(obj, 'birthYear', 1000, TAX_YEAR, 'Enter a four-digit year of birth, no later than 2025.');
  const birthMonth = reader.integer(obj, 'birthMonth', 1, 12, 'Enter the month of birth as a number from 1 to 12.');
  const maritalStatus = reader.choice(obj, 'maritalStatus', '', MARITAL_STATUSES);
  const hasDependants = reader.boolean(obj, 'hasDependants', '');
  const resident = reader.boolean(obj, 'residentOfSaskatchewanAllYear', '');

  const t4Slips: T4Slip[] = [];
  const rawSlips = reader.get(obj, 't4Slips');
  if (!Array.isArray(rawSlips) || rawSlips.length === 0) {
    reader.fail('t4Slips', 'Enter at least one T4 slip.');
  } else {
    for (let index = 0; index < rawSlips.length; index++) {
      // A hole must not be filled from the array's prototype.
      const raw: unknown = Object.hasOwn(rawSlips, index) ? rawSlips[index] : undefined;
      const slip = readSlip(reader, raw, `t4Slips[${index}]`);
      if (slip !== undefined) t4Slips.push(slip);
    }
  }

  const rrsp = readRrsp(reader, reader.get(obj, 'rrsp'), otherYear);

  const answers = reader.object(reader.get(obj, 'questions'), 'questions', QUESTION_IDS);
  const questions = Object.fromEntries(QUESTION_IDS.map(id => [
    id, answers !== undefined && reader.boolean(answers, id, 'questions') === true,
  ])) as Record<QuestionId, boolean>;

  if (taxYear === undefined || birthYear === undefined || birthMonth === undefined || maritalStatus === undefined
    || hasDependants === undefined || resident === undefined || rrsp === undefined) {
    return undefined;
  }
  return {
    taxYear, birthYear, birthMonth, maritalStatus, hasDependants,
    residentOfSaskatchewanAllYear: resident, t4Slips, rrsp, questions,
  };
}

function findUnsupported(input: TaxInput): UnsupportedReason[] {
  const found: UnsupportedReason[] = [];
  const add = (field: string, { code, cra, message }: Reason): void => {
    found.push({ code, field, cra, message });
  };
  // Every other rule here is a 2025 rule, so another year gets this one reason only.
  if (input.taxYear !== TAX_YEAR) {
    add('taxYear', TAX_YEAR_REASON);
    return found;
  }
  // Age at the end of the tax year.
  const age = input.taxYear - input.birthYear;

  if (!input.residentOfSaskatchewanAllYear) add('residentOfSaskatchewanAllYear', RESIDENCY_REASON);
  if (input.maritalStatus !== 'single') add('maritalStatus', MARITAL_REASON);
  if (input.hasDependants) add('hasDependants', DEPENDANTS_REASON);
  if (age >= UNSUPPORTED_FROM_AGE) add('birthYear', AGE_REASON);

  input.t4Slips.forEach((slip, index) => {
    const path = `t4Slips[${index}]`;
    if (slip.box10 === 'QC') add(`${path}.box10`, QUEBEC_PROVINCE_REASON);
    if (slip.box10 === 'US' || slip.box10 === 'ZZ') add(`${path}.box10`, OUTSIDE_CANADA_REASON);
    for (const box of OUT_BOX_IDS) {
      if (slip[box] !== ZERO) add(`${path}.${box}`, OUT_OF_SCOPE_BOXES[box]);
    }
    if (slip.box55 !== ZERO) add(`${path}.box55`, BOX55_REASON);
    if (slip.hasOtherBoxesOrCodes) add(`${path}.hasOtherBoxesOrCodes`, OTHER_BOX_REASON);
    // Under 18 all year means they do not reach 18 in the tax year.
    if (age < ADULT_AGE) {
      if (slip.box16 !== ZERO) add(`${path}.box16`, UNDER_18_CPP_REASON);
      if (slip.box16A !== ZERO) add(`${path}.box16A`, UNDER_18_CPP_REASON);
    }
    // Temporary: see scope.ts.
    if (age === ADULT_AGE && input.birthMonth === 12) {
      if (slip.box16 !== ZERO) add(`${path}.box16`, TURNED_18_IN_DECEMBER_CPP_REASON);
      if (slip.box16A !== ZERO) add(`${path}.box16A`, TURNED_18_IN_DECEMBER_CPP_REASON);
    }
  });

  if (input.rrsp !== null && input.rrsp.deductionLimit < 0) add('rrsp.deductionLimit', NEGATIVE_LIMIT_REASON);
  for (const id of QUESTION_IDS) {
    if (input.questions[id]) add(`questions.${id}`, QUESTIONS[id]);
  }
  return found;
}

function findWarnings(input: TaxInput): Warning[] {
  const found: Warning[] = [];
  input.t4Slips.forEach((slip, index) => {
    const path = `t4Slips[${index}]`;
    // Map 5.1: the blank box still falls back to box 14, so never tell the person to type zero.
    if (slip.box28.cppQpp && slip.box26 === null) {
      found.push({
        code: 'CPP_EXEMPT_BOX26_BLANK', field: `${path}.box26`,
        message: 'Box 28 says CPP exempt but box 26 is blank, so box 14 will be used. Check the slip or ask your employer for a corrected T4.',
      });
    }
    if (slip.box28.ei && slip.box24 === null) {
      found.push({
        code: 'EI_EXEMPT_BOX24_BLANK', field: `${path}.box24`,
        message: 'Box 28 says EI exempt but box 24 is blank, so box 14 will be used. Check the slip or ask your employer for a corrected T4.',
      });
    }
    for (const box of NORTHERN_BOXES) {
      if (slip[box] !== ZERO) {
        found.push({
          code: 'NORTHERN_RESIDENTS_CHECK', field: `${path}.${box}`,
          message: 'This box may mean you can claim the northern residents deduction (line 25500), which is not included in this estimate.',
        });
      }
    }
  });
  return found;
}

// Only ever given objects built here, so the caller's data is never frozen.
function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

function isCoveredYear(input: TaxInput): input is SupportedTaxInput {
  return input.taxYear === TAX_YEAR;
}

export function checkInput(raw: unknown): InputCheck {
  const reader = new Reader();
  const input = readInput(reader, raw);
  if (input === undefined || reader.problems.length > 0) {
    return deepFreeze({ status: 'invalid', problems: reader.problems });
  }
  const reasons = findUnsupported(input);
  // Another year always has a reason; the second test tells the compiler the year is 2025.
  if (reasons.length > 0 || !isCoveredYear(input)) {
    return deepFreeze({ status: 'unsupported', unsupportedInput: input, reasons });
  }
  return deepFreeze({ status: 'supported', input, warnings: findWarnings(input) });
}
