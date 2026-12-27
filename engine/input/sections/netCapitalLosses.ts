// T4037 (2025) chapter 5 and T691 E (25) row 42. See docs/other-year-losses-2025.md.
import federal from '../../../data/2025/federal.json';
import { ZERO, type Cents } from '../../money';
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
    'Do the losses you are using for this claim meet these conditions? Apply your oldest losses first. Answer No if any part of the amount you are claiming needs a different rate, a special calculation, or comes from a type BrightTax cannot use.',
    '- Later losses you are not using stay available under their own rules. Answer No if unsure or if you have no losses.',
    '- If you claim 0.00, answering no does not stop your estimate.',
    `- Losses from 2001 to 2024 meet the ${rate} inclusion rate test.`,
    `- For a loss from 2000, confirm the ${rate} rate on your 2000 notice of assessment or latest reassessment.`,
    `- Answer no if you are using any losses from 1988 to 1999. The rate was not ${rate} in those years.`,
    `- For earlier losses, confirm the rate was ${rate}. Answer no for any loss or sale agreement before ${cutoff}.`,
    '- These are ordinary net capital losses. They exclude listed personal property, business investment, farm, limited partnership and non-capital losses.',
    '- None came from a mortgage foreclosure or conditional sale repossession.',
  ].join('\n'),
};

export type Losses = { readonly available: Cents; readonly claimed: Cents; readonly meetsConditions: boolean };

export type NonCapitalLosses = Losses & { readonly rentalOrResource?: boolean | null };

export function readLosses(excess: string, extra?: 'rentalOrResource'): Section<NonCapitalLosses | null>['read'] {
  return (reader, raw, path, otherYear) => {
    if (raw === undefined || raw === null) return null;
    const keys = ['available', 'claimed', 'meetsConditions'];
    if (extra) keys.push(extra);
    const obj = reader.object(raw, path, keys);
    if (!obj) return undefined;
    const available = reader.requiredMoney(obj, 'available', path);
    const claimed = reader.requiredMoney(obj, 'claimed', path);
    const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
    if (available === undefined || claimed === undefined || meetsConditions === undefined) return undefined;
    if (!otherYear && claimed > available) return reader.fail(path + '.claimed', excess);
    const loss = { available, claimed, meetsConditions };
    if (!extra) return loss;
    const answer = reader.get(obj, extra);
    if (answer === undefined || answer === null) return { ...loss, rentalOrResource: null };
    const rentalOrResource = reader.boolean(obj, extra, path);
    return rentalOrResource === undefined ? undefined : { ...loss, rentalOrResource };
  };
}

export const netCapitalLosses: Section<Losses | null> = {
  none: null,
  read: readLosses('The claim exceeds your unused net capital losses. Check your CRA balance.'),
  reasons: (value, path) => value && value.claimed > ZERO && !value.meetsConditions
    ? [reasonAt(path + '.meetsConditions', {
      code: 'NET_CAPITAL_LOSS_CONDITIONS', cra: 'T1 line 25300 and Form T691 line 67922',
      message: 'Check the loss type, dates, inclusion rate and any foreclosure or repossession with the CRA. BrightTax cannot apply these losses without confirmation. To continue without them, enter 0.00 as your claim on line 25300.',
    })] : [],
  warnings: () => [],
  feeds: () => [],
};
