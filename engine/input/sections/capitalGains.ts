// Schedule 3 E (25), Part 3 columns 2 to 5. Sources and scope checked 2026-12-23, docs/capital-gains-2025.md.
import { readJoint, type Joint } from './jointInvestments';
import { ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import { reasonAt, type Section } from '../section';

const LOSS_CHOICES = ['none', 'fullSelf', 'fullAffiliate', 'fullRegistered', 'partial', 'unsure'] as const;
const TYPES = ['shares', 'bonds', 'crypto'] as const;
type Disposition = Joint & {
  readonly type: (typeof TYPES)[number];
  readonly superficialLoss?: typeof LOSS_CHOICES[number];
  readonly replacementConfirmed?: boolean;
  readonly proceeds: Cents;
  readonly adjustedCostBase: Cents;
  readonly outlaysAndExpenses: Cents;
};
type CapitalGains = { readonly dispositions: readonly Disposition[]; readonly meetsConditions: boolean };

const commonConditions = [
  'Do all your dispositions meet these conditions? Answer no if you are unsure.',
  '- You disposed of each investment in 2025. Include exchanges of one crypto-asset for another.',
  '- You held it as an investment. You did not trade it as a business or buy it for quick resale. Selling shares or units soon after using employee options to buy them does not count as quick resale by itself.',
  '- You held it outside a registered account. For a joint sale, enter your share only of the proceeds, adjusted cost base and selling expenses.',
  '- You sold or exchanged it at fair market value with someone you dealt with at arm’s length. This generally means you were unrelated and each acted in your own interest.',
  '- Enter all amounts in Canadian dollars. Report interest separately. Answer no for Treasury bills (T-bills) or stripped bonds.',
  '- For foreign amounts, use the exchange rate on the sale date for proceeds. Convert each purchase cost at the rate on the purchase date. Convert each selling expense at the rate on the date you incurred it.',
  '- If you have a T5008, check the proceeds in box 21. Check the adjusted cost base against your records. Box 20 may need adjusting.',
  '- You followed the CRA rules for identical properties. Use your own average cost at each purchase when those rules apply. Include identical investments you own separately and your share of those you own jointly.',
];
export const CAPITAL_GAINS_QUESTION = [
  ...commonConditions,
  '- You included no superficial loss. For a sale at a loss, check your own accounts, joint accounts and those of affiliated persons, including your spouse or common-law partner.',
  '- A loss is superficial only if both of these happened:',
  '  1. You or an affiliated person bought or had the right to buy the same or identical property from 30 calendar days before the sale through 30 calendar days after it.',
  '  2. You or an affiliated person still owned that property or had the right to buy it 30 calendar days after the sale.',
  '- If only one or neither happened, the loss is not superficial. If both happened, check the exceptions in Guide T4037.',
  '- Enter each disposition once. Enter gains or losses shown in T3 box 21, T5 box 18 or T5013 box 151 only on the slip.',
].join('\n');

// For a page with replacement details. The old question still applies to
// saved entries and pages with no way to identify a denied loss.
export const SUPERFICIAL_LOSS_QUESTIONS = {
  meetsConditions: [
    ...commonConditions,
    '- You checked every loss for a superficial loss. You identified each fully denied loss separately and entered the original proceeds, adjusted cost base and selling expenses.',
    '- Enter each sale once. Enter T3 box 21, T5 box 18, T5013 box 151, T4PS box 34 and a negative T5008 box 21 only on the slip.',
  ].join('\n'),
  superficialLoss: [
    'For this loss, did you or an affiliated person buy or have the right to buy the same or identical property from 30 calendar days before the sale through 30 calendar days after it?',
    'Check both years if needed. Include joint accounts, automatic reinvestments, your spouse or common-law partner, corporations either of you controls and affiliated trusts. Check purchases in a TFSA, RRSP or FHSA too.',
    'At the end of the 30th day after the sale, did you or an affiliated person still own the replacement or have the right to buy it?',
    'Choose none if either answer is no, including if it was sold and no replacement or right remained. If both are yes, check the exceptions in Guide T4037.',
    'If only part was replaced or kept, choose partial. If unsure about the dates, affiliation, identical property, overlapping sales or an exception, choose unsure.',
    'For a full replacement, say who acquired it. Choose yourself outside a plan, an affiliated person outside a plan, or a registered plan.',
  ].join('\n'),
  replacementConfirmed: 'I checked the dates. The full quantity was replaced within the 30 days before or after the sale, including the sale date. I or an affiliated person still held the full replacement or the right to buy it at the end of day 30 after the sale. No exception applies.',
  adjustedCostBase: 'Include eligible losses denied on earlier sales once in the replacement cost. Average identical investments again at each purchase, including identical fund units and investment crypto-assets. Enter only the adjusted cost of what you sold.',
};

export function deniedLoss(d: Disposition) {
  return d.superficialLoss === 'fullSelf' || d.superficialLoss === 'fullAffiliate' || d.superficialLoss === 'fullRegistered';
}

export function dispositionResult(d: Disposition): bigint {
  return deniedLoss(d) ? 0n : BigInt(d.proceeds) - BigInt(d.adjustedCostBase) - BigInt(d.outlaysAndExpenses);
}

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
      ['joint', 'type', 'proceeds', 'adjustedCostBase', 'outlaysAndExpenses', 'superficialLoss', 'replacementConfirmed']);
    if (item === undefined) continue;
    const type = reader.choice(item, 'type', at, TYPES);
    const proceeds = reader.requiredMoney(item, 'proceeds', at);
    const adjustedCostBase = reader.requiredMoney(item, 'adjustedCostBase', at);
    const outlaysAndExpenses = reader.requiredMoney(item, 'outlaysAndExpenses', at);
    if (type === undefined || proceeds === undefined || adjustedCostBase === undefined || outlaysAndExpenses === undefined) continue;
    const sale = { ...readJoint(reader, item, at), type, proceeds, adjustedCostBase, outlaysAndExpenses };
    const superficialLoss = reader.get(item, 'superficialLoss') === undefined ? undefined
      : reader.choice(item, 'superficialLoss', at, LOSS_CHOICES);
    const entry = superficialLoss ? { ...sale, superficialLoss } : sale;
    if (superficialLoss && superficialLoss !== 'none' && dispositionResult(sale) >= 0n) {
      reader.fail(at + '.superficialLoss', 'Check the amounts. Only a sale at a loss can have a superficial loss.');
    }
    if (deniedLoss(entry)) {
      const replacementConfirmed = reader.boolean(item, 'replacementConfirmed', at);
      if (replacementConfirmed !== undefined) dispositions.push({ ...entry, replacementConfirmed });
    } else {
      if (reader.get(item, 'replacementConfirmed') !== undefined) reader.fail(at + '.replacementConfirmed', 'Confirm a replacement only when the whole loss is superficial.');
      dispositions.push(entry);
    }
  }
  return meetsConditions === undefined ? undefined : { dispositions, meetsConditions };
}

export const capitalGains: Section<CapitalGains | null> = {
  none: null, read,
  reasons: (value, path) => {
    if (!value) return [];
    const reasons = value.dispositions.flatMap((d, i) => {
      const at = `${path}.dispositions[${i}]`;
      if (d.superficialLoss === 'partial') return [reasonAt(at + '.superficialLoss', {
        code: 'PARTIAL_SUPERFICIAL_LOSS', cra: 'Guide T4037, chapter 5',
        message: 'Only part was replaced or kept. Ask the CRA how much loss you can claim and how much to add to the replacement cost.',
      })];
      if (d.superficialLoss === 'unsure' || d.replacementConfirmed === false) {
        return [reasonAt(at + (d.replacementConfirmed === false ? '.replacementConfirmed' : '.superficialLoss'), {
          code: 'SUPERFICIAL_LOSS_UNCONFIRMED', cra: 'Guide T4037, chapter 5',
          message: 'Ask the CRA whether the whole loss is superficial. Check the dates, who acquired the property, what was held at the end of day 30 and any exceptions.',
        })];
      }
      return [];
    });
    if (!value.meetsConditions && value.dispositions.some(d => d.proceeds !== ZERO || d.adjustedCostBase !== ZERO || d.outlaysAndExpenses !== ZERO)) {
      reasons.push(reasonAt(join(path, 'meetsConditions'), {
        code: 'CAPITAL_GAINS_CONDITIONS_NOT_MET', cra: 'Schedule 3, Part 3',
        message: 'Check the disposition conditions and adjusted cost base with the CRA. An estimate needs all applicable conditions to be confirmed.',
      }));
    }
    return reasons;
  },
  warnings: () => [],
  feeds: () => [], // Schedule 3 also uses T5 box 18.
};
