// 5000-S6 E (25), pages 1 to 5; CRA CWB eligibility and RC210 pages. Checked 2026-12-24.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf
import { claimsVolunteerCredit } from './volunteer';
import federal from '../../../data/2025/federal.json';
import { add, ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import type { Reason } from '../reason';
import { reasonAt, type Section } from '../section';
import type { TuitionInput } from './tuition';
import type { TaxInput, Warning } from '../types';

type CwbPartner = {
  readonly isEligibleSpouse: boolean;
  readonly workingIncome: Cents;
  readonly hasDisabilityTaxCredit: boolean;
  readonly advancedBasic: Cents;
};

export type CanadaWorkersBenefitInput = {
  readonly partner: CwbPartner | null;
  readonly hasEligibleDependant?: boolean;
  readonly includeExemptIncome?: boolean;
  readonly claimBasic: boolean;
  readonly claimDisabilitySupplement: boolean;
  readonly meetsConditions: boolean;
  readonly advancedBasic: Cents;
  readonly advancedDisability: Cents;
};

// Schedule 6 pages 1 and 4 and Income Tax Act 122.7(10). The choice of who
// counts the child applies to both amounts. See docs/family-workers-benefit-2025.md.
export const CWB_DEPENDANT_QUESTION = [
  'Did at least one child meet all these conditions for the Canada workers benefit? If unsure, check with the CRA before answering.',
  '- They were your child or your spouse’s or common-law partner’s child. Include a child in your custody and control who depended entirely on you for support.',
  '- They were under 19 and lived with you on December 31, 2025. If they died after June 30, 2025, they must have lived with you when they died and would have been under 19 on December 31.',
  '- They did not qualify for their own Canada workers benefit for 2025. A child who qualified but chose not to claim it cannot count.',
  '- If the child also lived on December 31, 2025 with someone else who could count them, such as the other parent, and that person is not your spouse or common-law partner, you all agreed the child counts for you, or the CRA chose you. If the child died after June 30, 2025, use the date of death instead. If the child did not live with anyone else who could count them, you need no agreement. If you share custody and are unsure, check with the CRA.',
  'A child you lived with and cared for under a federal, provincial, territorial or Indigenous government kinship or close relationship program can qualify. Payments under the program are allowed unless they were a children’s special allowance for that child.',
  'Use the same answer for the basic benefit and the disability supplement, even in shared custody. If the child counts for that other person, answer no unless another child qualifies for you. You can still claim the single amount if eligible. If you cannot agree, the CRA will decide. Until then, answer yes to the shared custody question if you are claiming the benefit.',
].join('\n');

// Page 1 conditions, the Step 2 single claimant rule and the DTC condition from CRA's eligibility
// page. Partner claims are checked separately before applying these conditions.
export const CWB_CONDITIONS_QUESTION = [
  'Are all the following statements true? Answer no if you are unsure.',
  '- You were a resident of Canada throughout 2025.',
  '- You earned working income in 2025.',
  '- On December 31, 2025, you were at least 19 years old or lived with your spouse, common-law partner or child.',
  '- If you were enrolled full time at a designated educational institution for more than 13 weeks in total in 2025, you had an eligible dependant for this benefit at year-end.',
  '- If you are claiming the basic benefit for a child, you are the only person claiming it for that child.',
  '- You were not confined to a prison or similar institution for a period of at least 90 days in 2025.',
  '- You were not exempt from Canadian income tax for any period in 2025 as an officer or servant of another country residing in Canada, such as a diplomat.',
  '- You were not exempt from Canadian income tax for any period in 2025 as a family member living with such a person or as their employee.',
  '- If you are claiming the disability supplement, you were eligible for the disability tax credit for 2025 and the CRA has an approved Form T2201 for you that covers 2025.',
].join('\n');

// Schedule 6 pages 1–2 and 4–5. A false eligibility answer selects column 1 only,
// so uncertainty needs checking before answering, rather than a default of no.
export const CWB_PARTNER_QUESTIONS = {
  isEligibleSpouse: [
    'Do all these statements apply to your spouse or common-law partner? If unsure, check with the CRA before answering.',
    '- They were your cohabiting spouse or common-law partner on December 31, 2025.',
    '- Count them as cohabiting unless you lived apart because of a relationship breakdown for at least 90 days in a row including December 31.',
    '- They were a resident of Canada throughout 2025.',
    '- If they were enrolled full time at a designated educational institution for more than 13 weeks in total in 2025, they had an eligible dependant for this benefit at year-end.',
    '- They were not confined to a prison or similar institution for a period of at least 90 days in 2025.',
    '- They were never exempt from Canadian income tax in 2025 as an officer or servant of another country while residing in Canada, such as a diplomat.',
    '- They were never exempt from Canadian income tax in 2025 as a family member living with such a person or as their employee.',
  ].join('\n'),
  workingIncome: [
    'Enter your eligible partner’s working income from Schedule 6, line 5, column 2. Enter "0.00" if the amount is zero or your partner is not an eligible spouse.',
    '- Add their employment income from lines 10100 and 10400 and taxable awards from line 13010.',
    '- Add profits from lines 13500, 13700, 13900, 14100 and 14300. Leave out each business loss, even if another business on the same line made a profit.',
    '- Leave out social assistance. If unsure, check their return and Schedule 6 before continuing.',
  ].join('\n'),
  hasDisabilityTaxCredit: 'Is your partner an eligible spouse for this benefit who also qualified for the disability tax credit for themselves in 2025? If unsure, check with the CRA before continuing.',
  claimDisabilitySupplement: 'Are you claiming your own Canada workers benefit disability supplement? If unsure, check your eligibility and Form T2201 approval with the CRA before choosing.',
  advancedBasic: 'Enter the total from box 10 of all your partner’s 2025 RC210 slips, even if they are not an eligible spouse or neither of you claims the benefit. Leave it blank if none. They report their own box 11. If unsure, check their slips before continuing.',
  claimBasic: [
    'Are you claiming the basic Canada workers benefit? Only one of you can claim it. If unsure, check with your partner or the CRA before choosing.',
    '- If you have an eligible spouse and only one of you qualifies for the disability tax credit, the CRA recommends that person claim both parts if eligible.',
    '- If you and your eligible spouse both qualify for the disability tax credit, claim your supplements on separate copies of Schedule 6. This estimate covers only your claim.',
    '- Whoever claims the basic benefit reports both box 10 totals. If neither claims it, choose one person to report both.',
  ].join('\n'),
};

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
export const CWB_EXEMPT_QUESTION = [
  'Do you want to include your exempt emergency volunteer pay when calculating the Canada workers benefit?',
  '- Yes adds line 10105 to both working income and adjusted net income on Schedule 6. It stays tax-exempt.',
  '- No leaves it out of both. If unsure, compare both choices before deciding.',
].join('\n');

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
  claimsCwb(cwb) && cwb?.meetsConditions === true && !cwb.hasEligibleDependant ? tuition?.monthsFullTime ?? 0 : 0;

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

function readPartner(reader: Reader, raw: unknown, path: string): CwbPartner | null | undefined {
  // Existing entries for a person without a partner omit this key.
  if (raw === null || raw === undefined) return null;
  const obj = reader.object(raw, path, ['isEligibleSpouse', 'workingIncome', 'hasDisabilityTaxCredit', 'advancedBasic']);
  if (!obj) return undefined;
  const isEligibleSpouse = reader.boolean(obj, 'isEligibleSpouse', path);
  const workingIncome = reader.requiredMoney(obj, 'workingIncome', path);
  const hasDisabilityTaxCredit = reader.boolean(obj, 'hasDisabilityTaxCredit', path);
  const advancedBasic = reader.optionalMoney(obj, 'advancedBasic', path);
  if (isEligibleSpouse === undefined || workingIncome === undefined || hasDisabilityTaxCredit === undefined
    || advancedBasic === undefined) return undefined;
  return { isEligibleSpouse, workingIncome, hasDisabilityTaxCredit, advancedBasic: advancedBasic ?? ZERO };
}

function read(reader: Reader, raw: unknown, path: string): CanadaWorkersBenefitInput | null | undefined {
  if (raw === null) return null;
  if (raw === undefined) return reader.fail(path, 'This is required. Say that there is none if you have no claim and no RC210 advance payments.');
  const obj = reader.object(raw, path, ['claimBasic', 'claimDisabilitySupplement', 'meetsConditions', 'advancedBasic', 'advancedDisability', 'partner', 'hasEligibleDependant', 'includeExemptIncome']);
  if (obj === undefined) return undefined;
  const partner = readPartner(reader, reader.get(obj, 'partner'), join(path, 'partner'));
  // Older entries without children omit box 38100. Require it when it affects a claim.
  const hasEligibleDependant = Object.hasOwn(obj, 'hasEligibleDependant')
    ? reader.boolean(obj, 'hasEligibleDependant', path) : null;
  const claimBasic = reader.boolean(obj, 'claimBasic', path);
  const claimDisabilitySupplement = reader.boolean(obj, 'claimDisabilitySupplement', path);
  const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
  const advancedBasic = reader.optionalMoney(obj, 'advancedBasic', path);
  const advancedDisability = reader.optionalMoney(obj, 'advancedDisability', path);
  if (partner === undefined || hasEligibleDependant === undefined || claimBasic === undefined || claimDisabilitySupplement === undefined || meetsConditions === undefined
    || advancedBasic === undefined || advancedDisability === undefined) return undefined;
  // Only the basic claimant combines both box 10 totals and their own box 11 here.
  try {
    if (!partner || claimBasic) add(advancedBasic ?? ZERO, partner?.advancedBasic ?? ZERO, advancedDisability ?? ZERO);
  } catch { return reader.fail(path, 'The total RC210 advance payments are too large. Check the amounts in both boxes.'); }
  return {
    partner, claimBasic, claimDisabilitySupplement, meetsConditions,
    ...(Object.hasOwn(obj, 'includeExemptIncome') ? { includeExemptIncome: reader.boolean(obj, 'includeExemptIncome', path) ?? false } : {}),
    ...(hasEligibleDependant === null ? {} : { hasEligibleDependant }),
    advancedBasic: advancedBasic ?? ZERO, advancedDisability: advancedDisability ?? ZERO,
  };
}

export function checkCwbFamily(reader: Reader, input: TaxInput) {
  if (input.taxYear !== 2025) return;
  const cwb = input.canadaWorkersBenefit;
  if (claimsCwb(cwb) && !claimsVolunteerCredit(input) && input.t4Slips.some(s => s.box87) && cwb?.includeExemptIncome === undefined) {
    reader.fail('canadaWorkersBenefit.includeExemptIncome', 'Choose whether to include your exempt volunteer pay on Schedule 6.');
  }
  const field = 'canadaWorkersBenefit.hasEligibleDependant';
  if (cwb?.hasEligibleDependant && !input.dependentChildren.length) {
    reader.fail(field, 'List the child who qualifies for the Canada workers benefit or correct your answer.');
  } else if (input.dependentChildren.length && claimsCwb(cwb) && cwb?.hasEligibleDependant === undefined) {
    reader.fail(field, 'Answer yes or no about an eligible dependant for the Canada workers benefit.');
  }
  if (cwb?.partner && !input.partner) {
    reader.fail('canadaWorkersBenefit.partner', 'Leave these details blank if you have no spouse or common-law partner.');
  } else if (input.partner && claimsCwb(cwb) && !cwb?.partner) {
    reader.fail('canadaWorkersBenefit.partner', 'Enter your partner’s Schedule 6 details, including whether they are an eligible spouse.');
  }
}

export function cwbPartnerReasons(input: TaxInput) {
  const cwb = input.canadaWorkersBenefit;
  if (!cwb?.partner || !claimsCwb(cwb)) return [];
  if (cwb.partner.isEligibleSpouse && input.questions.partnerMedicalAdjustments) return [reasonAt('questions.partnerMedicalAdjustments', {
    code: 'CWB_PARTNER_ADJUSTMENTS', cra: 'Schedule 6 lines 9 and 11',
    message: 'Your partner’s universal child care benefit or registered disability savings plan amounts or repayments need a separate calculation on Schedule 6.',
  })];
  // A no to the box 10 question implies the partner claims basic if there are
  // advances and only the supplement is requested. Page 1 requires eligibility and personal work.
  if (!cwb.claimBasic && !input.questions.cwbBox10Choice && (!cwb.partner.isEligibleSpouse || cwb.partner.workingIncome === ZERO)
    && (cwb.advancedBasic > ZERO || cwb.partner.advancedBasic > ZERO)) {
    return [reasonAt('questions.cwbBox10Choice', {
      code: 'CWB_BOX_10_CONFLICT', cra: 'Schedule 6 lines 44 to 46',
      message: 'Your answers suggest your partner is claiming the basic benefit. Check that they are an eligible spouse with working income and confirm who reports both RC210 box 10 totals.',
    })];
  }
  return [];
}

export const canadaWorkersBenefit: Section<CanadaWorkersBenefitInput | null> = {
  none: null,
  read,
  reasons: (value, path, person) => !claimsCwb(value) ? [] : [
    ...(value?.meetsConditions === false ? [reasonAt(join(path, 'meetsConditions'), CWB_CONDITIONS_REASON)] : []),
    ...(!value?.partner && person.birthYear > Number(federal.values.cwbLatestBirthDate.date.slice(0, 4)) ? [reasonAt(path, CWB_AGE_REASON)] : []),
  ],
  warnings: value => {
    const warnings: Warning[] = [];
    if (value?.claimDisabilitySupplement && !value.claimBasic) warnings.push({
      code: 'CWB_BASIC_AMOUNT_CHECK', field: 'canadaWorkersBenefit.claimBasic',
      message: value.partner
        ? 'Only your disability supplement is included. If neither of you claims the basic Canada workers benefit, check Schedule 6. One of you may qualify.'
        : 'You are claiming only the Canada workers benefit disability supplement. Check whether you also qualify for the basic amount in Schedule 6, Step 2. It is not included in this estimate.',
    });
    if (value?.partner?.isEligibleSpouse && value.partner.hasDisabilityTaxCredit) warnings.push({
      code: 'CWB_PARTNER_SUPPLEMENT_CHECK', field: 'canadaWorkersBenefit.partner.hasDisabilityTaxCredit',
      message: 'Your partner may qualify for their own disability supplement. Ask them to check Step 3 on a separate Schedule 6. This estimate covers only your return.',
    });
    return warnings;
  },
  feeds: () => [],
};
