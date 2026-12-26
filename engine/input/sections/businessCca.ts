// T2125 E (25), Areas A, B and D. See docs/business-cca-2025.md for the 2025 guide and scope.
import federal from '../../../data/2025/federal.json';
import { formatDollars, parseDollars, ZERO } from '../../money';
import { join } from '../reader';
import { reasonAt, type Person, type Section } from '../section';
import type { TaxInput } from '../types';
import { activeClass, readEquipmentClass, saleReminder, saleStatements, type EquipmentClass } from './equipmentSales';

const numbers = ['8', '12', '50'] as const;
const year = Number(federal.values.businessCcaYearDays.multiplier);
const tool = formatDollars(parseDollars(federal.values.businessCcaToolLimit.amount));
type Equipment = EquipmentClass<typeof numbers[number]>;
export type BusinessCca = {
  readonly days: number;
  readonly classes: readonly Equipment[];
  readonly meetsConditions: boolean;
};

export const businessCca: Section<BusinessCca | null> = {
  none: null,
  read(reader, raw, path, otherYear) {
    if (raw === null) return null;
    const obj = reader.object(raw, path, ['days', 'classes', 'meetsConditions']);
    if (!obj) return undefined;
    const days = reader.integer(obj, 'days', 1, otherYear ? Number.MAX_SAFE_INTEGER : year,
      `Enter whole days in your fiscal period, from 1 to ${year} for 2025.`, path);
    const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
    const rows = reader.get(obj, 'classes');
    const list = join(path, 'classes');
    if (!Array.isArray(rows) || rows.length > numbers.length) {
      return reader.fail(list, 'Enter a list with at most one entry each for Classes 8, 12 and 50.');
    }
    const classes: Equipment[] = [];
    for (let i = 0; i < rows.length; i++) {
      const at = `${list}[${i}]`;
      const row = readEquipmentClass(reader, Object.hasOwn(rows, i) ? rows[i] : undefined, at, numbers, false);
      if (!row) return undefined;
      if (classes.some(c => c.class === row.class)) return reader.fail(join(at, 'class'), 'Enter each class only once.');
      classes.push(row);
    }
    if (days === undefined || meetsConditions === undefined) return undefined;
    // Retain empty rows in a mixed list so sources and errors keep the original indices.
    const active = classes.filter(activeClass);
    if (!active.length || (!meetsConditions && active.every(c => !c.dispositions.length && c.claim === ZERO))) return null;
    return { days, classes, meetsConditions };
  },
  reasons(entry, path, person: Person & { farming?: TaxInput['farming'] }) {
    if (!entry) return [];
    const cra = 'Form T2125, Areas A and D and Guide T4002, Chapter 4';
    for (const [i, row] of entry.classes.entries()) {
      if (!activeClass(row) || !row.dispositions.length) continue;
      const list = `${path}.classes[${i}].dispositions`;
      if (person.farming) return [reasonAt(list, { code: 'FARM_EQUIPMENT_SECTION', cra,
        message: 'Report the whole class under farm depreciation instead. Include every sale, trade-in or scrapped item, even if you claim no depreciation.' })];
      const j = row.dispositions.findIndex(s => s.sellingExpenses > s.proceeds);
      if (j >= 0) return [reasonAt(`${list}[${j}].sellingExpenses`, { code: 'BUSINESS_SALE_COSTS', cra,
        message: 'Selling costs exceed what you received. Ask the CRA how to report the costs and the sale on Form T2125.' })];
      if (!entry.meetsConditions) return [reasonAt(join(path, 'meetsConditions'), { code: 'BUSINESS_CCA_CONDITIONS', cra,
        message: 'Check the class, costs and sales with the CRA. Report every sale or trade-in even if you claim no depreciation.' })];
    }
    return entry.meetsConditions ? [] : [reasonAt(join(path, 'meetsConditions'), {
      code: 'BUSINESS_CCA_CONDITIONS', cra: 'Form T2125, Area A and Guide T4002, Chapter 4',
      message: 'Check the equipment classes, balances, purchases and fiscal period with the CRA. To continue without this deduction, leave out the claim or choose zero for each class.',
    })];
  },
  warnings: (entry, field) => entry ? [{ field, code: 'BUSINESS_CCA_BALANCES',
    message: 'Keep column 22 of Area A for each class next year. If you chose less than the maximum, a larger claim may reduce your tax or CPP now. Claiming more leaves less for future years.'
      + (entry.classes.some(c => activeClass(c) && c.dispositions.length) ? saleReminder : ''),
  }] : [],
  feeds: () => [],
};

export const businessSaleHelp = [
  'For a farm, use farm depreciation for the whole class. For a business, use one row per class and include every purchase, sale, trade-in and scrapped item in that class.',
  `Class 8 includes furniture, printers, phones and ordinary tools costing ${tool} or more each. Class 12 includes ordinary tools costing less than ${tool} each and purchased application software. Class 50 includes general-purpose computers and their operating systems.`,
  'Use the class balance from Area A, column 19 of your 2024 Form T2125. If you never claimed depreciation on this class, enter the total cost of everything you owned in it at the start of 2025, after subtracting sales taxes you recovered, rebates and grants. Do this only if you never deducted that cost as an expense, used everything in the class only for this business since you bought it and got rid of nothing in the class before 2025. Otherwise, or if you cannot find the balance, ask the CRA. Do not assume it is zero.',
  'Count everything you still owned in that class at year-end, even fully depreciated items. If nothing was left, include everything you got rid of.',
  'For each item, enter its cost before depreciation. Include buying costs and improvements. Subtract any sales taxes you recovered, rebates and grants.',
  'Use the full price before fees or loan payments, including amounts due later. Leave out any GST/HST or PST you charged the buyer. Enter selling costs separately. If you got nothing for a scrapped item, enter zero proceeds.',
  'For a trade-in, enter the dealer allowance as the old item’s price. Include the full new cost in purchases before the trade-in.',
  'Leave these sales out of line 8000. BrightTax adds recapture to 8230, terminal losses to 9270 and gains to Schedule 3. Enter only other amounts on those lines.',
  'If you are unsure about a sale, answer no to the equipment statements and ask the CRA. You cannot skip a sale by claiming zero depreciation.',
].join('\n');

export function businessCcaConditionsQuestion({ days, classes }: Omit<BusinessCca, 'meetsConditions'>, form: 'T2125' | 'T2042' | 'T1163' = 'T2125'): string {
  const selling = classes.some(c => activeClass(c) && c.dispositions.length);
  const statements = [
    ...selling ? [
      'I checked the classes in Guide T4002. I owned the equipment and kept its cost out of other expenses.',
      'For each class with a sale, trade-in or scrapped item, I included the whole class. I used everything in it only for this business.',
      'I included no vehicles, buildings, land, quota or goodwill in these classes.',
    ] : [
      'I own this equipment and use it in my business. I did not also claim its cost as another expense.',
      'I entered only the business share. For example, for a laptop used 70% for work, I entered 70% of its cost.',
    ],
    'I did not file an election to put any of it in a separate class.',
    days === year
      ? 'My business ran from January 1 to December 31, 2025.'
      : 'My business started or stopped in 2025. I counted every day it ran in 2025, including the first and last, not the days I owned the equipment. For example, June 1 to December 31 is 214 days.',
  ];
  if (selling) {
    statements.push(
      'Any positive opening balance comes from Area A, column 19 of my 2024 Form T2125 or the CRA, unless I never claimed depreciation on the class. In that case it is the total cost of everything I owned in it at the start of 2025, after subtracting recovered sales taxes, rebates and grants. I never deducted that cost as an expense, I used everything in the class only for this business since I bought it, and I got rid of nothing in the class before 2025. I used zero only for a new or fully depreciated class or a confirmed zero balance.',
      'If I had an investment tax credit for this equipment claimed or refunded in 2024 or carried back from 2024, I subtracted it.',
      'I counted everything I still owned at year-end, including fully depreciated items.',
      ...saleStatements,
    );
    if (classes.some(c => activeClass(c) && !c.dispositions.length)) statements.push(
      'In classes without sales or disposals, I still owned equipment at year-end. I entered only the business share and that share has not changed for older items.',
    );
  } else if (classes.some(c => c.openingUcc)) statements.push(
    `Each opening balance comes from column 19 of Area A on my 2024 Form ${form === 'T1163' ? 'T2042 or T1175' : form}. I still owned equipment in that class when my 2025 business year ended.`,
    'I subtracted any investment tax credit for this equipment that I claimed or was refunded in 2024, or carried back from 2024. I can confirm this if I had none.',
    'My business share of anything I also use personally has not changed.',
  );
  if (classes.some(c => c.additions)) statements.push(
    'I bought each new entry in 2025, new or second-hand. It was ready to use in my business before my 2025 business year ended.',
    'I bought it from a store or someone who is not a relative or otherwise connected to me. As far as I know, no relative or connected business owned it before. I did not own it before either.',
    'I took off any GST/HST I claimed back and any rebate or grant before working out the business share.',
  );
  const added = (number: Equipment['class']) => classes.some(c => c.class === number && c.additions);
  if (form !== 'T2125') statements.push('I checked the class for each farm purchase. I used the farm depreciation section for any tractors, combines, Class 6 farm buildings, fences, dugouts or classes with sales that I entered. I left out quota.');
  if (selling && classes.some(c => c.additions)) statements.push('I did not receive any of these purchases in a transfer that postponed tax.');
  if (added('8')) statements.push(
    `Class 8: I entered furniture, appliances, printers, photocopiers, phones (including cell phones), tools costing ${tool} or more each, or other equipment that has no class of its own.`,
  );
  if (added('12')) statements.push(
    `Class 12: I entered tools, kitchen utensils or medical or dental instruments costing less than ${tool} each, or software I bought outright. I left out monthly or yearly software fees, which are not equipment. I also left out computers, phones and operating systems, whatever they cost.`,
  );
  if (added('50')) statements.push(
    'Class 50: I entered computers, such as laptops and desktops, or their operating systems. Printers and phones belong in Class 8, not here. I left out network equipment, such as routers, and equipment used mainly to control or monitor machines or communications.',
  );
  return [selling ? 'Are these statements true for the equipment you entered? Answer no if any is false or you are unsure. Report sales even if you claim no depreciation.'
    : `Are these statements true for the equipment you entered? Answer no if any is false or you are unsure. You can leave out an item you are unsure about and claim the rest. It still has to be shown on your Form ${form === 'T1163' ? 'T1175' : form}, and the balance shown here for next year will not include it.`,
    ...statements.map(s => '- ' + s)].join('\n');
}
