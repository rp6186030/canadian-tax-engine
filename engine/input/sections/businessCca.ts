// T2125 E (25), Areas A and B. See docs/business-cca-2025.md for the 2025 guide and scope.
import federal from '../../../data/2025/federal.json';
import { formatDollars, parseDollars, ZERO, type Cents } from '../../money';
import { join } from '../reader';
import { reasonAt, type Section } from '../section';

const numbers = ['8', '12', '50'] as const;
const year = Number(federal.values.businessCcaYearDays.multiplier);
const tool = formatDollars(parseDollars(federal.values.businessCcaToolLimit.amount));
type Equipment = {
  readonly class: typeof numbers[number];
  readonly openingUcc: Cents;
  readonly additions: Cents;
  readonly claim: Cents | null;
};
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
      const row = reader.object(Object.hasOwn(rows, i) ? rows[i] : undefined, at, ['class', 'openingUcc', 'additions', 'claim']);
      if (!row) return undefined;
      const number = reader.choice(row, 'class', at, numbers);
      const openingUcc = reader.requiredMoney(row, 'openingUcc', at);
      const additions = reader.requiredMoney(row, 'additions', at);
      const claim = reader.money(row, 'claim', at);
      if (!number || openingUcc === undefined || additions === undefined || claim === undefined) return undefined;
      if (classes.some(c => c.class === number)) return reader.fail(join(at, 'class'), 'Enter each class only once.');
      if (claim && !openingUcc && !additions) return reader.fail(join(at, 'claim'), 'There is no balance or purchase to claim against.');
      classes.push({ class: number, openingUcc, additions, claim });
    }
    if (days === undefined || meetsConditions === undefined) return undefined;
    // Retain empty rows in a mixed list so sources and errors keep the original indices.
    const active = classes.filter(c => c.openingUcc || c.additions);
    if (!active.length || (!meetsConditions && active.every(c => c.claim === ZERO))) return null;
    return { days, classes, meetsConditions };
  },
  reasons: (entry, path) => entry && !entry.meetsConditions ? [reasonAt(join(path, 'meetsConditions'), {
    code: 'BUSINESS_CCA_CONDITIONS', cra: 'Form T2125, Area A and Guide T4002, Chapter 4',
    message: 'Check the equipment classes, balances, purchases and fiscal period with the CRA. To continue without this deduction, leave out the claim or choose zero for each class.',
  })] : [],
  warnings: (entry, field) => entry ? [{ field, code: 'BUSINESS_CCA_BALANCES',
    message: 'Keep column 22 of Area A for each class next year. If you chose less than the maximum, a larger claim may reduce your tax or CPP now. Claiming more leaves less for future years.',
  }] : [],
  feeds: () => [],
};

export function businessCcaConditionsQuestion({ days, classes }: Omit<BusinessCca, 'meetsConditions'>, form: 'T2125' | 'T2042' | 'T1163' = 'T2125'): string {
  const statements = [
    'I own this equipment and use it in my business. I did not also claim its cost as another expense.',
    'I entered only the business share. For example, for a laptop used 70% for work, I entered 70% of its cost.',
    'I did not file an election to put any of it in a separate class.',
    days === year
      ? 'My business ran from January 1 to December 31, 2025.'
      : 'My business started or stopped in 2025. I counted every day it ran in 2025, including the first and last, not the days I owned the equipment. For example, June 1 to December 31 is 214 days.',
  ];
  if (classes.some(c => c.openingUcc)) statements.push(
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
  if (added('8')) statements.push(
    `Class 8: I entered furniture, appliances, printers, photocopiers, phones (including cell phones), tools costing ${tool} or more each, or other equipment that has no class of its own.`,
  );
  if (added('12')) statements.push(
    `Class 12: I entered tools, kitchen utensils or medical or dental instruments costing less than ${tool} each, or software I bought outright. I left out monthly or yearly software fees, which are not equipment. I also left out computers, phones and operating systems, whatever they cost.`,
  );
  if (added('50')) statements.push(
    'Class 50: I entered computers, such as laptops and desktops, or their operating systems. Printers and phones belong in Class 8, not here. I left out network equipment, such as routers, and equipment used mainly to control or monitor machines or communications.',
  );
  return [`Are these statements true for the equipment you entered? Answer no if any is false or you are unsure. You can leave out an item you are unsure about and claim the rest. It still has to be shown on your Form ${form === 'T1163' ? 'T1175' : form}, and the balance shown here for next year will not include it.`,
    ...statements.map(s => '- ' + s)].join('\n');
}
