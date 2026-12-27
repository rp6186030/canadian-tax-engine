// T3 (25), pages 1–3 and T4013 (2025). Sources and scope in docs/t3-slips-2025.md.
import { readJoint, RECIPIENT_TYPES, type Joint } from './jointInvestments';
import federal from '../../../data/2025/federal.json';
import type { Cents } from '../../money';
import { join, type Reader } from '../reader';
import { reasonAt, type Section } from '../section';
import type { TaxInput } from '../types';
import { checkDividendGroups, dividendAgeReasons } from './dividends';
import { readCountry } from './foreignIncome';

const countryLimit = '$' + federal.values.foreignTaxCountryThreshold.amount.replace(/\.00$/, '');

// Show only the checks for boxes on these slips. One answer covers the whole list.
export function t3ConditionsQuestion(slips: readonly T3Slip[]): string {
  const points = [
    'Are these your own 2025 T3 slips from Canadian mutual funds, exchange-traded funds or other Canadian investment trusts? Answer yes only if all these points are true. Answer no if unsure.',
    '- Each slip is in your name alone or with the other owners. You held the units outside a registered plan. For a joint T3, enter your share only of every amount.',
    '- None came from an estate, a family trust or a trust linked to a business that you or a relative own or take part in.',
    '- You used only the latest valid slips. You entered each amount once in Canadian dollars. Do not add reinvested distributions again if they are already on the slip.',
  ];
  if (slips.some(s => s.box21)) points.push(
    '- Enter box 21 only on the T3. For foreign gains, enter your share of the taxable amount in the footnote. It is already half the foreign gain. Do not halve it again.');
  if (slips.some(s => s.box26)) points.push(
    '- Box 26 has no special instructions for rental or self-employment income.');
  if (slips.some(s => s.box42)) points.push(
    '- Box 42 did not bring the cost of your units below zero in 2025. If you sold any of them, you first adjusted their cost using box 42 from every year you owned them.');
  if (slips.some(s => s.box25 || s.foreignCapitalGains)) points.push(
    '- Enter the source country in three capital letters. You are not claiming expenses for this foreign income, such as fees or loan interest.',
    `- Use VARIOUS for several countries or an unnamed country while your total foreign tax is ${countryLimit} or less. Count tax from all slips and investments and the pension tax that counts for your Canadian credit. Above that, ask the fund company for the income and tax for each country and enter one line for each. If box 21 has a foreign gain footnote, put each country’s share of box 21 on its line. Enter everything else on the slip only once.`);
  if (slips.some(s => s.box34)) points.push(
    '- Outside registered plans, you did not sell anything on a stock exchange outside Canada and the United States in 2025.');
  return points.join('\n');
}

export const T3_OTHER_BOX_QUESTION =
  'Does this T3 have any other amount, code or special instruction you have not covered here? Ignore identification and account numbers, dates, and the usual codes for an original or amended slip issued to you alone or jointly. Answer yes if unsure.';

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
export type T3Slip = Joint & Amounts & {
  readonly box18?: (typeof RECIPIENT_TYPES)[number];
  readonly foreignCountry: string | null;
  readonly treatyExempt: boolean | undefined;
  readonly hasOtherBoxesOrCodes: boolean;
};

function readSlip(reader: Reader, raw: unknown, path: string): T3Slip | undefined {
  const obj = reader.object(raw, path, [...keys, 'joint', 'box18', 'foreignCountry', 'treatyExempt', 'hasOtherBoxesOrCodes']);
  if (!obj) return undefined;
  const box18 = reader.get(obj, 'box18') == null ? undefined : reader.choice(obj, 'box18', path, RECIPIENT_TYPES);
  const owner = readJoint(reader, obj, path, box18);
  const amounts = Object.fromEntries(keys.map(key => [key, reader.get(obj, key) === undefined
    ? null : reader.money(obj, key, path, key === 'box42' || Object.hasOwn(excluded, key)) ?? null])) as Amounts;
  checkDividendGroups(reader, obj, path, 'T3', amounts, [['box23', 'box32', 'box39'], ['box49', 'box50', 'box51']], owner.joint);
  const { box25, box34, foreignCapitalGains } = amounts;
  const country = reader.get(obj, 'foreignCountry');
  const foreignCountry = box25 || box34 || foreignCapitalGains || country != null
    ? readCountry(reader, country, join(path, 'foreignCountry')) ?? null : null;
  if (box34 && !box25 && !foreignCapitalGains) {
    reader.fail(join(path, 'box34'), 'Check box 25 and the foreign income in the box 21 footnote for this tax.');
  }
  const treatyExempt = reader.get(obj, 'treatyExempt') == null ? undefined : reader.boolean(obj, 'treatyExempt', path);
  return { ...owner, ...(box18 && { box18 }), ...amounts, foreignCountry, treatyExempt, hasOtherBoxesOrCodes: reader.boolean(obj, 'hasOtherBoxesOrCodes', path) ?? false };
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
    const reasons = dividendAgeReasons(Boolean(slip.box32 || slip.box50), at, person);
    if (slip.box18 && slip.box18 !== '1' && slip.box18 !== '2') reasons.push(reasonAt(join(at, 'box18'), {
      code: 'T3_NOT_AN_INDIVIDUAL', cra: 'T3 box 18',
      message: 'BrightTax covers T3 slips issued to an individual or joint beneficiaries who are individuals.',
    }));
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
    message: 'Check the ownership, trust, cost base and foreign income conditions for your T3 slips. All applicable conditions must be met for an estimate.',
  })] : [];
}
