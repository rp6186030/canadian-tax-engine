// T2042 E (25) Areas A–D and T4002 chapter 4. See docs/farm-cca-2025.md.
import federal from '../../../data/2025/federal.json';
import { formatDollars, parseDollars, subtract, ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import { reasonAt, type Person, type Section } from '../section';
import type { TaxInput } from '../types';
import { amounts } from './selfEmployment';

const numbers = ['6', '8', '10', '12', '16', '50'] as const;
const year = Number(federal.values.businessCcaYearDays.multiplier);
const keys = ['capitalCost', 'proceeds', 'sellingExpenses'] as const;
type Sale = Readonly<Record<typeof keys[number], Cents>>;
export type FarmClass = {
  readonly class: typeof numbers[number];
  readonly openingUcc: Cents;
  readonly additions: Cents;
  readonly dispositions: readonly Sale[];
  readonly hasPropertyAtYearEnd: boolean;
  readonly claim: Cents | null;
};
export type FarmCca = {
  readonly days: number;
  readonly classes: readonly FarmClass[];
  readonly meetsConditions: boolean;
};

export const activeClass = (row: FarmClass) => !!(row.openingUcc || row.additions ||
  row.dispositions.some(s => s.capitalCost || s.proceeds || s.sellingExpenses));

function readClass(reader: Reader, raw: unknown, path: string): FarmClass | undefined {
  const obj = reader.object(raw, path, ['class', 'openingUcc', 'additions', 'dispositions', 'hasPropertyAtYearEnd', 'claim']);
  if (!obj) return undefined;
  const number = reader.choice(obj, 'class', path, numbers);
  const openingUcc = reader.requiredMoney(obj, 'openingUcc', path);
  const additions = reader.requiredMoney(obj, 'additions', path);
  const hasPropertyAtYearEnd = reader.boolean(obj, 'hasPropertyAtYearEnd', path);
  const claim = reader.money(obj, 'claim', path);
  const sales = reader.get(obj, 'dispositions');
  const list = join(path, 'dispositions');
  if (!Array.isArray(sales)) return reader.fail(list, 'List each item sold, traded in or scrapped. Use an empty list if there were none.');
  const dispositions: Sale[] = [];
  for (let i = 0; i < sales.length; i++) {
    const sale = amounts(reader, Object.hasOwn(sales, i) ? sales[i] : undefined, `${list}[${i}]`, keys);
    if (!sale) return undefined;
    dispositions.push(sale);
  }
  if (!number || openingUcc === undefined || additions === undefined || hasPropertyAtYearEnd === undefined || claim === undefined) return undefined;
  const left = join(path, 'hasPropertyAtYearEnd');
  if (!sales.length && !openingUcc && !additions && hasPropertyAtYearEnd) {
    return reader.fail(left, 'There is no balance, purchase or sale here. Enter the missing amounts or leave out this class if everything was fully depreciated.');
  }
  if (!hasPropertyAtYearEnd && ((openingUcc && !sales.length) ||
    BigInt(additions) > dispositions.reduce((sum, item) => sum + BigInt(item.capitalCost), 0n))) {
    return reader.fail(left, 'If nothing was left in this class, include every sale, trade-in or scrapped item, even if you got nothing for it. Otherwise answer yes.');
  }
  if (claim && !openingUcc && !additions) return reader.fail(join(path, 'claim'), 'There is no balance or purchase to claim against.');
  return { class: number, openingUcc, additions, dispositions, hasPropertyAtYearEnd, claim };
}

export const farmCca: Section<FarmCca | null> = {
  none: null,
  read(reader, raw, path, otherYear) {
    if (raw === null) return null;
    const obj = reader.object(raw, path, ['days', 'classes', 'meetsConditions']);
    if (!obj) return undefined;
    const days = reader.integer(obj, 'days', 1, otherYear ? Number.MAX_SAFE_INTEGER : year,
      `Enter whole days in your farm year, from 1 to ${year} for 2025.`, path);
    const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
    const rows = reader.get(obj, 'classes');
    const list = join(path, 'classes');
    if (!Array.isArray(rows) || rows.length > numbers.length) return reader.fail(list, 'Enter at most one row for each farm class.');
    const classes: FarmClass[] = [];
    for (let i = 0; i < rows.length; i++) {
      const at = `${list}[${i}]`;
      const row = readClass(reader, Object.hasOwn(rows, i) ? rows[i] : undefined, at);
      if (!row) return undefined;
      if (classes.some(c => c.class === row.class)) return reader.fail(join(at, 'class'), 'Enter each class only once.');
      classes.push(row);
    }
    if (days === undefined || meetsConditions === undefined) return undefined;
    const active = classes.filter(activeClass);
    if (!active.length || (!meetsConditions && active.every(c => !c.dispositions.length && c.claim === ZERO))) return null;
    return { days, classes, meetsConditions };
  },
  reasons(entry, path, person: Person & { farming?: TaxInput['farming'] }) {
    if (!entry) return [];
    const agri = person.farming?.agriPrograms;
    const cra = agri ? 'Form T1175, Areas A to D and Guide RC4060, Chapter 4' : 'Form T2042, Areas A to D and Guide T4002, Chapter 4';
    for (const [i, row] of entry.classes.entries()) {
      if (!activeClass(row)) continue;
      const list = `${path}.classes[${i}].dispositions`;
      if (row.class === '6' && row.dispositions.length) return [reasonAt(list, { code: 'FARM_BUILDING_SALE', cra,
        message: 'BrightTax cannot handle Class 6 disposals, including fences and dugouts. A farm building sale can change the proceeds for both the building and the land. Check Chapter 4 of Guide T4002 or ask the CRA how to report the disposal.' })];
      for (const [j, sale] of row.dispositions.entries()) {
        if (sale.sellingExpenses > sale.proceeds) return [reasonAt(`${list}[${j}].sellingExpenses`, { code: 'FARM_SALE_COSTS', cra,
          message: 'Selling costs exceed what you received. Ask the CRA how to report the costs and the sale on Form ' + (agri ? 'T1175.' : 'T2042.') })];
        if (subtract(sale.proceeds, sale.sellingExpenses) > sale.capitalCost) return [reasonAt(`${list}[${j}].proceeds`, {
          code: 'FARM_CAPITAL_GAIN', cra, message: 'After selling costs, you received more than the machine cost. Check the capital gain on Schedule 3 and any depreciation to add back on Form ' + (agri ? 'T1163, line 9575' : 'T2042, line 9600') + '. Ask the CRA or a tax preparer about both before filing.' })];
      }
    }
    return entry.meetsConditions ? [] : [reasonAt(join(path, 'meetsConditions'), { code: 'FARM_CCA_CONDITIONS', cra,
      message: 'Check the class, costs and sales with the CRA. You can leave out a class if you disposed of nothing in it. A sale or trade-in still needs to be reported even if you claim no depreciation.' })];
  },
  warnings: (entry, field) => entry ? [{ field, code: 'FARM_CCA_BALANCES',
    message: 'Keep column 22 for next year. Claiming less depreciation than allowed may mean paying more tax or CPP now and leaves more to claim later.'
      + (entry.classes.some(c => activeClass(c) && c.dispositions.length) ? ' List the dispositions on Schedule 3.' : ''),
  }] : [],
  feeds: () => [],
};

export function checkFarmCca(reader: Reader, { farmCca, farming, businessVehicle, businessCca }:
  Pick<TaxInput, 'farmCca' | 'farming' | 'businessVehicle' | 'businessCca'>) {
  if (!farmCca || (farming && !('method' in farming))) return;
  if (!farming) reader.fail('farmCca', 'Enter your farm details before reporting farm equipment or sales.');
  const vehicle = businessVehicle?.cca;
  if ((vehicle && vehicle.days !== farmCca.days) || (businessCca && businessCca.days !== farmCca.days)) {
    reader.fail('farmCca.days', 'Use the same farm year for every depreciation claim.');
  }
  for (const [i, row] of farmCca.classes.entries()) {
    if (!activeClass(row)) continue;
    const field = `farmCca.classes[${i}].class`;
    if (vehicle?.class === row.class) {
      reader.fail(field, 'This class also appears under vehicle depreciation. If you used everything in it only for the farm, enter it all here and remove the vehicle depreciation. You can keep the vehicle’s running costs. If you used any of it personally and disposed of nothing in it, remove the class from both places. If you used any of it personally and disposed of something, ask the CRA how to report it.');
    } else if (businessCca?.classes.some(c => c.class === row.class && (c.openingUcc || c.additions))) {
      reader.fail(field, 'This class also appears under equipment depreciation. If you used everything in it only for the farm, enter it all here and remove it there. If you used any of it personally and disposed of nothing in it, enter the farm share of the whole class there and remove it here. If you used any of it personally and disposed of something, ask the CRA how to report it.');
    }
  }
}

const tool = formatDollars(parseDollars(federal.values.businessCcaToolLimit.amount));
const freightDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' })
  .format(new Date(federal.values.farmCcaFreightDate.date));
const kg = federal.values.vehicleFreightRating.multiplier;

export const farmCcaHelp = [
  'Use one row per class. If you claimed depreciation before, use the class numbers on your 2024 Form T2042 or T1175. Include all purchases and disposals in that class, even if you claim zero depreciation.',
  'Class 6 includes frame buildings such as wood-frame barns, as well as log, stucco on frame, galvanized iron or corrugated metal buildings. Include only buildings used to earn farm income. It also includes wood or galvanized steel grain bins, fences and dugouts. Check the CRA class chart for portable buildings, fruit and vegetable storage and greenhouses. Leave out land and your home. Silos are Class 8.',
  `Class 8 includes drawn combines, drawn balers, drawn swathers, seed drills, cultivators, plows, sprayers, grain loaders, grain dryers and ordinary tools costing ${tool} or more each.`,
  `Class 10 includes tractors, self-propelled combines, self-propelled balers and swathers, trailers and ordinary farm trucks. Check Class 16 for freight trucks rated above ${kg} kg. Class 10.1 is a separate class for costlier passenger vehicles, including some pickups. Those go in the vehicle section.`,
  `Class 12 includes ordinary tools costing less than ${tool} each and purchased software other than operating systems. Leave out subscriptions and tools already on line 9820.`,
  `Class 16 here covers freight trucks rated above ${kg} kg and acquired after ${freightDate}.`,
  'Class 50 includes general-purpose computers and their operating systems. Leave out network equipment and equipment used mainly to control machinery or communications.',
  'For Classes 8, 12 and 50, use this section if you used everything in the class only for the farm.',
  'The opening balance is in Area A, column 19 of your 2024 form. If you cannot find it, ask whoever prepared your return. Enter zero only if that form shows zero, the class was fully depreciated or you owned nothing in it before 2025.',
  'If you owned something in the class before 2025 but never claimed depreciation on it, do not enter zero. Leave out the class if you disposed of nothing in it. Otherwise ask the CRA for the opening balance.',
  'When deciding whether anything was left at year-end, count everything you still owned in the class. Include fully depreciated items and any truck or pickup in that class that you entered only for running costs.',
  'For cost, include delivery, installation and sales taxes paid, including PST. Subtract GST/HST claimed back and any grants, subsidies or rebates for the purchase. If you built something, leave out the value of your own labour.',
  'For a trade-in, enter the full cost of the new machine before the trade-in. Enter the allowance for the old machine as sale proceeds. Enter selling costs separately.',
  'For a scrapped machine, enter its original capital cost and zero proceeds if you got nothing.',
  'Leave recapture and terminal losses out of your entries. BrightTax adds them on lines 9600 and 9790 of T2042 or lines 9575 and 9896 of T1163.',
  'Leave out land, quota and property under the old Part XVII rules for purchases before 1972.',
  'Leave out a whole class here if you used anything in it personally, bought something in it from a relative in 2025, or bought something in it before 2025 that was first ready to use in 2025. If you used Class 8, 12 or 50 items personally and disposed of nothing in the class, you can enter the farm share of the whole class under equipment depreciation instead.',
  'You can leave out a class only if you disposed of nothing in it. If you sold something outside these rules or are unsure about a sale, answer yes to the self-employment exceptions and ask the CRA.',
].join('\n');

export function farmCcaConditionsQuestion({ days, classes }: Omit<FarmCca, 'meetsConditions'>) {
  const active = classes.filter(activeClass);
  const statements = [
    'I included every item in each class I entered. These items were only for my farm business. I did not also claim them under vehicle or equipment depreciation, home costs or other expenses.',
    'I checked each class in Guide T4002. These entries include no passenger vehicles, zero-emission vehicles or zero-emission machinery. I did not choose a separate class for any item.',
    days === year ? 'My farm ran from January 1 to December 31, 2025.'
      : 'My farm started or stopped in 2025. I counted every day it ran, including the first and last, regardless of when I bought equipment.',
    'Any opening balance above zero comes from Area A, column 19 of my 2024 Form T2042 or T1175, or from the CRA if I never claimed depreciation on that class. I entered zero only if that form shows zero, the class was fully depreciated or I owned nothing in it before 2025.',
  ];
  if (active.some(c => c.openingUcc || c.dispositions.length)) statements.push(
    'I subtracted any investment tax credit for these items claimed or refunded in 2024 or carried back from 2024.',
  );
  if (active.some(c => !c.hasPropertyAtYearEnd)) statements.push(
    'I owned nothing else at year-end in any class I marked as empty. I counted fully depreciated items and any truck or pickup in that class that I entered only for running costs.',
  );
  if (active.some(c => c.additions)) statements.push(
    'I bought or built each addition in 2025. Used items count. Each one was ready for farm use by the end of my farm year. I left out the value of my own labour.',
    'For anything I bought, I dealt with unrelated sellers without a tax-deferred transfer. As far as I know, neither I nor a relative or connected business owned these purchases before.',
  );
  if (active.some(c => c.dispositions.length)) statements.push(
    'I entered every item I sold, traded in or scrapped in these classes, even if I got nothing. I used its capital cost before depreciation.',
    'Any sales or trades were with unrelated buyers. For any trade-in, the allowance was about what the old machine was worth.',
    'None of these disposals were gifts or insurance settlements. I am not deferring any gain or recapture.',
  );
  return ['Are these statements true for the farm classes you entered? Answer no if any is false or you are unsure.',
    ...statements.map(s => '- ' + s)].join('\n');
}
