// CRA Folio S1-F2-C3, paragraphs 3.90–3.97 and 3.101. See docs/t4a-students-2025.md.
import type { LineCalculation } from '../draft';
import type { SupportedTaxInput } from '../input/types';
import { add, floorAtZero, minCents, subtract, ZERO } from '../money';
import type { RateFile, RateFiles } from '../rate-file';
import { federalRates, show, worksheet } from './worksheet';

// The total-income safety check needs only the taxable part, even for a very large exempt award.
export function awardAmounts(input: SupportedTaxInput, file: RateFile) {
  const boxes = input.t4aSlips.flatMap(({ box105 }, i) =>
    box105 === null ? [] : [{ amount: box105, input: `t4aSlips[${i}].box105` }]);
  const total = add(...boxes.map(box => box.amount));
  const full = input.scholarships?.fullTimeExempt ?? ZERO;
  const awards = input.scholarships?.partTimeAwards ?? ZERO;
  const costs = input.scholarships?.partTimeCosts ?? ZERO;
  const basic = federalRates(file, input.taxYear).amount('scholarshipBasicExemption');
  const remaining = subtract(subtract(total, full), minCents(awards, costs));
  return { boxes, total, full, awards, costs, basic, taxable: floorAtZero(subtract(remaining, basic.amount)) };
}

export function scholarshipIncome(input: SupportedTaxInput, files: RateFiles): LineCalculation {
  return draft => {
    if (!input.t4aSlips.some(slip => slip.box105)) return null;
    const { boxes, total, full, awards, costs, basic, taxable } = awardAmounts(input, files.federal);
    if (taxable === ZERO) return null;
    const fields = input.scholarships === null ? ['scholarships']
      : ['scholarships.fullTimeExempt', 'scholarships.partTimeAwards', 'scholarships.partTimeCosts', 'scholarships.meetsConditions'];
    return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('13010',
      "Taxable scholarships, fellowships, bursaries and artists' project grants", taxable,
      `T4A box 105 total ${show(total)} minus full-time exemption ${show(full)} minus the lesser of part-time awards ${show(awards)} and costs ${show(costs)} minus one basic exemption of ${show(basic.amount)}`,
      [...boxes, ...fields.map(input => ({ input })), basic]);
  };
}
