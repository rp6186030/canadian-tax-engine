// Turns unknown data into invalid, unsupported or supported. Calculates no tax.
// No message may repeat a typed value or an unrecognised field name: either could be personal data.
import { checkVolunteer, VOLUNTEER_EXEMPT_PAY_REASON } from './sections/volunteer';
import { checkPlan } from './sections/wageLossReplacement';
import { checkClergy } from './sections/clergyResidence';
import { checkNorthern } from './sections/northernResidents';
import { jointReasons, jointWarnings, needsJointAnswer } from './sections/jointInvestments';
import { needsT5013Answer, hasPartnershipBusiness } from './sections/t5013';
import { checkT3, t3Reasons } from './sections/t3';
import { checkEligibleAdults } from './sections/adultCare';
import { foreignPensionReasons, pensionCreditCountries, FOREIGN_PENSION_QUESTIONS } from './sections/foreignPensions';
import { checkForeignIncome, foreignReasons } from './sections/foreignIncome';
import { otherDependantReasons } from './sections/otherDependants';
import { checkChildCare } from './sections/childCare';
import { childReasons } from './sections/dependentChildren';
import { splitReasons } from './sections/pensionSplit';
import { checkPartnerTransfers } from './sections/partnerTransfers';
import { checkBenefitAnswers } from './sections/benefits';
import { checkSpousalPlan } from './sections/spousalPlan';
import { checkPartner, readComparisonPartner } from './sections/partner';
import { checkPensions, pensionReasons, hasPay, exemptionMatters, omittedEmploymentElection } from './sections/seniors';
import { checkRrspRepayments } from './sections/rrspRepayments';
import { checkFarmCca } from './sections/farmCca';
import { farmEntry, farmOmissions } from './sections/farming';
import { businessCostWarnings, businessEntry, businessSlipReasons } from './sections/selfEmployment';
import { checkT4aTotals, awardReasons } from './sections/t4a';
import { assistanceReasons, checkSocialAssistance, readSocialAssistance } from './social-assistance';
import { Reader } from './reader';
import { t4MedicalWarnings } from './t4-medical';
import {
  checkCwbFamily, cwbPartnerReasons, cwbStudyReasons, cwbStudyWarnings, cwbTuitionReasons,
} from './sections/canadaWorkersBenefit';
import type { Reason } from './reason';
import {
  DEPENDANTS_REASON, QUESTIONS, RESIDENCY_REASON, TAX_YEAR_REASON,
  type QuestionId,
} from './scope';
import { reasonAt, type Section } from './section';
import { eachSection, SECTION_IDS, SECTIONS, type SectionValues } from './sections/index';
import { checkFarmLand } from './sections/farmLandSales';
import { checkDonationTotals } from './sections/donations';
import {
  MARITAL_STATUSES,
  type InputCheck, type SupportedTaxInput, type TaxInput, type UnsupportedReason, type Warning,
} from './types';

const TAX_YEAR = 2025;

const QUESTION_IDS = Object.keys(QUESTIONS) as QuestionId[];

const ROOT_KEYS = [
  'taxYear', 'birthYear', 'birthMonth', 'maritalStatus', 'hasDependants',
  'residentOfSaskatchewanAllYear', ...SECTION_IDS, 'questions', 'socialAssistance',
];

function readInput(reader: Reader, raw: unknown, preview: boolean): TaxInput | undefined {
  const obj = reader.object(raw === undefined ? null : raw, '', ROOT_KEYS);
  if (obj === undefined) return undefined;

  const taxYear = reader.integer(obj, 'taxYear', 1000, 9999, 'Enter the tax year as a four-digit number.');
  // Another year is unsupported, so the 2025 limits below do not apply to it.
  const otherYear = taxYear !== undefined && taxYear !== TAX_YEAR;
  const birthYear = otherYear
    ? reader.integer(obj, 'birthYear', 1000, 9999, 'Enter a four-digit year of birth.')
    : reader.integer(obj, 'birthYear', 1000, TAX_YEAR, 'Enter a four-digit year of birth, no later than 2025.');
  const birthMonth = reader.integer(obj, 'birthMonth', 1, 12, 'Enter the month of birth as a number from 1 to 12.');
  const maritalStatus = reader.choice(obj, 'maritalStatus', '', MARITAL_STATUSES);
  const hasDependants = reader.boolean(obj, 'hasDependants', '');
  const resident = reader.boolean(obj, 'residentOfSaskatchewanAllYear', '');

  // Entries saved before #142 have neither key. A partial pair is still an error.
  const legacy = !Object.hasOwn(obj, 'otherDependants') && !Object.hasOwn(obj, 'otherDependantsConditions');
  const sections = SECTION_IDS.map(id => {
    if (id === 'benefits' && !Object.hasOwn(obj, id)) return [id, null] as const;
    const value = legacy && (id === 'otherDependants' || id === 'otherDependantsConditions')
      ? SECTIONS[id].none : reader.get(obj, id);
    if (preview && id === 'partner') return [id, readComparisonPartner(reader, value, id)] as const;
    return [id, (SECTIONS[id] as Section<unknown>).read(reader, value, id, otherYear)] as const;
  });

  const socialAssistance = readSocialAssistance(reader, reader.get(obj, 'socialAssistance'));
  const answers = reader.object(reader.get(obj, 'questions'), 'questions', QUESTION_IDS);
  const questions = Object.fromEntries(QUESTION_IDS.map(id => [
    id, answers !== undefined && reader.boolean(answers, id, 'questions') === true,
  ])) as Record<QuestionId, boolean>;

  if (taxYear === undefined || birthYear === undefined || birthMonth === undefined || maritalStatus === undefined
    || hasDependants === undefined || resident === undefined || sections.some(([, value]) => value === undefined)) {
    return undefined;
  }
  // Each value was just read by the section of the same name, and none is undefined.
  const values = Object.fromEntries(sections) as SectionValues;
  if (!otherYear) for (const sale of values.homeSales) {
    const firstOwned = sale.spouseTransfer && !sale.spouseTransfer.joint ? sale.spouseTransfer.yearTransferred : sale.yearAcquired;
    if (firstOwned < birthYear) reader.fail(`homeSales[${sale.index}].yearAcquired`, 'Check the year you acquired the property. It is before your year of birth.');
  }
  // Empty groups cannot turn one active statement into two. If the shared
  // costs are all we have, require an unambiguous choice of business.
  const selfEmployment = businessEntry(reader, values);
  const hasCosts = !!(values.businessCca || values.businessVehicle);
  checkFarmCca(reader, values);
  let farming = values.farmCca ? values.farming : farmEntry(values.farming);
  if (hasCosts && !selfEmployment && !farming && values.farming) {
    if (values.selfEmployment) reader.fail('farming', 'Leave only the business or farm that used the vehicle or equipment.');
    farming = values.farming;
  }
  const lateT4a = {
    ...!selfEmployment && values.selfEmployment?.t4aReportedEarlier && { selfEmployment: values.selfEmployment },
    ...!farming && values.farming && 'method' in values.farming && values.farming.t4aReportedEarlier && { farming: values.farming },
  };
  return {
    ...values, selfEmployment, farming,
    ...socialAssistance && { socialAssistance },
    ...Object.keys(lateT4a).length && { lateT4a },
    taxYear, birthYear, birthMonth, maritalStatus, hasDependants,
    residentOfSaskatchewanAllYear: resident, questions,
  };
}

function findUnsupported(input: TaxInput, statements: TaxInput, preview: boolean): UnsupportedReason[] {
  const found: UnsupportedReason[] = [];
  const add = (field: string, reason: Reason): void => { found.push(reasonAt(field, reason)); };
  // Every other rule here is a 2025 rule, so another year gets this one reason only.
  if (input.taxYear !== TAX_YEAR) {
    add('taxYear', TAX_YEAR_REASON);
    return found;
  }
  if (!input.residentOfSaskatchewanAllYear) add('residentOfSaskatchewanAllYear', RESIDENCY_REASON);
  if (input.farming && !('method' in input.farming)) return [...SECTIONS.farming.reasons(input.farming, 'farming', input)];
  if (statements.farming && statements.selfEmployment) add('farming', {
    code: 'MULTIPLE_BUSINESSES', cra: statements.farming.agriPrograms ? 'Forms T1163 and T2125' : 'Forms T2042 and T2125',
    message: input.lateT4a
      ? 'BrightTax cannot combine a farm and another business, even if one only has fees or commissions from an earlier year. When you prepare your return, leave out any amount you already reported and include all other income from both.'
      : 'BrightTax cannot combine a farm and another business. Include both when you prepare your return.',
  });
  found.push(...assistanceReasons(input, preview), ...cwbPartnerReasons(input));
  found.push(...splitReasons(input), ...foreignPensionReasons(input));
  if (input.hasDependants) add('hasDependants', DEPENDANTS_REASON);
  found.push(...pensionReasons(input), ...childReasons(input), ...otherDependantReasons(input));

  // Schedule 6 page 1 asks about living with a child even when box 38100 is No.
  // The conditions answer confirms this. Keep every other check for parents.
  found.push(...eachSection(statements, (section, value, id) => {
    if (id === 'partner' && preview) return [];
    const reasons = section.reasons(value, id, input);
    if (id === 't5007Slips' && input.socialAssistance) {
      // Details can settle only the slips that actually have an amount to allocate.
      return reasons.filter(reason => !input.t5007Slips.some((slip, i) =>
        slip.box11 && reason.field === `t5007Slips[${i}].box11NeedsReview`));
    }
    if (!input.farming || (id !== 'businessVehicle' && id !== 'businessCca')) return reasons;
    if (input.farming.agriPrograms) return reasons.map(reason => ({ ...reason, cra: id === 'businessVehicle'
      ? 'Form T1163, lines 9819, 9829 and 9936 and Guide RC4060' : 'Form T1175, Area A and Guide RC4060, Chapter 4' }));
    return reasons.map(reason => ({ ...reason, cra: id === 'businessVehicle'
      ? 'Form T2042, lines 9819 and 9936 and Guide T4002' : 'Form T2042, Area A and Guide T4002, Chapter 4' }));
  }).filter(reason => reason.code !== 'CWB_UNDER_19' || !input.dependentChildren.length));
  if (input.t5013Conditions === false && needsT5013Answer(input)) add('t5013Conditions', {
    code: 'T5013_CONDITIONS', cra: 'T5013-INST, T4068 and T691',
    message: 'Check the points that apply to your partnership slips with the issuer or the CRA. BrightTax needs those conditions to give an estimate.',
  });
  found.push(...jointReasons(input), ...t3Reasons(input), ...foreignReasons(input), ...awardReasons(input), ...businessSlipReasons(statements));
  found.push(...cwbTuitionReasons(input.canadaWorkersBenefit, input.tuition));
  found.push(...cwbStudyReasons(input.canadaWorkersBenefit, input.tuition));
  if (input.volunteer?.receivedExemptPay && !input.t4Slips.some(slip => slip.box87)) {
    add('volunteer.receivedExemptPay', VOLUNTEER_EXEMPT_PAY_REASON);
  }
  for (const id of QUESTION_IDS) {
    if (!input.questions[id]) continue;
    if (id === 'partnerSocialAssistance' && input.socialAssistance) continue;
    if (id === 'foreignPropertyReporting') continue; // T1 26600 is a filing reminder only.
    if (id === 'childCareStudy') continue; // Part D needs T778 lines 6 and 7.
    if (!input.childCare?.expenses && (id === 'childCareAbroad' || id === 'childCareOvernight' || id === 'childCareDisability')) continue;
    if (!input.partnerTransfers && (id === 'partnerTransferProvince' || id === 'partnerTransferChildren')) continue;
    if (id === 'otherPersonSplitIncome') continue; // Only positive claims count. Check after Step 6.
    if (id === 'partnerMedicalAdjustments') continue; // Checked at 45200 and separately for benefits.
    if (id === 'cppPensionStarted' && !exemptionMatters(input)) continue;
    if (id === 'cpt30ElectionOrRevocation' && omittedEmploymentElection(input)) continue;
    // Schedule 8 can settle a business with zero CPP for every possible month count.
    if (id === 'cpt30ElectionOrRevocation' && (input.selfEmployment || input.farming || hasPartnershipBusiness(input)) && !hasPay(input)) continue;
    // With box 16, pensionReasons and selfCppReason check the slip for either answer.
    if (id === 'cppDisabilityPension' && (input.t4aP?.box16 || !hasPay(input))) continue;
    add(`questions.${id}`, QUESTIONS[id]);
  }
  return found;
}

function findWarnings(input: TaxInput): Warning[] {
  return [...eachSection(input, (section, value, id) => {
    const notices = section.warnings(value, id);
    if (id === 'selfEmployment') return [...businessCostWarnings(input), ...notices];
    if (id === 'farming' && input.farmCca) return notices.map(note => note.code === 'FARM_OMISSIONS'
      ? { ...note, message: farmOmissions(true) } : note);
    if (id === 'rentalIncome' && (input.farmCca || input.businessCca || input.businessVehicle?.cca)) return notices.map(note => note.code === 'RENTAL_NO_CCA'
      ? { ...note, message: 'This estimate leaves out rental CCA. You cannot use CCA to create or increase a rental loss.' } : note);
    return notices;
  }),
    ...jointWarnings(input),
    ...t4MedicalWarnings(input.t4Slips, input.medicalExpenses),
    ...cwbStudyWarnings(input.canadaWorkersBenefit, input.tuition)]
    .filter(warning => warning.code !== 'CHILD_CARE_OMITTED' || !input.childCare?.expenses)
    .filter(warning => warning.code !== 'PENSION_SPLIT_OMITTED' || !input.pensionSplit?.splitAmount)
    .filter(warning => warning.code !== 'PARTNER_TRANSFERS_OMITTED' || !input.partnerTransfers)
    .filter(warning => warning.code !== 'CWB_DISABILITY_SUPPLEMENT_CHECK' || input.canadaWorkersBenefit?.claimDisabilitySupplement !== true);
}

// Only ever given objects built here, so the caller's data is never frozen.
function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

function isCoveredYear(input: TaxInput): input is SupportedTaxInput {
  return input.taxYear === TAX_YEAR;
}

export function checkInput(raw: unknown): InputCheck {
  return checkEntries(raw, false);
}

// Only the line 14500 preview can run before the partner's final 23600 is available.
export function checkComparisonEntries(raw: unknown) {
  return checkEntries(raw, true);
}

function checkEntries(raw: unknown, preview: boolean): InputCheck {
  const reader = new Reader();
  const input = readInput(reader, raw, preview);
  if (input !== undefined && reader.problems.length === 0) checkVolunteer(reader, input);
  if (input !== undefined && reader.problems.length === 0) checkPlan(reader, input);
  if (input !== undefined && reader.problems.length === 0) checkClergy(reader, input);
  if (input !== undefined && reader.problems.length === 0) checkNorthern(reader, input);
  if (input?.taxYear === TAX_YEAR && input.jointInvestmentConditions === null && needsJointAnswer(input)) {
    reader.fail('jointInvestmentConditions', 'Answer the question about your joint investments.');
  }
  if (input !== undefined && reader.problems.length === 0) checkT3(reader, input);
  if (input?.taxYear === TAX_YEAR && reader.problems.length === 0 && input.t5013Conditions === null && needsT5013Answer(input)) {
    reader.fail('t5013Conditions', 'Answer the question about your T5013 slips.');
  }
  if (input !== undefined && reader.problems.length === 0) checkForeignIncome(reader, input);
  if (input?.taxYear === TAX_YEAR && !reader.problems.length) {
    for (const p of pensionCreditCountries(input)) {
      if (p.sourceExempt === undefined) reader.fail(p.path + '.sourceExempt', FOREIGN_PENSION_QUESTIONS.sourceExempt);
    }
  }
  if (input !== undefined && reader.problems.length === 0) checkChildCare(reader, input);
  if (input !== undefined && reader.problems.length === 0) checkEligibleAdults(reader, input);
  if (input !== undefined && reader.problems.length === 0) checkPartner(reader, input);
  if (input !== undefined && reader.problems.length === 0) checkSpousalPlan(reader, input);
  if (input !== undefined && reader.problems.length === 0) checkBenefitAnswers(reader, input);
  if (input !== undefined && reader.problems.length === 0) checkSocialAssistance(reader, input);
  if (!preview && input !== undefined && reader.problems.length === 0) checkPartnerTransfers(reader, input);
  if (input !== undefined && reader.problems.length === 0) checkCwbFamily(reader, input);
  if (input !== undefined && reader.problems.length === 0) checkDonationTotals(reader, input.donations, input.t4Slips);
  if (input !== undefined && reader.problems.length === 0) checkRrspRepayments(reader, input);
  if (input !== undefined && reader.problems.length === 0) checkPensions(reader, input);
  const statements = input?.lateT4a ? { ...input, ...input.lateT4a } : input;
  if (statements !== undefined && reader.problems.length === 0) checkT4aTotals(reader, statements);
  if (input === undefined || statements === undefined || reader.problems.length > 0) {
    return deepFreeze({ status: 'invalid', problems: reader.problems });
  }
  const reasons = findUnsupported(input, statements, preview);
  // Another year always has a reason; the second test tells the compiler the year is 2025.
  if (reasons.length > 0 || !isCoveredYear(input)) {
    return deepFreeze({ status: 'unsupported', unsupportedInput: input, reasons });
  }
  const sale = checkFarmLand(reader, input);
  if (sale) return deepFreeze({ status: 'unsupported', unsupportedInput: input, reasons: [sale] });
  if (reader.problems.length) return deepFreeze({ status: 'invalid', problems: reader.problems });
  return deepFreeze({ status: 'supported', input, warnings: findWarnings(input) });
}
