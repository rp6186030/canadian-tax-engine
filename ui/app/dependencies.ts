import federal from '../../data/2025/federal.json';
import { usSocialSecurity } from '../../engine/input/sections/foreignPensionTax';
import { incomes, boxes, businessEarnings, cppWork, pensions, occupationalYear, scopeSources } from './scope-dependencies';
import { PARTNER_TRANSFER_QUESTIONS as transfers } from '../../engine/input/sections/partnerTransfers';
import { transferKinds } from './family';
import { ADULT_AGE } from '../../engine/input/sections/t4';
import { seniorBirthYear, turningSeventy, turningSeventyOne } from '../../engine/input/sections/seniors';
import { ids, pageFor, type Page } from './answers';
import { applicableChecks, lastChecks, residence } from './scope';
import { isSlip, slips } from './slips';
import { FOREIGN_PENSION_QUESTIONS } from '../../engine/input/sections/foreignPensions';
import { pensionPoints } from './foreignPensions';
import { dollars } from './entries';
import { fieldAt } from './fields';
import { careRows, transferAt } from './dependants';
import type { Employee } from './employee';

// One entry per stored answer outside the printed slip boxes. [] means
// nothing else supplies this answer. A trailing .* covers a whole topic,
// including its count and selection. # denotes the same row on both sides.
const nothing: string[] = [];
const workersYear = Number(federal.values.cwbLatestBirthDate.date.slice(0,4));
const eligibility = ['birthYear','birthMonth','maritalStatus','statusChangedIn2025','province',
  'residentOfSaskatchewanAllYear','children','hasDependants','benefits.selected','benefits.skip'];
const relationship = ['maritalStatus','statusChangedIn2025','partner.selected'];
const july = [...eligibility,'benefits.hasChildren','benefits.stable'];
const julyChild = [...july,'benefits.children.#.include','benefits.children.#.birthYear','benefits.children.#.birthMonth',
  'benefits.children.#.sharedCustody'];
const training = ['birthYear','province','residentOfSaskatchewanAllYear'];
const investmentAmounts = ['t3Slips.*','t5Slips.*','otherInterest.selected','otherInterest.joint','otherInterest.creditedNotReceived',
  'otherInterest.noSlip','dividendsWithoutSlip.*'];
const income = [...investmentAmounts,'maritalStatus','statusChangedIn2025','birthYear'];
const expenses = ['investmentExpenses.selected','investmentExpenses.carryingCharges','investmentExpenses.interestExpenses','investmentExpenses.otherExpenses'];
const foreign = ['t3Slips.selected','t5Slips.selected','t3Slips.count','t5Slips.count','t3Slips.*.box25','t3Slips.*.box34',
  't3Slips.*.foreignCapitalGains','t3Slips.*.foreignCountry','t5Slips.*.box15','t5Slips.*.box16','t5Slips.*.foreignCountry'];
const award = [...boxes('t4aSlips','105'),'tuition.selected','tuition.monthsFullTime','tuition.monthsPartTime','tuition.disabilityOrImpairment'];
const election = [...cppWork,'birthYear','birthMonth','cppElection.receivedRetirementPensionAllYear'];
const payment = ['foreignPensions.selected','foreignPensions.#.country','foreignPensions.#.kind',
  'foreignPensions.#.amount','foreignPensions.#.taxPaid'];
const exemption = [...payment,'foreignPensions.#.exemptAmount'];
const treaty = [...foreign,...boxes('t3Slips','18','joint'),...boxes('t5Slips','23','joint')];
const payroll = ['t4Slips.selected','t4Slips.count'];
const kids = ['children','dependentChildren.selected','dependentChildren.count','dependentChildren.*.netIncome'];
const taxableAwards = [...boxes('t4aSlips','105'),'scholarships.*'];
const work = [...payroll,'t4Slips.*.box14','t4Slips.*.box87','otherEmploymentIncome.*',...businessEarnings];
const careEarnings = [...work,'t4aP.selected','t4aP.box16','t4aSlips.*.box130',...taxableAwards];
const care = [...relationship,'childCare.selected','childCare.hasOther','childCare.sameIncome','childCare.otherPerson.netIncome',
  ...incomes,'comparison.T778','tuition.selected','tuition.monthsFullTime','tuition.monthsPartTime'];
const workers = [...relationship,'canadaWorkersBenefit.selected'];
const workerClaim = [...workers,'canadaWorkersBenefit.claimBasic','canadaWorkersBenefit.claimDisabilitySupplement'];
export const dependencies: Record<string, readonly string[]> = {
  first:nothing, last:nothing, province:nothing, birthMonth:nothing, birthYear:nothing,
  maritalStatus:nothing, statusChangedIn2025:nothing, children:nothing,
  hasDependants:nothing, residentOfSaskatchewanAllYear:nothing,
  't5007Slips.#.box13':nothing, 't5007Slips.latest':boxes('t5007Slips','13'),
  'otherInterest.joint':nothing,'otherInterest.noSlip':nothing,'otherInterest.onTaxRefund':nothing,'otherInterest.creditedNotReceived':nothing,
  'dividendsWithoutSlip.joint':nothing,'dividendsWithoutSlip.eligible':nothing,'dividendsWithoutSlip.other':nothing,
  'investmentExpenses.carryingCharges':nothing,'investmentExpenses.interestExpenses':nothing,'investmentExpenses.otherExpenses':nothing,
  'investmentExpenses.meetsConditions':[...expenses,...investmentAmounts,'otherInterest.onTaxRefund','studentLoanInterest','studentLoanInterest.selected','foreignIncome.*','t5013Slips.*'],
  taxInstalments:nothing,
  't3Slips.#.joint':nothing, 't5Slips.#.joint':nothing,
  listReviewed:['*.selected'], checked:['scope.changed'],
  't4Slips.#.claim85':['t4Slips.#.box85'], 't4Slips.#.portion85':nothing,
  't5Slips.latest':['t5Slips.*'], 't3Slips.latest':['t3Slips.*'],
  't3Slips.#.treatyExempt':treaty, 't5Slips.#.treatyExempt':treaty,
  'foreignPensions.#.country':nothing, 'foreignPensions.#.kind':nothing,
  'foreignPensions.#.amount':nothing, 'foreignPensions.#.taxPaid':nothing,
  'foreignPensions.#.exemptAmount':nothing, 'foreignPensions.#.eligibleTax':nothing,
  'foreignPensions.#.meetsConditions':payment,
  'foreignPensions.#.longTerm':['foreignPensions.selected','foreignPensions.*.country','foreignPensions.*.kind',
    'foreignPensions.count','residentOfSaskatchewanAllYear','maritalStatus','statusChangedIn2025'],
  'foreignPensions.#.sourceExempt':exemption,
  'foreignPensions.#.taxConditions':[...exemption,'foreignPensions.#.sourceExempt','foreignPensions.#.eligibleTax',
    'foreignPensions.#.longTerm','capitalGains.selected','investmentExpenses.selected'],
  t3Conditions:['t3Slips.*',...expenses], foreignIncomeConditions:[...foreign,...expenses], foreignTaxConditions:foreign, jointInvestmentConditions:income,
  't4aSlips.#.box018Plan':['t4aSlips.selected','t4aSlips.#.box018','birthYear'],
  't4aSlips.#.hasOtherBoxes':['t4aSlips.selected','t4aSlips.#.box016','t4aSlips.#.box018','t4aSlips.#.box024'],
  't4rspSlips.#.hasOtherAmounts':['t4rspSlips.selected','t4rspSlips.#.box28'],
  't4rspSlips.#.meetsConditions':['t4rspSlips.selected','t4rspSlips.#.box16','t4rspSlips.#.box22',
    't4rspSlips.*.box25','t4rspSlips.#.box27','t4rspSlips.count'],
  pensionFromSpouseDeath:[...pensions,...boxes('t4rspSlips','18','34','40','hasOtherAmounts'),
    ...boxes('t4rifSlips','18','30','36'),'maritalStatus','statusChangedIn2025'],
  'cppElection.receivedRetirementPensionAllYear':['t4aP.selected','t4aP.box14','t4aP.box23'],
  'cppElection.status':election, 'cppElection.month':[...election,'cppElection.status'],
  'scholarships.program':award, 'scholarships.fullTimeExempt':nothing,
  'scholarships.partTimeAwards':nothing, 'scholarships.partTimeCosts':nothing,
  'scholarships.meetsConditions':[...award,'scholarships.*','tuition.canadianFees','tuition.foreignFees'],
  deduction:nothing, 'rrsp.unusedContributions':nothing, 'rrsp.contributionsMar4ToDec31of2025':nothing,
  'rrsp.contributionsJan1ToMar2of2026':nothing, 'rrsp.deductionLimit':nothing, 'rrsp.amountToDeduct':nothing,
  'donations.charities':nothing, 'donations.governments':nothing, 'donations.foreignUniversities':nothing,
  'donations.unitedNationsAndForeignCharities':nothing, 'donations.ecologicalAndCultural':nothing,
  'donations.ecologicalFeb2014To2015':nothing,
  'donations.confirm':['donations.*',...payroll,'t4Slips.*.box46'],
  'rdspRepayment.hasIncome':[...boxes('t4aSlips','131'),'rdspRepayment.selected'],
  'rdspRepayment.repaid':[...boxes('t4aSlips','131'),'rdspRepayment.selected','rdspRepayment.hasIncome'],
  'rdspRepayment.amount':nothing,
  'rdspRepayment.meetsConditions':[...boxes('t4aSlips','131'),'rdspRepayment.selected','rdspRepayment.hasIncome','rdspRepayment.repaid','rdspRepayment.amount'],
  'disabilityAmount.meetsConditions':['disabilityAmount.selected','birthYear','medicalExpenses.selected',
    'medicalExpenses.attendantOrFacilityCare','medicalExpenses.expenses','otherDependants.selected','otherDependants.count','otherDependants.*.medicalClaim','otherDependants.*.medicalExpenses'],
  'disabilitySupports.paid':nothing,'disabilitySupports.reimbursed':nothing,'disabilitySupports.schoolWeeks':nothing,
  'disabilitySupports.otherEarnedIncome':['disabilitySupports.selected',...boxes('t4aSlips','hasOtherBoxes'),'t4eSlips.selected','t4eSlips.count','t4eSlips.*.box17','t4eSlips.*.box33'],
  'disabilitySupports.meetsConditions':['disabilitySupports.selected','disabilitySupports.paid','disabilitySupports.reimbursed',
    'disabilitySupports.schoolWeeks',...work,'tuition.selected','tuition.monthsPartTime','tuition.monthsFullTime',
    'medicalExpenses.selected','medicalExpenses.expenses','medicalExpenses.attendantOrFacilityCare',
    'otherDependants.selected','otherDependants.count','otherDependants.*.medicalClaim','otherDependants.*.medicalExpenses'],
  'medicalExpenses.expenses':nothing,
  'medicalExpenses.forOthers':['medicalExpenses.expenses','medicalExpenses.selected'],
  'medicalExpenses.attendantOrFacilityCare':['medicalExpenses.expenses','medicalExpenses.selected'],
  'medicalExpenses.wageLossPlanIncome':['medicalExpenses.selected',...payroll,'t4Slips.*.box14'],
  'medicalExpenses.meetsConditions':['medicalExpenses.*',...payroll,'t4Slips.*.box85','t4Slips.*.claim85','t4Slips.*.portion85'],
  'tuition.canadianFees':nothing, 'tuition.foreignFees':nothing,
  'tuition.unusedFederal':nothing, 'tuition.unusedSaskatchewan':nothing, 'tuition.trainingCreditLimit':nothing,
  'tuition.trainingCreditClaimed':nothing, 'tuition.transferredOut':nothing,
  'tuition.monthsFullTime':nothing, 'tuition.monthsPartTime':nothing,
  'tuition.disabilityOrImpairment':nothing, 'tuition.transfer':['maritalStatus'],
  'tuition.claimTraining':training, 'tuition.confirm':['tuition.*',...training,'questions.'+residence,'maritalStatus'],
  studentLoanInterest:nothing,
  'supportPayments.direction':nothing,
  'supportPayments.paid.total':nothing, 'supportPayments.paid.childSupport':nothing,
  'supportPayments.received.total':nothing, 'supportPayments.received.childSupport':nothing,
  'supportPayments.received.ownSupportDue':['supportPayments.selected','supportPayments.direction','supportPayments.received.total','supportPayments.received.childSupport'],
  'supportPayments.meetsConditions':['supportPayments.*',...relationship,'partner.claimPartnerAmount'],
  'childCare.hasOther':[...relationship,'childCare.selected','dependentChildren.count','dependentChildren.selected'],
  'childCare.sameIncome':[...relationship,'childCare.selected','childCare.hasOther','partner.netIncome','dependentChildren.count','dependentChildren.selected'],
  'dependentChildren.#.careGroup':['childCare.selected','dependentChildren.selected','dependentChildren.#.netIncome','dependentChildren.#.disabilityClaim'],
  'childCare.expenses':nothing, 'childCare.otherPerson.netIncome':nothing,
  'childCare.exceptions':[...care,'dependentChildren.count','dependentChildren.selected'],
  'childCare.otherPerson.claimed':nothing,'childCare.otherPerson.situation.weeks':nothing,'childCare.otherPerson.situation.partTimeMonths':nothing,
  'childCare.study.fullTimeWeeks':nothing,'childCare.study.months':nothing,
  // T778 line 6 also uses CPP disability, taxable awards and apprenticeship
  // grants. A change to these can matter even if both net incomes stay put.
  'childCare.meetsConditions':[...careEarnings,...care,...kids,'dependentChildren.*.careGroup','dependentChildren.*.claim','dependentChildren.claimant',
    'dependentChildren.*.disabilityClaim','childCare.*','questions.childCareStudy','questions.childCareAbroad',
    'questions.childCareDisability','questions.childCareOvernight','residentOfSaskatchewanAllYear','province'],
  'canadaWorkersBenefit.claimBasic':workers,
  'canadaWorkersBenefit.claimDisabilitySupplement':['canadaWorkersBenefit.selected','tuition.disabilityOrImpairment','tuition.selected'],
  'canadaWorkersBenefit.partner.isEligibleSpouse':[...workers,...kids],
  'canadaWorkersBenefit.partner.workingIncome':nothing,
  'canadaWorkersBenefit.partner.hasDisabilityTaxCredit':[...workers,'canadaWorkersBenefit.partner.isEligibleSpouse',...kids],
  'canadaWorkersBenefit.hasEligibleDependant':[...workerClaim,...kids,'dependentChildren.*.claim','dependentChildren.claimant'],
  'canadaWorkersBenefit.includeExemptIncome':[...workerClaim,...payroll,'t4Slips.*.box87'],
  'canadaWorkersBenefit.meetsConditions':[...workerClaim,...work,...taxableAwards,...kids,'birthYear','province','residentOfSaskatchewanAllYear',
    'canadaWorkersBenefit.hasEligibleDependant','canadaWorkersBenefit.includeExemptIncome','canadaWorkersBenefit.partner.isEligibleSpouse',
    'tuition.selected','tuition.monthsFullTime','tuition.disabilityOrImpairment','childCare.study.fullTimeWeeks','childCare.selected',
    'dependentChildren.*.claim','dependentChildren.claimant'],
  'canadaWorkersBenefit.advancedBasic':nothing,'canadaWorkersBenefit.advancedDisability':nothing,
  'canadaWorkersBenefit.partner.advancedBasic':nothing,
  'canadaWorkersBenefit.reportsBoth':[...workerClaim,'canadaWorkersBenefit.advancedBasic','canadaWorkersBenefit.partner.advancedBasic'],
  'canadaWorkersBenefit.confirm':[...workers,'canadaWorkersBenefit.advancedBasic','canadaWorkersBenefit.advancedDisability','canadaWorkersBenefit.partner.advancedBasic'],
  'partner.nickname':nothing,'partner.netIncome':nothing,'partner.rdspIncome':nothing,'partner.rdspRepayment':nothing,
  'partner.confirm':[...relationship,'partner.rdspIncome','partner.rdspRepayment','partner.hasRdsp'],
  'partner.hasRdsp':relationship, 'partner.claimPartnerAmount':[...relationship,'partner.netIncome'],
  'partner.caregiver':[...relationship,'partner.netIncome','partner.claimPartnerAmount'],
  'partner.meetsConditions':[...relationship,'partner.claimPartnerAmount','partner.caregiver','partner.netIncome'],
  'dependentChildren.#.disability.caregiverAmount':['dependentChildren.selected','dependentChildren.#.disabilityClaim'],
  'dependentChildren.#.transferClaim':['dependentChildren.selected','dependentChildren.#.disabilityClaim'],
  'dependentChildren.#.disability.transfer.line98':nothing,'dependentChildren.#.disability.transfer.saskatchewanRow35':nothing,
  'dependentChildren.#.disability.transfer.taxableIncome':nothing,'dependentChildren.#.disability.transfer.careExpenses':nothing,
  'dependentChildren.#.careShare':nothing,
  'dependentChildren.#.careChecked':['dependentChildren.#.careShare','dependentChildren.selected','childCare.selected','dependentChildren.#.transferClaim','dependentChildren.#.disabilityClaim',
    'dependentChildren.#.disability.transfer.careExpenses','dependentChildren.#.careGroup','comparison.21400'],
  'dependentChildren.#.disability.meetsConditions':['childCare.removed','dependentChildren.selected','dependentChildren.#.disabilityClaim','dependentChildren.#.transferClaim','dependentChildren.#.disability.caregiverAmount',
    'dependentChildren.#.disability.transfer.careExpenses','dependentChildren.#.disability.transfer.line98','dependentChildren.#.disability.transfer.saskatchewanRow35','dependentChildren.#.disability.transfer.taxableIncome',
    'dependentChildren.#.claim','dependentChildren.#.netIncome',...relationship,
    'partnerTransfers.claim','partnerTransfers.use.childCaregiver','partnerTransfers.federal.childCaregiver','supportPayments.*','medicalExpenses.attendantOrFacilityCare'],
  'otherDependants.#.adultClaim':nothing,'otherDependants.#.tuitionClaim':nothing,'otherDependants.#.medicalClaim':nothing,
  'otherDependants.#.eligibleClaim':['otherDependants.#.adultClaim',...relationship,'otherDependants.#.care.netIncome'],
  'otherDependants.#.transferClaim':['otherDependants.#.adultClaim'],
  'otherDependants.#.care.netIncome':nothing,'otherDependants.#.care.transfer.line98':nothing,
  'otherDependants.#.care.transfer.taxableIncome':nothing,'otherDependants.#.care.transfer.saskatchewanRow35':nothing,
  'otherDependants.#.medicalExpenses':nothing,'otherDependants.#.line109':nothing,'otherDependants.#.tuitionTransferred':nothing,
  'otherDependants.#.care.eligibleDependant.caregiver':['otherDependants.#.adultClaim','otherDependants.#.eligibleClaim','otherDependants.#.care.netIncome',...relationship],
  'otherDependants.#.care.federalCaregiver':['otherDependants.#.adultClaim','otherDependants.#.eligibleClaim','otherDependants.#.care.netIncome',...relationship],
  'otherDependants.#.care.saskatchewanAmount':['otherDependants.#.adultClaim','otherDependants.#.eligibleClaim','otherDependants.#.care.netIncome',...relationship],
  'otherDependants.#.care.eligibleDependant.meetsConditions':['otherDependants.selected','otherDependants.#.adultClaim','otherDependants.#.eligibleClaim',
    'otherDependants.#.care.eligibleDependant.caregiver','otherDependants.#.care.netIncome','otherDependants.#.care.saskatchewanAmount',...relationship,'supportPayments.*','dependentChildren.*.claim'],
  'otherDependants.#.care.meetsConditions':['otherDependants.selected','otherDependants.#.care.*','otherDependants.#.transferClaim','otherDependants.#.adultClaim',
    'otherDependants.#.eligibleClaim','otherDependants.#.medicalClaim','otherDependants.#.medicalExpenses',...relationship,'supportPayments.*'],
  otherDependantsConditions:['otherDependants.selected','otherDependants.count','otherDependants.*.medicalClaim','otherDependants.*.medicalExpenses',
    'otherDependants.*.line109','otherDependants.*.tuitionClaim','otherDependants.*.tuitionTransferred',...relationship,'medicalExpenses.expenses','medicalExpenses.selected'],
  'dependentChildren.#.nickname':nothing,'dependentChildren.#.netIncome':nothing,
  'dependentChildren.#.claim':[...relationship,'dependentChildren.selected','dependentChildren.#.netIncome'],
  'dependentChildren.#.disabilityClaim':['dependentChildren.selected'],
  'dependentChildren.claimant':[...relationship,'dependentChildren.selected','dependentChildren.lastMarkedRemoved'],
  'dependentChildren.earlierClaim':[...relationship,'dependentChildren.selected','dependentChildren.count','dependentChildren.*.netIncome','partner.claimPartnerAmount'],
  'dependentChildren.#.included':[...relationship,'dependentChildren.selected','dependentChildren.claimant'],
  eligibleDependantConditions:[...relationship,'dependentChildren.selected','dependentChildren.count','dependentChildren.*.claim','dependentChildren.*.netIncome','dependentChildren.*.disabilityClaim'],
  'partnerTransfers.claim':[...relationship,'partnerTransfers.selected','dependentChildren.claimant','dependentChildren.selected'],
  'partnerTransfers.taxableIncome':nothing, 'partnerTransfers.childCount':nothing,
  'partnerTransfers.confirm':[...relationship,'partnerTransfers.*','dependentChildren.*.included','dependentChildren.claimant','dependentChildren.selected','dependentChildren.markedRemoved','partner.netIncome'],
  'benefits.ccb':july,'benefits.cgebPartner':[...july,'benefits.cgeb','partner.netIncome'],
  'benefits.partnerSplitIncome':[...july,'benefits.ccb','benefits.cgeb','partner.netIncome'],
  'benefits.children.#.nickname':nothing,'benefits.children.#.birthYear':nothing,'benefits.children.#.birthMonth':nothing,
  'benefits.children.#.include':['benefits.hasChildren','benefits.selected'],
  'benefits.children.#.sharedCustody':['benefits.children.#.include','benefits.hasChildren'],
  'benefits.children.#.ccb':[...julyChild,'benefits.ccb'],
  'benefits.children.#.cgeb':[...julyChild,'benefits.cgeb','benefits.cgebPartner','benefits.under19Exception'],
  'benefits.children.#.disabilityTaxCredit':[...julyChild,'benefits.ccb','benefits.children.#.ccb'],
  'benefits.children.#.birthdayOnFirst':[...julyChild,'benefits.ccb','benefits.cgeb','benefits.children.#.ccb','benefits.children.#.cgeb'],
  'benefits.skip':['benefits.selected'], 'benefits.skippedQuestion':['benefits.selected','benefits.skip'],
  'benefits.stable':eligibility, 'benefits.hasChildren':['children','hasDependants','benefits.selected'],
  'benefits.cgeb':[...eligibility,'benefits.stable','benefits.hasChildren'],
  'benefits.under19Exception':[...eligibility,'benefits.hasChildren'], 'benefits.newcomerInfo':['province','residentOfSaskatchewanAllYear','benefits.selected'],
};
for (const region of ['federal','saskatchewan'] as const) for (const key of Object.keys(transfers[region]))
  dependencies['partnerTransfers.'+region+'.'+key] = nothing;
for (const key of Object.keys(transferKinds)) dependencies['partnerTransfers.use.'+key] = [...relationship,'partnerTransfers.claim'];
for (const id of Object.keys(slips)) if (isSlip(id)) {
  dependencies[id+'.#.confirmed'] = [id+'.#.**',id+'.selected'];
  dependencies[id+'.#.'+slips[id].check] = id === 't5007Slips'
    ? ['t5007Slips.#.box11','t5007Slips.#.box13','maritalStatus','statusChangedIn2025','partner.selected'] : nothing;
}

for (const id of ['t4aOas','t4aP','t4aSlips','t4rifSlips','t4rspSlips']) {
  const list = [id+'.selected',id+'.count'];
  dependencies[id+'.marked'] = list;
  dependencies[id+'.latest'] = [...list,id+'.marked'];
  if (id === 't4aOas' || id === 't4aP') {
    dependencies[id+'.single'] = [...list,id+'.marked'];
    dependencies[id+'.reviewed'] = id === 't4aOas' ? scopeSources.oldAgeSecurity : [...scopeSources.cppBenefits,'t4aP.box21'];
  } else {
    dependencies[id+'.#.reviewed'] = [id+'.selected',id+'.#.**'];
    if (id !== 't4aSlips') dependencies[id+'.#.spousal'] = [id+'.selected','maritalStatus','statusChangedIn2025'];
  }
}

for (const id of ids) dependencies['questions.'+id] = scopeSources[id];
export function beforeEdit(s:Employee) {
  return {selected:[...s.draft.selected], countries: creditSources(s),year:s.draft.values.birthYear, values:{...s.draft.values}, active:applicableChecks(s.draft,s.chosen)};
}

// An incomplete year cannot reach Review. Compare the next complete edit
// with the last valid year, even when the person deletes all four digits.
// After reloading an incomplete year there is no trusted baseline, so the
// completed correction reopens all year-dependent answers.
const editingYear = new WeakMap<Employee, ReturnType<typeof beforeEdit>>();
const validYear = (year?: string) => /^[1-9]\d{3}$/.test(year ?? '') && Number(year) <= 2025;

// Keep the starting value with the draft so a reload can settle the same
// edit. The live value can still reveal a follow-up while the person types.
export type Edit = { path: string; original: string | null };
export function validEdit(edit: Edit, d: Employee['draft']) {
  return !!edit && typeof edit.path === 'string' && Object.hasOwn(d.values, edit.path) &&
    (edit.original === null || typeof edit.original === 'string') &&
    ['money','number','string','percent'].includes(String(fieldAt(edit.path)));
}

export function typeValue(s: Employee, path: string, text: string) {
  if (s.edit && s.edit.path !== path) settleEdit(s);
  s.edit ??= { path, original: s.draft.values[path] ?? null };
  s.draft.values[path] = text;
}

export function settleEdit(s: Employee) {
  const cleared = new Set<string>();
  if (!s.edit) return cleared;
  const {path,original} = s.edit;
  delete s.edit;
  const d = s.draft, text = d.values[path]!;
  if (original === null) delete d.values[path];
  else d.values[path] = original;
  const kind = fieldAt(path);
  const parsed = (v: string) => kind === 'money' ? dollars(v) ?? v :
    kind === 'number' && path !== 'birthYear' && /^\d+$/.test(v) && Number.isSafeInteger(Number(v)) ? String(Number(v)) : v;
  // Retain the original spelling too. It can be part of a signed review.
  if (parsed(original ?? '') === parsed(text)) return cleared;
  const before = beforeEdit(s);
  d.values[path] = text;
  delete d.finished[pageFor(path,d.selected) as Page];
  return invalidateAnswers(s,path,false,before);
}

const matches = (pattern: string, value: string) => {
  if (pattern === value) return true;
  if (!pattern.includes('*')) return false;
  if (pattern[0] !== '*' && !value.startsWith(pattern.slice(0,pattern.indexOf('*')))) return false;
  const parts = value.split('.');
  const rule = pattern.split('.');
  return rule.every((part,i) => part === '**' || part === '*' && parts[i] !== undefined || part === parts[i]) &&
    (parts.length === rule.length || pattern.endsWith('.*') || pattern.endsWith('.**'));
};
// Both family and treaty checks keep their evidence independently of
// visibility. A pending confirmation is not itself a change to the facts.
export function answerChanged(d: Employee['draft'], key:string, facts:string, previous?:string) {
  return d.values[key] !== undefined && (d.subjects[key] ?? previous) !== facts;
}

// A country can have several credit sources. A move changes both lists
// even when both countries still have eligible tax. Withholding alone
// never counts. The engine decides whether to show the actual question.
function creditSources(s: Employee) {
  const {values:v,selected} = s.draft;
  const result = new Map<string,number>();
  for (const [key,country] of Object.entries(v)) {
    const [id,index,field] = key.split('.');
    if (field !== 'country' && field !== 'foreignCountry' || !selected.some(k => k === id)) continue;
    const at = id + '.' + index + '.';
    const paid = (box:string) => /[1-9]/.test(dollars(v[at+box] ?? '') ?? '');
    if (id === 'foreignPensions') {
      const kind = v[at+'kind'];
      if (kind === 'socialSecurity' && usSocialSecurity({country,kind}) ||
          !paid('taxPaid') || !paid('eligibleTax') || v[at+'sourceExempt'] === 'true' ||
          (paid('amount') && dollars(v[at+'amount']!) === dollars(v[at+'exemptAmount'] ?? ''))) continue;
    } else if (id === 't3Slips' ? !paid('box34') : !paid('box16')) continue;
    result.set(country,(result.get(country) ?? 0)+1);
  }
  return result;
}

const treatyBoxes = {
  t3Slips:['foreignCountry','joint','box18','box25','box34','foreignCapitalGains'],
  t5Slips:['foreignCountry','joint','box23','box15','box16'],
  foreignPensions:['country','kind','amount','exemptAmount','taxPaid'],
};
function treatyFacts(values:Record<string,string>, key:string, countries:ReturnType<typeof creditSources>) {
  const [id,index] = key.split('.');
  const at = id + '.' + index + '.';
  const facts = treatyBoxes[id as keyof typeof treatyBoxes].map(box=>values[at+box]);
  return JSON.stringify([id,facts,countries.has(facts[0] ?? '')]);
}

export function invalidateAnswers(s: Employee, change: string, replace = false, before?: ReturnType<typeof beforeEdit>, removedRow?:number) {
  const d = s.draft;
  const cleared = new Set<string>();
  if (change === 'birthYear' && before) {
    if (!validYear(d.values.birthYear)) {
      if (validYear(before.year)) editingYear.set(s,before);
      return cleared;
    }
    before = editingYear.get(s) ?? before;
    editingYear.delete(s);
    if (before.year === d.values.birthYear) return cleared;
  }
  const after = before && applicableChecks(d,s.chosen);
  // A source can leave the return without the person editing its box.
  // Match the former paths against other pages, before a sibling moves
  // into that position. A surviving row keeps its own answers.
  const topic=change.split('.')[0]!;
  const removed=change.endsWith('.selected') && before?.selected.some(id=>id===topic) && !d.selected.some(id=>id===topic);
  const prefix=removed ? topic : removedRow!==undefined ? change.slice(0,-6)+'.'+removedRow : undefined;
  const gone=prefix && before ? Object.keys(before.values).filter(k=>{
    if (k!==prefix && !k.startsWith(prefix+'.')) return false;
    const v=before.values;
    if (v['supportPayments.direction']==='paid' && (k==='supportPayments.direction' || k.startsWith('supportPayments.received.'))) return false;
    if (k==='medicalExpenses.attendantOrFacilityCare' && v[k]==='false') return false;
    if (k==='otherInterest.joint' && v[k]==='false') return false;
    if (/^dependentChildren\.\d+\.claim$/.test(k) && v[k]==='none') return false;
    if (k==='partnerTransfers.use.childCaregiver' || k==='partnerTransfers.federal.childCaregiver')
      return v['partnerTransfers.claim']!=='false' && v['partnerTransfers.use.childCaregiver']!=='false';
    return true;
  }) : [];
  const affected=new Set<string>();
  if (removed && topic==='childCare' && before) {
    const partial=careRows(d).some(i=>!transferAt(d,i));
    for (let i=0;i<(d.counts.dependentChildren ?? 0);i++) {
      const at='dependentChildren.'+i+'.';
      // A saved share belongs only to a confirmed partial allocation.
      // A total alone cannot tell us how much belonged to this child.
      if (partial && before.values[at+'careChecked']==='true' &&
          dollars(before.values[at+'careShare'] ?? '')==='0.00') continue;
      const total=d.subjects[at+'careChecked'] ?? before.values['childCare.expenses'];
      if (before.values[at+'careGroup']!=='outside' && before.values[at+'disability.transfer.careExpenses']!==undefined &&
          /[1-9]/.test(total ?? '')) affected.add(at);
    }
  }
  function clear(path: string, page: Page) {
    cleared.add(path);
    delete d.values[path];
    delete d.ticks[path];
    if (!(path.endsWith('.careChecked') && !d.selected.includes('childCare') && d.subjects[path]==='removed'))
      delete d.subjects[path];
    delete d.finished[page];
    if (page === 'scope') s.checked = '';
  }
  if (replace) clear(change,pageFor(change,d.selected) as Page);
  for (const [pattern, sources] of Object.entries(dependencies)) {
    if (pattern.startsWith('questions.') ? d.values[pattern] === undefined : !sources.length) continue;
    const owner = pattern.split('.')[0]!;
    const count = pattern.includes('#') ? d.counts[pattern.split('.#')[0]!] ?? 0 : 1;
    for (let i = 0; i < count; i++) {
      const path = pattern.replace('#',String(i));
      if (path === change) continue;
      const id = path.slice('questions.'.length);
      const visibilityChanged = path.startsWith('questions.') && before && before.active.has(id) !== after!.has(id);
      if (!visibilityChanged) {
        // The first explicit exclusion confirms the same condition
        // already reviewed for this child's disability transfer.
        // With T778, the later care page reviews this figure separately.
        if (path.endsWith('.disability.meetsConditions') && change.endsWith('.transfer.careExpenses') && d.selected.includes('childCare')) continue;
        if (path.endsWith('.disability.meetsConditions') && change==='medicalExpenses.attendantOrFacilityCare' &&
            before && before.values['medicalExpenses.attendantOrFacilityCare']===undefined && d.values[change]==='false') continue;
        // Declining all transfers can hide an earlier 30500 amount.
        // A first answer with no caregiver transfer cannot remove one.
        if (path.endsWith('.disability.meetsConditions') && change==='partnerTransfers.claim' && before &&
            before.values['partnerTransfers.use.childCaregiver']!=='true') continue;
        if (path==='questions.otherIncome' && change==='supportPayments.direction' && before &&
            (before.values[change]==='paid')===(d.values[change]==='paid')) continue;
        // Schedule 6's study limit does not apply with an eligible dependant.
        if (path==='canadaWorkersBenefit.meetsConditions' && change==='childCare.study.fullTimeWeeks' &&
            d.values['canadaWorkersBenefit.hasEligibleDependant']==='true') continue;
        // Without another supporting person there is no income comparison.
        // School attendance is still relevant in its own right.
        if (d.values['childCare.hasOther']==='false' && ['questions.childCareStudy','childCare.meetsConditions'].includes(path) &&
            (change.startsWith('rdspRepayment.') || ['disabilitySupports.paid','disabilitySupports.reimbursed'].includes(change))) continue;
        if (change!=='disabilitySupports.schoolWeeks' && change!=='disabilitySupports.selected' &&
            d.values['childCare.hasOther']==='true' && (d.subjects['questions.childCareStudy'] || d.subjects['childCare.exceptions']) && change!=='partner.netIncome' &&
            ['questions.childCareStudy','childCare.exceptions','childCare.meetsConditions'].includes(path) &&
            incomes.some(src=>matches(src,change)) && !(path==='childCare.meetsConditions' &&
              careEarnings.some(src=>matches(src,change)))) continue;
        if (path.startsWith('questions.') && change.endsWith('.confirm')) continue;
        if (!sources.some(src => {
          if (src==='childCare.removed' && affected.has('dependentChildren.'+i+'.')) return true;
          const rule=src.includes('#') ? src.replace('#',String(i)) : src;
          // A removed child affects the household claim only if marked.
          // changeChild sends markedRemoved for that case.
          if (removedRow!==undefined && sources.includes('dependentChildren.markedRemoved') &&
              (rule==='dependentChildren.*.included' || rule==='dependentChildren.*.claim')) return false;
          return matches(rule,change) || owner!==topic && gone.some(k=>matches(rule,k));
        })) continue;
        if (before && path.endsWith('.treatyExempt')) {
          const [slip,row,key] = change.split('.');
          const at = slip + '.' + row + '.';
          // Adding a blank copy cannot affect another slip. On removal
          // surviving answers follow their slip. Check lost countries below.
          if (!key || !path.startsWith(at) && (key !== 'foreignCountry' ||
              ![before.values[change],d.values[change]].includes(d.values[path.replace(/treatyExempt$/,'foreignCountry')]))) continue;
        }
        // Tax paid is a separate statement. A withholding correction
        // alone does not change the kind of payment or its destination.
        if (pattern === 'foreignPensions.#.meetsConditions' && change.endsWith('.taxPaid') && before) {
          const points = pensionPoints(FOREIGN_PENSION_QUESTIONS.meetsConditions);
          const tax = points.findIndex(p=>p.text.startsWith('I included all foreign income tax'));
          if (tax !== -1 && d.ticks[path]) {
            delete d.ticks[path][points[tax]!.text];
            cleared.add(path+'-'+tax);
            delete d.finished.foreignPensions;
            continue;
          }
        }
        // U.S. Social Security history covers every such pension, but
        // adding a different pension does not change that history.
        if (before && path.endsWith('.longTerm') && change.startsWith('foreignPensions.') && !change.endsWith('.selected')) {
          const history = (v:Record<string,string>) => Object.keys(v).filter(key => /^foreignPensions\.\d+\.kind$/.test(key) &&
            v[key] === 'socialSecurity' && v[key.replace(/kind$/,'country')] === 'USA').length;
          if (!change.startsWith(owner+'.'+i+'.') && history(before.values) === history(d.values)) continue;
        }
        // An age or family change cannot reopen a sole owner's slip
        // when there was no joint answer to reconsider.
        if (path==='jointInvestmentConditions' && removed && topic==='otherInterest' &&
            before?.values['otherInterest.joint']==='false') continue;
        if (path === 'jointInvestmentConditions' && d.values[path] === undefined && !d.ticks[path]) continue;
        if (before && path === 'investmentExpenses.meetsConditions' && /\.(latest|treatyExempt|hasOtherBoxesOrCodes)$/.test(change)) continue;
        if (before && expenses.includes(change) && (path === 't3Conditions' || path === 'foreignIncomeConditions')) {
          const positive = (values:Record<string,string>) => expenses.slice(1).some(box=>/[1-9]/.test(values[box] ?? ''));
          if (!positive(before.values) && !positive(d.values)) continue;
          const points = d.ticks[path];
          for (const text of Object.keys(points ?? {})) if (text.includes('not claiming') && text.includes('expense')) {
            delete points![text];
            delete d.finished[pageFor(path,d.selected) as Page];
          }
          continue;
        }
        // The LLP total spans all slips with box 25. A slip with HBP
        // alone has no statement about the LLP total.
        if (before && pattern === 't4rspSlips.#.meetsConditions' &&
            (change === 't4rspSlips.count' || change.endsWith('.box25'))) {
          const own = 't4rspSlips.'+i+'.box25';
          if (own !== change && !/[1-9]/.test(d.values[own] ?? '')) continue;
          if (change === 't4rspSlips.count') {
            const llp = (v:Record<string,string>) => Object.keys(v).filter(k=>k.startsWith('t4rspSlips.') &&
              k.endsWith('.box25') && /[1-9]/.test(v[k] ?? '')).length;
            if (llp(before.values) === llp(d.values)) continue;
          }
        }
        // A correction to a positive withholding does not change whether
        // tax was entered. The slip copy itself must still be reviewed.
        if (before && path.startsWith('questions.') && /^(t4aOas\.box2[23]|t4aP\.box22|t4aSlips\.\d+\.box022|t4rifSlips\.\d+\.box28|t4rspSlips\.\d+\.box30)$/.test(change)
            && /[1-9]/.test(before.values[change] ?? '') && /[1-9]/.test(d.values[change] ?? '')) continue;
        if (change === 'birthYear' && before && validYear(before.year)) {
          if (path.endsWith('.box018Plan') && (Number(before.year) <= seniorBirthYear) === (Number(d.values.birthYear) <= seniorBirthYear)) continue;
          if (path.startsWith('cppElection.') || id === 'cpt30ElectionOrRevocation') {
            const band = (year:number) => year < turningSeventy ? -1 : year === turningSeventy ? 0 :
              year < seniorBirthYear ? 1 : year === seniorBirthYear ? 2 : 3;
            if (band(Number(before.year)) === band(Number(d.values.birthYear))) continue;
          }
          const boundary = path === 'disabilityAmount.meetsConditions' ? 2025-ADULT_AGE :
          path === 'canadaWorkersBenefit.meetsConditions' ? workersYear :
            (path === 'jointInvestmentConditions' || id === 'familyDividendTransfers') ? 2025-ADULT_AGE : id === 'tuitionEligibilityUncertain' ? occupationalYear : id === 'partnerPlanContributions' ? turningSeventyOne :
            ['minorT5Dividends','interestFromPrivateDebtor','familyTransferInterest','capitalGainsSplitIncome','splitIncome'].includes(id) ? 2025-ADULT_AGE : undefined;
          // Turning 71 also changes early-next-year contributions.
          if (boundary) {
            const group = (year:number) => year > boundary ? 1 : year === boundary && boundary === turningSeventyOne ? 0 : -1;
            if (group(Number(before.year)) === group(Number(d.values.birthYear))) continue;
          }
        }
        if ((change.endsWith('.latest') || change.endsWith('.box16') && change.startsWith('t3Slips.') ||
            change.endsWith('.box21') && change.startsWith('t5Slips.')) &&
            ['jointInvestmentConditions','t3Conditions'].includes(path)) continue;
      }
      if (path === 'checked') {
        s.checked = '';
        delete d.finished.scope;
      } else if (path === 'listReviewed') {
        s.list = '';
        delete d.finished.pick;
      } else if (isSlip(owner) && path.endsWith('.confirmed')) {
        if (change.endsWith('.treatyExempt')) continue;
        s.slips[owner][i] = '';
        clear(path,owner);
      } else {
        // A treaty answer on the pension page is not an amendment to
        // the investment slip. Keep that earlier page complete.
        if (change.endsWith('.treatyExempt') && (sources === income || path === 't3Conditions' || path.endsWith('.latest'))) continue;
        if (path in d.values || path in d.ticks || path in d.subjects) clear(path,pageFor(path,d.selected) as Page);
      }
    }
  }
  for (const at of affected) d.subjects[at+'careChecked']='removed';
  if (/^(foreignPensions|t3Slips|t5Slips)\./.test(change)) {
    const countries = creditSources(s);
    for (const key of Object.keys(d.values)) {
      const pension = key.endsWith('.sourceExempt');
      if (!pension && !key.endsWith('.treatyExempt')) continue;
      const at = key.slice(0,key.lastIndexOf('.')+1);
      if (pension && /[1-9]/.test(d.values[at+'taxPaid'] ?? '')) continue;
      const country = d.values[at + (pension ? 'country' : 'foreignCountry')];
      const facts = treatyFacts(d.values,key,countries);
      // Keep the last complete evidence across a required blank. A
      // confirmed zero is decisive even beside Social Security withholding.
      if (change.endsWith('.eligibleTax') && !replace && !dollars(d.values[change] ?? '')) {
        if (before) d.subjects[key] ??= treatyFacts(before.values,key,before.countries);
        continue;
      }
      const moved = change.endsWith('.count');
      const prior = before && treatyFacts(moved ? d.values : before.values,key,before.countries);
      // A new withholding on the same return leaves an existing treaty
      // answer intact. Moving a taxed source changes both country groups.
      const movedSource = before && country && /\.(country|foreignCountry)$/.test(change) &&
        before.countries.get(country) !== countries.get(country);
      if (key !== change && (movedSource || country && !countries.has(country) || before && answerChanged(d,key,facts,prior)))
        clear(key,'foreignPensions');
      else if (country) d.subjects[key] = facts;
    }
  }
  if (s.checked && s.checked !== JSON.stringify(lastChecks(d,s.chosen))) {
    clear('checked','scope');
  }
  return cleared;
}
