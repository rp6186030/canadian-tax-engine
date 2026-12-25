// Volunteer firefighter, search and rescue and emergency medical first responder amounts, T1 lines
// 31220 and 31240 and SK428 lines 58315 to 58317. Only one can be claimed. Conditions, checked 2026-12-22:
// canada.ca "Lines 31220 and 31240"
// https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31220-volunteer-firefighters-amount-line-31240-search-rescue-volunteers-amount.html
// 5008-PC, "Line 58315, Line 58316 and Line 58317"
// https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html
import federal from '../../../data/2025/federal.json';
import { formatDollars, parseDollars } from '../../money';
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

// Bankruptcy is checked for every return by questions.bankruptcy.
const hours = federal.values.volunteerHours.multiplier;
const maximum = formatDollars(parseDollars(federal.values.volunteerExemptMaximum.amount));
const fireOrRescueQuestion = (role: string) => [
  'Can you confirm all of these statements? Answer no if unsure.',
  `- In 2025 you were ${role}.`,
  `- You did at least ${hours} hours of eligible volunteer firefighting or search and rescue work in 2025. You may add firefighting hours and search and rescue hours together.`,
  '- Count emergency calls and time on call, meetings held by the fire department or search and rescue organization, and required training for that work.',
  '- Leave out hours for an organization that also employed you for the same or similar duties.',
  '- If you counted search and rescue hours, check that your organization qualifies. Ask the organization if unsure.',
  '- An eligible search and rescue organization belongs to the Search and Rescue Volunteer Association of Canada, the Civil Air Search and Rescue Association or the Canadian Coast Guard Auxiliary. Recognition as a search and rescue organization by a provincial, municipal or public authority also qualifies.',
].join('\n');

export const VOLUNTEER_HOURS_QUESTIONS: Readonly<Record<VolunteerClaim, string>> = {
  firefighter: fireOrRescueQuestion('a volunteer firefighter'),
  searchAndRescue: fireOrRescueQuestion('a search and rescue volunteer'),
  medicalFirstResponder: [
    'Can you confirm all of these statements? Answer no if unsure.',
    '- You cannot claim the volunteer firefighters’ amount or the search and rescue volunteers’ amount.',
    `- In 2025 you did at least ${hours} hours of eligible volunteer emergency medical first responder service for the provincial health authority.`,
    '- Count medical first responder and related emergency calls, time on call, meetings held by that authority and required training for that service.',
  ].join('\n'),
};

export const VOLUNTEER_EXEMPT_PAY_QUESTION = [
  'Do any of your T4 entries have an amount in box 87? Answer no if you volunteered without pay or moved all of it to box 14. If unsure, check with your employer.',
  `- Copy box 87 as printed unless the T4 help says to move it. If the total for one employer exceeds ${maximum}, check with that employer. If a slip shows only exempt pay, enter 0.00 in box 14.`,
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
  message: `The volunteer amount needs at least ${hours} eligible hours and the other conditions shown. Leave the claim blank if you do not qualify.`,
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
