import { cents, type Cents } from './money';

type Percentage = {
  readonly text: string;
  readonly numerator: bigint;
  readonly denominator: bigint;
};
export type Rate = Percentage & { readonly grossUp?: false };
export type GrossUpRate = Percentage & { readonly grossUp: true };

export function parseRate(text: string): Rate;
export function parseRate(text: string, options: { readonly kind: 'grossUpRate' }): GrossUpRate;
export function parseRate(text: string, options?: { readonly kind: 'grossUpRate' }): Rate | GrossUpRate {
  const match = /^(?:0|[1-9][0-9]*)(?:\.[0-9]+)?%$/.exec(text);
  if (match?.[0] !== text) {
    throw new Error('parseRate.text must be an unsigned percentage such as 14.5%');
  }
  const percent = text.slice(0, -1);
  const decimal = percent.indexOf('.');
  const places = decimal < 0 ? 0 : percent.length - decimal - 1;
  const numerator = BigInt(percent.replace('.', ''));
  const denominator = 100n * 10n ** BigInt(places);
  if (options?.kind === 'grossUpRate') {
    if (numerator < denominator || numerator > 2n * denominator) {
      throw new Error('parseRate.text must be between 100% and 200% for a gross-up rate');
    }
    return Object.freeze({ text, numerator, denominator, grossUp: true });
  }
  if (numerator > denominator) throw new Error('parseRate.text must be between 0% and 100%');
  return Object.freeze({ text, numerator, denominator });
}

export function applyRate(value: Cents, rate: Rate): Cents {
  if (rate.grossUp !== undefined && rate.grossUp !== false) throw new Error('applyRate.rate must be an ordinary rate');
  if (rate.denominator <= 0n) throw new Error('applyRate.rate.denominator must be positive');
  if (rate.numerator < 0n || rate.numerator > rate.denominator) {
    throw new Error('applyRate.rate.numerator must be between zero and rate.denominator');
  }
  return roundedProduct(value, rate);
}

export function applyGrossUp(value: Cents, rate: GrossUpRate): Cents {
  if (rate.grossUp !== true || rate.denominator <= 0n || rate.numerator < rate.denominator || rate.numerator > 2n * rate.denominator) {
    throw new Error('applyGrossUp.rate must be an explicit gross-up rate between 100% and 200%');
  }
  return roundedProduct(value, rate);
}

function roundedProduct(value: Cents, rate: Percentage): Cents {
  const product = BigInt(cents(value)) * rate.numerator;
  const magnitude = product < 0n ? -product : product;
  const rounded = magnitude / rate.denominator
    + (2n * (magnitude % rate.denominator) >= rate.denominator ? 1n : 0n);
  return cents(Number(product < 0n ? -rounded : rounded));
}
