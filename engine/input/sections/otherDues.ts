// T1 line 21200, CRA line 21200 page and Folio S2-F2-C1 (effective July 15, 2025).
// Sources and sentence-by-sentence comparison: docs/other-dues-2025.md. Checked 2026-12-23.
import { ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import type { Reason } from '../reason';
import { reasonAt, type Section } from '../section';

export type OtherDuesInput = { readonly amount: Cents; readonly meetsConditions: boolean };

export const OTHER_DUES_AMOUNT_QUESTION =
  'What eligible dues did you pay in 2025 that are not in box 44 of any T4 you entered? Include the GST/HST already included on your receipts. Enter zero if you have no other eligible dues.';

export const OTHER_DUES_CONDITIONS_QUESTION = [
  'Does your claim meet these conditions? Answer yes only if all applicable conditions are met. If you are unsure, answer no and check with the CRA or the organization that issued your receipt.',
  '- The amount relates to your employment and is reasonable in the circumstances.',
  '- You paid it in 2025, or it was paid for you in 2025 and reported as your income.',
  '- You were not reimbursed and are not entitled to reimbursement for the dues.',
  '- It includes only the following eligible amounts:',
  '  - Annual dues needed to maintain membership in a trade union or an association of public servants. The association\'s main purpose must be to improve its members\' employment or working conditions. This also includes dues withheld under a collective agreement even if you are not a member.',
  '  - Professional board dues required by provincial or territorial law.',
  '  - Annual professional membership dues or professional or malpractice liability insurance needed to maintain a professional status recognized by law.',
  '  - Dues to a parity or advisory committee, or a similar body, required by provincial or territorial law.',
  '- Membership dues exclude initiation fees, licences, special assessments, and charges outside the organization\'s ordinary operating costs.',
  '- They exclude pension, annuity and other insurance or benefit-plan charges. Professional or malpractice liability insurance needed to maintain a professional status recognized by law is allowed.',
  '- Professional membership dues exclude examination fees, tuition, training, student dues before becoming a member, criminal record checks, Canadian Forces mess dues, and voluntary off-duty firearm practice fees.',
  '- You have receipts and have not included any amount already entered in T4 box 44 or claimed twice. Keep the receipts in case the CRA asks for them.',
].join('\n');

export const OTHER_DUES_CONDITIONS_REASON: Reason = {
  code: 'OTHER_DUES_CONDITIONS_NOT_MET', cra: 'T1 line 21200',
  message: 'The dues claim needs the applicable conditions in the question. No estimate is shown. Check the eligible amount and conditions with the CRA or the organization that issued your receipt, or say that you have no claim.',
};

function read(reader: Reader, raw: unknown, path: string): OtherDuesInput | null | undefined {
  if (raw === null) return null;
  if (raw === undefined) return reader.fail(path, 'This is required. Say that there are none if you have no dues outside your T4 slips.');
  const obj = reader.object(raw, path, ['amount', 'meetsConditions']);
  if (obj === undefined) return undefined;
  const amount = reader.requiredMoney(obj, 'amount', path);
  const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
  return amount === undefined || meetsConditions === undefined ? undefined : { amount, meetsConditions };
}

export const otherDues: Section<OtherDuesInput | null> = {
  none: null,
  read,
  reasons: (value, path) => value !== null && value.amount > ZERO && !value.meetsConditions
    ? [reasonAt(join(path, 'meetsConditions'), OTHER_DUES_CONDITIONS_REASON)] : [],
  warnings: () => [],
  feeds: (value, path) => value === null || value.amount === ZERO ? []
    : [{ line: '21200', input: join(path, 'amount'), amount: value.amount }],
};
