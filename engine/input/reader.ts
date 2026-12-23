// Reads unknown data safely. No message may repeat a typed value or an unrecognised field name:
// either could be personal data.
import { parseDollars, type Cents } from '../money';
import type { Problem } from './types';

export type Obj = Readonly<Record<string, unknown>>;

export function join(path: string, key: string): string {
  return path === '' ? key : `${path}.${key}`;
}

// Reads own properties only and collects every problem. A read that fails returns undefined.
export class Reader {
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
      if (typeof key === 'string' && /^box[0-9]{1,3}A?$/.test(key)) {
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

  integer(obj: Obj, key: string, min: number, max: number, message: string, path = ''): number | undefined {
    const value = this.get(obj, key);
    if (value === undefined) return this.fail(join(path, key), 'This is required.');
    if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
      return this.fail(join(path, key), message);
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

  // For slips with many boxes: a box left out is blank, the same as null.
  optionalMoney(obj: Obj, key: string, path: string): Cents | null | undefined {
    return this.get(obj, key) === undefined ? null : this.money(obj, key, path);
  }

  requiredMoney(obj: Obj, key: string, path: string, allowNegative = false): Cents | undefined {
    const raw = this.get(obj, key);
    if (raw === undefined || raw === null) {
      return this.fail(join(path, key), 'An amount is required. Enter "0.00" if it is zero.');
    }
    return this.money(obj, key, path, allowNegative) ?? undefined;
  }
}
