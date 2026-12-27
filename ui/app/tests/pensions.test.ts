import { expect, test } from 'vitest';
import { checkInput } from '../../../engine/input/check-input';
import { answerNone, pages, tick } from '../answers';
import { calculationDraft, checks, choose, employeeResult, followUps, fresh, issues, migrate, order, pending, resize, withBlanks } from '../employee';
import { finish, toEntries } from '../entries';
import { estimate } from '../estimate';
import { fieldAt } from '../fields';
import { isPaper, isPensionList, latestCopy, paperSignature, pensionControls, pensionSteps, prefixes, singleCopy } from '../pensions';
import { listSignature } from '../scope';
import { isSlip, signature } from '../slips';
import { files, fixture, reference } from './fixtures';

const returns = files.filter(name => /^(pensions|seniors|app-pensions)\/|^rrsp-income\/0[13457]|^spousal-plan\/06|^t4a-students\/0[23457]/.test(name));

// Enter values through the actual page definitions. No fixture controls or prefilled Last checks.
function typed(file: string) {
  const input = reference(file) as Record<string, unknown>;
  const s = fresh();
  const d = s.draft;
  const v = d.values;
  s.province = 'Saskatchewan';
  s.children = 'false';
  for (const k of ['birthYear','birthMonth','maritalStatus','hasDependants','residentOfSaskatchewanAllYear']) v[k] = String(input[k]);
  v.statusChangedIn2025 = v['questions.livedOutsideSaskatchewanAtEndOf2024'] = 'false';
  function enter(at: string, item: object) {
    for (const [k,value] of Object.entries(item)) if (value != null) {
      if (typeof value === 'object') enter(at + k + '.',value);
      else v[at + k] = String(value);
    }
  }
  for (const [id,item] of Object.entries(input)) {
    if (!item || (Array.isArray(item) && !item.length)) continue;
    if (isSlip(id)) {
      choose(s,id,true);
      const rows = item as Record<string,unknown>[];
      resize(s,rows.length,id);
      rows.forEach((r,i) => {
        enter(id + '.' + i + '.', r);
        if (id === 't5Slips' || id === 't3Slips') v[id + '.' + i + '.joint'] = String(r.joint ?? false);
        s.slips[id][i] = signature(id);
      });
    }
    if (isPaper(id)) {
      choose(s,id,true);
      if (isPensionList(id)) resize(s,(item as object[]).length,id);
      else v[id + '.single'] = singleCopy(id);
      prefixes(d,id).forEach((at,i) => {
        const entry = Array.isArray(item) ? item[i] : item;
        enter(at,entry);
        if (id === 't4rifSlips' || id === 't4rspSlips') v[at + 'spousal'] = String(entry.spousal ?? false);
        v[at + 'reviewed'] = paperSignature(id);
      });
      v[id + '.marked'] = 'false';
      if (isPensionList(id)) v.pensionFromSpouseDeath = 'false';
    }
  }
  if (input.rrsp) {
    choose(s,'rrsp',true);
    enter('rrsp.',input.rrsp);
    s.deduction = v['rrsp.amountToDeduct'] ? 'amount' : 'maximum';
  }
  if (input.cppElection) enter('cppElection.',input.cppElection);
  if (order(s).includes('scholarships')) {
    v['scholarships.program'] = String(!!input.scholarships);
    if (input.scholarships) enter('scholarships.',input.scholarships);
  }
  for (const id of ['t5Slips','t3Slips'] as const) for (const c of followUps(s,id))
    for (const text of c.statements ?? []) tick(d,c.path,text,true);
  s.list = listSignature(s.chosen);
  for (const group of checks(s).flat()) answerNone(d,group.ids);
  s.checked = JSON.stringify(checks(s));
  const temp = withBlanks(s);
  for (const page of pages(temp)) finish(temp,page);
  return s;
}

test.each(returns)('%s through the pension pages preserves every parsed entry', file => {
  const s = typed(file);
  expect(pending(s)).toEqual([]);
  const d = calculationDraft(s);
  expect(d).toBeDefined();
  const raw = toEntries(d!);
  if (raw.kind !== 'ready') throw Error(JSON.stringify(raw.problems));
  const direct = checkInput(reference(file));
  expect(direct.status).toBe('supported');
  expect(checkInput(raw.entries)).toStrictEqual(direct);
  const {draft,form} = fixture(file);
  const expected = estimate(draft,form);
  const actual = employeeResult(s);
  expect(expected.status).toBe('estimate');
  // Only the copy checks and topic choices are local to the screen.
  expect({ ...actual, leftOut: [] }).toStrictEqual(expected);
});

test('every paper has the complete engine shape and explicit copy checks', () => {
  for (const id of Object.keys(pensionSteps)) if (isPaper(id)) {
    const s = fresh();
    choose(s,id,true);
    const at = prefixes(s.draft,id)[0]!;
    s.draft.values[at + 'box018'] = '1';
    const fields = pensionControls(s.draft,id).filter(c => c.path.startsWith(at)).map(c => c.path.slice(at.length));
    expect(fields.sort()).toEqual(Object.keys(fieldAt(at.slice(0,-1))!).sort());
    for (const marked of [undefined,'unsure','true']) {
      if (marked) s.draft.values[id + '.marked'] = marked;
      expect(issues(s,id).map(x => x.field)).toContain(id + (marked === 'true' ? '.latest' : '.marked'));
    }
    s.draft.values[id + '.latest'] = latestCopy(id);
    expect(issues(s,id).map(x => x.field)).not.toContain(id + '.latest');
  }
});

test('a blank election, missing award choice and a missing spousal answer cannot supply an answer', () => {
  for (const [match,field] of [['seniors/06','cppElection.status'],['seniors/07','cppElection.month'],
    ['t4a-students/02','scholarships.program'],['spousal-plan/06','t4rifSlips.0.spousal'],
    ['pensions/01','pensionFromSpouseDeath'],['pensions/02','t4aP.single'], ['pensions/02','t4aOas.marked']] as const) {
    const s = typed(returns.find(f => f.startsWith(match))!);
    delete s.draft.values[field];
    expect(employeeResult(s),field).toBeUndefined();
  }
});

const byName = (match: string) => typed(returns.find(f => f.startsWith(match))!);

test('a previously blocked saved list gains empty slips and must be checked again', () => {
  const s = fresh();
  s.chosen = ['t4aSlips','t4aP','t4rifSlips'];
  s.list = listSignature(s.chosen);
  const next = migrate(s)!;
  expect(next.list).toBe('');
  expect(next.draft.selected).toEqual(s.chosen);
  expect(next.draft.counts).toEqual({t4aSlips:1,t4rifSlips:1});
  expect(issues(next,'t4aP').length).toBeGreaterThan(0);
  expect(employeeResult(next)).toBeUndefined();
  expect(s.draft.selected).toEqual([]);
});

test('the retired person and worker get different CPP questions, with one pension check', () => {
  const asked = (match: string) => checks(byName(match)).flat(2).flatMap(g => g.ids);
  const retiree = asked('pensions/02');
  expect(retiree).toEqual(expect.arrayContaining(['oldAgeSecurity','cppBenefits','pensionIncome']));
  expect(retiree.filter(k => k === 'pensionIncome')).toHaveLength(1);
  expect(retiree.filter(k => /cpp|cpt/i.test(k))).toEqual(['cppBenefits']);
  expect(asked('seniors/07')).toEqual(expect.arrayContaining(['cppBenefits','cppPensionStarted','cppDisabilityPension',
    'cpt30ElectionOrRevocation','cpt20Election']));
  expect(asked('spousal-plan/06')).toContain('spousalPlanIncome');
  expect(asked('pensions/03')).not.toContain('spousalPlanIncome');
  expect(asked('rrsp-income/04')).toContain('hbpOrLlpActivity');
});

test('the T4A boxes trigger just their follow-ups, even on a second slip', () => {
  const s = byName('pensions/01');
  resize(s,2,'t4aSlips');
  for (const [box,id] of [['105','scholarships'],['131','rdspIncome'],['028','selfEmployment']] as const) {
    const path = 't4aSlips.1.box' + box;
    for (const value of ['','0.00','0.01']) {
      s.draft.values[path] = value;
      expect(checks(s).flat(2).some(g => g.ids.includes(id))).toBe(value === '0.01');
    }
  }
});

test('an omitted control stops even when a fixture supplies the rest', () => {
  const {draft,form} = fixture('pensions/02-employer-pension-oas-cpp-at-70');
  for (const field of ['t4aOas.box21','t4aP.box20','t4aSlips.0.box016']) {
    const ready = toEntries(draft,form.filter(c => c.path !== field));
    expect(ready.kind === 'invalid' && ready.problems.map(p => p.field)).toContain(field);
  }
});

test('only an explicit No chooses basic. Excess awards and uncertain answers never show tax', () => {
  const s = byName('t4a-students/02');
  const raw = toEntries(calculationDraft(s)!);
  expect(raw.kind === 'ready' && raw.entries.scholarships).toBeNull();
  s.draft.values['scholarships.program'] = 'unsure';
  expect(issues(s,'scholarships')[0]?.message).toMatch(/enrolment/);
  expect(employeeResult(s)).toBeUndefined();
  const over = byName('t4a-students/03');
  over.draft.values['scholarships.fullTimeExempt'] = '999999';
  expect(employeeResult(over)).toMatchObject({status:'invalid',problems:[{box:'scholarships.fullTimeExempt'}]});
});

test.each([
  ['pensions/02','t4aOas.box18','-0.01',/negative taxable/],
  ['pensions/02','t4aP.box18','1',/estate/],
  ['pensions/02','t4aSlips.0.hasOtherBoxes','true',/another amount/],
  ['pensions/01','t4aSlips.0.box020','1',/commission/],
  ['pensions/01','t4aSlips.0.box048','1',/business/],
  ['pensions/03','t4rifSlips.0.box22','0.01',/guide/],
  ['rrsp-income/01','t4rspSlips.0.hasOtherAmounts','true',/other boxes/],
  ['rrsp-income/01','t4rspSlips.0.meetsConditions','false',/withdrawal/],
] as const)('%s blocks %s at its own box', (match,path,answer,why) => {
  const s = byName(match);
  s.draft.values[path] = answer;
  const id = path.split('.')[0]!;
  if (!isPaper(id)) throw Error(id);
  expect(issues(s,id).find(p => p.field === path)?.message).toMatch(why);
  expect(employeeResult(s)).toBeUndefined();
});

test('only the first selected pension page in page order asks about a death', () => {
  const s = byName('pensions/03');
  s.draft.values.pensionFromSpouseDeath = 'true';
  expect(employeeResult(s)).toMatchObject({status:'unsupported',reasons:[{page:'t4rifSlips',box:'pensionFromSpouseDeath'}]});
  choose(s,'t4aSlips',true);
  delete s.draft.values.pensionFromSpouseDeath;
  expect(issues(s,'t4aSlips').map(p => p.field)).toContain('pensionFromSpouseDeath');
  expect(issues(s,'t4rifSlips').map(p => p.field)).not.toContain('pensionFromSpouseDeath');
});

test('unknown CPP details give an editable stop and never supply an election', () => {
  for (const key of ['receivedRetirementPensionAllYear','status','month']) {
    const s = byName('seniors/07');
    s.draft.values['cppElection.' + key] = 'unsure';
    expect(issues(s,'cppElection')[0]).toMatchObject({field:'cppElection.' + key,message:expect.stringContaining('CPT30')});
    expect(employeeResult(s)).toBeUndefined();
  }
});
