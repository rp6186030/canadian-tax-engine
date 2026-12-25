// T2042 E (25) Areas A–D and T4002 chapter 4. See docs/farm-cca-2025.md.
import federal from '../../../data/2025/federal.json';
import { formatDollars, parseDollars, subtract, ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import { reasonAt, type Section } from '../section';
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

const cra = 'Form T2042, Areas A to D and Guide T4002, Chapter 4';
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
  reasons(entry, path) {
    if (!entry) return [];
    for (const [i, row] of entry.classes.entries()) {
      if (!activeClass(row)) continue;
      const list = `${path}.classes[${i}].dispositions`;
      if (row.class === '6' && row.dispositions.length) return [reasonAt(list, { code: 'FARM_BUILDING_SALE', cra,
        message: 'A farm building sale can change the proceeds for both the building and the land. Check the special building rules in Chapter 4 of Guide T4002 before reporting the sale.' })];
      for (const [j, sale] of row.dispositions.entries()) {
        if (sale.sellingExpenses > sale.proceeds) return [reasonAt(`${list}[${j}].sellingExpenses`, { code: 'FARM_SALE_COSTS', cra,
          message: 'Selling costs exceed what you received. Ask the CRA how to report the costs and the sale on Form T2042.' })];
        if (subtract(sale.proceeds, sale.sellingExpenses) > sale.capitalCost) return [reasonAt(`${list}[${j}].proceeds`, {
          code: 'FARM_CAPITAL_GAIN', cra, message: 'After selling costs, you received more than the machine cost. Check the capital gain on Schedule 3 and any depreciation to add back on Form T2042, line 9600. Ask the CRA or a tax preparer about both before filing.' })];
      }
    }
    return entry.meetsConditions ? [] : [reasonAt(join(path, 'meetsConditions'), { code: 'FARM_CCA_CONDITIONS', cra,
      message: 'Check the class, costs and sales with the CRA. You can leave out a class if you disposed of nothing in it. A sale or trade-in still needs to be reported even if you claim no depreciation.' })];
  },
  warnings: (entry, field) => entry ? [{ field, code: 'FARM_CCA_BALANCES',
    message: 'Keep column 22 for next year. Claiming less depreciation than allowed may mean paying more tax or CPP now and leaves more to claim later.'
      + (entry.classes.some(c => activeClass(c) && c.dispositions.length) ? ' List the dispositions on Schedule 3. Check whether you can defer any recapture for replacement property.' : ''),
  }] : [],
  feeds: () => [],
};

export function checkFarmCca(reader: Reader, { farmCca, farming, businessVehicle, businessCca }:
  Pick<TaxInput, 'farmCca' | 'farming' | 'businessVehicle' | 'businessCca'>) {
  if (!farmCca || farming?.agriPrograms) return;
  if (!farming) reader.fail('farmCca', 'Enter your farm details before reporting farm equipment or sales.');
  const vehicle = businessVehicle?.cca;
  if ((vehicle && vehicle.days !== farmCca.days) || (businessCca && businessCca.days !== farmCca.days)) {
    reader.fail('farmCca.days', 'Use the same farm year for every depreciation claim.');
  }
  for (const [i, row] of farmCca.classes.entries()) {
    if (!activeClass(row)) continue;
    if (vehicle?.class === row.class || businessCca?.classes.some(c => c.class === row.class && (c.openingUcc || c.additions))) {
      reader.fail(`farmCca.classes[${i}].class`, 'This class also appears under equipment or vehicle depreciation. Enter the whole class once. If it includes personal use and a sale, ask the CRA how to report it.');
    }
  }
}

const tool = formatDollars(parseDollars(federal.values.businessCcaToolLimit.amount));
const freightDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' })
  .format(new Date(federal.values.farmCcaFreightDate.date));
const kg = federal.values.vehicleFreightRating.multiplier;
const examples = {
  '6': 'Class 6 covers wood-frame or galvanized steel grain storage buildings here. Leave out land, your home and silos.',
  '8': `Class 8 includes drawn combines, drawn balers, drawn swathers, drills, plows, sprayers, grain dryers and ordinary tools costing ${tool} or more each.`,
  '10': `Class 10 includes tractors, self-propelled combines, self-propelled balers and swathers, trailers and ordinary farm trucks. Check Class 16 for freight trucks rated above ${kg} kg.`,
  '12': `Class 12 includes ordinary tools costing less than ${tool} each and purchased software other than operating systems. Leave out subscriptions and tools already on line 9820.`,
  '16': `Class 16 here covers freight trucks rated above ${kg} kg and acquired after ${freightDate}.`,
  '50': 'Class 50 includes general-purpose computers and their operating systems. Leave out network equipment and equipment used mainly to control machinery or communications.',
};

export const farmCcaHelp = [
  'Use one row per class. Include all purchases and disposals in that class, even if you claim zero depreciation. Count fully depreciated items when deciding whether anything was left at year-end.',
  'For cost, include delivery, installation and sales taxes paid, including PST. Subtract GST/HST claimed back and any grants, subsidies or rebates for the purchase.',
  'For a trade-in, enter the full cost of the new machine before the trade-in. Enter the allowance for the old machine as sale proceeds. Enter selling costs separately.',
  'For a scrapped machine, enter its original capital cost and zero proceeds if you got nothing.',
  'Leave recapture out of line 9600 and terminal losses out of line 9790. BrightTax adds them automatically.',
  'Leave out land, quota and property under the old Part XVII rules for purchases before 1972.',
  'Skip a class here if you also used the machinery personally. Skip purchases from relatives and items bought before 2025 but first ready for use in 2025. Leave out the whole affected class.',
  'You can skip a class only if you disposed of nothing in it. If you sold something outside these rules or are unsure about a sale, answer yes to the self-employment exceptions and ask the CRA.',
].join('\n');

export function farmCcaConditionsQuestion({ days, classes }: Omit<FarmCca, 'meetsConditions'>) {
  const active = classes.filter(activeClass);
  const statements = [
    'I included every item in each class I entered. These items were only for my farm business. I did not also claim them under vehicle or equipment depreciation, home costs or other expenses.',
    'I checked each class in Guide T4002. These entries include no passenger vehicles, zero-emission vehicles or zero-emission machinery. I did not choose a separate class for any item.',
    days === year ? 'My farm ran from January 1 to December 31, 2025.'
      : 'My farm started or stopped in 2025. I counted every day it ran, including the first and last, regardless of when I bought equipment.',
  ];
  if (active.some(c => c.openingUcc || c.dispositions.length)) statements.push(
    'For each existing class, I checked the opening balance against Area A, column 19 of my 2024 Form T2042. A new class starts at zero.',
    'I subtracted any investment tax credit for these items claimed or refunded in 2024 or carried back from 2024.',
  );
  if (active.some(c => c.additions)) statements.push(
    'I bought each addition new or used in 2025. It was ready for farm use by the end of my farm year.',
    'I bought from unrelated sellers without a tax-deferred transfer. As far as I know, neither I nor a relative or connected business owned these purchases before.',
  );
  if (active.some(c => c.dispositions.length)) statements.push(
    'I entered every item I sold, traded in or scrapped in these classes, even if I got nothing. I used its capital cost before depreciation.',
    'Any sales or trades were with unrelated buyers. For any trade-in, the allowance was about what the old machine was worth.',
    'None of these disposals were gifts or insurance settlements. I am not deferring any gain or recapture.',
  );
  return ['Are these statements true for the farm classes you entered? Answer no if any is false or you are unsure.',
    ...statements.map(s => '- ' + s), ...active.map(c => '- ' + examples[c.class])].join('\n');
}
