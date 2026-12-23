// RRSP amounts for Schedule 7 (5000-S7 E (25)).
import { type Cents } from '../../money';
import { join, type Reader } from '../reader';
import type { Reason } from '../reason';
import { reasonAt, type Section } from '../section';

export type RrspInput = {
  readonly unusedContributions: Cents; // line 1
  readonly contributionsMar4ToDec31of2025: Cents; // line 2
  readonly contributionsJan1ToMar2of2026: Cents; // line 3
  readonly deductionLimit: Cents; // line 11; the form prints no floor, so it may be negative
  readonly amountToDeduct: Cents | null; // line 18; null means the maximum on line 17
};

export const NEGATIVE_LIMIT_REASON: Reason = {
  code: 'NEGATIVE_RRSP_LIMIT', cra: 'Schedule 7 line 11',
  message: 'A negative RRSP deduction limit needs a manual review.',
};

const RRSP_KEYS = [
  'unusedContributions', 'contributionsMar4ToDec31of2025', 'contributionsJan1ToMar2of2026',
  'deductionLimit', 'amountToDeduct',
];


function read(reader: Reader, raw: unknown, path: string, otherYear: boolean): RrspInput | null | undefined {
  if (raw === null) return null;
  if (raw === undefined) return reader.fail(path, 'This is required. Say that there are none if you have no RRSP contributions.');
  const obj = reader.object(raw, path, RRSP_KEYS);
  if (obj === undefined) return undefined;
  const unused = reader.requiredMoney(obj, 'unusedContributions', path);
  const first = reader.requiredMoney(obj, 'contributionsMar4ToDec31of2025', path);
  const second = reader.requiredMoney(obj, 'contributionsJan1ToMar2of2026', path);
  const limit = reader.requiredMoney(obj, 'deductionLimit', path, true);
  const chosen = Object.hasOwn(obj, 'amountToDeduct') ? reader.money(obj, 'amountToDeduct', path) : null;
  if (unused === undefined || first === undefined || second === undefined || limit === undefined || chosen === undefined) {
    return undefined;
  }
  // Schedule 7 line 18 "cannot be more than the amount on line 17", which is at most both
  // line 11 and lines 1 + 2 + 3. BigInt so that huge entries cannot overflow.
  // A negative limit is unsupported instead (map stage 3).
  if (!otherYear && chosen !== null && limit >= 0) {
    const available = BigInt(unused) + BigInt(first) + BigInt(second);
    if (BigInt(chosen) > BigInt(limit) || BigInt(chosen) > available) {
      reader.fail(join(path, 'amountToDeduct'), 'The amount to deduct cannot be more than your deduction limit or the contributions you have available (Schedule 7 line 18).');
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


export const rrsp: Section<RrspInput | null> = {
  none: null,
  read,
  reasons: (value, path) =>
    (value !== null && value.deductionLimit < 0 ? [reasonAt(join(path, 'deductionLimit'), NEGATIVE_LIMIT_REASON)] : []),
  warnings: () => [],
  feeds: () => [], // Schedule 7 works out line 20800
};
