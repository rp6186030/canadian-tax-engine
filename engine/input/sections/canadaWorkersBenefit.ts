// 5000-S6 E (25), pages 1 and 2; CRA CWB eligibility and RC210 pages. Checked 2026-12-23.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf
import federal from '../../../data/2025/federal.json';
import { add, ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import type { Reason } from '../reason';
import { reasonAt, type Section } from '../section';
import type { TuitionInput } from './tuition';
import type { Warning } from '../types';

export type CanadaWorkersBenefitInput = {
  readonly claimBasic: boolean;
  readonly claimDisabilitySupplement: boolean;
  readonly meetsConditions: boolean;
  readonly advancedBasic: Cents;
  readonly advancedDisability: Cents;
};

// Each bullet corresponds to a page 1 condition, with the DTC condition from CRA's eligibility
// page. Partner claims are checked separately before applying these conditions.
export const CWB_CONDITIONS_QUESTION = [
  'Are all the following statements true? Answer no if you are unsure.',
  '- You were a resident of Canada throughout 2025.',
  '- You earned working income in 2025.',
  '- You were at least 19 years old on December 31, 2025. BrightTax covers this claim only if you had no partner or dependants at year-end.',
  '- You were not enrolled as a full-time student at a designated educational institution for a total of more than 13 weeks in 2025.',
  '- You were not confined to a prison or similar institution for a period of at least 90 days in 2025.',
  '- You were not exempt from Canadian income tax for any period in 2025 as an officer or servant of another country residing in Canada, such as a diplomat.',
  '- You were not exempt from Canadian income tax for any period in 2025 as a family member living with such a person or as their employee.',
  '- If you are claiming the disability supplement, you were eligible for the disability tax credit for 2025 and the CRA has an approved Form T2201 for you that covers 2025.',
].join('\n');

export const CWB_ADVANCES_QUESTION =
  'Enter the totals from boxes 10 and 11 of all your RC210 slips for 2025, even if you are not claiming either part of the Canada workers benefit. Leave a box blank if you received no amount for it. If you are unsure, check your slips in CRA My Account before continuing.';

export const CWB_CONDITIONS_REASON: Reason = {
  code: 'CWB_CONDITIONS_NOT_MET', cra: 'Schedule 6 page 1; T1 line 45300',
  message: 'A Canada workers benefit claim needs every applicable condition in the question. No estimate is shown. Check the conditions, or say that you are not claiming either part. Still enter any RC210 advance payments.',
};
export const CWB_AGE_REASON: Reason = {
  code: 'CWB_UNDER_19', cra: 'Schedule 6 page 1',
  message: 'A person without a partner or dependants must be at least 19 at the end of 2025 to claim the Canada workers benefit. Say that you are not claiming either part, but still enter any RC210 advance payments.',
};
export const CWB_EXEMPT_ALLOWANCE_REASON: Reason = {
  code: 'CWB_EXEMPT_ALLOWANCE', cra: 'Schedule 6 page 2, footnote 1; T1 line 10105; T4 box 87',
  message: 'Schedule 6 has an optional choice to include tax-exempt emergency volunteer pay in both working income and adjusted net income. That choice is not covered yet, so a Canada workers benefit claim with T4 box 87 cannot be estimated.',
};

export const claimsCwb = (value: CanadaWorkersBenefitInput | null): boolean =>
  value !== null && (value.claimBasic || value.claimDisabilitySupplement);

export const CWB_TUITION_DISABILITY_CONFLICT: Reason = {
  code: 'CWB_TUITION_DISABILITY_CONFLICT', cra: 'Schedule 6; Schedule 11 box 32005; Form T2201',
  message: 'Your CWB disability supplement and tuition disability answers disagree. The supplement needs eligibility for the disability tax credit in 2025 and CRA approval of Form T2201 covering 2025. The tuition answer says you were not eligible for that credit and did not have the separately certified impairment. Check your CRA approval and your tuition disability answer, then correct the answer that is wrong. No estimate is shown until they agree.',
};

// Schedule 11 box 32005 is DTC eligibility OR a separately certified impairment. A no conflicts
// with confirmed supplement eligibility; a yes alone never establishes supplement eligibility.
export function cwbTuitionReasons(cwb: CanadaWorkersBenefitInput | null, tuition: TuitionInput | null) {
  if (!cwb?.claimDisabilitySupplement || !cwb.meetsConditions || tuition === null || tuition.disabilityOrImpairment) return [];
  // An unused training-credit limit alone is not a claim. Ignore default answers in an empty
  // section; enrolment months or actual fees, carryforwards, claims or transfers make it active.
  const active = [tuition.canadianFees, tuition.foreignFees, tuition.unusedFederal, tuition.unusedSaskatchewan,
    tuition.trainingCreditClaimed, tuition.transferredOut, tuition.monthsPartTime, tuition.monthsFullTime].some(value => value > 0);
  return active ? ['canadaWorkersBenefit.meetsConditions', 'tuition.disabilityOrImpairment']
    .map(field => reasonAt(field, CWB_TUITION_DISABILITY_CONFLICT)) : [];
}

// Project review decision, 2026-12-23: these are checks of conflicting answers, not CRA
// month-based eligibility limits. Schedule 6 uses total weeks. Schedule 11 and T2202 (25)
// do not instruct a person ticking 32005 to move part-time months into 32020.
const STUDY_REMINDER_MONTHS = 4;
const STUDY_CONFLICT_MONTHS = 8;
export const CWB_STUDY_CONFLICT: Reason = {
  code: 'CWB_STUDY_CONFLICT', cra: 'Schedule 6 page 1; Schedule 11 box 32020',
  message: 'Your full-time study months and CWB conditions answer need checking. So many full-time months usually means more than 13 weeks of full-time study in total. Check the total weeks in 2025, the full-time months on your tuition certificates, and both answers. No estimate is shown until these answers are resolved.',
};
const studyMonths = (cwb: CanadaWorkersBenefitInput | null, tuition: TuitionInput | null) =>
  claimsCwb(cwb) && cwb?.meetsConditions === true ? tuition?.monthsFullTime ?? 0 : 0;

export function cwbStudyReasons(cwb: CanadaWorkersBenefitInput | null, tuition: TuitionInput | null) {
  return studyMonths(cwb, tuition) >= STUDY_CONFLICT_MONTHS
    ? ['canadaWorkersBenefit.meetsConditions', 'tuition.monthsFullTime'].map(field => reasonAt(field, CWB_STUDY_CONFLICT)) : [];
}

export function cwbStudyWarnings(cwb: CanadaWorkersBenefitInput | null, tuition: TuitionInput | null): Warning[] {
  const months = studyMonths(cwb, tuition);
  return months >= STUDY_REMINDER_MONTHS && months < STUDY_CONFLICT_MONTHS ? [{
    code: 'CWB_STUDY_WEEKS_CHECK', field: 'tuition.monthsFullTime',
    message: 'Check that your full-time study in 2025 came to 13 weeks or less in total, as confirmed in your CWB conditions answer. Count weeks, not calendar months: a short course can touch several months. If the total was more than 13 weeks, correct your CWB conditions answer before relying on this estimate.',
  }] : [];
}

function read(reader: Reader, raw: unknown, path: string): CanadaWorkersBenefitInput | null | undefined {
  if (raw === null) return null;
  if (raw === undefined) return reader.fail(path, 'This is required. Say that there is none if you have no claim and no RC210 advance payments.');
  const obj = reader.object(raw, path, ['claimBasic', 'claimDisabilitySupplement', 'meetsConditions', 'advancedBasic', 'advancedDisability']);
  if (obj === undefined) return undefined;
  const claimBasic = reader.boolean(obj, 'claimBasic', path);
  const claimDisabilitySupplement = reader.boolean(obj, 'claimDisabilitySupplement', path);
  const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
  const advancedBasic = reader.optionalMoney(obj, 'advancedBasic', path);
  const advancedDisability = reader.optionalMoney(obj, 'advancedDisability', path);
  if (claimBasic === undefined || claimDisabilitySupplement === undefined || meetsConditions === undefined
    || advancedBasic === undefined || advancedDisability === undefined) return undefined;
  // Both boxes can individually fit while their printed total (row 48) cannot.
  try { add(advancedBasic ?? ZERO, advancedDisability ?? ZERO); }
  catch { return reader.fail(path, 'The total RC210 advance payments are too large. Check the amounts in both boxes.'); }
  return { claimBasic, claimDisabilitySupplement, meetsConditions, advancedBasic: advancedBasic ?? ZERO, advancedDisability: advancedDisability ?? ZERO };
}

export const canadaWorkersBenefit: Section<CanadaWorkersBenefitInput | null> = {
  none: null,
  read,
  reasons: (value, path, person) => !claimsCwb(value) ? [] : [
    ...(value?.meetsConditions === false ? [reasonAt(join(path, 'meetsConditions'), CWB_CONDITIONS_REASON)] : []),
    ...(person.birthYear > Number(federal.values.cwbLatestBirthDate.date.slice(0, 4)) ? [reasonAt(path, CWB_AGE_REASON)] : []),
  ],
  warnings: value => value?.claimDisabilitySupplement && !value.claimBasic ? [{
    code: 'CWB_BASIC_AMOUNT_CHECK', field: 'canadaWorkersBenefit.claimBasic',
    message: 'You are claiming only the Canada workers benefit disability supplement. Check whether you also qualify for the basic amount in Schedule 6, Step 2. It is not included in this estimate.',
  }] : [],
  feeds: () => [],
};
