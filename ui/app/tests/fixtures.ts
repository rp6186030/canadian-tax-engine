// Test-only interpretation of the hand-written files. Omitted slips mean
// none, omitted scope checks mean No and uncopied T4 boxes mean blank.
import { readFileSync, readdirSync } from 'node:fs';
import { NO_ENTRIES, SECTION_IDS } from '../../../engine/input/sections';
import { QUESTIONS } from '../../../engine/input/scope';
import { ids, newDraft, pages, tick, type Control } from '../answers';
import { controls, finish } from '../entries';
import { boxNames, isPaper, prefixes } from '../pensions';
import { fieldsFor, isSlip } from '../slips';
import { fieldAt, personal } from '../fields';

const dir = 'tests/returns/';
export const files = readdirSync(dir, { recursive: true, encoding: 'utf8' })
  .filter(file => file.endsWith('.json')).sort().map(file => file.slice(0, -5));

type Input = Record<string, unknown> & { t4Slips?: Record<string, unknown>[] };
const read = (file: string): Input => JSON.parse(readFileSync(dir + file + '.json', 'utf8')).input;

// Independent reference, matching the conventions in tests/returns/engine.test.ts.
export function reference(file: string) {
  const { t4Slips = [], ...input } = read(file);
  return {
    ...NO_ENTRIES, taxYear: 2025, maritalStatus: 'single', hasDependants: false,
    residentOfSaskatchewanAllYear: true,
    questions: Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false])),
    t4Slips: t4Slips.map(slip => ({
      box16: null, box16A: null, box18: null, box20: null, box22: null, box24: null, box26: null,
      box44: null, box52: null, box55: null, box28: { cppQpp: false, ei: false, ppip: false },
      hasOtherBoxesOrCodes: false, ...slip,
    })), ...input,
  };
}

export function fixture(file: string) {
  const draft = newDraft();
  const form: Control[] = [];
  const input = read(file);
  Object.assign(draft.values, {
    pickedAll: 'true', maritalStatus: 'single', hasDependants: 'false',
    statusChangedIn2025: 'false', residentOfSaskatchewanAllYear: 'true',
  });
  for (const id of ids) draft.values['questions.' + id] = 'false';
  function enter(path: string, value: unknown) {
    if (Array.isArray(value)) {
      draft.counts[path] = value.length;
      form.push({ path });
      value.forEach((row, i) => enter(path + '.' + i, row));
    } else if (value && typeof value === 'object') {
      if (!Object.keys(value).length) form.push({ path, group: 'empty' });
      for (const [key, part] of Object.entries(value)) enter(path + '.' + key, part);
    } else if (typeof fieldAt(path) === 'object') {
      form.push({ path, group: value === 'unsure' ? 'unsure' : 'blank' });
    } else {
      if (!Object.hasOwn(personal, path) && !path.startsWith('questions.'))
        form.push({ path, nullable: value === null });
      draft.values[path] = value === null ? '' : String(value);
    }
  }
  for (const slip of input.t4Slips ?? []) {
    for (const box of ['16', '16A', '18', '20', '22', '24', '26', '44', '52', '55'])
      slip['box' + box] ??= null;
    slip.box28 ??= { cppQpp: false, ei: false, ppip: false };
    slip.hasOtherBoxesOrCodes ??= false;
  }
  if (['t4aSlips', 't4rifSlips', 't4rspSlips'].some(id => Array.isArray(input[id]) && input[id].length))
    input.pensionFromSpouseDeath ??= false;
  for (const [path, value] of Object.entries(input)) {
    const id = SECTION_IDS.find(k => k === path);
    if (id && !Object.hasOwn(personal, id)) {
      if (value === null || (Array.isArray(value) && value.length === 0)) continue;
      draft.selected.push(id);
    }
    enter(path, value);
  }
  // The handwritten JSON omits optional blank T4 boxes. Review every box,
  // preserving that precise raw encoding for comparison.
  for (const id of draft.selected) if (isSlip(id)) {
    for (let i = 0; i < (draft.counts[id] ?? 0); i++) for (const key of fieldsFor(id)) {
      if (id === 't5007Slips' && key === 'box13') continue; // Local report code, never an engine box.
      const path = id + '.' + i + '.' + key;
      if (!Object.hasOwn(draft.values, path)) {
        draft.values[path] = '';
        form.push({ path, omitBlank: true });
      }
    }
  }
  for (const id of draft.selected) if (isPaper(id)) {
    const keys = Object.keys(boxNames(id));
    if (id === 't4rifSlips' || id === 't4rspSlips') keys.push('spousal');
    for (const at of prefixes(draft,id)) for (const key of keys) {
      const path = at + key;
      if (Object.hasOwn(draft.values,path)) continue;
      draft.values[path] = '';
      form.push({ path, omitBlank: true });
    }
  }
  if (input.rrsp && draft.values['rrsp.amountToDeduct'] === undefined) {
    draft.values['rrsp.amountToDeduct'] = '';
    form.push({ path: 'rrsp.amountToDeduct', omitBlank: true });
  }
  // Hand-worked medical claims use their own section. Other returns leave the premiums out.
  for (const [i, slip] of (input.t4Slips ?? []).entries())
    if (slip.box85) {
      enter('t4Slips.' + i + '.claim85', draft.selected.includes('medicalExpenses'));
      if (draft.selected.includes('medicalExpenses')) enter('t4Slips.' + i + '.portion85', slip.box85);
    }
  if (form.some(c => c.path.startsWith('rentalIncome.cca.'))) draft.values['rentalIncome.cca.includesHome'] = 'false';
  if (form.some(c => c.path.endsWith('.landSale'))) draft.values['farmCca.specialAcquisition'] = 'false';
  for (const c of controls(draft, form)) if (c.statements) {
    const yes = draft.values[c.path] === 'true';
    for (const sentence of c.statements) tick(draft, c.path, sentence, yes);
  }
  for (const page of pages(draft)) finish(draft, page, form);
  return { draft, form };
}
