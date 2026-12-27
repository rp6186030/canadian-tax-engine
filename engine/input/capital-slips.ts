// T4PS (25) and T5008 (25), both page 2. See docs/capital-gains-2025.md.
// Optional on older returns. The sole-slip check needs the other sections.
import { ZERO, type Cents } from '../money';
import type { Obj, Reader } from './reader';
import { reasonAt } from './section';
import type { TaxInput, UnsupportedReason } from './types';

type ProfitSharing = { readonly box34: Cents; readonly hasOtherAmounts: boolean };
type NegativeSlip = {
  readonly box21: Cents;
  readonly soleSlipConfirmed: boolean;
  readonly capitalConditionsConfirmed: boolean;
};
export type CapitalSlips = {
  readonly t4psSlips?: readonly ProfitSharing[];
  readonly negativeT5008?: NegativeSlip;
};

// Show these exceptions only with the corresponding entry pages. A Yes to
// a broad question can still mean another unsupported item on the same list.
export const CAPITAL_SCOPE_INSTRUCTIONS = {
  capitalGains: 'For the whole list, leave out T4PS box 34 and a negative T5008 box 21 already entered separately. Leave out converted business investment losses entered on line 25300. Check registered accounts for replacements when you sell outside a plan at a loss.',
  otherInvestmentIncome: 'Leave out a T4PS if you entered box 34, there is no other amount and box 40 is not Yes.',
  lossesOfOtherYears: 'Leave out only the business investment losses that the CRA confirmed as net capital losses and you entered on line 25300.',
};

export const CAPITAL_SLIP_QUESTIONS = {
  box34: 'Enter box 34 from each 2025 T4PS once. Use a minus sign for a loss in brackets. Do not enter it as a sale.',
  hasOtherAmounts: 'Does the T4PS show any other amount or Yes in box 40? Include box 38 even though it is already in box 34. Answer yes if unsure.',
  box21: 'Enter the negative amount from T5008 box 21 in Canadian dollars. Do not subtract box 20 or selling expenses or enter the sale again.',
  soleSlipConfirmed: 'Was this your only tax slip for 2025? Count all tax slips, even those unrelated to this sale. Answer no if unsure.',
  capitalConditionsConfirmed: 'Was this your own investment outside a registered plan, sold at fair market value at arm’s length? Answer yes only if you checked your records and the full loss in box 21 is allowed on Schedule 3. Answer no for business trading, options, short sales, a possible superficial loss or any uncertainty.',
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

  const raw = reader.get(obj, 'negativeT5008');
  const slips = t4psSlips.length ? { t4psSlips } : {};
  if (raw == null) return slips;
  const path = 'negativeT5008';
  const slip = reader.object(raw, path, ['box21', 'soleSlipConfirmed', 'capitalConditionsConfirmed']);
  if (!slip) return slips;
  const box21 = reader.requiredMoney(slip, 'box21', path, true);
  const soleSlipConfirmed = reader.boolean(slip, 'soleSlipConfirmed', path);
  const capitalConditionsConfirmed = reader.boolean(slip, 'capitalConditionsConfirmed', path);
  if (box21 !== undefined && box21 >= ZERO) reader.fail(path + '.box21', 'Only a negative box 21 belongs here. Enter an ordinary sale with its proceeds, adjusted cost base and selling expenses.');
  if (box21 === undefined || soleSlipConfirmed === undefined || capitalConditionsConfirmed === undefined) return slips;
  return { ...slips, negativeT5008: { box21, soleSlipConfirmed, capitalConditionsConfirmed } };
}

// "No other slips" is undefined on the T5008. Check known slips as well as
// asking about slips outside these entries. A partner’s RC210 is theirs.
function anotherSlip(i: TaxInput) {
  return i.t4aP || i.t4aOas || i.t4Slips.length || i.t4aSlips.length || i.t4rifSlips.length ||
    i.t4rspSlips.length || i.t4eSlips.length || i.t5007Slips.length || i.t5013Slips.length ||
    i.t5Slips.length || i.t3Slips.length || i.t4psSlips?.length || i.fhsa?.withdrawals?.slips.length ||
    i.fhsa?.contributions2025 || i.canadaWorkersBenefit?.advancedBasic || i.canadaWorkersBenefit?.advancedDisability;
}

export function capitalSlipReasons(input: TaxInput): UnsupportedReason[] {
  const reasons = (input.t4psSlips ?? []).flatMap((s, i) => s.hasOtherAmounts ? [reasonAt(`t4psSlips[${i}].hasOtherAmounts`, {
    code: 'T4PS_OTHER_AMOUNTS', cra: 'T4PS, page 2',
    message: 'BrightTax covers only T4PS box 34. Check the other boxes and any specified employee tax with the CRA. Box 38 is already included in box 34.',
  })] : []);
  const slip = input.negativeT5008;
  if (!slip) return reasons;
  if (!slip.soleSlipConfirmed || anotherSlip(input) || input.capitalGains?.dispositions.some(d => d.type === 'shares')) {
    reasons.push(reasonAt('negativeT5008.soleSlipConfirmed', {
      code: 'T5008_OTHER_SLIPS', cra: 'T5008, page 2, box 21',
      message: 'BrightTax can use a negative box 21 only for your sole slip and only if no other sale uses lines 13199 and 13200. Ask the CRA how to report the loss with other slips or sales.',
    }));
  }
  if (!slip.capitalConditionsConfirmed) reasons.push(reasonAt('negativeT5008.capitalConditionsConfirmed', {
    code: 'T5008_CAPITAL_CONDITIONS', cra: 'T5008, page 2, box 21',
    message: 'Check with the CRA whether the full negative amount in T5008 box 21 belongs on Schedule 3 as a capital loss.',
  }));
  return reasons;
}
