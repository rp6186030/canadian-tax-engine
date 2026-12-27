// T4PS (25), page 2. See docs/capital-gains-2025.md.
import type { Cents } from '../money';
import type { Obj, Reader } from './reader';
import { reasonAt } from './section';
import type { TaxInput, UnsupportedReason } from './types';

type ProfitSharing = { readonly box34: Cents; readonly hasOtherAmounts: boolean };
export type CapitalSlips = {
  readonly t4psSlips?: readonly ProfitSharing[];
};

// Guide T4091, box 21 (FUT or OPC only), checked 2026-12-26. See docs/capital-gains-2025.md.
export const T5008_LIMIT = 'A negative box 21 appears only for futures and options, which BrightTax does not cover.';

// Show these exceptions only with the corresponding entry pages. A Yes to
// a broad question can still mean another unsupported item on the same list.
export const CAPITAL_SCOPE_INSTRUCTIONS = {
  capitalGains: 'For the whole list, leave out T4PS box 34 already entered separately. Leave out converted business investment losses entered on line 25300. Check registered accounts for replacements when you sell outside a plan at a loss. Check your T5008 if you have one. ' + T5008_LIMIT,
  otherInvestmentIncome: 'Leave out a T4PS if you entered box 34, there is no other amount and box 40 is not Yes.',
  lossesOfOtherYears: 'Leave out only the business investment losses that the CRA confirmed as net capital losses and you entered on line 25300.',
};

export const CAPITAL_SLIP_QUESTIONS = {
  box34: 'Enter box 34 from each 2025 T4PS once. Use a minus sign for a loss in brackets. Do not enter it as a sale.',
  hasOtherAmounts: 'Does the T4PS show any other amount or Yes in box 40? Include box 38 even though it is already in box 34. Answer yes if unsure.',
};

export function readCapitalSlips(reader: Reader, obj: Obj): CapitalSlips {
  const list = reader.get(obj, 't4psSlips');
  const t4psSlips: ProfitSharing[] = [];
  if (list !== undefined) {
    if (!Array.isArray(list)) reader.fail('t4psSlips', 'Enter a list of T4PS slips.');
    else for (let i = 0; i < list.length; i++) {
      const path = `t4psSlips[${i}]`;
      const slip = reader.object(Object.hasOwn(list, i) ? list[i] : undefined, path, ['box34', 'hasOtherAmounts']);
      if (!slip) continue;
      const box34 = reader.requiredMoney(slip, 'box34', path, true);
      const hasOtherAmounts = reader.boolean(slip, 'hasOtherAmounts', path);
      if (box34 !== undefined && hasOtherAmounts !== undefined) t4psSlips.push({ box34, hasOtherAmounts });
    }
  }
  return t4psSlips.length ? { t4psSlips } : {};
}

export function capitalSlipReasons(input: TaxInput): UnsupportedReason[] {
  return (input.t4psSlips ?? []).flatMap((s, i) => s.hasOtherAmounts ? [reasonAt(`t4psSlips[${i}].hasOtherAmounts`, {
    code: 'T4PS_OTHER_AMOUNTS', cra: 'T4PS, page 2',
    message: 'BrightTax covers only T4PS box 34. Check the other boxes and any specified employee tax with the CRA. Box 38 is already included in box 34.',
  })] : []);
}
