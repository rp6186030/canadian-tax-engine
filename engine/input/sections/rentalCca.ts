// T776 E (25) Areas A to F. See docs/rental-cca-2025.md.
import federal from '../../../data/2025/federal.json';
import { formatDollars, parseDollars, ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import { readRentalSales, saleKeys, type RentalSales } from './rentalSales';
import { independentSeller, previousOwnership } from './purchaseQuestions';

const numbers = ['1', '3', '6', '8', '12'] as const;
export type Property = {
  readonly sales?: RentalSales;
  readonly class: typeof numbers[number];
  readonly openingUcc: Cents;
  readonly additions: Cents;
  readonly claim: Cents | null;
};
export type RentalCca = {
  readonly coOwned?: boolean; // Derived from the ownership of all rental groups.
  readonly classes: readonly Property[];
  readonly landAdditions: Cents;
  readonly meetsConditions: boolean;
};

export const equipment = (row: Property) => row.class === '8' || row.class === '12';

export function readRentalCca(reader: Reader, raw: unknown, path: string, groups: number, otherYear: boolean): RentalCca | null | undefined {
  if (raw === null) return null;
  const obj = reader.object(raw, path, ['classes', 'landAdditions', 'meetsConditions']);
  if (!obj) return undefined;
  const landAdditions = reader.requiredMoney(obj, 'landAdditions', path);
  const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
  const list = join(path, 'classes');
  const rows = reader.get(obj, 'classes');
  if (!Array.isArray(rows)) return reader.fail(list, 'Enter a list of rental property classes.');
  const classes: Property[] = [];
  for (let i = 0; i < rows.length; i++) {
    const at = `${list}[${i}]`;
    const row = reader.object(Object.hasOwn(rows, i) ? rows[i] : undefined, at, ['class', 'openingUcc', 'additions', 'claim', ...saleKeys]);
    if (!row) return undefined;
    const number = reader.choice(row, 'class', at, numbers);
    const openingUcc = reader.requiredMoney(row, 'openingUcc', at);
    const additions = reader.requiredMoney(row, 'additions', at);
    const claim = reader.money(row, 'claim', at);
    if (!number || openingUcc === undefined || additions === undefined || claim === undefined) return undefined;
    const property = { class: number, openingUcc, additions, claim };
    if (equipment(property) && classes.some(c => c.class === number)) {
      return reader.fail(join(at, 'class'), 'Enter Class 8 only once and Class 12 only once.');
    }
    if (claim && !openingUcc && !additions) return reader.fail(join(at, 'claim'), 'There is no balance or purchase to claim against.');
    const sales = readRentalSales(reader, row, at, !equipment(property), groups, openingUcc, additions, otherYear);
    if (sales === undefined) return undefined;
    classes.push(sales ? { ...property, sales } : property);
  }
  if (landAdditions === undefined || meetsConditions === undefined) return undefined;
  // Keep row positions for the sources and field errors of later entries.
  const active = classes.filter(c => c.openingUcc || c.additions || c.sales);
  if (!active.length && !landAdditions) return null;
  if (!meetsConditions && active.every(c => !c.sales && c.claim === ZERO)) return null;
  return { classes, landAdditions, meetsConditions };
}

const limit = formatDollars(parseDollars(federal.values.rentalCcaSeparateBuilding.amount));
const tool = formatDollars(parseDollars(federal.values.businessCcaToolLimit.amount));
const rented = federal.values.rentalCcaRented.rate;
export const omitRentalCca = 'If unsure, leave out that property or leave the whole CCA section blank. You can still get an estimate without the claim. Keep your own balance for anything you leave out.';

const combinedLimit = 'My rentals can use one CCA limit. If you charge separately to lease equipment, check whether it needs a separate limit. If it does or you’re unsure, leave the whole CCA claim blank. Keep reporting all rental and leasing income and expenses.';
const calendarYear = 'My tax year covers all of 2025. Buying a property or starting to rent it during the year does not shorten my tax year.';
const ordinaryRate = `I left out buildings with extra allowances, including the proposed ${federal.values.rentalCcaPurposeBuilt.rate} rate for new purpose-built rental housing and qualifying conversions from commercial use.`;

// Show only the help for the selected class, before the owner enters amounts.
const classHelp = {
  '1': "Class 1 includes most buildings acquired after 1987, including older buildings bought later. A condo unit normally uses the building's class. Check the condo's class before choosing it.",
  '3': 'Class 3 covers certain older buildings and eligible improvements. See the dates and limits in Guide T4036.',
  '6': 'Class 6 includes certain frame, log or metal buildings, usually acquired before 1979 or without below-ground supports. Check the materials and dates in Guide T4036.',
  '8': `Class 8 includes freestanding appliances such as stoves and fridges, furniture, phones and tools costing ${tool} or more each. Central heating such as a furnace, plumbing and wiring generally go in the building's class.`,
  '12': `Class 12 includes tools and kitchen utensils costing less than ${tool} each, china, cutlery and linens. Leave out phones and computers whatever they cost.`,
};

export function rentalCcaFieldHelp(number: Property['class'], coOwned = false) {
  const building = number !== '8' && number !== '12';
  const share = coOwned ? 'Enter your share only. ' : '';
  const opening = 'For property you already rented before 2025, enter the confirmed rental-only opening balance in BrightTax. Use the rental-only closing balance from Area A, column 21 of your 2024 T776 if available. If that column is blank because you never claimed CCA, check the opening balance before entering it.';
  return {
    calendarYear,
    ordinaryRate: building ? ordinaryRate : null,
    class: classHelp[number] + (building
      ? ` Use a separate row for each rental building acquired after 1971 with a building capital cost of ${limit} or more. Include costs of buying the building, such as its share of legal fees. Leave land out of that test. Group smaller buildings in the same class.` : ''),
    openingUcc: share + (coOwned ? 'If your old form shows the whole property, confirm your own balance before using it. ' : '')
      + (coOwned && building ? 'If you already rented the building before 2025, used it only as a rental and have no other adjustments, use your part of its cost without land, less the CCA you claimed yourself. ' : '')
      + opening + (building
      ? ' For a building always used only as a rental, with no earlier CCA or other adjustments, use its cost without land, including eligible capital costs from before 2025.' : '')
      + ' If use was mixed or changed, leave out this class unless you confirmed the rental-only balance separately. Never enter a pre-2025 cost as a 2025 addition.',
    additions: share + (building
      ? 'Keep the additions field for 2025 purchases and eligible improvements only. Split the purchase price and shared costs in proportion to the building and land values. Include the land share that comes with a condo. Enter only the rental part of the building under additions. Enter the land cost separately on line 9923.'
      : 'Enter only the rental part of equipment bought in 2025.'),
    ...(coOwned && {
      claim: 'Enter your share only. Leave the claim blank for the maximum allowed on your share.',
      landAdditions: 'Enter your share only of the land cost on line 9923.',
    }),
  };
}

// Home use is a prompt choice. It cannot be inferred from this year's expenses.
export function rentalCcaConditionsQuestion(
  { classes, landAdditions, coOwned }: Omit<RentalCca, 'meetsConditions'>, includesHome = false,
): string {
  const active = classes.filter(c => c.openingUcc || c.additions || c.sales);
  const sales = active.some(c => c.sales);
  const ownership = coOwned ? [
    'I used only my share of each opening balance, purchase, improvement, land cost and claim that I entered. BrightTax will not split these amounts again.',
  ] : [];
  const buildings = active.filter(c => !equipment(c));
  if (!sales && !includesHome && active.length === 1 && buildings[0] && !buildings[0].additions && !landAdditions) {
    return [
      'Confirm each statement that applies. You can leave the CCA claim blank and still get an estimate.',
      ...ownership.map(text => '- ' + text),
      '- I used the building’s class and its confirmed rental-only opening balance, adjusted for any investment tax credits. I still owned it on December 31, 2025.',
      '- I used the ordinary rate for this class and counted eligible costs only once. If I lived in this property, I checked the home and change-of-use rules before claiming.',
      '- ' + combinedLimit,
    ].join('\n');
  }
  const statements = [...ownership];
  if (active.length) statements.push(
    'CCA cannot create or increase a rental loss. BrightTax limits the total claim to combined net rental income before CCA.',
    sales ? 'If I claim depreciation, my rentals can use one limit. If equipment rented separately needs its own limit or I am unsure, I chose zero for all claims and still reported all sales, rent and expenses.' : combinedLimit,
    calendarYear,
    sales ? 'I included every sale and all additions in each class with a sale. I excluded land from depreciation and left out vehicles and leasehold interests.'
      : 'I entered only the rental share of property I own in each class. I excluded land, vehicles and the cost of buying a lease or improving property I lease from someone else.',
    'I checked the classes in Guide T4036 or Guide T4002, Chapter 4. I did not also deduct these costs as expenses.',
  );
  if (sales) statements.push(
    'I confirmed the rental share of each opening balance, including any adjustment for investment tax credits. I used zero only for a new class or a confirmed zero balance.',
    'I counted everything left in each class at year-end, even fully depreciated items. I kept buildings in separate classes where required.',
    ...active.some(c => !c.sales) ? ['I still owned something at year-end in each class I entered without a sale.'] : [],
  );
  if (!sales && active.some(c => c.openingUcc)) statements.push(
    'I checked any 2024 investment tax credits I claimed, was refunded or carried back and adjusted the opening balance as needed. I still owned property in each class at the end of 2025.',
    "If the rental share changed or last year's form used full cost and deducted the personal share from the annual claim, I left that class out or confirmed its rental-only balance separately before entering it.",
  );
  if (buildings.some(c => c.claim !== ZERO && (!c.sales || c.sales.hasPropertyAtYearEnd))) statements.push(
    ordinaryRate,
    'Before claiming CCA on a home you live in or used to live in, check Chapter 5 of Guide T4036. A claim can affect your principal residence exemption and can make you report a change of use.',
    "I checked that no subsection 45(2) election is in effect for any home or former home in my building claim. If I want to keep the CRA's treatment for a small rental use of my home, with no structural changes, I leave the building claim out.",
  );
  if (active.some(equipment)) statements.push('I grouped equipment by class. I did not choose a separate class for any of it.');
  if (active.some(c => c.additions)) statements.push(
    'I bought the items or paid for the eligible improvements in 2025. For purchases, ' + independentSeller + ' A previous landlord can have claimed CCA.',
    'No purchase involved a transfer that postponed tax. ' + previousOwnership('any of these purchases'),
  );
  if (active.some(c => c.additions && c.sales && !c.sales.hasPropertyAtYearEnd)) statements.push(
    'If I inherited property in 2025 and sold it in 2025 from a class with nothing left at year-end, the two purchase points above do not apply to it. I entered its confirmed cost in additions. Its cost and starting depreciation balance were the same, and no rule postponed tax when it passed to me.',
  );
  if (active.some(c => c.additions)) statements.push(
    'I subtracted any government grants, subsidies, rebates and taxes I claimed back before calculating my rental share. I left out my own labour.',
  );
  if (landAdditions) statements.push('I included the land share of any purchase costs such as legal fees and land transfer tax on line 9923.');
  if (buildings.some(c => c.additions)) statements.push(
    `I entered buildings and improvements complete or at least ${rented} rented by the end of 2025. I checked improvements separately.`,
    sales ? 'If unfinished work does not meet this test in a class with a sale, answer no. Keep the sale and ask the CRA how to report the work.'
      : `If you were earning rent during unfinished construction or renovations, Guide T4036 explains when the CRA may allow a claim. Leave out work that was not complete and less than ${rented} rented by the end of 2025.`,
    'If I improved an older building, I checked Guide T4036 for costs I may have to split between classes.',
  );
  if (active.some(c => equipment(c) && c.additions)) statements.push('I first used each equipment purchase to earn rent in 2025.');
  return [sales ? 'Are these statements true for the classes you entered? Answer no if unsure. Keep every sale even if you choose zero depreciation.'
    : 'Do these statements apply to the property in your CCA claim? ' + omitRentalCca,
    ...statements.map(s => '- ' + s)].join('\n');
}
