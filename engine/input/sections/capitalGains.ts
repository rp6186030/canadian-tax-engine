// Schedule 3 E (25), Part 3 columns 2 to 5. Sources and scope checked 2026-12-23, docs/capital-gains-2025.md.
import { ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import { reasonAt, type Section } from '../section';

const TYPES = ['shares', 'bonds', 'crypto'] as const;
type Disposition = {
  readonly type: (typeof TYPES)[number];
  readonly proceeds: Cents;
  readonly adjustedCostBase: Cents;
  readonly outlaysAndExpenses: Cents;
};
type CapitalGains = { readonly dispositions: readonly Disposition[]; readonly meetsConditions: boolean };

export const CAPITAL_GAINS_QUESTION = [
  'Do all your dispositions meet these conditions? Answer no if you are unsure.',
  '- You disposed of each investment in 2025. Include exchanges of one crypto-asset for another.',
  '- You held it as an investment. You did not trade it as a business or buy it for quick resale.',
  '- You owned it alone and held it outside a registered account.',
  '- You sold or exchanged it at fair market value with someone you dealt with at arm’s length.',
  '- You entered the proceeds, adjusted cost base and selling expenses in Canadian dollars. Report interest separately.',
  '- If you have a T5008, check the proceeds in box 21. Check the adjusted cost base against your records. Box 20 may need adjusting.',
  '- You followed the CRA rules for identical properties. Use the average cost at each purchase when those rules apply.',
  '- You included no superficial loss. Check purchases and rights to buy the same or identical property by you or an affiliated person.',
  '- Check from 30 calendar days before the sale through 30 calendar days after it. Did either of you still own the property or have a right to buy it 30 calendar days after the sale? If so, check the superficial loss rules in Guide T4037.',
  '- Enter each disposition once. Enter capital gains dividends only in T5 box 18.',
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
      ['type', 'proceeds', 'adjustedCostBase', 'outlaysAndExpenses']);
    if (item === undefined) continue;
    const type = reader.choice(item, 'type', at, TYPES);
    const proceeds = reader.requiredMoney(item, 'proceeds', at);
    const adjustedCostBase = reader.requiredMoney(item, 'adjustedCostBase', at);
    const outlaysAndExpenses = reader.requiredMoney(item, 'outlaysAndExpenses', at);
    if (type === undefined || proceeds === undefined || adjustedCostBase === undefined || outlaysAndExpenses === undefined) continue;
    dispositions.push({ type, proceeds, adjustedCostBase, outlaysAndExpenses });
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
