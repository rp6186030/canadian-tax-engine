// T4002 chapter 5, Applying your restricted farm losses from years before 2025.
import federal from '../../../data/2025/federal.json';
import { reasonAt, type Section } from '../section';
import { readLosses, type NonCapitalLosses } from './netCapitalLosses';
import { NON_CAPITAL_LOSS_QUESTIONS } from './nonCapitalLosses';

const firstYear = Number(federal.values.nonCapitalLossExtensionAfter.date.slice(0, 4)) + 1;
export const RESTRICTED_FARM_LOSS_QUESTIONS = {
  available: [
    'How much do you have in unused restricted farm losses from before 2025?',
    '- This is the part of a farm loss you could not deduct because farming was not your main source of income.',
    '- Use the balance the CRA shows after earlier claims, carrybacks and expired losses. Keep a record for each year.',
    '- Do not enter these losses in the ordinary non-capital loss section. If unsure, leave this blank and ask the CRA.',
  ].join('\n'),
  claimed: [
    'How much of your restricted farm losses do you want to deduct on line 25200?',
    '- Use the oldest first. You can claim up to your unused balance or your net farming income on line 14100, whichever is less.',
    '- Enter 0.00 if you have no farm profit, want to save the losses or are unsure.',
  ].join('\n'),
  meetsConditions: [
    'Can you confirm these points for the losses you want to claim? Answer no if unsure. You can answer no with a zero claim.',
    `- These are my unused restricted farm losses from ${firstYear} to 2024.`,
    '- I checked that they are still available and did not count them in any other claim.',
  ].join('\n'),
  rentalOrResource: NON_CAPITAL_LOSS_QUESTIONS.rentalOrResource,
};

export const restrictedFarmLosses: Section<NonCapitalLosses | null> = {
  none: null,
  read: readLosses('The claim exceeds your unused restricted farm losses. Check your CRA balance.', 'rentalOrResource'),
  reasons: (value, path) => value?.claimed && !value.meetsConditions
    ? [reasonAt(path + '.meetsConditions', {
      code: 'RESTRICTED_FARM_LOSS_CONDITIONS', cra: 'Guide T4002, Chapter 5 and T1 line 25200',
      message: 'Check your unused restricted farm losses with the CRA. Confirm the years and the balance or enter 0.00 to continue without this claim.',
    })] : [],
  warnings: () => [],
  feeds: () => [],
};
