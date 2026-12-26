// T1163 pp. 3–4 and T1175 p. 1 require whole dollars. Keep ratios exact
// until the printed amount. A half dollar rounds away from zero.
import { EntryError } from '../entry-error';
import { cents, type Cents } from '../money';

export function farmDollars(value: Cents, field: string, numerator = 1n, denominator = 1n) {
  const amount = BigInt(value) * numerator;
  const units = denominator * 100n;
  const result = ((amount < 0n ? -amount : amount) + units / 2n) / units * 100n;
  if (result > BigInt(Number.MAX_SAFE_INTEGER)) throw new EntryError(field, 'The rounded farm amount is too large. Check the entry.');
  return cents(Number(amount < 0n ? -result : result));
}
