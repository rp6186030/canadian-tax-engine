import { earlierAmounts, earlierCause, foreign, foreignTick } from './foreignPensions';
import { isPensionRows, isPension, isPensionList, isPaper, pensionDraft, pensionSteps, awards, election, prefixes, exceptions, latestCopy, noWork, rolloverBoxes, singleCopy, paperSignature, deathOwner, present, type PensionStep, type PensionList } from './pensions';
import { beforeEdit, invalidateAnswers, validEdit, type Edit } from './dependencies';
import { INVESTMENT_EXPENSES_REASON } from '../../engine/input/sections/investmentExpenses';
import { claims, savings, claimFields, isClaim, projectClaims } from './claims';
import { OTHER_BOX_REASON } from '../../engine/input/sections/t4';
import { MARITAL_STATUSES, type Problem } from '../../engine/input/types';
import { QUESTIONS, RESIDENCY_REASON } from '../../engine/input/scope';
import { newDraft, validDraft, type Draft } from './answers';
import { checkSlips, controls, unfinished } from './entries';
import { supported } from './forms';
import { amended, latest, reportBox, exemptions, fieldsFor, isSlip, signature, slips, spec, type SlipId } from './slips';
export { slipSignature } from './forms';
import { estimate } from './estimate';
import { hasWork, lastChecks, listSignature, resetLegacyChecks, residence, reviewed, scopeValues, titles } from './scope';

const {otherInterest,dividendsWithoutSlip,...laterClaims} = claims;
export const steps = {
  about: 'About you', year: 'Your year', pick: 'Your slips', t4Slips: 'T4 · Employment income',
  t5Slips: 'T5 · Investment income', t3Slips: 'T3 · Trust income', ...savings, t4eSlips: 'T4E · Employment insurance', t5007Slips:'T5007 · Statement of Benefits',
  ...pensionSteps, rrsp: 'RRSP contributions', ...laterClaims, scope: 'Last checks', review: 'Review', result: 'Your estimate', next: 'What to do next',
};
export type Step = keyof typeof steps;
export const order = (s: Employee) => (Object.keys(steps) as Step[]).filter(step =>
  step === 'cppElection' ? election(s.draft) : !supported(step) || s.chosen.includes(step) || (step === 'scholarships' && awards(s.draft)));
export const reviewSteps = (s: Employee) => order(s).filter(k => k !== 'review' && k !== 'result' && k !== 'next');
export const provinces = ['Alberta', 'British Columbia', 'Manitoba', 'New Brunswick', 'Newfoundland and Labrador',
  'Northwest Territories', 'Nova Scotia', 'Nunavut', 'Ontario', 'Prince Edward Island', 'Quebec', 'Saskatchewan', 'Yukon'];
const other = 'hasOtherBoxesOrCodes';
const childBenefit = 'The Canada Child Benefit is separate from the refund and is not available in this app yet.';
export const hasPremiums = (s: Employee) => s.chosen.includes('t4Slips') && s.slips.t4Slips.some((_, i) => !!s.draft.values['t4Slips.' + i + '.box85']);
export const about = ['province', 'birthYear', 'birthMonth', 'residentOfSaskatchewanAllYear',
  'questions.' + residence, 'maritalStatus', 'statusChangedIn2025', 'children', 'hasDependants'];
export type Employee = {
  edit?: Edit; version: 5; draft: Draft; province: string; children: string; chosen: string[]; list: string;
  slips: Record<SlipId, string[]>; deduction: string; checked: string; place: Step; part: number;
};
export function fresh(): Employee {
  return { version: 5, draft: newDraft(), province: '', children: '', chosen: [], list: '', deduction: '',
    slips: { t4Slips: [], t5Slips: [], t3Slips: [], t4eSlips: [], t5007Slips: [] },
    checked: '', place: 'about', part: 0 };
}
export function validEmployee(raw: unknown): raw is Employee {
  if (!raw || typeof raw !== 'object') return false;
  const s = raw as Employee;
  if (s.version !== 5 || !validDraft(s.draft) || Object.keys(s).some(k => k !== 'edit' && !Object.hasOwn(fresh(), k)) ||
    (Object.hasOwn(s,'edit') && !validEdit(s.edit!, s.draft))) return false;
  const d = s.draft;
  return ['', ...provinces].includes(s.province) && ['', 'true', 'false'].includes(s.children) &&
    Array.isArray(s.chosen) && s.chosen.every(id => typeof id === 'string' && Object.hasOwn(titles, id)) &&
    new Set(s.chosen).size === s.chosen.length && typeof s.list === 'string' && typeof s.checked === 'string' &&
    typeof s.place === 'string' && Object.hasOwn(steps, s.place) && Number.isSafeInteger(s.part) && s.part >= 0 &&
    ['', 'maximum', 'amount'].includes(s.deduction) &&
    !!s.slips && typeof s.slips === 'object' && Object.keys(s.slips).every(isSlip) &&
    Object.keys(slips).every(id => {
      const rows = s.slips[id as SlipId];
      return Array.isArray(rows) && rows.every(v => typeof v === 'string') && rows.length === (d.counts[id] ?? 0);
    }) && d.selected.join() === s.chosen.filter(supported).join() &&
    Object.keys(d.counts).every(k => isSlip(k) || isPensionRows(k)) && !Object.keys(d.parts).length &&
    [...Object.keys(d.ticks), ...Object.keys(d.subjects)].every(k => shared.includes(k) || claimTicks.includes(k) || foreignTick(k)) &&
    Object.keys(d.values).every(k => {
      if (k === 'benefits.stable' || k === 'benefits.cgeb') return d.values[k] === 'unsure' || k === 'benefits.cgeb' && d.values[k] === 'skip';
      if (k.startsWith('benefits.')) return ['benefits.under19Exception','benefits.skippedQuestion','benefits.newcomerInfo','benefits.hasChildren','benefits.skip'].includes(k);
      if (['medicalExpenses.meetsConditions','tuition.livedInSaskatchewanAtEndOf2024'].includes(k)) return false;
      return about.includes(k) || k === 'jointInvestmentConditions' || k === 'pensionFromSpouseDeath' || k.startsWith('questions.') || supported(k.split('.')[0]!);
    });
}

// Keep the original bytes for the lock comparison. The first edit writes v5.
export function migrate(raw: unknown): Employee | undefined {
  if (validEmployee(raw)) return raw;
  if (!raw || typeof raw !== 'object') return;
  // A saved list could already include a pension topic when the page was
  // unavailable. Keep the selection and insist on a first review of it.
  const legacy = raw as Employee;
  if (!Array.isArray(legacy.slips) && legacy.slips && typeof legacy.slips === 'object' && !Object.hasOwn(legacy.slips,'t5007Slips'))
    return migrate({ ...legacy, slips:{ ...legacy.slips, t5007Slips:[] } });
  const added = (id:string) => isPension(id) || ['t5007Slips','otherInterest','dividendsWithoutSlip','investmentExpenses','taxInstalments'].includes(id);
  const saved = raw as Employee;
  if (saved.version === 5 && Array.isArray(saved.chosen) && saved.chosen.some(added) &&
      validDraft(saved.draft) && validEmployee({ ...saved, chosen: saved.chosen.filter(id => !added(id) || saved.draft.selected.some(k=>k===id)) })) {
    const next = { ...saved, draft: structuredClone(saved.draft), list: '', checked: '', place: 'pick' as const, part: 0 };
    for (const id of saved.chosen) if (added(id) && !saved.draft.selected.some(k=>k===id)) choose(next,id,true);
    return validEmployee(next) ? next : undefined;
  }
  // The released v4 only wrote the four slips and RRSPs. An unreleased
  // claims file might include stale eligibility answers, even if deselected.
  const prior = raw as Omit<Employee,'version'> & { version:number };
  if (prior.version === 4) {
    const d = prior.draft;
    const shipped = (id:string) => isSlip(id) || id === 'rrsp';
    if (!validDraft(d) || !Array.isArray(prior.chosen) || prior.chosen.some(id=>typeof id !== 'string') ||
        !validEmployee({...prior,version:5,chosen:prior.chosen.filter(id=>!isClaim(id) && !added(id))}) ||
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
    if (validEmployee(next)) return next;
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
  if (!validEmployee({ ...next, chosen: old.chosen.filter(id => !supported(id) || id === 't4Slips') })) return;
  next.draft.selected = old.chosen.filter(supported);
  if (!validEmployee(next)) return;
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

const claimTicks = ['medicalExpenses.meetsConditions','benefits.stable','benefits.cgeb'];
const shared = ['t3Conditions','foreignIncomeConditions','foreignTaxConditions','jointInvestmentConditions'];

export const checks = (s: Employee) => lastChecks(s.draft, s.chosen);
export function choose(s: Employee, id: string, yes: boolean) {
  const previous = beforeEdit(s);
  s.chosen = yes ? [...new Set([...s.chosen, id])] : s.chosen.filter(k => k !== id);
  s.draft.selected = s.chosen.filter(supported);
  invalidateAnswers(s,id+'.selected',false,previous);
  if (!supported(id)) return;
  delete s.draft.finished[id];
  if (yes && isPensionRows(id)) s.draft.counts[id] ||= 1;
  if (yes && isSlip(id) && !s.slips[id].length) resize(s, 1, id);
}
export function resize(s: Employee, count: number, id: SlipId | PensionList | typeof foreign = 't4Slips', remove = count) {
  if (count < 1 || count > 9999) return;
  const rows = isSlip(id) ? s.slips[id] : prefixes(s.draft,id);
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
  invalidateAnswers(s,id+'.count',false,previous);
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
          else if (value === 'married' || value === 'commonLaw') add(key, 'Partner entries are not in the app yet. Spousal plans with a current partner need the family pages. BrightTax cannot give you an estimate.');
        } else if (value !== 'true' && value !== 'false') add(key, 'Answer yes or no.');
        else if (['children', 'hasDependants'].includes(key) && value === 'true')
          add(key, 'Dependant entries are not in the app yet. BrightTax cannot give you an estimate. ' + childBenefit);
        else if (key === 'residentOfSaskatchewanAllYear' && value === 'false') add(key, RESIDENCY_REASON.message);
      }
    }
  } else if (step === 'pick') {
    for (const id of s.chosen) if (!supported(id))
      add('topic-' + id, titles[id] + ' is not in the app yet. BrightTax cannot estimate a return that includes it.' +
        (id === 'benefits' || id === 'dependentChildren' ? ' ' + childBenefit : ''));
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
      if (c.path.endsWith('.joint') && v[c.path] === 'unsure')
        add(c.path,'Check what share belongs to you before entering a joint amount. BrightTax cannot decide the split.');
      else if (step === 'investmentExpenses' && c.path.endsWith('.meetsConditions') && v[c.path] && v[c.path] !== 'true')
        add(c.path,INVESTMENT_EXPENSES_REASON.message);
      else if (issue) errors.push(issue);
      else if (c.label && !c.optional && !v[c.path]) add(c.path, 'Enter the amount, including 0.00 if none.');
      else if (c.choices && !c.choices.includes(v[c.path] ?? '')) add(c.path, 'Choose one of these answers.');
      else if (c.path === 'medicalExpenses.wageLossPlanIncome' && v[c.path] === 'true')
        add(c.path, 'Wage-loss plan entries are not in the app yet. BrightTax cannot separate these payments from your T4 pay.');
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
        if (!code) add(prefix+'box13','Choose an answer before continuing.');
        if (!v[prefix+'box10'] && !v[prefix+'box11'])
          add(prefix+'box10','Check boxes 10 and 11. If neither has an amount, remove this copy or check with the payer.');
        if (v[prefix+'box11NeedsReview'] && v[prefix+'box11NeedsReview'] !== 'false')
          add(prefix+'box11NeedsReview','BrightTax cannot determine who should report these payments. Check box 11 with the CRA.');
      }
      if (report && v[prefix + report] === 'C') {
        add(prefix + report, 'This slip is cancelled. Remove it before continuing.');
        continue;
      }
      const code = problems.find(p => p.field === prefix + 'box29');
      if (v[prefix + 'box29'] && code) { errors.push(code); continue; }
      for (const key of [...fieldsFor(step), 'claim85','portion85']) {
        const path = prefix + key;
        if (step === 't4Slips' && key === other && v[path] === 'true') add(path, OTHER_BOX_REASON.message + ' BrightTax cannot give an estimate.');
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

export function pending(s: Employee) {
  const open = unfinished(withBlanks(s));
  return reviewSteps(s).flatMap(step => {
    const problem = issues(s, step)[0];
    return problem || open.includes(step) || (step === 'scope' && s.checked !== JSON.stringify(checks(s)))
      ? [{ step, box: problem?.field ?? (isSlip(step) ? step + '.0.' + spec(step).common[0] : '') }] : [];
  });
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
  if (draft) return estimate(draft);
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
