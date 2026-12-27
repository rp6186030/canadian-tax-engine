import { expect, test } from 'vitest';
import { checkInput } from '../../../engine/input/check-input';
import { answerNone, pageFor, pages, tick } from '../answers';
import { calculationDraft, checks, choose, employeeResult, followUps, fresh, issues, migrate, order, pending, resize, withBlanks } from '../employee';
import { finish, toEntries } from '../entries';
import { estimate } from '../estimate';
import { fieldAt } from '../fields';
import { isPaper, isPensionList, latestCopy, paperSignature, pensionControls, pensionSteps, prefixes, rolloverBoxes, singleCopy } from '../pensions';
import { listSignature } from '../scope';
import { isSlip, signature } from '../slips';
import { files, fixture, reference } from './fixtures';

const returns = files.filter(name => /^(pensions|seniors)\/|^pension-stops\/0([124]|5-rrif-box-22-at-64)|^app-pensions\/0[123]|^rrsp-income\/0[13457]|^spousal-plan\/06|^t4a-students\/0[23457]/.test(name));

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
      else {
        v[id + '.single'] = singleCopy(id);
        v[id === 't4aOas' ? 'questions.oldAgeSecurity' : 'questions.cppBenefits'] = 'false';
      }
      v[id + '.latest'] = latestCopy;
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
    for (const marked of [undefined,'unsure','true','false']) {
      if (marked) s.draft.values[id + '.marked'] = marked;
      const fields = issues(s,id).map(x => x.field);
      expect(fields).toContain(id + '.latest');
      expect(fields.includes(id + '.marked')).toBe(!marked || marked === 'unsure');
    }
    s.draft.values[id + '.latest'] = latestCopy;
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
  expect(retiree).not.toContain('oldAgeSecurity');
  expect(retiree.filter(k => k === 'pensionIncome')).toHaveLength(1);
  expect(retiree.filter(k => /cpp|cpt/i.test(k))).toEqual([]);
  expect(asked('seniors/07')).toEqual(expect.arrayContaining(['cppPensionStarted','cppDisabilityPension',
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

test('only the last selected pension page in page order asks about a death', () => {
  const s = byName('pensions/03');
  s.draft.values.pensionFromSpouseDeath = 'true';
  expect(employeeResult(s)).toMatchObject({status:'unsupported',reasons:[{page:'t4rifSlips',box:'pensionFromSpouseDeath'}]});
  choose(s,'t4aSlips',true);
  delete s.draft.values.pensionFromSpouseDeath;
  expect(issues(s,'t4aSlips').map(p => p.field)).not.toContain('pensionFromSpouseDeath');
  expect(issues(s,'t4rifSlips').map(p => p.field)).toContain('pensionFromSpouseDeath');
});

test('unknown CPP details give an editable stop and never supply an election', () => {
  for (const key of ['receivedRetirementPensionAllYear','status','month']) {
    const s = byName('seniors/07');
    s.draft.values['cppElection.' + key] = 'unsure';
    expect(issues(s,'cppElection')[0]).toMatchObject({field:'cppElection.' + key,message:expect.stringContaining('CPT30')});
    expect(employeeResult(s)).toBeUndefined();
  }
});

test('an OAS or CPP exception needs an answer on its own slip, with the edit link back there', () => {
  for (const [page,path] of [['t4aOas','questions.oldAgeSecurity'],['t4aP','questions.cppBenefits']] as const) {
    const s = byName('pensions/02');
    expect(pageFor(path,s.draft.selected)).toBe(page);
    delete s.draft.values[path];
    expect(issues(s,page).map(p => p.field)).toContain(path);
    expect(employeeResult(s)).toBeUndefined();
    s.draft.values[path] = 'true';
    expect(employeeResult(s)).toMatchObject({status:'unsupported', reasons:[{page,box:path}]});
  }
});

test('identical separate slips require the copy check even with no amendments', () => {
  expect(latestCopy).toBe('I entered each valid 2025 slip once. I used one copy if I received the same slip on paper and online. I left out cancelled slips and used the latest valid copy of each amended slip.');
  const s = byName('pensions/01');
  const v = s.draft.values;
  expect(v['t4aSlips.0.box016']).toBe('42500.30');
  resize(s,2,'t4aSlips');
  for (const [key,value] of Object.entries(v)) if (key.startsWith('t4aSlips.0.')) v[key.replace('.0.','.1.')] = value;
  v['t4aSlips.marked'] = 'false';
  expect(issues(s,'t4aSlips').map(p => p.field)).toContain('t4aSlips.latest');
  expect(employeeResult(s)).toBeUndefined();
  expect(v.pensionFromSpouseDeath).toBeUndefined();
  v.pensionFromSpouseDeath = 'false';
  v['t4aSlips.latest'] = latestCopy;
  expect(issues(s,'t4aSlips')).toEqual([]);
  for (const group of checks(s).flat()) answerNone(s.draft,group.ids);
  s.checked = JSON.stringify(checks(s));
  for (const page of pages(withBlanks(s))) finish(withBlanks(s),page);
  expect(employeeResult(s)?.status).toBe('estimate');
});

test.each([['rrsp-income/03','t4rspSlips','28'],['pensions/04','t4rifSlips','22']] as const)(
  'positive %s other income requires the RDSP check, including a second slip', (file,id,box) => {
    const s = byName(file);
    const path = 'questions.rdspIncome';
    const v = s.draft.values;
    delete v[path];
    for (const amount of ['','-0.01','0.00','0.01','20000.00']) {
      v[id + '.0.box' + box] = amount;
      const positive = amount === '0.01' || amount === '20000.00';
      expect(checks(s).flat().some(g => g.ids.includes('rdspIncome'))).toBe(positive);
    }
    s.checked = JSON.stringify(checks(s));
    for (const page of pages(withBlanks(s))) finish(withBlanks(s),page);
    expect(employeeResult(s)).toBeUndefined();
    for (const answer of ['true','unsure']) {
      v[path] = answer;
      expect(issues(s,'scope').find(p => p.field === path)?.message).toMatch(/RDSP rollover/);
      expect(employeeResult(s)).toBeUndefined();
    }
    v[path] = 'false';
    expect(employeeResult(s)?.status).toBe('estimate');
    resize(s,2,id);
    v[id + '.0.box' + box] = '';
    v[id + '.1.box' + box] = '0.01';
    expect(rolloverBoxes(s.draft)).toEqual([(id === 't4rspSlips' ? 'T4RSP' : 'T4RIF') + ' box ' + box + ' on slip 2']);
  });

test('selecting CPP election never opens a placeholder page', () => {
  const s = byName('pensions/02');
  choose(s,'cppElection',true);
  expect(order(s)).not.toContain('cppElection');
  expect(withBlanks(s).selected).not.toContain('cppElection');
  expect(issues(s,'pick')[0]?.message).toMatch(/not selected any work/);
  expect(checks(s).flat().some(g => g.ids.includes('cpt30ElectionOrRevocation'))).toBe(false);
  const worker = byName('seniors/07');
  choose(worker,'cppElection',true);
  expect(order(worker)).toContain('cppElection');
  worker.draft.values['t4aP.box14'] = '0.00';
  expect(order(worker)).not.toContain('cppElection');
  expect(checks(worker).flat().some(g => g.ids.includes('cpt30ElectionOrRevocation'))).toBe(true);
});

test('CPP follows the engine for blank pay, explicit zero, deductions and multiple T4s', () => {
  const s = byName('seniors/07'), v = s.draft.values;
  Object.assign(v,{'t4Slips.0.box14':'48000','t4Slips.0.box26':'0.00','t4Slips.0.box16':'','t4Slips.0.box16A':'0.00'});
  expect(order(s)).not.toContain('cppElection');
  for (const [box,amount] of [['box26',''],['box26','0.01'],['box16','0.01'],['box16A','0.01']] as const) {
    v['t4Slips.0.'+box] = amount;
    expect(order(s)).toContain('cppElection');
    v['t4Slips.0.'+box] = '0.00';
  }
  resize(s,2);
  v['t4Slips.1.box26'] = '300';
  expect(order(s)).toContain('cppElection');
  v['t4aP.box16'] = '0.01';
  expect(order(s)).not.toContain('cppElection');
});

test('OAS 23 is separate from 22 and the two direct transfers have no input', () => {
  const s = byName('app-pensions/01');
  s.draft.values['t4aOas.box23'] = '12.34';
  const raw = toEntries(calculationDraft(s)!);
  expect(raw.kind === 'ready' && raw.entries.t4aOas).toMatchObject({box22:'1217.44',box23:'12.34'});
  for (const id of ['t4rifSlips','t4rspSlips'] as const) {
    choose(s,id,true);
    expect(pensionControls(s.draft,id).some(c=>/box(35|37)$/.test(c.path))).toBe(false);
  }
});
