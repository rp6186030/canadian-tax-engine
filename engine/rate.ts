import { cents, type Cents } from './money';

export type Rate = {
  readonly text: string;
  readonly numerator: bigint;
  readonly denominator: bigint;
};

export function parseRate(text: string): Rate {
  const match = /^(?:0|[1-9][0-9]*)(?:\.[0-9]+)?%$/.exec(text);
  if (match?.[0] !== text) {
    throw new Error('parseRate.text must be an unsigned percentage such as 14.5%');
  }
  const percent = text.slice(0, -1);
  const decimal = percent.indexOf('.');
  const places = decimal < 0 ? 0 : percent.length - decimal - 1;
  const numerator = BigInt(percent.replace('.', ''));
  const denominator = 100n * 10n ** BigInt(places);
  if (numerator > denominator) throw new Error('parseRate.text must be between 0% and 100%');
  return Object.freeze({ text, numerator, denominator });
}

export function applyRate(value: Cents, rate: Rate): Cents {
  if (rate.denominator <= 0n) throw new Error('applyRate.rate.denominator must be positive');
  if (rate.numerator < 0n || rate.numerator > rate.denominator) {
    throw new Error('applyRate.rate.numerator must be between zero and rate.denominator');
  }
  const product = BigInt(cents(value)) * rate.numerator;
  const magnitude = product < 0n ? -product : product;
  const rounded = magnitude / rate.denominator
    + (2n * (magnitude % rate.denominator) >= rate.denominator ? 1n : 0n);
  return cents(Number(product < 0n ? -rounded : rounded));
}
