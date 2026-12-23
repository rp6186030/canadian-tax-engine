// 5000-S7 E (25), page 3, Part B. Sources and scope: docs/hbp-llp-2025.md.
import { ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import type { Section } from '../section';
import type { TaxInput } from '../types';

export type RrspRepaymentsInput = {
  readonly hbpRequired: Cents;
  readonly hbpDesignated: Cents;
  readonly llpRequired: Cents;
  readonly llpDesignated: Cents;
};
const FIELDS = ['hbpRequired', 'hbpDesignated', 'llpRequired', 'llpDesignated'] as const;

export const RRSP_REPAYMENTS_QUESTION = [
  'Enter each plan separately. Enter zero if no repayment is required or designated for that plan.',
  '- Required: copy the 2025 minimum from your latest notice of assessment or reassessment, or Form T1028 for 2025.',
  '- Designated: enter the contributions you choose to use as that plan’s 2025 repayment. You may repay more than the minimum, up to your remaining balance.',
  '- Use contributions to your own RRSP, PRPP or SPP. Do not use contributions to a spouse’s plan or contributions a spouse made to your plan.',
  '- Do not use employer PRPP contributions or direct transfers from an RPP, DPSP, RRIF, FHSA, SPP, RRSP or PRPP.',
  '- Do not use money withdrawn to have a provisional past service pension adjustment approved, then recontributed to that plan and for which you can claim a deduction.',
  '- Do not use amounts already deducted or designated on your 2024 return, amounts refunded to you, or amounts you will deduct or report as transfers on your 2025 Schedule 7.',
  '- Do not designate the same contribution under both plans.',
  '- This version handles designations only from contributions made from March 4, 2025, to March 2, 2026. Include them in the matching RRSP contribution fields.',
  '- If you are unsure of the minimum or whether a contribution qualifies, answer yes to the repayment details question. No estimate will be shown until the details are checked.',
].join('\n');

function read(reader: Reader, raw: unknown, path: string): RrspRepaymentsInput | null | undefined {
  if (raw === null) return null;
  if (raw === undefined) return reader.fail(path, 'This is required. Say that there are none if you have no HBP or LLP repayments.');
  const obj = reader.object(raw, path, FIELDS);
  if (obj === undefined) return undefined;
  const amounts = FIELDS.map(key => reader.requiredMoney(obj, key, path));
  if (amounts.some(value => value === undefined)) return undefined;
  return Object.fromEntries(FIELDS.map((key, index) => [key, amounts[index]])) as RrspRepaymentsInput;
}

// Cross-section checks belong after parsing. BigInt limits are representation limits, not CRA limits.
export function checkRrspRepayments(reader: Reader, input: TaxInput): void {
  if (input.taxYear !== 2025) return;
  const r = input.rrsp;
  const p = input.rrspRepayments;
  const total = BigInt(r?.unusedContributions ?? ZERO) + BigInt(r?.contributionsMar4ToDec31of2025 ?? ZERO)
    + BigInt(r?.contributionsJan1ToMar2of2026 ?? ZERO);
  if (total > BigInt(Number.MAX_SAFE_INTEGER)) {
    reader.fail('rrsp', 'The combined RRSP contributions are too large. Check the entries.');
    return;
  }
  if (p === null) return;
  const designated = BigInt(p.hbpDesignated) + BigInt(p.llpDesignated);
  const shortfall = (p.hbpRequired > p.hbpDesignated ? BigInt(p.hbpRequired) - BigInt(p.hbpDesignated) : 0n)
    + (p.llpRequired > p.llpDesignated ? BigInt(p.llpRequired) - BigInt(p.llpDesignated) : 0n);
  if (shortfall > BigInt(Number.MAX_SAFE_INTEGER)) {
    reader.fail('rrspRepayments', 'The combined HBP and LLP shortfalls are too large. Check the entries.');
  }
  if (designated > total) {
    reader.fail('rrspRepayments', 'The combined designated repayments cannot exceed total contributions on Schedule 7 line 5.');
    return;
  }
  // Earlier unused contributions cannot fund a supported designation: January–March 2025
  // is explicitly refused, and pre-2025 contributions are outside Part B's date window.
  const current = BigInt(r?.contributionsMar4ToDec31of2025 ?? ZERO) + BigInt(r?.contributionsJan1ToMar2of2026 ?? ZERO);
  if (designated > current && !input.questions.hbpLlpRepaymentDetails) {
    reader.fail('rrspRepayments', 'Designations must come from the contribution dates this version supports. Check the repayment details question for earlier contributions.');
  }
  if (r !== null && r.deductionLimit >= ZERO && r.amountToDeduct !== null && BigInt(r.amountToDeduct) > total - designated) {
    reader.fail(join('rrsp', 'amountToDeduct'), 'The amount to deduct cannot exceed contributions remaining after HBP and LLP repayments (Schedule 7 line 10).');
  }
}

export const rrspRepayments: Section<RrspRepaymentsInput | null> = {
  none: null, read, reasons: () => [], warnings: () => [], feeds: () => [],
};
