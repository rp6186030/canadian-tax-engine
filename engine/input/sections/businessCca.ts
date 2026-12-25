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

export function businessCcaConditionsQuestion({ days, classes }: Omit<BusinessCca, 'meetsConditions'>): string {
  const statements = [
    'I included only equipment I own to earn income from this business. I kept the cost out of my other expenses.',
    'I used only the business share. For any shared use, I used the regular method in Guide T4002 with the same business share each year.',
    'I combined amounts only within the same class. I kept separate any equipment I elected to put in its own class.',
    'I counted all days of my business fiscal period, even if I bought equipment partway through it.',
  ];
  if (days < year) statements.push('My fiscal period was short because the business started or stopped in 2025.');
  if (classes.some(c => c.openingUcc)) statements.push(
    'I took each opening balance from column 19 of my 2024 Form T2125, Area A.',
    'I subtracted any investment tax credits for that class claimed or refunded in 2024 and any 2024 credits carried back to earlier years.',
  );
  if (classes.some(c => c.additions)) statements.push(
    'I bought each addition in 2025. By the end of my fiscal period I had used it to earn income or it was available and ready to provide a product or service.',
    'I bought from an independent seller at arm’s length. I left out purchases from relatives.',
    'I never owned the item before. Neither did a relative, a business I control or anyone else connected to me in a non-arm’s length relationship.',
    'None of these purchases was a rollover that deferred tax on the transfer.',
    'I removed any GST/HST claimed back, rebates, grants and other assistance from the cost before subtracting the personal share once.',
    'I entered the business part from Area B, column 5, for each class.',
  );
  const has = (number: string) => classes.some(c => c.class === number && (c.additions || c.openingUcc));
  if (has('8')) statements.push(
    `I used Class 8 for equipment that belongs in no other class, such as furniture and appliances. Ordinary tools go here if each costs ${tool} or more.`,
    'Class 8 also includes photocopiers, fax machines and electronic telephone equipment. General-purpose computers bought in 2025 belong in Class 50.',
  );
  if (has('12')) statements.push(
    `I checked Class 12 in Guide T4002. Examples include ordinary tools costing less than ${tool} each and computer software other than systems software.`,
    'I left computer hardware and electronic communication devices out of Class 12, even at a low cost.',
  );
  if (has('50')) statements.push(
    'I used Class 50 for general-purpose computer hardware, its systems software and related data processing equipment.',
    'I left out network infrastructure and equipment mainly for process control or monitoring, communications control or unrelated data handling. I also left out their systems software.',
  );
  return ['Can you confirm these statements for your equipment claim? Answer no if unsure. Check Guide T4002, Chapter 4.',
    'Choose the maximum or enter a lower amount for each class. If you choose zero for every class, answering no leaves out the claim.',
    ...statements.map(s => '- ' + s)].join('\n');
}
