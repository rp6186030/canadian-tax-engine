// T2042 E (25) Areas A–F and T4002 chapter 4. See docs/farm-cca-2025.md.
import federal from '../../../data/2025/federal.json';
import { formatDollars, parseDollars, ZERO } from '../../money';
import { join, type Reader } from '../reader';
import { reasonAt, type Person, type Section } from '../section';
import type { TaxInput } from '../types';
import { activeClass, readEquipmentClass, saleReminder, saleStatements, separateSale, type EquipmentClass } from './equipmentSales';
import { buildingStatements, type Acquisition } from './farmBuildingQuestions';
import { buildingClasses, buildingEntry, buildingReason, isLinked, readBuildingClass, type BuildingClass } from './farmBuildings';
import { independentSeller, previousOwnership } from './purchaseQuestions';

const numbers = [...buildingClasses, '8', '10', '12', '16', '50'] as const;
const hasMachineSale = (c: FarmClass) => c.dispositions.some(s => !('landSale' in s));
const hasStructure = (c: FarmClass) => c.dispositions.some(s => 'structure' in s);
const year = Number(federal.values.businessCcaYearDays.multiplier);
export type FarmClass = EquipmentClass<typeof numbers[number]> | BuildingClass;
export type FarmCca = {
  readonly days: number;
  readonly classes: readonly FarmClass[];
  readonly meetsConditions: boolean;
};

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
      const rawClass = Object.hasOwn(rows, i) ? rows[i] : undefined;
      const row = buildingEntry(rawClass) ? readBuildingClass(reader, rawClass, at, otherYear)
        : readEquipmentClass(reader, rawClass, at, numbers, true);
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
      if ('classCapitalCost' in row) {
        const problem = buildingReason(row, list);
        if (problem) return [problem];
      }
      for (const [j, sale] of row.dispositions.entries()) {
        if ('landSale' in sale) continue;
        const at = 'path' in sale ? sale.path : `${list}[${j}]`;
        if (sale.sellingExpenses > sale.proceeds) return [reasonAt(at + '.sellingExpenses', { code: 'FARM_SALE_COSTS', cra,
          message: 'Selling costs exceed what you received. Ask the CRA how to report the costs and the sale on Form ' + (agri ? 'T1175.' : 'T2042.') })];
      }
    }
    if (!entry.meetsConditions && entry.classes.some(hasStructure)) {
      return [reasonAt(path + '.meetsConditions', { code: 'FARM_STRUCTURE_CONDITIONS', cra: 'Guide T4002, Chapters 3, 4 and 6 and the CCA chart',
        message: 'Check the class, cost, price split and sale conditions with the CRA. If the cost was already deducted as an expense, is unknown or was left out of a class, ask how to report it. Do not guess or use zero for a missing amount.' })];
    }
    if (!entry.meetsConditions && entry.classes.some(c => c.dispositions.some(s => 'landSale' in s))) {
      return [reasonAt(path + '.meetsConditions', { code: 'FARM_BUILDING_CONDITIONS', cra: 'Guide T4002, Chapter 4 and Schedule 3',
        message: 'Check the price split, ownership, class and sale conditions with the CRA before estimating tax.' })];
    }
    return entry.meetsConditions ? [] : [reasonAt(join(path, 'meetsConditions'), { code: 'FARM_CCA_CONDITIONS', cra,
      message: 'Check the class, costs and sales with the CRA. You can leave out a class if you disposed of nothing in it. A sale or trade-in still needs to be reported even if you claim no depreciation.' })];
  },
  warnings: (entry, field) => entry ? [{ field, code: 'FARM_CCA_BALANCES',
    message: 'Keep column 22 for next year. Claiming less depreciation than allowed may mean paying more tax or CPP now and leaves more to claim later.'
      + (entry.classes.some(c => activeClass(c) && hasMachineSale(c)) ? saleReminder : ''),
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
  'If you owned something in the class before 2025 but never claimed depreciation on it, do not enter zero. If you disposed of nothing in the class, you can leave it out. Otherwise enter the total cost of everything you owned in it at the start of 2025, after subtracting sales taxes you recovered, rebates and grants. Do this only if you never deducted that cost as an expense, used everything in the class only for the farm since you bought it and got rid of nothing in the class before 2025. If not, ask the CRA for the opening balance.',
  'When deciding whether anything was left at year-end, count everything you still owned in the class. Include fully depreciated items and any truck or pickup in that class that you entered only for running costs.',
  'For cost, include delivery, installation and sales taxes paid, including PST. Subtract GST/HST claimed back and any grants, subsidies or rebates for the purchase. If you built something, leave out the value of your own labour.',
  'For a trade-in, enter the full cost of the new machine before the trade-in. Enter the allowance for the old machine as sale proceeds. Enter selling costs separately.',
  'Use the full selling price before fees or loan payments, including any amount due later. Leave out any GST/HST or PST you charged the buyer. A sale above cost after fees can give both a capital gain and recapture. Enter the sale only here.',
  'For a scrapped machine, enter its original capital cost and zero proceeds if you got nothing.',
  'Leave recapture and terminal losses out of your entries. BrightTax adds them on lines 9600 and 9790 of T2042 or lines 9575 and 9896 of T1163.',
  'Leave out land, quota and property under the old Part XVII rules for purchases before 1972.',
  "Leave out a whole class here if you used anything in it personally, bought something in it in 2025 from a relative, a connected business or anyone else you did not deal with at arm's length, or bought something in it before 2025 that was first ready to use in 2025. If you used Class 8, 12 or 50 items personally and disposed of nothing in the class, you can enter the farm share of the whole class under equipment depreciation instead.",
  'You can leave out a class only if you disposed of nothing in it. If you sold something outside these rules or are unsure about a sale, answer yes to the self-employment exceptions and ask the CRA.',
].join('\n');

export function farmCcaConditionsQuestion({ days, classes }: Omit<FarmCca, 'meetsConditions'>, acquisition: Acquisition = 'special') {
  const active = classes.filter(activeClass);
  const buildings = active.filter((c): c is BuildingClass => 'classCapitalCost' in c && c.dispositions.some(isLinked));
  const onlyFixed = buildings.length > 0 && active.every(c => 'classCapitalCost' in c && !hasMachineSale(c));
  const statements = [
    ...onlyFixed ? [
      'I included every item in each class I entered. These items were only for my farm business. I did not claim them anywhere else. I did not choose a separate class for any item.',
    ] : [
      'I included every item in each class I entered. These items were only for my farm business. I did not also claim them under vehicle or equipment depreciation, home costs or other expenses.',
      'I checked each class in Guide T4002. These entries include no passenger vehicles, zero-emission vehicles or zero-emission machinery. I did not choose a separate class for any item.',
    ],
    days === year ? 'My farm ran from January 1 to December 31, 2025.'
      : onlyFixed ? 'My farm started or stopped in 2025. I counted every day it ran, including the first and last.'
      : 'My farm started or stopped in 2025. I counted every day it ran, including the first and last, regardless of when I bought equipment.',
    'Any opening balance above zero comes from Area A, column 19 of my 2024 Form T2042 or T1175 or from the CRA, unless I never claimed depreciation on the class. In that case it is the total cost of everything I owned in it at the start of 2025, after subtracting recovered sales taxes, rebates and grants. I never deducted that cost as an expense, I used everything in the class only for the farm since I bought it, and I got rid of nothing in the class before 2025. I entered zero only if that form shows zero, the class was fully depreciated or I owned nothing in it before 2025.',
  ];
  if (active.some(c => c.openingUcc || c.dispositions.length)) statements.push(
    'I subtracted any investment tax credit for these items claimed or refunded in 2024 or carried back from 2024.',
  );
  if (active.some(c => !c.hasPropertyAtYearEnd)) statements.push(
    onlyFixed ? 'I owned nothing else at year-end in any class I marked as empty. I counted fully depreciated items.'
      : 'I owned nothing else at year-end in any class I marked as empty. I counted fully depreciated items and any truck or pickup in that class that I entered only for running costs.',
  );
  if (active.some(c => c.additions)) statements.push(
    'I bought or built each addition in 2025. Used items count. Each one was ready for farm use by the end of my farm year. I left out the value of my own labour.',
    'For anything I bought, ' + independentSeller + ' No transfer postponed tax. ' + previousOwnership('any of these purchases'),
  );
  if (buildings.length) statements.push(...buildingStatements(buildings, acquisition));
  if (active.some(hasMachineSale)) {
    if (buildings.length) statements.push('For equipment sales only');
    statements.push(...active.some(hasStructure) ? saleStatements.map(s => s === separateSale
      ? 'I left land, buildings and structures out of the equipment prices. The sale included no quota or goodwill.' : s) : saleStatements);
  }
  return ['Are these statements true for the farm classes you entered? Answer no if any is false or you are unsure.',
    ...statements.map(s => '- ' + s)].join('\n');
}
