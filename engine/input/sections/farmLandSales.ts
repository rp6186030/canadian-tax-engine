// Schedule 3, T657 and T936 E (25). See docs/farm-land-2025.md.
import { salesPerParcel } from './farmBuildings';
import { farmSales } from '../../federal/farm-building';
import { EntryError } from '../../entry-error';
import { UnsupportedError } from '../../unsupported-error';
import federal from '../../../data/2025/federal.json';
import { cents, formatDollars, parseDollars, ZERO, type Cents } from '../../money';
import type { Reader } from '../reader';
import { reasonAt, type Person, type Section } from '../section';
import type { TaxInput, UnsupportedReason } from '../types';

const uses = ['farm', 'rental', 'other', 'unsure'] as const;
const answers = ['yes', 'no', 'unsure'] as const;
const firstYear = Number(federal.values.equipmentSaleFirstYear.multiplier);
export type Parcel = {
  readonly path: string;
  readonly yearAcquired: number;
  readonly proceeds: Cents;
  readonly adjustedCostBase: Cents;
  readonly outlaysAndExpenses: Cents;
  readonly gain: Cents;
  readonly use: typeof uses[number];
  readonly qualified: typeof answers[number];
  readonly meetsConditions: boolean;
};

const cra = 'Schedule 3, Part 3 and Guide T4002, Chapter 6';
export const farmLandSales: Section<readonly Parcel[]> = {
  none: [],
  read(reader, raw, field, otherYear) {
    if (raw === undefined) return [];
    if (!Array.isArray(raw)) return reader.fail(field, 'Enter one sale per parcel. Use an empty list for none.');
    const sales: Parcel[] = [];
    for (let i = 0; i < raw.length; i++) {
      const path = `${field}[${i}]`;
      const obj = reader.object(Object.hasOwn(raw, i) ? raw[i] : undefined, path,
        ['yearAcquired', 'proceeds', 'adjustedCostBase', 'outlaysAndExpenses', 'use', 'qualified', 'meetsConditions']);
      if (!obj) continue;
      const yearAcquired = reader.integer(obj, 'yearAcquired', 1000, otherYear ? 9999 : federal.year,
        'Enter a four-digit year no later than 2025.', path);
      const proceeds = reader.requiredMoney(obj, 'proceeds', path);
      const adjustedCostBase = reader.requiredMoney(obj, 'adjustedCostBase', path);
      const outlaysAndExpenses = reader.requiredMoney(obj, 'outlaysAndExpenses', path);
      const use = reader.choice(obj, 'use', path, uses);
      const qualified = reader.choice(obj, 'qualified', path, answers);
      const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
      if (!yearAcquired || proceeds === undefined || adjustedCostBase === undefined || outlaysAndExpenses === undefined
        || !use || !qualified || meetsConditions === undefined || (!proceeds && !adjustedCostBase && !outlaysAndExpenses)) continue;
      const gain = Number(BigInt(proceeds) - BigInt(adjustedCostBase) - BigInt(outlaysAndExpenses));
      if (!Number.isSafeInteger(gain)) return reader.fail(path, 'The loss is too large. Check the price and both costs.');
      sales.push({ path, yearAcquired, proceeds, adjustedCostBase, outlaysAndExpenses, gain: cents(gain), use, qualified, meetsConditions });
    }
    return sales;
  },
  reasons(sales, _path, person: Person & { farmCca?: TaxInput['farmCca'] }) {
    const linked = salesPerParcel(person.farmCca);
    const reasons: UnsupportedReason[] = [];
    for (const s of sales) {
      if (s.yearAcquired < firstYear) reasons.push(reasonAt(s.path + '.yearAcquired', {
        code: 'FARM_LAND_EARLY', cra, message: 'Land owned before 1972 needs a separate calculation. Check Form T1105.',
      }));
      if (s.use === 'unsure') reasons.push(reasonAt(s.path + '.use', {
        code: 'FARM_LAND_USE', cra, message: 'Check with the CRA whether to report this land on your farm or rental statement. This can also change minimum tax.',
      }));
      if (s.qualified === 'unsure') reasons.push(reasonAt(s.path + '.qualified', {
        code: 'FARM_LAND_QUALIFICATION', cra,
        message: 'Check who owned and farmed the land and when in Guide T4002, Chapter 6. To see an estimate without the deduction, choose No. Your tax may be lower if the land qualifies. Check with the CRA before you file.',
      }));
      if (!s.meetsConditions) reasons.push(reasonAt(s.path + '.meetsConditions', {
        code: 'FARM_LAND_CONDITIONS', cra,
        message: linked.get(s.path)?.split
          ? 'Only land needed to use the building counts when part of the land price moves to it. Link that land to the building and enter any extra land as a second farm land sale. Split the price, cost and selling costs reasonably between the two entries. Check any other unmet sale conditions with the CRA. This estimate does not cover a home, quota, movable bins or a structure whose class or cost is unclear.'
          : linked.has(s.path) && s.use === 'farm'
          ? 'Enter each building, fence, dugout, dike, lagoon, silo, well equipment or other supported structure separately under farm depreciation. Check the price split, ownership and sale conditions with the CRA. A home, quota or movable bin in the sale needs a separate check.'
          : s.use !== 'farm'
          ? 'This entry is for land alone. BrightTax covers buildings and structures such as fences only when you sell them with land from your own farm. If you rented the land out or held it for another use, check with the CRA how to report them. Check the sale conditions, ownership, cost and any special gain or loss rules too.'
          : 'This entry is for land alone. Enter buildings and structures such as fences separately under farm depreciation. Check the sale conditions, ownership, cost and any special gain or loss rules with the CRA. A home, quota or movable bin needs a separate check.',
      }));
    }
    return reasons;
  },
  warnings: () => [], feeds: () => [],
};

export const earlierGains = ['gains1985To1991', 'gains1992To1993', 'gains1994', 'gains1995', 'gains1996To1999',
  'gains2000', 'gains2001', 'gains2002To2024'] as const;
const required = ['investmentExpenses', 'loss1985', 'businessInvestmentLosses', 'netCapitalLosses', 'deductions'] as const;
type History = Readonly<Record<typeof required[number], Cents> & Record<typeof earlierGains[number] | 'investmentIncome', Cents | null>>;
type Claim = { readonly claimed: Cents | null; readonly history: History | 'unsure' | null; readonly meetsConditions: boolean };

function readHistory(reader: Reader, raw: unknown, path: string, otherYear: boolean) {
  if (raw === null || raw === 'unsure') return raw;
  const nullable = [...earlierGains, 'investmentIncome'];
  const obj = reader.object(raw, path, [...required, ...nullable]);
  if (!obj) return;
  const entries = [...required.map(k => [k, reader.requiredMoney(obj, k, path)] as const),
    ...nullable.map(k => [k, reader.money(obj, k, path)] as const)];
  if (entries.some(([, amount]) => amount === undefined)) return;
  const history = Object.fromEntries(entries) as History;
  const limit = parseDollars(federal.values.capitalLoss1985Limit.amount);
  if (!otherYear && history.loss1985 > limit) {
    return reader.fail(path + '.loss1985', `The 1985 loss cannot exceed ${formatDollars(limit)} on Form T657, Step 2, line 10.`);
  }
  if (!otherYear && history.deductions > parseDollars(federal.values.capitalGainsDeductionLimit.amount)) {
    return reader.fail(path + '.deductions', 'Earlier capital gains deductions exceed the lifetime limit. Check your earlier returns.');
  }
  return history;
}

export const capitalGainsDeduction: Section<Claim | null> = {
  none: null,
  read(reader, raw, path, otherYear) {
    if (raw == null) return null;
    const obj = reader.object(raw, path, ['claimed', 'history', 'meetsConditions']);
    if (!obj) return;
    const claimed = reader.money(obj, 'claimed', path);
    const history = readHistory(reader, reader.get(obj, 'history'), path + '.history', otherYear);
    const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
    if (claimed === undefined || history === undefined || meetsConditions === undefined) return;
    return { claimed, history, meetsConditions };
  },
  reasons(value, path) {
    if (!value || value.claimed === ZERO) return [];
    if (value.history === 'unsure') return [reasonAt(path + '.history', {
      code: 'FARM_LAND_HISTORY', cra: 'Form T657 Step 2 and Form T936 Part 3',
      message: 'Earlier expenses, deductions or losses can reduce your limit. Check your earlier returns with the CRA or enter zero to estimate without this deduction.',
    })];
    return value.meetsConditions ? [] : [reasonAt(path + '.meetsConditions', {
      code: 'FARM_LAND_DEDUCTION', cra: 'Form T657 Chart 2, Form T2048 and Form T936 page 2',
      message: 'A deduction before 2001, a qualifying transfer or conversion, or other investment expenses need a separate check. Ask the CRA about your limit or enter zero to estimate without this deduction.',
    })];
  },
  warnings: () => [], feeds: () => [],
};

export function checkFarmLand(reader: Reader, input: TaxInput) {
  const { farmLandSales: sales, capitalGainsDeduction: claim, businessInvestmentLoss: loss } = input;
  for (const s of sales) {
    if (s.yearAcquired < input.birthYear) {
      reader.fail(s.path + '.yearAcquired', 'Enter the year you became an owner. It cannot be before your year of birth.');
    }
  }
  let properties;
  try {
    properties = farmSales(input).properties;
  } catch (error) {
    if (error instanceof UnsupportedError) return error.reason;
    if (error instanceof EntryError) return reader.fail(error.field, error.message);
    throw error;
  }
  const buildings = properties.length > sales.length;
  const parcels = properties.filter(s => s.qualified === 'yes');
  const gain = parcels.reduce((n, s) => n + BigInt(s.gain), 0n);
  if (gain > 0n && !claim) reader.fail('capitalGainsDeduction', buildings
    ? 'Choose the maximum, a smaller amount or zero for your qualified farm property gain.'
    : 'Choose the maximum, a smaller amount or zero for your qualified farm land gain.');
  if (!claim || claim.claimed === ZERO && (!claim.meetsConditions || !parcels.length || claim.history === 'unsure')) return;
  if (!parcels.length || (gain <= 0n && claim.claimed)) {
    reader.fail('capitalGainsDeduction.claimed', buildings
      ? 'A deduction needs a gain on qualified farm property. Check each property or remove the claim.'
      : 'A deduction needs a gain on qualified farm land. Check the parcels or remove the claim.');
  }
  if (claim.meetsConditions && claim.history !== 'unsure' && loss &&
    BigInt(loss.priorDeductions) !== BigInt(claim.history?.deductions ?? ZERO) * BigInt(federal.values.priorDeductionFactor.multiplier)) {
    reader.fail('capitalGainsDeduction.history', 'Check the earlier deductions. With no earlier adjustments, line 7 of T1436 must be twice the deductions on T657, Chart 2, line 18.');
  }
}
