// T4002 chapter 5, CRA line 25200 and T691 E (25) row 41. See docs/non-capital-losses-2025.md.
import federal from '../../../data/2025/federal.json';
import { reasonAt, type Section } from '../section';
import { readLosses, type NonCapitalLosses } from './netCapitalLosses';

const years = federal.values.nonCapitalLossCarryforwardYears.multiplier;
const cutoff = federal.values.nonCapitalLossExtensionAfter.date.slice(0, 4);
export const expiry = `For losses from tax years ending after ${cutoff}, you can generally carry the unused amount forward up to ${years} years.`;

export const NON_CAPITAL_LOSS_QUESTIONS = {
  available: [
    'How much do you have in unused non-capital losses from before 2025?',
    '- This is usually a loss from your own business, farm, rental property or job that was more than your other income that year.',
    '- Leave out losses from selling investments such as shares or crypto-assets. Net capital losses go in the line 25300 section.',
    '- Leave out restricted farm losses. Enter the ordinary non-capital loss balance from your latest CRA assessment, reassessment or My Account, without amounts already used, carried back or expired.',
    '- ' + expiry + ' Check with the CRA if a loss is close to expiring.',
    '- Leave this section blank if you have no such losses. If unsure of the balance, leave it blank for now and ask the CRA. Your estimate will not include the loss until you enter it.',
  ].join('\n'),
  claimed: [
    'How much do you choose to deduct on line 25200 for 2025?',
    '- You can use up to your available balance against any type of income. Use the oldest losses of each type first.',
    '- Enter 0.00 to save the losses. If unsure, check with the CRA before claiming them.',
  ].join('\n'),
  meetsConditions: [
    'Do the losses you want to claim meet all these conditions? Answer no if unsure.',
    '- If you claim 0.00, you can answer no and still get an estimate.',
    '- None are net capital losses, limited partnership losses or fishing losses.',
    '- None are restricted farm losses. Enter those in the separate restricted farm loss section.',
    '- None began as a business investment loss. Check your earlier return for a loss on shares of a small business corporation or money it owed you.',
  ].join('\n'),
  rentalOrResource: [
    'Did any part of the losses you want to claim come from one of these? Leave this blank if unsure.',
    '- Depreciation (capital cost allowance) or carrying charges, such as mortgage interest, on a rental or leasing property or a multiple-unit residential building.',
    '- Depreciation or carrying charges on a certified feature film or certified production.',
    '- Resource expenditures or depletion allowances.',
    '- Answer no if the only depreciation was on ordinary business equipment, such as a tractor, a laptop or shop fixtures you used yourself.',
  ].join('\n'),
};

export const nonCapitalLosses: Section<NonCapitalLosses | null> = {
  none: null,
  read: readLosses('The claim exceeds your unused non-capital losses. Check your CRA balance.', 'rentalOrResource'),
  reasons: (value, path) => value?.claimed && !value.meetsConditions
    ? [reasonAt(path + '.meetsConditions', {
      code: 'NON_CAPITAL_LOSS_CONDITIONS', cra: 'T1 line 25200',
      message: 'Enter ordinary business, property, employment and farm losses here. Enter restricted farm losses separately on line 25200. Net capital losses go in the line 25300 section. Check the type of loss with the CRA, or enter 0.00 to continue without this claim.',
    })] : [],
  warnings: () => [],
  feeds: () => [],
};
