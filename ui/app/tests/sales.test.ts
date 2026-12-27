import saved from './drafts/3f435709-resume.json';
import { FOREIGN_TAX_QUESTION } from '../../../engine/input/sections/foreignIncome';
import { expect, test } from 'vitest';
import { answerNone } from '../answers';
import { beforeEdit, invalidateAnswers, settleEdit, typeValue } from '../dependencies';
import { calculationDraft, comparisons, changeSale, checks, choose, employeeResult, fresh, issues, migrate, reviewSteps, validEmployee, withBlanks } from '../employee';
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
    'capitalGains.checked':'true','capitalGains.meetsConditions':'true'});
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

test('a loss after selling costs requires a separate check even with a larger gain',()=>{
  const s=example(),v=s.draft.values,at=sale(s,0,'shares','1000');
  sale(s,1,'crypto','2810'); // Gain 2,000. Shares cost 990 plus selling costs.
  v[at+'adjustedCostBase']='990';
  for(const fees of ['9.99','10','10.01','25']) {
    v[at+'outlaysAndExpenses']=fees;
    const problems=issues(s,'capitalGains').map(p=>p.field);
    expect(problems.includes('capitalGains.superficial')).toBe(['10.01','25'].includes(fees));
  }
  complete(s);
  expect(employeeResult(s)).toBeUndefined();
  v['capitalGains.superficial']='false';
  complete(s);
  const result=employeeResult(s);
  if(result?.status!=='estimate') throw Error(JSON.stringify(result));
  // No repurchase. (2,000 - 15) × 50% = 992.50.
  expect(result.lines.find(l=>l.ref.line==='12700')?.value).toMatchObject({amount:99250});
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
  for (const k of ['capitalGains.checked','capitalGains.meetsConditions','questions.capitalGains'])
    expect(v[k]).toBeUndefined();
});

function land(s:Return,i:number,type:string) {
  if(i) changeSale(s,undefined,'homeSales');
  else choose(s,'homeSales',true);
  const at='homeSales.'+i+'.';
  Object.assign(s.draft.values,{[at+'type']:type,[at+'yearAcquired']:'2010',[at+'proceeds']:'6000',
    [at+'adjustedCostBase']:'8500',[at+'outlaysAndExpenses']:'50',[at+'meetsConditions']:'true'});
  return at;
}

test('vacant land keeps a loss on row 5 but personal land has gains only on row 9',()=>{
  const s=example(),v=s.draft.values;
  const first=land(s,0,'investmentLand'), second=land(s,1,'personalLand');
  complete(s);
  expect(checks(s).flat().flatMap(g=>g.ids)).toEqual(expect.arrayContaining(['capitalGains','minimumTaxExceptions']));
  const result=employeeResult(s);
  if (result?.status!=='estimate') throw Error(JSON.stringify(result));
  // 6,000 less 8,500 and 50 is a 2,550 investment loss. The same personal loss contributes zero.
  expect(result.lines.find(l=>l.ref.line==='13800')?.value).toMatchObject({amount:-255000});
  expect(result.lines.find(l=>l.ref.line==='15800')?.value).toMatchObject({amount:0});
  edit(s,first+'type','personalLand');
  expect(v[first+'meetsConditions']).toBeUndefined();
  expect(v[second+'meetsConditions']).toBe('true');
  changeSale(s,0,'homeSales');
  expect(v[first+'meetsConditions']).toBe('true');
  expect(v[second+'meetsConditions']).toBeUndefined();
  expect(validEmployee(s)).toBe(true);
});

test('an early acquisition or unsupported home cannot go through as vacant land',()=>{
  const s=example(),v=s.draft.values;
  const at=land(s,0,'investmentLand');
  v.birthYear='1970';
  v[at+'yearAcquired']='1981';
  expect(issues(s,'homeSales')[0]?.message).toContain('after 1981');
  v[at+'yearAcquired']='1982';
  expect(issues(s,'homeSales')).toEqual([]);
  v[at+'meetsConditions']='false';
  expect(issues(s,'homeSales')[0]?.message).toContain('sale conditions');
  for(const kind of ['home','other']) {
    v[at+'type']=kind;
    complete(s);
    expect(issues(s,'homeSales')[0]?.message).toContain('only vacant');
    expect(employeeResult(s)).toBeUndefined();
  }
});

test('earlier losses use only the engine’s 12700 and never a provisional refund',()=>{
  const s=example(), v=s.draft.values;
  sale(s,0);
  choose(s,'netCapitalLosses',true);
  expect(comparisons(s,false,true)).toMatchObject({issue:{page:'pick',box:'list'}});
  complete(s);
  // 1,200 less 800 and 10 gives 390 on row 4 and 195 on 12700.
  expect(comparisons(s,false,true)).toEqual({gain:19500});
  v['questions.capitalGains']='true';
  expect(comparisons(s,false,true)?.gain).toBeUndefined();
  v['questions.capitalGains']='false';
  Object.assign(v,{'netCapitalLosses.available':'195.01','netCapitalLosses.claimed':'195.01','netCapitalLosses.meetsConditions':'true'});
  expect(employeeResult(s)).toMatchObject({status:'invalid',problems:[{field:'netCapitalLosses.claimed',message:expect.stringContaining('12700')}]});
  for(const claim of ['194.99','195.00']) {
    edit(s,'netCapitalLosses.claimed',claim);
    expect(v['netCapitalLosses.meetsConditions']).toBeUndefined();
    expect(v['questions.lossesOfOtherYears']).toBe('false');
    v['netCapitalLosses.meetsConditions']='true';
    complete(s);
    expect(employeeResult(s)?.status).toBe('estimate');
  }
  edit(s,'netCapitalLosses.available','194.99');
  v['netCapitalLosses.meetsConditions']='true';
  expect(issues(s,'netCapitalLosses')[0]?.message).toContain('unused net capital losses');
  edit(s,'netCapitalLosses.claimed','0.01');
  v['netCapitalLosses.meetsConditions']='false';
  expect(issues(s,'netCapitalLosses')[0]?.message).toContain('foreclosure');
});

test('a blank 12700 permits an explicit zero claim and No, never a blank amount',()=>{
  const s=example(),v=s.draft.values;
  choose(s,'netCapitalLosses',true);
  Object.assign(v,{'netCapitalLosses.available':'80','netCapitalLosses.claimed':'','netCapitalLosses.meetsConditions':'false'});
  complete(s);
  expect(comparisons(s,false,true)).toEqual({gain:null});
  expect(employeeResult(s)).toBeUndefined();
  edit(s,'netCapitalLosses.claimed','0');
  expect(issues(s,'netCapitalLosses').map(p=>p.field)).toContain('netCapitalLosses.meetsConditions');
  v['netCapitalLosses.meetsConditions']='false';
  complete(s);
  const result=employeeResult(s);
  expect(result?.status).toBe('estimate');
  if (result?.status==='estimate') expect(result.lines.some(l=>l.ref.line==='25300')).toBe(false);
});

test('a saved review from main stays complete only with the exact earlier topic list',()=>{
  const next=migrate(structuredClone(saved))!;
  expect(issues(next,'pick')).toEqual([]);
  expect(employeeResult(next)?.status).toBe('estimate');
  const changed=migrate({...structuredClone(saved),list:saved.list.replace('Joint investments','Changed')})!;
  expect(issues(changed,'pick')[0]?.field).toBe('list');
  expect(employeeResult(changed)).toBeUndefined();
  for (const id of ['capitalGains','netCapitalLosses','homeSales'] as const) {
    const prior=migrate({...structuredClone(saved),chosen:[id]})!;
    expect(prior.place).toBe('pick');
    expect(prior.list).toBe('');
    expect(issues(prior,id).length).toBeGreaterThan(0);
  }
});

test('a sale edit reopens only sale statements on investment and foreign pension pages',()=>{
  const s=example(),d=s.draft,at=sale(s,0);
  for (const id of ['t3Slips','t5Slips','foreignPensions','investmentExpenses']) choose(s,id,true);
  const abroad=FOREIGN_TAX_QUESTION.split('\n- ').find(text=>text.includes('sell'))!;
  const rows={'t3Conditions':['If you sold units','You did not sell anything'],
    'foreignTaxConditions':[abroad],'foreignPensions.0.taxConditions':['If I sold property']};
  for (const [path,points] of Object.entries(rows))
    d.ticks[path]={unrelated:true,...Object.fromEntries(points.map(p=>[p,true]))};
  d.values['investmentExpenses.meetsConditions']='true';
  edit(s,at+'proceeds','1199.99');
  for(const path of Object.keys(rows)) expect(d.ticks[path]).toEqual({unrelated:true});
  expect(d.values['investmentExpenses.meetsConditions']).toBeUndefined();
  for(const box of ['t3Slips.0.box21','t3Slips.0.box42','t5Slips.0.box18']) {
    d.values['capitalGains.meetsConditions']='true';
    edit(s,box,'12.34');
    expect(d.values['capitalGains.meetsConditions']).toBeUndefined();
    expect(d.values[at+'proceeds']).toBe('1199.99');
  }
});
