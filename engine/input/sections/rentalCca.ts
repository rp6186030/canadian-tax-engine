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

export function rentalCcaConditionsQuestion({ classes, landAdditions }: Omit<RentalCca, 'meetsConditions'>): string {
  const active = classes.filter(c => c.openingUcc || c.additions);
  const buildings = active.filter(c => !equipment(c));
  const statements = [];
  if (active.length) statements.push(
    'My tax year covers all of 2025. Buying a property or starting to rent it during the year does not shorten my tax year.',
    'I entered only the rental share of property I own in each class. I excluded land, vehicles and the cost of buying a lease or improving property I lease from someone else.',
    'I checked the classes in Guide T4036 or Guide T4002, Chapter 4. I did not also deduct these costs as expenses.',
  );
  if (active.some(c => c.openingUcc)) statements.push(
    'I used the same class and closing balance as in Area A, column 21 of my 2024 Form T776.',
    'I subtracted any investment tax credit for that property that I claimed or was refunded in 2024, or carried back from 2024. I can confirm this if I had none.',
    'I still owned property in each of those classes at year-end. My rental share did not change.',
  );
  if (buildings.length) statements.push(
    `I used a separate row for each rental building I acquired after 1971 that cost ${limit} or more without land. I grouped the rest by class.`,
    `I left out buildings with extra allowances, including the proposed ${federal.values.rentalCcaPurposeBuilt.rate} rate for new purpose-built rental housing and qualifying conversions from commercial use.`,
    'If I rent out part of my home, I understand that claiming CCA on the building could cost me part of my principal residence exemption when I sell.',
  );
  if (active.some(equipment)) statements.push('I grouped equipment by class. I did not choose a separate class for any of it.');
  if (active.some(c => c.additions)) statements.push(
    'I bought each addition in 2025, new or used. A previous owner may have rented it out.',
    'I bought from someone unrelated to me who was acting independently. I never owned the item before.',
    'As far as I know, no relative or other person or business connected to me owned it before.',
    'I did not get it through a transfer that postponed tax on the gain.',
    'I subtracted any government grants, subsidies, rebates and taxes I claimed back before calculating my rental share. I left out my own labour.',
  );
  if (buildings.some(c => c.additions) || landAdditions) statements.push(
    'I included any purchase costs such as legal fees and land transfer tax. I entered any land cost separately on line 9923.',
    'If I bought land and a building together, I split the price and shared costs in proportion to their values.',
  );
  if (buildings.some(c => c.additions)) statements.push(
    `Each building I added was complete or at least ${federal.values.rentalCcaRented.rate} rented by year-end. I checked this separately for each addition or renovation.`,
    'If I improved an older building, I checked Guide T4036 for costs I may have to split between classes.',
  );
  const added = (number: Property['class']) => active.some(c => c.class === number && c.additions);
  if (added('1')) statements.push('Class 1 includes most buildings I acquired after 1987, even if built earlier.');
  if (added('3')) statements.push('I used Class 3 for eligible work on older buildings, usually acquired before 1988 and outside Class 6. I checked the limits in Guide T4036.');
  if (added('6')) statements.push('Class 6 includes certain frame, log or metal buildings, usually acquired before 1979 or without below-ground supports. I checked the materials and dates in Guide T4036.');
  if (active.some(c => equipment(c) && c.additions)) statements.push('I first used each equipment purchase to earn rent in 2025.');
  if (added('8')) statements.push(`Class 8 includes furniture, appliances, phones, tools costing ${tool} or more each and other equipment without its own class.`);
  if (added('12')) statements.push(`Class 12 includes tools and kitchen utensils costing less than ${tool} each, china, cutlery and linens. I left out phones and computers whatever they cost.`);
  return ['Are these statements true for the rental property you entered for CCA? Answer no if any applicable statement is false or you are unsure. You can leave out an item and claim the rest. Include any omitted item on Form T776. Its cost will be missing from the balances here.',
    ...statements.map(s => '- ' + s)].join('\n');
}
