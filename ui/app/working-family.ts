import { careCost, transferAt, careRows } from './dependants';
import { Reader } from '../../engine/input/reader';
import { QUESTIONS, type QuestionId } from '../../engine/input/scope';
import { CHILD_CARE_QUESTIONS as care } from '../../engine/input/sections/childCare';
import { SUPPORT_QUESTIONS as support, supportPayments, supportConditionsQuestion } from '../../engine/input/sections/supportPayments';
import { CWB_ADVANCES_QUESTION, CWB_CONDITIONS_QUESTION, CWB_DEPENDANT_QUESTION, CWB_EXEMPT_QUESTION,
  CWB_PARTNER_QUESTIONS as cwb } from '../../engine/input/sections/canadaWorkersBenefit';
import type { Draft } from './answers';
import type { ClaimField } from './claims';
import { coupled } from './family';
import { dollars } from './dollars';

export const careChecks = ['childCareOvernight','childCareDisability','childCareAbroad','childCareStudy'] as const;
const supportChecks = ['supportPaid','supportReceived'] as const;
export function inlineTopic(path:string) {
  if (!path.startsWith('questions.')) return;
  if (careChecks.some(key=>path==='questions.'+key)) return 'childCare';
  if (supportChecks.some(key=>path==='questions.'+key)) return 'supportPayments';
}
const check = (id:QuestionId) => ({path:'questions.'+id,prompt:QUESTIONS[id].ask});
const blank = (path:string):ClaimField => ({path,group:'blank',derived:true});
const statements = (path:string,text:string) => {
  const [prompt,...items] = text.split('\n- ');
  return {path,prompt:prompt!,statements:items};
};

export const directions = {paid:'Paid',received:'Received',both:'Both'};
export function supportFields(d:Draft) {
  const fields: ClaimField[] = [{path:'supportPayments.direction',prompt:'Did you pay support, receive it or both?',choices:Object.keys(directions),labels:directions}];
  const reader = new Reader();
  function side(key:'paid'|'received') {
    const at = 'supportPayments.'+key;
    const direction = d.values['supportPayments.direction'];
    if (direction !== 'both' && direction !== key) {
      fields.push(blank(at));
      return null;
    }
    fields.push({path:at+'.total',label:'Total support '+key,prompt:support.total},
      {path:at+'.childSupport',label:'Child support due · '+(key==='paid'?'from you':'to you')+' · include earlier shortfalls',
        prompt:support.childSupport+'\n'+support.earlierYears});
    return {total:dollars(d.values[at+'.total'] ?? ''),childSupport:dollars(d.values[at+'.childSupport'] ?? '')};
  }
  // Only the reader decides when there is a shortfall. This partial read
  // selects questions only, never an answer for the calculation.
  const raw = {paid:side('paid'), received:side('received'), meetsConditions:false};
  const path = 'supportPayments.received.ownSupportDue';
  let parsed = supportPayments.read(reader,raw,'supportPayments',false);
  if (reader.problems.some(p=>p.field===path)) {
    fields.push({path,prompt:support.ownSupportDue});
    parsed = supportPayments.read(new Reader(),{...raw,received:{...raw.received,ownSupportDue:d.values[path]==='true'}},'supportPayments',false);
  }
  const text = parsed && supportConditionsQuestion(parsed.paid,parsed.received);
  if (text) fields.push(statements('supportPayments.meetsConditions',text));
  fields.splice(1,0,...supportChecks.map(check));
  return fields;
}

export const receipts = 'I have receipts for every payment included in this amount.';
export const careGroups = {
  childrenWithDisability:'Line 2 · Disability amount',
  childrenBorn2019OrLater:'Line 1 · 2019 or later',
  childrenBorn2009To2018:'Line 3 · 2009–18 or eligible 2008',
  outside:'Not on this claim', adult:'18 or older on this claim',
};
export const carePath = (i:number) => 'dependentChildren.'+i+'.careGroup';
export function careFields(d:Draft) {
  const v = d.values;
  const fields:ClaimField[] = [{path:'childCare.hasOther',prompt:care.otherPerson}];
  const other = 'childCare.otherPerson.';
  if (v['childCare.hasOther'] === 'true') {
    if (coupled(d)) fields.push({path:'childCare.sameIncome',
      prompt:'Is this your partner’s net income before any child care deduction and before repaying any benefits?\nLine 23600 · '+(v['partner.netIncome'] || 'Check Your partner')+
        '. Choose No if you are entering someone else or need to adjust this income.'});
    fields.push({path:other+'netIncome',label:'Other person’s net income before lines 21400 and 23500',prompt:care.netIncome,
      derived:coupled(d) && v['childCare.sameIncome']!=='false'});
  } else fields.push(blank('childCare.otherPerson'));
  for (let i=0; i<(d.selected.includes('dependentChildren') ? d.counts.dependentChildren ?? 0 : 0); i++) {
    fields.push({path:carePath(i),prompt:'Child '+(i+1)+' · Which T778 group applies?',choices:Object.keys(careGroups),labels:careGroups});
  }
  for (const key of ['childrenWithDisability','childrenBorn2019OrLater','childrenBorn2009To2018'])
    fields.push({path:'childCare.'+key,derived:true});
  fields.push({path:'childCare.expenses',label:'Eligible care paid for 2025 · '+(v['childCare.hasOther']==='true'?'both people together':'your costs'),prompt:care.expenses});
  if (v['childCare.hasOther']==='true') {
    fields.push({path:'childCare.exceptions',prompt:'Did the other person claim child care, or could school, infirmity or confinement qualify you for Part C?'});
    const derived = v['childCare.exceptions']!=='true';
    fields.push({path:other+'claimed',label:'Other person’s line 21400 · enter zero unless their income was higher',prompt:care.claimed,derived},
      {path:other+'situation.weeks',label:'Part C · qualifying weeks',prompt:care.situation,derived},
      {path:other+'situation.partTimeMonths',label:'Part C · other qualifying part-time months',prompt:care.situation,derived});
  }
  fields.push(...careChecks.map(check));
  if (v['questions.childCareStudy']==='true') fields.push(
    {path:'childCare.study.fullTimeWeeks',label:'Part D · full-time weeks',prompt:care.fullTimeWeeks},
    {path:'childCare.study.months',label:'Part D · other qualifying months',prompt:care.months});
  else fields.push(blank('childCare.study'));
  const [heading,...parts] = care.meetsConditions.split('\n');
  const notes = parts.filter(line=>!line.startsWith('- ') || line.startsWith('- Check for'));
  fields.push({path:'childCare.meetsConditions',prompt:[heading,...notes].join('\n'),
    statements:[receipts,...parts.filter(line=>!notes.includes(line)).map(line=>line.slice(2))]});
  for (let i=0;i<(d.counts.dependentChildren ?? 0);i++) if (transferAt(d,i)) {
    const at='dependentChildren.'+i+'.';
    const rows=careRows(d);
    if (rows.includes(i) && rows.some(j=>!transferAt(d,j)))
      fields.push({path:at+'careShare',label:'Child '+(i+1)+' · How much of your own line 21400 is for this child?',
        prompt:'Some children on T778 have no transfer here. Check the split before you continue. Enter zero if none of your claim was for this child.'});
    fields.push(careCost(at),{path:at+'careChecked',prompt:'I checked the care claimed for this child by everyone, including any care claimed on another return.'});
  }
  return fields;
}

export function projectCare(d:Draft) {
  const v=d.values;
  const groups = Array.from({length:d.selected.includes('dependentChildren') ? d.counts.dependentChildren ?? 0 : 0},(_,i)=>v[carePath(i)]);
  for (const key of ['childrenWithDisability','childrenBorn2019OrLater','childrenBorn2009To2018'])
    v['childCare.'+key] = String(groups.filter(g=>g===key).length);
  if (v['childCare.hasOther']!=='true') return;
  if (coupled(d) && v['childCare.sameIncome']!=='false') {
    if (v['childCare.sameIncome']==='true') v['childCare.otherPerson.netIncome']=v['partner.netIncome'] ?? '';
    else delete v['childCare.otherPerson.netIncome'];
  }
  if (v['childCare.exceptions']!=='true') {
    for (const key of ['claimed','situation.weeks','situation.partTimeMonths']) {
      if (v['childCare.exceptions']==='false') v['childCare.otherPerson.'+key]='0';
      else delete v['childCare.otherPerson.'+key];
    }
  }
}

const prefix = 'canadaWorkersBenefit.';
export const advancesOnly = (d:Draft) => d.values[prefix+'claimBasic']==='false' && d.values[prefix+'claimDisabilitySupplement']==='false';
const claiming = (d:Draft) => d.values[prefix+'claimBasic']==='true' || d.values[prefix+'claimDisabilitySupplement']==='true';
// 5000-S6 E (25), Step 4 before line 44, when neither claims basic:
// “one of you must report the amount from box 10 of all RC210 slips as if you were claiming it.”
export function workerFields(d:Draft) {
  const pair = coupled(d);
  const fields:ClaimField[] = [
    {path:prefix+'claimBasic',prompt:pair ? cwb.claimBasic : cwb.claimBasic.split('?')[0]+'?'},
    {path:prefix+'claimDisabilitySupplement',prompt:cwb.claimDisabilitySupplement},
  ];
  const at = prefix+'partner.';
  if (pair) {
    const derived= !claiming(d) || d.values[at+'isEligibleSpouse']!=='true';
    fields.push({path:at+'isEligibleSpouse',prompt:cwb.isEligibleSpouse,derived:!claiming(d)},
      {path:at+'workingIncome',label:'Partner’s working income · Schedule 6, line 5, column 2',prompt:cwb.workingIncome,derived},
      {path:at+'hasDisabilityTaxCredit',prompt:cwb.hasDisabilityTaxCredit,derived});
  }
  if (claiming(d)) {
    if (d.selected.includes('dependentChildren')) fields.push({path:prefix+'hasEligibleDependant',prompt:CWB_DEPENDANT_QUESTION});
    if (d.selected.includes('t4Slips') && Object.entries(d.values).some(([k,value])=>
      /^t4Slips\.\d+\.box87$/.test(k) && value && dollars(value)!=='0.00'))
      fields.push({path:prefix+'includeExemptIncome',prompt:CWB_EXEMPT_QUESTION});
    fields.push(statements(prefix+'meetsConditions',CWB_CONDITIONS_QUESTION));
  } else fields.push({path:prefix+'meetsConditions',derived:true});
  fields.push({path:prefix+'advancedBasic',label:'Your RC210 box 10 total',prompt:CWB_ADVANCES_QUESTION,optional:true},
    {path:prefix+'advancedDisability',label:'Your RC210 box 11 total',prompt:CWB_ADVANCES_QUESTION,optional:true});
  if (pair) fields.push({path:at+'advancedBasic',label:'Partner’s RC210 box 10 total',prompt:cwb.advancedBasic,optional:true});
  if (pair && advancesOnly(d) && [prefix+'advancedBasic',at+'advancedBasic'].some(path=>
    d.values[path] && dollars(d.values[path]!)!=='0.00')) {
    fields.push({path:prefix+'reportsBoth',prompt:'Will you report both RC210 box 10 totals on your Schedule 6? Choose No if your partner will report both. If neither of you claims the basic benefit, agree who reports both before continuing.'});
  }
  fields.push({path:prefix+'confirm',prompt:'I checked '+(pair?'both people’s RC210 slips':'my RC210 slips')+'. A blank box means no amount, including when there was no slip.'});
  return fields;
}
export function projectWorkers(d:Draft) {
  if (!claiming(d)) d.values[prefix+'meetsConditions']='false';
  // The reader needs a complete partner object to carry their RC210.
  // With both claims declined, Schedule 6 skips steps 1–3. These placeholders
  // exist only on the projected copy, never as answers in the draft.
  if (coupled(d) && advancesOnly(d)) d.values[prefix+'partner.isEligibleSpouse']='false';
  if (coupled(d) && d.values[prefix+'partner.isEligibleSpouse']==='false') {
    d.values[prefix+'partner.workingIncome']='0';
    d.values[prefix+'partner.hasDisabilityTaxCredit']='false';
  }
}
