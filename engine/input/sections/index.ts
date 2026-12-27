// Every kind of slip and claim a person can enter, by its name in the entries. Add new ones here.
import { wageLossReplacement } from './wageLossReplacement';
import { deferredSecurityOptions } from './deferredSecurityOptions';
import { northernResidents } from './northernResidents';
import { minimumTaxCarryover } from './minimumTaxCarryover';
import { benefits } from './benefits';
import { otherDependants, otherDependantsConditions } from './otherDependants';
import { childCare } from './childCare';
import { pensionSplit } from './pensionSplit';
import { dependentChildren, eligibleDependantConditions } from './dependentChildren';
import { partnerTransfers } from './partnerTransfers';
import { partner, statusChangedIn2025 } from './partner';
import { cppElection, t4aOas, t4aP } from './seniors';
import { employeeGstRebate } from './employeeGstRebate';
import { employmentExpenses } from './employmentExpenses';
import { clergyResidence } from './clergyResidence';
import { movingExpenses } from './movingExpenses';
import { medicalExpenses } from './medicalExpenses';
import type { Cents } from '../../money';
import type { Feed, Section } from '../section';
import { dividendsWithoutSlip } from './dividends';
import { donations } from './donations';
import { multigenerationalRenovations } from './multigenerationalRenovations';
import { adoptions } from './adoptions';
import { canadaWorkersBenefit } from './canadaWorkersBenefit';
import { businessInvestmentLoss } from './businessInvestmentLoss';
import { farmLandSales, capitalGainsDeduction } from './farmLandSales';
import { homeSales } from './homeSales';
import { capitalGains } from './capitalGains';
import { restrictedFarmLosses } from './restrictedFarmLosses';
import { nonCapitalLosses } from './nonCapitalLosses';
import { netCapitalLosses } from './netCapitalLosses';
import { disabilitySupports } from './disabilitySupports';
import { disabilityAmount } from './disabilityAmount';
import { educatorSupplies } from './educatorSupplies';
import { homeAccessibility } from './homeAccessibility';
import { homeBuyers } from './homeBuyers';
import { jointInvestmentConditions } from './jointInvestments';
import { foreignPensions } from './foreignPensions';
import { foreignIncome, foreignIncomeConditions, foreignTaxConditions } from './foreignIncome';
import { supportPayments } from './supportPayments';
import { otherInterest } from './other-interest';
import { investmentExpenses } from './investmentExpenses';
import { otherDues } from './otherDues';
import { otherEmploymentIncome } from './otherEmploymentIncome';
import { politicalContributions } from './politicalContributions';
import { agriInvest } from './agriInvest';
import { farmCca } from './farmCca';
import { farming } from './farming';
import { selfEmployment } from './selfEmployment';
import { businessVehicle } from './businessVehicle';
import { businessCca } from './businessCca';
import { rentalIncome } from './rentalIncome';
import { rrspRepayments } from './rrspRepayments';
import { rdspRepayment } from './rdspRepayment';
import { rrsp } from './rrsp';
import { fhsa } from './fhsa';
import { skFertility } from './skFertility';
import { skHomeRenovation } from './skHomeRenovation';
import { t4eSlips, t5007Slips } from './eiSocialBenefits';
import { t4aSlips, scholarships } from './t4a';
import { pensionFromSpouseDeath, t4rifSlips } from './pensions';
import { spousalPlan } from './spousalPlan';
import { t4rspSlips } from './t4rsp';
import { t4Slips } from './t4';
import { t5013Slips, t5013Conditions } from './t5013';
import { t3Slips, t3Conditions } from './t3';
import { t5Slips } from './t5';
import { taxInstalments } from './taxInstalments';
import { tuition } from './tuition';
import { studentLoanInterest } from './studentLoanInterest';
import { volunteer } from './volunteer';

export const SECTIONS = {
  minimumTaxCarryover, benefits, northernResidents, deferredSecurityOptions, wageLossReplacement, partner,
  statusChangedIn2025, partnerTransfers, pensionSplit, dependentChildren, childCare, otherDependants,
  otherDependantsConditions, eligibleDependantConditions, t4aOas, t4aP, cppElection, t4rifSlips, foreignPensions,
  pensionFromSpouseDeath, businessCca, farmCca, selfEmployment, farming, agriInvest, businessVehicle, rentalIncome,
  rrspRepayments, t4Slips, t4aSlips, scholarships, rdspRepayment, t4rspSlips, spousalPlan, t4eSlips, t5007Slips, rrsp, t3Slips,
  t3Conditions, t5013Slips, t5013Conditions, t5Slips, jointInvestmentConditions, foreignIncome, foreignIncomeConditions, foreignTaxConditions, otherInterest,
  dividendsWithoutSlip, politicalContributions, volunteer, fhsa, tuition, studentLoanInterest,
  educatorSupplies, employeeGstRebate, taxInstalments, homeBuyers, homeAccessibility, adoptions,
  skHomeRenovation, skFertility, disabilityAmount, disabilitySupports, donations,
  multigenerationalRenovations, canadaWorkersBenefit, medicalExpenses, otherDues, investmentExpenses,
  clergyResidence, movingExpenses, otherEmploymentIncome, employmentExpenses, capitalGains, homeSales, farmLandSales, capitalGainsDeduction,
  businessInvestmentLoss, nonCapitalLosses, restrictedFarmLosses, netCapitalLosses, supportPayments,
} as const;
export type SectionId = keyof typeof SECTIONS;
export type SectionValues = { readonly [K in SectionId]: (typeof SECTIONS)[K] extends Section<infer T> ? T : never };

export const SECTION_IDS = Object.keys(SECTIONS) as SectionId[];

// "I have none" for every kind, to start an empty set of entries.
export const NO_ENTRIES: Readonly<Record<SectionId, unknown>> =
  Object.fromEntries(SECTION_IDS.map(id => [id, SECTIONS[id].none])) as Record<SectionId, unknown>;

// Runs over every section with its own value. Each value came from the same section's reader.
export function eachSection<R>(values: SectionValues, run: (section: Section<unknown>, value: unknown, id: SectionId) => readonly R[]): R[] {
  return SECTION_IDS.flatMap(id => run(SECTIONS[id] as Section<unknown>, values[id], id));
}

export function feedsOf(values: SectionValues, assigned14500?: Cents): Feed[] {
  const feeds = eachSection(values, (section, value, id) => section.feeds(value, id));
  if (assigned14500 === undefined) return feeds;
  // Use only the allocated amount, including in T929's separate draft and the HBP overflow check.
  const others = feeds.filter(item => item.line !== '14500');
  if (assigned14500) others.push({ line: '14500', input: 'socialAssistance', amount: assigned14500 });
  return others;
}
