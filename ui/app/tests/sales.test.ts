import { expect, test } from 'vitest';
import { answerNone } from '../answers';
import { beforeEdit, invalidateAnswers, settleEdit, typeValue } from '../dependencies';
import { calculationDraft, changeSale, checks, choose, employeeResult, fresh, issues, migrate, reviewSteps, validEmployee, withBlanks } from '../employee';
import { finish, toEntries } from '../entries';
import { listSignature } from '../scope';
import { conditions, lossHelp, matching, trades } from '../sales';

function example() {
  const s=fresh();
  s.children='false';
  s.province='Saskatchewan';
  Object.assign(s.draft.values,{birthYear:'1988',birthMonth:'4',maritalStatus:'single',statusChangedIn2025:'false',
    residentOfSaskatchewanAllYear:'true',hasDependants:'false','questions.livedOutsideSaskatchewanAtEndOf2024':'false'});
  return s;
}
type Return=ReturnType<typeof example>;
function complete(s:Return) {
  s.list=listSignature(s.chosen);
  answerNone(s.draft,checks(s).flat().flatMap(g=>g.ids));
  s.checked=JSON.stringify(checks(s));
  for (const step of reviewSteps(s)) finish(withBlanks(s),step as keyof typeof s.draft.finished);
}
function sale(s:Return,i:number,type='shares',price='1200') {
  if (i) changeSale(s);
  else choose(s,'capitalGains',true);
  const at=trades+'.'+i+'.';
  Object.assign(s.draft.values,{[at+'type']:type,[at+'record']:'own',[at+'joint']:'false',
    [at+'proceeds']:price,[at+'adjustedCostBase']:'800',[at+'outlaysAndExpenses']:'10',
    'capitalGains.loss':'false','capitalGains.checked':'true','capitalGains.meetsConditions':'true'});
  return at;
}
function edit(s:Return,path:string,value:string) {
  const previous=beforeEdit(s);
  s.draft.values[path]=value;
  invalidateAnswers(s,path,false,previous);
}

test('invented sales pass each gross amount and cost once, without any slip metadata',()=>{
  const s=example(),v=s.draft.values, at=sale(s,0);
  sale(s,1,'bonds','950');
  sale(s,2,'crypto','810');
  Object.assign(v,{[at+'record']:'slip',[at+'owner']:'2',[at+'report']:'A',[at+'joint']:'true'});
  expect(issues(s,'capitalGains').map(p=>p.field)).toContain('jointInvestmentConditions');
  v.jointInvestmentConditions='true';
  complete(s);
  expect(issues(s,'capitalGains')).toEqual([]);
  expect(validEmployee(s)).toBe(true);
  const ready=toEntries(calculationDraft(s)!);
  expect(ready.kind==='ready' && ready.entries.capitalGains).toEqual({meetsConditions:true,dispositions:
    ['shares','bonds','crypto'].map((type,i)=>({type,joint:!i,proceeds:['1200.00','950.00','810.00'][i],adjustedCostBase:'800.00',outlaysAndExpenses:'10.00'}))});
  const result=employeeResult(s);
  if (result?.status!=='estimate') throw Error(JSON.stringify(result));
  // Schedule 3 rows 4, 6 and 7. Gains 390 + 140 + 0 = 530. Row 23 halves once.
  for (const [line,amount] of Object.entries({'13200':39000,'15300':14000,'15301':0,'12700':26500}))
    expect(result.lines.find(l=>l.ref.line===line && l.ref.form===(line==='12700'?'T1':'Schedule 3'))?.value).toMatchObject({amount});
});

test('loss help stays together. Both tests and partial superficial losses are explicit',()=>{
  expect(conditions).not.toContain('superficial');
  expect(conditions).toContain('Enter each disposition once');
  expect(lossHelp.join(' ')).toContain('30 calendar days before');
  expect(lossHelp.join(' ')).toContain('30 calendar days after');
  const s=example(),v=s.draft.values;
  sale(s,0,'shares','750');
  v['capitalGains.loss']='true';
  for (const answer of ['','unsure','true','false']) {
    v['capitalGains.superficial']=answer;
    complete(s);
    if (answer==='false') expect(employeeResult(s)?.status).toBe('estimate');
    else {
      expect(issues(s,'capitalGains')[0]?.field).toBe('capitalGains.superficial');
      expect(employeeResult(s)).toBeUndefined();
    }
  }
});

test('a matching sale requires review but two real identical trades are allowed',()=>{
  const s=example(), v=s.draft.values;
  sale(s,0);const at=sale(s,1);
  v[at+'proceeds']='1,200.00';
  complete(s);
  expect(matching(s.draft)).toEqual(['1 and 2']);
  expect(issues(s,'capitalGains')[0]?.field).toBe('capitalGains.separate');
  v['capitalGains.separate']='true';
  expect(employeeResult(s)?.status).toBe('estimate');
  changeSale(s,0);
  expect(v['capitalGains.separate']).toBeUndefined();
  expect(v[trades+'.0.proceeds']).toBe('1,200.00');
  expect(migrate(JSON.parse(JSON.stringify(s)))).toEqual(s);
});

test('summary-only, cancelled, negative, uncertain and unconfirmed sales have no estimate',()=>{
  const s=example(),v=s.draft.values,at=sale(s,0);
  Object.assign(v,{[at+'record']:'slip',[at+'owner']:'1',[at+'report']:'O'});
  for (const [box,value] of [['record','total'],['report','C'],['owner','other'],['owner','2'],['proceeds','-1'],['type','other'],['adjustedCostBase',''],['joint','']] as const) {
    const prior=v[at+box]!;
    v[at+box]=value;
    complete(s);
    expect(issues(s,'capitalGains').map(p=>p.field)).toContain(at+box);
    expect(employeeResult(s)).toBeUndefined();
    v[at+box]=prior;
  }
  edit(s,at+'record','own');
  expect(v[at+'owner']).toBeUndefined();
  expect(v[at+'report']).toBeUndefined();
});

test('sale 3 reopens dependent statements and leaves the other 29 rows intact',()=>{
  const s=example(),v=s.draft.values;
  for(let i=0;i<30;i++) sale(s,i,'shares',String(1300+i));
  complete(s);
  const key=trades+'.2.proceeds',others=()=>Object.entries(v).filter(([k])=>k.startsWith(trades+'.') && k!==key);
  const before=others();
  typeValue(s,key,'130');typeValue(s,key,'1302.00');settleEdit(s);
  expect(v['capitalGains.checked']).toBe('true');
  typeValue(s,key,'1303');
  expect(v['capitalGains.checked']).toBe('true');
  expect(employeeResult(s)).toBeUndefined();
  settleEdit(s);
  expect(others()).toEqual(before);
  for (const k of ['capitalGains.checked','capitalGains.meetsConditions','capitalGains.loss','questions.capitalGains'])
    expect(v[k]).toBeUndefined();
});
