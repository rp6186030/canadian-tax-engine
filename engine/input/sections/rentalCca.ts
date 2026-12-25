// T776 E (25) Areas A, B, C and F. See docs/rental-cca-2025.md.
import federal from '../../../data/2025/federal.json';
import { formatDollars, parseDollars, ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';

const numbers = ['1', '3', '6', '8', '12'] as const;
type Property = {
  readonly class: typeof numbers[number];
  readonly openingUcc: Cents;
  readonly additions: Cents;
  readonly claim: Cents | null;
};
export type RentalCca = {
  readonly classes: readonly Property[];
  readonly landAdditions: Cents;
  readonly meetsConditions: boolean;
};

export const equipment = (row: Property) => row.class === '8' || row.class === '12';

export function readRentalCca(reader: Reader, raw: unknown, path: string): RentalCca | null | undefined {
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
    const row = reader.object(Object.hasOwn(rows, i) ? rows[i] : undefined, at, ['class', 'openingUcc', 'additions', 'claim']);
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
    classes.push(property);
  }
  if (landAdditions === undefined || meetsConditions === undefined) return undefined;
  // Keep row positions for the sources and field errors of later entries.
  const active = classes.filter(c => c.openingUcc || c.additions);
  if (!active.length && !landAdditions) return null;
  if (!meetsConditions && active.every(c => c.claim === ZERO)) return null;
  return { classes, landAdditions, meetsConditions };
}

const limit = formatDollars(parseDollars(federal.values.rentalCcaSeparateBuilding.amount));
const tool = formatDollars(parseDollars(federal.values.businessCcaToolLimit.amount));
const rented = federal.values.rentalCcaRented.rate;
export const omitRentalCca = 'If unsure, leave out that property or leave the whole CCA section blank. You can still get an estimate without the claim. Keep your own balance for anything you leave out.';

// Show only the help for the selected class, before the owner enters amounts.
const classHelp = {
  '1': "Class 1 includes most buildings acquired after 1987, including older buildings bought later. A condo unit normally uses the building's class. Check the condo's class before choosing it.",
  '3': 'Class 3 covers certain older buildings and eligible improvements. See the dates and limits in Guide T4036.',
  '6': 'Class 6 includes certain frame, log or metal buildings, usually acquired before 1979 or without below-ground supports. Check the materials and dates in Guide T4036.',
  '8': `Class 8 includes freestanding appliances such as stoves and fridges, furniture, phones and tools costing ${tool} or more each. Central heating such as a furnace, plumbing and wiring generally go in the building's class.`,
  '12': `Class 12 includes tools and kitchen utensils costing less than ${tool} each, china, cutlery and linens. Leave out phones and computers whatever they cost.`,
};

export function rentalCcaFieldHelp(number: Property['class']) {
  const building = number !== '8' && number !== '12';
  const opening = 'For property you already rented before 2025, enter the confirmed rental-only opening balance in BrightTax. Use the rental-only closing balance from Area A, column 21 of your 2024 T776 if available. If that column is blank because you never claimed CCA, check the opening balance before entering it.';
  return {
    class: classHelp[number] + (building
      ? ` Use a separate row for each rental building acquired after 1971 with a building capital cost of ${limit} or more. Include costs of buying the building, such as its share of legal fees. Leave land out of that test. Group smaller buildings in the same class.` : ''),
    openingUcc: opening + (building
      ? ' For a building always used only as a rental, with no earlier CCA or other adjustments, use its cost without land, including eligible capital costs from before 2025.' : '')
      + ' If use was mixed or changed, leave out this class unless you confirmed the rental-only balance separately. Never enter a pre-2025 cost as a 2025 addition.',
    additions: building
      ? 'Keep the additions field for 2025 purchases and eligible improvements only. Split the purchase price and shared costs in proportion to the building and land values. Include the land share that comes with a condo. Enter only the rental part of the building under additions. Enter the land cost separately on line 9923.'
      : 'Enter only the rental part of equipment bought in 2025.',
  };
}

export function rentalCcaConditionsQuestion({ classes, landAdditions }: Omit<RentalCca, 'meetsConditions'>): string {
  const active = classes.filter(c => c.openingUcc || c.additions);
  const buildings = active.filter(c => !equipment(c));
  const statements = [];
  if (active.length) statements.push(
    'CCA cannot create or increase a rental loss. BrightTax limits the total claim to combined net rental income before CCA.',
    'If you lease equipment on its own or charge separately for it, check with the CRA to see whether you need a separate leasing-income limit. I confirm that the rental income used for this claim does not include a separately calculated leasing operation. If unsure, leave this whole CCA section blank and continue with your rental income and expenses.',
    'My tax year covers all of 2025. Buying a property or starting to rent it during the year does not shorten my tax year.',
    'I entered only the rental share of property I own in each class. I excluded land, vehicles and the cost of buying a lease or improving property I lease from someone else.',
    'I checked the classes in Guide T4036 or Guide T4002, Chapter 4. I did not also deduct these costs as expenses.',
  );
  if (active.some(c => c.openingUcc)) statements.push(
    'I checked any 2024 investment tax credits I claimed, was refunded or carried back and adjusted the opening balance as needed. I still owned property in each class at the end of 2025.',
    "If the rental share changed or last year's form used full cost and deducted the personal share from the annual claim, I left that class out or confirmed its rental-only balance separately before entering it.",
  );
  if (buildings.some(c => c.claim !== ZERO)) statements.push(
    `I left out buildings with extra allowances, including the proposed ${federal.values.rentalCcaPurposeBuilt.rate} rate for new purpose-built rental housing and qualifying conversions from commercial use.`,
    'Before claiming CCA on a home you live in or used to live in, check Chapter 5 of Guide T4036. A claim can affect your principal residence exemption and can make you report a change of use.',
    "I checked that no subsection 45(2) election is in effect for any home or former home in my building claim. If I want to keep the CRA's treatment for a small rental use of my home, with no structural changes, I leave the building claim out.",
  );
  if (active.some(equipment)) statements.push('I grouped equipment by class. I did not choose a separate class for any of it.');
  if (active.some(c => c.additions)) statements.push(
    'I bought the items or paid for the eligible improvements in 2025. For purchases, the seller was independent of me. A previous landlord can have claimed CCA.',
    'For purchases, I left out property I or someone connected to me previously owned and property transferred to me under rules that postponed tax.',
    'I subtracted any government grants, subsidies, rebates and taxes I claimed back before calculating my rental share. I left out my own labour.',
  );
  if (landAdditions) statements.push('I included the land share of any purchase costs such as legal fees and land transfer tax on line 9923.');
  if (buildings.some(c => c.additions)) statements.push(
    `I entered buildings and improvements complete or at least ${rented} rented by the end of 2025. I checked improvements separately.`,
    `If you were earning rent during unfinished construction or renovations, Guide T4036 explains when the CRA may allow a claim. Leave out work that was not complete and less than ${rented} rented by the end of 2025.`,
    'If I improved an older building, I checked Guide T4036 for costs I may have to split between classes.',
  );
  if (active.some(c => equipment(c) && c.additions)) statements.push('I first used each equipment purchase to earn rent in 2025.');
  return ['Do these statements apply to the property in your CCA claim? ' + omitRentalCca,
    ...statements.map(s => '- ' + s)].join('\n');
}
