// Volunteer firefighter, search and rescue and emergency medical first responder amounts, T1 lines
// 31220 and 31240 and SK428 lines 58315 to 58317. Only one can be claimed. Conditions, checked 2026-12-22:
// canada.ca "Lines 31220 and 31240"
// https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31220-volunteer-firefighters-amount-line-31240-search-rescue-volunteers-amount.html
// 5008-PC, "Line 58315, Line 58316 and Line 58317"
// https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html
import type { TaxInput } from '../types';
import { join, type Reader } from '../reader';
import type { Reason } from '../reason';
import { reasonAt, type Section } from '../section';

export const VOLUNTEER_CLAIMS = ['firefighter', 'searchAndRescue', 'medicalFirstResponder'] as const;
export type VolunteerClaim = (typeof VOLUNTEER_CLAIMS)[number];

export type VolunteerInput = {
  readonly claim: VolunteerClaim;
  // Yes means every condition in the question for this claim is met.
  readonly had200EligibleHours: boolean;
  readonly receivedExemptPay: boolean;
};

const fireOrRescueQuestion = (role: string): string =>
  `Answer yes only if all of this is true. In 2025 you were ${role}. You did at least 200 hours of eligible volunteer firefighting or search and rescue services in 2025. Eligible services are: responding to and being on call for firefighting, search and rescue and related emergency calls; attending meetings held by the fire department or search and rescue organization; and required training. You may add firefighting hours and search and rescue hours together. Do not count hours for an organization that also employed you to do the same or similar work for pay. A search and rescue organization must be a member of the Search and Rescue Volunteer Association of Canada, the Civil Air Search and Rescue Association or the Canadian Coast Guard Auxiliary, or be recognized by a provincial, municipal or public authority. You did not go bankrupt in 2025.`;

// The yes or no question behind had200EligibleHours, for each claim.
export const VOLUNTEER_HOURS_QUESTIONS: Readonly<Record<VolunteerClaim, string>> = {
  firefighter: fireOrRescueQuestion('a volunteer firefighter'),
  searchAndRescue: fireOrRescueQuestion('a search and rescue volunteer'),
  medicalFirstResponder:
    'Answer yes only if all of this is true. You cannot claim the volunteer firefighters\' amount or the search and rescue volunteers\' amount. In 2025 you did at least 200 hours of eligible volunteer emergency medical first responder service. You provided that service to the provincial health authority. It was responding to and being on call for medical first responder and related emergency calls, attending meetings held by the provincial health authority, and required training. You did not go bankrupt in 2025.',
};
// The yes or no question behind receivedExemptPay.
export const VOLUNTEER_EXEMPT_PAY_QUESTION = [
  'Do any of your T4 slips show an amount in box 87? Answer no if you volunteered without pay. If unsure, check with your employer.',
  '- Enter one T4 per employer. If it shows only exempt pay, enter 0.00 in box 14.',
  '- To keep the exemption, leave the federal volunteer credit blank. This includes volunteers with too few hours.',
  '- If you claim the firefighter or search and rescue amount, all box 87 pay becomes taxable. Saskatchewan follows your federal choice.',
  '- The Saskatchewan emergency medical first responder amount can go with the exemption.',
].join('\n');

export const claimsVolunteerCredit = (input: TaxInput) =>
  input.volunteer?.claim === 'firefighter' || input.volunteer?.claim === 'searchAndRescue';

export function checkVolunteer(reader: Reader, input: TaxInput) {
  if (input.taxYear === 2025 && input.volunteer && !input.volunteer.receivedExemptPay && input.t4Slips.some(s => s.box87)) {
    reader.fail('volunteer.receivedExemptPay', 'A T4 shows box 87. Answer yes or correct the slip.');
  }
}

export const VOLUNTEER_HOURS_REASON: Reason = {
  code: 'VOLUNTEER_CONDITIONS_NOT_MET', cra: 'T1 lines 31220 and 31240; SK428 lines 58315 to 58317',
  message: 'The volunteer amount needs at least 200 eligible hours and every other condition in the question. No estimate is shown. Say that you have no volunteer claim if you do not meet them.',
};
export const VOLUNTEER_EXEMPT_PAY_REASON: Reason = {
  code: 'VOLUNTEER_EXEMPT_PAY', cra: 'T1 line 10105; T4 box 87',
  message: 'Enter the T4 showing box 87 or check with your employer before claiming the volunteer amount.',
};

const KEYS = ['claim', 'had200EligibleHours', 'receivedExemptPay'];

function read(reader: Reader, raw: unknown, path: string): VolunteerInput | null | undefined {
  if (raw === null) return null;
  if (raw === undefined) return reader.fail(path, 'This is required. Say that there is none if you have no volunteer claim.');
  const obj = reader.object(raw, path, KEYS);
  if (obj === undefined) return undefined;
  const claim = reader.choice(obj, 'claim', path, VOLUNTEER_CLAIMS);
  const had200EligibleHours = reader.boolean(obj, 'had200EligibleHours', path);
  const receivedExemptPay = reader.boolean(obj, 'receivedExemptPay', path);
  if (claim === undefined || had200EligibleHours === undefined || receivedExemptPay === undefined) return undefined;
  return { claim, had200EligibleHours, receivedExemptPay };
}

export const volunteer: Section<VolunteerInput | null> = {
  none: null,
  read,
  reasons: (value, path) => [
    ...(value?.had200EligibleHours === false ? [reasonAt(join(path, 'had200EligibleHours'), VOLUNTEER_HOURS_REASON)] : []),
  ],
  warnings: () => [],
  feeds: () => [], // added calculations work out the lines
};
