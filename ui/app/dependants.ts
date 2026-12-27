import { ADULT_CARE_QUESTIONS as adult } from '../../engine/input/sections/adultCare';
import { CHILD_DISABILITY_QUESTIONS as child } from '../../engine/input/sections/childDisability';
import { OTHER_DEPENDANT_QUESTIONS as other } from '../../engine/input/sections/otherDependants';
import { applyRate } from '../../engine/rate';
import { minCents, parseDollars, formatDollars } from '../../engine/money';
import { federalRates } from '../../engine/federal/worksheet';
import { parseRateFile } from '../../engine/rate-file';
import federal from '../../data/2025/federal.json';
import { dollars } from './dollars';
import type { Draft } from './answers';
import type { ClaimField } from './claims';

// A condition can list several alternatives. Keep them together under
// the single proposition the person can agree to, including nested bullets.
function conditions(path:string, question:string, groups:Record<string,boolean>={}):ClaimField {
  const [prompt,...lines]=question.split('\n');
  const statements:string[]=[];
  let show=true, heading='';
  for (const line of lines) {
    if (line.startsWith('- ')) {
      if (show) statements.push(heading+line.slice(2));
    } else if (line.startsWith(' ')) {
      if (show) statements[statements.length-1]+='\n'+line;
    } else {
      const name=Object.keys(groups).find(prefix=>line.startsWith(prefix));
      if (!name) throw Error('Review the new dependant condition group.');
      show=groups[name]!;
      heading=line+' · ';
    }
  }
  return {path,prompt:prompt!,statements};
}

const empty = (path:string):ClaimField => ({path,group:'blank',derived:true});
const ask = (path:string,prompt:string):ClaimField => ({path,prompt});
const box = (path:string,label:string,prompt:string):ClaimField => ({path,label,prompt});
export const approval='The CRA decides whether to approve the disability tax credit on Form T2201. BrightTax cannot tell whether someone is approved. The caregiver amount does not require this approval.';
export const noReturn='For net income, use line 23600 of their 2025 T1 return or the amount it would be if they filed. If you cannot verify a figure, leave this page unfinished. Do not guess.';
export const otherHelp=other.otherDependants;
const amounts=(at:string,q:typeof adult|typeof child)=>[
  box(at+'line98','Federal T1 · row 98',q.line98),
  box(at+'saskatchewanRow35','Saskatchewan SK428 · row 35',q.saskatchewanRow35),
  box(at+'taxableIncome','Federal T1 · taxable income, line 26000',q.taxableIncome),
];

export function careCost(at:string) {
  return box(at+'disability.transfer.careExpenses','Total claimed for this child by everyone · T1 lines 21400 and 21500',child.careExpenses);
}
export const transferAt=(d:Draft,i:number)=>{
  const at='dependentChildren.'+i+'.';
  return d.values[at+'disabilityClaim']==='true' && d.values[at+'transferClaim']==='true';
};
// Cross-check the copied field with the same engine operations and
// rates as engine/federal/medical.ts (T1 rows 108–109). Never fill it in.
export function checkThreshold(net:string|undefined,row:string|undefined,fail:(message:string)=>void) {
  const income=dollars(net ?? ''), entered=dollars(row ?? '');
  if (!income || income.startsWith('-') || !entered) return;
  const rates=federalRates(parseRateFile(federal),2025);
  const threshold=minCents(rates.amount('medicalIncomeMaximum').amount,
    applyRate(parseDollars(income),rates.rate('medicalIncomeRate').rate));
  if (parseDollars(entered)!==threshold)
    fail('Check row 2. This person’s line 23600 gives '+formatDollars(threshold)+'. A blank row 109 does not mean zero.');
}

export const careRows=(d:Draft)=>Array.from({length:d.counts.dependentChildren ?? 0},(_,i)=>i)
  .filter(i=>d.values['dependentChildren.'+i+'.careGroup'] && d.values['dependentChildren.'+i+'.careGroup']!=='outside');

export function checkCareTotals(d:Draft,deduction:string|undefined,fail:(path:string,message:string)=>void) {
  if (deduction===undefined) return;
  const total=parseDollars(dollars(deduction) ?? '0.00');
  const rows=careRows(d);
  const partial=rows.some(i=>!transferAt(d,i));
  const paths=rows.filter(i=>transferAt(d,i)).map(i=>'dependentChildren.'+i+'.');
  if (!paths.length) return;
  let sum=0n;
  for (const at of paths) {
    const path=at+'disability.transfer.careExpenses';
    const cost=dollars(d.values[path] ?? '');
    const share=partial ? dollars(d.values[at+'careShare'] ?? '') : cost;
    if (!share || !cost) return;
    if (partial && parseDollars(share)>parseDollars(cost))
      fail(path,'Include at least this child’s share of your own line 21400.');
    sum+=BigInt(parseDollars(share));
  }
  if (partial && sum>total) fail(paths[0]+'careShare','These shares exceed your own line 21400. Check the split.');
  if (!partial && sum<total) fail(paths[0]+'disability.transfer.careExpenses',
    'Include your own line 21400 of '+deduction+' across the children you included on T778.');
}

export function childDisability(d:Draft,at:string) {
  const v=d.values;
  const fields=[ask(at+'disabilityClaim',child.disability)];
  const key=at+'disability.';
  if (v[at+'disabilityClaim']!=='true') return fields;
  fields.push(ask(key+'caregiverAmount',child.caregiverAmount),ask(at+'transferClaim',child.transfer));
  const transfer=v[at+'transferClaim']==='true';
  const caregiver=v[key+'caregiverAmount']==='true';
  if (transfer) {
    fields.push(...amounts(key+'transfer.',child));
    if (!d.selected.includes('childCare')) {
      fields.push(careCost(at));
      if (d.subjects[at+'careChecked']==='removed')
        fields.push(ask(at+'careChecked','I checked the care still claimed for this child on all returns.'));
    }
  } else fields.push(empty(key+'transfer'));
  if (transfer || caregiver) fields.push(conditions(key+'meetsConditions',child.meetsConditions,{
    'If you chose the caregiver':caregiver,'If you chose a disability':transfer,'For either':true,
  }));
  else fields.push({path:key+'meetsConditions',derived:true});
  return fields;
}

const options={infirmDependant:'Infirm dependant · 58200',caregiver:'Caregiver · 58400',none:'Neither'};
function adultFields(d:Draft,at:string) {
  const v=d.values;
  const key=at+'care.';
  const fields=[ask(at+'adultClaim',adult.care)];
  if (v[at+'adultClaim']!=='true') return fields;
  fields.push(box(key+'netIncome','Adult’s 2025 net income · T1 line 23600',adult.netIncome),
    ask(at+'eligibleClaim',adult.eligibleDependant));
  const eligible=v[at+'eligibleClaim']==='true';
  if (eligible) fields.push(ask(key+'eligibleDependant.caregiver',adult.caregiver),
    conditions(key+'eligibleDependant.meetsConditions',adult.eligibleDependantConditions));
  fields.push({...ask(key+'federalCaregiver',adult.federalCaregiver),derived:eligible},
    {...ask(key+'saskatchewanAmount',adult.saskatchewanAmount),choices:Object.keys(options),labels:options},
    ask(at+'transferClaim',adult.transfer));
  const transfer=v[at+'transferClaim']==='true';
  if (transfer) fields.push(...amounts(key+'transfer.',adult));
  else fields.push(empty(key+'transfer'));
  const sk=v[key+'saskatchewanAmount'];
  const federal=!eligible && v[key+'federalCaregiver']==='true';
  const province=sk==='caregiver' || sk==='infirmDependant';
  if (eligible || transfer || federal || province) fields.push(conditions(key+'meetsConditions',adult.meetsConditions,{
    'For all':true, 'For line 30450,':federal || province, 'For line 30450':federal,
    'For either':province,'For line 58200':sk==='infirmDependant','For line 58400':sk==='caregiver',
    'For the disability':transfer,
  }));
  else fields.push({path:key+'meetsConditions',derived:true});
  return fields;
}

export function forAnyone(d:Draft,key:string) {
  return d.selected.includes('otherDependants') && Array.from({length:d.counts.otherDependants ?? 0},
    (_,i)=>d.values['otherDependants.'+i+'.'+key]==='true').some(Boolean);
}

export function dependantFields(d:Draft) {
  const fields:ClaimField[]=[];
  for (let i=0;i<(d.counts.otherDependants ?? 0);i++) {
    const at='otherDependants.'+i+'.';
    const tuition=d.values[at+'tuitionClaim']==='true';
    const medical=d.values[at+'medicalClaim']==='true';
    fields.push(...adultFields(d,at),
      ask(at+'tuitionClaim','Did this student transfer unused 2025 tuition to you on line 32400?'),
      {...box(at+'tuitionTransferred','Signed T2202 or equivalent · Schedule 11, line 32700',other.tuitionTransferred),derived:!tuition},
      ask(at+'medicalClaim','Are you claiming medical expenses for this person on line 33199?'),
      {...box(at+'medicalExpenses','Medical receipts · 33199 worksheet, row 1',other.medicalExpenses),derived:!medical},
      {...box(at+'line109','33199 worksheet, row 2 · their T1 row 109 (Quebec 113)',other.line109),derived:!medical});
  }
  const tuition=forAnyone(d,'tuitionClaim'), medical=forAnyone(d,'medicalClaim');
  fields.push(tuition || medical ? conditions('otherDependantsConditions',other.otherDependantsConditions,{
    'For each tuition':tuition,'For each medical':medical,
  }) : {path:'otherDependantsConditions',derived:true});
  return fields;
}

export function projectDependants(d:Draft,id:'otherDependants'|'dependentChildren') {
  const v=d.values;
  for (let i=0;i<(d.counts[id] ?? 0);i++) {
    const at=id+'.'+i+'.';
    if (id==='dependentChildren') {
      if (v[at+'disabilityClaim']==='true' && v[at+'transferClaim']==='false' && v[at+'disability.caregiverAmount']==='false')
        v[at+'disability.meetsConditions']='false';
      continue;
    }
    if (v[at+'tuitionClaim']==='false') v[at+'tuitionTransferred']='0';
    if (v[at+'medicalClaim']==='false') v[at+'medicalExpenses']=v[at+'line109']='0';
    if (v[at+'eligibleClaim']==='true') v[at+'care.federalCaregiver']='false';
    if (v[at+'eligibleClaim']==='false' && v[at+'transferClaim']==='false' &&
        v[at+'care.federalCaregiver']==='false' && v[at+'care.saskatchewanAmount']==='none') v[at+'care.meetsConditions']='false';
  }
  if (id==='otherDependants' && !forAnyone(d,'medicalClaim') && !forAnyone(d,'tuitionClaim')) v.otherDependantsConditions='false';
}
