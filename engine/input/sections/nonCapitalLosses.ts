// T4002 chapter 5, CRA line 25200 and T691 E (25) row 41. See docs/non-capital-losses-2025.md.
import federal from '../../../data/2025/federal.json';
import { reasonAt, type Section } from '../section';
import { readLosses, type Losses } from './netCapitalLosses';

const years = federal.values.nonCapitalLossCarryforwardYears.multiplier;
const cutoff = federal.values.nonCapitalLossExtensionAfter.date.slice(0, 4);
export const expiry = `For losses from tax years ending after ${cutoff}, you can generally carry the unused amount forward up to ${years} years.`;

export const NON_CAPITAL_LOSS_QUESTIONS = {
  available: [
    'How much do you have in unused non-capital losses from before 2025?',
    '- Use your own balance from your latest CRA assessment, reassessment or My Account. Include unrestricted farm losses.',
    '- Leave out amounts already used, carried back or expired. Leave this section blank if you have no losses to enter.',
    '- ' + expiry,
    '- Check with the CRA if you are unsure of the balance or a loss is close to expiring.',
  ].join('\n'),
  claimed: [
    'How much do you choose to deduct on line 25200 for 2025?',
    '- You can use up to your available balance against any type of income. Use the oldest losses of each type first.',
    '- Enter 0.00 to save the losses. If unsure, check with the CRA before claiming them.',
  ].join('\n'),
  meetsConditions: [
    'Do the losses you want to claim meet all these conditions? Answer no if unsure.',
    '- If you claim 0.00, you can answer no and still get an estimate.',
    '- None are restricted farm losses, fishing losses or limited partnership losses.',
    '- None began as a business investment loss. Check your earlier return for a loss on shares of a small business corporation or money it owed you.',
    '- No part came from depreciation (capital cost allowance) or carrying charges such as interest on the following properties.',
    '  - A multiple-unit residential building or any rental or leasing property.',
    '  - A certified feature film or certified production.',
    '- No part came from resource expenditures or depletion allowances.',
  ].join('\n'),
};

export const nonCapitalLosses: Section<Losses | null> = {
  none: null,
  read: readLosses('The claim exceeds your unused non-capital losses. Check your CRA balance.'),
  reasons: (value, path) => value?.claimed && !value.meetsConditions
    ? [reasonAt(path + '.meetsConditions', {
      code: 'NON_CAPITAL_LOSS_CONDITIONS', cra: 'T1 line 25200 and Form T691 row 41',
      message: 'BrightTax cannot check special loss rules or adjust earlier depreciation, carrying charges, resource expenditures or depletion allowances for minimum tax. Check the original loss with the CRA or enter 0.00 to continue without this claim.',
    })] : [],
  warnings: () => [],
  feeds: () => [],
};
