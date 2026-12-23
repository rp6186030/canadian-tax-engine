// Disability amount for self, T1 line 31600 and SK428 line 58440. Conditions, checked 2026-12-23:
// 5000-D1 E (25) page 5, "Line 31600"; Form T2201 E (23); 5008-D E (25) page 2, "Line 58440";
// 5008-PC, "Line 58440"; canada.ca "Line 31600 – Disability amount for self"
// https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31600-disability-amount-self.html
// Guide RC4065, "Attendant care and care in a facility"
// https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4065/medical-expenses.html
// Medical expenses (T1 lines 33099 and 33199; SK428 lines 58689 and 58729) stay blocked, so the
// rule that limits attendant care claimed on this return together with the disability amount cannot
// apply yet. When medical expenses are built, that interaction must be enforced.
import { join, type Reader } from '../reader';
import type { Reason } from '../reason';
import { reasonAt, type Section } from '../section';

export type DisabilityAmountInput = {
  // Yes means CRA approved Form T2201 for 2025 and every other condition in the question is met.
  readonly meetsConditions: boolean;
};

const ADULT_AGE = 18;

// The yes or no question behind meetsConditions.
export const DISABILITY_CONDITIONS_QUESTION =
  'Answer yes only if all of this is true. You had a severe and prolonged impairment in physical or mental functions during 2025. The CRA approved your Form T2201, Disability Tax Credit Certificate, certified by a medical practitioner, and that approval covers 2025. If you were eligible for 2024 and still meet the eligibility requirements in 2025, you do not need a new Form T2201 unless your previous period of approval ended before 2025 or the CRA asked you to send one. Neither you nor anyone else is claiming medical expenses for you on line 33099 or 33199 under an option that does not allow the disability amount: fees paid for full-time care in a nursing home; a full-time attendant at home; salaries and wages for one full-time attendant outside a self-contained domestic establishment; or more than $10,000 in salaries and wages for attendant care given in Canada. A claim limited to salaries and wages for attendant care given in Canada, up to $10,000, does not rule out the disability amount, including the salary and wage part of full-time care at home or in a nursing home. A claim for salaries and wages for care or supervision in a group home in Canada (without the $10,000 limit), or for care, or training and care, at a school, institution, or other place (such as a detoxification clinic), also does not rule out the disability amount (see the chart in Guide RC4065, "Attendant care and care in a facility"). If another person claimed care expenses for you and you are unsure which option they used, answer no, and no estimate is shown.';

export const DISABILITY_CONDITIONS_REASON: Reason = {
  code: 'DISABILITY_CONDITIONS_NOT_MET',
  cra: 'T1 line 31600; SK428 line 58440; Form T2201',
  message: 'The disability amount needs CRA approval of Form T2201 for 2025 and every other condition in the question. No estimate is shown. Say that you have no disability amount claim if you do not meet them.',
};

export const DISABILITY_UNDER_18_REASON: Reason = {
  code: 'DISABILITY_UNDER_18',
  cra: 'T1 line 31600; 5000-D1 page 5; SK428 line 58440; 5008-D page 2',
  message: 'The disability amount for someone under 18 on December 31, 2025 is not covered yet, because the supplement needs child care and attendant care expenses claimed by you or another person.',
};

function read(reader: Reader, raw: unknown, path: string): DisabilityAmountInput | null | undefined {
  if (raw === null) return null;
  if (raw === undefined) return reader.fail(path, 'This is required. Say that there is none if you have no disability amount claim.');
  const obj = reader.object(raw, path, ['meetsConditions']);
  if (obj === undefined) return undefined;
  const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
  return meetsConditions === undefined ? undefined : { meetsConditions };
}

export const disabilityAmount: Section<DisabilityAmountInput | null> = {
  none: null,
  read,
  reasons: (value, path, person) => (value === null ? [] : [
    ...(!value.meetsConditions ? [reasonAt(join(path, 'meetsConditions'), DISABILITY_CONDITIONS_REASON)] : []),
    ...(person.taxYear - person.birthYear < ADULT_AGE ? [reasonAt(path, DISABILITY_UNDER_18_REASON)] : []),
  ]),
  // Schedule 6 (5000-S6 E (25)) page 1: someone approved for the DTC who worked may also qualify
  // for the Canada workers benefit disability supplement. check-input suppresses this reminder
  // only when that supplement is claimed.
  warnings: (value, path) => (value !== null && value.meetsConditions
    ? [{
      code: 'CWB_DISABILITY_SUPPLEMENT_CHECK',
      field: path,
      message: 'The Canada workers benefit disability supplement (Schedule 6, Step 3; T1 line 45300) is not included in this estimate. If you worked and your income was low, check Schedule 6, because you may get more money back than shown.',
    }]
    : []),
  feeds: () => [], // added calculations work out T1 line 31600 and SK428 line 58440
};
