import { QUESTIONS, type QuestionId } from '../../engine/input/scope';
import { SECTION_IDS, type SectionId } from '../../engine/input/sections';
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
};

export function newDraft(): Draft {
  return { version: 1, values: {}, counts: {}, parts: {}, selected: [], finished: {}, ticks: {}, displayNames: {} };
}

// The screens supply the current controls for ALL steps, including other pages.
// This list is rebuilt from the current answers. Never trust a saved visibility flag.
export type Control = {
  path: string;
  page?: Page;
  prompt?: string;
  statements?: readonly string[];
  // Only a reader accepting a blank choice can use this. Money boxes already accept blank text.
  nullable?: boolean;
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
  if (key === 'questions') return path === 'questions.livedOutsideSaskatchewanAtEndOf2024' ? 'about' : 'scope';
  if (key === 'taxYear' || Object.hasOwn(personal, key)) return 'about';
  if (key === 'pensionFromSpouseDeath')
    return selected.find(id => ['t4aSlips', 't4rifSlips', 't4rspSlips', 'pensionSplit'].includes(id)) ?? 't4aSlips';
  if (key === 'foreignIncomeConditions' || key === 'foreignTaxConditions')
    return selected.includes('foreignIncome') ? 'foreignIncome' : selected.includes('t5Slips') ? 't5Slips' : 't3Slips';
  if (!SECTION_IDS.includes(key as SectionId)) return 'review';
  return attached[key as SectionId] ?? key as SectionId;
}

export function controls(draft: Draft, form: Form) {
  const active = new Set<string>(pages(draft));
  const required = ['t4aSlips', 't4rifSlips', 't4rspSlips'].some(id => active.has(id))
    ? ['pensionFromSpouseDeath'] : [];
  if (active.has('otherDependants')) required.push('otherDependantsConditions');
  if (active.has('dependentChildren') && Object.entries(draft.values).some(([key, value]) =>
    /^dependentChildren\.\d+\.claim$/.test(key) && value === 'eligibleDependant'))
    required.push('eligibleDependantConditions');
  if (active.has('farmCca') && form.some(c => /^farmCca\.classes\.\d+\.dispositions\.\d+\.landSale$/.test(c.path))) {
    required.push('farmCca.specialAcquisition');
    if (draft.values['farmCca.specialAcquisition'] === 'true') required.push('farmCca.inheritedThisYear');
  }
  const linked = required.filter(path => !form.some(c => c.path === path)).map(path => ({ path }));
  const closed = form.filter(c => c.whenOff && draft.parts[c.path] !== true);
  const current: Form = [...core, ...form, ...linked].filter(c =>
    !closed.some(parent => c.path.startsWith(parent.path + '.')));
  return current.map(control => ({
    ...control, page: control.page ?? pageFor(control.path, draft.selected),
  })).filter(c => active.has(c.page));
}

export function pages(draft: Draft): Page[] {
  return ['about', 'year', 'pick', ...new Set(draft.selected.map(id => pageFor(id, draft.selected) as Page)), 'scope'];
}

export function answerNone(draft: Draft, shown: readonly QuestionId[]) {
  for (const id of shown) draft.values['questions.' + id] = 'false';
  delete draft.finished.scope;
}

// Absence means unseen. A displayed unticked sentence has its own false entry.
export function tick(draft: Draft, path: string, sentence: string, checked: boolean) {
  if (typeof fieldAt(path) !== 'string' || !sentence || Object.hasOwn(Object.prototype, sentence))
    throw new Error('Unknown statement.');
  const points = draft.ticks[path] ??= {};
  points[sentence] = checked;
  delete draft.finished[pageFor(path, draft.selected) as Page];
}

function signature(draft: Draft, page: Page, current: ReturnType<typeof controls>): string {
  if (page === 'pick') return JSON.stringify(draft.selected);
  return JSON.stringify(current.filter(c => c.page === page)
    .map(c => [c.path, c.prompt, c.statements, c.group, c.nullable, c.whenOff, draft.parts[c.path], draft.counts[c.path]]));
}

export function finish(draft: Draft, page: Page, form: Form = []) {
  const current = controls(draft, form);
  const unseen = current.some(c => c.page === page && c.statements &&
    (!c.statements.length || c.statements.some(s => !Object.hasOwn(draft.ticks[c.path] ?? {}, s))));
  if (unseen) delete draft.finished[page];
  else draft.finished[page] = signature(draft, page, current);
}

export function unfinished(draft: Draft, form: Form): Page[] {
  const current = controls(draft, form);
  return pages(draft).filter(page => draft.finished[page] !== signature(draft, page, current));
}

const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const text = (v: unknown): v is string => typeof v === 'string' && v.length <= 100_000;
const section = (v: unknown): v is SectionId => SECTION_IDS.some(id => id === v);
const isPage = (key: string) => section(key) || ['about', 'year', 'pick', 'scope'].includes(key);

export function validDraft(value: unknown): value is Draft {
  if (!record(value) || value.version !== 1 || Object.keys(value).some(k => !Object.hasOwn(newDraft(), k))) return false;
  const { values, counts, selected, finished, ticks, displayNames, parts } = value;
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
    record(ticks) && Object.entries(ticks).every(([k, group]) =>
      inRange(k) && typeof fieldAt(k) === 'string' && record(group) && Object.entries(group).every(([s, v]) =>
        s.length > 0 && !Object.hasOwn(Object.prototype, s) && typeof v === 'boolean')) &&
    record(displayNames) && Object.entries(displayNames).every(([k, v]) =>
      /^(first|last|partner|child\d{1,4})$/.test(k) && text(v));
}

export function restore(raw: string): Draft | undefined {
  try {
    const value: unknown = JSON.parse(raw);
    if (validDraft(value)) return value;
  } catch { /* Leave the original copy alone. */ }
}
