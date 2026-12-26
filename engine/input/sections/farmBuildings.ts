// T4002 ch.4, RC4060 pp.68, 84–85 and T4037, Selling a building.
import federal from '../../../data/2025/federal.json';
import { cents, multiplyDivide, type Cents } from '../../money';
import type { TaxInput } from '../types';
import type { Reader } from '../reader';
import { reasonAt } from '../section';
import type { EquipmentClass } from './equipmentSales';
import type { Parcel } from './farmLandSales';

export const buildingClasses = ['1', '3', '6'] as const;
const costs = ['capitalCost', 'proceeds', 'sellingExpenses'] as const;
// T4002 CCA chart and RC4060 pp.107–108. A silo needs a separate building check.
export const structures6 = ['fence', 'dugout', 'dike', 'lagoon', 'irrigationPond', 'waterTower'] as const;
export const structures8 = ['silo', 'wellEquipment', 'building'] as const;
const details = ['landSale', 'yearAcquired', 'qualified', 'structure'];
type Item = Readonly<Record<typeof costs[number], Cents> & { path: string }>;
export type Linked = Item & {
  readonly landSale: number; readonly yearAcquired: number; readonly qualified: Parcel['qualified'];
  readonly structure?: typeof structures6[number] | typeof structures8[number];
};
export const isLinked = (s: Item): s is Linked => 'landSale' in s;
export const isBuilding = (s: Item) => isLinked(s) && (!s.structure || s.structure === 'building');
export type BuildingClass = Omit<EquipmentClass<typeof buildingClasses[number] | '8'>, 'dispositions'> & {
  readonly dispositions: readonly (Linked | Item)[];
  readonly classCapitalCost: Cents | null;
};

export function salesPerParcel(entry: TaxInput['farmCca'] = null) {
  const counts = new Map<string, { buildings: number; structure: boolean; split: boolean }>();
  for (const row of entry?.classes ?? []) if ('classCapitalCost' in row) {
    for (const s of row.dispositions) {
      if (!isLinked(s)) continue;
      const path = 'farmLandSales[' + (s.landSale - 1) + ']';
      const link = counts.get(path) ?? { buildings: 0, structure: false, split: false };
      if (isBuilding(s)) link.buildings++;
      // Folio S3-F4-C1 ¶1.93. A loss on extra land can hide a gain on the yard.
      if (typeof costAmount(row, s) === 'number') link.split = true;
      if (s.structure) link.structure = true;
      counts.set(path, link);
    }
  }
  return counts;
}

export function buildingEntry(raw: unknown) {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  if (!Object.hasOwn(obj, 'class')) return false;
  if (buildingClasses.some(n => n === obj['class'])) return true;
  // A Class 8 building cannot be treated as an ordinary piece of equipment.
  const sales = Object.hasOwn(obj, 'dispositions') && obj['dispositions'];
  return obj['class'] === '8' && Array.isArray(sales) && sales.some(s => s && details.some(k => Object.hasOwn(s, k)));
}

export function needsPool(row: Pick<BuildingClass, 'openingUcc' | 'additions' | 'dispositions'>) {
  return !!(row.openingUcc || row.additions) && row.dispositions.some(s => isBuilding(s) && s.proceeds < s.capitalCost);
}

export function readBuildingClass(reader: Reader, raw: unknown, path: string, otherYear: boolean): BuildingClass | undefined {
  const obj = reader.object(raw, path, ['class', 'openingUcc', 'additions', 'claim', 'dispositions', 'hasPropertyAtYearEnd', 'classCapitalCost']);
  if (!obj) return;
  const number = reader.choice(obj, 'class', path, [...buildingClasses, '8'] as const);
  const openingUcc = reader.requiredMoney(obj, 'openingUcc', path);
  const additions = reader.requiredMoney(obj, 'additions', path);
  const claim = reader.money(obj, 'claim', path);
  const hasPropertyAtYearEnd = reader.boolean(obj, 'hasPropertyAtYearEnd', path);
  const list = path + '.dispositions';
  const sales = reader.get(obj, 'dispositions');
  if (!Array.isArray(sales)) return reader.fail(list, 'List each item sold from this class. Use an empty list for none.');
  const dispositions: (Item | Linked)[] = [];
  for (let i = 0; i < sales.length; i++) {
    const at = list + '[' + i + ']';
    const item = reader.object(Object.hasOwn(sales, i) ? sales[i] : undefined, at, [...costs, ...details]);
    if (!item) return;
    const capitalCost = reader.requiredMoney(item, 'capitalCost', at);
    const proceeds = reader.requiredMoney(item, 'proceeds', at);
    const sellingExpenses = reader.requiredMoney(item, 'sellingExpenses', at);
    if (capitalCost === undefined || proceeds === undefined || sellingExpenses === undefined) return;
    const amounts = { path: at, capitalCost, proceeds, sellingExpenses };
    const active = capitalCost || proceeds || sellingExpenses;
    const simple = details.every(k => !Object.hasOwn(item, k));
    if (number === '8' && simple) {
      if (active) dispositions.push(amounts);
      continue;
    }
    const tagged = Object.hasOwn(item, 'structure');
    if (tagged && number !== '6' && number !== '8') return reader.fail(at + '.structure',
      'Check the class. Only Classes 6 and 8 have separate structure choices.');
    const structure = tagged ? reader.choice(item, 'structure', at, number === '6' ? structures6 : structures8) : undefined;
    if (tagged && !structure) return;
    // Older Class 6 disposals have no link or qualification. Keep the explicit stop.
    const old = number === '6' && simple;
    const landSale = old ? 0 : reader.integer(item, 'landSale', 1, Number.MAX_SAFE_INTEGER, 'Choose the farm land sale for this item.', at);
    const yearAcquired = old ? 0 : reader.integer(item, 'yearAcquired', 1000, otherYear ? 9999 : federal.year, 'Enter a four-digit year no later than 2025.', at);
    const qualified = old ? 'unsure' : reader.choice(item, 'qualified', at, ['yes', 'no', 'unsure'] as const);
    if (landSale === undefined || yearAcquired === undefined || !qualified) return;
    if (active) dispositions.push({ ...amounts, landSale, yearAcquired, qualified, ...structure ? { structure } : {} });
  }
  if (!number || openingUcc === undefined || additions === undefined || claim === undefined || hasPropertyAtYearEnd === undefined) return;
  if (!sales.length && !openingUcc && !additions && hasPropertyAtYearEnd) return reader.fail(path + '.hasPropertyAtYearEnd',
    'There is no balance, purchase or sale here. Enter the missing amounts or leave out this class if everything was fully depreciated.');
  const row = { class: number, openingUcc, additions, claim, hasPropertyAtYearEnd, dispositions };
  const legacy = dispositions.some(s => isLinked(s) && (!s.landSale || (number === '8' && !s.structure)));
  const pooled = !legacy && hasPropertyAtYearEnd && needsPool(row);
  const classCapitalCost = pooled ? reader.requiredMoney(obj, 'classCapitalCost', path) : null;
  if (classCapitalCost === undefined) return;
  if (legacy) return { ...row, classCapitalCost };
  if (!pooled && Object.hasOwn(obj, 'classCapitalCost')) return reader.fail(path + '.classCapitalCost',
    'Leave out the class cost unless a building sold below cost and property remains in a class with a balance.');
  const sold = dispositions.reduce((sum, s) => sum + BigInt(s.capitalCost), 0n);
  if (classCapitalCost !== null && (BigInt(classCapitalCost) < sold || classCapitalCost < additions)) {
    return reader.fail(path + '.classCapitalCost', 'Include every item sold, all additions and everything left in the class, before depreciation.');
  }
  if (!hasPropertyAtYearEnd && (BigInt(additions) > sold || openingUcc && !dispositions.length)) {
    return reader.fail(path + '.hasPropertyAtYearEnd', !sales.length
      ? 'If nothing was left in this class, include every sale, trade-in or scrapped item, even if you got nothing for it. Otherwise answer yes.'
      : 'Check what you kept and include every item sold from this class.');
  }
  if (!otherYear && dispositions.length) {
    const bought = dispositions.filter(s => isLinked(s) && s.yearAcquired === federal.year);
    if (bought.reduce((n, s) => n + BigInt(s.capitalCost), 0n) > BigInt(additions))
      return reader.fail(path + '.additions', 'Include the cost of each item acquired and sold in 2025.');
    if (openingUcc && !hasPropertyAtYearEnd && bought.length === dispositions.length)
      return reader.fail(path + '.openingUcc', 'Check the opening balance and include any older items you sold or kept.');
  }
  if (claim && !openingUcc && !additions) return reader.fail(path + '.claim', 'There is no balance or purchase to claim against.');
  return { ...row, classCapitalCost };
}

const cra = 'Guide T4002, Chapters 4 and 6, and Schedule 3, Part 3';
export const structureStop = 'Enter each building or structure separately with its class, year, farm land sale and qualification. For Class 8, say which kind of structure you sold. If unsure, check the class and costs with the CRA.';
export function buildingReason(row: BuildingClass, path: string) {
  if (row.dispositions.some(s => isLinked(s) && (!s.landSale || (row.class === '8' && !s.structure))))
    return reasonAt(path, { code: 'FARM_BUILDING_SALE', cra, message: structureStop });
  if ((row.class === '1' || row.class === '3') && !row.dispositions.length) return reasonAt(path, { code: 'FARM_BUILDING_CLASS', cra,
    message: 'BrightTax covers Class 1 and 3 farm depreciation only in a class with a building sold with land. Check any separate claim with the CRA.' });
  for (const s of row.dispositions) {
    if (!isLinked(s)) continue;
    const kind = isBuilding(s) ? 'building' : 'structure';
    if (s.yearAcquired < Number(federal.values.equipmentSaleFirstYear.multiplier)) return reasonAt(s.path + '.yearAcquired', {
      code: 'FARM_BUILDING_EARLY', cra, message: 'A ' + kind + ' owned before 1972 needs a separate calculation. Check Form T1105 with the CRA.' });
    if (s.qualified === 'unsure') return reasonAt(s.path + '.qualified', { code: 'FARM_BUILDING_QUALIFICATION', cra,
      message: s.structure ? 'Check with the CRA whether this property is real estate and meets the ownership and farming tests in Guide T4002, Chapter 6. Check it separately from the land. Choose No for an estimate without treating it as qualified. Your tax may be lower if it qualifies.'
        : 'Check who owned and used this building and when. Ask the CRA about Guide T4002, Chapter 6. Choose No for an estimate without treating the building as qualified. Your tax may be lower if it qualifies.' });
  }
}

type SalePrice = Pick<Item, 'proceeds' | 'capitalCost'>;
type Balance = Pick<BuildingClass, 'openingUcc' | 'additions'>;

// Folio S3-F4-C1 1.90. The recorded costs themselves can understate the share.
export function belowClassBalance(row: Balance, sale: SalePrice) {
  return sale.proceeds < sale.capitalCost && BigInt(sale.proceeds) < BigInt(row.openingUcc) + BigInt(row.additions);
}

// T4002 and T4036 Calculation A line 9. When the class closes, all costs are already known.
export function costAmount(row: Balance & { classCapitalCost: Cents | null; dispositions: readonly SalePrice[] }, sale: Item) {
  // Rental buildings carry their land directly. Farm buildings link to a parcel.
  const building = 'land' in sale ? !!sale.land : isBuilding(sale);
  if (!building || sale.proceeds >= sale.capitalCost) return null;
  const ucc = BigInt(row.openingUcc) + BigInt(row.additions);
  if (!ucc) return null;
  const pool = row.classCapitalCost ?? row.dispositions.reduce((sum, s) => sum + BigInt(s.capitalCost), 0n);
  if (ucc > BigInt(Number.MAX_SAFE_INTEGER) || pool > BigInt(Number.MAX_SAFE_INTEGER)) return 'overflow';
  const amount = multiplyDivide(cents(Number(ucc)), sale.capitalCost, cents(Number(pool)));
  return sale.proceeds < amount ? amount : null;
}
