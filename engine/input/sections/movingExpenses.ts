// T1-M E (25), pages 1–6. Sources and scope checked 2026-12-23, docs/moving-2025.md.
import { minimumCloserKm, temporaryLivingDays } from '../../../data/2025/moving';
import type { Cents } from '../../money';
import { join, type Obj, type Reader } from '../reader';
import { reasonAt, type Section } from '../section';

export const MOVING_QUESTION = [
  'Does every applicable statement fit your claim? If you are unsure, answer no and check with the CRA.',
  '- I moved once within Canada to work as an employee at a new location. My new home is where I normally live.',
  '- I lived in Saskatchewan throughout 2025. I moved and started that work in 2025.',
  '- I am claiming only an employee move. I excluded moves for school or self-employment and unused expenses from earlier years.',
  '- I moved for my T4 job only. I did not earn self-employment income at the new work location.',
  '- I measured both distances to the new workplace by the shortest public route.',
  '- I paid these eligible costs in 2025 for my move, my household or our belongings. Nobody else is claiming the same costs.',
  '- Transportation and storage costs cover household items, including boats and trailers.',
  '- Travel costs cover the trip from the old home to the new one.',
  `- Temporary lodging and meals near either home cover at most ${temporaryLivingDays} days in total.`,
  '- For each meal or vehicle expense I kept records and receipts for actual costs or calculated the simplified amount using CRA rates for 2025.',
  '- For simplified vehicle costs I used the moving kilometres and the rate where the trip began.',
  '- Lease costs cover cancellation only. I excluded rent paid before cancellation.',
  '- Incidental costs cover address changes on legal documents, replacement driving licences or non-commercial vehicle permits, and utility connections or disconnections. I excluded insurance from these incidental costs.',
  '- Vacant home costs cover only interest, property taxes, insurance, heating and utilities after I moved while I made reasonable efforts to sell.',
  '- During that time the old home was not rented. Neither I nor anyone who lived with me just before the move occupied it.',
  '- I included any penalty for paying off the mortgage on my old home early in other selling costs.',
  '- Selling costs relate to the sale of my old home. I excluded costs from delaying the sale for investment or a better market.',
  '- I did not also enter these selling costs in the home and land section.',
  '- Buying costs include only legal or notarial fees and title registration or transfer taxes. I excluded GST/HST from those taxes.',
  '- I excluded work to make the old home easier to sell, losses on sale and mortgage default insurance.',
  '- I excluded advance house-hunting trips, job-hunting travel and the value of items movers refused.',
  '- I excluded rental cleaning or repairs required by the landlord, replacement personal items, mail forwarding and appliance transformers or adaptors.',
  '- For a mobile home I included at most the estimated cost of moving the personal items carried inside separately.',
  '- I entered every reimbursement or allowance for these costs that was left out of my income.',
  '- For this move I entered only T4 pay from the new workplace. I left out pay without a slip, including tips and occasional earnings on line 10400. I entered only the new workplace share of lines 20700 and 21200 as deductions. BrightTax handles lines 22215 and 22900.',
].join('\n');

export const MOVING_SALE_QUESTION = 'Did you or your spouse or common-law partner sell your old home because of this move? If unsure, answer no.';
// T1-M (25) page 6. Ask only about amounts the person actually has.
export function movingWorkQuestion(hasClaim: boolean, hasExpenses: boolean, hasTips: boolean) {
  if (!hasClaim || (!hasExpenses && !hasTips)) return null;
  return [
    'How much of each amount was for your new workplace?',
    ...(hasExpenses ? ['- Line 22900 after any commission limit, including legal and accounting fees and T4 box 77 repayments'] : []),
    ...(hasTips ? ['- Tips outside your T4 slips on line 10400'] : []),
    'Enter zero for none. Leave an amount blank if you are unsure.',
  ].join('\n');
}

export const costs = [
  'transportationAndStorage', 'travel', 'travelAccommodation', 'travelMeals', 'temporaryAccommodation',
  'temporaryMeals', 'leaseCancellation', 'incidentalCosts', 'vacantHomeCosts', 'realEstateCommission',
  'sellingLegalFees', 'advertising', 'otherSellingCosts', 'buyingLegalFees', 'transferTaxes',
] as const;
const amounts = [...costs, 'reimbursementNotInIncome', 'newWorkIncome', 'newWorkDeductions'] as const;
type Amounts = Record<typeof amounts[number], Cents>;
export type Move = Amounts & {
  newWorkExpenses: Cents | null; newWorkTips: Cents | null;
  oldHomeToNewWorkKm: number; newHomeToNewWorkKm: number; // integer tenths
  soldOldHomeBecauseOfMove: boolean; meetsConditions: boolean;
};

function tenths(reader: Reader, obj: Obj, key: string, path: string) {
  const raw = reader.get(obj, key);
  if (typeof raw === 'string' && /^\d+(?:\.\d)?$/.test(raw)) {
    const value = Number(raw.includes('.') ? raw.replace('.', '') : raw + '0');
    if (Number.isSafeInteger(value)) return value;
  }
  return reader.fail(join(path, key), 'Enter a non-negative distance in kilometres as text with at most one decimal place. Very large distances are not accepted.');
}

export const movingExpenses: Section<Move | null> = {
  none: null,
  read(reader, raw, path) {
    if (raw === null) return null;
    const obj = reader.object(raw, path, [...amounts, 'newWorkExpenses', 'newWorkTips', 'oldHomeToNewWorkKm', 'newHomeToNewWorkKm', 'soldOldHomeBecauseOfMove', 'meetsConditions']);
    if (!obj) return undefined;
    const newWorkExpenses = reader.optionalMoney(obj, 'newWorkExpenses', path);
    const newWorkTips = reader.optionalMoney(obj, 'newWorkTips', path);
    if (newWorkExpenses === undefined || newWorkTips === undefined) return undefined;
    const oldHomeToNewWorkKm = tenths(reader, obj, 'oldHomeToNewWorkKm', path);
    const newHomeToNewWorkKm = tenths(reader, obj, 'newHomeToNewWorkKm', path);
    const soldOldHomeBecauseOfMove = reader.boolean(obj, 'soldOldHomeBecauseOfMove', path);
    const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
    const values: Partial<Amounts> = {};
    for (const key of amounts) {
      const amount = reader.requiredMoney(obj, key, path);
      if (amount !== undefined) values[key] = amount;
    }
    if (Object.keys(values).length !== amounts.length || oldHomeToNewWorkKm === undefined || newHomeToNewWorkKm === undefined ||
        soldOldHomeBecauseOfMove === undefined || meetsConditions === undefined) return undefined;
    if (amounts.every(key => values[key] === 0)) {
      if (newWorkExpenses || newWorkTips) return reader.fail(path, 'Enter workplace amounts only for a moving claim.');
      return null;
    }
    return { ...values as Amounts, newWorkExpenses, newWorkTips, oldHomeToNewWorkKm, newHomeToNewWorkKm, soldOldHomeBecauseOfMove, meetsConditions };
  },
  reasons(move, path, person) {
    if (!move || person.taxYear !== 2025) return [];
    const reasons = [];
    if (!move.meetsConditions) reasons.push(reasonAt(join(path, 'meetsConditions'), {
      code: 'MOVING_CONDITIONS', cra: 'T1-M pages 1 to 3',
      message: 'Check all moving conditions. BrightTax cannot cover more than one move, school, self-employment (including both a job and business at the new location), moves to or from Canada, an earlier move, unused expenses from an earlier year, or simplified vehicle or meal costs you have not calculated using CRA rates.',
    }));
    if (move.oldHomeToNewWorkKm - move.newHomeToNewWorkKm < minimumCloserKm * 10) reasons.push(reasonAt(path, {
      code: 'MOVING_DISTANCE', cra: 'T1-M line 3',
      message: `The CRA does not allow this claim unless the new home is at least ${minimumCloserKm} km closer to the new workplace.`,
    }));
    if (!move.soldOldHomeBecauseOfMove && (move.buyingLegalFees || move.transferTaxes)) reasons.push(reasonAt(join(path, 'soldOldHomeBecauseOfMove'), {
      code: 'MOVING_PURCHASE', cra: 'T1-M lines 21 and 22',
      message: 'You can claim buying costs only if you or your spouse or common-law partner sold your old home because of the move.',
    }));
    return reasons;
  },
  warnings: (move, field) => move && (move.newWorkExpenses !== null || move.newWorkTips !== null) ? [{
    code: 'MOVING_UNUSED_COSTS', field,
    message: 'Check line 30 of Form T1-M. If any moving expenses are left, keep a record to claim them against eligible employment income at the new workplace in a later year.',
  }] : [],
  feeds: () => [],
};
