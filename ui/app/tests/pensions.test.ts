import { expect, test } from 'vitest';
import { checkInput } from '../../../engine/input/check-input';
import { answerNone, pageFor, pages, tick } from '../answers';
import { calculationDraft, checks, choose, employeeResult, followUps, fresh, issues, migrate, order, pending, resize, withBlanks } from '../employee';
import { FOREIGN_PENSION_QUESTIONS } from '../../../engine/input/sections/foreignPensions';
import { earlierAmounts, foreign, foreignRow, pensionPoints } from '../foreignPensions';
import { controls, finish, toEntries } from '../entries';
import { beforeEdit, invalidateAnswers, typeValue, settleEdit } from '../dependencies';
import { estimate } from '../estimate';
import { fieldAt } from '../fields';
import { isPaper, isPensionList, latestCopy, paperSignature, pensionControls, pensionSteps, prefixes, rolloverBoxes, singleCopy } from '../pensions';
import { listSignature } from '../scope';
import { isSlip, signature } from '../slips';
import { files, fixture, reference } from './fixtures';

const returns = files.filter(name => /^foreign-pension\/0[1246]|^foreign-pension-tax\/0([1234]|5b)|^(pensions|seniors)\/|^pension-stops\/0([124]|5-rrif-box-22-at-64)|^app-pensions\/|^rrsp-income\/0[13457]|^spousal-plan\/06|^t4a-students\/0[23457]|^cpp-disability-pay\/0[23]/.test(name));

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
  const pensions = input.foreignPensions as object[];
  if (pensions.length) {
    choose(s,foreign,true);
    resize(s,pensions.length,foreign);
    enter(foreign + '.',pensions);
    for (const path of Object.keys(v)) if (path.startsWith(foreign + '.') && path.endsWith('Conditions')) delete v[path];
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
  // As on screen, answer treaty questions after selecting every slip.
  for (const id of ['t3Slips','t5Slips'] as const) {
    (input[id] as {treatyExempt?:boolean}[]).forEach((row,i) => {
      if (row.treatyExempt != null) v[id + '.' + i + '.treatyExempt'] = String(row.treatyExempt);
    });
  }
  // Checking the pension itself can reveal a second set of tax statements.
  for (const key of ['meetsConditions','taxConditions']) for (const c of followUps(s,'foreignPensions'))
    if (c.path.endsWith(key)) for (const text of c.statements ?? []) tick(d,c.path,text,true);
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
  const referenceInput = reference(file);
  if (file.startsWith('app-pensions/04')) {
    // The paper example gives two extra facts. Without U.K. tax and
    // investment withholding the engine asks neither of these questions.
    // Compare all active inputs, then the full untouched example below.
    expect(has(s,'foreignPensions.2.sourceExempt')).toBe(false);
    expect(controls(d!).some(c=>c.path === 'foreignTaxConditions')).toBe(false);
    const source = referenceInput as Record<string,unknown>;
    delete (source.foreignPensions as Record<string,unknown>[])[2]!.sourceExempt;
    source.foreignTaxConditions = null;
  }
  const direct = checkInput(referenceInput);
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

test('T4A(P) disability months accept a blank or the printed whole number and use the engine’s stops', () => {
  const s = byName('cpp-disability-pay/03');
  const v = s.draft.values, box = 't4aP.box21';
  v['questions.cppDisabilityPension'] = 'true';
  expect(employeeResult(s)?.status).toBe('estimate');
  for (const bad of ['0','13','-1','1.5']) {
    v[box] = bad;
    expect(issues(s,'t4aP')[0]).toMatchObject({ field: box });
    expect(employeeResult(s)).toBeUndefined();
  }
  v[box] = '';
  const raw = toEntries(calculationDraft(s)!);
  expect(raw.kind === 'ready' && raw.entries.t4aP).toMatchObject({ box21: null });
  expect(employeeResult(s)).toMatchObject({status:'unsupported',reasons:[
    { code:'CPP_QPP_DISABILITY', message:expect.stringContaining('Check box 21 of your T4A(P) slip') },
  ]});
  v['t4Slips.0.box26'] = '0.00';
  expect(employeeResult(s)?.status).toBe('estimate');
  v[box] = '1';
  expect(employeeResult(s)?.status).toBe('estimate');
  v['t4aP.box16'] = '';
  expect(issues(s,'t4aP')).toContainEqual({
    field:box,message:'Only enter disability months with a disability benefit in T4A(P) box 16.',
  });
});

test('a previously blocked saved list gains empty slips and must be checked again', () => {
  const s = fresh();
  delete s.nextChild;
  s.chosen = ['t4aSlips','t4aP','t4rifSlips','supportPayments'];
  s.list = listSignature(s.chosen);
  const next = migrate(s)!;
  expect(next.nextChild).toBe(0);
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

test.each(['020','048'])('T4A %s opens one business page and checks for both kinds of income',box=>{
  const s=byName('pensions/01');
  const at='t4aSlips.0.box';
  s.draft.values[at+box]='1';
  expect(order(s)).toContain('selfEmployment');
  expect(checks(s).flat().flatMap(g=>g.ids)).toContain('selfEmployment');
  expect(issues(s,'t4aSlips')).toEqual([]);
  s.draft.values[at+(box==='020'?'048':'020')]='2';
  expect(issues(s,'t4aSlips')[0]?.message).toContain('cannot combine commissions');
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

const pensionFields = (s: ReturnType<typeof fresh>) => controls(withBlanks(s)).filter(c => c.page === foreign);
const has = (s: ReturnType<typeof fresh>, field: string) => pensionFields(s).some(c => c.path === field);
function confirm(s: ReturnType<typeof fresh>, path: string) {
  const checklist = pensionFields(s).find(c => c.path === path)!;
  for (const text of checklist.statements!) tick(s.draft,path,text,true);
}

test('a pension alone asks the pension and foreign scope questions, with no investment checklist', () => {
  const s = byName('foreign-pension-tax/01');
  expect(checks(s).flat(2).flatMap(g => g.ids)).toEqual(expect.arrayContaining(['pensionIncome','foreignIncomeTax','foreignPropertyReporting']));
  expect(controls(withBlanks(s)).map(c => c.path)).not.toContain('foreignTaxConditions');
  expect(controls(withBlanks(s)).map(c => c.path)).not.toContain('foreignIncomeConditions');
});

test('the only new treaty answers belong to the same country, even after an incomplete row', () => {
  const s = byName('foreign-pension-tax/01');
  resize(s,3,foreign);
  const at = foreignRow(2);
  const v = s.draft.values;
  Object.assign(v,{[at + 'country']:'USA',[at + 'kind']:'other',[at + 'amount']:'725.00',[at + 'exemptAmount']:'0.00'});
  confirm(s,at + 'meetsConditions');
  expect(has(s,at + 'sourceExempt')).toBe(true);
  expect(has(s,foreignRow(1) + 'sourceExempt')).toBe(false);
  expect(has(s,at + 'eligibleTax')).toBe(false);
  expect(employeeResult(s)).toBeUndefined();
  v[at + 'country'] = 'GBR';
  expect(has(s,at + 'sourceExempt')).toBe(false);
  v[at + 'country'] = 'USA';
  v[at + 'kind'] = 'socialSecurity';
  expect(has(s,at + 'sourceExempt')).toBe(false);
  expect(has(s,at + 'longTerm')).toBe(true);
});

test('one cent of confirmed pension tax asks both untaxed slips, a refund does not', () => {
  const s = byName('foreign-pension-tax/01');
  const v = s.draft.values;
  for (const [id,key] of [['t3Slips','box25'],['t5Slips','box15']] as const) {
    choose(s,id,true);
    const at = id + '.0.';
    Object.assign(v,{[at + key]:'350.00',[at + 'foreignCountry']:'USA',[at + 'hasOtherBoxesOrCodes']:'false',[at + 'joint']:'false'});
    s.slips[id][0] = signature(id);
  }
  for (const [eligible,needed] of [['0.00',false],['0.01',true]] as const) {
    v[foreignRow(0) + 'eligibleTax'] = eligible;
    confirm(s,foreignRow(0) + 'taxConditions');
    for (const id of ['t3Slips','t5Slips']) {
      const path = id + '.0.treatyExempt';
      expect(has(s,path)).toBe(needed);
      expect(issues(s,foreign).some(p => p.field === path)).toBe(needed);
      v[id + '.0.foreignCountry'] = 'GBR';
      expect(has(s,path)).toBe(false);
      v[id + '.0.foreignCountry'] = 'USA';
    }
  }
});

test('foreign money keeps zero, requires a decision, and blocks a hidden earlier amount', () => {
  const s = byName('foreign-pension-tax/02');
  const v = s.draft.values;
  const at = foreignRow(0);
  const key = at + 'eligibleTax';
  for (const value of ['', 'unsure','1502.00']) {
    v[key] = value;
    expect(issues(s,foreign).some(p => p.field === key),value).toBe(true);
    expect(employeeResult(s)).toBeUndefined();
  }
  v[key] = '0.00';
  confirm(s,at + 'taxConditions');
  expect(issues(s,foreign)).toEqual([]);
  for (const [name,value] of [['sourceExempt','true'],['taxPaid','0.00'],['kind','socialSecurity'],['exemptAmount',v[at + 'amount']!]] as const) {
    const original = v[at + name]!;
    v[at + name] = value;
    expect(earlierAmounts(s.draft,pensionFields(s))).toContain(key);
    expect(issues(s,foreign)[0]?.message).toMatch(/Clear the earlier/);
    expect(employeeResult(s)).toBeUndefined();
    v[at + name] = original;
    expect(v[key]).toBe('0.00');
  }
});

test('a full exemption, source exemption, Social Security and uncertainty use the live branches', () => {
  const s = byName('foreign-pension-tax/01');
  const v = s.draft.values;
  const at = foreignRow(0);
  delete v[at + 'eligibleTax'];
  v[at + 'sourceExempt'] = 'true';
  expect(has(s,at + 'eligibleTax')).toBe(false);
  expect(has(s,at + 'taxConditions')).toBe(true);
  v[at + 'exemptAmount'] = v[at + 'amount']!;
  expect(has(s,at + 'sourceExempt')).toBe(false);
  expect(has(s,at + 'taxConditions')).toBe(false);
  v[at + 'exemptAmount'] = 'unsure';
  expect(issues(s,foreign).some(p => p.field === at + 'exemptAmount')).toBe(true);
  const us = byName('foreign-pension/01');
  us.draft.values[at + 'taxPaid'] = '7.00';
  expect(has(us,at + 'longTerm')).toBe(true);
  expect(has(us,at + 'eligibleTax')).toBe(false);
  expect(has(us,at + 'sourceExempt')).toBe(false);
  expect(has(us,at + 'taxConditions')).toBe(true);
  us.draft.values[at + 'longTerm'] = 'unsure';
  expect(issues(us,foreign).some(p => p.field === at + 'longTerm')).toBe(true);
});

test('the pension checklist preserves every live word and separates help from the assertions', () => {
  const prompt = FOREIGN_PENSION_QUESTIONS.meetsConditions;
  const parts = pensionPoints(prompt);
  expect(parts.map(p => p.text)).toHaveLength(5);
  expect(parts.filter(p => p.note).map(p => p.note)).toEqual(['A regular survivor pension counts.',
    'If I left the tax box blank or entered zero, there was none.']);
  expect(parts.flatMap(p => [p.text,p.note]).filter(Boolean).join(' ')).toBe(prompt.split('\n- ').slice(1).join(' '));
});

test('removing an earlier pension only moves the surviving pension’s own confirmations', () => {
  const s = byName('foreign-pension-tax/01');
  resize(s,2,foreign);
  const at = foreignRow(1);
  Object.assign(s.draft.values,{[at + 'country']:'USA',[at + 'kind']:'socialSecurity',[at + 'amount']:'7600.00',[at + 'longTerm']:'false'});
  confirm(s,at + 'meetsConditions');
  resize(s,1,foreign,0);
  expect(has(s,foreignRow(0) + 'longTerm')).toBe(true);
  expect(s.draft.values[foreignRow(0) + 'amount']).toBe('7600.00');
  expect(Object.keys(s.draft.ticks)).toEqual([foreignRow(0) + 'meetsConditions']);
  expect(issues(s,foreign)).toEqual([]);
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

test('the US credit can await confirmation without erasing a different pension, investment checks or typed tax', () => {
  const s = byName('app-pensions/04'), d = s.draft;
  const at = foreignRow(0), other = foreignRow(1);
  const treaty = 't5Slips.0.treatyExempt';
  const original = structuredClone(d.ticks[other+'taxConditions']);
  const investment = structuredClone(d.ticks.foreignIncomeConditions);
  expect(d.values[treaty]).toBe('true');
  const before = beforeEdit(s);
  d.values[at+'taxPaid'] = '2800';
  const cleared = invalidateAnswers(s,at+'taxPaid',false,before);
  expect(cleared.has(at+'meetsConditions-2')).toBe(true);
  expect(Object.keys(d.ticks[at+'meetsConditions']!)).toHaveLength(4);
  expect(d.ticks[at+'taxConditions']).toBeUndefined();
  expect(d.values[at+'sourceExempt']).toBeUndefined();
  expect(d.values[at+'eligibleTax']).toBe('2790.27');
  expect(d.values[treaty]).toBe('true');
  expect(d.ticks[other+'taxConditions']).toEqual(original);
  expect(d.ticks.foreignIncomeConditions).toEqual(investment);
  expect(employeeResult(s)).toBeUndefined();
  confirm(s,at+'meetsConditions');
  d.values[at+'sourceExempt'] = 'false';
  confirm(s,at+'taxConditions');
  expect(has(s,treaty)).toBe(true);
  expect(issues(s,foreign).map(p=>p.field)).not.toContain(treaty);
});

test('an untaxed pension loses its treaty answer only when its country loses the confirmed credit', () => {
  const s = byName('foreign-pension-tax/01'), d = s.draft;
  const at = foreignRow(1);
  resize(s,2,foreign);
  Object.assign(d.values,{[at+'country']:'USA',[at+'kind']:'other',[at+'amount']:'750.00',[at+'exemptAmount']:'0.00'});
  confirm(s,at+'meetsConditions');
  expect(has(s,at+'sourceExempt')).toBe(true);
  d.values[at+'sourceExempt'] = 'false';
  const before = beforeEdit(s);
  d.values[foreignRow(0)+'eligibleTax'] = '0.00';
  invalidateAnswers(s,foreignRow(0)+'eligibleTax',false,before);
  expect(d.values[at+'sourceExempt']).toBeUndefined();
  expect(d.values[at+'exemptAmount']).toBe('0.00');
  confirm(s,foreignRow(0)+'taxConditions');
  expect(has(s,at+'sourceExempt')).toBe(false);
});

test('US history follows the set of Social Security pensions and stays during unrelated country entry', () => {
  const s = byName('foreign-pension/01'), d = s.draft;
  const history = foreignRow(0)+'longTerm', at = foreignRow(1);
  const answer = d.values[history];
  expect(answer).toBeDefined();
  resize(s,2,foreign);
  const edit = (key:string,value:string) => {
    const previous = beforeEdit(s);
    d.values[at+key] = value;
    invalidateAnswers(s,at+key,false,previous);
  };
  for (const value of ['G','GB','GBR']) edit('country',value);
  edit('kind','socialSecurity');
  expect(d.values[history]).toBe(answer);
  edit('country','USA');
  expect(d.values[history]).toBeUndefined();
});

test('German pension edits keep each untaxed slip through confirmation and retire it on refund', () => {
  const s = byName('foreign-pension-tax/01'), d = s.draft, v = d.values;
  const at = foreignRow(0), tax = at+'taxPaid';
  Object.assign(v,{[at+'country']:'DEU',[tax]:'1800.00',[at+'eligibleTax']:'1000.00',[at+'sourceExempt']:'false'});
  confirm(s,at+'meetsConditions');
  confirm(s,at+'taxConditions');
  const treaty = ['t3Slips.0.treatyExempt','t5Slips.0.treatyExempt'];
  for (const [id,key] of [['t3Slips','box25'],['t5Slips','box15']] as const) {
    choose(s,id,true);
    const row = id+'.0.';
    Object.assign(v,{[row+key]:'350.00',[row+'foreignCountry']:'DEU',[row+'hasOtherBoxesOrCodes']:'false',[row+'joint']:'false'});
    s.slips[id][0] = signature(id);
  }
  for (const path of treaty) {
    expect(has(s,path)).toBe(true);
    v[path] = 'false';
  }
  const answers = () => treaty.map(k=>v[k]);
  typeValue(s,tax,'1800.0');
  typeValue(s,tax,'1800.00');
  expect(settleEdit(s).size).toBe(0);
  expect(answers()).toEqual(['false','false']);
  typeValue(s,tax,'1800.01');
  settleEdit(s);
  expect(employeeResult(s)).toBeUndefined();
  expect(treaty.some(k=>has(s,k))).toBe(false);
  expect(answers()).toEqual(['false','false']);
  confirm(s,at+'meetsConditions');
  v[at+'sourceExempt'] = 'false';
  confirm(s,at+'taxConditions');
  expect(treaty.every(k=>has(s,k))).toBe(true);
  expect(answers()).toEqual(['false','false']);
  typeValue(s,at+'eligibleTax','0.00');
  settleEdit(s);
  confirm(s,at+'taxConditions');
  expect(treaty.some(k=>has(s,k))).toBe(false);
  expect(answers()).toEqual([undefined,undefined]);
});

for (const id of ['t3Slips','t5Slips'] as const) test(id+' treaty review follows its owner and the old and new countries', () => {
  const s = byName('foreign-pension-tax/01'), d = s.draft, v = d.values;
  choose(s,id,true);
  resize(s,3,id);
  resize(s,3,foreign);
  const countries = ['DEU','USA','GBR'];
  countries.forEach((country,i) => {
    const at = foreignRow(i), row = id+'.'+i+'.';
    Object.assign(v,{[at+'country']:country,[at+'taxPaid']:'1800.00',[at+'eligibleTax']:'1000.00',
      [at+'sourceExempt']:'false',[row+'foreignCountry']:country,[row+'treatyExempt']:'false',[row+'joint']:'false'});
  });
  const edit = (key:string,text:string) => {
    const before = beforeEdit(s);
    v[id+'.0.'+key] = text;
    invalidateAnswers(s,id+'.0.'+key,false,before);
    return countries.map((_,i)=>v[id+'.'+i+'.treatyExempt']);
  };
  expect(edit('joint','true')).toEqual([undefined,'false','false']);
  v[id+'.0.treatyExempt'] = 'false';
  expect(edit('foreignCountry','USA')).toEqual([undefined,undefined,'false']);
});

test('withheld Social Security does not keep a US treaty answer after a full refund', () => {
  const s=byName('app-pensions/04'), d=s.draft, v=d.values;
  const at=foreignRow(0), ss=foreignRow(1), treaty='t5Slips.0.treatyExempt';
  Object.assign(v,{[at+'eligibleTax']:'2250.00',[ss+'kind']:'socialSecurity',[ss+'taxPaid']:'132.00',[ss+'longTerm']:'false'});
  for (const k of ['eligibleTax','exemptAmount','sourceExempt']) delete v[ss+k];
  confirm(s,ss+'meetsConditions');
  confirm(s,ss+'taxConditions');
  expect(v[treaty]).toBe('true');
  typeValue(s,at+'eligibleTax','0.00');
  settleEdit(s);
  confirm(s,at+'taxConditions');
  expect(v[treaty]).toBeUndefined();
  expect(has(s,treaty)).toBe(false);
  typeValue(s,at+'eligibleTax','2250.00');
  settleEdit(s);
  confirm(s,at+'taxConditions');
  expect(has(s,treaty)).toBe(true);
  expect(issues(s,foreign).map(p=>p.field)).toContain(treaty);
  expect(employeeResult(s)).toBeUndefined();
});

for (const first of ['taxPaid','country'] as const) test('moving one of two German pensions into the US, first edit '+first,()=>{
  const s=fresh(),d=s.draft,v=d.values;
  choose(s,foreign,true);
  resize(s,7,foreign);
  const countries=['DEU','USA','FRA'];
  for (const id of ['t3Slips','t5Slips'] as const) {
    choose(s,id,true);
    resize(s,3,id);
  }
  for (const id of ['t3Slips','t5Slips'] as const) {
    countries.forEach((country,i)=>{
      const at=id+'.'+i+'.';
      Object.assign(v,{[at+'foreignCountry']:country,[at+'treatyExempt']:'true',[at+'joint']:'false',
        [at+(id==='t3Slips'?'box25':'box15')]:'350.00'});
    });
  }
  [...countries,'DEU',...countries].forEach((country,i)=>{
    const at=foreignRow(i);
    Object.assign(v,{[at+'country']:country,[at+'amount']:'20000.00',[at+'kind']:'other',
      [at+'exemptAmount']:'0.00',[at+'sourceExempt']:'false'});
    if (i<4) Object.assign(v,{[at+'taxPaid']:'1800.00',[at+'eligibleTax']:'1000.00'});
  });
  const answers=()=>countries.map((_,i)=>[v['t3Slips.'+i+'.treatyExempt'],v['t5Slips.'+i+'.treatyExempt'],v[foreignRow(i+4)+'sourceExempt']]);
  const retained=['true','true','false'], cleared=[undefined,undefined,undefined];
  const at=foreignRow(3);
  for (const key of [first,first==='country'?'taxPaid':'country']) {
    typeValue(s,at+key,key==='country'?'USA':'1800.01');
    settleEdit(s);
    expect(answers()).toEqual(v[at+'country']==='DEU'?[retained,retained,retained]:[cleared,cleared,retained]);
  }
  expect(v[at+'eligibleTax']).toBe('1000.00');
  expect(v[at+'taxPaid']).toBe('1800.01');
  expect(v[at+'amount']).toBe('20000.00');
});

test('a current partner sees the app limit for a spousal RRSP box 22 or RRIF box 24 withdrawal',()=>{
  for (const [id,box] of [['t4rspSlips','box22'],['t4rifSlips','box24']] as const) {
    const s=fresh(),v=s.draft.values;
    choose(s,id,true);
    v.maritalStatus='married';
    v[id+'.0.spousal']='true';
    for (const amount of ['0.00','0.01','2500.00']) {
      v[id+'.0.'+box]=amount;
      expect(issues(s,id).find(p=>p.message.includes('T2205'))?.message).toBe(amount==='0.00' ? undefined :
        'BrightTax cannot estimate this withdrawal from a spousal plan with a current spouse or common-law partner. Check Form T2205 if your current partner contributed to your plans in 2023, 2024 or 2025.');
    }
    v.maritalStatus='widowed';
    expect(issues(s,id).some(p=>p.message.includes('T2205'))).toBe(false);
  }
});
