export type Cents = number & { readonly __brand: 'Cents' };

export function cents(value: number): Cents {
  if (!Number.isSafeInteger(value)) {
    throw new Error('cents.value must be a safe integer');
  }
  return (value === 0 ? 0 : value) as Cents;
}

export const ZERO: Cents = cents(0);

export function parseDollars(text: string): Cents {
  const match = /^-?(?:0|[1-9][0-9]*)\.[0-9]{2}$/.exec(text);
  if (match?.[0] !== text) {
    throw new Error('parseDollars.text must be dollars with exactly two decimals');
  }
  const value = BigInt(text.replace('.', ''));
  if (value < -9007199254740991n || value > 9007199254740991n) {
    throw new Error('parseDollars.text exceeds the safe cents range');
  }
  return cents(Number(value));
}

export function formatDollars(value: Cents): string {
  const signed = BigInt(cents(value));
  const absolute = signed < 0n ? -signed : signed;
  const dollars = (absolute / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const fraction = (absolute % 100n).toString().padStart(2, '0');
  return `${signed < 0n ? '-' : ''}$${dollars}.${fraction}`;
}

export function add(...values: readonly Cents[]): Cents {
  return cents(Number(values.reduce((sum, value) => sum + BigInt(cents(value)), 0n)));
}

export function subtract(a: Cents, b: Cents): Cents {
  return cents(Number(BigInt(cents(a)) - BigInt(cents(b))));
}

export function minCents(first: Cents, ...rest: readonly Cents[]): Cents {
  cents(first);
  rest.forEach(value => cents(value));
  return cents(rest.reduce((minimum, value) => value < minimum ? value : minimum, first));
}

export function maxCents(first: Cents, ...rest: readonly Cents[]): Cents {
  cents(first);
  rest.forEach(value => cents(value));
  return cents(rest.reduce((maximum, value) => value > maximum ? value : maximum, first));
}

export function floorAtZero(value: Cents): Cents {
  cents(value);
  return cents(value < 0 ? 0 : value);
}

export function multiplyDivide(value: Cents, multiplier: Cents, divisor: Cents): Cents {
  if (divisor === 0) throw new Error('multiplyDivide.divisor must not be zero');
  const product = BigInt(cents(value)) * BigInt(cents(multiplier));
  const denominator = BigInt(cents(divisor));
  const negative = (product < 0n) !== (denominator < 0n);
  const magnitude = product < 0n ? -product : product;
  const divisorMagnitude = denominator < 0n ? -denominator : denominator;
  // Retain the remainder until the final rounding, including for large products.
  const rounded = magnitude / divisorMagnitude
    + (2n * (magnitude % divisorMagnitude) >= divisorMagnitude ? 1n : 0n);
  return cents(Number(negative ? -rounded : rounded));
}
