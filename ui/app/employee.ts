import { OTHER_BOX_QUESTION, OTHER_BOX_REASON } from '../../engine/input/sections/t4';
import { MARITAL_STATUSES, type Problem } from '../../engine/input/types';
import { RESIDENCY_REASON } from '../../engine/input/scope';
import { newDraft, unfinished, validDraft, type Draft, type Form } from './answers';
import { fieldAt } from './fields';
import { checkSlips } from './entries';
import { estimate } from './estimate';
import { lastChecks, listSignature, residence, reviewed, scopeValues, titles } from './scope';

export const steps = {
  about: 'About you', year: 'Your year', pick: 'Your slips', t4Slips: 'T4 · Employment income',
  scope: 'Last checks', review: 'Review', result: 'Your estimate', next: 'What to do next',
};
export type Step = keyof typeof steps;
export const order = Object.keys(steps) as Step[];
export const provinces = ['Alberta', 'British Columbia', 'Manitoba', 'New Brunswick', 'Newfoundland and Labrador',
  'Northwest Territories', 'Nova Scotia', 'Nunavut', 'Ontario', 'Prince Edward Island', 'Quebec', 'Saskatchewan', 'Yukon'];
export const common = ['box10', 'box14', 'box16', 'box16A', 'box18', 'box20', 'box22', 'box24', 'box26', 'box44'];
const other = 'hasOtherBoxesOrCodes';
export const exemptions = ['box28.cppQpp', 'box28.ei', 'box28.ppip'];
export const more = Object.keys(fieldAt('t4Slips.0')!).filter(k =>
  k !== 'box28' && k !== other && !common.includes(k)).sort((a,b) => a.localeCompare(b, 'en', { numeric: true }));
const keys = [...common, ...exemptions, ...more, other];
export const entered = 'I entered every box on this slip that has an amount, a code or a check mark.';
export const slipSignature = JSON.stringify([entered, keys, OTHER_BOX_QUESTION]);
export const about = ['province', 'birthYear', 'birthMonth', 'residentOfSaskatchewanAllYear',
  'questions.' + residence, 'maritalStatus', 'statusChangedIn2025', 'children', 'hasDependants'];
export type Employee = {
  version: 2; draft: Draft; province: string; children: string; chosen: string[]; list: string;
  slips: string[]; checked: string; place: Step; part: number;
};
export function fresh(): Employee {
  return { version: 2, draft: newDraft(), province: '', children: '', chosen: [], list: '', slips: [],
    checked: '', place: 'about', part: 0 };
}
export function validEmployee(raw: unknown): raw is Employee {
  if (!raw || typeof raw !== 'object') return false;
  const s = raw as Employee;
  if (s.version !== 2 || !validDraft(s.draft) || Object.keys(s).some(k => !Object.hasOwn(fresh(), k))) return false;
  const d = s.draft;
  return ['', ...provinces].includes(s.province) && ['', 'true', 'false'].includes(s.children) &&
    Array.isArray(s.chosen) && s.chosen.every(id => typeof id === 'string' && Object.hasOwn(titles, id)) &&
    new Set(s.chosen).size === s.chosen.length && typeof s.list === 'string' && typeof s.checked === 'string' &&
    typeof s.place === 'string' && Object.hasOwn(steps, s.place) && Number.isSafeInteger(s.part) && s.part >= 0 &&
    Array.isArray(s.slips) && s.slips.every(v => typeof v === 'string') && s.slips.length === (d.counts.t4Slips ?? 0) &&
    d.selected.join() === (s.chosen.includes('t4Slips') ? 't4Slips' : '') &&
    Object.keys(d.counts).every(k => k === 't4Slips') && !Object.keys(d.ticks).length && !Object.keys(d.parts).length &&
    Object.keys(d.values).every(k => about.includes(k) || k.startsWith('questions.') || k.startsWith('t4Slips.'));
}

export function form(s: Employee): Form {
  return [{ path: 't4Slips' }, ...s.slips.flatMap((_, i) => keys.map(key => ({
    path: 't4Slips.' + i + '.' + key, nullable: key === 'box45',
    ...(key === other && { prompt: OTHER_BOX_QUESTION }),
  })))];
}
export const checks = (s: Employee) => lastChecks(s.draft, s.chosen);
export function choose(s: Employee, id: string, yes: boolean) {
  s.chosen = yes ? [...new Set([...s.chosen, id])] : s.chosen.filter(k => k !== id);
  s.list = '';
  delete s.draft.finished.pick;
  if (id !== 't4Slips') return;
  s.draft.selected = yes ? ['t4Slips'] : [];
  delete s.draft.finished.t4Slips;
  if (yes && !s.slips.length) resize(s, 1);
}
export function resize(s: Employee, count: number) {
  if (count < 1 || count > 9999) return;
  for (const path of Object.keys(s.draft.values))
    if (path.startsWith('t4Slips.') && Number(path.split('.')[1]) >= count) delete s.draft.values[path];
  s.slips = Array.from({ length: count }, (_, i) => s.slips[i] ?? '');
  s.draft.counts.t4Slips = count;
  delete s.draft.finished.t4Slips;
}

// A person's confirmations only supply blanks on this temporary copy.
function withBlanks(s: Employee, values: Draft['values']): Draft {
  s.slips.forEach((signature, i) => {
    if (signature !== slipSignature) return;
    for (const key of keys) {
      if (key === 'box10' || key === 'box14' || key === other) continue;
      values['t4Slips.' + i + '.' + key] ??= exemptions.includes(key) ? 'false' : '';
    }
  });
  return { ...s.draft, values };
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
          else if (value === 'married' || value === 'commonLaw') add(key, 'Partner entries are not in the app yet. BrightTax cannot give you an estimate.');
        } else if (value !== 'true' && value !== 'false') add(key, 'Answer yes or no.');
        else if (['children', 'hasDependants'].includes(key) && value === 'true')
          add(key, 'Dependant entries are not in the app yet. BrightTax cannot give you an estimate.');
        else if (key === 'residentOfSaskatchewanAllYear' && value === 'false') add(key, RESIDENCY_REASON.message);
      }
    }
  } else if (step === 'pick') {
    for (const id of s.chosen) if (id !== 't4Slips')
      add('topic-' + id, titles[id] + ' is not in the app yet. BrightTax cannot estimate a return that includes it.');
    if (!s.chosen.includes('t4Slips')) add('topic-t4Slips', 'This version needs at least one T4. Without one, BrightTax cannot give an estimate.');
    if (!reviewed()) add('list', 'The questions have changed. This version cannot give an estimate.');
    else if (s.list !== listSignature(s.chosen)) add('list', 'Open the whole list and confirm it before continuing.');
  } else if (step === 't4Slips') {
    if (!s.slips.length) add('topic-t4Slips', 'Enter a T4 first.');
    const problems = checkSlips(withBlanks(s, { ...v }), form(s));
    for (const [i, signature] of s.slips.entries()) {
      const prefix = 't4Slips.' + i + '.';
      for (const key of keys) {
        const path = prefix + key;
        if (key === other && v[path] === 'true') add(path, OTHER_BOX_REASON.message + ' BrightTax cannot give an estimate.');
        else if (key === 'box14' && !v[path]) add(path, 'Enter employment income from box 14. If it shows zero, enter 0.00.');
        else if (key === 'box10' && !v[path]) add(path, 'Choose the province of employment from box 10.');
        else if (key === other && v[path] !== 'false') add(path, 'Answer yes or no about other boxes or codes.');
        else if (v[path] !== undefined) {
          const issue = problems.find(p => p.field === path);
          if (issue) errors.push(issue);
        }
      }
      if (signature !== slipSignature && v[prefix + other] !== 'true')
        add('slip-' + i, 'Check this slip and confirm you copied every entry.');
    }
  } else if (step === 'scope') {
    for (const { ids } of checks(s).flat()) for (const id of ids)
      if (!['true', 'false'].includes(v['questions.' + id] ?? '')) add('questions.' + id, 'Answer yes or no.');
  }
  return errors;
}

export function pending(s: Employee) {
  const open = unfinished(s.draft, form(s));
  return (['about', 'year', 'pick', 't4Slips', 'scope'] as const).flatMap(step => {
    const problem = issues(s, step)[0];
    return problem || open.includes(step) || (step === 'scope' && s.checked !== JSON.stringify(checks(s)))
      ? [{ step, box: problem?.field ?? (step === 't4Slips' ? 't4Slips.0.box10' : '') }] : [];
  });
}

export function employeeResult(s: Employee) {
  if (!validEmployee(s) || pending(s).length) return;
  const values = scopeValues(s.draft, s.chosen, s.list);
  if (!values) return;
  values.pickedAll = 'true';
  return estimate(withBlanks(s, values), form(s));
}
