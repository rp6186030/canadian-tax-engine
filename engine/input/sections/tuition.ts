// 5000-S11 E (25), both pages; 5008-S11 E (25), page 1. Checked 2026-12-23.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s11/5000-s11-25e.pdf
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s11/5008-s11-25e.pdf
// CRA "Line 45350", tax year 2025, checked 2026-12-23:
// https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45350-canada-training-credit.html
import { ZERO, type Cents } from '../../money';
import { join } from '../reader';
import type { Reason } from '../reason';
import { reasonAt, type Section } from '../section';

const AMOUNTS = ['canadianFees', 'foreignFees', 'unusedFederal', 'unusedSaskatchewan',
  'trainingCreditLimit', 'trainingCreditClaimed', 'transferredOut'] as const;
type Amounts = { readonly [K in typeof AMOUNTS[number]]: Cents };
export type TuitionInput = Amounts & {
  readonly monthsPartTime: number;
  readonly monthsFullTime: number;
  readonly disabilityOrImpairment: boolean;
  readonly livedInSaskatchewanAtEndOf2024: boolean;
};

export const TUITION_QUESTION =
  'Were eligible tuition fees for your own studies paid for 2025, or do you have unused tuition amounts from earlier years? Include them even if you do not want to claim anything. Use your T2202, TL11A, TL11C or other official tuition tax receipts and your 2024 notice of assessment or reassessment. Say none only if you have no tuition or unused amounts.';
export const TUITION_AMOUNT_QUESTIONS = {
  canadianFees: 'What eligible tuition fees were paid to Canadian educational institutions for your own studies for 2025? Enter only fees supported by your tuition certificate or official receipt. Count only institutions where your eligible fees were more than $100. Enter zero if none.',
  foreignFees: 'What eligible tuition fees were paid to foreign educational institutions for your own studies for 2025? Enter only eligible fees supported by your TL11A, TL11C or other official tuition tax receipt. Enter zero if none.',
  unusedFederal: 'What unused federal tuition amount is on your 2024 notice of assessment or reassessment? Include unused education and textbook amounts from before 2017 that are included in that amount. Enter zero if none. The amount needed this year must be used first.',
  unusedSaskatchewan: 'What unused Saskatchewan tuition and education amount is on your 2024 notice of assessment or reassessment? Enter zero if none. Current-year fees do not create a new Saskatchewan tuition amount.',
  trainingCreditLimit: 'What Canada training credit limit for 2025 is on your latest notice of assessment or reassessment? Enter zero if none.',
  trainingCreditClaimed: 'How much Canada training credit do you choose to claim for 2025? Enter zero if none. Claim only if you file a return, lived in Canada throughout 2025, were at least 26 and under 66 at year-end, and have a positive 2025 Canada training credit limit. The fees must otherwise qualify for the tuition credit and be for courses taken in 2025 at a Canadian university, college or other institution providing post-secondary courses, or a Canadian occupational-skills institution certified by the Minister of Employment and Social Development. Eligible occupational, trade or professional examination fees also qualify. Include the eligible fees in canadianFees. Foreign fees do not qualify. The maximum is the lesser of half the eligible Canadian fees and your credit limit.',
  transferredOut: 'How much unused current-year federal tuition are you transferring to one designated parent or grandparent? Enter zero if none. Complete the transfer authorization on your tuition certificate. You cannot transfer unused amounts from earlier years. Your maximum is $5,000 or your current-year amount, whichever is less, minus the current-year amount you must use yourself. Spouses and common-law partners are not covered by this engine.',
} as const;
export const TUITION_ENROLMENT_QUESTIONS = {
  monthsPartTime: 'How many months were you enrolled part time in 2025? Use box 24 of your T2202 or column B of your TL11A or TL11C. Enter a whole number from 0 to 12.',
  monthsFullTime: 'How many months were you enrolled full time in 2025? Use box 25 of your T2202 or column C of your TL11A or TL11C. Enter a whole number from 0 to 12.',
  disabilityOrImpairment: 'Were you eligible for the disability tax credit in 2025, or did a medical practitioner certify that a mental or physical impairment meant you could not reasonably be expected to enrol full time? This records Schedule 11 enrolment information; claiming the disability amount is a separate question.',
  livedInSaskatchewanAtEndOf2024: 'Did you live in Saskatchewan on December 31, 2024? If not, Schedule SK(S11) needs your unused federal amounts from 2016 and claims made from 2017 through 2024. This engine cannot work out that amount yet.',
} as const;

export const TUITION_PREVIOUS_PROVINCE_REASON: Reason = {
  code: 'TUITION_PREVIOUS_PROVINCE', cra: 'Schedule SK(S11) line 1, note',
  message: 'Your Saskatchewan tuition carryforward needs the special calculation for someone who lived outside Saskatchewan at the end of 2024. The required 2016 amounts and later claims are not covered, so no estimate is shown.',
};
export const TRAINING_CREDIT_AGE_REASON: Reason = {
  code: 'TRAINING_CREDIT_AGE', cra: 'T1 line 45350',
  message: 'The Canada training credit requires you to be at least 26 and under 66 at the end of 2025. No estimate is shown. Enter zero for the training credit if you are not eligible.',
};

export const tuition: Section<TuitionInput | null> = {
  none: null,
  read: (reader, raw, path) => {
    if (raw === null) return null;
    const obj = reader.object(raw, path, [...AMOUNTS, ...Object.keys(TUITION_ENROLMENT_QUESTIONS)]);
    if (obj === undefined) return undefined;
    const amounts = AMOUNTS.map(key => [key, reader.requiredMoney(obj, key, path)] as const);
    const monthsPartTime = reader.integer(obj, 'monthsPartTime', 0, 12, 'Enter a whole number of months from 0 to 12.', path);
    const monthsFullTime = reader.integer(obj, 'monthsFullTime', 0, 12, 'Enter a whole number of months from 0 to 12.', path);
    const disabilityOrImpairment = reader.boolean(obj, 'disabilityOrImpairment', path);
    const livedInSaskatchewanAtEndOf2024 = reader.boolean(obj, 'livedInSaskatchewanAtEndOf2024', path);
    if (amounts.some(([, amount]) => amount === undefined) || monthsPartTime === undefined || monthsFullTime === undefined
      || disabilityOrImpairment === undefined || livedInSaskatchewanAtEndOf2024 === undefined) return undefined;
    return { ...Object.fromEntries(amounts) as Amounts, monthsPartTime, monthsFullTime,
      disabilityOrImpairment, livedInSaskatchewanAtEndOf2024 };
  },
  reasons: (value, path, person) => {
    if (value === null) return [];
    const age = person.taxYear - person.birthYear;
    return [
      ...(!value.livedInSaskatchewanAtEndOf2024 ? [reasonAt(join(path, 'livedInSaskatchewanAtEndOf2024'), TUITION_PREVIOUS_PROVINCE_REASON)] : []),
      ...(value.trainingCreditClaimed > ZERO && (age < 26 || age >= 66)
        ? [reasonAt(join(path, 'trainingCreditClaimed'), TRAINING_CREDIT_AGE_REASON)] : []),
    ];
  },
  warnings: () => [],
  feeds: () => [],
};
