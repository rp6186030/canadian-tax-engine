import { businessEntry } from '../../engine/input/sections/selfEmployment';
import { needsBusiness, businessDraft, businessTick, businessLocal, businessProblem, type BusinessStep } from './business';
import { landQuestion, landStop, saleLocal, saleProblem, type SaleStep } from './sales';
import { inlineTopic, careGroups, directions } from './working-family';
import sk from '../../data/2025/saskatchewan.json';
import { earlierClaim, earlierClaimLimit, included, claimant, claimantOptions, familyBox, familyDecision } from './family';
import { confirmations, decisions, isClaim, premiums, type Claim } from './claims';
import type { Section } from '../../engine/input/section';
import { conditionalMoney, foreign, foreignFollowUps } from './foreignPensions';
import type { PensionStep } from './pensions';
import type { SlipId } from './slips';
import { applicable } from './forms';
import { Reader } from '../../engine/input/reader';
import { CHILD_QUESTIONS } from '../../engine/input/sections/dependentChildren';
import { farmConfirmation, wording } from './questions';
import { parseDollars } from '../../engine/money';
import { SECTION_IDS, SECTIONS } from '../../engine/input/sections';
import type { Problem } from '../../engine/input/types';
import { baseControls, pages, subject, validDraft, type Page, type Draft, type Form, type Control } from './answers';
import { fieldAt, personal, type Field } from './fields';

import { dollars } from './dollars';
export { dollars };

type Node = { children: Map<string, Node>; control?: Omit<Control, 'page'> };
const node = (): Node => ({ children: new Map() });
type Entries = Record<string, unknown>;
export type Ready = { kind: 'ready'; entries: Entries; leftOut: string[] };
type Invalid = { kind: 'invalid'; problems: Problem[]; leftOut: string[] };

function dynamic(draft: Draft, path: string) {
  return /^(?:rentalIncome(?:\.additionalProperties\.\d+|\.cca(?:\.classes\.\d+\.dispositions\.\d+)?)?|farmCca|farmLandSales\.\d+)\.meetsConditions$/.test(path) ||
    (path === 'eligibleDependantConditions' && Object.entries(draft.values).some(([k, v]) =>
      /^dependentChildren\.\d+\.claim$/.test(k) && v === 'eligibleDependant'));
}

export function controls(draft: Draft, form: Form = []): ReturnType<typeof baseControls> {
  const all = baseControls(draft, form);
  if (!form.length && draft.selected.includes('selfEmployment')) {
    // Ask from the completed records only. A later RRSP or incomplete
    // claim must not hide the business statements.
    for (const c of all) if (businessTick(c.path)) {
      const selected=draft.selected.filter(id=>id==='selfEmployment' || id==='t4aSlips' || id==='businessVehicle');
      const path=c.path;
      const pending=['selfEmployment.meetsConditions','businessVehicle.meetsConditions'];
      const {prompts}=forQuestions({...draft,selected},[],pending);
      const prompt=prompts[path] ?? (path==='selfEmployment.meetsConditions' && selected.includes('businessVehicle')
        ? forQuestions({...draft,selected:selected.filter(id=>id!=='businessVehicle')},[],pending).prompts[path] : undefined);
      if (prompt) {
        c.prompt=prompt;
        c.statements=prompt.split('\n- ').slice(1);
      }
    }
  }
  const savings = draft.selected.filter(id => id === 'otherInterest' || id === 'dividendsWithoutSlip' || id === 'capitalGains');
  const investments = draft.selected.filter(id => id === 't3Slips' || id === 't5Slips');
  // The last investment page owns the checks that depend on both slip types.
  // Read only those slips here. A later, incomplete RRSP or T4E cannot hide a question.
  if (!form.length && investments.length) {
    const selected = investments;
    const page = selected.includes('t3Slips') ? 't3Slips' : 't5Slips';
    const { prompts } = forQuestions({ ...draft, selected });
    for (const [path, prompt] of Object.entries(prompts)) {
      if (path === 'jointInvestmentConditions' && savings.length) continue;
      if (path.endsWith('.treatyExempt')) all.push({ page, path, prompt });
      if (['t3Conditions','foreignIncomeConditions','foreignTaxConditions','jointInvestmentConditions'].includes(path)) {
        const statements = prompt.split('\n- ').slice(1);
        all.push({ page, path, prompt, statements });
      }
    }
  }
  if (!form.length && savings.length) {
    const {prompts} = forQuestions({...draft,selected:[...investments,...savings]},[],['capitalGains.meetsConditions']);
    const path = 'jointInvestmentConditions';
    const prompt = prompts[path];
    if (prompt) all.push({path, page:savings.includes('capitalGains') ? 'capitalGains' : savings.includes('dividendsWithoutSlip') ? 'dividendsWithoutSlip' : 'otherInterest',prompt});
  }
  if (!form.length && draft.selected.includes(foreign)) {
    const selected = draft.selected.filter(id => id === 't3Slips' || id === 't5Slips');
    const { entries } = collect({ ...draft, selected }, [], new Set());
    all.push(...foreignFollowUps(draft,entries,new Set(all.map(c => c.path))));
  }
  if (!form.length) return all;
  if (!all.some(c => dynamic(draft, c.path) || c.path.startsWith('benefits.children.'))) return all;
  const questions = forQuestions(draft, form);
  return all.filter(c => {
    const match = /^benefits\.children\.\d+\.(ccb|cgeb)$/.exec(c.path);
    if (match && draft.values['benefits.' + match[1]] !== 'yes' && !draft.ticks['benefits.' + match[1]]) {
      // Preserve an explicit false in a handwritten return, but never carry an
      // earlier Yes to a benefit the person now chooses to skip.
      if (draft.values[c.path] !== 'false') return false;
    }
    return !/^benefits\.children\.\d+\.disabilityTaxCredit$/.test(c.path) || questions.prompts[c.path];
  })
    .map(c => {
      if (!dynamic(draft, c.path)) return c;
      const path = c.path;
      if (path === 'farmCca.meetsConditions' || /^farmLandSales\.\d+\.meetsConditions$/.test(path)) {
        const group = farmConfirmation(questions, path as Parameters<typeof farmConfirmation>[1]);
        return { ...c, statements: [], ...group };
      }
      const prompt = path === 'eligibleDependantConditions' ? CHILD_QUESTIONS.eligibleDependantConditions : questions.prompts[path] ?? '';
      const statements = prompt.split('\n').filter(line => line.startsWith('- ') &&
        !/^- (Accrual counts|Cash counts|Cash is allowed|CCA cannot|Before claiming CCA)/.test(line)).map(line => line.slice(2));
      return { ...c, prompt, statements };
    });
}

type Current = ReturnType<typeof controls>;
function signature(draft: Draft, page: Page, current: Current): string {
  // These follow-up pages can appear after the slip list was confirmed.
  if (page === 'pick') return JSON.stringify(draft.selected.filter(id => id !== 'cppElection' && id !== 'scholarships' && id !== 'selfEmployment'));
  return JSON.stringify(current.filter(c => c.page === page)
    .map(c => [c.path, c.prompt, c.statements, c.group, c.nullable, c.whenOff, draft.parts[c.path], draft.counts[c.path],
      c.statements && subject(draft, c.path), c.path.endsWith('includesHome') && draft.values[c.path]]));
}

// A removed sentence must not spring back checked if a later edit restores it.
export function invalidate(draft: Draft, form: Form = []) {
  const current = controls(draft, form);
  for (const [path, points] of Object.entries(draft.ticks)) {
    const group = current.find(c => c.path === path);
    if (businessTick(path) && !group?.statements) continue;
    if (!group && path.startsWith('foreignPensions.')) continue; // A confirmation can temporarily hide another one.
    const same = draft.subjects[path] === subject(draft, path);
    for (const sentence of Object.keys(points))
      if (!same || !group?.statements?.includes(sentence)) delete points[sentence];
  }
  return current;
}

const explicit = (path: string, value?: string) => path.startsWith('benefits.') &&
  ['skip', 'unsure', 'no', 'yes'].includes(value ?? '');

export function finish(draft: Draft, page: Page, form: Form = []) {
  const current = invalidate(draft, form);
  const unseen = current.some(c => c.page === page && c.statements && !explicit(c.path, draft.values[c.path]) &&
    (!c.statements.length || c.statements.some(s => !Object.hasOwn(draft.ticks[c.path] ?? {}, s))));
  if (unseen || current.some(c => c.page === page && (c.missing ||
    (c.path.endsWith('includesHome') || c.path === 'farmCca.specialAcquisition' || c.path === 'farmCca.inheritedThisYear') &&
    !['true', 'false'].includes(draft.values[c.path] ?? '')))) delete draft.finished[page];
  else draft.finished[page] = signature(draft, page, current);
}

export function unfinished(draft: Draft, form: Form = []): Page[] {
  const current = controls(draft, form);
  return pages(draft).filter(page => draft.finished[page] !== signature(draft, page, current));
}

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
  for (const control of pending ? baseControls(draft, form) : controls(draft, form)) {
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
    if (!form.length && path.startsWith('homeSales.') && path.endsWith('.type') && draft.values[path] &&
        !landQuestion(draft,path.slice(0,-4))) fail(path,landStop);
    if (businessLocal(path)) {
      active.add(path);
      const problem=businessProblem(draft,path);
      if (problem) fail(path,problem);
      continue;
    }
    if (saleLocal(path)) {
      active.add(path);
      const issue=saleProblem(draft,path);
      if (issue) fail(path,issue);
      continue;
    }
    // App-only controls. These are never fields on an engine T4.
    if (path.endsWith('.box29') && path.startsWith('t4Slips.')) {
      active.add(path);
      if (draft.values[path] !== '') fail(path, 'BrightTax cannot estimate a T4 with an employment code in box 29.');
      continue;
    }
    if (path.endsWith('.latest')) {
      active.add(path);
      if (draft.values[path] !== control.prompt) fail(path, 'Remove replaced slips, then confirm the list.');
      continue;
    }
    if (path.startsWith('t5007Slips.') && path.endsWith('.box13')) {
      active.add(path);
      const code = draft.values[path];
      if (code === 'C') fail(path, 'This T5007 is cancelled. Remove it and use only valid slips.');
      else if (!['O','A','Blank on my slip'].includes(code ?? ''))
        fail(path,'Check the report code in box 13 with the payer. BrightTax cannot tell which copy is valid.');
      continue;
    }
    if (path.startsWith('t3Slips.') && path.endsWith('.box16')) {
      active.add(path);
      const code = draft.values[path];
      if (code === 'C') fail(path, 'Box 16 says this T3 is cancelled. Remove the slip before continuing.');
      else if (!['', 'O', 'A'].includes(code ?? '?')) fail(path, 'Check the report code in box 16.');
      continue;
    }
    if (path.endsWith('.portion85')) {
      active.add(path);
      const portion = dollars(draft.values[path] ?? '');
      const full = dollars(draft.values[path.replace(/portion85$/, 'box85')] ?? '');
      if (!portion || parseDollars(portion) <= 0) fail(path, 'Enter the eligible part of box 85, or choose No if none.');
      else if (full && parseDollars(portion) > parseDollars(full)) fail(path, 'This amount cannot exceed box 85 on this slip.');
      continue;
    }
    if (path.endsWith('.claim85')) {
      active.add(path);
      if (draft.values[path] === 'true' && draft.selected.includes('medicalExpenses')) continue;
      if (draft.values[path] !== 'false') fail(path, draft.values[path] === 'true'
        ? 'Add Medical expenses to Your slips to include these premiums.'
        : 'Choose whether to claim the premiums in box 85.');
      continue;
    }
    if (path === 'supportPayments.direction' || path.endsWith('.careGroup')) {
      active.add(path);
      const answer = draft.values[path] ?? '';
      if (!Object.hasOwn(path.endsWith('.careGroup') ? careGroups : directions,answer)) fail(path);
      if (answer === 'adult') fail(path, 'BrightTax cannot check the eligibility of a child aged 18 or older on Form T778.');
      continue;
    }
    if (path === earlierClaim) {
      active.add(path);
      const answer = draft.values[path];
      if (answer !== 'no') fail(path,answer ? earlierClaimLimit : 'Choose Yes, No or Unsure.');
      continue;
    }
    if (path === 'partnerTransfers.taxableIncome' && draft.values['partnerTransfers.claim']==='false') {
      active.add(path);
      const amount = dollars(draft.values[path] ?? '');
      const net = dollars(draft.values['partner.netIncome'] ?? '');
      if (!amount || amount.startsWith('-')) fail(path,'Copy your partner’s line 26000, including 0.00 for zero.');
      else if (net && parseDollars(amount)>parseDollars(net)) fail(path,'Your partner’s taxable income cannot exceed their net income. Check lines 26000 and 23600.');
      continue;
    }
    if (path === 'partnerTransfers.childCount') {
      active.add(path);
      const count = draft.values[path] ?? '';
      if (!/^\d+$/.test(count) || Number(count)!==included(draft))
        fail(path,'Check line 58209 against the children marked Yes on Dependent children.');
      // Validate the copied pair against the same unit as checkPartnerTransfers.
      // The engine checks for whole units but allows fewer than the list size.
      const amount = 'partnerTransfers.saskatchewan.dependentChildren';
      const full = dollars(draft.values[amount] ?? '');
      if (full && parseDollars(full) !== included(draft) * parseDollars(sk.values.dependentChildAmount.amount))
        fail(amount,'Copy the full line 58210 before the transfer. Check line 58209 and the children marked Yes.');
      continue;
    }
    if (path === claimant) {
      active.add(path);
      if (!Object.hasOwn(claimantOptions,draft.values[path] ?? '')) fail(path);
      continue;
    }
    if (decisions.includes(path) || familyDecision(path) || confirmations.includes(path)) {
      active.add(path);
      const answer = draft.values[path];
      if (confirmations.includes(path)) {
        if (answer !== 'true') fail(path, 'Check this page and confirm which boxes do not apply.');
      } else if (path.startsWith('partnerTransfers.use.') && answer === undefined) continue;
      else if (answer !== 'true' && answer !== 'false') fail(path, 'Answer yes or no.');
      else if (path.endsWith('.disabilityClaim') && answer === 'true')
        fail(path, 'Child caregiver amounts and disability transfers are not in the app yet. BrightTax cannot estimate this claim.');
      else if (path === 'medicalExpenses.forOthers' && answer === 'true')
        fail(path, 'Medical expenses for another dependant go on line 33199. BrightTax cannot include them yet.');
      continue;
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
      if (path === 'partnerTransfers' && control?.group === 'blank' && draft.values['partnerTransfers.claim'] === 'false') return null;
      if (path === 'benefits' && draft.values['benefits.skip'] === 'true' && control?.group === 'blank') return null;
      if (control?.group && ((!path.includes('.') && path !== 'scholarships' && path !== 'cppElection') || at.children.size)) return fail(path, 'Check which parts of this entry apply.');
      if (control?.group === 'blank') return null;
      if ('repeat' in field) {
        if (path === 'benefits.children' && !at.children.size && control) return [];
        const count = draft.counts[path];
        if (count === undefined || count !== at.children.size || (!count && !path.includes('.')))
          return fail(path, 'Check the number of entries in this list.');
        const list: unknown[] = [];
        for (let i = 0; i < count; i++) {
          const row = at.children.get(String(i));
          if (!row) return fail(path, 'Finish every entry in this list.');
          if (path === 'benefits.children' && draft.values[path + '.' + i + '.include'] === 'false') continue;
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
    if (value !== undefined && draft.ticks[path] && Object.keys(draft.ticks[path]).length)
      return fail(path, 'Choose an answer or review the statements again.');
    if (control?.statements && !explicit(path, value)) {
      if (value !== undefined || draft.subjects[path] !== subject(draft, path))
        return fail(path, 'Review every statement before continuing.');
      const points = draft.ticks[path];
      if (!points || !control.statements.length || !control.statements.every(s => Object.hasOwn(points, s)))
        return fail(path, 'Review every statement before continuing.');
      const yes = control.statements.every(s => points[s] === true);
      return field === 'string' ? (yes ? 'yes' : 'no') : yes;
    }
    if (value === undefined) return fail(path);
    if (conditionalMoney(path)) {
      if (value === 'unsure' && control?.nullable) return null;
      if (value === '') return control?.nullable && form.length ? null : fail(path, 'Enter the amount, enter 0.00 for none or choose Unsure.');
    }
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
  if (draft.selected.includes('medicalExpenses') && entries.medicalExpenses) {
    const total = (entries.medicalExpenses as { expenses?: string }).expenses;
    const claimed = premiums(draft, true).map(({ amount }) => dollars(amount));
    if (total && claimed.every(x => x !== undefined) &&
        claimed.reduce((sum, amount) => sum + BigInt(parseDollars(amount!)), 0n) > BigInt(parseDollars(total)))
      fail('medicalExpenses.expenses', 'This total is less than the T4 box 85 premiums you chose to claim. Include them once or change your choice on the T4.');
  }
  const leftOut = [...new Set([...Object.keys(draft.values), ...Object.keys(draft.ticks)])]
    .filter(path => !active.has(path));
  return { entries, problems, leftOut, acquisition, includesHome };
}

// Keep the retirement election on the same side of a late T4A or
// zero-income business as the return reader, even before confirmation.
export function activity(d:Draft) {
  if (!needsBusiness(d)) return null;
  const draft=businessDraft({...d,values:{...d.values}});
  const selected=draft.selected.filter(id=>id==='selfEmployment' || id==='businessVehicle');
  const {entries}=collect({...draft,selected},[],new Set(['selfEmployment.meetsConditions','businessVehicle.meetsConditions']));
  const reader=new Reader();
  const selfEmployment=SECTIONS.selfEmployment.read(reader,entries.selfEmployment,'selfEmployment',false);
  const businessVehicle=SECTIONS.businessVehicle.read(reader,entries.businessVehicle,'businessVehicle',false);
  if (!selfEmployment) return null;
  return businessEntry(reader,{selfEmployment,businessVehicle:businessVehicle ?? null,businessCca:null,farming:null});
}

// Read one page while other pages may be incomplete. No calculation or
// temporary scope answers are needed to find a mistake on a T4.
export function checkSlips(draft: Draft, id: BusinessStep | SlipId | PensionStep | SaleStep | Claim | 'rrsp' = 't4Slips'): Problem[] {
  // A missing confirmation must not mask an input error (for example,
  // business kilometres above total). This read cannot reach the estimate.
  const provisional=id==='selfEmployment' || id==='businessVehicle' ? new Set([id+'.meetsConditions']) : undefined;
  const { entries, problems } = collect(draft, [],provisional);
  const issues = problems.filter(p => (inlineTopic(p.field) === id || id === 'childCare' && p.field.endsWith('.careGroup') || p.field === id || p.field.startsWith(id + '.') || id === 'dependentChildren' && p.field === 'eligibleDependantConditions') && !p.field.endsWith('.treatyExempt'));
  const reader = new Reader();
  const section = SECTIONS[id] as Section<unknown>;
  const parsed = section.read(reader, entries[id], id, false);
  const stops = !provisional && id !== 't4Slips' && (!isClaim(id) || id==='netCapitalLosses') && parsed !== undefined && !reader.problems.length
    ? section.reasons(parsed, id, { taxYear: 2025, birthYear: Number(draft.values.birthYear), birthMonth: Number(draft.values.birthMonth) })
    : [];
  for (const problem of [...reader.problems, ...stops]) {
    const field = familyBox(problem.field.replace(/\[(\d+)\]/g, '.$1'),draft);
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
  const paths = baseControls(draft, form).filter(c => dynamic(draft, c.path)).map(c => c.path);
  const { entries, problems, acquisition, includesHome } = collect(draft, form, new Set([...paths, ...pending]));
  return wording(entries, problems.filter(p => !p.field.startsWith('questions.')), includesHome, acquisition);
}
