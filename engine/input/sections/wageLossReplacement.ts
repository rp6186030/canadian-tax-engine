// CRA lines 10100 and 10130, IT-428 paragraphs 13 and 25. See docs/t4-amounts-2025.md.
import { minCents, ZERO, type Cents } from '../../money';
import type { Reader } from '../reader';
import { reasonAt, type Section } from '../section';
import type { TaxInput } from '../types';

type Plan = { payments: Cents; contributions: Cents; unusedContributions: Cents; meetsConditions: boolean };

// IT-428 paragraph 25, 1976 and 1977. Unused contributions reduce only this plan’s payments.
export const planReduction = (plan: Plan | null) => plan ? minCents(plan.payments, plan.unusedContributions) : ZERO;

export const WAGE_LOSS_QUESTION = [
  'Can you confirm all of these statements? Answer no if unsure.',
  '- My employer contributed to the plan. All my taxable wage-loss replacement payments came from this one plan.',
  '- I entered the payments included in box 14 of my 2025 T4 slips, before subtracting contributions.',
  '- I entered my total contributions to this plan from my employer’s or insurer’s records.',
  '- For unused contributions, I entered only the part I have never used on an earlier return. I entered zero if none remain.',
].join('\n');

export const wageLossReplacement: Section<Plan | null> = {
  none: null,
  read(reader, raw, path, otherYear) {
    if (raw === null) return null;
    const obj = reader.object(raw, path, ['payments', 'contributions', 'unusedContributions', 'meetsConditions']);
    if (!obj) return undefined;
    const payments = reader.requiredMoney(obj, 'payments', path);
    const contributions = reader.requiredMoney(obj, 'contributions', path);
    const unusedContributions = reader.requiredMoney(obj, 'unusedContributions', path);
    const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
    if (payments === undefined || contributions === undefined || unusedContributions === undefined || meetsConditions === undefined) return undefined;
    if (!otherYear && unusedContributions > contributions) return reader.fail(path + '.unusedContributions',
      'Unused contributions cannot exceed your total contributions to the plan.');
    if (!payments && !contributions) return null;
    if (!otherYear && !payments) return reader.fail(path + '.payments',
      'Enter the payments included in box 14. If you received none, leave the plan out and keep your records.');
    return { payments, contributions, unusedContributions, meetsConditions };
  },
  reasons: (plan, path) => !plan ? [] : !plan.meetsConditions ? [reasonAt(path + '.meetsConditions', {
    code: 'WAGE_LOSS_CONDITIONS', cra: 'T1 lines 10100 and 10130',
    message: 'Check your payments and contributions with your employer or insurer. BrightTax covers one wage-loss replacement plan with payments in box 14.',
  })] : [],
  warnings: (plan, path) => plan && plan.unusedContributions > plan.payments ? [{
    code: 'WAGE_LOSS_REMAINDER', field: path + '.unusedContributions',
    message: 'Your unused contributions cover all of this year’s plan payments. Keep the remaining contributions shown in the calculation for future payments from this plan.',
  }] : [],
  feeds: () => [],
};

export function checkPlan(reader: Reader, input: TaxInput) {
  const plan = input.wageLossReplacement;
  if (!plan || input.taxYear !== 2025) return;
  const pay = input.t4Slips.reduce((sum, slip) => sum + BigInt(slip.box14), 0n);
  if (BigInt(plan.payments) > pay) reader.fail('wageLossReplacement.payments',
    'Wage-loss payments cannot exceed the total in box 14 of your T4 slips.');
  if (input.medicalExpenses?.expenses && !input.medicalExpenses.wageLossPlanIncome) reader.fail('medicalExpenses.wageLossPlanIncome',
    'You entered wage-loss payments in box 14. Answer yes to the medical expense question or correct the plan entry.');
}
