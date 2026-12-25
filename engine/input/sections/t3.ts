// T3 (25), pages 1–3 and T4013 (2025). Sources and scope in docs/t3-slips-2025.md.
import type { Cents } from '../../money';
import { join, type Reader } from '../reader';
import { reasonAt, type Section } from '../section';
import type { TaxInput } from '../types';
import { checkDividendGroups, dividendAgeReasons } from './dividends';
import { readCountry } from './foreignIncome';

export const T3_QUESTION = [
  'Are these your own 2025 T3 slips from Canadian mutual funds, exchange-traded funds or other Canadian investment trusts? Answer yes only if all the points that apply are true. Answer no if unsure.',
  '- You were the only owner. The units were outside a registered plan and not in a joint account. Each slip is in your name. Leave out cancelled slips and use only the latest version of each slip.',
  '- None came from an estate, a family trust or a trust linked to a business that you or a relative own or take part in. No amount belongs on someone else’s return or needs a split income calculation.',
  '- Enter all amounts once in Canadian dollars. Include reinvested amounts. Do not enter box 21 again as a sale. Answer no if box 26 has special instructions for rental or self-employment income.',
  '- For box 42, follow the slip notes when checking the cost of your units, including for any sale. Answer no if the adjusted cost base went below zero at any time.',
  '- For foreign income, enter box 25 and the full tax in box 34 as printed. For foreign capital gains, copy the taxable amount in the box 21 footnote. It is already half the foreign gain. Do not halve it again.',
  '- For foreign amounts, enter the source country in three capital letters. Use VARIOUS for several countries only if total foreign tax on all investments is $200 or less.',
  '- For foreign amounts, use the slip notes to split amounts by country when required. Separate income that bore foreign tax from income that did not. Divide the affected boxes between entries and enter the other boxes only once.',
  '- Answer no if you claim costs for this foreign income, including fees or loan interest. Expenses only for Canadian income are fine.',
  '- Count only 2025 tax owed to the source country or its local or regional government. Answer no if you or anyone else can recover it or received a refund.',
  '- If you paid foreign tax, answer no if gains or losses outside the T3 footnotes affect your foreign credit. Check the country of sale and any treaty exemption.',
  '- If you paid foreign tax, answer no for income a treaty exempts in a country you paid tax to. If you paid some foreign tax but no more than $200 in total, also answer no for such income in countries where you paid no tax.',
].join('\n');

export const T3_OTHER_BOX_QUESTION =
  'Does this T3 have any other amount, code or special instruction you have not covered here? Ignore identification and account numbers, dates, and the usual codes for an original or amended slip issued to you as an individual. Answer yes if unsure.';

const boxes = ['box21', 'box23', 'box25', 'box26', 'box32', 'box34', 'box39', 'box42', 'box49', 'box50', 'box51', 'foreignCapitalGains'] as const;
const excluded = {
  box22: 'Lump-sum pension income', box24: 'Foreign business income', box30: 'Capital gains eligible for deduction',
  box31: 'Qualifying pension income', box33: 'Foreign business income tax paid', box35: 'Eligible death benefits',
  box37: 'Insurance segregated fund net capital losses', box38: 'Part XII.2 tax credit',
  box40: 'Investment tax credit', box41: 'Investment tax credit', box43: 'Investment tax credit',
  box45: 'Other credits', box46: 'Pension income qualifying for the annuity purchase for a minor',
  box47: 'Retiring allowance qualifying for transfer to an RPP or RRSP', box48: 'Eligible amount of charitable donations',
  box55: 'Capital gains eligible for deduction from dispositions of QFFP', box57: 'Capital gains eligible for deduction from dispositions of QSBCS',
};
const excludedKeys = Object.keys(excluded) as (keyof typeof excluded)[];
const keys = [...boxes, ...excludedKeys];
type Amounts = Readonly<Record<typeof keys[number], Cents | null>>;
export type T3Slip = Amounts & { readonly foreignCountry: string | null; readonly hasOtherBoxesOrCodes: boolean };

function readSlip(reader: Reader, raw: unknown, path: string): T3Slip | undefined {
  const obj = reader.object(raw, path, [...keys, 'foreignCountry', 'hasOtherBoxesOrCodes']);
  if (!obj) return undefined;
  const amounts = Object.fromEntries(keys.map(key => [key, reader.get(obj, key) === undefined
    ? null : reader.money(obj, key, path, key === 'box42' || Object.hasOwn(excluded, key)) ?? null])) as Amounts;
  checkDividendGroups(reader, obj, path, 'T3', amounts, [['box23', 'box32', 'box39'], ['box49', 'box50', 'box51']]);
  const { box25, box34, foreignCapitalGains } = amounts;
  const country = reader.get(obj, 'foreignCountry');
  const foreignCountry = box25 || box34 || foreignCapitalGains || country != null
    ? readCountry(reader, country, join(path, 'foreignCountry')) ?? null : null;
  if (box34 && !box25 && !foreignCapitalGains) {
    reader.fail(join(path, 'box34'), 'Check box 25 and the foreign income in the box 21 footnote for this tax.');
  }
  return { ...amounts, foreignCountry, hasOtherBoxesOrCodes: reader.boolean(obj, 'hasOtherBoxesOrCodes', path) ?? false };
}

export const t3Slips: Section<readonly T3Slip[]> = {
  none: [],
  read(reader, raw, path) {
    if (raw === undefined) return [];
    if (!Array.isArray(raw)) return reader.fail(path, 'Enter a list of T3 slips, or an empty list if you have none.');
    const slips: T3Slip[] = [];
    for (let i = 0; i < raw.length; i++) {
      const slip = readSlip(reader, Object.hasOwn(raw, i) ? raw[i] : undefined, `${path}[${i}]`);
      if (slip) slips.push(slip);
    }
    return slips;
  },
  reasons: (slips, path, person) => slips.flatMap((slip, i) => {
    const at = `${path}[${i}]`;
    const reasons = dividendAgeReasons(Boolean(slip.box23 || slip.box49), at, person);
    for (const key of excludedKeys) {
      if (!slip[key]) continue;
      const box = key.slice(3);
      reasons.push(reasonAt(join(at, key), {
        code: `T3_BOX_${box}`, cra: `T3 box ${box}`, message: `T3 box ${box} (${excluded[key]}) is not covered yet.`,
      }));
    }
    if (slip.hasOtherBoxesOrCodes) reasons.push(reasonAt(join(at, 'hasOtherBoxesOrCodes'), {
      code: 'T3_OTHER_BOX', cra: 'T3 slip', message: 'This T3 has another amount, code or instruction that needs checking before an estimate.',
    }));
    return reasons;
  }),
  warnings: (slips, path) => slips.flatMap((slip, i) => slip.box42 ? [{
    field: `${path}[${i}].box42`, code: 'T3_COST_BASE',
    message: 'Check the adjusted cost base of these units against the T3 notes before reporting a sale. Subtract a positive box 42 amount or add the size of a negative amount, once only. Keep the adjusted cost for a later sale. If it went below zero, you have a gain to report this year.',
  }] : []),
  feeds: (slips, path) => slips.flatMap((slip, i) => slip.box26 === null ? [] :
    [{ line: '13000', input: `${path}[${i}].box26`, amount: slip.box26 }]),
};

export const t3Conditions: Section<boolean | null> = {
  none: null,
  read: (reader, raw, path) => raw == null ? null : reader.boolean({ [path]: raw }, path, ''),
  reasons: () => [], warnings: () => [], feeds: () => [],
};

const hasAmounts = (input: TaxInput) => input.t3Slips.some(slip => boxes.some(key => slip[key]));

export function checkT3(reader: Reader, input: TaxInput): void {
  if (input.taxYear === 2025 && hasAmounts(input) && input.t3Conditions === null) {
    reader.fail('t3Conditions', 'Answer the question about your T3 slips.');
  }
}

export function t3Reasons(input: TaxInput) {
  return hasAmounts(input) && input.t3Conditions === false ? [reasonAt('t3Conditions', {
    code: 'T3_CONDITIONS', cra: 'T3 slip, Schedule 3 and Form T2209',
    message: 'Check the T3 ownership, trust, cost base and foreign income conditions. BrightTax needs all applicable conditions confirmed to estimate this return.',
  })] : [];
}
