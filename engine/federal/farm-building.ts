// T4002 Chapter 4 and RC4060 pp.84–85. Use the same prices for validation,
// Schedule 3, Areas E/F and the income-size check. Never change the entered prices.
import { EntryError } from '../entry-error';
import { salesPerParcel, costAmount, isLinked, isBuilding } from '../input/sections/farmBuildings';
import type { Parcel } from '../input/sections/farmLandSales';
import type { TaxInput } from '../input/types';
import { cents, type Cents } from '../money';
import type { ResultLine } from '../result';
import { UnsupportedError } from '../unsupported-error';
import { calculationA } from './building-sale';
import { depreciableGain } from './cca';
import { worksheet, type LineAmount, type Source } from './worksheet';

export type FarmProperty = {
  proceeds: Cents; adjustedCostBase: Cents; outlaysAndExpenses: Cents; gain: Cents;
  qualified: Parcel['qualified']; depreciable: boolean; priceSources: Source[]; costs: Source[];
};

export function farmSales(input: TaxInput, lines: ResultLine[] = []) {
  const prices = new Map<string, LineAmount>();
  const parcels = new Map(input.farmLandSales.map(p => [p.path, p]));
  const linked: FarmProperty[] = [];
  const counts = salesPerParcel(input.farmCca);
  const classes = input.farmCca?.classes ?? [];
  const form = input.farming?.agriPrograms ? 'T1175' : 'T2042';
  const cra = 'Guide T4002, Chapter 4, Calculation A and Area E';
  for (const [i, row] of classes.entries()) {
    if (!('classCapitalCost' in row)) continue;
    const field = 'farmCca.classes[' + i + ']';
    let buildingNumber = 0;
    for (const s of row.dispositions) {
      if (!isLinked(s)) continue;
      const building = isBuilding(s);
      const kind = building ? 'building' : 'structure';
      if (building) buildingNumber++;
      const parcel = parcels.get('farmLandSales[' + (s.landSale - 1) + ']');
      if (s.yearAcquired < input.birthYear) throw new EntryError(s.path + '.yearAcquired',
        'Enter the year you acquired the ' + kind + '. It cannot be before your year of birth.');
      if (parcel?.use !== 'farm') throw new EntryError(s.path + '.landSale',
        'Choose the farm land sale for this ' + kind + '. The parcel must be used for your own farm. If you rented the land out or held it for another use, check with the CRA how to report this sale.');
      const at = (key: string) => ({ input: s.path + '.' + key });
      const cost = costAmount(row, s);
      if (cost === 'overflow') throw new EntryError(field, 'The balance or total building cost is too large. Check the class amounts.');
      if (cost !== null) {
        const part = 'Calculation A, Class ' + row.class + (buildingNumber > 1 ? ', building ' + buildingNumber : '');
        const pool = row.classCapitalCost ? [at('capitalCost'), { input: field + '.classCapitalCost' }]
          : row.dispositions.length > 1 ? row.dispositions.map(b => ({ input: b.path + '.capitalCost' })) : [];
        const { asset, land } = calculationA(worksheet(input.taxYear, form, part, lines), s, parcel, parcel.path, field, cost, pool);
        if (asset.amount > s.proceeds && counts.get(parcel.path)!.buildings > 1) throw new UnsupportedError({
          field: s.path + '.landSale', code: 'FARM_SHARED_LAND', cra,
          message: 'Part of the land price would move to a building. Several buildings share this parcel. Ask the CRA how to divide the land amount before estimating tax.' });
        prices.set(s.path, asset);
        prices.set(parcel.path, land);
      }
      const price = prices.get(s.path);
      const proceeds = price?.amount ?? s.proceeds;
      if (s.sellingExpenses > proceeds) throw new UnsupportedError({
        field: s.path + '.sellingExpenses', code: 'FARM_BUILDING_COSTS', cra,
        message: !building ? 'Selling costs exceed the structure price. Ask the CRA how to report these costs.'
          : 'Selling costs exceed the building proceeds after any land adjustment. Ask the CRA how to report these costs.' });
      linked.push({ qualified: s.qualified, proceeds, adjustedCostBase: s.capitalCost, outlaysAndExpenses: s.sellingExpenses,
        gain: depreciableGain(s.capitalCost, proceeds, s.sellingExpenses), depreciable: true,
        priceSources: [at('qualified'), at('yearAcquired'), at('landSale'), ...s.structure ? [at('structure')] : [], price ?? at('proceeds')],
        costs: [at('capitalCost'), at('sellingExpenses')] });
    }
  }
  const land = input.farmLandSales.map(s => {
    const price = prices.get(s.path);
    const proceeds = price?.amount ?? s.proceeds;
    const gain = Number(BigInt(proceeds) - BigInt(s.adjustedCostBase) - BigInt(s.outlaysAndExpenses));
    if (!Number.isSafeInteger(gain)) throw new EntryError(s.path, 'The land loss is too large. Check the price and costs.');
    const at = (key: string) => ({ input: s.path + '.' + key });
    return { ...s, proceeds, gain: cents(gain), depreciable: false,
      priceSources: [at('qualified'), at('yearAcquired'), at('meetsConditions'), price ?? at('proceeds')],
      costs: [at('adjustedCostBase'), at('outlaysAndExpenses')] };
  });
  return { prices, land, properties: [...land, ...linked] };
}
