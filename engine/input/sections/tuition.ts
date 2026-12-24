// 5000-S11 E (25), both pages; 5008-S11 E (25), page 1. Checked 2026-12-23.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s11/5000-s11-25e.pdf
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s11/5008-s11-25e.pdf
// CRA "Line 45350", tax year 2025, checked 2026-12-23:
// https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45350-canada-training-credit.html
// Eligibility: CRA Folio S1-F2-C2, effective 2021-05-03, paragraphs 2.3-2.11, 2.17-2.20,
// 2.30-2.45 and 2.62-2.68, checked 2026-12-23. Its historical tax-rate examples are not used.
// https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-2-students/income-tax-folio-s1-f2-c2-tuition-tax-credit.html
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
  'First answer the question about where you lived on December 31, 2024, even if you have nothing to enter. Were tuition or occupational, trade or professional examination fees paid for your own studies or exams taken in 2025, or do you have unused tuition, education or textbook amounts from earlier years? Include them even if you do not want to claim anything. Use your tuition certificates or official tax receipts and your 2024 notice of assessment or reassessment. Say none only if you have no fees or unused amounts and have answered the residence question. If you cannot confirm that a fee qualifies, answer yes to the separate question about unresolved tuition eligibility; no estimate will be shown.';
export const TUITION_AMOUNT_QUESTIONS = {
  canadianFees: [
    'What Canadian tuition and examination fees qualify for 2025? For each institution, add eligible tuition and qualifying exam fees together. Count only institutions where that combined total was more than $100. Enter zero if none.',
    'Courses: you must have been enrolled through one of two routes. The post-secondary route is a course at a Canadian university, college or other institution offering post-secondary courses. The course normally gives credit toward a degree, diploma or certificate and requires high-school completion. Alternatively, the occupational route covers a non-post-secondary course at such an institution, or a course at an occupational-skills school certified by the Minister of Employment and Social Development. For the occupational route, you must have been at least 16 at the end of 2025. The course must give you enough skills to work in an occupation, or improve skills you already have that are sufficient to work in that occupation. You do not have to be working in that occupation. Personal-interest or recreational courses do not qualify. An introductory occupational course alone normally does not qualify unless you also take the further courses needed to work in that occupation.',
    'Exams: include an exam taken in 2025 only if it is required for professional status recognized by federal or provincial law, or a trade licence or certification, that lets you practise in Canada. The fee must have been paid to an eligible educational institution, professional association, provincial ministry or similar body. Admission tests for starting a course of study do not qualify as professional exams. An exam-preparation course does not qualify as an exam fee; assess it separately under the course rules.',
    'Receipts: use only the amount identified as eligible tuition or eligible examination fees on your T2202, official tax receipt or certification letter, for the part of the course or exam taken in 2025. Do not enter the total bill or add an expense already included in that eligible amount. Keep the supporting document. If the school refunded fees, use its amended certificate. A payment receipt alone is not enough unless it certifies the eligible amount and the course or exam.',
    'Funding exclusions for both tuition and exams: remove fees your employer paid or reimbursed unless that payment is included in your income. Remove fees covered by assistance or a reimbursement you were entitled to under a federal or provincial program for entering or returning to work, unless included in your income. A certificate does not override these exclusions. Report scholarships separately when asked.',
    'Tuition-only funding exclusions: remove tuition covered by a tax-free education allowance from your parent\'s employer. Also remove tuition paid or reimbursable under a federal athlete-assistance program unless included in your income. These two exclusions do not apply to standalone qualifying professional or trade exam fees. The employer-payment and labour-force assistance exclusions above still apply to both tuition and exams.',
    'Other costs: do not add rent, meals, travel, parking, social activities, withdrawal penalties or equipment you keep. Books or study materials can qualify in some course or exam situations. Use only the amount already included in the certified eligible total. For books or study materials outside that total, answer yes to the question about unresolved tuition eligibility and do not add them yourself. Program-related admission, library, laboratory and exam charges may be included in certified tuition. Use only the clearly certified eligible total, including any eligible GST or HST. If you have extra school or exam charges outside that certified eligible total, answer yes to the question about unresolved tuition eligibility. Do not add those charges yourself: school and exam charges have different limits, mandatory-fee exceptions and exclusions that need a separate check. If you cannot confirm the eligible amount after any exclusion, answer yes to the question about unresolved tuition eligibility.',
    'Flight training: if you have flight-training fees, answer yes to the question about unresolved tuition eligibility. These fees need a separate review of the professional purpose, eligible instruction and flight hours, and other costs. A general job-skills course description does not establish which flight expenses qualify.',
  ].join('\n\n'),
  foreignFees: [
    'What foreign tuition fees qualify for your studies in 2025? Enter only eligible fees supported by your TL11A, TL11C or other official tuition tax receipt and certification. Do not include foreign fees without supporting documents. Enter zero if none.',
    'University route: you must have attended full time at a recognized university outside Canada in a course leading to a bachelor-level or higher degree. The institution itself must be able to grant that level of degree. Each course normally must last at least three consecutive weeks. There is no $100 minimum for this route. Full-time scheduled, interactive online attendance can qualify if the university confirms it. Correspondence or self-paced study without that attendance does not qualify.',
    'The three-week rule can still be met if you left an otherwise qualifying course early after attending full time, a normally qualifying term fell slightly short because of a holiday, or a holiday interrupted the term. Other short-course exceptions need individual confirmation: answer yes to the unresolved-eligibility question if you need one and cannot confirm it.',
    'US commuter route: you must have lived in Canada near the US border throughout 2025 and regularly travelled physically to a qualifying US university, college or other institution for post-secondary courses. Count only schools where your eligible fees were more than $100. This route does not require full-time degree study or a three-week course. Internet-only attendance is not commuting. Use a TL11C or equivalent official certification for this route.',
    'Enter only the certified eligible tuition for the part of the course taken in 2025, after any school refund. Exclude employer-paid tuition not included in your income and tuition covered by a tax-free education allowance from your parent\'s employer. Do not add separate books, travel, parking, accommodation, meals, equipment or ancillary school charges. If the institution, attendance, course duration, funding or supporting documents do not establish eligibility, answer yes to the unresolved-eligibility question. Deemed-resident claims using TL11D need separate rules and are not covered by these instructions; answer yes to that question.',
  ].join('\n\n'),
  unusedFederal: 'What unused federal tuition amount is on your 2024 notice of assessment or reassessment? Include unused education and textbook amounts from before 2017 that are included in that amount. Enter zero if none. The amount needed this year must be used first.',
  unusedSaskatchewan: 'What unused Saskatchewan tuition and education amount is on your 2024 notice of assessment or reassessment? Enter zero if none. Current-year fees do not create a new Saskatchewan tuition amount.',
  trainingCreditLimit: 'What Canada training credit limit for 2025 is on your latest notice of assessment or reassessment? The limit cannot exceed the $5,000 lifetime ceiling. Enter zero if none.',
  trainingCreditClaimed: 'How much Canada training credit do you choose to claim for 2025? Enter zero if none. Claim only if you file a return, lived in Canada throughout 2025, were at least 26 and under 66 at year-end, and have a positive 2025 Canada training credit limit. The fees must otherwise qualify for the tuition credit and be for courses taken in 2025 at a Canadian university, college or other institution providing post-secondary courses, or a Canadian occupational-skills institution certified by the Minister of Employment and Social Development. Eligible occupational, trade or professional examination fees also qualify. Include the eligible fees in the Canadian tuition and examination fees amount. Foreign fees do not qualify. The maximum is the lesser of half the eligible Canadian fees and your credit limit.',
  transferredOut: 'How much unused current-year federal tuition are you transferring to one designated person? Enter zero if none. Complete the transfer authorization on your tuition certificate. You cannot transfer unused amounts from earlier years. Your maximum is $5,000 or your current-year amount, whichever is less, minus the current-year amount you must use yourself. You can designate your spouse or common-law partner, or a parent or grandparent of either of you. You cannot designate a parent or grandparent if your partner claims an amount for you on line 30300, 30425 or 32600. If unsure, check the transfer before continuing.',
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
