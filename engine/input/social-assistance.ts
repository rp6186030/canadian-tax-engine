// T5007 E (25) page 2 and CRA line 14500, checked 2026-12-26. See docs/ei-social-benefits-2025.md.
import { ZERO, type Cents } from '../money';
import type { Reader } from './reader';
import type { TaxInput, UnsupportedReason } from './types';

export const SOCIAL_ASSISTANCE_QUESTIONS = {
  own: 'For each of your T5007 slips with an amount in box 11, use the same order as your slips. Skip blank and zero boxes.',
  partner: 'Enter box 11 from each of your partner’s T5007 slips with an amount in that box. Leave out their box 10.',
  exempt: 'How much of this box qualifies for the CRA exemption for foster care or care of a disabled adult who lived with you? Leave blank if none. Never exclude care for a partner or a relative of either partner.',
  together: 'Of the rest of this box, how much was paid while you lived together as spouses or common-law partners? Enter 0.00 if none. Check payment records. Do not divide by months.',
  detailsConfirmed: [
    'Can you confirm all these points? Answer no if unsure.',
    '- I included every slip once and checked who was named and when the payments were made, including payments made directly to a landlord.',
    '- I included care for a spouse or common-law partner or a relative of either of us.',
    '- For any amount I left out, I checked the CRA exemption. The caregiver received the payment for an unrelated person under a program set up by law that normally tests means, needs or income. The person lived in the caregiver’s main home or the caregiver kept that home for them. No family allowance was payable for them for that period.',
  ].join('\n'),
  partnerComparison: 'Work out your partner’s line 23600 for all of 2025 leaving out social assistance (14500), child care expenses (21400) and social benefits repayment (23500). Enter that figure here, even if it is zero. Use both people’s agreed pension split. Check with the CRA if a student disability supports claim could change who reports the payments.',
  finalAmountsConfirmed: 'Have you entered your partner’s final line 23600 under Partner net income after placing the payments on both returns as shown? Check both returns again for child care, disability supports, benefit repayments and transfers. Answer no if unsure.',
};

type Portion = { readonly together: Cents; readonly exempt: Cents | null };
type PartnerSlip = Portion & { readonly box11: Cents };
export type SocialAssistance = {
  readonly own: readonly Portion[];
  readonly partner: readonly PartnerSlip[];
  readonly detailsConfirmed: boolean;
  readonly partnerComparison: Cents | null;
  readonly finalAmountsConfirmed: boolean;
};

const path = 'socialAssistance';
const cra = 'T5007 page 2 and CRA line 14500';

export function readSocialAssistance(reader: Reader, value: unknown): SocialAssistance | undefined {
  if (value === undefined || value === null) return undefined;
  const obj = reader.object(value, path, ['own', 'partner', 'detailsConfirmed', 'partnerComparison', 'finalAmountsConfirmed']);
  if (!obj) return undefined;
  const own: Portion[] = [];
  const partner: PartnerSlip[] = [];
  for (const key of ['own', 'partner'] as const) {
    const rows = reader.get(obj, key);
    const field = path + '.' + key;
    if (!Array.isArray(rows)) return reader.fail(field, 'Enter a list of payments. Use an empty list if none.');
    for (let i = 0; i < rows.length; i++) {
      const at = `${field}[${i}]`;
      const row = reader.object(Object.hasOwn(rows, i) ? rows[i] : undefined, at,
        key === 'own' ? ['together', 'exempt'] : ['box11', 'together', 'exempt']);
      if (!row) continue;
      const together = reader.requiredMoney(row, 'together', at);
      const exempt = reader.optionalMoney(row, 'exempt', at);
      if (together === undefined || exempt === undefined) continue;
      if (key === 'own') own.push({ together, exempt });
      else {
        const box11 = reader.requiredMoney(row, 'box11', at);
        if (box11 === ZERO) reader.fail(at + '.box11', 'Only include slips with a positive amount in box 11.');
        if (box11) partner.push({ box11, together, exempt });
      }
    }
  }
  const detailsConfirmed = reader.boolean(obj, 'detailsConfirmed', path);
  const partnerComparison = reader.optionalMoney(obj, 'partnerComparison', path);
  const finalAmountsConfirmed = reader.get(obj, 'finalAmountsConfirmed') === undefined ? false
    : reader.boolean(obj, 'finalAmountsConfirmed', path);
  if (detailsConfirmed === undefined || partnerComparison === undefined || finalAmountsConfirmed === undefined) return undefined;
  return { own, partner, detailsConfirmed, partnerComparison, finalAmountsConfirmed };
}

export function hasSharedPayments(details: SocialAssistance) {
  return details.own.some(row => row.together) || details.partner.some(row => row.together);
}

export function checkSocialAssistance(reader: Reader, input: TaxInput) {
  const details = input.socialAssistance;
  if (!details || input.taxYear !== 2025 || input.statusChangedIn2025) return;
  const own = input.t5007Slips.filter(s => s.box11);
  if (own.length !== details.own.length || !own.length && !details.partner.length) {
    return reader.fail(path + '.own', 'Enter each positive box 11 once. Match your own slips in order and list your partner’s separately.');
  }
  const shared = hasSharedPayments(details);
  if (!input.partner && (details.partner.length || shared || details.partnerComparison !== null || input.questions.partnerSocialAssistance)) {
    return reader.fail(path, 'Check your marital status and who received the payments. A shared payment needs a spouse or common-law partner.');
  }
  if (shared && !input.questions.partnerSocialAssistance) {
    reader.fail('questions.partnerSocialAssistance', 'Answer yes for payments received while living together as partners.');
  }
  if (input.questions.partnerSocialAssistance && !shared && ![...details.own, ...details.partner].some(s => s.exempt)) {
    reader.fail(path, 'Check the part paid while living together. If neither of you received payments then, correct the answer about social assistance.');
  }
  function check(row: Portion, box11: Cents, field: string) {
    if ((row.exempt ?? ZERO) > box11 - row.together) reader.fail(field + '.together',
      'The amount paid while living together and the exempt amount cannot add up to more than box 11.');
  }
  let index = 0;
  for (const [i, slip] of input.t5007Slips.entries()) {
    if (!slip.box11) continue;
    const row = details.own[index]!;
    check(row, slip.box11, `${path}.own[${index++}]`);
    if ((row.together || row.exempt) && !slip.box11NeedsReview) {
      reader.fail(`t5007Slips[${i}].box11NeedsReview`, 'Answer yes on this slip for payments received together or for someone else.');
    }
  }
  details.partner.forEach((row, i) => check(row, row.box11, `${path}.partner[${i}]`));
}

export function assistanceReasons(input: TaxInput, preview: boolean): UnsupportedReason[] {
  const details = input.socialAssistance;
  if (!details) return [];
  if (!details.detailsConfirmed) return [{ code: 'T5007_DETAILS', field: path + '.detailsConfirmed', cra,
    message: 'Check who is named on each T5007 and the dates and amounts with the payer. Ask the CRA about any care payment exemption before continuing.' }];
  if (preview) return [];
  if (hasSharedPayments(details) && details.partnerComparison === null) return [{
    code: 'T5007_COMPARISON', field: path + '.partnerComparison', cra, message: SOCIAL_ASSISTANCE_QUESTIONS.partnerComparison }];
  if (input.partner && !details.finalAmountsConfirmed) return [{
    code: 'T5007_FINAL_INCOME', field: path + '.finalAmountsConfirmed', cra,
    message: 'Finish both income calculations using the amounts shown for line 14500. Check your partner’s final line 23600 and any child care or transfer entries.' }];
  return [];
}
