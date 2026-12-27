// T4037 (2025) chapter 5 and T691 E (25) row 42. See docs/other-year-losses-2025.md.
import federal from '../../../data/2025/federal.json';
import type { Cents } from '../../money';
import type { Reader } from '../reader';
import { reasonAt, type Section } from '../section';

const cutoff = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' })
  .format(new Date(federal.values.capitalLossSpecialRulesCutoff.date));
const rate = federal.values.capitalGainsInclusionRate.rate;

export const NET_CAPITAL_LOSS_QUESTIONS = {
  available: [
    'How much do you have in unused net capital losses from years before 2025?',
    '- Use only your own balance from your latest CRA notice of assessment or reassessment or from CRA My Account.',
    '- Leave this section blank if you have no losses to enter.',
    '- Leave out losses already used or carried back. The CRA amount already reflects the inclusion rate. Do not halve it again.',
    '- Enter the total for all years. Keep your own record of each year’s balance.',
    '- If unsure, check with the CRA before entering an amount.',
  ].join('\n'),
  claimed: [
    'How much do you choose to deduct on line 25300 for 2025?',
    '- Use the oldest losses first. The most you can claim is the smaller of your available balance and your taxable capital gains on line 12700.',
    '- Line 12700 includes gains from T3 box 21 and T5 box 18 after Schedule 3 combines gains and losses and applies the inclusion rate.',
    '- Enter 0.00 if line 12700 is blank or zero, or if you choose to save all your losses. If unsure, check Schedule 3 and your CRA balance.',
  ].join('\n'),
  meetsConditions: [
    'Do your losses meet all these conditions? Answer no if unsure or if you have no losses.',
    '- If you claim 0.00, answering no does not stop your estimate.',
    `- Losses from 2001 to 2024 meet the ${rate} inclusion rate test.`,
    `- For a loss from 2000, confirm the ${rate} rate on your 2000 notice of assessment or latest reassessment.`,
    `- Answer no if any of these losses are from 1988 to 1999. The rate was not ${rate} in those years.`,
    `- For earlier losses, confirm the rate was ${rate}. Answer no for any loss or sale agreement before ${cutoff}.`,
    '- These are ordinary net capital losses. They exclude listed personal property, business investment, farm, limited partnership and non-capital losses.',
    '- None came from a mortgage foreclosure or conditional sale repossession.',
  ].join('\n'),
};

export type Losses = { readonly available: Cents; readonly claimed: Cents; readonly meetsConditions: boolean };

// S4-F8-C1 paragraphs 1.5–1.9. For individuals the year ends on December 31.
const firstYear = Number(federal.values.abilTenYearRuleStart.date.slice(0, 4));
const lastYear = federal.year - Number(federal.values.abilCarryforwardYears.multiplier) - 1;
export const CONVERTED_ABIL_QUESTIONS = {
  year: 'Enter the original year of each allowable business investment loss included in your unused net capital losses. Enter each year once.',
  craConfirmed: 'Has the CRA confirmed the unused amount from this year as a net capital loss? Include it once in your available balance. Check that you can deduct the same amount for minimum tax. Answer no if unsure.',
  meetsConditions: `For converted losses from ${firstYear} through ${lastYear}, apply the other line 25300 conditions but leave out the restriction on business investment losses. Keep all unconverted amounts out of the claim.`,
};
type Converted = { readonly year: number; readonly craConfirmed: boolean };
type NetCapitalLosses = Losses & { readonly convertedAbil?: readonly Converted[] };

function readConverted(reader: Reader, list: unknown, path: string) {
  if (!Array.isArray(list) || !list.length) return reader.fail(path, 'Enter each original loss year or leave out the converted losses.');
  const years: Converted[] = [];
  const seen = new Set<number>();
  for (let i = 0; i < list.length; i++) {
    const at = `${path}[${i}]`;
    const obj = reader.object(Object.hasOwn(list, i) ? list[i] : undefined, at, ['year', 'craConfirmed']);
    if (!obj) continue;
    const year = reader.integer(obj, 'year', 1000, 9999, 'Enter the original four-digit loss year.', at);
    const craConfirmed = reader.boolean(obj, 'craConfirmed', at);
    if (year === undefined || craConfirmed === undefined) continue;
    if (seen.has(year)) reader.fail(at + '.year', 'Enter each loss year once.');
    seen.add(year);
    years.push({ year, craConfirmed });
  }
  return years;
}

export type NonCapitalLosses = Losses & { readonly rentalOrResource?: boolean | null };

export function readLosses(excess: string): Section<NetCapitalLosses | null>['read'];
export function readLosses(excess: string, extra: 'rentalOrResource'): Section<NonCapitalLosses | null>['read'];
export function readLosses(excess: string, extra?: 'rentalOrResource'): Section<NetCapitalLosses | NonCapitalLosses | null>['read'] {
  return (reader, raw, path, otherYear) => {
    if (raw === undefined || raw === null) return null;
    const keys = ['available', 'claimed', 'meetsConditions', extra ?? 'convertedAbil'];
    const obj = reader.object(raw, path, keys);
    if (!obj) return undefined;
    const available = reader.requiredMoney(obj, 'available', path);
    const claimed = reader.requiredMoney(obj, 'claimed', path);
    const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
    if (available === undefined || claimed === undefined || meetsConditions === undefined) return undefined;
    if (!otherYear && claimed > available) return reader.fail(path + '.claimed', excess);
    const loss = { available, claimed, meetsConditions };
    if (!extra) {
      const list = reader.get(obj, 'convertedAbil');
      if (list === undefined) return loss;
      const convertedAbil = readConverted(reader, list, path + '.convertedAbil');
      if (!convertedAbil) return undefined;
      return { ...loss, convertedAbil };
    }
    const answer = reader.get(obj, extra);
    if (answer === undefined || answer === null) return { ...loss, rentalOrResource: null };
    const rentalOrResource = reader.boolean(obj, extra, path);
    return rentalOrResource === undefined ? undefined : { ...loss, rentalOrResource };
  };
}

export function unconfirmedConversion(value: NetCapitalLosses, birthYear: number) {
  return value.convertedAbil?.findIndex(row => row.year < firstYear || row.year > lastYear || row.year < birthYear || !row.craConfirmed) ?? -1;
}

export const netCapitalLosses: Section<NetCapitalLosses | null> = {
  none: null,
  read: readLosses('The claim exceeds your unused net capital losses. Check your CRA balance.'),
  reasons: (value, path, person) => {
    if (!value?.claimed) return [];
    const invalid = unconfirmedConversion(value, person.birthYear);
    if (invalid >= 0) return [reasonAt(`${path}.convertedAbil[${invalid}]`, {
      code: 'CONVERTED_ABIL_UNCONFIRMED', cra: 'T1 line 25300, Income Tax Folio S4-F8-C1, paragraphs 1.5 to 1.9',
      message: `Check the original loss year and unused balance with the CRA. BrightTax covers only confirmed conversions from ${firstYear} to ${lastYear}. For a loss from ${firstYear} onward, the first eligible year is the eleventh year after the loss. Enter 0.00 to continue without the claim.`,
    })];
    return value.meetsConditions ? [] : [reasonAt(path + '.meetsConditions', {
      code: 'NET_CAPITAL_LOSS_CONDITIONS', cra: 'T1 line 25300 and Form T691 line 67922',
      message: 'Check the loss type, dates, inclusion rate and any foreclosure or repossession with the CRA. BrightTax cannot apply these losses without confirmation. To continue without them, enter 0.00 as your claim on line 25300.',
    })];
  },
  warnings: () => [],
  feeds: () => [],
};
