// T776 E (25), Schedule 3 Parts 1 and 3, T4036 Chapter 4. See docs/rental-sale-2025.md.
import { calculationAAmounts } from '../../federal/building-sale';
import { connectedLandSale, earlierLandGains } from './buildingSaleQuestions';
import { belowClassBalance, costAmount } from './farmBuildings';
import type { Property } from './rentalCca';
import federal from '../../../data/2025/federal.json';
import { cents, type Cents } from '../../money';
import type { Obj, Reader } from '../reader';
import { reasonAt } from '../section';
import { HOME_SALE_QUESTIONS } from './homeSaleQuestions';
import { flippedProperty, readHolding } from './homeSales';
import { amounts } from './selfEmployment';

const year = federal.year;
const landKeys = ['adjustedCostBase', 'proceeds', 'sellingExpenses'] as const;
const keys = ['yearAcquired', 'capitalCost', 'proceeds', 'sellingExpenses', 'meetsConditions'];
export const saleKeys = ['dispositions', 'hasPropertyAtYearEnd', 'rentalGroup', 'classCapitalCost'];

export type RentalSale = {
  readonly path: string;
  readonly yearAcquired: number;
  readonly capitalCost: Cents;
  readonly proceeds: Cents;
  readonly sellingExpenses: Cents;
  readonly meetsConditions: boolean;
  readonly land: Readonly<Record<typeof landKeys[number], Cents>> | null;
  readonly housingUnit: boolean;
  readonly held365Days: boolean;
  readonly lifeEvents: readonly number[];
};
export type RentalSales = {
  readonly dispositions: readonly RentalSale[];
  readonly hasPropertyAtYearEnd: boolean;
  readonly rentalGroup: number;
  readonly classCapitalCost: Cents | null;
};

function readSale(reader: Reader, raw: unknown, path: string, building: boolean, otherYear: boolean) {
  const obj = reader.object(raw, path, building ? [...keys, 'land', 'housingUnit', 'held365Days', 'lifeEvents'] : keys);
  if (!obj) return;
  const yearAcquired = reader.integer(obj, 'yearAcquired', 1000, otherYear ? 9999 : year, 'Enter a four-digit year no later than 2025.', path);
  const capitalCost = reader.requiredMoney(obj, 'capitalCost', path);
  const proceeds = reader.requiredMoney(obj, 'proceeds', path);
  const sellingExpenses = reader.requiredMoney(obj, 'sellingExpenses', path);
  const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
  const land = building ? amounts(reader, reader.get(obj, 'land'), path + '.land', landKeys) : null;
  const housingUnit = building && reader.boolean(obj, 'housingUnit', path);
  if (!yearAcquired || capitalCost === undefined || proceeds === undefined || sellingExpenses === undefined ||
    meetsConditions === undefined || land === undefined || housingUnit === undefined) return;
  const { held365Days, lifeEvents } = readHolding(reader, obj, path, yearAcquired, housingUnit, otherYear);
  if (held365Days === undefined) return;
  if (!capitalCost && !proceeds && !sellingExpenses && !land?.adjustedCostBase && !land?.proceeds && !land?.sellingExpenses) return null;
  return { path, yearAcquired, capitalCost, proceeds, sellingExpenses, meetsConditions, land, housingUnit, held365Days, lifeEvents };
}

export function readRentalSales(reader: Reader, obj: Obj, path: string, building: boolean, groups: number,
  openingUcc: Cents, additions: Cents, otherYear: boolean): RentalSales | null | undefined {
  const raw = Object.hasOwn(obj, 'dispositions') ? obj.dispositions : [];
  const list = path + '.dispositions';
  if (!Array.isArray(raw)) return reader.fail(list, 'List each sale in this class. Use an empty list if there were none.');
  const dispositions: RentalSale[] = [];
  for (let i = 0; i < raw.length; i++) {
    const sale = readSale(reader, Object.hasOwn(raw, i) ? raw[i] : undefined, list + '[' + i + ']', building, otherYear);
    if (sale === undefined) return;
    if (sale) dispositions.push(sale);
  }
  if (!raw.length) {
    for (const key of saleKeys.slice(1)) if (Object.hasOwn(obj, key)) reader.fail(path + '.' + key, 'This field needs a sale in this class.');
    return null;
  }
  const hasPropertyAtYearEnd = reader.boolean(obj, 'hasPropertyAtYearEnd', path);
  const rentalGroup = groups > 1 ? reader.integer(obj, 'rentalGroup', 1, groups, 'Choose the rental group for this sale.', path) : 1;
  if (groups === 1 && Object.hasOwn(obj, 'rentalGroup')) reader.fail(path + '.rentalGroup', 'Leave out the group number for a single rental group.');
  const pooled = building && hasPropertyAtYearEnd;
  const classCapitalCost = pooled ? reader.requiredMoney(obj, 'classCapitalCost', path) : null;
  if (!pooled && Object.hasOwn(obj, 'classCapitalCost')) reader.fail(path + '.classCapitalCost', 'Enter a class cost only for a building sale with property left in that class.');
  if (!rentalGroup || hasPropertyAtYearEnd === undefined || classCapitalCost === undefined) return;
  if (!dispositions.length) return null;
  if (!otherYear) {
    const cost = dispositions.reduce((n, s) => n + BigInt(s.capitalCost), 0n);
    const bought = dispositions.reduce((n, s) => s.yearAcquired === year ? n + BigInt(s.capitalCost) : n, 0n);
    if (bought > BigInt(additions)) return reader.fail(path + '.additions', 'Include the cost of items bought and sold in 2025 in additions.');
    if (openingUcc && !hasPropertyAtYearEnd && dispositions.every(s => s.yearAcquired === year)) {
      return reader.fail(path + '.openingUcc', 'If you bought everything in this class in 2025, enter zero for the opening balance. Otherwise include all older items you sold or check what you kept.');
    }
    if (!hasPropertyAtYearEnd && BigInt(additions) > cost) return reader.fail(path + '.hasPropertyAtYearEnd',
      'If the class is empty, include all purchases and sales. Count anything you kept, even if fully depreciated.');
    if (classCapitalCost !== null && (!classCapitalCost || BigInt(classCapitalCost) < cost || classCapitalCost < additions)) {
      return reader.fail(path + '.classCapitalCost', 'Enter the cost of the whole class before depreciation, including the building sold and all additions.');
    }
  }
  return { dispositions, hasPropertyAtYearEnd, rentalGroup, classCapitalCost };
}

export function rentalCostAmount(row: Property, sale: RentalSale) {
  return sale.land && row.sales ? costAmount({ ...row, ...row.sales }, sale) : null;
}

const cra = 'Form T776, Guide T4036 Chapter 4 and Schedule 3';

// One building per pool. Check the whole class before relying on its recorded share.
function priceChecks(row: Property) {
  const sale = row.sales?.dispositions[0];
  if (!sale?.land) return { pool: false, calculationA: false };
  const pool = row.sales!.hasPropertyAtYearEnd && belowClassBalance(row, sale);
  const cost = rentalCostAmount(row, sale);
  if (cost === null) return { pool, calculationA: false, price: sale.proceeds };
  const total = BigInt(sale.proceeds) + BigInt(sale.land.proceeds);
  // Leave oversized amounts to the worksheet's field errors.
  if (cost === 'overflow' || total > BigInt(Number.MAX_SAFE_INTEGER)) return { pool, calculationA: true };
  const { asset, land } = calculationAAmounts(sale, sale.land, cost, cents(Number(total)));
  return { pool, calculationA: true, price: asset,
    loss: BigInt(land) < BigInt(sale.land.adjustedCostBase) + BigInt(sale.land.sellingExpenses) };
}

function saleMessage(row: Property) {
  const { pool, calculationA } = priceChecks(row);
  if (!pool && !calculationA) return 'Check the sale conditions and your share of the costs and price with the CRA. BrightTax cannot estimate a sale outside these conditions. Keep the sale in your return even if you claimed no depreciation.';
  return [
    ...calculationA ? [
      'Only land needed to use the building counts here. BrightTax cannot cover extra land unless another section covers its sale.',
      'Check which land you and anyone connected to you sold in 2025 and any earlier gains.',
    ] : [],
    ...pool ? ['A limit on the cost of any item in the class, even one you kept, can change the price split.'] : [],
    'Check the sale conditions with the CRA. Keep the sale in your return even if you claimed no depreciation.',
    ...calculationA ? [
      'If BrightTax has no entry for the extra land or a separately depreciable item you sold, that sale is outside this estimate. If you kept any necessary land or sold it in a different transaction, check with the CRA which building calculation applies. If you answered No for another reason, check that condition before estimating.',
    ] : [],
  ].join(' ');
}

function excessSellingCosts(s: RentalSale, price: Cents) {
  const moved = price > s.proceeds;
  return reasonAt(s.path + '.sellingExpenses', { code: 'RENTAL_SALE_COSTS',
    cra: moved ? 'Guide T4036, Calculation A line 13 and Area E' : cra,
    message: moved ? 'Selling costs exceed the building proceeds after any land adjustment. Ask the CRA how to report these costs.'
      : 'Selling costs exceed the price of the building or equipment. Ask the CRA how to report these costs on Form T776.' });
}

export function saleReasons(row: Property, path: string) {
  const sales = row.sales;
  if (!sales) return [];
  if (sales.dispositions.length > 1 && sales.dispositions[0]?.land) return [reasonAt(path + '.dispositions', {
    code: 'RENTAL_BUILDING_POOL', cra, message: 'BrightTax covers one building sale per pool. Use separate rows only for buildings in separate classes. Check the sale order and balances with the CRA.',
  })];
  for (const s of sales.dispositions) {
    if (!s.meetsConditions) return [reasonAt(s.path + '.meetsConditions', { code: 'RENTAL_SALE_CONDITIONS', cra,
      message: saleMessage(row) })];
    if (!s.held365Days && !s.lifeEvents.length) return [flippedProperty(s.path + '.lifeEvents')];
    // T4037, UCC definition. Area E deducts expenses once from actual or deemed proceeds.
    if (s.sellingExpenses > s.proceeds) {
      const price = s.land ? priceChecks(row).price : s.proceeds;
      if (price !== undefined && s.sellingExpenses > price) return [excessSellingCosts(s, price)];
    }
  }
  return [];
}

export const rentalSaleHelp = {
  yearAcquired: 'Enter the year you became the owner. For a pre-construction purchase, use the year ownership passed to you. For a building you built on your land, use the year you acquired the land. Check how long you owned the finished building separately.',
  rent: 'Enter rent and expenses for the time you rented the property in 2025. Use zero if you had none. Keep reporting rent and shared expenses for all owners. Leave out sale proceeds, recapture and terminal losses.',
  amounts: 'For the sale, enter only your share in Canadian dollars. Split the price and selling costs reasonably between land, building and any equipment. Keep records supporting the split. Include the land that comes with a condo.',
  capitalCost: 'Use the cost before depreciation. Include buying costs and capital improvements. Keep land separate. Enter selling costs such as commissions and legal fees separately.',
  proceeds: 'Enter your share of the full sale price, before selling costs and before paying off any mortgage. Include any part the buyer will pay after 2025. Enter the building, land and any equipment separately.',
  openingUcc: 'Use your confirmed balance for the whole class. Leave out land. For a building in its own class that you rented before 2025 with no other adjustments, use your share of the building cost before 2025, without land, less the depreciation you claimed. If you never claimed any, use that building cost. Use zero for a fully depreciated class. If unsure, ask the CRA for the balance.',
  claim: 'Enter zero if nothing was left in the class at year-end or the class has recapture. Otherwise, leave the claim blank for the maximum or choose a smaller amount. Keep every sale even if you choose zero.',
  classCapitalCost: 'Use only your share of the capital cost of every item in this class just before the sale, before depreciation. Include your share of the building you sold, improvements and anything you kept. Leave out land. If you inherited or were given any of these items, confirm the capital cost and depreciation balance that apply to you with the CRA or your tax preparer.',
  hasPropertyAtYearEnd: 'Did you still own anything in this class on December 31, 2025? Count fully depreciated items. Leave out buildings in separate classes. If unsure, check your records before answering.',
  rentalGroup: 'Which rental group does this sale belong to? The first group is 1. For equipment from different groups in one class, check which group should report any recapture or terminal loss.',
  housingUnit: 'Did the building include a housing unit? If unsure, check with the CRA before answering.',
  held365Days: 'Did you own the housing unit for at least ' + federal.values.homeHoldingDays.multiplier + ' consecutive days before the sale? If unsure, check the dates before answering.',
  lifeEvents: HOME_SALE_QUESTIONS.lifeEvents,
};

// Pass the parsed class for a sale. The boolean alone is for the static design preview.
export function rentalSaleConditions(item: Property | boolean) {
  const preview = typeof item === 'boolean';
  const building = preview ? item : !!item.sales?.dispositions[0]?.land;
  const { pool, calculationA, loss } = preview ? { pool: false, calculationA: false } : priceChecks(item);
  const window = federal.values.propertyLossWindowDays.multiplier;
  const lossCheck = calculationA
    ? 'Check the land loss rules if you sold at a loss or if moving part of the land price to the building could leave a loss after selling costs. If you are unsure, do the check. Check'
    : 'Only for a land loss, check';
  return [
    ...calculationA ? ['Use Farm land sales only for actual farm land. If no section covers the extra land or a separately depreciable item you sold, answer No. Keep the whole sale for your tax return.'] : [],
    'Can you confirm these points for this sale? Skip points that do not apply. Answer no if any applicable point is false or you are unsure.',
    '- I owned the property directly in Canada, alone or with others. I used it only to earn rent. I was a Canadian tax resident throughout.',
    '- I sold my entire share at market value in 2025. I did not buy for resale or sell as a business.',
    '- I used my share of the price and costs. I counted each cost once and left selling costs out of rental expenses.',
    '- I used the same cost before depreciation for both the capital gain and the depreciation calculation. No special valuation or earlier capital gains election applies.',
    '- If I inherited the property or received it as a gift, I confirmed my cost and depreciation balance with the CRA or my tax preparer.',
    '- For any family sale I confirmed market value. No special transfer, attribution or loss restriction applies.',
    '- This sale did not involve a gift to the buyer, foreclosure, repossession, insurance proceeds, replacement property or tax deferral.',
    '- I entered the full price, even if the buyer pays part of it after 2025. I am not claiming a reserve, which can spread the gain over later years when part of the price is still unpaid.',
    '- I included this sale only here, even if I never claimed depreciation.',
    ...(building ? [
      '- The building was never my principal residence. There was no change of use.' + (calculationA ? '' : ' I sold the land with the building.'),
      ...calculationA ? ['- I sold the building in 2025 with the land it stands on and any adjoining land needed to use it.'] : [],
      '- If you built or placed housing on land you already owned and the holding question was skipped, answer no unless you owned the finished unit for at least ' + federal.values.homeHoldingDays.multiplier + ' consecutive days.',
      '- I split the price using the market value of each part. I made any additions in this class before the sale.',
      '- I counted repairs made only to sell the property once, in selling costs. I left them out of improvements and rental expenses. Repairs I would have made anyway can still qualify as rental expenses.',
      '- I left any penalty for paying off the mortgage early because of this sale out of both selling costs and rental expenses.',
      ...pool && !preview ? ["- Class " + item.class + ". I checked whether the depreciation cost of any item in this class was limited because I got it from a relative, a connected business or anyone else I did not deal with at arm's length, or because I changed how I used it. I checked items I sold and items I kept. None of those limits applies."] : [],
      ...calculationA || preview ? ['- ' + earlierLandGains('T4036')] : [],
      ...calculationA ? [
        '- ' + connectedLandSale,
        '- I entered only the land needed to use the building. I kept separately depreciable items, such as a Class 6 fence, out of the land and building amounts.',
        '- I split the price, cost and selling costs reasonably between that land and any extra land.',
        '- BrightTax covers the sale of every separately depreciable item I sold, and I entered each item in the section that covers it.',
        '- If I sold extra land, I entered it separately in a BrightTax section that covers the sale.',
      ] : [],
      ...!calculationA || loss ? [
        '- ' + lossCheck + ' whether you or an affiliated person bought or had the right to buy the same or identical land from ' + window + ' calendar days before through ' + window + ' calendar days after the sale.',
        '- If that happened and any of you still owned it or had that right ' + window + ' days after the sale, answer no unless you confirmed an exception in Guide T4037. Affiliated people include your spouse or common-law partner and a company you control.',
      ] : [],
    ] : []),
  ].join('\n');
}
