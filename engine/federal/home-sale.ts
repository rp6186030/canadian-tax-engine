// Schedule 3 Parts 1–3 and T2091(IND) E (25), checked 2026-12-25. See docs/home-sale-2025.md.
import type { Parcel } from '../input/sections/farmLandSales';
import { EntryError } from '../entry-error';
import { designatedCount, designationBox, type HomeSale } from '../input/sections/homeSales';
import { cents, floorAtZero, maxCents, multiplyDivide, subtract, ZERO, type Cents } from '../money';
import { UnsupportedError } from '../unsupported-error';
import type { RateFile } from '../rate-file';
import type { EquipmentSales } from './equipment-sale';
import { rentalPropertyParts, type RentalPrices } from './rental-sale';
import { federalRates, show, worksheet, type LineAmount, type Source, type Worksheet } from './worksheet';

const field = (sale: HomeSale, key: keyof HomeSale) => ({ input: `homeSales[${sale.index}].${key}` });
const transfer = (s: HomeSale, key: keyof NonNullable<HomeSale['spouseTransfer']>) =>
  ({ input: `homeSales[${s.index}].spouseTransfer.${key}` });
function checked(value: bigint, path = 'homeSales'): Cents {
  if (!Number.isSafeInteger(Number(value))) throw new EntryError(path, 'The property sale amounts make a total too large. Check your share of each amount.');
  return cents(Number(value));
}

// Folio S1-F3-C2, 2.70–2.72. Attribution is checked on each remaining gain before pooling sales.
function checkAttribution(s: HomeSale, gain: Cents) {
  const t = s.spouseTransfer;
  if (!t) return;
  const field = transfer(s, 'gainIsMine').input;
  if (t.kind === 'living' && gain > ZERO) {
    if (!t.gainIsMine) throw new UnsupportedError({
      field, code: 'HOME_GAIN_ATTRIBUTION', cra: 'Guide T4037, Transfers of property to your spouse or common-law partner',
      message: 'Your partner or former partner may have to report some or all of the gain. Check who must report it and whether a signed election is needed. BrightTax cannot divide this gain between returns.',
    });
  } else if (t.gainIsMine !== undefined) {
    throw new EntryError(field, 'Leave this answer out unless you received the home during your partner’s lifetime and still have a gain to report.');
  }
}

function combinedCost(s: HomeSale) {
  return checked(BigInt(s.adjustedCostBase) + BigInt(s.spouseTransfer?.adjustedCostBase ?? ZERO), `homeSales[${s.index}].adjustedCostBase`);
}

function holdingSources(s: HomeSale, year: number) {
  const sources = [field(s, 'type')];
  const t = s.spouseTransfer;
  const received = t && !t.joint;
  const recent = (received ? t.yearTransferred : s.yearAcquired) >= year - 1;
  if (t) sources.push(transfer(s, 'joint'));
  if (t || !recent) sources.push(received ? transfer(s, 'yearTransferred') : field(s, 'yearAcquired'));
  if (recent) sources.push(field(s, 'held365Days'));
  return sources;
}

function designation(s: HomeSale, box: number, file: RateFile, schedule: Worksheet) {
  const form = worksheet(file.year, 'T2091(IND)', `Property ${s.index + 1}`, schedule.lines);
  const owned = file.year - s.yearAcquired + 1;
  const t = s.spouseTransfer;
  const years = designatedCount(s);
  const acquired = form.count('9955', 'Year of acquisition', s.yearAcquired,
    t ? 'Original purchase year, including ownership before the transfer' : 'Year you acquired the property',
    [field(s, 'yearAcquired'), ...t ? [transfer(s, 'yearTransferred'), transfer(s, 'rolloverConfirmed')] : []]);
  const proceeds = form.money('9954', 'Proceeds of disposition', s.proceeds, 'Your share of the sale price', [field(s, 'proceeds')]);
  const one = form.count('1', 'After 1981', years,
    t ? `${t.principalYears.length} before the transfer year plus ${s.designatedYears.length} from that year on` : 'Count the years you designated after 1981',
    [...t ? [transfer(s, 'kind'), transfer(s, 'principalYears'), transfer(s, 'yearTransferred')] : [],
      field(s, 'designatedYears'), field(s, 'designationConfirmed')]);
  const three = form.count('9956', 'Total number of years designated (line 1 plus line 2)', years, 'Line 1. Line 2 is blank', [one]);
  if (box === 1) return null;

  const four = form.count('4', 'Number of tax years for which the property is designated as a principal residence (from line 3 of page 2)',
    years, 'Line 9956', [three]);
  const five = form.count('5', 'After 1981', owned, `${file.year} minus ${s.yearAcquired} plus 1`, [acquired]);
  const seven = form.count('7', 'Total number of years owned (line 5 plus line 6)', owned, 'Line 5. Line 6 is blank', [five]);
  const eight = form.money('8', 'Proceeds of disposition or deemed disposition', proceeds.amount, 'Line 9954', [proceeds]);
  const nine = form.money('9', 'Outlays and expenses made or incurred related to the disposition',
    s.outlaysAndExpenses, 'Your share of the selling costs', [field(s, 'outlaysAndExpenses')]);
  const ten = form.money('10', 'Adjusted cost base at the time of disposition', combinedCost(s),
    t ? `${show(s.adjustedCostBase)} plus ${show(t.adjustedCostBase)} carried over from your partner` : 'Your share of the adjusted cost base',
    [field(s, 'adjustedCostBase'), ...t ? [transfer(s, 'adjustedCostBase'), transfer(s, 'rolloverConfirmed')] : []]);
  const a = form.money('14', 'Proceeds of disposition or deemed disposition (line 8)', eight.amount, 'Line 8', [eight]);
  const b = form.money('15', 'Adjusted cost base at the time of disposition (line 10)', ten.amount, 'Line 10', [ten]);
  const c = form.money('16', 'Outlays and expenses made or incurred (line 9)', nine.amount, 'Line 9', [nine]);
  const path = `homeSales[${s.index}]`;
  const costs = form.money('17', 'Line 15 plus line 16', checked(BigInt(b.amount) + BigInt(c.amount), path),
    `${show(b.amount)} + ${show(c.amount)}`, [b, c]);
  // Folio S1-F3-C2 para 2.31: a personal loss is nil before any exemption.
  const gain = form.money('18', 'Capital gain before principal residence exemption', floorAtZero(subtract(a.amount, costs.amount)),
    `${show(a.amount)} minus ${show(costs.amount)}. A personal loss counts as zero`, [a, costs]);
  const base = form.money('19', 'Amount from line 18', gain.amount, 'Line 18', [gain]);
  const rateId = 'residenceExtraYear';
  const extra = file.values[rateId];
  if (extra?.kind !== 'multiplier' || extra.multiplier.denominator !== 1) throw new Error('Expected a whole number of extra years.');
  const numerator = years + extra.multiplier.numerator;
  const twenty = form.count('20', 'Line 4 plus 1 (see note on page 4)', numerator,
    `${years} plus ${extra.multiplier.text}`, [four, { jurisdiction: 'federal', rateId }]);
  const product = form.money('21', 'Multiply line 19 by line 20.', checked(BigInt(base.amount) * BigInt(numerator), path),
    `${show(base.amount)} times ${numerator}`, [base, twenty]);
  const divisor = form.count('22', 'Total number of years from line 7', owned, 'Line 7', [seven]);
  const exemption = form.money('23', 'Divide line 21 by line 22.', multiplyDivide(product.amount, cents(1), cents(owned)),
    `${show(product.amount)} divided by ${owned}`, [product, divisor]);
  const net = form.money('24', 'Net capital gain', floorAtZero(subtract(gain.amount, exemption.amount)),
    `${show(gain.amount)} minus ${show(exemption.amount)}, with a minimum of zero`, [gain, exemption]);
  return form.money('54', 'Total capital gain', net.amount, 'Line 24. Part 2 does not apply', [net]);
}

// The income overflow check uses the same worksheets in isolation.
export function homeSaleRows(sales: readonly HomeSale[], file: RateFile, sheet = worksheet(file.year, 'Schedule 3'), rentals: RentalPrices = [],
  equipment?: EquipmentSales, parcels: readonly Parcel[] = []) {
  if (!parcels.length && !sales.length && !rentals.length && !equipment?.parts.length) return [];
  const homes = sales.filter(s => s.type === 'home');
  const units = [...homes.map(s => ({ ...s, path: 'homeSales[' + s.index + ']' })),
    ...rentals.flatMap(({ s }) => s.housingUnit ? [s] : [])];
  if (units.length) {
    const short = units.some(s => !s.held365Days);
    const tick = sheet.count('17905', 'Did you dispose of a housing unit, or a right to acquire a housing unit, located in Canada (including a rental property) that was not considered inventory and was owned for less than 365 consecutive days before the disposition?',
      Number(short), short ? 'Yes. Check the life events on line 17906' : 'No. Each home was held for at least 365 consecutive days',
      units.flatMap(s => 'type' in s ? holdingSources(s, file.year)
        : [{ input: s.path + '.housingUnit' }, { input: s.path + (s.yearAcquired >= file.year - 1 ? '.held365Days' : '.yearAcquired') }]));
    for (const event of [...new Set(units.flatMap(s => s.lifeEvents))].sort()) {
      worksheet(file.year, 'Schedule 3', `Box ${event}`, sheet.lines).count('17906',
        'Was the disposition due to, or in anticipation of, any of the following life events? (Tick the boxes that apply, if any.)',
        1, `Box ${event} applies`, [tick, ...units.filter(s => s.lifeEvents.includes(event)).map(s => ({ input: s.path + '.lifeEvents' }))]);
    }
  }
  const box = designationBox(sales);
  if (box) sheet.count('17900', 'Tick the box that applies to your designation of the property described on Form T2091(IND) or Form T1255:',
    box, box === 1 ? 'One home for all years or all but one' : box === 2 ? 'One home for fewer years' : 'More than one home designated',
    homes.flatMap(s => [field(s, 'yearAcquired'), ...s.spouseTransfer ? [transfer(s, 'principalYears')] : [], field(s, 'designatedYears')]));

  const totals: LineAmount[] = [];
  const personal: { amount: Cents; working: string; sources: Source[] }[] = [];
  const floor = federalRates(file, file.year).amount('personalUsePropertyFloor');
  let usesFloor = false;
  for (const s of sales) {
    if (s.type === 'investmentLand') continue;
    const attribution = s.spouseTransfer?.gainIsMine ? [transfer(s, 'gainIsMine')] : [];
    if (designatedCount(s)) {
      const line = designation(s, box, file, sheet);
      checkAttribution(s, line?.amount ?? ZERO);
      if (line) personal.push({ amount: line.amount, working: `T2091(IND) Property ${s.index + 1} line 54: ${show(line.amount)}`, sources: [line, ...attribution] });
      continue;
    }
    const p = maxCents(s.proceeds, floor.amount);
    const cost = maxCents(combinedCost(s), floor.amount);
    const amount = floorAtZero(subtract(floorAtZero(subtract(p, cost)), s.outlaysAndExpenses));
    checkAttribution(s, amount);
    usesFloor = true;
    personal.push({ amount, working: `${show(p)} minus ${show(cost)} minus ${show(s.outlaysAndExpenses)} = ${show(amount)} after the ${show(floor.amount)} minimum for proceeds and cost and excluding losses`,
      sources: [field(s, 'type'), field(s, 'yearAcquired'), field(s, 'proceeds'), field(s, 'adjustedCostBase'),
        ...s.spouseTransfer ? [transfer(s, 'adjustedCostBase'), transfer(s, 'rolloverConfirmed')] : [], field(s, 'outlaysAndExpenses'), ...attribution] });
  }
  const land = sales.filter(s => s.type === 'investmentLand').map(s => ({ ...s, depreciable: false,
    gain: checked(BigInt(s.proceeds) - BigInt(s.adjustedCostBase) - BigInt(s.outlaysAndExpenses), `homeSales[${s.index}]`),
    priceSources: [field(s, 'type'), field(s, 'yearAcquired'), field(s, 'proceeds')],
    costs: [field(s, 'adjustedCostBase'), field(s, 'outlaysAndExpenses')] }));
  const farm = parcels.map(s => ({ ...s, depreciable: false,
    priceSources: ['qualified', 'yearAcquired', 'meetsConditions', 'proceeds'].map(k => ({ input: s.path + '.' + k })),
    costs: ['adjustedCostBase', 'outlaysAndExpenses'].map(k => ({ input: s.path + '.' + k })) }));
  const property = [...land, ...rentalPropertyParts(rentals), ...equipment?.parts ?? [], ...farm.filter(s => s.qualified === 'no')];
  function group(realty: typeof property, price: string, gain: string, path: string) {
    if (!realty.length) return;
    const proceeds = sheet.money(price, 'Total proceeds of disposition', checked(realty.reduce((n, s) => n + BigInt(s.proceeds), 0n), path),
      realty.map(s => show(s.proceeds)).join(' + '), realty.flatMap(s => s.priceSources));
    totals.push(sheet.money(gain, 'Total gain or loss', checked(realty.reduce((n, s) => n + BigInt(s.gain), 0n), path),
      realty.map(s => `${show(s.proceeds)} minus ${show(s.adjustedCostBase)} minus ${show(s.outlaysAndExpenses)}`
        + (s.depreciable ? ', not below zero' : '') + ' = ' + show(s.gain)).join('. '),
      [proceeds, ...realty.flatMap(s => s.costs)]));
  }
  group(farm.filter(s => s.qualified === 'yes'), '10999', '11000', 'farmLandSales');
  group(property, '13599', '13800', farm.some(s => s.qualified === 'no') ? 'farmLandSales'
    : equipment?.parts.length ? equipment.field : rentals.length ? 'rentalIncome.cca.classes' : 'homeSales');
  if (personal.length) totals.push(sheet.money('15800', 'Total gain only',
    checked(personal.reduce((n, p) => n + BigInt(p.amount), 0n)), personal.map(p => p.working).join('. '),
    [...personal.flatMap(p => p.sources), ...usesFloor ? [floor] : []]));
  return totals;
}
