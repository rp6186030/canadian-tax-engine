// A representation check, not a tax limit. Keep every intermediate as bigint until the existing
// calculations can safely use whole cents. Do not catch arithmetic or configuration exceptions.
import { awardAmounts } from '../federal/scholarships';
import { federalRates } from '../federal/worksheet';
import { ZERO } from '../money';
import { applyGrossUp, applyRate, type GrossUpRate, type Rate } from '../rate';
import type { RateFile } from '../rate-file';
import { t4esWithAmounts } from './sections/eiSocialBenefits';
import { INCOME_BOXES } from './sections/t4rsp';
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
  const withdrawals = input.t4rspSlips.flatMap((slip, i) => INCOME_BOXES.flatMap(box => slip[box]
    ? [{ field: `t4rspSlips[${i}].${box}`, amount: BigInt(slip[box]) }] : []));
  const allowances = input.t4Slips.flatMap((slip, i) => (['box66', 'box67'] as const).flatMap(box => slip[box]
    ? [{ field: `t4Slips[${i}].${box}`, amount: BigInt(slip[box]) }] : []));
  const t4es = t4esWithAmounts(input.t4eSlips);
  if (!withdrawals.length && !allowances.length && tips.length === 0 && !income.some(entry => entry.amount > 0n) && !t4es.length && !input.t5007Slips.length && !input.t4aSlips.length) return undefined;

  // Check combined income before any form narrows its totals.
  const otherIncome: Entry[] = [
    ...input.t4Slips.map((slip, index) => ({ field: `t4Slips[${index}].box14`, amount: BigInt(slip.box14) })),
    ...input.t5Slips.flatMap((slip, index) => INTEREST_BOXES.map(box => ({ field: `t5Slips[${index}].${box}`, amount: BigInt(slip[box] ?? ZERO) }))),
    ...Object.entries(input.otherInterest ?? {}).map(([key, amount]) => ({ field: `otherInterest.${key}`, amount: BigInt(amount) })),
  ];
  // Box 37 is already inside 14. The T5007 amounts enter 15000 before they come off at 25000.
  const benefits: Entry[] = [
    ...t4es.map(({ slip, index }) => ({ field: `t4eSlips[${index}].box14`, amount: BigInt(slip.box14 ?? ZERO) })),
    ...input.t5007Slips.flatMap((slip, i) => (['box10', 'box11'] as const).map(box => ({
      field: `t5007Slips[${i}].${box}`, amount: BigInt(slip[box] ?? ZERO),
    }))),
  ];
  const t4aIncome: Entry[] = input.t4aSlips.flatMap((slip, i) => (['box028', 'box042', 'box130'] as const).map(box => ({
    field: `t4aSlips[${i}].${box}`, amount: BigInt(slip[box] ?? ZERO),
  })));
  if (input.t4aSlips.some(slip => slip.box105)) {
    t4aIncome.push({ field: 't4aSlips', amount: BigInt(awardAmounts(input, file).taxable) });
  }
  // Check repayment shortfalls together with taxable withdrawals and other income before adding them.
  const plans = input.rrspRepayments;
  if (plans && (withdrawals.length || allowances.length || tips.length || input.t5007Slips.length || input.t4aSlips.length)) {
    const hbp = BigInt(plans.hbpRequired) - BigInt(plans.hbpDesignated);
    const llp = BigInt(plans.llpRequired) - BigInt(plans.llpDesignated);
    otherIncome.push({ field: 'rrspRepayments', amount: (hbp > 0n ? hbp : 0n) + (llp > 0n ? llp : 0n) });
  }
  return sumProblem([...otherIncome, ...income, ...tips, ...benefits, ...withdrawals, ...allowances, ...t4aIncome]);
}
