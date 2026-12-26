import { applicable } from './forms';
import { Reader } from '../../engine/input/reader';
import { wording } from './questions';
import { parseDollars } from '../../engine/money';
import { SECTION_IDS, SECTIONS } from '../../engine/input/sections';
import type { Problem } from '../../engine/input/types';
import { controls, unfinished, validDraft, type Draft, type Form, type Control } from './answers';
import { fieldAt, personal, type Field } from './fields';

// Strip only unambiguous Canadian grouping. Never convert a dollar amount to a float.
export function dollars(text: string): string | undefined {
  const match = /^(-?)(?: *\$)? *(\d+|\d{1,3}(?:,\d{3})+|\d{1,3}(?: \d{3})+)(?:\.(\d{1,2}))?$/
    .exec(text.trim().replace(/[\u00a0\u202f]/g, ' '));
  if (!match) return;
  const whole = match[2]!.replace(/[ ,]/g, '').replace(/^0+(?=\d)/, '');
  if (whole.length > 14) return;
  const amount = match[1] + whole + '.' + (match[3] ?? '').padEnd(2, '0');
  try { parseDollars(amount); return amount; } catch { return; }
}

type Node = { children: Map<string, Node>; control?: Omit<Control, 'page'> };
const node = (): Node => ({ children: new Map() });
type Entries = Record<string, unknown>;
export type Ready = { kind: 'ready'; entries: Entries; leftOut: string[] };
type Invalid = { kind: 'invalid'; problems: Problem[]; leftOut: string[] };

function collect(draft: Draft, form: Form, pending?: ReadonlySet<string>) {
  const root = node();
  const problems: Problem[] = [];
  const fail = (field: string, message = 'Answer this question before continuing.') => {
    problems.push({ field, message });
    return undefined;
  };
  let includesHome: boolean | undefined;
  const acquisition: { specialAcquisition?: boolean; inheritedThisYear?: boolean } = {};
  const active = new Set<string>(['pickedAll']);
  for (const control of controls(draft, form)) {
    const { path } = control;
    if (control.missing) fail(path, 'A box is missing from this form. This version cannot give an estimate.');
    if (!fieldAt(path)) {
      fail('input', 'This page contains an unknown entry.');
      continue;
    }
    if (control.whenOff) {
      if (draft.parts[path] === undefined) { fail(path); continue; }
      if (!draft.parts[path] && control.whenOff === 'omit') continue;
    }
    if (path === 'rentalIncome.cca.includesHome') {
      active.add(path);
      const answer = draft.values[path];
      if (answer === 'true' || answer === 'false') includesHome = answer === 'true';
      else fail(path, 'Answer the question about a home before reviewing rental depreciation.');
      continue;
    }
    if (control.omitBlank && draft.values[path] === '') { active.add(path); continue; }
    // These two questions select statements. Neither is a tax entry.
    if (path === 'farmCca.specialAcquisition' || path === 'farmCca.inheritedThisYear') {
      const value = draft.values[path];
      active.add(path);
      if (value !== 'true' && value !== 'false') fail(path);
      else acquisition[path === 'farmCca.specialAcquisition' ? 'specialAcquisition' : 'inheritedThisYear'] = value === 'true';
      continue;
    }
    let at = root;
    for (const key of path.split('.')) {
      if (!at.children.has(key)) at.children.set(key, node());
      at = at.children.get(key)!;
    }
    if (at.control) fail(path, 'This entry appears twice.');
    at.control = control.whenOff && !draft.parts[path] ? { ...control, group: 'blank' } : control;
    active.add(path);
  }

  function read(path: string, at: Node, field: Field): unknown {
    const control = at.control;
    if (typeof field !== 'string') {
      if (control?.group && (!path.includes('.') || at.children.size)) return fail(path, 'Check which parts of this entry apply.');
      if (control?.group === 'blank') return null;
      if ('repeat' in field) {
        const count = draft.counts[path];
        if (count === undefined || count !== at.children.size || (!count && !path.includes('.')))
          return fail(path, 'Check the number of entries in this list.');
        const list: unknown[] = [];
        for (let i = 0; i < count; i++) {
          const row = at.children.get(String(i));
          if (!row) return fail(path, 'Finish every entry in this list.');
          list.push(read(path + '.' + i, row, field.repeat));
        }
        return list;
      }
      if (control?.group === 'unsure' && path === 'capitalGainsDeduction.history') return 'unsure';
      if (!at.children.size && control?.group !== 'empty') return fail(path);
      return Object.fromEntries(Array.from(at.children, ([key, child]) =>
        [key, read(path + '.' + key, child, field[key]!)]));
    }
    // Only the private question reader may supply a provisional confirmation.
    if (draft.values[path] === undefined && pending?.has(path) && field === 'boolean' && !path.startsWith('questions.') &&
        /(?:Conditions|Confirmed|Eligible|had200EligibleHours|noMedicalOverlap)$/.test(path)) return false;
    const value = draft.values[path];
    if (control?.statements) {
      const points = draft.ticks[path];
      if (!points || !control.statements.length || !control.statements.every(s => Object.hasOwn(points, s)))
        return fail(path, 'Review every statement before continuing.');
      const yes = control.statements.every(s => points[s] === true);
      return field === 'string' ? (yes ? 'yes' : 'no') : yes;
    }
    if (value === undefined) return fail(path);
    if (value === '' && (field === 'money' || control?.nullable)) return null;
    if (value === '') return fail(path);
    if (field === 'stable' && value === 'unsure') return value;
    if (field === 'boolean' || field === 'stable') {
      if (control?.nullable && value === 'unsure') return null;
      if (value !== 'true' && value !== 'false') return fail(path, 'Answer yes or no.');
      return value === 'true';
    }
    if (field === 'number') {
      if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) return fail(path, 'Enter a whole number.');
      return Number(value);
    }
    if (field === 'money') {
      if (value === 'unsure' && /^t5013Slips\.\d+\.(incomeForBox215|rentalCapitalGain)$/.test(path)) return value;
      return dollars(value) ?? fail(path, 'Enter dollars with up to two decimal places, for example $1,234.50.');
    }
    return value;
  }

  const entries: Entries = { taxYear: 2025 };
  for (const key of [...Object.keys(personal), 'questions', ...SECTION_IDS.filter(k => !Object.hasOwn(personal, k))]) {
    const at = root.children.get(key);
    if (at) entries[key] = read(key, at, fieldAt(key)!);
    else if (Object.hasOwn(SECTIONS, key)) {
      const id = key as keyof typeof SECTIONS;
      if (draft.selected.includes(id)) {
        if (applicable(draft, id)) fail(id, 'Not in the app yet. BrightTax cannot give an estimate for this topic.');
      }
      entries[key] = SECTIONS[id].none;
    }
  }
  const leftOut = [...new Set([...Object.keys(draft.values), ...Object.keys(draft.ticks)])]
    .filter(path => !active.has(path));
  return { entries, problems, leftOut, acquisition, includesHome };
}

// Read one page while other pages may be incomplete. No calculation or
// temporary scope answers are needed to find a mistake on a T4.
export function checkSlips(draft: Draft, form: Form = []): Problem[] {
  const { entries, problems } = collect(draft, form);
  const issues = problems.filter(p => p.field.startsWith('t4Slips'));
  const reader = new Reader();
  SECTIONS.t4Slips.read(reader, entries.t4Slips, 't4Slips', false);
  for (const problem of reader.problems) {
    const field = problem.field.replace(/\[(\d+)\]/g, '.$1');
    if (!issues.some(p => p.field === field)) issues.push({ field, message: problem.message });
  }
  return issues;
}

export function toEntries(draft: Draft, form: Form = []): Ready | Invalid {
  if (draft?.values && typeof draft.values === 'object') {
    for (const [field, value] of Object.entries(draft.values))
      if (typeof value === 'string' && value.length > 100_000 && fieldAt(field))
        return { kind: 'invalid', leftOut: [], problems: [{ field, message: 'This entry is too long. Check the amount.' }] };
  }
  if (!validDraft(draft)) return { kind: 'invalid', leftOut: [],
    problems: [{ field: 'input', message: 'These answers do not fit this version.' }] };
  const { entries, problems, leftOut } = collect(draft, form);
  if (draft.values.pickedAll !== 'true') problems.push({ field: 'pick', message: 'Confirm your list of slips and claims.' });
  for (const page of unfinished(draft, form))
    problems.push({ field: page, message: 'Finish this page before continuing.' });
  if (problems.length) return { kind: 'invalid', problems, leftOut };
  return { kind: 'ready', entries, leftOut };
}

// Kept separate from Ready. Only the question helpers consume this branch.
export function forQuestions(draft: Draft, form: Form = [], pending: readonly string[] = []) {
  const { entries, problems, acquisition, includesHome } = collect(draft, form, new Set(pending));
  return wording(entries, problems.filter(p => !p.field.startsWith('questions.')), includesHome, acquisition);
}
