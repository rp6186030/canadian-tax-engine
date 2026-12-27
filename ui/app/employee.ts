import { needsMedical, medicalHelp } from './disability';
import { formatDollars } from '../../engine/money';
import { checkThreshold, checkCareTotals, forAnyone, transferAt } from './dependants';
import { earlierAmounts, earlierCause, foreign, foreignTick } from './foreignPensions';
import { isPensionRows, isPension, isPensionList, isPaper, pensionDraft, pensionSteps, awards, election, prefixes, exceptions, latestCopy, noWork, rolloverBoxes, singleCopy, paperSignature, deathOwner, present, type PensionStep, type PensionList } from './pensions';
import { careChecks } from './working-family';
import { careIncomes, comparisonFacts } from './comparisons';
import { coupled, included, claimant } from './family';
import { statusChangedIn2025 } from '../../engine/input/sections/partner';
import { DEPENDANTS_REASON } from '../../engine/input/scope';
import { answerChanged, beforeEdit, invalidateAnswers, validEdit, type Edit } from './dependencies';
import { INVESTMENT_EXPENSES_REASON } from '../../engine/input/sections/investmentExpenses';
import { claims, savings, claimFields, isClaim, projectClaims } from './claims';
import { OTHER_BOX_REASON } from '../../engine/input/sections/t4';
import { MARITAL_STATUSES, type Problem } from '../../engine/input/types';
import { QUESTIONS, RESIDENCY_REASON } from '../../engine/input/scope';
import { subject, newDraft, validDraft, type Draft } from './answers';
import { finish, dollars, checkSlips, controls, unfinished } from './entries';
import { supported } from './forms';
import { amended, latest, reportBox, exemptions, fieldsFor, isSlip, signature, slips, spec, type SlipId } from './slips';
export { slipSignature } from './forms';
import { estimate } from './estimate';
import { hasWork, calculatedChecks, lastChecks, listSignature, unchangedList, resetLegacyChecks, residence, reviewed, scopeValues, titles } from './scope';

const {otherInterest,dividendsWithoutSlip,...laterClaims} = claims;
export const steps = {
  about: 'About you', year: 'Your year', pick: 'Your slips', t4Slips: 'T4 · Employment income',
  t5Slips: 'T5 · Investment income', t3Slips: 'T3 · Trust income', ...savings, t4eSlips: 'T4E · Employment insurance', t5007Slips:'T5007 · Statement of Benefits',
  ...pensionSteps, rrsp: 'RRSP contributions', ...laterClaims, scope: 'Last checks', review: 'Review', result: 'Your estimate', next: 'What to do next',
};
export type Step = keyof typeof steps;
export const order = (s: Employee) => {
  const route = (Object.keys(steps) as Step[]).filter(step =>
    step === 'cppElection' ? election(s.draft) : !supported(step) || s.chosen.includes(step) || (step === 'scholarships' && awards(s.draft)));
  if (s.chosen.includes('childCare')) {
    route.splice(route.indexOf('childCare'),1);
    route.splice(route.indexOf('review'),0,'childCare');
  }
  return route;
};
export const reviewSteps = (s: Employee) => order(s).filter(k => k !== 'review' && k !== 'result' && k !== 'next');
export const provinces = ['Alberta', 'British Columbia', 'Manitoba', 'New Brunswick', 'Newfoundland and Labrador',
  'Northwest Territories', 'Nova Scotia', 'Nunavut', 'Ontario', 'Prince Edward Island', 'Quebec', 'Saskatchewan', 'Yukon'];
const other = 'hasOtherBoxesOrCodes';
export const hasPremiums = (s: Employee) => s.chosen.includes('t4Slips') && s.slips.t4Slips.some((_, i) => !!s.draft.values['t4Slips.' + i + '.box85']);
export const about = ['province', 'birthYear', 'birthMonth', 'residentOfSaskatchewanAllYear',
  'questions.' + residence, 'maritalStatus', 'statusChangedIn2025', 'children', 'hasDependants'];
export type Employee = {
  edit?: Edit; otherKeys?: number[]; nextOther?: number; childKeys?: number[]; nextChild?: number; compared?: string; version: 5; draft: Draft; province: string; children: string; chosen: string[]; list: string;
  slips: Record<SlipId, string[]>; deduction: string; checked: string; place: Step; part: number;
};
export function fresh(): Employee {
  return { otherKeys:[], nextOther:0, childKeys:[], nextChild:0, compared:'', version: 5, draft: newDraft(), province: '', children: '', chosen: [], list: '', deduction: '',
    slips: { t4Slips: [], t5Slips: [], t3Slips: [], t4eSlips: [], t5007Slips: [] },
    checked: '', place: 'about', part: 0 };
}
// The storage reader calls migrate only when this check fails.
export function validEmployee(raw: unknown): raw is Employee {
  return readable(raw) && raw.nextChild!==undefined && raw.nextOther!==undefined;
}
function readable(raw: unknown): raw is Employee {
  if (!raw || typeof raw !== 'object') return false;
  const s = raw as Employee;
  if (s.version !== 5 || !validDraft(s.draft) || Object.keys(s).some(k => k !== 'edit' && !Object.hasOwn(fresh(), k)) ||
    (Object.hasOwn(s,'edit') && !validEdit(s.edit!, s.draft))) return false;
  const d = s.draft;
  const others=d.counts.otherDependants ?? 0;
  if (s.nextOther===undefined ? others || s.otherKeys!==undefined :
    !Number.isSafeInteger(s.nextOther) || s.nextOther<0 || s.nextOther>=Number.MAX_SAFE_INTEGER ||
    !Array.isArray(s.otherKeys) || s.otherKeys.length!==others || new Set(s.otherKeys).size!==others ||
    s.otherKeys.some(k=>!Number.isSafeInteger(k) || k<0 || k>=s.nextOther!)) return false;
  return (s.childKeys===undefined || Array.isArray(s.childKeys) && (!s.childKeys.length || s.childKeys.length===d.counts.dependentChildren) &&
    new Set(s.childKeys).size===s.childKeys.length && s.childKeys.every(k=>Number.isSafeInteger(k) && k>=0)) &&
    (s.nextChild===undefined || Number.isSafeInteger(s.nextChild) && s.nextChild>=0 && s.nextChild<Number.MAX_SAFE_INTEGER &&
      (s.childKeys?.length ? s.childKeys.every(k=>k<s.nextChild!) : s.nextChild>=(d.counts.dependentChildren ?? 0))) &&
    (s.compared===undefined || typeof s.compared==='string' && /^\d{0,16}$/.test(s.compared)) &&
    ['', ...provinces].includes(s.province) && ['', 'true', 'false'].includes(s.children) &&
    Array.isArray(s.chosen) && s.chosen.every(id => typeof id === 'string' && Object.hasOwn(titles, id)) &&
    new Set(s.chosen).size === s.chosen.length && typeof s.list === 'string' && typeof s.checked === 'string' &&
    typeof s.place === 'string' && Object.hasOwn(steps, s.place) && Number.isSafeInteger(s.part) && s.part >= 0 &&
    ['', 'maximum', 'amount'].includes(s.deduction) &&
    !!s.slips && typeof s.slips === 'object' && Object.keys(s.slips).every(isSlip) &&
    Object.keys(slips).every(id => {
      const rows = s.slips[id as SlipId];
      return Array.isArray(rows) && rows.every(v => typeof v === 'string') && rows.length === (d.counts[id] ?? 0);
    }) && d.selected.join() === s.chosen.filter(supported).join() &&
    Object.keys(d.counts).every(key => isSlip(key) || isPensionRows(key) || key === 'otherDependants' || key === 'dependentChildren' || key === 'benefits.children') && !Object.keys(d.parts).length &&
    [d.ticks,d.subjects].every(record=>Object.keys(record).every(k => foreignTick(k) || shared.includes(k) || claimTicks.includes(k) ||
      /^dependentChildren\.\d+\.disability\.meetsConditions$|^otherDependants\.\d+\.care\.(eligibleDependant\.)?meetsConditions$/.test(k) ||
      record===d.subjects && /^dependentChildren\.\d+\.careChecked$/.test(k) ||
      /^benefits\.children\.\d+\.(ccb|cgeb)$/.test(k) || record===d.subjects && (careAnswers.includes(k) || k.endsWith('.treatyExempt') || k.endsWith('.sourceExempt') || calculatedChecks.some(id=>k==='questions.'+id)))) &&
    Object.keys(d.values).every(k => {
      if (['benefits.stable','benefits.cgeb','benefits.ccb','benefits.cgebPartner'].includes(k))
        return d.values[k] === 'unsure' || ['benefits.ccb','benefits.cgeb'].includes(k) && d.values[k] === 'skip';
      if (k.startsWith('benefits.children.')) return /^benefits\.children\.\d+\.(include|birthYear|birthMonth|sharedCustody|disabilityTaxCredit|birthdayOnFirst)$/.test(k);
      if (k === 'dependentChildren.earlierClaim') return ['','yes','no','unsure'].includes(d.values[k]!);
      if (k === 'dependentChildren.claimant') return ['','me','partner','neither'].includes(d.values[k]!);
      if (k.endsWith('.careGroup')) return /^dependentChildren\.\d+\.careGroup$/.test(k);
      if (k.startsWith('dependentChildren.')) return /^dependentChildren\.\d+\.(netIncome|claim|included|disabilityClaim|careShare|careChecked|transferClaim|disability\.(caregiverAmount|transfer\.(careExpenses|taxableIncome|saskatchewanRow35|line98)))$/.test(k);
      if (k.startsWith('otherDependants.')) return !k.endsWith('.meetsConditions');
      if (['childCare.meetsConditions','canadaWorkersBenefit.meetsConditions','supportPayments.meetsConditions','partner.meetsConditions'].includes(k)) return false;
      if (k.startsWith('benefits.')) return ['benefits.partnerSplitIncome','benefits.skippedQuestion','benefits.under19Exception','benefits.newcomerInfo','benefits.hasChildren','benefits.skip'].includes(k);
      if (['rdspRepayment.meetsConditions','disabilityAmount.meetsConditions','disabilitySupports.meetsConditions','medicalExpenses.meetsConditions','tuition.livedInSaskatchewanAtEndOf2024'].includes(k)) return false;
      return about.includes(k) || k === 'jointInvestmentConditions' || k === 'pensionFromSpouseDeath' || k.startsWith('questions.') || supported(k.split('.')[0]!);
    });
}

// Keep the original bytes for the lock comparison. The first edit writes v5.
export function migrate(raw: unknown): Employee | undefined {
  if (!raw || typeof raw !== 'object') return;
  const legacy = raw as Employee;
  if (!Array.isArray(legacy.slips) && legacy.slips && typeof legacy.slips === 'object' && !Object.hasOwn(legacy.slips,'t5007Slips')) {
    const next=migrate({ ...legacy, slips:{ ...legacy.slips, t5007Slips:[] } });
    if (next && unchangedList(next.chosen,next.list)) next.list=listSignature(next.chosen);
    // A previous Yes may refer only to code 77. Excluding an already
    // entered repayment cannot change an earlier No to Yes.
    const benefits='questions.benefitsOutsideSlips';
    if (next?.draft.values[benefits]==='true') invalidateAnswers(next,benefits,true);
    else if (next?.draft.finished.scope) {
      // The saved page includes even hidden prompts. Translate just the
      // reviewed opening. Every other word still has to match on resume.
      next.draft.finished.scope=next.draft.finished.scope.replace(
        'Did you receive or repay any of these benefits in 2025 that are missing from the T4E and T5007 slips you entered? Answer yes if you are unsure.',
        QUESTIONS.benefitsOutsideSlips.ask.split('\n')[0]!);
    }
    return next;
  }
  const s=readEmployee(raw);
  if (s && s.nextChild===undefined) {
    const keys=s.childKeys;
    s.nextChild=keys?.length ? Math.max(...keys)+1 : s.draft.counts.dependentChildren ?? 0;
    // A pre-counter build may have saved a comparison for a removed child
    // whose number is about to be reused. Keep the rows and claimant.
    const paths=calculatedChecks.map(id=>'questions.'+id);
    if (keys || s.compared || paths.some(k=>k in s.draft.subjects || k in s.draft.values)) {
      for (const path of paths) invalidateAnswers(s,path,true);
      s.compared='';
    }
  }
  if (s && s.nextOther===undefined) {
    // Released drafts stored [lines, child keys]. A single eligible
    // child was the only child who could contribute to those lines.
    const path='questions.otherPersonSplitIncome';
    const saved=s.draft.subjects[path];
    if (saved) {
      try {
        const [lines,keys]=JSON.parse(saved);
        if (!Array.isArray(lines) || !Array.isArray(keys) || keys.length>1 ||
            keys.length!==lines.filter(line=>line.startsWith('Child · ')).length ||
            keys.some(key=>!s.childKeys?.includes(key))) throw Error();
        s.draft.subjects[path]=JSON.stringify(lines.map(line=>line.replace(/^Child · /,'Child '+keys[0]+' · ')));
      } catch { invalidateAnswers(s,path,true); }
    }
    s.otherKeys=[];
    s.nextOther=0;
    // The old question asked only about a claim, not DTC approval.
    for (let i=0;i<(s.draft.counts.dependentChildren ?? 0);i++)
      invalidateAnswers(s,'dependentChildren.'+i+'.disabilityClaim',true);
    if (s.chosen.includes('otherDependants')) changeChild(s,'otherDependants');
  }
  return s;
}

function readEmployee(raw:unknown):Employee|undefined {
  if (readable(raw)) return raw;
  if (!raw || typeof raw !== 'object') return;
  // The released v4 only wrote the four slips and RRSPs. An unreleased
  // claims file might include stale eligibility answers, even if deselected.
  const prior = raw as Omit<Employee,'version'> & { version:number };
  if (prior.version === 5 && validDraft(prior.draft) && Array.isArray(prior.chosen)) {
    // Previous releases let people mark unavailable topics without a form.
    const added = prior.chosen.filter(id=>supported(id) && !prior.draft.selected.some(key=>key===id));
    if (added.length && added.every(id=>isClaim(id) || isPension(id) || id==='t5007Slips') && readable({...prior,chosen:prior.chosen.filter(id=>!added.some(key=>key===id))})) {
      const upgraded:Employee = {...prior,version:5,list:'',checked:'',place:'pick',part:0};
      upgraded.draft=structuredClone(prior.draft);
      for (const id of added) choose(upgraded,id,true);
      syncFamily(upgraded);
      return upgraded;
    }
  }
  if (prior.version === 4) {
    const d = prior.draft;
    const shipped = (id:string) => isSlip(id) || id === 'rrsp';
    if (!validDraft(d) || !Array.isArray(prior.chosen) || prior.chosen.some(id=>typeof id !== 'string') ||
        !readable({...prior,version:5,chosen:prior.chosen.filter(id=>!isClaim(id) && !isPension(id) && id!=='t5007Slips')}) ||
        !d.selected.every(shipped) || isClaim(prior.place) ||
        !Object.keys(d.finished).every(page => shipped(page) || ['about','year','pick','scope'].includes(page)) ||
        !Object.keys(d.counts).every(isSlip) ||
        !Object.keys(d.displayNames).every(k=>k==='first'||k==='last') ||
        ![...Object.keys(d.ticks),...Object.keys(d.subjects)].every(k=>shared.includes(k)) ||
        Object.keys(d.values).some(k=>!about.includes(k) && !k.startsWith('questions.') &&
          (!shipped(k.split('.')[0]!) || k.endsWith('.portion85')))) return;
    const next = { ...prior, version:5 as const, draft:{...d,values:{...d.values},finished:{...d.finished},selected:prior.chosen.filter(supported)},
      list:'',checked:'',place:'pick' as const };
    for (const id of next.draft.selected) if (isPensionRows(id)) next.draft.counts[id] = 1;
    if (next.draft.selected.includes('t5007Slips')) resize(next,1,'t5007Slips');
    resetLegacyChecks(next.draft);
    if (readable(next)) return next;
    return;
  }
  const old = raw as Omit<Employee, 'version'|'slips'|'deduction'> & { version: number; slips: string[] };
  if (old.version !== 2 || !validDraft(old.draft) || !Array.isArray(old.slips) ||
      !old.slips.every(v => typeof v === 'string') || !Array.isArray(old.chosen) ||
      old.draft.selected.join() !== (old.chosen.includes('t4Slips') ? 't4Slips' : '') ||
      Object.keys(old.draft.counts).some(id => id !== 't4Slips') || Object.keys(old.draft.ticks).length ||
      Object.keys(old.draft.values).some(k => !about.includes(k) && !k.startsWith('questions.') && !k.startsWith('t4Slips.')) ||
      Object.hasOwn(old, 'deduction')) return;
  const next = { ...old, version: 5, slips: { ...fresh().slips, t4Slips: old.slips.map(() => '') }, deduction: '' };
  if (!readable({ ...next, chosen: old.chosen.filter(id => !supported(id) || id === 't4Slips') })) return;
  next.draft.selected = old.chosen.filter(supported);
  if (!readable(next)) return;
  for (const id of next.draft.selected) {
    if (isSlip(id) && !next.slips[id].length) resize(next, 1, id);
    if (isPensionRows(id)) next.draft.counts[id] = 1;
  }
  resetLegacyChecks(next.draft);
  next.list = next.checked = '';
  next.place = 'pick';
  delete next.draft.finished.t4Slips;
  return next;
}

const claimTicks = ['rdspRepayment.meetsConditions','disabilityAmount.meetsConditions','disabilitySupports.meetsConditions','otherDependantsConditions','supportPayments.meetsConditions','childCare.meetsConditions','canadaWorkersBenefit.meetsConditions','medicalExpenses.meetsConditions','benefits.stable','benefits.cgeb','benefits.ccb',
  'benefits.cgebPartner','partner.meetsConditions','eligibleDependantConditions'];
const shared = ['t3Conditions','foreignIncomeConditions','foreignTaxConditions','jointInvestmentConditions'];

export const checks = (s: Employee) => lastChecks(s.draft, s.chosen);
export function choose(s: Employee, id: string, yes: boolean) {
  const previous = beforeEdit(s);
  s.chosen = yes ? [...new Set([...s.chosen, id])] : s.chosen.filter(k => k !== id);
  s.draft.selected = s.chosen.filter(supported);
  invalidateAnswers(s,id+'.selected',false,previous);
  if (!supported(id)) return;
  delete s.draft.finished[id];
  if (yes && id==='otherDependants' && s.nextOther!==undefined && !s.draft.counts.otherDependants) changeChild(s,id);
  if (yes && isPensionRows(id)) s.draft.counts[id] ||= 1;
  if (yes && id === 'dependentChildren' && !s.draft.counts.dependentChildren) changeChild(s,'dependentChildren');
  if (yes && isSlip(id) && !s.slips[id].length) resize(s, 1, id);
}
export function syncFamily(s: Employee) {
  for (const [id,required] of [['partner',coupled(s.draft)],['dependentChildren',s.children === 'true']] as const)
    if (s.chosen.includes(id) !== required) choose(s,id,required);
  if (s.children==='true' && !s.draft.counts.dependentChildren) changeChild(s,'dependentChildren');
  if (coupled(s.draft) && s.children === 'true' && !s.chosen.includes('partnerTransfers')) choose(s,'partnerTransfers',true);
  if (!coupled(s.draft) && s.chosen.includes('partnerTransfers')) choose(s,'partnerTransfers',false);
}

export function startJulyList(d: Draft) {
  if (d.counts['benefits.children']) return;
  const count = d.selected.includes('dependentChildren') ? d.counts.dependentChildren ?? 0 : 0;
  d.counts['benefits.children'] = count || 1;
  for (let i = 0; i < count; i++) d.displayNames['july'+i] = d.displayNames['child'+i] ?? '';
}

// Each list has its own rows. Removing one keeps the other list intact.
export function changeChild(s: Employee, id: 'dependentChildren'|'otherDependants'|'benefits', remove?: number) {
  const d = s.draft;
  const list = id === 'benefits' ? 'benefits.children' : id;
  const nick = id === 'benefits' ? 'july' : 'child';
  const count = d.counts[list] ?? 0;
  if (remove === undefined && count >= 9999) return;
  const previous = beforeEdit(s);
  const marked = remove!==undefined && id==='dependentChildren' &&
    (d.values[list+'.'+remove+'.included']==='true' || d.values[list+'.'+remove+'.claim']==='childAmount');
  if (remove !== undefined) {
    if (remove < 0 || remove >= count) return;
    for (const record of [d.values,d.ticks,d.subjects]) {
      const move: typeof record = {};
      for (const key of Object.keys(record)) if (key.startsWith(list+'.')) {
        const [index,...rest] = key.slice(list.length+1).split('.');
        const box=rest.join('.');
        if (!box || Number(index) < remove) continue;
        if (Number(index) > remove) move[list+'.'+(Number(index)-1)+'.'+box] = record[key]!;
        delete record[key];
      }
      Object.assign(record,move);
    }
    if (id!=='otherDependants') for (let i=remove; i<count-1; i++) d.displayNames[nick+i] = d.displayNames[nick+(i+1)] ?? '';
    for (const key of Object.keys(d.subjects)) if (key.startsWith(list+'.') && !key.endsWith('.careChecked')) d.subjects[key] = subject(d,key);
    if (id!=='otherDependants') delete d.displayNames[nick+(count-1)];
    if (count === 1 && id==='benefits') invalidateAnswers(s,'benefits.hasChildren',true);
  }
  // Keep a local row identity when indices move. No name becomes part of
  // the comparison and removing an unmarked sibling changes no claimant.
  if (id==='otherDependants') {
    if (remove===undefined) s.otherKeys!.push(s.nextOther!++);
    else s.otherKeys!.splice(remove,1);
  }
  if (id==='dependentChildren') {
    const keys=s.childKeys?.length ? s.childKeys : Array.from({length:count},(_,i)=>i);
    // Upgrade an older draft before removing anything. A deleted child
    // can still be the person named in a saved split-income check.
    s.nextChild ??= Math.max(-1,...keys)+1;
    if (remove===undefined) keys.push(s.nextChild++);
    else keys.splice(remove,1);
    s.childKeys=keys;
  }
  d.counts[list] = count + (remove === undefined ? 1 : -1);
  invalidateAnswers(s,list+'.count',false,previous,remove);
  if (marked) {
    invalidateAnswers(s,'dependentChildren.markedRemoved');
    if (coupled(d) && !included(d)) invalidateAnswers(s,'dependentChildren.lastMarkedRemoved');
  }
  delete d.finished[id];
}

export function resize(s: Employee, count: number, id: SlipId | PensionList | typeof foreign = 't4Slips', remove = count) {
  if (count < 1 || count > 9999) return;
  const rows = isSlip(id) ? s.slips[id] : prefixes(s.draft,id);
  const previousCount=rows.length;
  const previous = beforeEdit(s);
  if (count < rows.length) {
    const values = s.draft.values;
    const moved: typeof values = {};
    for (const [path, value] of Object.entries(values)) if (path.startsWith(id + '.')) {
      const [,index,...key] = path.split('.');
      if (!Number.isInteger(Number(index)) || Number(index) < remove) continue;
      delete values[path];
      if (Number(index) > remove) moved[id + '.' + (Number(index)-1) + '.' + key.join('.')] = value;
    }
    Object.assign(values, moved);
    // Move treaty evidence with its owner, including a surviving investment.
    for (const key of Object.keys(s.draft.subjects)) if (key.startsWith(id+'.') &&
        (key.endsWith('.sourceExempt') || key.endsWith('.treatyExempt'))) delete s.draft.subjects[key];
    // Move a surviving pension's own ticks with its amounts. Never
    // transfer the removed pension's answers to its neighbour.
    if (id === foreign) {
      const {ticks,subjects} = s.draft;
      const shifted: typeof ticks = {};
      for (const path of Object.keys(ticks)) {
        const [,index,key] = path.split('.');
        if (!foreignTick(path) || Number(index) < remove) continue;
        if (Number(index) > remove && subjects[path] === path)
          shifted[foreign + '.' + (Number(index) - 1) + '.' + key] = ticks[path]!;
        delete ticks[path];
        delete subjects[path];
      }
      Object.assign(ticks,shifted);
      for (const path of Object.keys(shifted)) subjects[path] = path;
    }
    rows.splice(remove, 1);
  } else while (rows.length < count) rows.push('');
  s.draft.counts[id] = count;
  invalidateAnswers(s,id+'.count',false,previous,count < previousCount ? remove : undefined);
  delete s.draft.finished[id];
}

// A person's confirmations only supply blanks on this temporary copy.
export function withBlanks(s: Employee, values: Draft['values'] = { ...s.draft.values }): Draft {
  for (const id of s.draft.selected) if (isSlip(id)) s.slips[id].forEach((saved, i) => {
    if (saved !== signature(id)) return;
    for (const key of fieldsFor(id)) {
      if ((id === 't4Slips' && (key === 'box10' || key === 'box14')) || key === spec(id).check || key === 'joint') continue;
      values[id + '.' + i + '.' + key] ??= exemptions.includes(key) ? 'false' : '';
    }
  });
  if (s.deduction === 'maximum') values['rrsp.amountToDeduct'] = '';
  const draft = { ...s.draft, values, counts: { ...s.draft.counts } };
  projectClaims(draft);
  return pensionDraft(draft);
}

export function followUps(s: Employee, step: Step) {
  return controls(withBlanks(s)).filter(c => c.page === step && (c.path === 'jointInvestmentConditions' || c.statements || c.path.endsWith('.treatyExempt')));
}

export function issues(s: Employee, step: Step): Problem[] {
  const v = s.draft.values;
  const errors: Problem[] = [];
  const add = (field: string, message: string) => errors.push({ field, message });
  if (step === 'about') {
    if (!s.province) add('province', 'Choose the province or territory you lived in.');
    else if (s.province !== 'Saskatchewan') add('province', RESIDENCY_REASON.message);
    else {
      for (const key of about.slice(1)) {
        const value = key === 'children' ? s.children : v[key];
        if (key === 'birthYear') {
          if (!/^\d{4}$/.test(value ?? '') || Number(value) < 1000 || Number(value) > 2025)
            add(key, 'Enter a four-digit birth year no later than 2025.');
        } else if (key === 'birthMonth') {
          if (!/^(?:[1-9]|1[012])$/.test(value ?? '')) add(key, 'Choose your birth month.');
        } else if (key === 'maritalStatus') {
          if (!MARITAL_STATUSES.some(status => status === value)) add(key, 'Choose your marital status.');
        } else if (value !== 'true' && value !== 'false') add(key, 'Answer yes or no.');
        else if (key === 'hasDependants' && value === 'true') add(key, DEPENDANTS_REASON.message);
        else if (key === 'statusChangedIn2025' && value === 'true')
          add(key,statusChangedIn2025.reasons(true,key,{taxYear:2025,birthYear:Number(v.birthYear),birthMonth:Number(v.birthMonth)})[0]!.message);
        else if (key === 'residentOfSaskatchewanAllYear' && value === 'false') add(key, RESIDENCY_REASON.message);
      }
    }
  } else if (step === 'pick') {
    for (const id of s.chosen) if (!supported(id))
      add('topic-' + id, titles[id] + ' is not in the app yet. BrightTax cannot estimate a return that includes it.');
    if (s.chosen.includes('childCare') && s.children !== 'true')
      add('topic-childCare','For child care, first list the children in About you.');
    if (coupled(s.draft) !== s.chosen.includes('partner'))
      add('topic-partner','Check your marital status in About you. Married and common-law partners need a partner page.');
    if ((s.children === 'true') !== s.chosen.includes('dependentChildren'))
      add('topic-dependentChildren','Check your answer about dependent children in About you.');
    if (s.chosen.includes('partnerTransfers') && !coupled(s.draft))
      add('topic-partnerTransfers','Partner transfers need a spouse or common-law partner at year-end. Check About you.');
    if (coupled(s.draft) && s.children === 'true' && !s.chosen.includes('partnerTransfers'))
      add('topic-partnerTransfers','Check transfers from your partner, even if neither of you expects an unused child amount.');
    if (s.chosen.includes('cppElection') && !hasWork(s.chosen)) add('topic-cppElection', noWork);
    if (!reviewed()) add('list', 'The questions have changed. This version cannot give an estimate.');
    else if (s.list !== listSignature(s.chosen)) add('list', 'Open the whole list and confirm it before continuing.');
  } else if (step === 'rrsp') {
    for (const p of checkSlips(withBlanks(s), step)) if (p.field !== 'rrsp.amountToDeduct' || s.deduction === 'amount') errors.push(p);
    if (!s.deduction) add('deduction', 'Choose the maximum or enter how much you want to deduct.');
    else if (s.deduction === 'amount' && !v['rrsp.amountToDeduct'])
      add('rrsp.amountToDeduct', 'Enter the amount to deduct, including 0.00 for none.');
  } else if (isPension(step)) {
    return pensionIssues(withBlanks(s),step);
  } else if (isClaim(step)) {
    if (step === 'partnerTransfers' && v['partnerTransfers.claim'] === 'true' && s.children === 'true' &&
        v['dependentChildren.claimant'] === 'partner' && dollars(v['partnerTransfers.saskatchewan.dependentChildren'] ?? '') === '0.00')
      add('partnerTransfers.saskatchewan.dependentChildren','You said your partner claims the children. Copy their full line 58210 or check Dependent children.');
    if (step === 'partner' && v['partner.caregiver'] === 'true' && v['partner.claimPartnerAmount'] !== 'true')
      add('partner.caregiver','Choose the partner amount too so Schedule 5 can work out the caregiver amount.');
    if (step === 'benefits' && v['benefits.skip'] !== 'true' && v['benefits.hasChildren'] === 'true' &&
        claimFields(s.draft,step).some(c => c.path.endsWith('.include')) &&
        !Array.from({length:s.draft.counts['benefits.children'] ?? 0},(_,i) => v['benefits.children.'+i+'.include']).some(value => value !== 'false'))
      add('benefits.hasChildren','Include a child in the July list or change the answer about children.');
    if (step === 'dependentChildren' && coupled(s.draft) && ['me','partner'].includes(v[claimant] ?? '') &&
        !included(s.draft) && Array.from({length:s.draft.counts.dependentChildren ?? 0},(_,i)=>v['dependentChildren.'+i+'.included']).every(mark=>mark==='false'))
      add(claimant,'Include at least one child, or choose Neither of us claims it.');
    if (step === 'dependentChildren' && !s.draft.counts.dependentChildren)
      add('children','List each dependent child or correct About you.');
    if (step==='tuition' && v['tuition.disabilityOrImpairment']==='false' && s.draft.selected.includes('disabilityAmount')) {
      const approval=claimFields(s.draft,'disabilityAmount')[0]!;
      if (s.draft.ticks[approval.path]?.[approval.statements![0]!])
        add('tuition.disabilityOrImpairment','You confirmed CRA approval for 2025 on Disability amount for yourself. Check that answer and Schedule 11 box 32005 together.');
    }
    if (step==='disabilitySupports' && needsMedical(s.draft)) add('disabilitySupports.paid',medicalHelp);
    if (step==='childCare' && careTransfers(s)) checkCareTotals(s.draft,ownCare(s)?.deduction,add);
    if (step==='otherDependants') {
      if (!s.draft.counts.otherDependants) add('otherDependants','List a dependant or deselect this topic.');
      if (forAnyone(s.draft,'medicalClaim') && s.chosen.includes('t4Slips') && !s.chosen.includes('medicalExpenses'))
        add('otherDependants.'+s.otherKeys!.findIndex((_,i)=>v['otherDependants.'+i+'.medicalClaim']==='true')+'.medicalClaim',
          'Add Medical expenses for the wage-loss question on line 45200. Enter 0.00 on line 33099 if you have no claim there.');
      if (s.chosen.includes('medicalExpenses') && v['medicalExpenses.forOthers'] &&
          (v['medicalExpenses.forOthers']==='true')!==forAnyone(s.draft,'medicalClaim'))
        add('otherDependants.0.medicalClaim','Check your answer about line 33199 on Medical expenses against the people listed here.');
      let eligible=s.chosen.includes('dependentChildren') && !coupled(s.draft) && Object.keys(v).some(k=>/^dependentChildren\.\d+\.claim$/.test(k) && v[k]==='eligibleDependant');
      for (let i=0;i<(s.draft.counts.otherDependants ?? 0);i++) {
        const at='otherDependants.'+i+'.';
        if (v[at+'medicalClaim']==='true' && v[at+'adultClaim']==='true')
          checkThreshold(v[at+'care.netIncome'],v[at+'line109'],message=>add(at+'line109',message));
        if (v[at+'adultClaim']==='true' && v[at+'eligibleClaim']==='true') {
          if (eligible) add(at+'eligibleClaim','Choose only one eligible dependant across both lists.');
          if (coupled(s.draft)) add(at+'eligibleClaim','BrightTax cannot estimate an eligible dependant claim with a partner at year-end.');
          eligible=true;
        }
        if (['adultClaim','tuitionClaim','medicalClaim'].every(k=>v[at+k]==='false'))
          add(at+'adultClaim','Choose a claim or remove this person.');
      }
    }
    const problems = checkSlips(withBlanks(s), step);
    if ((step === 'dividendsWithoutSlip' || step === 'otherInterest') && followUps(s,step).length && v.jointInvestmentConditions !== 'true')
      add('jointInvestmentConditions',v.jointInvestmentConditions ? 'Check each owner’s contributions and share. A family gift, loan or transfer can change who reports the income, gain or loss. Ask the CRA if unsure.' : 'Choose an answer before continuing.');
    for (const c of claimFields(s.draft, step)) {
      if (c.derived) continue;
      if (c.statements && !v[c.path]) {
        const unseen = c.statements.findIndex(text => !Object.hasOwn(s.draft.ticks[c.path] ?? {}, text));
        if (unseen >= 0) add(c.path + '-' + unseen, 'Review these statements before continuing.');
        else if (problems.some(p => p.field === c.path)) add(c.path + '-0', 'Review these statements again.');
        continue;
      }
      const issue = problems.find(p => p.field === c.path);
      if (c.path === 'childCare.otherPerson.netIncome' && !v[c.path]) add(c.path,'Check both incomes before continuing. Do not guess.');
      else if (c.path.endsWith('.joint') && v[c.path] === 'unsure')
        add(c.path,'Check what share belongs to you before entering a joint amount. BrightTax cannot decide the split.');
      else if (step === 'investmentExpenses' && c.path.endsWith('.meetsConditions') && v[c.path] && v[c.path] !== 'true')
        add(c.path,INVESTMENT_EXPENSES_REASON.message);
      else if (c.path === 'partner.netIncome' && !v[c.path]) add(c.path,'Check your partner’s line 23600 before continuing. Enter 0.00 only if the amount was zero.');
      else if (c.label && !c.optional && !v[c.path] && (!issue || ['taxInstalments','investmentExpenses','otherInterest','dividendsWithoutSlip'].includes(step)))
        add(c.path, 'Enter the amount, including 0.00 if none.');
      else if (issue) errors.push(issue);
      else if (c.choices && !c.choices.includes(v[c.path] ?? '')) add(c.path, 'Choose one of these answers.');
    }
  } else if (isSlip(step)) {
    const rows = s.slips[step];
    if (!rows.length) add('topic-' + step, 'Enter at least one slip.');
    const problems = checkSlips(withBlanks(s), step);
    for (const [i, saved] of rows.entries()) {
      const prefix = step + '.' + i + '.';
      const report = reportBox(step);
      if (step === 't5007Slips') {
        const code = v[prefix+'box13'];
        if (code === 'C') {
          add(prefix+'box13','This T5007 is cancelled. Remove it and use only valid slips.');
          continue;
        }
        if (!v[prefix+'box10'] && !v[prefix+'box11'])
          add(prefix+'box10','Check boxes 10 and 11. If neither has an amount, remove this copy or check with the payer.');
      }
      if (report && v[prefix + report] === 'C') {
        add(prefix + report, 'This slip is cancelled. Remove it before continuing.');
        continue;
      }
      const code = problems.find(p => p.field === prefix + 'box29');
      if (v[prefix + 'box29'] && code) { errors.push(code); continue; }
      for (const key of [...fieldsFor(step), 'claim85','portion85']) {
        const path = prefix + key;
        if (step === 't5007Slips' && key === 'box13' && !v[path]) add(path,'Choose an answer before continuing.');
        else if (step === 't5007Slips' && key === 'box11NeedsReview' && v[path] && v[path] !== 'false')
          add(path,'BrightTax cannot determine who should report these payments. Check box 11 with the CRA.');
        else if (step === 't4Slips' && key === other && v[path] === 'true') add(path, OTHER_BOX_REASON.message + ' BrightTax cannot give an estimate.');
        else if (step === 't4Slips' && key === 'box14' && !v[path]) add(path, 'Enter employment income from box 14. If it shows zero, enter 0.00.');
        else if (step === 't4Slips' && key === 'box10' && !v[path]) add(path, 'Choose the province of employment from box 10.');
        else if ((key === spec(step).check || key === 'joint') && !['true','false'].includes(v[path] ?? '')) add(path, 'Answer yes or no.');
        else if (saved === signature(step) || v[path] !== undefined || key === 'claim85' || key === 'portion85') {
          const issue = problems.find(p => p.field === path);
          if (issue) errors.push(issue);
        }
      }
      if (saved !== signature(step) && !(step === 't4Slips' && v[prefix + other] === 'true'))
        add('slip-' + i, 'Check this slip and confirm you copied every entry.');
    }
    if (amended(step,v) && v[step + '.latest'] !== latest(step))
      add(step + '.latest', step === 't5007Slips' ? 'Check that each valid T5007 is entered once. Remove any cancelled or replaced copy.' : 'Remove replaced slips, then confirm the list.');
    for (const c of followUps(s, step)) {
      if (c.statements) {
        const unseen = c.statements.findIndex(text => !Object.hasOwn(s.draft.ticks[c.path] ?? {}, text));
        if (unseen >= 0) add(c.path + '-' + unseen, 'Review these statements before continuing.');
      } else if (!v[c.path]) add(c.path, 'Answer yes or no.');
    }
  } else if (step === 'scope') {
    for (const { ids } of checks(s).flat()) for (const id of ids) {
      const path = 'questions.' + id;
      if (id === 'rdspIncome' && rolloverBoxes(s.draft).length && ['true','unsure'].includes(v[path] ?? ''))
        add(path, 'BrightTax cannot give an estimate for these RDSP situations. An RDSP rollover needs a separate calculation.');
      else if (!['true', 'false'].includes(v[path] ?? '')) add(path, 'Answer yes or no.');
    }
  }
  return errors;
}

function evidence(s:Employee,id:string,facts:string[]) {
  if (id==='otherPersonSplitIncome') return JSON.stringify(facts.map(t=>t.replace(/^(Child|Dependant) (\d+) · /,
    (_,kind,n)=>kind+' '+((kind==='Child'?s.childKeys:s.otherKeys)?.[Number(n)-1] ?? Number(n)-1)+' · ')));
  const d=s.draft;
  const rows=Array.from({length:d.selected.includes('dependentChildren') ? d.counts.dependentChildren ?? 0 : 0},(_,i)=>i)
    .filter(i=>coupled(d) ? d.values['dependentChildren.'+i+'.included']==='true' :
      d.values['dependentChildren.'+i+'.claim']==='childAmount')
    .map(i=>s.childKeys?.[i] ?? i);
  return JSON.stringify([facts.map(t=>t.replace(/^Child \d+ · /,'Child · ')),rows]);
}

// Complete the ordinary checks before asking for T778. The first read
// excludes that claim. The second uses the completed T778. Both set aside
// the final comparison group, leaving every unrelated stop in force.
const careAnswers=['childCare.exceptions','questions.childCareStudy'];
export function careTransfers(s:Employee) {
  const d=s.draft;
  return d.selected.includes('childCare') && d.selected.includes('dependentChildren') &&
    Array.from({length:d.counts.dependentChildren ?? 0},(_,i)=>transferAt(d,i)).some(Boolean);
}

// A child transfer needs the family's claims after limits. Set only
// those transfers aside to read this person's own T778 amount.
export function ownCare(s:Employee) {
  const clone=structuredClone(s);
  const d=clone.draft;
  for (let i=0;i<(d.counts.dependentChildren ?? 0);i++) if (transferAt(d,i)) d.values['dependentChildren.'+i+'.transferClaim']='false';
  finish(withBlanks(clone),'dependentChildren');
  finish(withBlanks(clone),'childCare');
  const result=comparisons(clone,false,true);
  const amount=result?.deduction;
  if (amount!==undefined) for (let i=0;i<(d.counts.dependentChildren ?? 0);i++) {
    const path='dependentChildren.'+i+'.careChecked';
    if (s.draft.values[path]==='true' && s.draft.subjects[path]!==amount) invalidateAnswers(s,'comparison.21400');
  }
  return result;
}

export function comparisons(s:Employee,beforeCare=false,readDeduction=false) {
  // The child care page may display the two incomes during typing. Its
  // provisional read excludes the claim. Only settled facts retire answers.
  if (s.edit && !(beforeCare && s.edit.path.startsWith('childCare.'))) return;
  const active = checks(s).flat().flatMap(g=>g.ids);
  const ids = calculatedChecks.filter(id=>active.includes(id));
  if (!ids.length && !beforeCare) return;
  for (const step of reviewSteps(s)) if (step!=='scope' && !(beforeCare && step==='childCare')) {
    const problem=issues(s,step)[0];
    if (problem) return {issue:{page:step,box:problem.field,message:problem.message}};
  }
  const values=scopeValues(s.draft,s.chosen,s.list);
  if (!values || active.some(id=>!ids.some(k=>k===id) && values['questions.'+id]===undefined)) return;
  for (const id of ids) values['questions.'+id]='false';
  values.pickedAll='true';
  const excludeTransfers=beforeCare && careTransfers(s);
  if (excludeTransfers) for (let i=0;i<(s.draft.counts.dependentChildren ?? 0);i++)
    if (transferAt(s.draft,i)) values['dependentChildren.'+i+'.transferClaim']='false';
  const draft=withBlanks(s,values);
  draft.finished={...draft.finished};
  draft.ticks=structuredClone(draft.ticks);
  if (beforeCare) {
    if (excludeTransfers) finish(draft,'dependentChildren');
    draft.selected=draft.selected.filter(id=>id!=='childCare');
    for (const id of careChecks) values['questions.'+id]='false';
    finish(draft,'pick');
  }
  finish(draft,'scope');
  const result=estimate(draft);
  if (result.status!=='estimate') {
    const issue=result.status==='invalid' ? result.problems[0] : result.status==='unsupported' ? result.reasons[0] : undefined;
    return {issue};
  }
  if (beforeCare) {
    const incomes=careIncomes(draft,result.lines);
    if (!s.edit && incomes && careAnswers.some(path=>s.draft.values[path]!==undefined && s.draft.subjects[path]!==JSON.stringify(incomes)))
      invalidateAnswers(s,'comparison.T778');
    return {incomes};
  }
  if (readDeduction) {
    const line=result.lines.find(l=>l.ref.form==='T1' && l.ref.line==='21400')?.value;
    return {deduction:line?.kind==='money' ? formatDollars(line.amount) : 'No amount on this line'};
  }
  const facts=comparisonFacts(draft,result.lines);
  if (!facts) return;
  for (const id of ids) {
    const path='questions.'+id;
    if (answerChanged(s.draft,path,evidence(s,id,facts[id])))
      invalidateAnswers(s,id==='childAmountExceptions'?'comparison.26000':'comparison.claims');
  }
  return {facts};
}

export function answerComparison(s:Employee,path:string,answer:string) {
  if (path.endsWith('.careChecked')) {
    const amount=!s.draft.selected.includes('childCare') && s.draft.subjects[path]==='removed'
      ? 'removed' : ownCare(s)?.deduction;
    if (amount!==undefined && answer==='true') {
      s.draft.values[path]='true';
      s.draft.subjects[path]=amount;
    } else invalidateAnswers(s,path,true);
    return true;
  }
  if (careAnswers.includes(path) && s.draft.values['childCare.hasOther']==='true') {
    const incomes=comparisons(s,true)?.incomes;
    if (incomes && ['true','false'].includes(answer)) {
      s.draft.values[path]=answer;
      s.draft.subjects[path]=JSON.stringify(incomes);
      delete s.draft.finished.childCare;
    }
    return true;
  }
  const id=calculatedChecks.find(id=>path==='questions.'+id);
  if (!id) return false;
  const facts=comparisons(s)?.facts;
  if (facts && ['true','false'].includes(answer)) {
    s.draft.subjects[path]=evidence(s,id,facts[id]);
    s.draft.values[path]=answer;
    delete s.draft.finished.scope;
  }
  return true;
}

export function pending(s: Employee) {
  const missingDeduction=careTransfers(s) && ownCare(s)?.deduction===undefined;
  const needsCare=s.chosen.includes('childCare') && s.draft.values['childCare.hasOther']==='true';
  const missingIncomes=needsCare && !comparisons(s,true)?.incomes;
  if (calculatedChecks.some(id=>s.draft.values['questions.'+id]!==undefined)) comparisons(s);
  const open = unfinished(withBlanks(s));
  const todo = reviewSteps(s).flatMap(step => {
    const problem = issues(s, step)[0];
    return problem || open.includes(step) || (step==='childCare' && (missingIncomes || missingDeduction)) || (step === 'scope' && s.checked !== JSON.stringify(checks(s)))
      ? [{ step, box: problem?.field ?? (isSlip(step) ? step + '.0.' + spec(step).common[0] : '') }] : [];
  });
  // T778 needs the earlier scope answers. The final comparison group in
  // turn needs T778. Resume at that same point after an edit.
  const index = todo.findIndex(item=>item.step==='scope');
  if (index>=0 && todo[index+1]?.step==='childCare' &&
      (!todo[index]!.box || calculatedChecks.some(id=>todo[index]!.box==='questions.'+id)))
    todo.splice(index,0,...todo.splice(index+1,1));
  return todo;
}

export function calculationDraft(s: Employee) {
  if (s.edit || !validEmployee(s) || pending(s).length) return;
  const values = scopeValues(s.draft, s.chosen, s.list);
  if (!values) return;
  values.pickedAll = 'true';
  return withBlanks(s, values);
}

export function employeeResult(s: Employee) {
  const draft = calculationDraft(s);
  if (!draft) return;
  return estimate(draft);
}

function pensionIssues(d: Draft, id: PensionStep): Problem[] {
  const v = d.values;
  const errors: Problem[] = [];
  const add = (field: string, message: string) => errors.push({ field, message });
  if (id === foreign) {
    const active = controls(d).filter(c => c.page === id);
    for (const path of earlierAmounts(d,active)) {
      const box = path.endsWith('eligibleTax') ? 'tax that counts for the credit' : 'amount tax-free in Canada';
      add(earlierCause(d,active,path),'Clear the earlier ' + box + ' for this pension or change your answers.');
    }
    for (const c of active) {
      if (c.statements) {
        const unseen = c.statements.findIndex(text => !Object.hasOwn(d.ticks[c.path] ?? {},text));
        if (unseen >= 0) add(c.path + '-' + unseen,'Review these statements before continuing.');
      }
      if (c.path.endsWith('.treatyExempt') && !v[c.path]) add(c.path,'Answer the treaty question for this slip.');
    }
    // Unchecked statements use the same warning and refusal as investments.
    return [...errors, ...checkSlips(d,id).filter(p => !foreignTick(p.field))];
  }
  if (isPaper(id)) {
    if (!prefixes(d,id).length) add(id + '.marked','Enter at least one slip.');
    for (const at of prefixes(d,id)) {
      if (coupled(d) && v[at+'spousal'] === 'true' &&
          (id === 't4rspSlips' && present(v[at+'box22']) || id === 't4rifSlips' && present(v[at+'box24'])))
        add(at+'spousal','BrightTax cannot estimate this withdrawal from a spousal plan with a current spouse or common-law partner. Check Form T2205 if your current partner contributed to your plans in 2023, 2024 or 2025.');
      if (id === 't4aSlips') {
        if (present(v[at + 'box020'])) add(at + 'box020', 'T4A box 020 needs the commission income page. BrightTax cannot give an estimate with this amount yet.');
        if (present(v[at + 'box048'])) add(at + 'box048', 'T4A box 048 needs the business or farming pages. BrightTax cannot give an estimate with this amount yet.');
      }
      if (v[at + 'reviewed'] !== paperSignature(id)) add(at + 'reviewed','Check this slip and confirm you copied every entry.');
    }
    if (!isPensionList(id) && v[id + '.single'] !== singleCopy(id))
      add(id + '.single', 'BrightTax can use only one ' + pensionSteps[id].split(' ')[0] + ' slip. Do not add slips together.');
    if (v[id + '.marked'] === 'unsure') add(id + '.marked','Check with the issuer which copy to use before continuing.');
    else if (!['true','false'].includes(v[id + '.marked'] ?? '')) add(id + '.marked','Choose No, Yes or Unsure.');
    if (v[id + '.latest'] !== latestCopy) add(id + '.latest','Remove duplicate, cancelled or replaced slips, then confirm the list.');
    if (!isPensionList(id)) {
      const path = 'questions.' + exceptions[id];
      if (!['true','false'].includes(v[path] ?? '')) add(path,'Answer yes or no.');
    }
    if (deathOwner(d) === id && !['true','false'].includes(v.pensionFromSpouseDeath ?? '')) add('pensionFromSpouseDeath','Answer yes or no.');
  }
  if (id === 'scholarships' && awards(d) && !['true','false'].includes(v['scholarships.program'] ?? ''))
    return [{ field: 'scholarships.program', message: v['scholarships.program'] === 'unsure'
      ? 'Check your award and enrolment details before continuing.' : 'Choose No, Yes or Unsure.' }];
  if (id === 'cppElection' && election(d)) {
    for (const key of ['receivedRetirementPensionAllYear','status','month']) {
      const field = id + '.' + key;
      if (v[field] === 'unsure') add(field, QUESTIONS.cpt30ElectionOrRevocation.message);
    }
  }
  // Until the person confirms the copy, untyped amounts are still unseen.
  return errors.length ? errors : checkSlips(d,id);
}
