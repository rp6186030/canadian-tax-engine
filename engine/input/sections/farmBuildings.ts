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
const details = ['landSale', 'yearAcquired', 'qualified'];
export type Building = Readonly<Record<typeof costs[number], Cents> & {
  path: string; landSale: number; yearAcquired: number; qualified: Parcel['qualified'];
}>;
export type BuildingClass = Omit<EquipmentClass<typeof buildingClasses[number] | '8'>, 'dispositions'> & {
  readonly dispositions: readonly Building[];
  readonly classCapitalCost: Cents | null;
};

export function buildingsPerParcel(entry: TaxInput['farmCca'] = null) {
  const counts = new Map<string, number>();
  for (const row of entry?.classes ?? []) if ('classCapitalCost' in row) {
    for (const s of row.dispositions) {
      const path = 'farmLandSales[' + (s.landSale - 1) + ']';
      counts.set(path, (counts.get(path) ?? 0) + 1);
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
  return !!(row.openingUcc || row.additions) && row.dispositions.some(s => s.proceeds < s.capitalCost);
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
  if (!Array.isArray(sales)) return reader.fail(list, 'List each building sold with land. Use an empty list for none.');
  const dispositions: Building[] = [];
  for (let i = 0; i < sales.length; i++) {
    const at = list + '[' + i + ']';
    const item = reader.object(Object.hasOwn(sales, i) ? sales[i] : undefined, at, [...costs, ...details]);
    if (!item) return;
    const capitalCost = reader.requiredMoney(item, 'capitalCost', at);
    const proceeds = reader.requiredMoney(item, 'proceeds', at);
    const sellingExpenses = reader.requiredMoney(item, 'sellingExpenses', at);
    // Older Class 6 disposals have no link or qualification. Keep the explicit stop.
    const old = number === '6' && details.every(k => !Object.hasOwn(item, k));
    const landSale = old ? 0 : reader.integer(item, 'landSale', 1, Number.MAX_SAFE_INTEGER, 'Choose the farm land sale for this building.', at);
    const yearAcquired = old ? 0 : reader.integer(item, 'yearAcquired', 1000, otherYear ? 9999 : federal.year, 'Enter a four-digit year no later than 2025.', at);
    const qualified = old ? 'unsure' : reader.choice(item, 'qualified', at, ['yes', 'no', 'unsure'] as const);
    if (capitalCost === undefined || proceeds === undefined || sellingExpenses === undefined ||
      landSale === undefined || yearAcquired === undefined || !qualified) return;
    if (capitalCost || proceeds || sellingExpenses) dispositions.push({ path: at, capitalCost, proceeds, sellingExpenses, landSale, yearAcquired, qualified });
  }
  if (!number || openingUcc === undefined || additions === undefined || claim === undefined || hasPropertyAtYearEnd === undefined) return;
  if (!sales.length && !openingUcc && !additions && hasPropertyAtYearEnd) return reader.fail(path + '.hasPropertyAtYearEnd',
    'There is no balance, purchase or sale here. Enter the missing amounts or leave out this class if everything was fully depreciated.');
  const row = { class: number, openingUcc, additions, claim, hasPropertyAtYearEnd, dispositions };
  const legacy = dispositions.some(s => !s.landSale);
  const pooled = number !== '8' && !legacy && hasPropertyAtYearEnd && needsPool(row);
  const classCapitalCost = pooled ? reader.requiredMoney(obj, 'classCapitalCost', path) : null;
  if (classCapitalCost === undefined) return;
  if (legacy || number === '8') return { ...row, classCapitalCost };
  if (!pooled && Object.hasOwn(obj, 'classCapitalCost')) return reader.fail(path + '.classCapitalCost',
    'Leave out the class cost unless a building sold below cost and property remains in a class with a balance.');
  const sold = dispositions.reduce((sum, s) => sum + BigInt(s.capitalCost), 0n);
  if (classCapitalCost !== null && (BigInt(classCapitalCost) < sold || classCapitalCost < additions)) {
    return reader.fail(path + '.classCapitalCost', 'Include every building sold, all additions and everything left in the class, before depreciation.');
  }
  if (!hasPropertyAtYearEnd && (BigInt(additions) > sold || openingUcc && !dispositions.length)) {
    return reader.fail(path + '.hasPropertyAtYearEnd', !sales.length
      ? 'If nothing was left in this class, include every sale, trade-in or scrapped item, even if you got nothing for it. Otherwise answer yes.'
      : 'Check what you kept and include every building sold from this class.');
  }
  if (!otherYear && dispositions.length) {
    const bought = dispositions.filter(s => s.yearAcquired === federal.year);
    if (bought.reduce((n, s) => n + BigInt(s.capitalCost), 0n) > BigInt(additions))
      return reader.fail(path + '.additions', 'Include the cost of each building acquired and sold in 2025.');
    if (openingUcc && !hasPropertyAtYearEnd && bought.length === dispositions.length)
      return reader.fail(path + '.openingUcc', 'Check the opening balance and include any older buildings you sold or kept.');
  }
  if (claim && !openingUcc && !additions) return reader.fail(path + '.claim', 'There is no balance or purchase to claim against.');
  return { ...row, classCapitalCost };
}

const cra = 'Guide T4002, Chapters 4 and 6, and Schedule 3, Part 3';
export const structureStop = 'BrightTax does not yet cover a sale that includes fences, dugouts, dikes, lagoons or Class 8 structures. For a building in Class 1, 3 or 6, enter the building details and link the land sale. Check other sales with the CRA.';
export function buildingReason(row: BuildingClass, path: string) {
  if (row.class === '8' || row.dispositions.some(s => !s.landSale))
    return reasonAt(path, { code: 'FARM_BUILDING_SALE', cra, message: structureStop });
  if (row.class !== '6' && !row.dispositions.length) return reasonAt(path, { code: 'FARM_BUILDING_CLASS', cra,
    message: 'BrightTax covers Class 1 and 3 farm depreciation only in a class with a building sold with land. Check any separate claim with the CRA.' });
  for (const s of row.dispositions) {
    if (s.yearAcquired < Number(federal.values.equipmentSaleFirstYear.multiplier)) return reasonAt(s.path + '.yearAcquired', {
      code: 'FARM_BUILDING_EARLY', cra, message: 'A building owned before 1972 needs a separate calculation. Check Form T1105 with the CRA.' });
    if (s.qualified === 'unsure') return reasonAt(s.path + '.qualified', { code: 'FARM_BUILDING_QUALIFICATION', cra,
      message: 'Check who owned and used this building and when. Ask the CRA about Guide T4002, Chapter 6. Choose No for an estimate without treating the building as qualified. Your tax may be lower if it qualifies.' });
  }
}

type SalePrice = Pick<Building, 'proceeds' | 'capitalCost'>;
type Balance = Pick<BuildingClass, 'openingUcc' | 'additions'>;

// Folio S3-F4-C1 1.90. The recorded costs themselves can understate the share.
export function belowClassBalance(row: Balance, sale: SalePrice) {
  return sale.proceeds < sale.capitalCost && BigInt(sale.proceeds) < BigInt(row.openingUcc) + BigInt(row.additions);
}

// T4002 and T4036 Calculation A line 9. When the class closes, all costs are already known.
export function costAmount(row: Balance & { classCapitalCost: Cents | null; dispositions: readonly SalePrice[] }, sale: SalePrice) {
  if (sale.proceeds >= sale.capitalCost) return null;
  const ucc = BigInt(row.openingUcc) + BigInt(row.additions);
  if (!ucc) return null;
  const pool = row.classCapitalCost ?? row.dispositions.reduce((sum, s) => sum + BigInt(s.capitalCost), 0n);
  if (ucc > BigInt(Number.MAX_SAFE_INTEGER) || pool > BigInt(Number.MAX_SAFE_INTEGER)) return 'overflow';
  const amount = multiplyDivide(cents(Number(ucc)), sale.capitalCost, cents(Number(pool)));
  return sale.proceeds < amount ? amount : null;
}
