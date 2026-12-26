// T4A (25), pages 1 and 2 and CRA Folio S1-F2-C3. See docs/t4a-students-2025.md, docs/pensions-2025.md and docs/rdsp-income-2025.md.
import { ZERO, type Cents } from '../../money';
import type { Reader } from '../reader';
import { reasonAt, type Section } from '../section';
import type { TaxInput } from '../types';
import { seniorBirthYear } from './seniors';

export const OTHER_BOXES = [
  'Does this T4A show any other amount? Answer yes if you are unsure.',
  '- Enter only boxes 016, 018, 020, 022, 024, 028, 042, 048, 105, 116, 124, 130 and 131.',
  '- Ignore box 030 if all of it is a farm patronage dividend you already included on line 9605.',
  '- Ignore boxes 108, 158, 180 and 190. Box 018 already includes them.',
  '- Ignore boxes 111 and 115. Box 024 already includes them.',
  '- Leave out box 135 here. Enter any eligible health plan premiums you paid in the medical expenses section. Count each expense only once.',
  '- For past-service contributions in box 032, answer yes only if you want to deduct them on your 2025 return.',
  '- Answer yes for amounts in boxes 102, 109, 110, 128, 133 or 194, even if another box includes them.',
  '- Ignore boxes 014, 036, 037 and 210. Boxes 116 and 124 help with northern residents deductions. Do not add them to income.',
  '- Skip boxes 012, 013, 015 and 061. Never enter a SIN or account number.',
].join('\n');

export const AWARD_CONDITIONS = [
  'Answer yes only if all statements that apply to you are true. Answer no if you are unsure.',
  'If you have a T2202, check box 24 for part-time months and box 25 for full-time months.',
  '- Each box 105 amount is a scholarship, fellowship or bursary.',
  '- None was for employment or business. None was a research grant, an arts project grant or a prize.',
  '- If I entered award amounts for a program, I included only support for my enrolment in a qualifying program.',
  '- If I entered award amounts for a program, I checked the award terms, the program length and the period of support.',
  '- If I entered a full-time amount, I was a full-time qualifying student in that program in 2024, 2025 or 2026.',
  '- If I entered a part-time amount, I was a part-time qualifying student in that program in 2024, 2025 or 2026.',
  '- I did not claim a scholarship exemption for a postdoctoral fellowship.',
  '- If I entered part-time costs, I counted only tuition paid to the designated school and materials essential to the program.',
  '- If I entered costs for materials, those materials normally last only for the program.',
  '- If I entered part-time costs, I did not use them for an exemption in an earlier year.',
].join('\n');

export const BOX018_QUESTION = [
  'Was the lump sum in box 018 from a specified pension plan (SPP) or a money purchase registered pension plan (RPP)?',
  '- Choose yes if all of it was from those plans. Choose no if none of it was.',
  '- Choose unsure if only part was from those plans or you do not know. If you were 65 or older at the end of 2025, check with the payer.',
].join('\n');

const plans = ['yes', 'no', 'unsure'] as const;
const pensionBoxes = ['box016', 'box018', 'box024'] as const;
const boxes = [...pensionBoxes, 'box020', 'box022', 'box028', 'box042', 'box048', 'box105', 'box116', 'box124', 'box130', 'box131'] as const;
type Slip = Readonly<Record<typeof boxes[number], Cents | null>> & {
  readonly hasOtherBoxes: boolean;
  readonly box018Plan: typeof plans[number] | null;
};
type Split = {
  readonly fullTimeExempt: Cents;
  readonly partTimeAwards: Cents;
  readonly partTimeCosts: Cents;
  readonly meetsConditions: boolean;
};

export const t4aSlips: Section<readonly Slip[]> = {
  none: [],
  read(reader, raw, path) {
    if (!Array.isArray(raw)) return reader.fail(path, 'Enter a list of T4A slips. Use an empty list if you have none.');
    const slips: Slip[] = [];
    for (let i = 0; i < raw.length; i++) {
      const field = `${path}[${i}]`;
      const obj = reader.object(Object.hasOwn(raw, i) ? raw[i] : undefined, field, [...boxes, 'hasOtherBoxes', 'box018Plan']);
      if (!obj) continue;
      const amounts = Object.fromEntries(boxes.map(box => {
        const signed = pensionBoxes.some(key => key === box);
        const value = reader.get(obj, box) === undefined ? null : reader.money(obj, box, field, signed);
        return [box, value ?? null];
      })) as Record<typeof boxes[number], Cents | null>;
      const box018Plan = (amounts.box018 ?? ZERO) > ZERO || reader.get(obj, 'box018Plan') != null
        ? reader.choice(obj, 'box018Plan', field, plans) ?? null : null;
      slips.push({ ...amounts, box018Plan, hasOtherBoxes: reader.boolean(obj, 'hasOtherBoxes', field) ?? false });
    }
    return slips;
  },
  reasons: (slips, path, person) => slips.flatMap((slip, i) => {
    const field = `${path}[${i}]`;
    const reasons = pensionBoxes.flatMap(box => (slip[box] ?? ZERO) < ZERO ? [reasonAt(`${field}.${box}`, {
      code: 'NEGATIVE_T4A_PENSION', cra: 'T4A, page 2',
      message: 'BrightTax cannot handle negative pension, lump-sum or annuity amounts on a T4A.',
    })] : []);
    if (slip.hasOtherBoxes) reasons.push(reasonAt(`${field}.hasOtherBoxes`, {
      code: 'T4A_OTHER_BOXES', cra: 'T4A, page 2',
      message: 'This T4A has another amount that BrightTax cannot handle yet.',
    }));
    if (person.birthYear <= seniorBirthYear && (slip.box018 ?? ZERO) > ZERO && slip.box018Plan === 'unsure') reasons.push(reasonAt(`${field}.box018Plan`, {
      code: 'T4A_LUMP_SUM_PLAN', cra: '5000-G, Retirement income summary table, footnote 1',
      message: 'Check with the payer. BrightTax needs to know whether the whole T4A box 018 amount came from a specified pension plan or a money purchase registered pension plan.',
    }));
    return reasons;
  }),
  warnings: () => [],
  feeds: (slips, path) => slips.flatMap((slip, i) => (['box022', 'box028', 'box042', 'box130', 'box131'] as const).flatMap(box => {
    const amount = slip[box];
    const line = box === 'box022' ? '43700' : box === 'box131' ? '12500' : '13000';
    return amount === null ? [] : [{ line, amount, input: `${path}[${i}].${box}` }];
  })),
};

export const scholarships: Section<Split | null> = {
  none: null,
  read(reader, raw, path) {
    if (raw === null) return null;
    const obj = reader.object(raw, path, ['fullTimeExempt', 'partTimeAwards', 'partTimeCosts', 'meetsConditions']);
    if (!obj) return undefined;
    const fullTimeExempt = reader.requiredMoney(obj, 'fullTimeExempt', path);
    const partTimeAwards = reader.requiredMoney(obj, 'partTimeAwards', path);
    const partTimeCosts = reader.requiredMoney(obj, 'partTimeCosts', path);
    const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
    if (fullTimeExempt === undefined || partTimeAwards === undefined || partTimeCosts === undefined || meetsConditions === undefined) return undefined;
    return { fullTimeExempt, partTimeAwards, partTimeCosts, meetsConditions };
  },
  reasons: () => [],
  warnings: () => [],
  feeds: () => [],
};

export function checkT4aTotals(reader: Reader, { taxYear, t4aSlips, scholarships, selfEmployment, farming }: TaxInput): void {
  let total = 0n;
  const fees = { box020: 0n, box048: 0n };
  for (const [i, slip] of t4aSlips.entries()) {
    for (const box of ['box020', 'box048'] as const) {
      fees[box] += BigInt(slip[box] ?? ZERO);
      if (fees[box] > BigInt(Number.MAX_SAFE_INTEGER)) {
        return reader.fail(`t4aSlips[${i}].${box}`, 'These T4A amounts total too much to calculate safely. Check the slips.');
      }
    }
    total += BigInt(slip.box105 ?? ZERO);
    if (total > BigInt(Number.MAX_SAFE_INTEGER)) {
      return reader.fail(`t4aSlips[${i}].box105`, 'The total of the box 105 amounts is too large. Check the slips.');
    }
  }
  if (scholarships && BigInt(scholarships.fullTimeExempt) + BigInt(scholarships.partTimeAwards) > total) {
    reader.fail('scholarships', 'The full-time and part-time awards together cannot exceed the total of all T4A boxes 105.');
  }
  if (taxYear !== 2025) return;
  function checkEarlier(field: string, earlier: Cents | undefined, commission: boolean) {
    if (!earlier) return;
    const slips = commission ? fees.box020 : fees.box048;
    if (!slips) reader.fail(field, commission
      ? 'Enter the T4A slip showing box 020 before entering commissions reported earlier.'
      : 'Enter the T4A slip showing box 048 before entering fees reported earlier.');
    else if (BigInt(earlier) > slips) reader.fail(field,
      `The amount reported earlier cannot exceed the total of box ${commission ? '020' : '048'} on your T4A slips.`);
  }
  if (selfEmployment) checkEarlier('selfEmployment.t4aReportedEarlier', selfEmployment.t4aReportedEarlier, selfEmployment.kind === 'commission');
  if (farming && 'method' in farming) checkEarlier('farming.t4aReportedEarlier', farming.t4aReportedEarlier, false);
}

export function awardReasons(input: TaxInput) {
  const split = input.scholarships;
  if (!split) return [];
  if (split.partTimeAwards && (input.disabilityAmount || input.tuition?.disabilityOrImpairment || input.canadaWorkersBenefit?.claimDisabilitySupplement)) {
    return [reasonAt('scholarships.partTimeAwards', {
      code: 'PART_TIME_DISABILITY', cra: 'CRA Folio S1-F2-C3, paragraph 3.95',
      message: 'The part-time cost limit does not apply if you qualify for the disability tax credit or an impairment prevents full-time study. BrightTax cannot handle this exception yet.',
    })];
  }
  if (!split.meetsConditions && (split.partTimeCosts || input.t4aSlips.some(slip => slip.box105))) {
    return [reasonAt('scholarships.meetsConditions', {
      code: 'AWARD_CONDITIONS', cra: 'T1 line 13010',
      message: 'BrightTax cannot work out the scholarship exemption unless you confirm the award conditions.',
    })];
  }
  return [];
}
