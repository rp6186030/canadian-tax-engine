// Schedule 3 E (25), Part 3 columns 2 to 5. Sources and scope checked 2026-12-23, docs/capital-gains-2025.md.
import { readJoint, type Joint } from './jointInvestments';
import { ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import { reasonAt, type Section } from '../section';

const TYPES = ['shares', 'bonds', 'crypto'] as const;
type Disposition = Joint & {
  readonly type: (typeof TYPES)[number];
  readonly proceeds: Cents;
  readonly adjustedCostBase: Cents;
  readonly outlaysAndExpenses: Cents;
};
type CapitalGains = { readonly dispositions: readonly Disposition[]; readonly meetsConditions: boolean };

export const CAPITAL_GAINS_QUESTION = [
  'Do all your dispositions meet these conditions? Answer no if you are unsure.',
  '- You disposed of each investment in 2025. Include exchanges of one crypto-asset for another.',
  '- You held it as an investment. You did not trade it as a business or buy it for quick resale. Selling shares or units soon after using employee options to buy them does not count as quick resale by itself.',
  '- You held it outside a registered account. For a joint sale, enter your share only of the proceeds, adjusted cost base and selling expenses.',
  '- You sold or exchanged it at fair market value with someone you dealt with at arm’s length. This generally means you were unrelated and each acted in your own interest.',
  '- Enter all amounts in Canadian dollars. Report interest separately. Answer no for Treasury bills (T-bills) or stripped bonds.',
  '- For foreign amounts, use the exchange rate on the sale date for proceeds. Convert each purchase cost at the rate on the purchase date. Convert each selling expense at the rate on the date you incurred it.',
  '- If you have a T5008, check the proceeds in box 21. Check the adjusted cost base against your records. Box 20 may need adjusting.',
  '- You followed the CRA rules for identical properties. Use your own average cost at each purchase when those rules apply. Include identical investments you own separately and your share of those you own jointly.',
  '- You included no superficial loss. For a sale at a loss, check your own accounts, joint accounts and those of affiliated persons, including your spouse or common-law partner.',
  '- A loss is superficial only if both of these happened:',
  '  1. You or an affiliated person bought or had the right to buy the same or identical property from 30 calendar days before the sale through 30 calendar days after it.',
  '  2. You or an affiliated person still owned that property or had the right to buy it 30 calendar days after the sale.',
  '- If only one or neither happened, the loss is not superficial. If both happened, check the exceptions in Guide T4037.',
  '- Enter each disposition once. Enter gains or losses shown in T3 box 21, T5 box 18 or T5013 box 151 only on the slip.',
].join('\n');

function read(reader: Reader, raw: unknown, path: string): CapitalGains | null | undefined {
  if (raw === null) return null;
  const obj = reader.object(raw, path, ['dispositions', 'meetsConditions']);
  if (obj === undefined) return undefined;
  const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
  const list = reader.get(obj, 'dispositions');
  const field = join(path, 'dispositions');
  if (!Array.isArray(list)) return reader.fail(field, 'Enter a list of dispositions. Use an empty list if you have none.');
  const dispositions: Disposition[] = [];
  for (let i = 0; i < list.length; i++) {
    const at = `${field}[${i}]`;
    const item = reader.object(Object.hasOwn(list, i) ? list[i] : undefined, at,
      ['joint', 'type', 'proceeds', 'adjustedCostBase', 'outlaysAndExpenses']);
    if (item === undefined) continue;
    const type = reader.choice(item, 'type', at, TYPES);
    const proceeds = reader.requiredMoney(item, 'proceeds', at);
    const adjustedCostBase = reader.requiredMoney(item, 'adjustedCostBase', at);
    const outlaysAndExpenses = reader.requiredMoney(item, 'outlaysAndExpenses', at);
    if (type === undefined || proceeds === undefined || adjustedCostBase === undefined || outlaysAndExpenses === undefined) continue;
    dispositions.push({ ...readJoint(reader, item, at), type, proceeds, adjustedCostBase, outlaysAndExpenses });
  }
  return meetsConditions === undefined ? undefined : { dispositions, meetsConditions };
}

export const capitalGains: Section<CapitalGains | null> = {
  none: null, read,
  reasons: (value, path) => value !== null && !value.meetsConditions &&
    value.dispositions.some(d => d.proceeds !== ZERO || d.adjustedCostBase !== ZERO || d.outlaysAndExpenses !== ZERO)
    ? [reasonAt(join(path, 'meetsConditions'), {
      code: 'CAPITAL_GAINS_CONDITIONS_NOT_MET', cra: 'Schedule 3, Part 3',
      message: 'Check the disposition conditions and adjusted cost base with the CRA. An estimate needs all applicable conditions to be confirmed.',
    })] : [],
  warnings: () => [],
  feeds: () => [], // Schedule 3 also uses T5 box 18.
};
