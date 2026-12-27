import { DISABILITY_CONDITIONS_QUESTION } from '../../engine/input/sections/disabilityAmount';
import { DISABILITY_SUPPORTS_HELP } from '../../engine/input/sections/disabilitySupports';
import { inlineTopic } from './working-family';
import { premiums } from './claims';
import { SPOUSE_DEATH_QUESTION } from '../../engine/input/sections/pensions';
import { QUESTIONS, type QuestionId } from '../../engine/input/scope';
import { SECTION_IDS, type SectionId } from '../../engine/input/sections';
import { deathOwner, exceptions } from './pensions';
import { formFor, supported } from './forms';
import { fieldAt, personal } from './fields';

export const storageKey = 'brighttax.app.2025.v1';
export type Page = 'about' | 'year' | 'pick' | 'scope' | SectionId;
export type Draft = {
  version: 1;
  values: Record<string, string>;
  counts: Record<string, number>;
  parts: Record<string, boolean>;
  selected: SectionId[];
  finished: Partial<Record<Page, string>>;
  ticks: Record<string, Record<string, boolean>>;
  displayNames: Record<string, string>;
  subjects: Record<string, string>;
};

export function newDraft(): Draft {
  return { version: 1, values: {}, counts: {}, parts: {}, selected: [], finished: {}, ticks: {}, displayNames: {}, subjects: {} };
}

// Screens draw the adapter’s controls. Test forms exercise sections still under development.
export type Control = {
  path: string;
  page?: Page;
  prompt?: string;
  statements?: readonly string[];
  // Only a reader accepting a blank choice can use this. Money boxes already accept blank text.
  nullable?: boolean;
  omitBlank?: boolean;
  missing?: boolean;
  // Inactive optional groups can require a literal null. An empty open group is {}.
  group?: 'blank' | 'empty' | 'unsure';
  // Require an explicit decision on this nested group and retain hidden answers.
  whenOff?: 'omit' | 'blank';
};
export type Form = readonly Control[];
export const ids = Object.keys(QUESTIONS) as QuestionId[];
const core: Form = [
  ...Object.keys(personal).map(path => ({ path, page: 'about' as const })),
  ...ids.map(id => ({ path: 'questions.' + id, prompt: QUESTIONS[id].ask })),
];

const attached: Partial<Record<SectionId, Page>> = {
  statusChangedIn2025: 'about', capitalGainsDeduction: 'farmLandSales', t3Conditions: 't3Slips',
  t5013Conditions: 't5013Slips', otherDependantsConditions: 'otherDependants',
  eligibleDependantConditions: 'dependentChildren',
};

export function pageFor(path: string, selected: readonly SectionId[]): Page | 'review' {
  const key = path.split('.')[0]!;
  if (key === 'questions') for (const id of selected)
    if ((id === 't4aOas' || id === 't4aP') && path === 'questions.' + exceptions[id]) return id;
  const topic = inlineTopic(path);
  if (topic && selected.includes(topic)) return topic;
  if (selected.includes('childCare') && (path.endsWith('.careChecked') || path.endsWith('.careShare') || path.endsWith('.transfer.careExpenses'))) return 'childCare';
  if (path.endsWith('.careGroup')) return 'childCare';
  if (key === 'questions') return path === 'questions.livedOutsideSaskatchewanAtEndOf2024' ? 'about' : 'scope';
  if (key === 'taxYear' || Object.hasOwn(personal, key)) return 'about';
  if (key === 'pensionFromSpouseDeath')
    return deathOwner({selected}) ?? (selected.includes('pensionSplit') ? 'pensionSplit' : 't4aSlips');
  if (key === 'jointInvestmentConditions' && selected.every(supported)) {
    if (selected.includes('dividendsWithoutSlip')) return 'dividendsWithoutSlip';
    if (selected.includes('otherInterest')) return 'otherInterest';
  }
  if ((key === 'jointInvestmentConditions' || key === 'foreignIncomeConditions' || key === 'foreignTaxConditions' ||
      path.endsWith('.treatyExempt')) && selected.every(supported))
    return selected.includes('t3Slips') ? 't3Slips' : 't5Slips';
  if (key === 'foreignIncomeConditions' || key === 'foreignTaxConditions')
    return selected.includes('foreignIncome') ? 'foreignIncome' : selected.includes('t5Slips') ? 't5Slips' : 't3Slips';
  if (!SECTION_IDS.includes(key as SectionId)) return 'review';
  return attached[key as SectionId] ?? key as SectionId;
}

export function baseControls(draft: Draft, form: Form = []) {
  const active = new Set<string>(pages(draft));
  return [...core, ...formFor(draft, form).filter(c=>!inlineTopic(c.path))].map(control => ({
    ...control, ...(control.path === 'pensionFromSpouseDeath' && { prompt: SPOUSE_DEATH_QUESTION }), page: control.page ?? pageFor(control.path, draft.selected),
  })).filter(c => active.has(c.page));
}

export function pages(draft: Draft): Page[] {
  return ['about', 'year', 'pick', ...new Set(draft.selected.map(id => pageFor(id, draft.selected) as Page)), 'scope'];
}

export function answerNone(draft: Draft, shown: readonly QuestionId[]) {
  for (const id of shown) draft.values['questions.' + id] = 'false';
  delete draft.finished.scope;
}

// A shared confirmation belongs to the claimant or row selected at review time.
export function subject(draft: Draft, path: string): string {
  if (path === 'rdspRepayment.meetsConditions') return JSON.stringify([path,draft.values['rdspRepayment.amount']]);
  if (path === 'disabilityAmount.meetsConditions') return DISABILITY_CONDITIONS_QUESTION;
  if (path === 'disabilitySupports.meetsConditions') return JSON.stringify([DISABILITY_SUPPORTS_HELP,
    draft.values['disabilitySupports.paid'], draft.values['disabilitySupports.reimbursed'], draft.values['disabilitySupports.schoolWeeks']]);
  if (path === 'partner.meetsConditions') return JSON.stringify([path,
    draft.values.maritalStatus,draft.values['partner.netIncome'],draft.values['partner.caregiver']]);
  if (path === 'medicalExpenses.meetsConditions') return JSON.stringify([path, draft.values['medicalExpenses.expenses'], premiums(draft,true)]);
  if (path.startsWith('benefits.') && !path.includes('.children.'))
    return JSON.stringify([path, draft.values.birthYear, draft.values.birthMonth, draft.values.maritalStatus]);
  if (path === 'eligibleDependantConditions') {
    const claim = Object.keys(draft.values).find(k => /^dependentChildren\.\d+\.claim$/.test(k) &&
      draft.values[k] === 'eligibleDependant');
    const index = claim?.split('.')[1];
    return JSON.stringify([claim, draft.values['dependentChildren.' + index + '.netIncome']]);
  }
  if (path === 'farmCca.meetsConditions') {
    const items = Object.entries(draft.values).filter(([key]) =>
      /^farmCca\.classes\.\d+\.(class|dispositions\.\d+\.(structure|landSale|yearAcquired))$/.test(key));
    return JSON.stringify(items);
  }
  if (path.startsWith('foreignPensions.')) return path;
  const row = path.match(/^(.*)\.(\d+)\.[^.]+$/);
  if (row) {
    const prefix = row[1] + '.' + row[2] + '.';
    return JSON.stringify([path, row[1] === 'benefits.children' ? null : draft.counts[row[1]!], draft.values[prefix+'sharedCustody'], ...['birthYear','birthMonth','yearAcquired','landSale'].map(k => draft.values[prefix + k])]);
  }
  return path;
}

// Absence means unseen. A displayed unticked sentence has its own false entry.
export function tick(draft: Draft, path: string, sentence: string, checked: boolean) {
  if (typeof fieldAt(path) !== 'string' || !sentence || Object.hasOwn(Object.prototype, sentence))
    throw new Error('Unknown statement.');
  delete draft.values[path];
  const key = subject(draft, path);
  if (draft.subjects[path] !== key) draft.ticks[path] = {};
  draft.subjects[path] = key;
  const points = draft.ticks[path] ??= {};
  points[sentence] = checked;
  delete draft.finished[pageFor(path, draft.selected) as Page];
}

const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const text = (v: unknown): v is string => typeof v === 'string' && v.length <= 100_000;
const section = (v: unknown): v is SectionId => SECTION_IDS.some(id => id === v);
const isPage = (key: string) => section(key) || ['about', 'year', 'pick', 'scope'].includes(key);

export function validDraft(value: unknown): value is Draft {
  if (!record(value) || value.version !== 1 || Object.keys(value).some(k => !Object.hasOwn(newDraft(), k))) return false;
  const { values, counts, selected, finished, ticks, subjects, displayNames, parts } = value;
  if (!record(counts)) return false;
  const inRange = (path: string) => {
    const names = path.split('.');
    return names.every((part, i) => {
      if (!/^\d+$/.test(part)) return true;
      const parent = names.slice(0, i).join('.');
      const kind = fieldAt(parent);
      if (typeof kind !== 'object' || !('repeat' in kind)) return true; // Farm line number.
      const count = counts[parent];
      return typeof count === 'number' && Number(part) < count;
    });
  };
  return Array.isArray(selected) && selected.every(section) && new Set(selected).size === selected.length &&
    record(values) && Object.entries(values).every(([k, v]) => {
      if (!text(v) || !inRange(k)) return false;
      if (k === 'pickedAll') return v === 'true' || v === 'false';
      const field = fieldAt(k);
      if (typeof field !== 'string') return false;
      return field !== 'boolean' && field !== 'stable' || ['true', 'false', '', 'unsure'].includes(v);
    }) &&
    Object.entries(counts).every(([k, n]) => {
      const field = fieldAt(k);
      return inRange(k) && typeof field === 'object' && 'repeat' in field && typeof n === 'number' &&
        Number.isSafeInteger(n) && n >= 0 && n < 10000;
    }) &&
    record(parts) && Object.entries(parts).every(([k, v]) =>
      k.includes('.') && inRange(k) && typeof fieldAt(k) === 'object' && typeof v === 'boolean') &&
    record(finished) && Object.entries(finished).every(([k, v]) => isPage(k) && text(v)) &&
    record(subjects) && Object.entries(subjects).every(([k, v]) => inRange(k) && typeof fieldAt(k) === 'string' && text(v)) &&
    record(ticks) && Object.entries(ticks).every(([k, group]) =>
      inRange(k) && typeof fieldAt(k) === 'string' && record(group) && Object.entries(group).every(([s, v]) =>
        s.length > 0 && !Object.hasOwn(Object.prototype, s) && typeof v === 'boolean')) &&
    record(displayNames) && Object.entries(displayNames).every(([k, v]) =>
      /^(first|last|partner|(?:child|july)\d{1,4})$/.test(k) && text(v));
}

export function restore(raw: string): Draft | undefined {
  try {
    const value: unknown = JSON.parse(raw);
    if (validDraft(value)) return value;
  } catch { /* Leave the original copy alone. */ }
}
