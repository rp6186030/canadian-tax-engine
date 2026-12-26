// T2125, T2042 and T1175 E (25), Area D and Area A note 3.
import federal from '../../../data/2025/federal.json';
import type { Cents } from '../../money';
import { join, type Reader } from '../reader';
import { amounts } from './selfEmployment';

const keys = ['capitalCost', 'proceeds', 'sellingExpenses'] as const;
type Sale = Readonly<Record<typeof keys[number], Cents>>;
export type EquipmentClass<N extends string = string> = {
  readonly class: N;
  readonly openingUcc: Cents;
  readonly additions: Cents;
  readonly dispositions: readonly Sale[];
  readonly hasPropertyAtYearEnd: boolean;
  readonly claim: Cents | null;
};

export const activeClass = (row: EquipmentClass) => !!(row.openingUcc || row.additions ||
  row.dispositions.some(s => s.capitalCost || s.proceeds || s.sellingExpenses));

export function readEquipmentClass<N extends string>(reader: Reader, raw: unknown, path: string,
  numbers: readonly N[], farm: boolean): EquipmentClass<N> | undefined {
  const obj = reader.object(raw, path, ['class', 'openingUcc', 'additions', 'dispositions', 'hasPropertyAtYearEnd', 'claim']);
  if (!obj) return undefined;
  const number = reader.choice(obj, 'class', path, numbers);
  const openingUcc = reader.requiredMoney(obj, 'openingUcc', path);
  const additions = reader.requiredMoney(obj, 'additions', path);
  const claim = reader.money(obj, 'claim', path);
  const sales = !farm && !Object.hasOwn(obj, 'dispositions') ? [] : reader.get(obj, 'dispositions');
  const list = join(path, 'dispositions');
  if (!Array.isArray(sales)) return reader.fail(list, 'List each item sold, traded in or scrapped. Use an empty list if there were none.');
  const hasPropertyAtYearEnd = !farm && !sales.length && !Object.hasOwn(obj, 'hasPropertyAtYearEnd')
    ? !!(openingUcc || additions) : reader.boolean(obj, 'hasPropertyAtYearEnd', path);
  const dispositions: Sale[] = [];
  for (let i = 0; i < sales.length; i++) {
    const sale = amounts(reader, Object.hasOwn(sales, i) ? sales[i] : undefined, `${list}[${i}]`, keys);
    if (!sale) return undefined;
    dispositions.push(sale);
  }
  if (!number || openingUcc === undefined || additions === undefined || hasPropertyAtYearEnd === undefined || claim === undefined) return undefined;
  const left = join(path, 'hasPropertyAtYearEnd');
  if (farm && !sales.length && !openingUcc && !additions && hasPropertyAtYearEnd) {
    return reader.fail(left, 'There is no balance, purchase or sale here. Enter the missing amounts or leave out this class if everything was fully depreciated.');
  }
  if (!hasPropertyAtYearEnd && ((openingUcc && !sales.length) ||
    BigInt(additions) > dispositions.reduce((sum, item) => sum + BigInt(item.capitalCost), 0n))) {
    return reader.fail(left, 'If nothing was left in this class, include every sale, trade-in or scrapped item, even if you got nothing for it. Otherwise answer yes.');
  }
  if (claim && !openingUcc && !additions) return reader.fail(join(path, 'claim'), 'There is no balance or purchase to claim against.');
  return { class: number, openingUcc, additions, dispositions, hasPropertyAtYearEnd, claim };
}

export const saleReminder = ' List each item on Schedule 3 with its description and the year you acquired it. If part of the price is still unpaid, check whether a reserve could defer tax on a gain.';

export const saleStatements = [
  'I entered every item I sold, traded in or scrapped in these classes, even if I got nothing. I used its capital cost before depreciation.',
  `I acquired these items in ${federal.values.equipmentSaleFirstYear.multiplier} or later. Their capital cost before depreciation is also their adjusted cost base for the gain.`,
  'For any sale to a relative or connected business, the actual price was market value.',
  'I entered the full price before selling costs or paying off a loan, including any amount due after 2025. I counted selling costs only once.',
  'For any trade-in, I used the dealer allowance for the old item and the full cost of the new one. The allowance was about what the old item was worth.',
  'I sold no land or buildings with these items. None of these disposals involved a gift, insurance payment, foreclosure or repossession.',
  'I used no special transfer or replacement property rules. I am not postponing tax on a gain or recapture, including by claiming a reserve.',
  'I left the prices, selling costs, gains, recapture and terminal losses out of my other income and expense entries.',
];
