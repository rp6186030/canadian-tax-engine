import { PARTNER_TRANSFER_QUESTIONS as transfers } from '../../engine/input/sections/partnerTransfers';
import { transferKinds } from './family';
import { ids, pageFor, type Draft, type Page } from './answers';
import { checksForEdit, lastChecks, residence } from './scope';
import { isSlip, slips } from './slips';
import type { Employee } from './employee';

// One entry per stored answer outside the printed slip boxes. [] means
// nothing else supplies this answer. A trailing .* covers a whole topic,
// including its count and selection. # denotes the same row on both sides.
const nothing: string[] = [];
const eligibility = ['birthYear','birthMonth','maritalStatus','statusChangedIn2025','province',
  'residentOfSaskatchewanAllYear','children','hasDependants','partner.nickname','benefits.selected','benefits.skip'];
const relationship = ['maritalStatus','statusChangedIn2025','partner.selected'];
const july = [...eligibility,'benefits.hasChildren','benefits.stable'];
const julyChild = [...july,'benefits.children.#.include','benefits.children.#.birthYear','benefits.children.#.birthMonth',
  'benefits.children.#.sharedCustody','benefits.children.#.nickname','benefits.children.count'];
const training = ['birthYear','province','residentOfSaskatchewanAllYear','questions.'+residence];
const income = ['t3Slips.*','t5Slips.*'];
const payroll = ['t4Slips.selected','t4Slips.count'];
export const dependencies: Record<string, readonly string[]> = {
  first:nothing, last:nothing, province:nothing, birthMonth:nothing, birthYear:nothing,
  maritalStatus:nothing, statusChangedIn2025:nothing, children:nothing,
  hasDependants:nothing, residentOfSaskatchewanAllYear:nothing,
  't3Slips.#.joint':nothing, 't5Slips.#.joint':nothing,
  listReviewed:['*.selected'], checked:['scope.changed'],
  't4Slips.#.claim85':['t4Slips.#.box85'], 't4Slips.#.portion85':nothing,
  't5Slips.latest':['t5Slips.*'], 't3Slips.latest':['t3Slips.*'],
  't3Slips.#.treatyExempt':income, 't5Slips.#.treatyExempt':income,
  t3Conditions:income, foreignIncomeConditions:income, foreignTaxConditions:income, jointInvestmentConditions:income,
  deduction:nothing, 'rrsp.unusedContributions':nothing, 'rrsp.contributionsMar4ToDec31of2025':nothing,
  'rrsp.contributionsJan1ToMar2of2026':nothing, 'rrsp.deductionLimit':nothing, 'rrsp.amountToDeduct':nothing,
  'donations.charities':nothing, 'donations.governments':nothing, 'donations.foreignUniversities':nothing,
  'donations.unitedNationsAndForeignCharities':nothing, 'donations.ecologicalAndCultural':nothing,
  'donations.ecologicalFeb2014To2015':nothing,
  'donations.confirm':['donations.*',...payroll,'t4Slips.*.box46'],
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
  'tuition.claimTraining':training, 'tuition.confirm':['tuition.*',...training,'maritalStatus'],
  studentLoanInterest:nothing,
  'partner.nickname':nothing,'partner.netIncome':nothing,'partner.rdspIncome':nothing,'partner.rdspRepayment':nothing,
  'partner.confirm':[...relationship,'partner.rdspIncome','partner.rdspRepayment','partner.hasRdsp','partner.nickname'],
  'partner.hasRdsp':relationship, 'partner.claimPartnerAmount':[...relationship,'partner.netIncome'],
  'partner.caregiver':[...relationship,'partner.netIncome','partner.claimPartnerAmount'],
  'partner.meetsConditions':[...relationship,'partner.claimPartnerAmount','partner.caregiver','partner.nickname','partner.netIncome'],
  'dependentChildren.#.nickname':nothing,'dependentChildren.#.netIncome':nothing,
  'dependentChildren.#.claim':[...relationship,'dependentChildren.selected','dependentChildren.#.netIncome'],
  'dependentChildren.#.disabilityClaim':['dependentChildren.selected'],
  'dependentChildren.claimant':[...relationship,'dependentChildren.selected','dependentChildren.count'],
  eligibleDependantConditions:[...relationship,'dependentChildren.*'],
  'partnerTransfers.claim':[...relationship,'partnerTransfers.selected','dependentChildren.claimant'],
  'partnerTransfers.taxableIncome':nothing,
  'partnerTransfers.confirm':[...relationship,'partnerTransfers.*','dependentChildren.*','partner.netIncome'],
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
  dependencies[id+'.#.'+slips[id].check] = nothing;
}

// Last checks use the same trigger table as the question pages, before
// and after an edit. Always-asked questions have no sources.
const matches = (pattern: string, value: string) => {
  const parts = value.split('.');
  const rule = pattern.split('.');
  return rule.every((part,i) => part === '**' || part === '*' && parts[i] !== undefined || part === parts[i]) &&
    (parts.length === rule.length || pattern.endsWith('.*') || pattern.endsWith('.**'));
};
export function rulesFor(d: Draft, topic: string) {
  const affected = new Set(checksForEdit(d,topic));
  const rules = new Map(Object.entries(dependencies));
  for (const id of ids) rules.set('questions.'+id,affected.has(id) ?
    [topic === 'birthYear' ? topic : topic+'.*'] : nothing);
  return rules;
}

export function invalidateAnswers(s: Employee, change: string, replace = false) {
  const d = s.draft;
  const [topic] = change.split('.');
  const cleared = new Set<string>();
  function clear(path: string, page: Page) {
    cleared.add(path);
    delete d.values[path];
    delete d.ticks[path];
    delete d.subjects[path];
    delete d.finished[page];
    if (page === 'scope') s.checked = '';
  }
  if (replace) clear(change,pageFor(change,d.selected) as Page);
  for (const [pattern, sources] of rulesFor(d,topic!)) {
    if (!sources.length) continue;
    const owner = pattern.split('.')[0]!;
    const count = pattern.includes('#') ? d.counts[pattern.split('.#')[0]!] ?? 0 : 1;
    for (let i = 0; i < count; i++) {
      const path = pattern.replace('#',String(i));
      if (path === change || !sources.some(src => matches(src.replace('#',String(i)),change))) continue;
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
        if (change.endsWith('.treatyExempt') && (sources === income)) continue;
        if (path.startsWith('questions.') && d.values[path] === undefined) continue;
        clear(path,pageFor(path,d.selected) as Page);
      }
    }
  }
  if (s.checked && s.checked !== JSON.stringify(lastChecks(d,s.chosen))) {
    clear('checked','scope');
  }
  return cleared;
}
