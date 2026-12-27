import { DISABILITY_CONDITIONS_QUESTION } from '../../../engine/input/sections/disabilityAmount';
import { DISABILITY_SUPPORTS_QUESTIONS } from '../../../engine/input/sections/disabilitySupports';
import { latestCopy, paperSignature, singleCopy } from '../pensions';
import { rdspSlips, approvalHelp, careOptions } from '../disability';
import federal from '../../../data/2025/federal.json';
import saskatchewan from '../../../data/2025/saskatchewan.json';
import { parseRateFile } from '../../../engine/rate-file';
import { calculateReturn } from '../../../engine/return';
import { receipts } from '../working-family';
import { isDeepStrictEqual } from 'node:util';
import { transferKinds, omittedTransfer } from '../family';
import { locate, estimate } from '../estimate';
import previousReview from './drafts/3f435709-resume.json';
import removed from './drafts/5921a97d-removed.json';
import shipped from './drafts/98924dc8.json';
import unreleased from './drafts/434fa642.json';
import { claims, claimFields, claimSignature, isClaim } from '../claims';
import { test, expect } from 'vitest';
import { checkInput } from '../../../engine/input/check-input';
import { answerNone, pages, tick } from '../answers';
import { checkSlips, finish, toEntries } from '../entries';
import { ownCare, pending, answerComparison, comparisons, changeChild, startJulyList, validEmployee, calculationDraft, checks, choose, employeeResult, followUps, fresh, issues, migrate, resize, withBlanks } from '../employee';
import { beforeEdit, typeValue, settleEdit, invalidateAnswers, dependencies } from '../dependencies';
import { supported } from '../forms';
import { fieldAt, fields } from '../fields';
import { listSignature, scopeValues } from '../scope';
import { latest, confirmation, fieldsFor, isSlip, label, rrsp, signature, slips, spec } from '../slips';
import { files, fixture, reference } from './fixtures';

test('all live slip and contribution shapes have reviewed fields, with only the documented companions outside the box list', () => {
  for (const id of Object.keys(slips)) if (isSlip(id)) {
    const names = fieldsFor(id);
    const raw = Object.keys(fieldAt(id + '.0')!).flatMap(k => k === 'box28' ?
      ['box28.cppQpp','box28.ei','box28.ppip'] : [k]);
    if (id === 't5007Slips') raw.push('box13');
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
function typed(file: string, variant?: (input:Record<string,unknown>)=>void) {
  const input = reference(file) as Record<string, unknown>;
  variant?.(input);
  if (/^(app-family\/(09|10)|disability-supports\/(01|05))-/.test(file))
    input.medicalExpenses={expenses:'0.00',attendantOrFacilityCare:false,wageLossPlanIncome:false,meetsConditions:true};
  const s = fresh();
  const d = s.draft;
  s.province = 'Saskatchewan';
  s.children = String(!!(input.dependentChildren as unknown[]).length);
  Object.assign(d.values, { birthYear: String(input.birthYear), birthMonth: String(input.birthMonth),
    maritalStatus: String(input.maritalStatus), residentOfSaskatchewanAllYear: 'true', statusChangedIn2025: 'false',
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
      if (id==='t4Slips' && entry.box28) for (const [key,value] of Object.entries(entry.box28))
        d.values[at+'box28.'+key]=String(value);
      if (id === 't5Slips' || id === 't3Slips') d.values[at + 'joint'] = String(entry.joint ?? false);
      if (id === 't5007Slips') {
        d.values[at+'box13'] = 'O';
        d.values[id+'.latest'] = latest(id);
      }
      s.slips[id][i] = signature(id);
    }
  }
  if (input.t4aP) {
    choose(s,'t4aP',true);
    for (const [key,value] of Object.entries(input.t4aP)) if (value!=null) d.values['t4aP.'+key]=String(value);
    d.values['t4aP.latest']=latestCopy;
    d.values['t4aP.single']=singleCopy('t4aP');
    d.values['t4aP.reviewed']=paperSignature('t4aP');
    d.values['t4aP.marked']=d.values['questions.cppBenefits']='false';
  }
  if (input.t4aOas) {
    choose(s,'t4aOas',true);
    for (const [key,value] of Object.entries(input.t4aOas)) if (value!=null) d.values['t4aOas.'+key]=String(value);
    d.values['t4aOas.latest']=latestCopy;
    d.values['t4aOas.single']=singleCopy('t4aOas');
    d.values['t4aOas.reviewed']=paperSignature('t4aOas');
    d.values['t4aOas.marked']=d.values['questions.oldAgeSecurity']='false';
  }
  const papers=input.t4aSlips as object[];
  if (papers.length) {
    choose(s,'t4aSlips',true);
    resize(s,papers.length,'t4aSlips');
    papers.forEach((slip,i)=>{
      const at='t4aSlips.'+i+'.';
      for (const [key,value] of Object.entries(slip)) if (value!=null) d.values[at+key]=String(value);
      d.values[at+'reviewed']=paperSignature('t4aSlips');
    });
    d.values['t4aSlips.latest']=latestCopy;
    d.values['t4aSlips.marked']=d.values.pensionFromSpouseDeath='false';
  }
  if (input.rrsp) {
    choose(s,'rrsp',true);
    for (const [key,v] of Object.entries(input.rrsp)) if (v != null) d.values['rrsp.' + key] = String(v);
    s.deduction = Object.hasOwn(d.values,'rrsp.amountToDeduct') ? 'amount' : 'maximum';
  }
  // Your slips precedes the pages, so select the topics before entering the answers.
  const chosen = Object.keys(claims).filter(isClaim).filter(id=>input[id] != null && (id!=='otherDependants' || (input[id] as unknown[]).length) && (id !== 'dependentChildren' || s.children === 'true'));
  for (const id of chosen) choose(s,id,true);
  for (const id of chosen) {
    const data = input[id] as Record<string,unknown>;
    if (id === 'studentLoanInterest' || id === 'taxInstalments') d.values[id] = String(input[id]);
    else if (id==='otherDependants' || id === 'childCare' || id === 'supportPayments' || id === 'canadaWorkersBenefit' || id === 'partnerTransfers' || id === 'partner' || id === 'dependentChildren' || id === 'benefits') {
      if (id==='otherDependants') {
        const people=input.otherDependants as {care?:{transfer?:object;eligibleDependant?:object};medicalExpenses:string;tuitionTransferred:string}[];
        while ((d.counts.otherDependants ?? 0)<people.length) changeChild(s,id);
        for (const [i,p] of people.entries()) {
          const at=id+'.'+i+'.';
          d.values[at+'adultClaim']=String(!!p.care);
          if (p.care) {
            d.values[at+'eligibleClaim']=String(!!p.care.eligibleDependant);
            d.values[at+'transferClaim']=String(!!p.care.transfer);
          }
          d.values[at+'medicalClaim']=String(!!Number(p.medicalExpenses));
          d.values[at+'tuitionClaim']=String(!!Number(p.tuitionTransferred));
        }
      }
      if (id === 'childCare') {
        // tests/returns/child-disability/README.md, return 02.
        if (file.startsWith('child-disability/02-')) d.values['dependentChildren.0.careShare']='5000.25';
        const other = data.otherPerson as {netIncome:string;claimed:string;situation:{weeks:number;partTimeMonths:number}}|null;
        d.values['childCare.hasOther']=String(!!other);
        if (other) {
          if (input.partner) d.values['childCare.sameIncome']=String(other.netIncome===d.values['partner.netIncome']);
          d.values['childCare.exceptions']=String(!!(Number(other.claimed) || other.situation.weeks || other.situation.partTimeMonths));
        }
        let i=0;
        for (const key of ['childrenWithDisability','childrenBorn2019OrLater','childrenBorn2009To2018'])
          for (let n=0;n<Number(data[key] ?? 0);n++) d.values['dependentChildren.'+(i++)+'.careGroup']=key;
        while (i<d.counts.dependentChildren!) d.values['dependentChildren.'+(i++)+'.careGroup']='outside';
      }
      if (id === 'supportPayments') d.values['supportPayments.direction']=data.paid ? data.received?'both':'paid':'received';
      if (id === 'partner') {
        d.values['partner.hasRdsp'] = String(!!data.rdspIncome || !!data.rdspRepayment);
        d.values['partner.caregiver'] = String(!!data.caregiver);
      }
      if (id === 'dependentChildren') {
        for (const [i,c] of (input.dependentChildren as {disability?:{transfer?:object}}[]).entries()) {
          d.values[id+'.'+i+'.disabilityClaim']=String(!!c.disability);
          if (c.disability) d.values[id+'.'+i+'.transferClaim']=String(!!c.disability.transfer);
        }
        while ((d.counts.dependentChildren ?? 0)<Number(data.length)) changeChild(s,'dependentChildren');
        if (input.partner) {
          const amount = (input.partnerTransfers as {saskatchewan:{dependentChildren:string}}|null)?.saskatchewan.dependentChildren;
          const children = input.dependentChildren as {claim:string}[];
          const who = children.some(child=>child.claim==='childAmount') ? 'me' : Number(amount) ? 'partner' : 'neither';
          d.values['dependentChildren.claimant']=who;
          d.values['dependentChildren.earlierClaim']='no';
          if (who==='partner') d.values['partnerTransfers.childCount']=String(children.length);
          if (who!=='neither') children.forEach((child,i)=>d.values['dependentChildren.'+i+'.included']=String(who==='partner' || child.claim==='childAmount'));
          if (!input.partnerTransfers) {
            choose(s,'partnerTransfers',true);
            d.values['partnerTransfers.claim'] = 'false';
            if (who!=='neither') d.values['partnerTransfers.taxableIncome']=d.values['partner.netIncome']!;
          }
        }
      }
      if (id === 'partnerTransfers') {
        d.values['partnerTransfers.claim'] = 'true';
        for (const key of Object.keys(transferKinds)) {
          if (['federal','saskatchewan'].some(region=>Number((data[region] as Record<string,string>)[key])))
            d.values['partnerTransfers.use.'+key] = 'true';
        }
      }
      if (id === 'benefits') {
        d.counts['benefits.children'] = (data.children as unknown[]).length;
        d.values['benefits.hasChildren'] = String(!!d.counts['benefits.children']);
        d.values['benefits.newcomerInfo'] = String(!!data.newcomerInfo);
      }
      // Each pass exposes the next set of live questions.
      for (let pass = 0; pass < 8; pass++) {
        let changed = false;
        for (const c of claimFields(d,id)) {
          const key = c.path;
          if (c.option || key.endsWith('.confirm')) continue;
          if (c.derived || d.values[key] !== undefined || d.ticks[key]) continue;
          const val = key.endsWith('.include') ? true : key.endsWith('.disabilityClaim') ? false :
            key.split('.').reduce<unknown>((o,k) => (o as Record<string,unknown>)?.[k],input);
          if (val == null || c.optional && val === '0.00') continue;
          if (c.statements && val !== 'skip' && val !== 'unsure')
            for (const sentence of c.statements) tick(d,key,sentence,val === true || val === 'yes');
          else d.values[key] = String(val);
          changed = true;
        }
        if (!changed) break;
      }
      if (id === 'partner' && d.values['partner.hasRdsp'] === 'true') d.values['partner.confirm'] = claimSignature(d,id);
      if (id === 'canadaWorkersBenefit') d.values[id+'.confirm']=claimSignature(d,id);
      if (id === 'partnerTransfers') d.values['partnerTransfers.confirm'] = claimSignature(d,id);
    } else {
      if (id === 'rdspRepayment') {
        if (!rdspSlips(d).length) d.values['rdspRepayment.hasIncome']='false';
        d.values['rdspRepayment.repaid']='true';
      }
      if (id === 'tuition') {
        d.values['tuition.claimTraining'] = String(data.trainingCreditClaimed !== '0.00');
        d.values['tuition.transfer'] = String(data.transferredOut !== '0.00');
      }
      if (id === 'medicalExpenses') {
        d.values['medicalExpenses.forOthers'] = String((input.otherDependants as {medicalExpenses:string}[]).some(p=>Number(p.medicalExpenses)));
        for (const [i, slip] of (input.t4Slips as Record<string,string>[]).entries()) if (slip.box85) {
          d.values['t4Slips.' + i + '.claim85'] = 'true';
          d.values['t4Slips.' + i + '.portion85'] = slip.box85;
        }
      }
      for (const c of claimFields(d,id)) {
        const value = data[c.path.split('.')[1]!];
        if (c.derived || value == null || (c.optional && (value === '0.00' || value === 0))) continue;
        if (c.statements) for (const text of c.statements) tick(d,c.path,text,!!value);
        else d.values[c.path] = String(value);
      }
      if (id === 'otherInterest' || id === 'dividendsWithoutSlip') d.values[id+'.joint'] = String(data.joint ?? false);
      if (id === 'tuition' || id === 'donations') d.values[id + '.confirm'] = claimSignature(d,id);
    }
  }
  for (const id of ['dependentChildren','otherDependants'] as const) if (d.selected.includes(id))
    for (const c of claimFields(d,id)) if (c.statements) {
      const yes=c.path.split('.').reduce<unknown>((o,k)=>(o as Record<string,unknown>)?.[k],input);
      for (const text of c.statements) tick(d,c.path,text,yes===true);
    }
  for (const id of ['t5Slips','t3Slips'] as const) for (const c of followUps(s,id))
    for (const text of c.statements ?? []) tick(d,c.path,text,true);
  if (input.jointInvestmentConditions) d.values.jointInvestmentConditions='true';
  s.list = listSignature(s.chosen);
  for (const group of checks(s).flat()) answerNone(d,group.ids);
  s.checked = JSON.stringify(checks(s));
  for (const page of pages(d)) finish(withBlanks(s),page);
  if (d.values['childCare.hasOther']==='true') {
    const answers=['childCare.exceptions','questions.childCareStudy'].map(path=>[path,d.values[path]!] as const);
    for (const [path,answer] of answers) answerComparison(s,path,answer);
    for (const sentence of claimFields(d,'childCare').find(c=>c.path==='childCare.meetsConditions')!.statements!)
      tick(d,'childCare.meetsConditions',sentence,true);
    finish(withBlanks(s),'childCare');
  }
  if (d.selected.includes('childCare')) for (const c of claimFields(d,'childCare')) if (c.path.endsWith('.careChecked')) answerComparison(s,c.path,'true');
  if (d.selected.includes('childCare')) finish(withBlanks(s),'childCare');
  for (const id of checks(s).flat().flatMap(g=>g.ids))
    answerComparison(s,'questions.'+id,'false');
  s.checked=JSON.stringify(checks(s));
  finish(withBlanks(s),'scope');
  return s;
}

test.each([
  'cpp-disability-pay/01-all-year-disability-workers-benefit',
  'app-disability/03-single-parent-daycare-supports-medical-and-rdsp',
  'app-disability/01-work-supports-disability-and-medical',
  'app-disability/02-supported-wages-disability-and-rc210',
  'disability/01-complete-adult',
  'disability/02-no-claim',
  'disability/03-low-tax-cutoff',
  'disability/04-no-tax',
  'disability/05-turns-eighteen-december',
  'disability/06-minimum-tax-owed',
  'disability-supports/01-job-coach-and-equipment',
  'disability-supports/02-full-time-student',
  'disability-supports/04-medical-and-workers-benefit',
  'disability-supports/05-student-ei-repayment',
  'disability-supports/06-attendant-care-and-disability-amount',
  'rdsp-income/01-single-disability-groceries',
  'rdsp-income/02-senior-no-oas-repayment',
  'rdsp-income/03-worker-disability-supplement',
  'rdsp-income/04-parent-child-benefits',
  'rdsp-income/06-ei-and-rdsp-repayment',
  'rdsp-income/05-partner-amount-and-benefits',
  'app-family/08-couple-child-disability',
  'app-family/09-single-infirm-parent',
  'app-family/10-child-and-adult-disability-transfers',
  'child-disability/02-care-reduces-supplements',
  'child-disability/03-couple-two-transfers',
  'child-disability/04-child-uses-disability-amount',
  'child-disability/05-child-care-part-c',
  'child-disability/06-partner-caregiver-transfer',
  'adult-dependants/02-infirm-brother',
  'adult-dependants/03-adult-child-disability-transfers',
  'adult-dependants/04-two-provincial-choices',
  'adult-dependants/05-student-tuition-medical-and-care',
  'infirm-adults/03-healthy-parent-age-70',
  'infirm-adults/04-infirm-adult-child-disability',
  'infirm-adults/05-infirm-brother-medical',
  'infirm-adults/06-high-income-infirm-partner',
  'other-dependants/01-parent-tuition-at-cap',
  'other-dependants/02-couple-two-tuition-transfers',
  'other-dependants/03-parent-age-80',
  'other-dependants/04-two-relatives-and-own-expenses',
  'other-dependants/05-adult-child-refundable-supplement',
  'other-dependants/06-tuition-medical-and-donations',
  'app-everyday/01-work-compensation-ei-instalments','app-everyday/02-joint-income-and-refund-interest',
  'app-everyday/03-cost-base-foreign-tax-expenses','ei-social-benefits/06-compensation-assistance',
  'app-family/06-married-daycare-and-advances','app-family/07-separated-support-daycare-and-cwb',
  'child-care/01-single-expenses-limit',
  'child-care/02-single-two-child-limit',
  'child-care/03-single-earned-income-limit',
  'child-care/04-married-lower-income',
  'child-care/05-married-higher-income-studies',
  'child-care/06-married-lower-income-row-eight',
  'child-care-study/01-single-full-time',
  'child-care-study/02-single-part-time',
  'child-care-study/03-couple-shared-full-time',
  'child-care-study/04-couple-mixed-study',
  'child-care-study/06-single-part-b-and-benefits',
  'support-payments/01-worker-pays-in-full',
  'support-payments/02-worker-pays-in-part',
  'support-payments/03-parent-receives-support-and-cwb',
  'support-payments/05-spousal-support-and-interest',
  'support-payments/06-pays-one-partner-and-receives-from-another',
  'workers-benefit/01-phase-in',
  'workers-benefit/06-above-limit-no-claim-advance',
  'workers-benefit/14-rrsp-reduces-net',
  'family-workers-benefit/03-full-time-student',
  'family-workers-benefit/05-couple-with-child',
  'family-workers-benefit/06-rc210-advances',
  'partner-workers-benefit/02-filer-lower-earner',
  'partner-workers-benefit/06-both-rc210-advances',
  'partner-workers-benefit/07-ineligible-student-spouse',
  'app-family/01-common-law-two-children','app-family/02-married-partner-amount',
  'app-family/03-separated-eligible-dependant','app-family/04-married-child-amount-transfer','app-family/05-married-age-pension-transfer',
  'partner/01-zero-partner-income','partner/02-cent-below-basic','partner/03-higher-income-no-claim',
  'partner/05-medical-supplement','partner/07-married-in-2025','partner/08-widowed-before-2025',
  'children/02-three-children','children/03-child-with-income','children/05-married-lower-income','children/07-widowed-reduced-basic',
  'infirm-adults/02-zero-spouse-amount','benefits/02-single-parent-child-turns-six','benefits/03-couple-three-children',
  'benefits/04-couple-child-disability-benefit','benefits/05-one-child-shared-custody','benefits/06-high-income-couple-zero',
  'app-claims/01-employee-claims','app-claims/02-t5-turning-nineteen','donations/01-all-entries-complete','donations/18-zero','no-t4/04-interest-donations',
  'medical/05-supplement-at-max','medical/07-reduced-and-donations','students/01-complete',
  'students/09-transfer-at-cap','students/12-training-fees-limit','students/15-unused-first','no-t4/05-interest-tuition',
  'app-slips/01-mixed','app-slips/02-t4e-only','app-slips/03-t5-t3-only',
  '12-rrsp-limit','14-rrsp-partial','no-t4/01-no-income','no-t4/02-interest-under-basic',
  'foreign-income/02-saskatchewan-credit','t3-slips/02-three-t3-and-t5',
  't3-slips/06-other-income-and-cost-base','ei-social-benefits/01-zero-rate','ei-social-benefits/02-maternity-parental'
])('%s reaches identical parsed inputs through the production pages', file => {
  const s = typed(file);
  const draft = calculationDraft(s);
  expect(draft, JSON.stringify(s.chosen.map(id => isClaim(id) ? issues(s,id) : []))).toBeDefined();
  const parsed = toEntries(draft!);
  expect(parsed.kind).toBe('ready');
  if (parsed.kind !== 'ready') throw Error('Expected complete pages');
  const original = reference(file);
  const direct = checkInput(original);
  expect(direct.status).toBe('supported');
  // Some older examples ticked support even without a claim. The live
  // question instructs No in that case. Compare all other inputs and outputs.
  if (direct.status === 'supported' && direct.input.partner?.claimPartnerAmount === false && direct.input.partner.meetsConditions) {
    expect(checkInput(parsed.entries)).toStrictEqual(checkInput({ ...original, partner: { ...(original.partner as object), meetsConditions:false }}));
  } else if (/^(app-family\/(09|10)|disability-supports\/(01|05))-/.test(file)) {
    expect(checkInput(parsed.entries)).toStrictEqual(checkInput({...original,medicalExpenses:{
      expenses:'0.00',attendantOrFacilityCare:false,wageLossPlanIncome:false,meetsConditions:true}}));
  } else if (['adult-dependants/02','adult-dependants/03','adult-dependants/04','infirm-adults/03','infirm-adults/04'].some(k=>file.startsWith(k))) {
    expect(checkInput(parsed.entries)).toStrictEqual(checkInput({...original,otherDependantsConditions:false}));
  } else if (file === 'workers-benefit/06-above-limit-no-claim-advance') {
    expect(checkInput(parsed.entries)).toStrictEqual(checkInput({...original,canadaWorkersBenefit:{...(original.canadaWorkersBenefit as object),meetsConditions:false}}));
  } else if (file === 'partner-workers-benefit/07-ineligible-student-spouse') {
    const cwb = original.canadaWorkersBenefit as {partner:object};
    expect(checkInput(parsed.entries)).toStrictEqual(checkInput({...original,canadaWorkersBenefit:{...cwb,partner:{...cwb.partner,workingIncome:'0.00'}}}));
  } else expect(checkInput(parsed.entries)).toStrictEqual(direct);
  if (file.startsWith('app-family/06-')) expect(comparisons(s,true)?.incomes?.[0]).toContain('23,665.86');
  const originalFile = fixture(file);
  const directScreen = estimate(originalFile.draft,originalFile.form);
  const live = employeeResult(s);
  if (directScreen.status !== 'estimate' || live?.status !== 'estimate') throw Error('Missing estimate');
  const {leftOut: _leftOut, ...expected} = directScreen;
  const {leftOut: _excluded,...actual} = live;
  if (!isDeepStrictEqual(actual,expected)) expect(actual).toStrictEqual(expected);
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
  invalidateAnswers(s,'t5Slips.0.box14');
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
  expect(next.version).toBe(5);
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

test.each((['t5Slips','t3Slips','t4eSlips'] as const).flatMap(id =>
  [...spec(id).stops,spec(id).check].map(key => ({ id, key }))
))('$id $key keeps its own engine reason at the box', ({id,key}) => {
  const s = typed('app-slips/01-mixed');
  const field = id + '.0.' + key;
  s.draft.values[field] = key === spec(id).check ? 'true' : '1';
  const issue = issues(s,id).find(p => p.field === field);
  expect(issue,field).toBeDefined();
  if (key !== spec(id).check) expect(issue!.message).toContain(spec(id).labels[key]!);
  expect(employeeResult(s)).toBeUndefined();
});

test('an investment answer cannot come from an invisible or unreviewed condition', () => {
  const s = typed('app-slips/03-t5-t3-only');
  for (const path of ['t3Conditions','foreignIncomeConditions','foreignTaxConditions']) {
    const copy = structuredClone(s);
    invalidateAnswers(copy,path === 't3Conditions' ? 't3Slips.0.box25' : 't5Slips.0.box15');
    expect(copy.draft.ticks[path]).toBeUndefined();
    expect(employeeResult(copy)).toBeUndefined();
    copy.draft.values[path] = 'true';
    expect(employeeResult(copy)).toBeUndefined();
  }
});

const mixed = 'app-claims/01-employee-claims';
const birthday = 'app-claims/02-t5-turning-nineteen';

test('claims cover every single-person key, with only partner and child entries reserved', () => {
  const s = typed(mixed);
  for (const id of ['donations','tuition','medicalExpenses','benefits'] as const) {
    const sample = id === 'benefits' ? typed(birthday).draft : s.draft;
    for (const c of claimFields(sample,id)) if (!c.derived)
      expect(Object.hasOwn(dependencies,c.path),c.path).toBe(true);
    const fields = claimFields(id === 'benefits' ? typed(birthday).draft : s.draft,id)
      .map(c => c.path.split('.')[1]).filter(key => !['confirm','claimTraining','transfer','hasChildren','forOthers'].includes(key!));
    if (id === 'benefits') fields.push('partnerSplitIncome','cgebPartner');
    expect(fields.sort()).toEqual(Object.keys(fieldAt(id)!).sort());
  }
  expect(claimFields(s.draft,'studentLoanInterest').map(c => c.path)).toEqual(['studentLoanInterest']);
  expect(checks(s).flatMap(page => page.flatMap(group => group.ids))).toEqual(expect.arrayContaining([
    'donations','minimumTaxExceptions','medicalExpensesForOthers','tuitionEligibilityUncertain','skGraduateRetention',
  ]));
});

test('the exact claim review supplies only optional amounts and never answers a choice or notice amount', () => {
  const s = typed(mixed);
  const d = s.draft;
  for (const id of ['donations','tuition'] as const) {
    const path = id + '.confirm';
    d.values[path] = d.values[path]!.replace('I checked','Old text');
    expect(issues(s,id).some(p => p.field === path)).toBe(true);
    d.values[path] = claimSignature(d,id);
  }
  expect(d.values['tuition.foreignFees']).toBeUndefined();
  expect(withBlanks(s).values['tuition.foreignFees']).toBe('0');
  d.values['tuition.foreignFees'] = '0.00';
  expect(issues(s,'tuition').some(p => p.field === 'tuition.confirm')).toBe(true);
  for (const key of ['unusedFederal','unusedSaskatchewan','trainingCreditLimit','claimTraining','transfer']) {
    const path = 'tuition.' + key;
    const value = d.values[path]!;
    d.values[path] = '';
    d.values['tuition.confirm'] = claimSignature(d,'tuition');
    expect(withBlanks(s).values[path]).toBe('');
    expect(issues(s,'tuition').some(p => p.field === path), key).toBe(true);
    d.values[path] = value;
  }
  d.values['tuition.claimTraining'] = 'false';
  d.values['tuition.transferredOut'] = '100';
  d.values['tuition.confirm'] = claimSignature(d,'tuition');
  expect(withBlanks(s).values).toMatchObject({ 'tuition.trainingCreditClaimed': '0', 'tuition.transferredOut': '0' });
  expect(d.values['tuition.trainingCreditClaimed']).toBe('325.00');
  d.values['tuition.transfer'] = 'true';
  expect(withBlanks(s).values['tuition.transferredOut']).toBe('100');
});

test('medical review belongs to this total and all claimed T4 premiums, excluding declined ones', () => {
  const s = typed(mixed);
  const v = s.draft.values;
  v['t4Slips.0.box85'] = '480.30';
  expect(issues(s,'medicalExpenses').some(p => p.field === 'medicalExpenses.meetsConditions-0')).toBe(true);
  v['t4Slips.0.portion85'] = '480.30';
  resize(s,2,'t4Slips');
  v['t4Slips.1.box85'] = '$1,000.00';
  v['t4Slips.1.claim85'] = 'true';
  v['t4Slips.1.portion85'] = '1000';
  v['medicalExpenses.expenses'] = '1,480.29';
  const totalError = () => issues(s,'medicalExpenses').find(p => p.field === 'medicalExpenses.expenses');
  expect(totalError()?.message).toContain('less than');
  v['medicalExpenses.expenses'] = '1,480.30';
  expect(totalError()).toBeUndefined();
  v['t4Slips.1.claim85'] = 'false';
  v['medicalExpenses.expenses'] = '480.30';
  expect(totalError()).toBeUndefined();
  v['medicalExpenses.forOthers'] = 'true';
  expect(issues(s,'medicalExpenses').find(p => p.field === 'medicalExpenses.forOthers')?.message).toContain('33199');
  choose(s,'medicalExpenses',false);
  expect(issues(s,'t4Slips').find(p => p.field === 't4Slips.0.claim85')?.message).toContain('Add Medical');
});

test('age controls the extra benefit question and skipping or uncertainty keeps the tax estimate', () => {
  const s = typed(birthday);
  const d = s.draft;
  const path = 'benefits.under19Exception';
  expect(claimFields(typed(mixed).draft,'benefits').some(c => c.path === path)).toBe(false);
  delete d.values[path];
  expect(issues(s,'benefits').some(p => p.field === path)).toBe(true);
  d.values[path] = 'unsure';
  finish(withBlanks(s),'benefits');
  expect(employeeResult(s)).toMatchObject({status:'estimate',benefits:{status:'unsupported'}});
  d.values['benefits.skip'] = 'true';
  finish(withBlanks(s),'benefits');
  const result = employeeResult(s);
  expect(result?.status).toBe('estimate');
  if (result?.status === 'estimate') expect(result.benefits).toBeFalsy();
});

test('a v4 list with a previously unsupported claim reopens without losing a slip', () => {
  const old = {...typed('04-middle'),version:4};
  old.chosen.push('tuition');
  const next = migrate(old)!;
  expect(next.place).toBe('pick');
  expect(next.draft.selected).toContain('tuition');
  expect(next.draft.values['t4Slips.0.box14']).toEqual(old.draft.values['t4Slips.0.box14']);
  expect(employeeResult(next)).toBeUndefined();
});

test('only shipped version 4 drafts migrate, including a real T4 with box 85 declined', () => {
  const current = migrate(shipped)!;
  expect(current.version).toBe(5);
  expect(current.draft.displayNames.first).toBe('Test');
  expect(current.draft.values['t4Slips.0.claim85']).toBe('false');
  expect(current.draft.values['t4Slips.0.box14']).toBe('4000');
  expect(unreleased.draft.values['t4Slips.1.box14']).toBe('1400');
  expect(unreleased.draft.values['medicalExpenses.wageLossPlanIncome']).toBe('false');
  expect(migrate(unreleased)).toBeUndefined();
  for (const change of [{values:{'medicalExpenses.expenses':'1800'}},{ticks:{'benefits.stable':{point:true}}},
    {values:{'t4Slips.0.portion85':'100'}},{finished:{tuition:'done'}}])
    expect(migrate({...shipped,draft:{...shipped.draft,...change}})).toBeUndefined();
});

test('cancelled T3 slips stop on box 16', () => {
  const s = typed('app-slips/03-t5-t3-only');
  s.draft.values['t3Slips.0.box16'] = 'C';
  for (const errors of [checkSlips(withBlanks(s),'t3Slips'), issues(s,'t3Slips')])
    expect(errors.find(p => p.field === 't3Slips.0.box16')?.message).toContain('cancelled');
});

test('each slip can contribute only the part of premiums paid in the medical period', () => {
  const s = typed(mixed);
  const v = s.draft.values;
  const portion = 't4Slips.0.portion85';
  v['t4Slips.0.box85'] = '1200';
  v['medicalExpenses.expenses'] = '600';
  for (const amount of ['', '0', '1200.01']) {
    v[portion] = amount;
    expect(issues(s,'t4Slips').some(p=>p.field===portion),amount).toBe(true);
  }
  v[portion] = '600';
  expect(issues(s,'t4Slips')).toEqual([]);
  expect(issues(s,'medicalExpenses').some(p=>p.field==='medicalExpenses.expenses')).toBe(false);
});

test('a second wage edit revisits wage-loss payments, while box 46 revisits receipts', () => {
  const s = typed(mixed);
  const d = s.draft;
  resize(s,2);
  const v = d.values;
  v['t4Slips.0.box14'] = '4000';
  v['t4Slips.1.box14'] = '1000';
  v['medicalExpenses.expenses'] = '1800';
  v['medicalExpenses.wageLossPlanIncome'] = 'false';
  v['donations.charities'] = '200';
  v['donations.confirm'] = claimSignature(d,'donations');
  v['t4Slips.1.box14'] = '1400';
  invalidateAnswers(s,'t4Slips.1.box14');
  expect(v['medicalExpenses.wageLossPlanIncome']).toBeUndefined();
  expect(v['donations.confirm']).toBeTruthy();
  v['t4Slips.1.box46'] = '200';
  invalidateAnswers(s,'t4Slips.1.box46');
  expect(v['donations.confirm']).toBeUndefined();
  expect(v['donations.charities']).toBe('200');
  expect(claimFields(d,'donations').at(-1)?.prompt).toContain('I left gifts already reported in T4 box 46 out');
  expect(employeeResult(s)).toBeUndefined();
});

test('an edited birthday and 2024 province cannot reuse an old exception or tuition review', () => {
  const s = typed(birthday);
  s.draft.values.birthYear = '2008';
  invalidateAnswers(s,'birthYear');
  expect(s.draft.values['benefits.under19Exception']).toBeUndefined();
  const t = typed(mixed);
  const path = 'questions.livedOutsideSaskatchewanAtEndOf2024';
  t.draft.values[path] = 'true';
  invalidateAnswers(t,path);
  expect(t.draft.values['tuition.confirm']).toBeUndefined();
  expect(t.draft.values['tuition.claimTraining']).toBe('true');
  expect(t.draft.values['tuition.trainingCreditClaimed']).toBe('325.00');
  expect(locate('tuition.livedInSaskatchewanAtEndOf2024',t.draft)).toEqual({page:'about',box:path});
});

const familyFile = 'app-family/04-married-child-amount-transfer';
const threeChildren = 'benefits/03-couple-three-children';

test('one household choice projects all children, and declining the transfer names the omission', () => {
  const s = typed(familyFile);
  const d = s.draft;
  const v = d.values;
  const key = 'dependentChildren.claimant';
  v['dependentChildren.1.claim'] = 'childAmount';
  const claims = () => [0,1].map(i => withBlanks(s).values['dependentChildren.'+i+'.claim']);
  expect(claims()).toEqual(['none','none']);
  expect(locate('dependentChildren[1].claim',d).box).toBe('dependentChildren.1.included');
  v['partnerTransfers.claim'] = 'false';
  expect(omittedTransfer(d)).toBe(true);
  const draft = withBlanks(s, scopeValues(s.draft,s.chosen,s.list)!);
  draft.values.pickedAll = 'true';
  finish(draft,'partnerTransfers');
  const prepared = toEntries(draft);
  expect(prepared.kind).toBe('ready');
  if (prepared.kind === 'ready') expect(prepared.entries.partnerTransfers).toBeNull();
  v[key] = 'me';
  expect(claims()).toEqual(['childAmount','childAmount']);
  v['dependentChildren.1.included']='false';
  expect(claims()).toEqual(['childAmount','none']);
  expect(omittedTransfer(d)).toBe(false);
  v[key] = '';
  expect(validEmployee(s)).toBe(true);
  expect(issues(s,'dependentChildren')[0]?.field).toBe(key);
  expect(employeeResult(s)).toBeUndefined();
});

test('unknown line 23600, a missing child amount and a child disability claim stop at the answer', () => {
  const s = typed(familyFile);
  const v = s.draft.values;
  v['partner.netIncome'] = '';
  expect(issues(s,'partner')[0]?.message).toContain('23600');
  expect(employeeResult(s)).toBeUndefined();
  v['partnerTransfers.saskatchewan.dependentChildren'] = '0';
  expect(issues(s,'partnerTransfers')[0]?.message).toContain('58210');
  v['dependentChildren.1.disabilityClaim'] = 'true';
  expect(issues(s,'dependentChildren')).toContainEqual(expect.objectContaining({field:'dependentChildren.1.transferClaim'}));
});

test('hidden age amounts stay in the draft only, with a fresh review of the remaining transfer', () => {
  const s = typed('app-family/05-married-age-pension-transfer');
  const v = s.draft.values;
  const key = 'partnerTransfers.use.ageAmount';
  const age = 'partnerTransfers.federal.ageAmount';
  v[key] = 'false';
  invalidateAnswers(s,key);
  expect(v['partnerTransfers.confirm']).toBeUndefined();
  expect(v[age]).toBe('9028.00');
  v['partnerTransfers.confirm'] = claimSignature(s.draft,'partnerTransfers');
  const projected = withBlanks(s).values;
  expect(projected[age]).toBe('0');
  expect(projected['partnerTransfers.saskatchewan.seniorSupplementary']).toBe('0');
  expect(projected['partnerTransfers.federal.pensionIncomeAmount']).toBe('2000.00');
  expect(v[age]).toBe('9028.00');
  expect(checks(s).flatMap(page => page.flatMap(group => group.ids))).toContain('otherPersonSplitIncome');
});

test('both transfer schedules, partner and child controls have a reviewed dependency and raw path', () => {
  const d = typed(familyFile).draft;
  d.values['partner.hasRdsp'] = 'true';
  for (const id of ['partner','partnerTransfers','dependentChildren','benefits'] as const) {
    for (const c of claimFields(d,id)) if (!c.derived)
      expect(Object.hasOwn(dependencies,c.path.replace(/\.\d+\./,'.#.')),c.path).toBe(true);
  }
  for (const prefix of ['partner','partnerTransfers.federal','partnerTransfers.saskatchewan','dependentChildren.0']) {
    const fields = claimFields(d,prefix==='partner'?'partner':prefix==='dependentChildren.0'?'dependentChildren':'partnerTransfers');
    for (const key of Object.keys(fieldAt(prefix)!)) if (key !== 'disability')
      expect(fields.some(c=>c.path===prefix+'.'+key),prefix+'.'+key).toBe(true);
  }
  const cg = claimFields(d,'benefits').find(c=>c.path==='benefits.cgeb')!;
  expect(cg.statements![1]).toMatch(/partner’s information/);
  expect(cg.prompt).toContain('end of the previous month');
});

test('July starts with labels alone, and removing a middle child keeps the correct evidence after reload', () => {
  const first = typed('children/02-three-children');
  first.draft.displayNames.child1 = 'Middle';
  startJulyList(first.draft);
  expect(first.draft.counts['benefits.children']).toBe(3);
  expect(first.draft.displayNames.july1).toBe('Middle');
  expect(Object.keys(first.draft.values).some(k=>k.startsWith('benefits.children.'))).toBe(false);
  const s = typed(threeChildren);
  const d = s.draft;
  const year = d.values['benefits.children.2.birthYear'];
  d.displayNames.child1 = 'Middle';
  changeChild(s,'benefits',1);
  expect(d.values['benefits.children.1.birthYear']).toEqual(year);
  expect(d.counts.dependentChildren).toBe(3);
  expect(d.displayNames.child1).toBe('Middle');
  expect(issues(migrate(JSON.parse(JSON.stringify(s)))!,'benefits')).toEqual([]);
});

test('an excluded July row is absent from the engine and does not displace a correction link', () => {
  const s = typed(threeChildren);
  s.draft.values['benefits.children.0.include'] = 'false';
  const draft = withBlanks(s, scopeValues(s.draft,s.chosen,s.list)!);
  draft.values.pickedAll = 'true';
  finish(draft,'benefits');
  const ready = toEntries(draft);
  expect(ready.kind).toBe('ready');
  if (ready.kind === 'ready') expect((ready.entries.benefits as {children:unknown[]}).children).toHaveLength(2);
  expect(locate('benefits.children[0].birthYear',draft).box).toBe('benefits.children.1.birthYear');
  expect(locate('benefits.children[1].disabilityTaxCredit',draft).box).toBe('benefits.children.2.disabilityTaxCredit');
  const shared = typed('benefits/05-one-child-shared-custody');
  expect(locate('benefits.children',shared.draft,[],'CGEB_SHARED_CUSTODY').box).toBe('benefits.children.0.sharedCustody');
});

test('only marked children qualify for the sole claimant and must match both partner lines',()=>{
  const s=typed(familyFile), v=s.draft.values;
  v['dependentChildren.1.included']='false';
  expect(issues(s,'partnerTransfers').map(p=>p.field)).toEqual(expect.arrayContaining([
    'partnerTransfers.childCount','partnerTransfers.saskatchewan.dependentChildren']));
  v['partnerTransfers.childCount']='1';
  v['partnerTransfers.saskatchewan.dependentChildren']='7704.00';
  v['partnerTransfers.confirm']=claimSignature(s.draft,'partnerTransfers');
  expect(issues(s,'partnerTransfers')).toEqual([]);
  const me=typed('app-family/01-common-law-two-children');
  me.draft.values['dependentChildren.1.included']='false';
  answerComparison(me,'questions.childAmountExceptions','false');
  finish(withBlanks(me),'scope');
  me.checked=JSON.stringify(checks(me));
  const result=employeeResult(me);
  if (result?.status!=='estimate') throw Error('Expected a one-child SK428 amount');
  expect(result.lines.find(l=>l.ref.line==='58209')?.value).toMatchObject({count:1});
  expect(result.lines.find(l=>l.ref.line==='58210')?.value).toMatchObject({amount:770400});
  delete me.draft.values['dependentChildren.1.included'];
  expect(issues(me,'dependentChildren')[0]?.field).toBe('dependentChildren.1.included');
  expect(employeeResult(me)).toBeUndefined();
});

test('eligible dependant earlier in the year stops for Yes or Unsure even with a partner in December',()=>{
  const s=typed(familyFile);
  for (const answer of ['yes','unsure']) {
    s.draft.values['dependentChildren.earlierClaim']=answer;
    expect(issues(s,'dependentChildren')[0]).toMatchObject({field:'dependentChildren.earlierClaim',message:expect.stringContaining('Check Schedule 5')});
    expect(employeeResult(s)).toBeUndefined();
  }
});

test('CPP changes the order of taxable incomes only when the engine changes line 26000',()=>{
  const s=typed('app-family/01-common-law-two-children');
  for (const id of ['benefits','medicalExpenses']) choose(s,id,false);
  const d=s.draft, v=d.values;
  Object.assign(v,{birthYear:'1955',birthMonth:'11','t4Slips.0.box14':'60000','t4Slips.0.box16':'3361.75',
    't4Slips.0.box24':'60000','t4Slips.0.box26':'60000','partner.netIncome':'59500','partnerTransfers.taxableIncome':'59500'});
  for (const group of checks(s).flat()) answerNone(d,group.ids);
  s.checked=JSON.stringify(checks(s));
  s.list=listSignature(s.chosen);
  for (const page of pages(d)) finish(withBlanks(s),page);
  answerComparison(s,'questions.childAmountExceptions','false');
  answerComparison(s,'questions.otherPersonSplitIncome','false');
  s.checked=JSON.stringify(checks(s));
  finish(withBlanks(s),'scope');
  expect(employeeResult(s)?.status).toBe('estimate');
  expect(d.subjects['questions.childAmountExceptions']).toContain('59,052.04');
  const edit=(path:string,value:string)=>{
    v[path]=value;
    invalidateAnswers(s,path);
    s.slips.t4Slips[0]=signature('t4Slips');
    for (const group of checks(s).flat()) for (const id of group.ids)
      if (id!=='childAmountExceptions') d.values['questions.'+id]='false';
    s.checked=JSON.stringify(checks(s));
    for (const page of pages(d)) finish(withBlanks(s),page);
    return employeeResult(s);
  };
  expect(edit('t4Slips.0.box22','7000')?.status).toBe('estimate');
  expect(edit('birthMonth','1')).toBeUndefined();
  expect(d.finished.scope).toBeUndefined();
  expect(v['questions.childAmountExceptions']).toBeUndefined();
  expect(v['dependentChildren.claimant']).toBe('me');
  answerComparison(s,'questions.childAmountExceptions','false');
  expect(edit('questions.childAmountExceptions','false')?.status).toBe('estimate');
  expect(d.subjects['questions.childAmountExceptions']).toContain('59,527.54');
});

test('spelling changes do not reopen family answers, including RDSP and July statements',()=>{
  const s=typed('app-family/01-common-law-two-children');
  for (const [label,path] of [['partner','partner.nickname'],['child0','dependentChildren.0.nickname'],['july0','benefits.children.0.nickname']] as const) {
    s.draft.displayNames[label]='New spelling';
    expect(invalidateAnswers(s,path).size).toBe(0);
    expect(employeeResult(s)?.status).toBe('estimate');
  }
});

const careFile = 'child-care/04-married-lower-income';
const workerFile = 'partner-workers-benefit/06-both-rc210-advances';
const supportFile = 'support-payments/06-pays-one-partner-and-receives-from-another';

test('each T778, support and Schedule 6 input has a page and each saved answer has a dependency rule',()=>{
  for (const [file,id] of [[careFile,'childCare'],[workerFile,'canadaWorkersBenefit'],[supportFile,'supportPayments']] as const) {
    const d=typed(file).draft;
    Object.assign(d.values,{'childCare.sameIncome':'false','childCare.exceptions':'true','questions.childCareStudy':'true',
      'supportPayments.received.childSupport':'99999','canadaWorkersBenefit.partner.isEligibleSpouse':'true','t4Slips.0.box87':'1'});
    d.selected.push('dependentChildren');
    const fields=claimFields(d,id);
    const paths=fields.map(c=>c.path);
    function cover(prefix:string) {
      const kind=fieldAt(prefix);
      if (typeof kind==='object' && kind) for (const key of Object.keys(kind)) cover(prefix+'.'+key);
      else expect(paths,prefix).toContain(prefix);
    }
    cover(id);
    for (const c of fields) if (!c.derived)
      expect(Object.hasOwn(dependencies,c.path.replace(/\.\d+\./,'.#.')),c.path).toBe(true);
  }
});

test('child care needs an explicit income choice, a group per child and all four checks on that page',()=>{
  const s=typed(careFile), d=s.draft, v=d.values;
  const ids=checks(s).flat().flatMap(group=>group.ids);
  expect(v['childCare.otherPerson.netIncome']).toBeUndefined();
  expect(withBlanks(s).values['childCare.otherPerson.netIncome']).toBe(v['partner.netIncome']);
  for (const path of ['childCare.sameIncome','childCare.exceptions','dependentChildren.0.careGroup',
    'questions.childCareStudy','questions.childCareOvernight','questions.childCareDisability','questions.childCareAbroad']) {
    const answer=v[path]!;
    delete v[path];
    expect(issues(s,'childCare').map(p=>p.field),path).toContain(path);
    expect(employeeResult(s)).toBeUndefined();
    expect(ids).not.toContain(path.split('.')[1]);
    v[path]=answer;
  }
  v['childCare.sameIncome']='false';
  expect(issues(s,'childCare')[0]?.message).toContain('Do not guess');
  v['childCare.otherPerson.netIncome']='100';
  v['dependentChildren.0.careGroup']='adult';
  expect(issues(s,'childCare').find(p=>p.field.endsWith('.careGroup'))?.message).toContain('18 or older');
});

test('T778 rechecks the comparison on a changed income, not withholding, labels or a new spelling of pay',()=>{
  const s=typed(careFile), d=s.draft, v=d.values;
  expect(employeeResult(s)?.status).toBe('estimate');
  expect(d.subjects['questions.childCareStudy']).toContain('74,000.00');
  const edit=(path:string,text:string)=>{
    typeValue(s,path,text);
    settleEdit(s);
    s.slips.t4Slips[0]=signature('t4Slips');
    for (const group of checks(s).flat()) answerNone(d,group.ids);
    s.checked=JSON.stringify(checks(s));
    for (const page of pages(d)) finish(withBlanks(s),page);
    return employeeResult(s);
  };
  expect(edit('t4Slips.0.box22','5000')?.status).toBe('estimate');
  expect(edit('t4Slips.0.box14','$'+v['t4Slips.0.box14'])?.status).toBe('estimate');
  expect(edit('t4Slips.0.box44','30')).toBeUndefined();
  expect(d.finished.childCare).toBeUndefined();
  expect(v['childCare.exceptions']).toBeUndefined();
  expect(v['questions.childCareStudy']).toBeUndefined();
  expect(d.ticks['childCare.meetsConditions']).toBeUndefined();
  expect(v['childCare.expenses']).toBe('5750.25');
  expect(v['childCare.sameIncome']).toBe('true');
});

test('both RC210 box 10 amounts need a current review and clearing a claim never drops the advances',()=>{
  const s=typed(workerFile), d=s.draft, v=d.values;
  const at='canadaWorkersBenefit.';
  const active=checks(s).flat().flatMap(g=>g.ids);
  expect(active).toEqual(expect.arrayContaining(['cwbBox10Choice','cwbPartnerDied','cwbPartnerExemptIncome','otherPersonSplitIncome']));
  invalidateAnswers(s,at+'partner.advancedBasic');
  expect(v[at+'confirm']).toBeUndefined();
  expect(v['questions.cwbBox10Choice']).toBeUndefined();
  expect(d.finished.canadaWorkersBenefit).toBeUndefined();
  expect(employeeResult(s)).toBeUndefined();
  v[at+'claimBasic']='false';
  const fields=claimFields(d,'canadaWorkersBenefit');
  expect(fields.filter(c=>c.optional).map(c=>c.path)).toEqual(['advancedBasic','advancedDisability','partner.advancedBasic'].map(k=>at+k));
  expect(fields.find(c=>c.path.endsWith('meetsConditions'))?.derived).toBe(true);
  const family=typed('family-workers-benefit/05-couple-with-child');
  expect(checks(family).flat().flatMap(g=>g.ids)).toContain('sharedCustodyDisagreement');
});

test('only a received shortfall asks about personal support and a conflict leads back to that answer',()=>{
  const s=typed(supportFile), d=s.draft, v=d.values;
  const path='supportPayments.received.ownSupportDue';
  const visible=()=>claimFields(d,'supportPayments').some(c=>c.path===path);
  v['supportPayments.received.childSupport']='99999';
  expect(visible()).toBe(true);
  expect(issues(s,'supportPayments').map(p=>p.field)).toContain(path);
  v[path]='true';
  const c=claimFields(d,'supportPayments').find(c=>c.statements);
  for (const text of c?.statements ?? []) tick(d,c!.path,text,true);
  finish(withBlanks(s),'supportPayments');
  expect(employeeResult(s)).toMatchObject({status:'unsupported',reasons:expect.arrayContaining([
    expect.objectContaining({box:path,page:'supportPayments',message:expect.stringContaining('line 12800')})])});
  v['supportPayments.received.childSupport']=v['supportPayments.received.total']!;
  invalidateAnswers(s,'supportPayments.received.childSupport');
  expect(v[path]).toBeUndefined();
  expect(visible()).toBe(false);
  expect(v['questions.supportReceived']).toBeUndefined();
  expect(v['questions.supportPaid']).toBe('false');
  v['supportPayments.direction']='paid';
  expect(claimFields(d,'supportPayments').some(c=>c.path.startsWith('supportPayments.received.'))).toBe(false);
});

test('one check follows taxable incomes, the other follows non-zero claims, even before Review',()=>{
  const order='questions.childAmountExceptions', split='questions.otherPersonSplitIncome';
  for (const answer of ['true','false']) {
    const s=typed('app-family/01-common-law-two-children'), d=s.draft, v=d.values;
    const change=(path:string,value:string)=>{
      v[path]=value;
      invalidateAnswers(s,path);
      finish(withBlanks(s),'partnerTransfers');
      comparisons(s);
    };
    answerComparison(s,order,answer);
    answerComparison(s,split,answer);
    const saved=migrate(JSON.parse(JSON.stringify(s)))!;
    expect(comparisons(saved)?.facts?.otherPersonSplitIncome.join()).toContain('45200');
    expect(saved.draft.values[order]).toBe(answer);
    expect(saved.draft.values[split]).toBe(answer);
    change('partnerTransfers.taxableIncome','38,762.17');
    expect(v[order]).toBe(answer);
    change('partnerTransfers.taxableIncome','25000');
    expect(v[order]).toBeUndefined();
    expect(v[split]).toBe(answer);
    answerComparison(s,order,answer);
    const confirmMedical=(total:string)=>{
      v['medicalExpenses.expenses']=total;
      invalidateAnswers(s,'medicalExpenses.expenses');
      v['medicalExpenses.forOthers']=v['medicalExpenses.attendantOrFacilityCare']='false';
      for (const group of claimFields(d,'medicalExpenses')) for (const sentence of group.statements ?? [])
        tick(d,group.path,sentence,true);
      v['questions.medicalExpensesForOthers']='false';
      finish(withBlanks(s),'medicalExpenses');
      comparisons(s);
    };
    confirmMedical('7500');
    expect(v[split]).toBe(answer);
    confirmMedical('10');
    expect(v[split]).toBeUndefined();
    expect(v[order]).toBe(answer);
    expect(employeeResult(s)).toBeUndefined();
  }
});

test('missing partner taxable income or another unfinished check cannot supply a comparison answer',()=>{
  const s=typed('app-family/01-common-law-two-children'), d=s.draft;
  const key='questions.childAmountExceptions';
  delete d.values[key];
  delete d.values['partnerTransfers.taxableIncome'];
  expect(issues(s,'partnerTransfers')[0]?.field).toBe('partnerTransfers.taxableIncome');
  answerComparison(s,key,'true');
  expect(d.values[key]).toBeUndefined();
  d.values['partnerTransfers.taxableIncome']='30000';
  delete d.values['questions.foreignPropertyReporting'];
  answerComparison(s,key,'false');
  expect(d.values[key]).toBeUndefined();
  expect(employeeResult(s)).toBeUndefined();
});

test('removing a child keeps surviving marks, replacing the last claimant and switching partners reset the choice',()=>{
  const s=typed(familyFile), d=s.draft, v=d.values;
  const who='dependentChildren.claimant', check='questions.childAmountExceptions';
  changeChild(s,'dependentChildren');
  expect(v[who]).toBe('partner');
  expect(v['dependentChildren.2.included']).toBeUndefined();
  v['dependentChildren.1.included']='false';
  v['dependentChildren.2.included']='true';
  d.displayNames.child2='Third';
  changeChild(s,'dependentChildren',1);
  expect(v[who]).toBe('partner');
  expect(v['dependentChildren.0.included']).toBe('true');
  expect(v['dependentChildren.1.included']).toBe('true');
  expect(d.displayNames.child1).toBe('Third');
  expect(v[check]).toBe('false');
  expect(v['partnerTransfers.confirm']).toBeTruthy();
  changeChild(s,'dependentChildren',0);
  expect(v[check]).toBeUndefined();
  expect(v['partnerTransfers.confirm']).toBeUndefined();
  expect(v[who]).toBe('partner');
  changeChild(s,'dependentChildren');
  v['dependentChildren.1.included']='false';
  changeChild(s,'dependentChildren',0);
  expect(v[who]).toBeUndefined();
  v[who]='me';
  invalidateAnswers(s,who);
  expect(v['dependentChildren.0.included']).toBeUndefined();
});

test('declining a transfer keeps the ordering answer, reopening only a changed T1206 claim',()=>{
  const s=typed(familyFile), d=s.draft, v=d.values;
  v['partnerTransfers.claim']='false';
  invalidateAnswers(s,'partnerTransfers.claim');
  finish(withBlanks(s),'partnerTransfers');
  for (const group of checks(s).flat()) for (const id of group.ids)
    if (!['childAmountExceptions','otherPersonSplitIncome'].includes(id)) v['questions.'+id]='false';
  expect(comparisons(s)?.facts?.childAmountExceptions).toHaveLength(3);
  expect(v['questions.childAmountExceptions']).toBe('false');
  expect(v['questions.otherPersonSplitIncome']).toBeUndefined();
});

test('T778 checks CPP disability separately from the total CPP pension and Schedule 6',()=>{
  const s=typed('app-family/06-married-daycare-and-advances'), d=s.draft;
  const study='questions.childCareStudy', care='childCare.meetsConditions', cwb='canadaWorkersBenefit.meetsConditions';
  for (const key of ['t4aP.box22','t4aOas.box23','t4aSlips.0.box022','t4rifSlips.0.box28','t4rspSlips.0.box30'])
    invalidateAnswers(s,key);
  expect(d.ticks[care]).toBeDefined();
  expect(d.ticks[cwb]).toBeDefined();
  for (const key of ['t4aP.box16','t4aSlips.0.box105','t4aSlips.0.box130']) {
    d.ticks[care]=d.ticks[cwb]={seen:true};
    invalidateAnswers(s,key);
    expect(d.ticks[care]).toBeUndefined();
    expect(d.values[study]).toBe('false');
    expect(!!d.ticks[cwb]).toBe(key!=='t4aSlips.0.box105');
  }
});

test('settling CPP disability months reopens only comparisons whose engine evidence changes', () => {
  const s = typed('app-family/06-married-daycare-and-advances'), d = s.draft, v = d.values;
  choose(s,'t4aP',true);
  Object.assign(v,{'t4aP.box16':'1000','t4aP.box20':'1000','t4aP.box21':'6',
    't4aP.marked':'false','t4aP.single':singleCopy('t4aP'),'t4aP.latest':latestCopy,
    'questions.cppBenefits':'false'});
  s.list = listSignature(s.chosen);
  finish(withBlanks(s),'pick');
  const copy = () => {
    v['t4aP.reviewed'] = paperSignature('t4aP');
    finish(withBlanks(s),'t4aP');
  };
  const care = 'childCare.meetsConditions', worker = 'canadaWorkersBenefit.meetsConditions';
  const order = 'questions.childAmountExceptions', split = 'questions.otherPersonSplitIncome';
  const careAnswers = ['childCare.exceptions','questions.childCareStudy'];
  copy();
  for (const group of checks(s).flat()) answerNone(d,group.ids.filter(id =>
    ![...careAnswers,order,split].includes('questions.'+id)));
  const confirmCare = () => {
    for (const key of careAnswers) answerComparison(s,key,'false');
    const statements = claimFields(d,'childCare').find(c=>c.path===care)!.statements!;
    for (const sentence of statements) tick(d,care,sentence,true);
    finish(withBlanks(s),'childCare');
  };
  confirmCare();
  for (const key of [order,split]) answerComparison(s,key,'false');
  const oldIncome = comparisons(s,true)?.incomes;
  expect(oldIncome).toHaveLength(2);
  const oldSplit = d.subjects[split];
  expect(oldSplit).toContain('45300');
  expect(v[order]).toBe('false');
  expect(d.ticks[worker]).toBeDefined();

  // The cap still covers all wages at seven months, with the same deduction.
  typeValue(s,'t4aP.box21','5');
  settleEdit(s);
  copy();
  expect(comparisons(s,true)?.incomes).toEqual(oldIncome);
  expect(v[careAnswers[0]!]).toBe('false');
  expect(comparisons(s)?.facts).toBeDefined();
  expect(v[order]).toBe('false');

  typeValue(s,'t4aP.box21','12');
  expect(comparisons(s)).toBeUndefined();
  settleEdit(s);
  copy();
  expect(comparisons(s,true)?.incomes?.[0]).not.toBe(oldIncome?.[0]);
  for (const key of careAnswers) expect(v[key],key).toBeUndefined();
  expect(d.ticks[worker]).toBeDefined();
  confirmCare();
  expect(comparisons(s)?.facts).toBeDefined();
  expect(v[order]).toBeUndefined();
  expect(v[split]).toBe('false');
  expect(d.subjects[split]).toBe(oldSplit);
}, 20_000);

test('a pre-Review T778 answer belongs to the two incomes on screen, including after a reload',()=>{
  for (const file of [careFile,'child-care-study/03-couple-shared-full-time']) {
    const s=typed(file), d=s.draft, v=d.values;
    const path='questions.childCareStudy';
    const first=v[path];
    const both=comparisons(s,true)?.incomes;
    expect(both).toHaveLength(2);
    expect(d.subjects[path]).toBe(JSON.stringify(both));
    const saved=migrate(JSON.parse(JSON.stringify(s)))!;
    expect(comparisons(saved,true)?.incomes).toEqual(both);
    expect(saved.draft.values[path]).toBe(first);
    v['t4Slips.0.box44']='33.70';
    invalidateAnswers(s,'t4Slips.0.box44');
    s.slips.t4Slips[0]=signature('t4Slips');
    for (const group of checks(s).flat()) for (const key of group.ids) v['questions.'+key] ??= 'false';
    finish(withBlanks(s),'t4Slips');
    expect(comparisons(s,true)?.incomes?.[0]).not.toBe(both?.[0]);
    expect(v[path]).toBeUndefined();
    expect(v['childCare.exceptions']).toBeUndefined();
    expect(d.ticks['childCare.meetsConditions']).toBeUndefined();
    expect(employeeResult(s)).toBeUndefined();
  }
});

test('the T778 study entry leaves Schedule 6 eligibility intact only with an eligible dependant',()=>{
  const s=typed('child-care-study/03-couple-shared-full-time');
  const d=s.draft;
  const at='canadaWorkersBenefit.meetsConditions';
  invalidateAnswers(s,'childCare.study.fullTimeWeeks');
  expect(d.ticks[at]).toBeDefined();
  d.values['canadaWorkersBenefit.hasEligibleDependant']='false';
  invalidateAnswers(s,'childCare.study.fullTimeWeeks');
  expect(d.ticks[at]).toBeUndefined();
});
test('child numbers survive removal, reload and an empty list without assigning any number twice',()=>{
  let s=typed('app-family/03-separated-eligible-dependant');
  delete s.nextChild;
  const reload=()=>migrate(JSON.parse(JSON.stringify(s)))!;
  s=reload();
  changeChild(s,'dependentChildren');
  expect(s.childKeys).toEqual([0,1]);
  for (const invalid of [1,0,-1,2.5,NaN,'2',null]) expect(validEmployee({...s,nextChild:invalid})).toBe(false);
  changeChild(s,'dependentChildren',1);
  s=reload();
  changeChild(s,'dependentChildren');
  expect(s.childKeys).toEqual([0,2]);
  changeChild(s,'dependentChildren',0);
  changeChild(s,'dependentChildren',0);
  s=reload();
  changeChild(s,'dependentChildren');
  expect(s.childKeys).toEqual([3]);
  expect(s.nextChild).toBe(4);
});

test('compare family figures only after the edit settles and is complete', () => {
  const s=typed('app-family/01-common-law-two-children');
  const path='partnerTransfers.taxableIncome', order='questions.childAmountExceptions', split='questions.otherPersonSplitIncome';
  const current=s.draft.values[path]!;
  const saved=structuredClone(s.draft.subjects);
  typeValue(s,path,current.slice(0,-1));
  expect(comparisons(s)).toBeUndefined();
  expect(employeeResult(s)).toBeUndefined();
  expect(s.draft.subjects).toEqual(saved);
  typeValue(s,path,current);
  settleEdit(s);
  expect(employeeResult(s)?.status).toBe('estimate');
  expect(s.draft.subjects).toEqual(saved);
  typeValue(s,path,'25000');
  settleEdit(s);
  expect(comparisons(s)?.facts).toBeUndefined();
  expect(s.draft.values[order]).toBe('false');
  finish(withBlanks(s),'partnerTransfers');
  expect(comparisons(s)?.facts).toBeDefined();
  expect(s.draft.values[order]).toBeUndefined();
  expect(s.draft.values[split]).toBe('false');
});

const compensation = 'app-everyday/01-work-compensation-ei-instalments';
const shares = 'app-everyday/02-joint-income-and-refund-interest';
const fees = 'app-everyday/03-cost-base-foreign-tax-expenses';

test('T5007 report code stays local and uncertain copies, recipients and empty entries stop', () => {
  const s=typed(compensation), v=s.draft.values, id='t5007Slips';
  const at=id+'.1.';
  for (const code of ['O','A','Blank on my slip']) {
    v[at+'box13']=code;
    expect(issues(s,id)).toEqual([]);
    finish(withBlanks(s),id);
    const raw=toEntries(calculationDraft(s)!);
    if (raw.kind!=='ready') throw Error('Expected both slips');
    expect(raw.entries.t5007Slips).toEqual(reference(compensation).t5007Slips);
  }
  for (const code of ['','C','Other or unsure']) {
    v[at+'box13']=code;
    expect(issues(s,id).map(p=>p.field)).toContain(at+'box13');
    expect(employeeResult(s)).toBeUndefined();
  }
  v[at+'box13']='O';
  for (const value of ['true','unsure','']) {
    v[at+'box11NeedsReview']=value;
    expect(issues(s,id).map(p=>p.field)).toContain(at+'box11NeedsReview');
  }
  v[at+'box11NeedsReview']='false';
  delete v[id+'.latest'];
  expect(issues(s,id)[0]?.field).toBe(id+'.latest');
  delete v[at+'box10'];
  delete v[at+'box11'];
  expect(issues(s,id)[0]?.field).toBe(at+'box10');
});

test('T5007 changes follow the copy and the payment, even after removing the middle slip', () => {
  const s=typed(compensation), v=s.draft.values, id='t5007Slips';
  typeValue(s,id+'.0.box10','2054.20');
  settleEdit(s);
  expect(v[id+'.0.box11NeedsReview']).toBe('false');
  expect(v['questions.benefitsOutsideSlips']).toBeUndefined();
  expect(s.slips[id]).toEqual(['',signature(id)]);
  expect(v[id+'.latest']).toBe(latest(id));
  resize(s,3,id);
  expect(v[id+'.latest']).toBeUndefined();
  v[id+'.2.box11']='50.00';
  v[id+'.2.box11NeedsReview']='true';
  resize(s,2,id,1);
  expect(v[id+'.1.box11NeedsReview']).toBe('true');
  typeValue(s,id+'.1.box11','50.01');
  settleEdit(s);
  expect(v[id+'.1.box11NeedsReview']).toBeUndefined();
  expect(v[id+'.0.box11NeedsReview']).toBe('false');
});

test('Joint amounts exclude refund interest and follow the last source, including a settled age change', () => {
  const s=typed(shares), v=s.draft.values, joint='jointInvestmentConditions';
  const ask=()=>followUps(s,'otherInterest').map(c=>c.path);
  expect(ask()).toEqual([]);
  expect(followUps(s,'dividendsWithoutSlip').map(c=>c.path)).toEqual([joint]);
  typeValue(s,'otherInterest.onTaxRefund','1512.39');
  settleEdit(s);
  expect(v[joint]).toBe('true');
  expect(v['questions.familyTransferInterest']).toBe('false');
  expect(v['questions.otherInvestmentIncome']).toBeUndefined();
  typeValue(s,'birthYear','198');
  typeValue(s,'birthYear','1986');
  settleEdit(s);
  expect(v[joint]).toBe('true');
  typeValue(s,'birthYear','2008');
  settleEdit(s);
  expect(v[joint]).toBeUndefined();
  expect(v['questions.familyDividendTransfers']).toBeUndefined();
  for (const answer of ['','false','unsure']) {
    v[joint]=answer;
    expect(issues(s,'dividendsWithoutSlip').map(p=>p.field)).toContain(joint);
  }
  v[joint]='true';
  choose(s,'dividendsWithoutSlip',false);
  // The engine supplies guidance alone for joint interest without dividends.
  expect(v['otherInterest.joint']).toBe('true');
  expect(ask()).toEqual([]);
  expect(v[joint]).toBeUndefined();
});

test('A Canadian expense reopens only the applicable expense statement. A cost adjustment reopens the fee check.', () => {
  const s=typed(fees), d=s.draft, path='investmentExpenses.meetsConditions';
  const prior=structuredClone(d.ticks);
  typeValue(s,'investmentExpenses.carryingCharges','618.9');
  typeValue(s,'investmentExpenses.carryingCharges','618.92');
  settleEdit(s);
  expect(d.values[path]).toBe('true');
  expect(d.ticks).toEqual(prior);
  typeValue(s,'investmentExpenses.carryingCharges','618.93');
  settleEdit(s);
  expect(d.values[path]).toBeUndefined();
  const points=prior.foreignIncomeConditions!;
  expect(Object.keys(points).filter(k=>!d.ticks.foreignIncomeConditions![k])).toEqual([expect.stringMatching(/not claiming.*expense/)]);
  expect(d.ticks.t3Conditions).toEqual(prior.t3Conditions);
  expect(d.ticks.foreignTaxConditions).toEqual(prior.foreignTaxConditions);
  expect(s.slips.t3Slips[0]).toBe(signature('t3Slips'));
  for (const value of ['false','unsure']) {
    d.values[path]=value;
    expect(issues(s,'investmentExpenses')[0]?.message).toContain('No estimate');
  }
  d.values[path]='true';
  typeValue(s,'t3Slips.0.box42','274.30');
  settleEdit(s);
  expect(d.values[path]).toBeUndefined();
});

test('Instalments need an explicit amount. A prior blocked topic never counts as reviewed.', () => {
  const s=typed(compensation);
  typeValue(s,'taxInstalments','');
  settleEdit(s);
  expect(issues(s,'taxInstalments')[0]?.field).toBe('taxInstalments');
  typeValue(s,'taxInstalments','0');
  settleEdit(s);
  expect(issues(s,'taxInstalments')).toEqual([]);
  expect(s.slips.t5007Slips).toEqual([signature('t5007Slips'),signature('t5007Slips')]);
  const old=fresh();
  old.chosen.push('t5007Slips','otherInterest');
  old.list='previous list';
  const {t5007Slips: _unused,...slips}=old.slips;
  const upgraded=migrate({...old,slips});
  expect(upgraded?.slips.t5007Slips).toEqual(['']);
  expect(upgraded?.list).toBe('');
  expect(upgraded?.draft.values['otherInterest.joint']).toBeUndefined();
  expect(upgraded?.place).toBe('pick');
});

test('T5007 checks cover a partner without a slip and keep compensation separate from assistance',()=>{
  const s=typed('partner/01-zero-partner-income'), v=s.draft.values;
  const ids=()=>checks(s).flat().flatMap(group=>group.ids);
  const partner='questions.partnerSocialAssistance';
  expect(ids()).toContain('partnerSocialAssistance');
  choose(s,'t5007Slips',true);
  expect(ids()).toContain('benefitsOutsideSlips');
  v[partner]='false';
  v['questions.benefitsOutsideSlips']='false';
  typeValue(s,'t5007Slips.0.box10','600');
  settleEdit(s);
  expect(v[partner]).toBe('false');
  expect(v['questions.benefitsOutsideSlips']).toBeUndefined();
  typeValue(s,'t5007Slips.0.box11','0.01');
  settleEdit(s);
  expect(v[partner]).toBeUndefined();
  v['t5007Slips.0.box11NeedsReview']='true';
  expect(issues(s,'t5007Slips').some(p=>p.message.includes('who should report'))).toBe(true);
  expect(employeeResult(s)).toBeUndefined();
});

test('Savings without slips ask the applicable checks even before someone enters a positive dividend',()=>{
  const s=fresh();
  const ids=()=>checks(s).flat().flatMap(group=>group.ids);
  const baseline=ids();
  choose(s,'taxInstalments',true);
  expect(ids()).toEqual(baseline);
  choose(s,'otherInterest',true);
  expect(ids()).toEqual(expect.arrayContaining(['otherInvestmentIncome','interestFromPrivateDebtor','familyTransferInterest','sharedDividends']));
  expect(ids()).not.toContain('dividendType');
  choose(s,'dividendsWithoutSlip',true);
  expect(ids()).toEqual(expect.arrayContaining(['dividends','dividendType','familyDividendTransfers','relatedBusinessDividends','splitIncome','splitIncomeReserve']));
  expect(ids().filter(id=>id==='sharedDividends')).toHaveLength(1);
  expect(issues(s,'dividendsWithoutSlip').map(p=>p.field)).toEqual(['dividendsWithoutSlip.joint','dividendsWithoutSlip.eligible','dividendsWithoutSlip.other']);
});

test('upgrading after the eligible dependant was removed forgets both comparisons before reusing a key',()=>{
  const raw=structuredClone(removed);
  const split='questions.otherPersonSplitIncome';
  expect(validEmployee(raw)).toBe(false);
  expect(raw.childKeys).toEqual([0]);
  expect(raw.draft.values[split]).toBe('false');
  expect(raw.draft.subjects[split]).toContain('[1]');
  const s=migrate(raw)!;
  expect(s.nextChild).toBe(1);
  expect(s.checked).toBe('');
  expect(s.draft.finished.scope).toBeUndefined();
  for (const k of [split,'questions.childAmountExceptions']) {
    expect(s.draft.values[k]).toBeUndefined();
    expect(s.draft.subjects[k]).toBeUndefined();
  }
  expect(s.draft.values['dependentChildren.0.netIncome']).toBe(removed.draft.values['dependentChildren.0.netIncome']);
  changeChild(s,'dependentChildren');
  expect(s.childKeys).toEqual([0,1]);

  const pair=typed('app-family/01-common-law-two-children');
  const claimant=pair.draft.values['dependentChildren.claimant'];
  delete pair.nextChild;
  const next=migrate(pair)!;
  expect(next.draft.values['questions.childAmountExceptions']).toBeUndefined();
  expect(next.draft.subjects['questions.childAmountExceptions']).toBeUndefined();
  expect(next.draft.values['dependentChildren.claimant']).toBe(claimant);
});

const childDtc='app-family/08-couple-child-disability';
const parent='app-family/09-single-infirm-parent';
const bothTransfers='app-family/10-child-and-adult-disability-transfers';
const splitAnswer='questions.otherPersonSplitIncome';

test('C3 pages cover every reader path and register each decision and confirmation',()=>{
  const d=typed(bothTransfers).draft;
  d.values['otherDependants.0.eligibleClaim']='true';
  d.values['otherDependants.0.tuitionClaim']='true';
  const fields=[...claimFields(d,'otherDependants'),...claimFields(d,'dependentChildren')];
  const paths=fields.map(c=>c.path);
  function cover(prefix:string) {
    const kind=fieldAt(prefix);
    if (typeof kind==='object' && kind) for (const key of Object.keys(kind)) cover(prefix+'.'+key);
    else expect(paths,prefix).toContain(prefix);
  }
  cover('dependentChildren.0.disability');
  cover('otherDependants.0');
  expect(paths).toContain('otherDependantsConditions');
  for (const path of paths) expect(dependencies[path.replace('.0.','.#.')],path).toBeDefined();
});

test('only people contributing a positive amount enter the T1206 comparison',()=>{
  const s=typed(bothTransfers), d=s.draft;
  const check=()=>comparisons(s)?.facts?.otherPersonSplitIncome.join(' | ');
  expect(check()).toContain('Child 1 · 31800, 58480');
  expect(check()).not.toContain('Dependant 1');
  const change=(value:string)=>{
    const path='otherDependants.0.care.transfer.taxableIncome';
    d.values[path]=value;
    invalidateAnswers(s,path);
    for (const c of claimFields(d,'otherDependants')) for (const sentence of c.statements ?? []) tick(d,c.path,sentence,true);
    for (const group of checks(s).flat()) for (const key of group.ids) d.values['questions.'+key] ??= 'false';
    finish(withBlanks(s),'otherDependants');
    return check();
  };
  expect(change('48000')).not.toContain('Dependant 1');
  expect(d.values[splitAnswer]).toBe('false');
  expect(change('0')).toContain('Dependant 1 · 31800, 58480');
  expect(d.values[splitAnswer]).toBeUndefined();
  expect(employeeResult(s)).toBeUndefined();
  expect(comparisons(typed(parent))?.facts?.otherPersonSplitIncome.join()).toContain('Dependant 1 · 30450, 58200');
  expect(comparisons(typed('infirm-adults/04-infirm-adult-child-disability'))?.facts?.otherPersonSplitIncome.join()).toContain('30425');
});

test('the child care deduction, disability transfer, supplement and split-income review follow the same edit',()=>{
  // Change only the incomes in this test so the medical supplement
  // crosses zero. The hand-worked 08 return stays intact.
  const s=typed(childDtc,input=>{
    const couple=reference('app-family/06-married-daycare-and-advances');
    input.t4Slips=couple.t4Slips;
    input.partner=couple.partner;
    (input.childCare as {otherPerson:unknown}).otherPerson=(couple.childCare as {otherPerson:unknown}).otherPerson;
  }), d=s.draft, v=d.values;
  const checked='dependentChildren.0.careChecked';
  const cost='dependentChildren.0.disability.transfer.careExpenses';
  const again=(id:'childCare'|'medicalExpenses')=>{
    for (const c of claimFields(d,id)) for (const sentence of c.statements ?? []) tick(d,c.path,sentence,true);
    for (const group of checks(s).flat()) for (const key of group.ids)
      if (key!=='otherPersonSplitIncome' && key!=='childAmountExceptions') v['questions.'+key] ??= 'false';
    finish(withBlanks(s),id);
  };
  expect(ownCare(s)?.deduction).toBe('$11,000.00');
  expect(v[checked]).toBe('true');
  const change=(value:string)=>{
    v['childCare.expenses']=value;
    invalidateAnswers(s,'childCare.expenses');
    for (const key of ['Study','Abroad','Disability','Overnight']) answerComparison(s,'questions.childCare'+key,'false') || (v['questions.childCare'+key]='false');
    again('childCare');
    return ownCare(s)?.deduction;
  };
  expect(change('12000')).toBe('$11,000.00');
  expect(v[checked]).toBe('true');
  expect(change('1500')).not.toBe('$11,000.00');
  expect(v[checked]).toBeUndefined();
  expect(v[cost]).toBe('11000.00');
  expect(employeeResult(s)).toBeUndefined();
  v[cost]='1500';
  invalidateAnswers(s,cost);
  answerComparison(s,checked,'true');
  again('childCare');
  expect(comparisons(s)?.facts?.otherPersonSplitIncome.join()).toContain('31800');
  // Alter only the supplemental claim. No new tax totals are assumed.
  const medical=(value:string)=>{
    v['medicalExpenses.expenses']=value;
    invalidateAnswers(s,'medicalExpenses.expenses');
    v['medicalExpenses.forOthers']=v['medicalExpenses.attendantOrFacilityCare']='false';
    again('medicalExpenses');
    return comparisons(s)?.facts?.otherPersonSplitIncome.join();
  };
  answerComparison(s,splitAnswer,'false');
  expect(medical('10')).not.toContain('45200');
  answerComparison(s,splitAnswer,'false');
  expect(medical('10000')).toContain('45200');
  expect(v[splitAnswer]).toBeUndefined();
  answerComparison(s,splitAnswer,'false');
  expect(medical('12000')).toContain('45200');
  expect(v[splitAnswer]).toBe('false');
  expect(medical('10')).not.toContain('45200');
  expect(v[splitAnswer]).toBeUndefined();
  expect(v[checked]).toBe('true');
});

test('removing a middle dependant moves nested boxes and ticks, never recycling a saved number',()=>{
  const s=typed('adult-dependants/04-two-provincial-choices'), d=s.draft;
  const at='otherDependants.1.';
  const saved=d.values[at+'care.netIncome'];
  const proof=d.ticks[at+'care.meetsConditions'];
  changeChild(s,'otherDependants',0);
  expect(d.values['otherDependants.0.care.netIncome']).toBe(saved);
  expect(d.ticks['otherDependants.0.care.meetsConditions']).toEqual(proof);
  expect(s.otherKeys).toEqual([1]);
  expect(migrate({...s,nextOther:1})).toBeUndefined();
  changeChild(s,'otherDependants');
  changeChild(s,'otherDependants');
  d.values['otherDependants.2.care.transfer.taxableIncome']='100';
  changeChild(s,'otherDependants',1);
  expect(s.otherKeys).toEqual([1,3]);
  expect(d.values[at+'care.transfer.taxableIncome']).toBe('100');
  changeChild(s,'otherDependants',1);
  changeChild(s,'otherDependants',0);
  const loaded=migrate(structuredClone(s))!;
  changeChild(loaded,'otherDependants');
  expect(loaded.otherKeys).toEqual([4]);
  expect(loaded.draft.values['otherDependants.0.care.netIncome']).toBeUndefined();
});

test('no claim is explicit, a missing worksheet row cannot become zero and only one eligible dependant is allowed',()=>{
  const s=typed(bothTransfers), d=s.draft,v=d.values;
  for (const path of ['otherDependants.0.medicalClaim','otherDependants.0.line109','otherDependants.0.care.transfer.line98',
    'dependentChildren.0.disability.transfer.saskatchewanRow35','dependentChildren.0.transferClaim']) {
    const value=v[path]!;
    delete v[path];
    expect(employeeResult(s),path).toBeUndefined();
    v[path]=value;
  }
  v['otherDependants.0.eligibleClaim']='true';
  expect(issues(s,'otherDependants')[0]?.message).toContain('only one');
  const healthy=typed('infirm-adults/03-healthy-parent-age-70');
  expect(healthy.draft.values['otherDependants.0.care.eligibleDependant.caregiver']).toBe('false');
  expect(withBlanks(healthy).values['otherDependants.0.care.federalCaregiver']).toBe('false');
  expect(employeeResult(healthy)?.status).toBe('estimate');
});

test('only RC210 advances require both box 10s and their reporter, never unused partner details',()=>{
  const s=typed(workerFile), d=s.draft, v=d.values, id='canadaWorkersBenefit', at=id+'.', partner=at+'partner.';
  const worker = v[partner+'workingIncome'];
  for (const [path,value] of [[at+'claimBasic','false'],[at+'advancedBasic','500'],[partner+'advancedBasic','150']] as const) {
    v[path]=value;
    invalidateAnswers(s,path);
  }
  const visible=()=>claimFields(d,id).filter(c=>!c.derived).map(c=>c.path);
  expect(visible()).toEqual(['claimBasic','claimDisabilitySupplement','advancedBasic','advancedDisability','partner.advancedBasic','reportsBoth','confirm'].map(k=>at+k));
  const scope=checks(s).flat().flatMap(g=>g.ids);
  expect(scope).toContain('cwbPartnerDied');
  expect(scope).not.toContain('cwbBox10Choice');
  expect(scope).not.toContain('cwbPartnerExemptIncome');
  expect(issues(s,id).some(i=>i.field===at+'reportsBoth')).toBe(true);
  const rates={federal:parseRateFile(federal),saskatchewan:parseRateFile(saskatchewan)};
  for (const answer of ['true','false']) {
    v[at+'reportsBoth']=answer;
    v[at+'confirm']=claimSignature(d,id);
    for (const group of checks(s).flat()) answerNone(d,group.ids);
    finish(withBlanks(s),id);
    for (const key of checks(s).flat().flatMap(g=>g.ids)) answerComparison(s,'questions.'+key,'false');
    s.checked=JSON.stringify(checks(s));
    finish(withBlanks(s),'scope');
    expect(pending(s)).toEqual([]);
    expect(validEmployee(s)).toBe(true);
    const ready=toEntries(calculationDraft(s)!);
    if (ready.kind!=='ready') throw Error(JSON.stringify(ready));
    const raw=ready.entries as Record<string,unknown>;
    const entry=raw.canadaWorkersBenefit as Record<string,unknown>;
    expect(entry.partner).toEqual({advancedBasic:'150.00',isEligibleSpouse:false,workingIncome:'0.00',hasDisabilityTaxCredit:false});
    expect(entry.advancedBasic).toBe('500.00');
    expect(entry).not.toHaveProperty('reportsBoth');
    const expected=calculateReturn(raw,rates);
    expect(expected.status).toBe('estimate');
    const app=employeeResult(s);
    expect(app?.status).toBe('estimate');
    const saved={...d.values};
    for (const isEligibleSpouse of [true,false]) for (const workingIncome of ['0.00','9017.63']) for (const hasDisabilityTaxCredit of [true,false]) {
      const alternate={...raw,canadaWorkersBenefit:{...entry,partner:{advancedBasic:'150.00',isEligibleSpouse,workingIncome,hasDisabilityTaxCredit}}};
      const result=calculateReturn(alternate,rates);
      if (result.status!=='estimate') throw Error(result.status);
      // The engine reminds an eligible partner to check their own supplement,
      // even without a claim. No other part of the return may differ.
      const reminder='CWB_PARTNER_SUPPLEMENT_CHECK';
      expect(result.checklist.filter(c=>c.code===reminder)).toHaveLength(isEligibleSpouse && hasDisabilityTaxCredit ? 1 : 0);
      expect({...result,checklist:result.checklist.filter(c=>c.code!==reminder)}).toStrictEqual(expected);
      Object.assign(v,{[partner+'isEligibleSpouse']:String(isEligibleSpouse),[partner+'workingIncome']:workingIncome,
        [partner+'hasDisabilityTaxCredit']:String(hasDisabilityTaxCredit)});
      expect(employeeResult(s)).toStrictEqual(app);
    }
    Object.assign(v,saved);
  }
  v[at+'claimBasic']='true';
  invalidateAnswers(s,at+'claimBasic');
  expect(v[at+'reportsBoth']).toBeUndefined();
  expect(visible()).toContain(partner+'workingIncome');
  expect(v[partner+'workingIncome']).toBe(worker);
});

test('T778 receipt statement is required beside the engine conditions, including after an edit',()=>{
  const s=typed('child-care/01-single-expenses-limit'),d=s.draft,at='childCare.meetsConditions';
  const visible=claimFields(d,'childCare').filter(c=>!c.derived);
  expect(visible.some(c=>c.path.startsWith('childCare.otherPerson') || c.path==='childCare.exceptions')).toBe(false);
  expect(visible.find(c=>c.path===at)?.statements).toContain('I have receipts for every payment included in this amount.');
  delete d.ticks[at]![receipts];
  expect(issues(s,'childCare')[0]?.field).toBe(at+'-0');
  tick(d,at,receipts,false);
  finish(withBlanks(s),'childCare');
  expect(employeeResult(s)?.status).toBe('unsupported');
  invalidateAnswers(s,'childCare.expenses');
  expect(d.ticks[at]).toBeUndefined();
});

test('Review resumes at T778 before the final comparisons and after the earlier scope questions',()=>{
  const s=typed('app-family/06-married-daycare-and-advances');
  invalidateAnswers(s,'comparison.T778');
  invalidateAnswers(s,'comparison.26000');
  invalidateAnswers(s,'comparison.claims');
  expect(pending(s).map(item=>item.step)).toEqual(['childCare','scope']);
  delete s.draft.values['questions.employmentIncomeNotOnT4'];
  expect(pending(s)[0]?.step).toBe('scope');
});

test('a child transfer needs the exact T2201 approval statement, but a caregiver-only claim does not',()=>{
  const s=typed(bothTransfers),d=s.draft,at='dependentChildren.0.';
  const path=at+'disability.meetsConditions';
  const statements=()=>claimFields(d,'dependentChildren').find(c=>c.path===path)!.statements!;
  const approval=statements().find(text=>text.includes('T2201'))!;
  expect(approval).toContain('CRA approval covers 2025');
  tick(d,path,approval,false);
  finish(withBlanks(s),'dependentChildren');
  const result=employeeResult(s);
  expect(result?.status).toBe('unsupported');
  if (result?.status==='unsupported') expect(result.reasons.some(r=>r.box===path)).toBe(true);
  invalidateAnswers(s,at+'disability.transfer.careExpenses');
  expect(d.ticks[path]).toBeUndefined();
  d.values[at+'transferClaim']='false';
  d.values[at+'disability.caregiverAmount']='true';
  expect(statements().some(text=>text.includes('CRA approval covers 2025'))).toBe(false);
  expect(claimFields(d,'dependentChildren').some(c=>c.path.endsWith('careExpenses'))).toBe(false);
});

test('an unrelated tuition correction keeps medical and disability checks and the other person’s transfer',()=>{
  const s=typed(bothTransfers),d=s.draft;
  const first=d.ticks['dependentChildren.0.disability.meetsConditions'];
  invalidateAnswers(s,'otherDependants.0.tuitionTransferred');
  expect(d.values['questions.tuitionTransferredToYou']).toBeUndefined();
  expect(d.values['questions.medicalExpensesForOthers']).toBe('false');
  expect(d.values['questions.disabilityAmount']).toBe('false');
  expect(d.ticks['dependentChildren.0.disability.meetsConditions']).toBe(first);
});

const mixedCosts='app-disability/01-work-supports-disability-and-medical';
const own='disabilityAmount.meetsConditions', costs='disabilitySupports.meetsConditions';

test('D5 covers every field, every care exception and each of the five T929 statements',()=>{
  const {draft}=typed(mixedCosts);
  for (const topic of ['disabilityAmount','disabilitySupports'] as const) {
    const paths=claimFields(draft,topic).map(c=>c.path);
    expect(paths.sort()).toEqual(Object.keys(fieldAt(topic)!).map(k=>topic+'.'+k).sort());
    for (const path of paths) expect(dependencies[path],path).toBeDefined();
  }
  const [approval,care]=claimFields(draft,'disabilityAmount')[0]!.statements!;
  expect(['Answer yes only if all of this is true.',approval,approvalHelp,
    care!.slice(0,-1)+':',...careOptions].join(' ')).toBe(DISABILITY_CONDITIONS_QUESTION);
  expect(draft.subjects[own]).toBe(DISABILITY_CONDITIONS_QUESTION);
  const group=claimFields(draft,'disabilitySupports').find(c=>c.statements)!;
  expect(group.statements).toHaveLength(5);
  expect([group.prompt,...group.statements!].join('\n- ')).toBe(DISABILITY_SUPPORTS_QUESTIONS.meetsConditions);
});

test('D5 each eligibility answer survives reload, refuses an unseen item and never accepts a raw Yes',()=>{
  const s=typed(mixedCosts);
  expect(validEmployee(JSON.parse(JSON.stringify(s)))).toBe(true);
  for (const path of [own,costs]) {
    for (const statement of Object.keys(s.draft.ticks[path]!)) {
      const copy=structuredClone(s);
      delete copy.draft.ticks[path]![statement];
      expect(employeeResult(copy)).toBeUndefined();
      tick(copy.draft,path,statement,false);
      finish(withBlanks(copy),path===own?'disabilityAmount':'disabilitySupports');
      expect(employeeResult(copy)).toMatchObject({status:'unsupported',reasons:[{field:path}]});
    }
    const copy=structuredClone(s);
    delete copy.draft.ticks[path];
    copy.draft.values[path]='true';
    expect(validEmployee(copy)).toBe(false);
  }
});

test('D5 stops for a minor and contradictory approval but T929 never proves Schedule 11 eligibility',()=>{
  const minor=typed('disability/05-turns-eighteen-december',input=>input.birthYear=2008);
  expect(employeeResult(minor)).toMatchObject({status:'unsupported',reasons:expect.arrayContaining([
    expect.objectContaining({code:'DISABILITY_UNDER_18',box:own+'-0'})])});
  const school='disability-supports/02-full-time-student';
  const s=typed(school,input=>input.disabilityAmount={meetsConditions:true});
  expect(issues(s,'tuition')).toContainEqual(expect.objectContaining({field:'tuition.disabilityOrImpairment'}));
  expect(employeeResult(s)).toBeUndefined();
  expect(issues(typed(school),'tuition')).toEqual([]);
  const cwb=typed('app-disability/02-supported-wages-disability-and-rc210');
  choose(cwb,'disabilityAmount',false);
  expect(cwb.draft.values['canadaWorkersBenefit.claimDisabilitySupplement']).toBe('true');
});

test('D5 age-18 boundary waits for the final digit and leaves unrelated support evidence alone',()=>{
  const s=typed(mixedCosts), d=s.draft;
  for (const year of ['','2','20','200','2007','','2','20','200','2008']) {
    const before=beforeEdit(s);
    d.values.birthYear=year;
    invalidateAnswers(s,'birthYear',false,before);
    expect(!!d.ticks[own]).toBe(year!=='2008');
    expect(d.ticks[costs]).toBeDefined();
  }
  expect(d.finished.disabilityAmount).toBeUndefined();
});

test('D5 medical overlap, omitted zero, payer edits, removed rows and special income',()=>{
  const s=typed(mixedCosts), d=s.draft;
  const paid=d.values['disabilitySupports.paid'];
  for (const change of ['first','t4Slips.0.box22','partner.nickname','otherDependants.0.line109']) {
    invalidateAnswers(s,change);
    expect(d.ticks[own]).toBeDefined();
    expect(d.ticks[costs]).toBeDefined();
  }
  for (const change of ['disabilitySupports.schoolWeeks','disabilitySupports.reimbursed','t4Slips.0.box14']) {
    const copy=structuredClone(s);
    invalidateAnswers(copy,change);
    expect(copy.draft.ticks[costs]).toBeUndefined();
    expect(copy.draft.ticks[own]).toBeDefined();
  }
  for (const change of ['medicalExpenses.expenses','otherDependants.1.medicalExpenses','otherDependants.count']) {
    const copy=structuredClone(s);
    invalidateAnswers(copy,change);
    expect(copy.draft.ticks[own]).toBeUndefined();
    expect(copy.draft.ticks[costs]).toBeUndefined();
    expect(copy.draft.values['disabilitySupports.paid']).toBe(paid);
  }
  for (const key of ['paid','reimbursed','schoolWeeks','otherEarnedIncome']) {
    const copy=structuredClone(s);
    delete copy.draft.values['disabilitySupports.'+key];
    expect(employeeResult(copy)).toBeUndefined();
  }
  choose(s,'medicalExpenses',false);
  expect(issues(s,'disabilitySupports')[0]?.message).toContain('refundable medical expense supplement');
  const program=typed(mixedCosts,input=>Object.assign(input.disabilitySupports as object,{paid:'90000.00',otherEarnedIncome:true}));
  expect(employeeResult(program)).toMatchObject({status:'unsupported',reasons:[{code:'DISABILITY_SUPPORTS_INCOME',box:'disabilitySupports.otherEarnedIncome'}]});
  const covered=typed(mixedCosts,input=>Object.assign(input.disabilitySupports as object,{paid:'100.00',reimbursed:'100.00',meetsConditions:false}));
  expect(employeeResult(covered)?.status).toBe('estimate');
  const extra=typed(mixedCosts,input=>Object.assign(input.disabilitySupports as object,{paid:'100.00',reimbursed:'101.00'}));
  expect(issues(extra,'disabilitySupports')[0]?.field).toBe('disabilitySupports.reimbursed');
});

test('D5 T929 changes reopen T778 only on changed income and T1206 only on changed positive claims',()=>{
  const s=typed('app-family/06-married-daycare-and-advances',input=>{
    input.disabilitySupports={paid:'8000.00',reimbursed:'0.00',schoolWeeks:0,otherEarnedIncome:false,meetsConditions:true};
    input.medicalExpenses={expenses:'0.00',meetsConditions:true,attendantOrFacilityCare:false,wageLossPlanIncome:false};
  });
  const d=s.draft;
  const confirm=()=>{
    for (const sentence of claimFields(d,'disabilitySupports').find(c=>c.path===costs)!.statements!) tick(d,costs,sentence,true);
    finish(withBlanks(s),'disabilitySupports');
  };
  const first=comparisons(s,true)?.incomes;
  expect(first,JSON.stringify(comparisons(s,true))).toBeDefined();
  expect(comparisons(s)?.facts?.otherPersonSplitIncome.join()).toContain('45200');
  d.values['disabilitySupports.paid']='8001.00';
  d.values['disabilitySupports.reimbursed']='1.00';
  invalidateAnswers(s,'disabilitySupports.paid');
  invalidateAnswers(s,'disabilitySupports.reimbursed');
  confirm();
  expect(comparisons(s,true)?.incomes).toEqual(first);
  expect(d.values['childCare.exceptions']).toBe('false');
  expect(d.values[splitAnswer]).toBe('false');
  d.values['disabilitySupports.paid']='1.00';
  invalidateAnswers(s,'disabilitySupports.paid');
  confirm();
  expect(comparisons(s,true)?.incomes).not.toEqual(first);
  expect(d.values['childCare.exceptions']).toBeUndefined();
  for (const key of ['childCare.exceptions','questions.childCareStudy']) answerComparison(s,key,'false');
  for (const sentence of claimFields(d,'childCare').find(c=>c.statements)!.statements!) tick(d,'childCare.meetsConditions',sentence,true);
  finish(withBlanks(s),'childCare');
  expect(comparisons(s)?.facts?.otherPersonSplitIncome.join()).not.toContain('45200');
  expect(d.values[splitAnswer]).toBeUndefined();
  expect(d.values['questions.childAmountExceptions']).toBeUndefined();
  expect(d.values['childCare.expenses']).toBe('2781.50');
});

const priorRDSP='app-disability/03-single-parent-daycare-supports-medical-and-rdsp';
const repayment='rdspRepayment.meetsConditions';
test('D5 repayment is separate from taxable RDSP income, disappears on No and never borrows old evidence',()=>{
  const s=typed(priorRDSP), d=s.draft, v=d.values;
  expect(validEmployee(JSON.parse(JSON.stringify(s)))).toBe(true);
  expect(Object.keys(d.ticks[repayment]!)).toHaveLength(2);
  expect(checks(s).flat().flatMap(g=>g.ids)).toContain('rdspIncome');
  expect(d.values['rdspRepayment.hasIncome']).toBe('false');
  const copy=structuredClone(s);
  copy.draft.values['rdspRepayment.hasIncome']='true';
  invalidateAnswers(copy,'rdspRepayment.hasIncome');
  expect(issues(copy,'rdspRepayment')[0]?.message).toContain('T4A box 131');
  expect(employeeResult(copy)).toBeUndefined();
  v['rdspRepayment.repaid']='false';
  invalidateAnswers(s,'rdspRepayment.repaid');
  expect(v['rdspRepayment.amount']).toBe('1884.62');
  expect(d.ticks[repayment]).toBeUndefined();
  expect(v['questions.rdspIncome']).toBeUndefined();
  expect(v['questions.otherDeductions']).toBeUndefined();
  expect(issues(s,'rdspRepayment')).toEqual([]);
  for (const group of checks(s).flat()) answerNone(d,group.ids);
  finish(withBlanks(s),'rdspRepayment');
  for (const group of checks(s).flat()) for (const id of group.ids) answerComparison(s,'questions.'+id,'false');
  s.checked=JSON.stringify(checks(s));
  finish(withBlanks(s),'scope');
  expect(pending(s)).toEqual([]);
  const parsed=toEntries(calculationDraft(s)!);
  expect(parsed).toMatchObject({kind:'ready',entries:{rdspRepayment:null}});
  expect(parsed.leftOut).toContain('rdspRepayment.amount');
  v['rdspRepayment.repaid']='true';
  invalidateAnswers(s,'rdspRepayment.repaid');
  expect(issues(s,'rdspRepayment')[0]?.field).toBe(repayment+'-0');
});

test('D5 repayment edits revisit the partner split-income check when line 45200 starts or stops',()=>{
  const s=typed('partner/05-medical-supplement',input=>{
    input.rdspRepayment={amount:'40000.00',meetsConditions:true};
    (input.medicalExpenses as {expenses:string}).expenses='5000.00';
  });
  const d=s.draft;
  expect(comparisons(s)?.facts?.otherPersonSplitIncome.join()).toContain('45200');
  const change=(amount:string)=>{
    d.values['rdspRepayment.amount']=amount;
    invalidateAnswers(s,'rdspRepayment.amount');
    expect(d.ticks[repayment]).toBeUndefined();
    expect(d.ticks['medicalExpenses.meetsConditions']).toBeDefined();
    for (const text of claimFields(d,'rdspRepayment').find(c=>c.statements)!.statements!) tick(d,repayment,text,true);
    finish(withBlanks(s),'rdspRepayment');
    d.values['questions.rdspIncome']=d.values['questions.otherDeductions']='false';
    return comparisons(s)?.facts?.otherPersonSplitIncome.join();
  };
  expect(change('39999.00')).toContain('45200');
  expect(d.values[splitAnswer]).toBe('false');
  expect(change('100.00')).not.toContain('45200');
  expect(d.values[splitAnswer]).toBeUndefined();
});

test('33199 checks the same person’s 23600 when supplied and still asks for row 2 otherwise',()=>{
  const s=typed(parent),v=s.draft.values;
  const at='otherDependants.0.';
  const error=()=>issues(s,'otherDependants').find(p=>p.field===at+'line109');
  v[at+'line109']='0';
  expect(error()?.message).toContain('$621.41');
  v[at+'care.netIncome']='0';
  expect(error()).toBeUndefined();
  v[at+'care.netIncome']='200000';
  expect(error()?.message).toContain('$2,834.00');
  v[at+'adultClaim']='false';
  expect(error()).toBeUndefined();
  delete v[at+'line109'];
  expect(error()).toBeDefined();
});

test('transfer totals count only T778 children and ask for the split on a partial transfer',()=>{
  const s=typed(childDtc,input=>{
    (input.dependentChildren as object[]).push({claim:'none',netIncome:'0.00'});
  });
  const d=s.draft, v=d.values, at='dependentChildren.0.', cost=at+'disability.transfer.careExpenses';
  expect(ownCare(s)?.deduction).toBe('$11,000.00');
  v[cost]='0';
  expect(issues(s,'childCare').find(p=>p.field===cost)?.message).toContain('$11,000.00');
  expect(employeeResult(s)).toBeUndefined();
  const share=at+'careShare';
  const shareField=()=>claimFields(d,'childCare').some(c=>c.path===share);
  expect(shareField()).toBe(false);
  v['dependentChildren.1.careGroup']='childrenBorn2019OrLater';
  expect(shareField()).toBe(true);
  expect(issues(s,'childCare').some(p=>p.field===share)).toBe(true);
  v[share]='500';
  expect(issues(s,'childCare').some(p=>p.field===cost)).toBe(true);
  v[cost]='500';
  expect(issues(s,'childCare').some(p=>p.field===cost)).toBe(false);
  invalidateAnswers(s,share);
  expect(v[at+'careChecked']).toBeUndefined();
});

test('the engine decides whether wage-loss pay can affect 45200, with and without dependants',()=>{
  for (const file of [parent,'medical/05-supplement-at-max']) {
    const s=typed(file,input=>{(input.t4Slips as {box14:string}[])[0]!.box14='100000.00';});
    s.draft.values['medicalExpenses.wageLossPlanIncome']='true';
    expect(issues(s,'medicalExpenses')).toEqual([]);
    const result=employeeResult(s);
    expect(result?.status).toBe('estimate');
    if (file===parent && result?.status==='estimate') {
      expect(result.lines.find(l=>l.ref.form==='T1' && l.ref.line==='33199')?.value).toMatchObject({amount:360427});
      expect(result.lines.find(l=>l.ref.form==='T1' && l.ref.line==='45200')?.value).toMatchObject({amount:0});
    }
  }
  const s=typed('medical/05-supplement-at-max');
  s.draft.values['medicalExpenses.wageLossPlanIncome']='true';
  expect(employeeResult(s)).toMatchObject({status:'unsupported',reasons:expect.arrayContaining([expect.objectContaining({box:'medicalExpenses.wageLossPlanIncome',message:expect.stringContaining('This version cannot enter those details yet.')})])});
});

test('main T1206 evidence survives only for the same person and positive lines, Yes or No',()=>{
  for (const answer of ['true','false']) {
    const s=typed('app-family/02-married-partner-amount');
    delete s.otherKeys;
    delete s.nextOther;
    s.draft.values[splitAnswer]=answer;
    s.draft.subjects[splitAnswer]=JSON.stringify([['Check these claims above zero.','Your partner · 30300, 58120'],[]]);
    const loaded=migrate(structuredClone(s))!;
    expect(comparisons(loaded)?.facts).toBeDefined();
    expect(loaded.draft.values[splitAnswer]).toBe(answer);
    const changed=typed('app-family/02-married-partner-amount',input=>{
      input.partner={netIncome:'50000.00',claimPartnerAmount:false,meetsConditions:false};
    });
    delete changed.otherKeys;
    delete changed.nextOther;
    changed.draft.values[splitAnswer]=answer;
    changed.draft.subjects[splitAnswer]=s.draft.subjects[splitAnswer]!;
    const reopened=migrate(changed)!;
    expect(comparisons(reopened)?.facts).toBeDefined();
    expect(reopened.draft.values[splitAnswer]).toBeUndefined();
  }
});
test('opening a previously unavailable other dependants topic creates its first row once',()=>{
  const old=fresh();
  delete old.otherKeys;
  delete old.nextOther;
  old.chosen.push('otherDependants');
  const loaded=migrate(old)!;
  expect(loaded.draft.counts.otherDependants).toBe(1);
  expect(loaded.otherKeys).toEqual([0]);
});

test('only selected T4A box 131 entries supply RDSP income and renew the repayment review on a settled change',()=>{
  const s=typed('rdsp-income/03-worker-disability-supplement');
  const d=s.draft, v=d.values, box='t4aSlips.0.box131';
  expect(rdspSlips(d)).toEqual(['T4A 1 · box 131 · $8000.00']);
  expect(claimFields(d,'rdspRepayment').some(c=>c.path.endsWith('hasIncome'))).toBe(false);
  expect(v['rdspRepayment.repaid']).toBe('true');
  typeValue(s,box,'8');
  const copy=JSON.parse(JSON.stringify(s));
  expect(validEmployee(copy)).toBe(true);
  expect(employeeResult(copy)).toBeUndefined();
  typeValue(copy,box,'8,000');
  settleEdit(copy);
  expect(copy.draft.ticks[repayment]).toEqual(d.ticks[repayment]);
  typeValue(copy,'t4aSlips.0.box022','12');
  settleEdit(copy);
  expect(copy.draft.values['rdspRepayment.repaid']).toBe('true');
  for (const change of ['edit','remove','deselect']) {
    const saved=structuredClone(copy);
    if (change==='edit') {
      typeValue(saved,box,'0.00');
      settleEdit(saved);
    } else if (change==='remove') {
      resize(saved,2,'t4aSlips');
      saved.draft.values['t4aSlips.1.box016']='12';
      saved.draft.values['rdspRepayment.repaid']='true';
      saved.draft.ticks[repayment]=d.ticks[repayment]!;
      resize(saved,1,'t4aSlips',0);
    } else choose(saved,'t4aSlips',false);
    expect(rdspSlips(saved.draft),change).toEqual([]);
    expect(saved.draft.values['rdspRepayment.repaid'],change).toBeUndefined();
    expect(saved.draft.ticks[repayment],change).toBeUndefined();
    expect(saved.draft.values['rdspRepayment.amount']).toBe('500.00');
    expect(issues(saved,'rdspRepayment')[0]?.field).toBe('rdspRepayment.hasIncome');
  }
});
test('a code 77 repayment stands once. A separate unreported repayment still stops the estimate',()=>{
  const s=typed(compensation), path='questions.benefitsOutsideSlips';
  expect(s.draft.values[path]).toBe('false');
  const result=employeeResult(s);
  if (result?.status!=='estimate') throw Error('Expected the reported repayment to pass');
  expect(result.lines.find(l=>l.ref.form==='T1' && l.ref.line==='22900')?.value).toMatchObject({amount:205419});
  s.draft.values[path]='true';
  expect(employeeResult(s)).toMatchObject({status:'unsupported',reasons:[expect.objectContaining({code:'BENEFITS_OUTSIDE_SLIPS'})]});
});

test('a draft from main reopens only a previous Yes about unreported benefits',()=>{
  const path='questions.benefitsOutsideSlips';
  const changed=structuredClone(previousReview);
  changed.draft.finished.scope=changed.draft.finished.scope.replace('self-employment','changed');
  const stale=migrate(changed)!;
  stale.list=listSignature(stale.chosen);
  expect(employeeResult(stale)).toBeUndefined();
  for (const answer of ['true','false']) {
    const old=structuredClone(previousReview);
    const s=migrate(old)!;
    expect(pending(s).map(t=>t.step)).toEqual(['pick']);
    s.list=listSignature(s.chosen);
    expect(employeeResult(s)?.status).toBe('estimate');
    choose(s,'t4eSlips',true);
    s.draft.values[path]=answer;
    const {t5007Slips:_unused,...slips}=s.slips;
    const previous=structuredClone(s.draft.values);
    const next=migrate({...s,slips})!;
    if (answer==='true') delete previous[path];
    expect(next.draft.values).toEqual(previous);
    if (answer==='true') expect(issues(next,'scope').map(p=>p.field)).toContain(path);
  }
});

function recheck(s: ReturnType<typeof typed>) {
  const d=s.draft;
  s.list=listSignature(s.chosen);
  for (const group of checks(s).flat()) answerNone(d,group.ids);
  s.checked=JSON.stringify(checks(s));
  for (const page of pages(d)) finish(withBlanks(s),page);
  for (const id of checks(s).flat().flatMap(g=>g.ids)) answerComparison(s,'questions.'+id,'false');
  s.checked=JSON.stringify(checks(s));
  finish(withBlanks(s),'scope');
}

test('removing T778 keeps the total but requires a new check of each affected disability transfer',()=>{
  const s=typed(childDtc),at='dependentChildren.0.',cost=at+'disability.transfer.careExpenses';
  const path=at+'disability.meetsConditions',check=at+'careChecked';
  choose(s,'childCare',false);
  const d=s.draft;
  expect(d.values[cost]).toBe('11000.00');
  expect(d.ticks[path]).toBeUndefined();
  expect(d.values[check]).toBeUndefined();
  expect(d.subjects[check]).toBe('removed');
  expect(validEmployee(JSON.parse(JSON.stringify(s)))).toBe(true);
  expect(claimFields(d,'dependentChildren').some(c=>c.path===check)).toBe(true);
  for (const amount of ['0.00','2000.00']) {
    typeValue(s,cost,amount);
    settleEdit(s);
    for (const sentence of claimFields(d,'dependentChildren').find(c=>c.path===path)!.statements!) tick(d,path,sentence,true);
    recheck(s);
    expect(employeeResult(s)).toBeUndefined();
    answerComparison(s,check,'true');
    recheck(s);
    const never=typed(childDtc,input=>{
      input.childCare=null;
      (input.dependentChildren as {disability:{transfer:{careExpenses:string}}}[])[0]!.disability.transfer.careExpenses=amount;
    });
    const result=employeeResult(s);
    expect(pending(s)).toEqual([]);
    expect(result?.status).toBe('estimate');
    expect({...result,leftOut:[]}).toEqual({...employeeResult(never),leftOut:[]});
    if (amount==='0.00' && result?.status==='estimate') {
      for (const [line,cents] of [['31800',1605200],['58480',2797200],['48400',503970]] as const)
        expect(result.lines.find(l=>l.ref.line===line)?.value,line).toMatchObject({amount:cents});
    }
  }
});

test('removing each supported topic gives the same complete return as never entering it',()=>{
  const originals=files.map(file=>reference(file) as Record<string,unknown>);
  const never=typed('04-middle');
  const topics=Object.keys(fields).filter(supported);
  const reviewed=new Set(Object.keys(dependencies).map(key=>key.split('.')[0]));
  expect(topics.filter(topic=>!reviewed.has(topic))).toEqual([]);
  for (const topic of topics) {
    const base=topic==='t4Slips'?typed('no-t4/01-no-income'):never;
    const s=structuredClone(base);
    const sample=originals.findIndex(row=>Array.isArray(row[topic]) ? row[topic].length : row[topic]!=null);
    expect(sample,topic).toBeGreaterThanOrEqual(0);
    const prior=fixture(files[sample]!).draft;
    choose(s,topic,true);
    const belongs=(key:string)=>key===topic || key.startsWith(topic+'.');
    // Start with real amounts, including the first row of repeated lists.
    for (const [key,value] of Object.entries(prior.values)) {
      if (!belongs(key) || /\.[1-9]\d*\./.test(key)) continue;
      if (fieldAt(key)==='money' || fieldAt(key)==='number') s.draft.values[key]=value;
    }
    // Observe every external answer that names one of those amounts,
    // even when it does not also list a topic switch or row count.
    const cross=structuredClone(s);
    const paths=Object.keys(cross.draft.values).filter(belongs);
    const answers:string[]=[];
    const noExpense='I am not claiming investment expenses.';
    for (const [key,sources] of Object.entries(dependencies)) {
      if (belongs(key) || !sources.some(rule=>paths.some(path=>
        rule.split('.').every((part,i)=>part==='*' || part===path.split('.')[i]) &&
        (rule.endsWith('.*') || rule.split('.').length===path.split('.').length)))) continue;
      const at=key.replace('#','0');
      if (key.includes('#')) cross.draft.counts[key.split('.#')[0]!]=1;
      // Treaty questions concern a particular country. With the last
      // taxable source removed there is no credit for that country.
      if (at.endsWith('.treatyExempt')) cross.draft.values[at.replace('treatyExempt','foreignCountry')]='USA';
      if (topic==='investmentExpenses' && ['t3Conditions','foreignIncomeConditions'].includes(at))
        cross.draft.ticks[at]={[noExpense]:true};
      else cross.draft.values[at]='true';
      answers.push(at);
    }
    choose(cross,topic,false);
    for (const at of answers) expect.soft(cross.draft.values[at] ?? cross.draft.ticks[at]?.[noExpense],topic+' → '+at).toBeUndefined();
    choose(s,topic,false);
    recheck(s);
    expect(pending(s),topic).toEqual([]);
    const a=calculationDraft(s), b=calculationDraft(base);
    expect(a,topic).toBeDefined();
    const actual=toEntries(a!), original=toEntries(b!);
    expect(actual.kind,topic).toBe('ready');
    expect({...actual,leftOut:[]},topic).toEqual({...original,leftOut:[]});
    expect({...employeeResult(s),leftOut:[]},topic).toEqual({...employeeResult(base),leftOut:[]});
  }
});

test('a removed source reopens the same related answer as changing the amount to zero',()=>{
  for (const [topic,box,answer] of [
    ['partnerTransfers','partnerTransfers.federal.childCaregiver','dependentChildren.0.disability.meetsConditions'],
    ['medicalExpenses','medicalExpenses.attendantOrFacilityCare','dependentChildren.0.disability.meetsConditions'],
    ['partner','partner.netIncome','benefits.cgebPartner'],
    ['partner','partner.netIncome','benefits.partnerSplitIncome'],
    ['supportPayments','supportPayments.received.total','questions.otherIncome'],
    ['dependentChildren','dependentChildren.0.claim','otherDependants.0.care.eligibleDependant.meetsConditions'],
    ['t4Slips','t4Slips.0.box46','donations.confirm'],
    ['otherDependants','otherDependants.0.medicalExpenses','otherDependantsConditions'],
  ] as const) {
    const s=fresh(), d=s.draft;
    choose(s,topic,true);
    if (topic==='dependentChildren' || topic==='otherDependants') changeChild(s,topic);
    if (topic==='t4Slips') resize(s,2);
    d.counts.dependentChildren ??= 1;
    d.counts.otherDependants ??= 1;
    const decision=box.endsWith('.claim') || box.endsWith('.attendantOrFacilityCare');
    d.values[box]=decision ? (box.endsWith('.claim') ? 'eligibleDependant':'true') : '1500.00';
    d.values[answer]='true';
    const zero=structuredClone(s);
    typeValue(zero,box,decision ? (box.endsWith('.claim') ? 'none':'false') : '0.00');
    settleEdit(zero);
    expect(zero.draft.values[answer],box+' zero').toBeUndefined();
    if (topic==='dependentChildren' || topic==='otherDependants') changeChild(s,topic,0);
    else if (topic==='t4Slips') resize(s,1,topic,0);
    else choose(s,topic,false);
    expect(d.values[answer],box+' removed').toBeUndefined();
  }
});

test('hiding an earlier claim by changing its opening choice also reopens the dependent answer',()=>{
  const s=typed(childDtc), d=s.draft;
  const path='dependentChildren.0.disability.meetsConditions';
  Object.assign(d.values,{'partnerTransfers.claim':'true','partnerTransfers.use.childCaregiver':'true',
    'partnerTransfers.federal.childCaregiver':'1000','supportPayments.direction':'both',
    'supportPayments.received.total':'500','questions.otherIncome':'false'});
  const decline=beforeEdit(s);
  d.values['partnerTransfers.claim']='false';
  invalidateAnswers(s,'partnerTransfers.claim',false,decline);
  expect(d.ticks[path]).toBeUndefined();
  expect(d.values['partnerTransfers.federal.childCaregiver']).toBe('1000');
  expect(d.values['questions.otherIncome']).toBe('false');
  const stop=beforeEdit(s);
  d.values['supportPayments.direction']='paid';
  invalidateAnswers(s,'supportPayments.direction',false,stop);
  expect(d.values['questions.otherIncome']).toBeUndefined();
  expect(d.values['supportPayments.received.total']).toBe('500');
});

test('zero pensionable pay can leave box 21 empty while positive pay requires the count',()=>{
  const s=typed('app-disability/02-cpp-disability-with-work-expected-stop');
  expect(s.draft.values['t4aP.box21']).toBeUndefined();
  expect(employeeResult(s)?.status).toBe('estimate');
  const worker=typed('cpp-disability-pay/01-all-year-disability-workers-benefit',input=>{
    delete (input.t4aP as {box21?:number}).box21;
    const slip=(input.t4Slips as {box26:string,box28?:object}[])[0]!;
    slip.box26='9062.56';
    delete slip.box28;
  });
  expect(employeeResult(worker)).toMatchObject({status:'unsupported',reasons:expect.arrayContaining([
    expect.objectContaining({code:'CPP_QPP_DISABILITY',message:expect.stringContaining('Check box 21')})
  ])});
});

test.each(['0.00','1.00','unconfirmed'])('removed T778 uses the confirmed share for the transferred child (%s)',share=>{
  const s=typed('child-disability/02-care-reduces-supplements');
  const d=s.draft,at='dependentChildren.0.',path=at+'disability.meetsConditions';
  const ticks=structuredClone(d.ticks[path]);
  expect(Object.keys(ticks!).length).toBeGreaterThan(0);
  typeValue(s,at+'careShare',share==='unconfirmed'?'0.00':share);
  settleEdit(s);
  if (share!=='unconfirmed') {
    answerComparison(s,at+'careChecked','true');
    expect(d.values[at+'careChecked']).toBe('true');
  }
  choose(s,'childCare',false);
  expect(d.ticks[path]).toEqual(share==='0.00'?ticks:undefined);
  expect(d.subjects[at+'careChecked']).toBe(share==='0.00'?undefined:'removed');
});

test('removals keep original answers before reconfirmation when the old source was inactive',()=>{
  const support=typed('support-payments/06-pays-one-partner-and-receives-from-another');
  const v=support.draft.values;
  expect(v['supportPayments.received.total']).toBeTruthy();
  const before=beforeEdit(support);
  v['supportPayments.direction']='paid';
  invalidateAnswers(support,'supportPayments.direction',false,before);
  v['questions.otherIncome']='false';
  choose(support,'supportPayments',false);
  expect(v['questions.otherIncome']).toBe('false');

  for (const joint of [false,true]) {
    const s=typed(shares,input=>{(input.otherInterest as {joint:boolean}).joint=joint;});
    const v=s.draft.values;
    v['questions.familyDividendTransfers']='false';
    expect(v.jointInvestmentConditions).toBe('true');
    choose(s,'otherInterest',false);
    expect(v['questions.familyDividendTransfers']).toBe(joint?undefined:'false');
    expect(v.jointInvestmentConditions).toBe(joint?undefined:'true');
  }

  const family=typed(childDtc),d=family.draft,claim='dependentChildren.0.disability.meetsConditions';
  expect(d.values['medicalExpenses.attendantOrFacilityCare']).toBe('false');
  const statements=structuredClone(d.ticks[claim]);
  expect(statements).toBeDefined();
  choose(family,'medicalExpenses',false);
  expect(d.ticks[claim]).toEqual(statements);

  const adult=typed('infirm-adults/03-healthy-parent-age-70');
  choose(adult,'dependentChildren',true);
  const check='otherDependants.0.care.eligibleDependant.meetsConditions';
  adult.draft.values['dependentChildren.0.claim']='none';
  const saved=structuredClone(adult.draft.ticks[check]);
  expect(saved).toBeDefined();
  changeChild(adult,'dependentChildren',0);
  expect(adult.draft.ticks[check]).toEqual(saved);
});
