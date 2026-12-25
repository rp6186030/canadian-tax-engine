// CRA line 10400 and Form CPT20. See docs/tips-2025.md (checked 2026-12-23).
import { ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import { reasonAt, type Section } from '../section';

type OtherEmploymentIncome = {
  readonly tips: Cents;
  readonly occasionalEarnings: Cents;
  readonly meetsConditions: boolean;
};

export const TIPS_CONDITIONS_QUESTION = [
  'Do all these statements apply to the amounts you entered? Answer no if any do not apply or you are unsure.',
  'Occasional earnings are payments such as a bonus or honorarium from employment that are not shown on a T4.',
  '- You received the amounts in 2025, even if you did the work earlier.',
  '- You earned them as an employee, not through self-employment.',
  '- The amounts are outside box 14 of all your T4 slips.',
  '- The amounts are not on a T4A you entered.',
  '- You earned them in Canada.',
  '- None of the amount is pay for emergency volunteer work.',
  '- You do not want to pay CPP on these amounts using Form CPT20.',
].join('\n');

const conditions = {
  code: 'TIPS_CONDITIONS_NOT_MET', cra: 'T1 line 10400; Form CPT20',
  message: 'These tips or occasional earnings need a check. Confirm when you received them, whether you earned them as an employee in Canada, whether they are already on a T4 or T4A, and whether you want to pay CPP on them.',
};

function read(reader: Reader, raw: unknown, path: string): OtherEmploymentIncome | null | undefined {
  if (raw === null) return null;
  if (raw === undefined) return reader.fail(path, 'This is required. Say that there are none if you have no tips or occasional earnings outside your T4 slips.');
  const obj = reader.object(raw, path, ['tips', 'occasionalEarnings', 'meetsConditions']);
  if (obj === undefined) return undefined;
  const tips = reader.requiredMoney(obj, 'tips', path);
  const occasionalEarnings = reader.requiredMoney(obj, 'occasionalEarnings', path);
  const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
  if (tips === undefined || occasionalEarnings === undefined || meetsConditions === undefined) return undefined;
  if (BigInt(tips) + BigInt(occasionalEarnings) > BigInt(Number.MAX_SAFE_INTEGER)) {
    return reader.fail(path, 'The tips and occasional earnings make a total too large to calculate safely. Check the amounts.');
  }
  return { tips, occasionalEarnings, meetsConditions };
}

export const otherEmploymentIncome: Section<OtherEmploymentIncome | null> = {
  none: null,
  read,
  reasons: (value, path) => value !== null && (value.tips > ZERO || value.occasionalEarnings > ZERO) && !value.meetsConditions
    ? [reasonAt(join(path, 'meetsConditions'), conditions)] : [],
  warnings: () => [],
  feeds: () => [],
};
