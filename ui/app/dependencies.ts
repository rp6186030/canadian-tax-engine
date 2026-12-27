import { boxes, cppWork, pensions, occupationalYear, scopeSources } from './scope-dependencies';
import { ADULT_AGE } from '../../engine/input/sections/t4';
import { seniorBirthYear, turningSeventy, turningSeventyOne } from '../../engine/input/sections/seniors';
import { ids, pageFor, type Page } from './answers';
import { applicableChecks, lastChecks, residence } from './scope';
import { isSlip, slips } from './slips';
import { FOREIGN_PENSION_QUESTIONS } from '../../engine/input/sections/foreignPensions';
import { pensionPoints } from './foreignPensions';
import { dollars } from './entries';
import { fieldAt } from './fields';
import type { Employee } from './employee';

// One entry per stored answer outside the printed slip boxes. [] means
// nothing else supplies this answer. A trailing .* covers a whole topic,
// including its count and selection. # denotes the same row on both sides.
const nothing: string[] = [];
const eligibility = ['birthYear','birthMonth','maritalStatus','statusChangedIn2025','province',
  'residentOfSaskatchewanAllYear','children','hasDependants','benefits.selected','benefits.skip'];
const training = ['birthYear','province','residentOfSaskatchewanAllYear'];
const income = ['t3Slips.*','t5Slips.*','otherInterest.selected','otherInterest.joint','otherInterest.creditedNotReceived',
  'otherInterest.noSlip','dividendsWithoutSlip.*','maritalStatus','statusChangedIn2025','birthYear'];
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
export const dependencies: Record<string, readonly string[]> = {
  first:nothing, last:nothing, province:nothing, birthMonth:nothing, birthYear:nothing,
  maritalStatus:nothing, statusChangedIn2025:nothing, children:nothing,
  hasDependants:nothing, residentOfSaskatchewanAllYear:nothing,
  't5007Slips.#.box13':nothing, 't5007Slips.latest':boxes('t5007Slips','13'),
  'otherInterest.joint':nothing,'otherInterest.noSlip':nothing,'otherInterest.onTaxRefund':nothing,'otherInterest.creditedNotReceived':nothing,
  'dividendsWithoutSlip.joint':nothing,'dividendsWithoutSlip.eligible':nothing,'dividendsWithoutSlip.other':nothing,
  'investmentExpenses.carryingCharges':nothing,'investmentExpenses.interestExpenses':nothing,'investmentExpenses.otherExpenses':nothing,
  'investmentExpenses.meetsConditions':[...expenses,...income,'otherInterest.onTaxRefund','studentLoanInterest','studentLoanInterest.selected','foreignIncome.*','t5013Slips.*'],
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
  'benefits.skip':['benefits.selected'], 'benefits.skippedQuestion':['benefits.selected','benefits.skip'],
  'benefits.stable':eligibility, 'benefits.hasChildren':['children','hasDependants','benefits.selected'],
  'benefits.cgeb':[...eligibility,'benefits.stable','benefits.hasChildren'],
  'benefits.under19Exception':[...eligibility,'benefits.hasChildren'], 'benefits.newcomerInfo':['province','residentOfSaskatchewanAllYear','benefits.selected'],
};
for (const id of Object.keys(slips)) if (isSlip(id)) {
  dependencies[id+'.#.confirmed'] = [id+'.#.**',id+'.selected'];
  dependencies[id+'.#.'+slips[id].check] = id === 't5007Slips'
    ? ['t5007Slips.#.box11','t5007Slips.#.box13','maritalStatus','statusChangedIn2025','partner.*'] : nothing;
}

for (const id of ['t4aOas','t4aP','t4aSlips','t4rifSlips','t4rspSlips']) {
  const list = [id+'.selected',id+'.count'];
  dependencies[id+'.marked'] = list;
  dependencies[id+'.latest'] = [...list,id+'.marked'];
  if (id === 't4aOas' || id === 't4aP') {
    dependencies[id+'.single'] = [...list,id+'.marked'];
    dependencies[id+'.reviewed'] = id === 't4aOas' ? scopeSources.oldAgeSecurity : scopeSources.cppBenefits;
  } else {
    dependencies[id+'.#.reviewed'] = [id+'.selected',id+'.#.**'];
    if (id !== 't4aSlips') dependencies[id+'.#.spousal'] = [id+'.selected','maritalStatus','statusChangedIn2025'];
  }
}

for (const id of ids) dependencies['questions.'+id] = scopeSources[id];
export function beforeEdit(s:Employee) {
  return {year:s.draft.values.birthYear, values:{...s.draft.values}, active:applicableChecks(s.draft,s.chosen)};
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
// A hidden question need not be obsolete. Snapshot only the sources that
// can keep a country's checks alive. Pending ticks cannot make a source
// disappear. The engine alone decides when a question is actually asked.
function creditSources(s: Employee) {
  const {values:v,selected} = s.draft;
  const result = new Set<string>();
  for (const [key,country] of Object.entries(v)) {
    const [id,index,field] = key.split('.');
    if (field !== 'country' && field !== 'foreignCountry' || !selected.some(k => k === id)) continue;
    const at = id + '.' + index + '.';
    const paid = (box:string) => /[1-9]/.test(v[at+box] ?? '');
    if (id === 't5Slips' && paid('box16') || id === 't3Slips' && paid('box34') ||
        id === 'foreignPensions' && paid('taxPaid') && v[at+'sourceExempt'] !== 'true' &&
        (paid('eligibleTax') || !v[at+'eligibleTax'] || v[at+'eligibleTax'] === 'unsure'))
      result.add(country);
  }
  return result;
}

export function invalidateAnswers(s: Employee, change: string, replace = false, before?: ReturnType<typeof beforeEdit>) {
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
  function clear(path: string, page: Page) {
    cleared.add(path);
    delete d.values[path];
    delete d.ticks[path];
    delete d.subjects[path];
    delete d.finished[page];
    if (page === 'scope') s.checked = '';
  }
  if (replace) clear(change,pageFor(change,d.selected) as Page);
  for (const [pattern, sources] of Object.entries(dependencies)) {
    if (pattern.startsWith('questions.') ? d.values[pattern] === undefined : !sources.length) continue;
    const owner = pattern.split('.')[0]!;
    const count = pattern.includes('#') ? d.counts[owner] ?? 0 : 1;
    for (let i = 0; i < count; i++) {
      const path = pattern.replace('#',String(i));
      if (path === change) continue;
      const id = path.slice('questions.'.length);
      const visibilityChanged = path.startsWith('questions.') && before && before.active.has(id) !== after!.has(id);
      if (!visibilityChanged) {
        if (path.startsWith('questions.') && change.endsWith('.confirm')) continue;
        if (!sources.some(src => matches(src.includes('#') ? src.replace('#',String(i)) : src,change))) continue;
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
        if (before && expenses.includes(change) && (path === 't3Conditions' || path === 'foreignIncomeConditions')) {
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
          const boundary = (path === 'jointInvestmentConditions' || id === 'familyDividendTransfers') ? 2025-ADULT_AGE : id === 'tuitionEligibilityUncertain' ? occupationalYear : id === 'partnerPlanContributions' ? turningSeventyOne :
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
        clear(path,pageFor(path,d.selected) as Page);
      }
    }
  }
  if (/^(foreignPensions|t3Slips|t5Slips)\./.test(change)) {
    const countries = creditSources(s);
    for (const key of Object.keys(d.values)) {
      const pension = key.endsWith('.sourceExempt');
      if (!pension && !key.endsWith('.treatyExempt')) continue;
      const at = key.slice(0,key.lastIndexOf('.')+1);
      if (pension && /[1-9]/.test(d.values[at+'taxPaid'] ?? '')) continue;
      const country = d.values[at + (pension ? 'country' : 'foreignCountry')];
      if (country && !countries.has(country)) clear(key,'foreignPensions');
    }
  }
  if (s.checked && s.checked !== JSON.stringify(lastChecks(d,s.chosen))) {
    clear('checked','scope');
  }
  return cleared;
}
