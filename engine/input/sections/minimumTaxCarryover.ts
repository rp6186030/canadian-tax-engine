// T691 E (25) Part 8, lines 1, 12 and 16. See docs/minimum-tax-2025.md.
import { reasonAt, type Section } from '../section';
import type { Cents } from '../../money';

export const minimumTaxQuestions = {
  available: [
    'How much unused alternative minimum tax do you have from 2018 to 2024?',
    '- Check your latest CRA notice of assessment or reassessment.',
    '- Leave this section blank if you did not pay alternative minimum tax for any of those years or have none left. If you paid it and cannot confirm the balance, answer yes to the minimum tax exceptions question.',
  ].join('\n'),
  from2018: [
    'How much of that balance is from 2018?',
    '- Enter 0.00 if none is from 2018. Check with the CRA if you are unsure.',
    '- BrightTax uses the 2018 balance first because it expires after 2025. This is a choice.',
  ].join('\n'),
  claimed: [
    'How much do you want to use in 2025?',
    '- You can claim up to your balance or Part 8 line 11 of Form T691, whichever is less.',
    '- Enter 0.00 if you owe minimum tax this year or want to save the balance. If unsure, try 0.00 to see your limit.',
  ].join('\n'),
  meetsConditions: 'Have you confirmed both your unused balance and how much is from 2018? Answer no if unsure.',
  minimumTaxCarryingCharges: [
    'How much of your rental expenses was interest or other carrying charges for Form T691?',
    '- Enter only your share for all your rentals after taking out personal use.',
    '- Include qualifying charges in lines 8710, 9270 and 9945 of Form T776. Count each charge once.',
    '- Include interest and financing costs you deducted this year, such as the deductible part of a mortgage processing fee.',
    '- Leave out routine bank account fees, loan principal and depreciation (CCA).',
    '- Enter 0.00 if none apply. If unsure, leave this blank and check Part 1, line 5 with the CRA.',
  ].join('\n'),
};

type Carryover = { available: Cents; from2018: Cents; claimed: Cents; meetsConditions: boolean };

export const minimumTaxCarryover: Section<Carryover | null> = {
  none: null,
  read(reader, raw, path, otherYear) {
    if (raw === null) return null;
    const obj = reader.object(raw, path, ['available', 'from2018', 'claimed', 'meetsConditions']);
    if (!obj) return undefined;
    const available = reader.requiredMoney(obj, 'available', path);
    const from2018 = reader.requiredMoney(obj, 'from2018', path);
    const claimed = reader.requiredMoney(obj, 'claimed', path);
    const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
    if (available === undefined || from2018 === undefined || claimed === undefined || meetsConditions === undefined) return undefined;
    if (!otherYear && from2018 > available) return reader.fail(path + '.from2018', 'The part from 2018 cannot exceed your unused balance.');
    if (!otherYear && claimed > available) return reader.fail(path + '.claimed', 'Your claim cannot exceed the unused balance on your latest CRA assessment or reassessment.');
    return available || claimed || from2018 ? { available, from2018, claimed, meetsConditions } : null;
  },
  reasons: (entry, path) => entry && !entry.meetsConditions ? [reasonAt(path + '.meetsConditions', {
    code: 'MINIMUM_TAX_BALANCE', cra: 'Form T691 Part 8, lines 1 and 16',
    message: 'Check your unused minimum tax balance and the part from 2018 with the CRA before using this estimate.',
  })] : [],
  warnings: () => [],
  feeds: () => [],
};
