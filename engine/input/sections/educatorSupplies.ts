// Eligible educator school supplies, T1 lines 46800 and 46900. Conditions: canada.ca "Lines 46800 and
// 46900", checked 2026-12-22.
// https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/lines-46800-46900-eligible-educator-school-supply-tax-credit.html
import type { Cents } from '../../money';
import { join, type Reader } from '../reader';
import type { Reason } from '../reason';
import { reasonAt, type Section } from '../section';

export type EducatorSuppliesInput = {
  readonly expenses: Cents; // the eligible total, before the maximum on line 46800
  readonly meetsConditions: boolean;
};

// The yes or no question behind meetsConditions.
export const EDUCATOR_CONDITIONS_QUESTION =
  'Answer yes only if all of this is true for the amount you entered. In 2025 you were employed in Canada as a teacher or an early childhood educator at an elementary or secondary school, or a regulated child care facility. You held a teaching certificate, licence, permit or diploma, or a certificate or diploma in early childhood education, that was valid and recognized in the province or territory where you worked. You paid for the supplies in 2025. You bought them for teaching or helping students learn, and they were consumed or used directly in your job. They are consumable supplies, or one of these: books, games or puzzles; containers; educational software; calculators; external data storage; web cams, microphones or headphones; multimedia projectors; wireless pointers; electronic educational toys; digital timers; speakers; video streaming devices; printers; or a laptop, desktop or tablet computer, only if your employer did not give you any of these computers to use outside the classroom. You were not entitled to be repaid or to get an allowance or other help for them, unless that help is in your income and you cannot deduct it. No one has deducted the cost from income or used it to claim any other tax deduction or tax credit. You did not go bankrupt in 2025.';

export const EDUCATOR_CONDITIONS_REASON: Reason = {
  code: 'EDUCATOR_CONDITIONS_NOT_MET', cra: 'T1 lines 46800 and 46900',
  message: 'The school supply credit needs every condition in the question. No estimate is shown. Enter only supplies that meet them all, or say that you have no claim.',
};

function read(reader: Reader, raw: unknown, path: string): EducatorSuppliesInput | null | undefined {
  if (raw === null) return null;
  if (raw === undefined) return reader.fail(path, 'This is required. Say that there are none if you have no school supply claim.');
  const obj = reader.object(raw, path, ['expenses', 'meetsConditions']);
  if (obj === undefined) return undefined;
  const expenses = reader.requiredMoney(obj, 'expenses', path);
  const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
  return expenses === undefined || meetsConditions === undefined ? undefined : { expenses, meetsConditions };
}

export const educatorSupplies: Section<EducatorSuppliesInput | null> = {
  none: null,
  read,
  reasons: (value, path) =>
    (value?.meetsConditions === false ? [reasonAt(join(path, 'meetsConditions'), EDUCATOR_CONDITIONS_REASON)] : []),
  warnings: () => [],
  feeds: () => [], // added calculations work out lines 46800 and 46900
};
