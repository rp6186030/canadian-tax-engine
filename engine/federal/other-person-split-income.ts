// T1206 E (25) pages 4–5. See docs/infirm-adults-2025.md.
// Wait for Step 6 so a zero claim, including a rounded zero, never stops the estimate.
import type { Draft, MainForm } from '../draft';
import { QUESTIONS } from '../input/scope';
import { reasonAt } from '../input/section';
import type { SupportedTaxInput } from '../input/types';

export function otherPersonSplitIncomeReason(input: SupportedTaxInput, draft: Draft) {
  if (!input.questions.otherPersonSplitIncome) return;
  const positive = (form: MainForm, ...lines: string[]) => lines.some(line => (draft.find(form, line)?.amount ?? 0) > 0);
  const net = positive('T1', '30300', '30400', '30425', '30450') || positive('SK428', '58120', '58160', '58200', '58400')
    || (input.partner && positive('T1', '45200'))
    || (input.canadaWorkersBenefit?.partner?.isEligibleSpouse && positive('T1', '45300'));
  const transfer = positive('T1', '31800', '32600') || positive('SK428', '58480', '58640');
  if (!net && !transfer) return;

  const question = QUESTIONS.otherPersonSplitIncome;
  const message = [
    net && question.message,
    transfer && 'Form T1206 adjusts the taxable income used for a transfer. BrightTax cannot estimate the transfer using line 26000 alone.',
  ].filter(Boolean).join(' ');
  return reasonAt('questions.otherPersonSplitIncome', { ...question, message });
}
