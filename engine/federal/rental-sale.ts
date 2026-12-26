// T4036 Chapter 4, T776 E (25) pp. 2–4, 7 and Schedule 3 p. 3. See docs/rental-sale-2025.md.
import type { Parcel } from '../input/sections/farmLandSales';
import { EntryError } from '../entry-error';
import { equipment, type Property, type RentalCca } from '../input/sections/rentalCca';
import type { RentalSale } from '../input/sections/rentalSales';
import { cents, floorAtZero, maxCents, minCents, multiplyDivide, subtract, ZERO, type Cents } from '../money';
import type { RateFile } from '../rate-file';
import type { ResultLine } from '../result';
import { UnsupportedError } from '../unsupported-error';
import { ccaOpening, ccaTotal, depreciableGain, dispositionAmount, dispositionBalance } from './cca';
import { show, worksheet, type LineAmount, type Source, type Worksheet } from './worksheet';

const classes = 'rentalIncome.cca.classes';
const conditions = { input: 'rentalIncome.cca.meetsConditions' };
export function checkedRental(amount: bigint, field: string) {
  if (!Number.isSafeInteger(Number(amount))) {
    if (field === 'farmLandSales') throw new EntryError(field, 'The total for rented land and other rental sales is too large. Check your entries.');
    throw new EntryError(field, 'A total on Form T776 is too large. Check your rental amounts.');
  }
  return cents(Number(amount));
}

type RentalClass = { row: Property; field: string; suffix: string };
export function rentalClasses(cca: RentalCca | null | undefined): RentalClass[] {
  const counts = new Map<string, number>();
  return (cca?.classes ?? []).flatMap((row, i) => {
    if (!row.openingUcc && !row.additions && !row.sales) return [];
    const n = (counts.get(row.class) ?? 0) + 1;
    counts.set(row.class, n);
    const suffix = ', Class ' + row.class + (n === 1 ? '' : ', building ' + n);
    return [{ row, suffix, field: classes + '[' + i + ']' }];
  });
}

type Price = { amount: Cents; source: Source };
function prices(s: RentalSale, row: Property, field: string, sheet: Worksheet) {
  const input = (key: string) => ({ input: s.path + '.' + key });
  const ordinary = { asset: { amount: s.proceeds, source: input('proceeds') },
    land: s.land && { amount: s.land.proceeds, source: input('land.proceeds') } };
  if (!s.land || s.proceeds >= s.capitalCost) return ordinary;
  const ucc = checkedRental(BigInt(row.openingUcc) + BigInt(row.additions), field);
  const pool = row.sales?.classCapitalCost;
  const cost = pool ? multiplyDivide(ucc, s.capitalCost, pool) : ucc;
  if (s.proceeds >= cost) return ordinary;

  // T4036 Calculation A. The sale conditions confirm market values and a zero on line 5.
  const confirmed = input('meetsConditions');
  const a = sheet.money('1', 'FMV of the building when you disposed of it', s.proceeds,
    'Your share of the building price at market value', [input('proceeds'), confirmed]);
  const b = sheet.money('2', 'FMV of the land just before you disposed of it', s.land.proceeds,
    'Your share of the land price at market value', [input('land.proceeds'), confirmed]);
  const total = sheet.money('3', 'Line 1 plus line 2', ccaTotal([a, b], s.path),
    show(a.amount) + ' + ' + show(b.amount), [a, b]);
  const acb = sheet.money('4', "Seller's adjusted cost base of the land", s.land.adjustedCostBase,
    'Your share of the land cost after adjustments', [input('land.adjustedCostBase')]);
  const prior = sheet.money('5', 'Total capital gains (without reserves) from any disposition of the land (such as a change in use) by you, or by a person not dealing at arm’s length with you, in the three-year period before you disposed of the building, to you or to another person not dealing at arm’s length with you',
    ZERO, 'No earlier gains covered by this rule', [confirmed, { jurisdiction: 'federal', rateId: 'rentalLandGainYears' }]);
  const six = sheet.money('6', 'Line 4 minus line 5 (if negative, enter "0")', acb.amount, 'Line 5 is zero', [acb, prior]);
  const seven = sheet.money('7', 'Line 2 or line 6, (whichever amount is less)', minCents(b.amount, six.amount),
    'Lesser of the land price and line 6', [b, six]);
  const eight = sheet.money('8', 'Line 3 minus line 7 (if negative, enter "0")', floorAtZero(subtract(total.amount, seven.amount)),
    'Combined price minus line 7, not below zero', [total, seven]);
  const nine = sheet.money('9', 'Cost amount of the building just before you disposed of it', cost,
    pool ? 'Opening UCC plus additions, times building cost divided by class cost, rounded to cents' : 'Opening UCC plus additions',
    [{ input: field + '.openingUcc' }, { input: field + '.additions' }, { input: field + '.hasPropertyAtYearEnd' },
      ...pool ? [input('capitalCost'), { input: field + '.classCapitalCost' }] : []]);
  const ten = sheet.money('10', 'Capital cost of the building just before you disposed of it', s.capitalCost,
    'Building cost before depreciation', [input('capitalCost')]);
  const eleven = sheet.money('11', 'Line 9 or line 10, whichever amount is less', minCents(cost, s.capitalCost),
    'Lesser of cost amount and capital cost', [nine, ten]);
  const twelve = sheet.money('12', 'Line 1 or line 11, whichever amount is more', maxCents(a.amount, eleven.amount),
    'Greater of building price and line 11', [a, eleven]);
  const asset = sheet.money('13', 'Deemed proceeds of disposition of the building', minCents(eight.amount, twelve.amount),
    'Lesser of lines 8 and 12', [eight, twelve]);
  if (asset.amount > a.amount && s.sellingExpenses) throw new UnsupportedError({
    code: 'RENTAL_DEEMED_COSTS', field: s.path + '.sellingExpenses', cra: 'Guide T4036, Calculation A line 13 and Area E',
    message: 'The CRA calculation moves part of the land price to the building. Ask the CRA how to treat the building selling costs in this case.',
  });
  const combined = sheet.money('14', 'Proceeds of disposition of the land and building', total.amount, 'Combined price at market value', [total]);
  const moved = sheet.money('15', 'Amount from line 13', asset.amount, 'Deemed building price', [asset]);
  const land = sheet.money('16', 'Deemed proceeds of disposition of the land', subtract(combined.amount, moved.amount),
    'Line 14 minus line 15', [combined, moved]);
  return { asset: { amount: asset.amount, source: asset }, land: { amount: land.amount, source: land } };
}

// Use exactly the same prices for T776, Schedule 3, T691 note 3 and the total-income check.
function classPrices({ row, field, suffix }: RentalClass, file: RateFile, lines: ResultLine[]) {
  if (!row.sales) return [];
  const table = worksheet(file.year, 'T776', 'Calculation A' + suffix, lines);
  return row.sales.dispositions.map(s => {
    const { asset, land } = prices(s, row, field, table);
    const gain = depreciableGain(s.capitalCost, asset.amount, s.sellingExpenses);
    const landGain = land && s.land ? checkedRental(BigInt(land.amount) - BigInt(s.land.adjustedCostBase)
      - BigInt(s.land.sellingExpenses), s.path + '.land') : ZERO;
    return { s, asset, land, gain, landGain };
  });
}

export function rentalPrices(cca: RentalCca | null | undefined, file: RateFile) {
  return rentalClasses(cca).flatMap(item => classPrices(item, file, []));
}
export type RentalPrices = ReturnType<typeof rentalPrices>;

export function rentalGain(prices: RentalPrices, parcels: readonly Parcel[] = []) {
  const land = parcels.filter(s => s.use === 'rental');
  const start = land.reduce((sum, s) => sum + BigInt(s.gain), 0n);
  return checkedRental(prices.reduce((sum, p) => sum + BigInt(p.gain) + BigInt(p.landGain), start), land.length ? 'farmLandSales' : classes);
}

export function rentalDisposals(cca: RentalCca | null, file: RateFile, lines: ResultLine[], parcels: readonly Parcel[] = []) {
  const area = (part: string) => worksheet(file.year, 'T776', part, lines);
  const land: Price[] = [];
  const equipmentSales: LineAmount[] = [];
  const buildings: LineAmount[] = [];
  const rows = rentalClasses(cca).flatMap(item => {
    const { row, field, suffix } = item;
    if (!row.sales) return [];
    const items = equipment(row);
    const letter = items ? 'D' : 'E';
    const detail = area('Area ' + letter + suffix);
    const sources: Source[] = [{ input: field + '.class' }, conditions];
    let sum = 0n;
    for (const p of classPrices(item, file, lines)) {
      if (p.land) land.push(p.land);
      const at = p.s.path;
      sources.push({ input: at + '.capitalCost' }, p.asset.source, { input: at + '.sellingExpenses' }, { input: at + '.meetsConditions' });
      sum += BigInt(dispositionAmount(p.s.capitalCost, p.asset.amount, p.s.sellingExpenses));
    }
    const net = detail.money('3', 'Proceeds of disposition (should not be more than the capital cost)',
      checkedRental(sum, field + '.dispositions'), 'Add the lesser of capital cost and proceeds less selling expenses for each item', sources);
    const share = detail.money('5', 'Rental portion (col. 3 minus col. 4)', net.amount, 'Column 3. No personal use', [net, conditions]);
    (items ? equipmentSales : buildings).push(share);
    const sheet = area('Area A' + suffix);
    const { parts, cost } = ccaOpening(sheet, file, row, field, rentalAdditionWorking(items));
    const sale = sheet.money('5', 'Proceeds of dispositions in the year (see Areas D and E below)', share.amount,
      'Rental part from Area ' + letter + ', column 5', [share]);
    const { balance, negative, terminal } = dispositionBalance(sheet, parts, field, sale, row.sales.hasPropertyAtYearEnd, row.claim);
    const left = { input: field + '.hasPropertyAtYearEnd' };
    return [{ field, group: row.sales.rentalGroup, cost, sale, balance, negative, terminal, left }];
  });
  function total(part: string, line: string, label: string, values: LineAmount[]) {
    if (values.length) area(part).money(line, label, ccaTotal(values, classes), values.map(p => show(p.amount)).join(' + '), values);
  }
  total('Area D', '9926', 'Total equipment dispositions in the year: Total of column 5', equipmentSales);
  total('Area E', '9928', 'Total building dispositions in the year: Total of column 5', buildings);
  const rented = parcels.filter(s => s.use === 'rental');
  for (const s of rented) land.push({ amount: s.proceeds, source: { input: s.path + '.proceeds' } });
  if (land.length) area('Area F').money('9924', 'Total proceeds from all land dispositions in the year',
    checkedRental(land.reduce((n, p) => n + BigInt(p.amount), 0n), rented.length ? 'farmLandSales' : classes), land.map(p => show(p.amount)).join(' + '),
    [...land.map(p => p.source), ...rented.map(s => ({ input: s.path + '.use' }))]);
  return rows;
}

export const rentalAdditionWorking = (items: boolean) => 'Rental part from Area ' + (items ? 'B' : 'C') + ', column 5';
export type Disposals = ReturnType<typeof rentalDisposals>;

export function rentalAdjustment(form: Worksheet, rows: Disposals, multiple: boolean, recapture: boolean) {
  const sources: Source[] = [];
  let sum = 0n;
  for (const row of rows) {
    if (!(recapture ? row.negative : row.terminal)) continue;
    sum += BigInt(recapture ? -row.balance.amount : row.balance.amount);
    sources.push(row.balance);
    if (!recapture) sources.push(row.left);
    if (multiple) sources.push({ input: row.field + '.rentalGroup' });
  }
  if (!sum) return null;
  return form.money(recapture ? '9947' : '9948',
    (recapture ? 'Recaptured capital cost allowance' : 'Terminal loss') + ' (co-owners: enter your share of the amount)',
    checkedRental(sum, classes), recapture ? 'Recapture from negative amounts in Area A column 7'
      : 'Terminal losses from positive amounts in Area A column 7 with no property left', sources);
}

// Schedule 3 line 5 includes every price, even when depreciable property has no capital gain.
export function rentalPropertyParts(prices: RentalPrices) {
  return prices.flatMap(({ s, asset, land, gain, landGain }) => {
    const input = (key: string) => ({ input: s.path + '.' + key });
    const parts = [{ proceeds: asset.amount, adjustedCostBase: s.capitalCost, outlaysAndExpenses: s.sellingExpenses,
      gain, depreciable: true, priceSources: [input('yearAcquired'), asset.source, input('meetsConditions')],
      costs: [input('capitalCost'), input('sellingExpenses')] }];
    if (s.land && land) parts.push({ proceeds: land.amount, adjustedCostBase: s.land.adjustedCostBase,
      outlaysAndExpenses: s.land.sellingExpenses, gain: landGain, depreciable: false,
      priceSources: [land.source], costs: [input('land.adjustedCostBase'), input('land.sellingExpenses')] });
    return parts;
  });
}
