import { test, expect } from 'vitest';
import { checkInput } from '../../../engine/input/check-input';
import { answerNone, pages, tick } from '../answers';
import { finish, toEntries } from '../entries';
import { calculationDraft, checks, choose, employeeResult, followUps, fresh, issues, migrate, resetInvestments, resize, withBlanks } from '../employee';
import { fieldAt } from '../fields';
import { listSignature } from '../scope';
import { confirmation, fieldsFor, isSlip, label, rrsp, signature, slips, spec } from '../slips';
import { reference } from './fixtures';

test('all five raw shapes have reviewed fields, with only the documented companions outside the box list', () => {
  for (const id of Object.keys(slips)) if (isSlip(id)) {
    const names = fieldsFor(id);
    const raw = Object.keys(fieldAt(id + '.0')!).flatMap(k => k === 'box28' ?
      ['box28.cppQpp','box28.ei','box28.ppip'] : [k]);
    if (id === 't3Slips') raw.push('box16'); // Report code is reviewed in the app.
    if (id === 't3Slips' || id === 't5Slips') names.push('treatyExempt');
    expect(names.sort()).toEqual(raw.sort());
    for (const key of fieldsFor(id)) expect(label(id,key)).not.toMatch(/undefined/);
    for (const key of spec(id).stops) expect(confirmation(id)).toContain(key.slice(3));
  }
  expect(Object.keys(rrsp).sort()).toEqual(Object.keys(fieldAt('rrsp')!).sort());
});

// Populate only answers a person would type. No fixture form or silent No
// answers reach the production controls. Each slip has to be confirmed.
function typed(file: string) {
  const input = reference(file) as Record<string, unknown>;
  const s = fresh();
  const d = s.draft;
  s.province = 'Saskatchewan';
  s.children = 'false';
  Object.assign(d.values, { birthYear: String(input.birthYear), birthMonth: String(input.birthMonth),
    maritalStatus: 'single', residentOfSaskatchewanAllYear: 'true', statusChangedIn2025: 'false',
    hasDependants: 'false', 'questions.livedOutsideSaskatchewanAtEndOf2024': 'false' });
  for (const id of Object.keys(slips)) if (isSlip(id)) {
    const rows = input[id] as Record<string, unknown>[];
    if (!rows.length) continue;
    choose(s,id,true);
    resize(s,rows.length,id);
    for (const [i,entry] of rows.entries()) {
      const at = id + '.' + i + '.';
      for (const [key,v] of Object.entries(entry)) {
        if (key === 'box28' || v == null || key === 'joint') continue;
        d.values[at + key] = String(v);
      }
      if (id === 't5Slips' || id === 't3Slips') d.values[at + 'joint'] = String(entry.joint ?? false);
      s.slips[id][i] = signature(id);
    }
  }
  if (input.rrsp) {
    choose(s,'rrsp',true);
    for (const [key,v] of Object.entries(input.rrsp)) if (v != null) d.values['rrsp.' + key] = String(v);
    s.deduction = Object.hasOwn(d.values,'rrsp.amountToDeduct') ? 'amount' : 'maximum';
  }
  for (const id of ['t5Slips','t3Slips'] as const) for (const c of followUps(s,id))
    for (const text of c.statements ?? []) tick(d,c.path,text,true);
  s.list = listSignature(s.chosen);
  for (const group of checks(s).flat()) answerNone(d,group.ids);
  s.checked = JSON.stringify(checks(s));
  for (const page of pages(d)) finish(withBlanks(s),page);
  return s;
}

test.each(['app-slips/01-mixed','app-slips/02-t4e-only','app-slips/03-t5-t3-only',
  '12-rrsp-limit','14-rrsp-partial','no-t4/01-no-income','no-t4/02-interest-under-basic',
  'foreign-income/02-saskatchewan-credit','t3-slips/02-three-t3-and-t5',
  't3-slips/06-other-income-and-cost-base','ei-social-benefits/01-zero-rate','ei-social-benefits/02-maternity-parental'
])('%s reaches identical parsed inputs through the production pages', file => {
  const s = typed(file);
  const draft = calculationDraft(s);
  expect(draft).toBeDefined();
  const parsed = toEntries(draft!);
  expect(parsed.kind).toBe('ready');
  if (parsed.kind !== 'ready') throw Error('Expected complete pages');
  const direct = checkInput(reference(file));
  expect(direct.status).toBe('supported');
  expect(checkInput(parsed.entries)).toStrictEqual(direct);
  expect(employeeResult(s)?.status).toBe('estimate');
});

test('only the exact current slip confirmation can supply a blank and it cannot supply No', () => {
  const s = typed('app-slips/01-mixed');
  for (const id of Object.keys(slips)) if (isSlip(id)) {
    s.slips[id][0] = signature(id) + 'changed';
    expect(employeeResult(s)).toBeUndefined();
    s.slips[id][0] = signature(id);
    const path = id + '.0.' + spec(id).check;
    delete s.draft.values[path];
    expect(employeeResult(s)).toBeUndefined();
    s.draft.values[path] = 'false';
  }
  expect(withBlanks(s).values['t5Slips.0.box14']).toBe('');
  expect(s.draft.values['t5Slips.0.box14']).toBeUndefined();
  s.draft.values['t5Slips.0.box14'] = '0.00';
  expect(withBlanks(s).values['t5Slips.0.box14']).toBe('0.00');
  delete s.draft.values['t5Slips.0.joint'];
  expect(employeeResult(s)).toBeUndefined();
});

test('a same-country taxed T5 prompts the T3 treaty question and leaving it out cannot give a number', () => {
  const s = typed('app-slips/03-t5-t3-only');
  s.draft.values['t3Slips.0.box25'] = '100';
  s.draft.values['t3Slips.0.foreignCountry'] = 'USA';
  const path = 't3Slips.0.treatyExempt';
  const paths = () => followUps(s,'t3Slips').map(c => c.path);
  expect(paths()).toContain(path);
  expect(issues(s,'t3Slips').some(p => p.field === path)).toBe(true);
  expect(employeeResult(s)).toBeUndefined();
  s.draft.values[path] = 'true';
  choose(s,'t5Slips',false);
  expect(paths()).not.toContain(path);
  expect(s.draft.values[path]).toBeUndefined();
  expect(s.draft.values['t5Slips.0.box15']).toBeDefined();
});

test('joint interest alone gets help, while other joint amounts need a fresh statement review', () => {
  const s = typed('no-t4/02-interest-under-basic');
  s.draft.values['t5Slips.0.joint'] = 'true';
  expect(followUps(s,'t5Slips')).toEqual([]);
  s.draft.values['t5Slips.0.box14'] = '25';
  const c = followUps(s,'t5Slips')[0]!;
  expect(c.path).toBe('jointInvestmentConditions');
  expect(employeeResult(s)).toBeUndefined();
  for (const text of c.statements!) tick(s.draft,c.path,text,true);
  finish(withBlanks(s),'t5Slips');
  expect(employeeResult(s)?.status).toBe('estimate');
  resetInvestments(s);
  expect(s.draft.ticks[c.path]).toBeUndefined();
  expect(issues(s,'t5Slips').some(p => p.field === c.path + '-0')).toBe(true);
  expect(employeeResult(s)).toBeUndefined();
});

test('all RRSP amounts need answers, including the choice to take the maximum', () => {
  const s = typed('12-rrsp-limit');
  s.deduction = '';
  expect(employeeResult(s)).toBeUndefined();
  s.deduction = 'amount';
  expect(employeeResult(s)).toBeUndefined();
  s.draft.values['rrsp.amountToDeduct'] = '0.00';
  expect(employeeResult(s)?.status).toBe('estimate');
  for (const key of Object.keys(rrsp)) {
    const path = 'rrsp.' + key;
    const saved = s.draft.values[path]!;
    s.draft.values[path] = '';
    expect(employeeResult(s)).toBeUndefined();
    s.draft.values[path] = saved;
  }
});

test('version 2 migration retains the exact T4 text and refuses missing rows', () => {
  const s = typed('04-middle');
  const { deduction, ...rest } = s;
  const old = { ...rest, version: 2, slips: ['old'] };
  expect(migrate({ ...old, slips: [] })).toBeUndefined();
  const next = migrate(old)!;
  expect(next.version).toBe(4);
  expect(next.draft.values['t4Slips.0.box14']).toBe('140123.45');
  expect(next.draft.values['questions.otherIncome']).toBe('false');
  expect(next.draft.values['questions.employerPrpp']).toBeUndefined();
  expect(next.draft.finished.scope).toBeUndefined();
  expect(migrate({ ...next, version: 3 })).toBeUndefined();
  expect(next.slips.t4Slips).toEqual(['']);
  expect(next.deduction).toBe(deduction);
  expect(employeeResult(next)).toBeUndefined();
});

test('removing the middle slip moves its successor and confirmation, without keeping a stale result', () => {
  const s = typed('t3-slips/02-three-t3-and-t5');
  s.slips.t3Slips[1] = '';
  resize(s,2,'t3Slips',1);
  expect(s.draft.values['t3Slips.0.box21']).toBe('1250.50');
  expect(s.draft.values['t3Slips.1.box21']).toBe('849.51');
  expect(s.draft.values['t3Slips.1.box26']).toBeUndefined();
  expect(s.draft.values['t3Slips.2.box21']).toBeUndefined();
  expect(s.slips.t3Slips[1]).toBe(signature('t3Slips'));
  expect(employeeResult(s)).toBeUndefined();
});

test('each stopping amount and flag keeps its own engine reason at the box', () => {
  for (const id of ['t5Slips','t3Slips','t4eSlips'] as const) {
    for (const key of [...spec(id).stops,spec(id).check]) {
      const s = typed('app-slips/01-mixed');
      const field = id + '.0.' + key;
      s.draft.values[field] = key === spec(id).check ? 'true' : '1';
      const issue = issues(s,id).find(p => p.field === field);
      expect(issue,field).toBeDefined();
      if (key !== spec(id).check) expect(issue!.message).toContain(spec(id).labels[key]!);
      expect(employeeResult(s)).toBeUndefined();
    }
  }
});

test('an investment answer cannot come from an invisible or unreviewed condition', () => {
  const s = typed('app-slips/03-t5-t3-only');
  for (const path of ['t3Conditions','foreignIncomeConditions','foreignTaxConditions']) {
    const copy = structuredClone(s);
    delete copy.draft.ticks[path];
    expect(employeeResult(copy)).toBeUndefined();
    copy.draft.values[path] = 'true';
    expect(employeeResult(copy)).toBeUndefined();
  }
});
