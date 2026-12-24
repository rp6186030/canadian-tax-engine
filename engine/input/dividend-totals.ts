// A representation check, not a tax limit. Keep every intermediate as bigint until the existing
// calculations can safely use whole cents. Do not catch arithmetic or configuration exceptions.
import { federalRates } from '../federal/worksheet';
import { ZERO } from '../money';
import { applyGrossUp, applyRate, type GrossUpRate, type Rate } from '../rate';
import type { RateFile } from '../rate-file';
import { INTEREST_BOXES } from './sections/t5';
import type { Problem, SupportedTaxInput } from './types';

type Entry = { readonly field: string; readonly amount: bigint };
const LIMIT = BigInt(Number.MAX_SAFE_INTEGER);
const tooLarge = (field: string): Problem => ({ field,
  message: 'These amounts make a total too large to calculate safely. Check the entries.',
});

function sumProblem(entries: readonly Entry[]): Problem | undefined {
  let total = 0n;
  for (const { field, amount } of entries) {
    total += amount;
    if (total > LIMIT) return tooLarge(field);
  }
  return undefined;
}

// Same exact half-cent rule as the calculation, without narrowing the result to safe cents.
function product(amount: bigint, rate: Rate | GrossUpRate): bigint {
  if (rate.grossUp === true) applyGrossUp(ZERO, rate);
  else applyRate(ZERO, rate);
  const value = amount * rate.numerator;
  return value / rate.denominator + (2n * (value % rate.denominator) >= rate.denominator ? 1n : 0n);
}

export function checkDividendTotals(input: SupportedTaxInput, file: RateFile): Problem | undefined {
  const income: Entry[] = input.t5Slips.flatMap((slip, index) => ['box11', 'box25'].map(box => ({
    field: `t5Slips[${index}].${box}`, amount: BigInt(slip[box as 'box11' | 'box25'] ?? ZERO),
  })));
  const credits: Entry[] = input.t5Slips.flatMap((slip, index) => ['box12', 'box26'].map(box => ({
    field: `t5Slips[${index}].${box}`, amount: BigInt(slip[box as 'box12' | 'box26'] ?? ZERO),
  })));
  if (input.dividendsWithoutSlip !== null) {
    const rates = federalRates(file, input.taxYear);
    for (const [key, grossId, creditId] of [
      ['eligible', 'dividendEligibleGrossUp', 'dividendEligibleCreditRate'],
      ['other', 'dividendOtherGrossUp', 'dividendOtherCreditRate'],
    ] as const) {
      const field = `dividendsWithoutSlip.${key}`;
      const amount = product(BigInt(input.dividendsWithoutSlip[key]), rates.grossUpRate(grossId).grossUpRate);
      if (amount > LIMIT) return tooLarge(field);
      income.push({ field, amount });
      credits.push({ field, amount: product(amount, rates.rate(creditId).rate) });
    }
  }
  const ownProblem = sumProblem(income) ?? sumProblem(credits);
  if (ownProblem !== undefined) return ownProblem;
  const otherEmployment = input.otherEmploymentIncome;
  const tips = otherEmployment === null ? [] : (['tips', 'occasionalEarnings'] as const).flatMap(key =>
    otherEmployment[key] === ZERO ? [] : [{ field: `otherEmploymentIncome.${key}`, amount: BigInt(otherEmployment[key]) }]);
  if (tips.length === 0 && !income.some(entry => entry.amount > 0n)) return undefined;

  // Check combined income before any form narrows its totals. Leave the existing
  // dividend-only check in place when there is no supported line 10400 amount.
  const otherIncome: Entry[] = [
    ...input.t4Slips.map((slip, index) => ({ field: `t4Slips[${index}].box14`, amount: BigInt(slip.box14) })),
    ...input.t5Slips.flatMap((slip, index) => INTEREST_BOXES.map(box => ({ field: `t5Slips[${index}].${box}`, amount: BigInt(slip[box] ?? ZERO) }))),
    ...Object.entries(input.otherInterest ?? {}).map(([key, amount]) => ({ field: `otherInterest.${key}`, amount: BigInt(amount) })),
  ];
  const repayment = input.rrspRepayments;
  if (tips.length > 0 && repayment !== null) {
    const shortfall = (required: number, designated: number) => required > designated ? BigInt(required) - BigInt(designated) : 0n;
    otherIncome.push({ field: 'rrspRepayments', amount:
      shortfall(repayment.hbpRequired, repayment.hbpDesignated) + shortfall(repayment.llpRequired, repayment.llpDesignated) });
  }
  return sumProblem([...otherIncome, ...income, ...tips]);
}
