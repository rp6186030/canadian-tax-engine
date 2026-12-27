import {expect,test} from 'vitest';
import {answerNone,tick} from '../answers';
import {checks, choose, employeeResult, followUps, fresh, issues, order, pending, reviewSteps, validEmployee, withBlanks} from '../employee';
import {finish} from '../entries';
import {listSignature} from '../scope';
import {owner, stock, workspace} from '../business';
import {latestCopy, paperSignature} from '../pensions';

function business(values:Record<string,string>={}) {
  const s=fresh(),v=s.draft.values;
  s.children='false'; s.province='Saskatchewan';
  Object.assign(v,{birthYear:'1988',birthMonth:'4',maritalStatus:'single',statusChangedIn2025:'false',
    residentOfSaskatchewanAllYear:'true',hasDependants:'false','questions.livedOutsideSaskatchewanAtEndOf2024':'false'});
  choose(s,'selfEmployment',true);
  for (const [k,text] of Object.entries({one:'true',kind:'business',gst:'none',sales:'40000',otherIncome:'0',
    stock:'false',home:'false',confirm:'true',...values})) v[owner+k]=text;
  return s;
}
type State=ReturnType<typeof business>;
function done(s:State) {
  s.list=listSignature(s.chosen);
  answerNone(s.draft,checks(s).flat().flatMap(g=>g.ids));
  s.checked=JSON.stringify(checks(s));
  for (const step of reviewSteps(s)) {
    for (const c of followUps(s,step)) for (const t of c.statements ?? []) tick(s.draft,c.path,t,true);
    finish(withBlanks(s),step as keyof typeof s.draft.finished);
  }
  expect(validEmployee(s)).toBe(true);
  const result=employeeResult(s);
  if (!result) throw Error(JSON.stringify(pending(s)));
  return result;
}
function rows(s:State) {
  const r=done(s);
  if (r.status!=='estimate') throw Error(JSON.stringify(r));
  return (line:string,form='T2125')=>{
    const v=r.lines.find(l=>l.ref.form===form && l.ref.line===line)?.value;
    return v?.kind==='money'?v.amount:undefined;
  };
}
test('cash cleaner counts all work and deducts half the reasonable meal once',()=>{
  const s=business({'expenses.meals':'110','expenses.supplies':'145'});
  const line=rows(s);
  expect(line('8523')).toBe(5500);
  expect(line('8519')).toBeUndefined();
  expect(line('13500','T1')).toBe(3980000);
  expect(line('42100','T1')).toBeGreaterThan(0);
  expect(checks(s).flat().flatMap(g=>g.ids)).toContain('cpt20Election');
});
test('stock uses Part 3D, not a second deduction under running costs',()=>{
  const s=business({stock:'true'});
  for (const key of Object.keys(stock)) s.draft.values[owner+'goodsSold.'+key]='0';
  Object.assign(s.draft.values,{'selfEmployment.goodsSold.openingInventory':'1000','selfEmployment.goodsSold.purchases':'5000',
    'selfEmployment.goodsSold.directWages':'900','selfEmployment.goodsSold.closingInventory':'1500'});
  const line=rows(s);
  expect(line('8518')).toBe(540000);
  expect(line('8519')).toBe(3460000);
});
test('office costs limited by profit keep a carryforward',()=>{
  const s=business({kind:'professional',sales:'900',home:'true'});
  for (const key of Object.keys(workspace)) s.draft.values[owner+'homeOffice.'+key]='0';
  Object.assign(s.draft.values,{'selfEmployment.homeOffice.other':'12000','selfEmployment.homeOffice.personalPart':'11000',
    'selfEmployment.homeOffice.carriedForward':'200'});
  const line=rows(s);
  expect(line('9945')).toBe(90000);
  expect(line('7O')).toBe(30000);
  expect(line('13700','T1')).toBe(0);
});
test.each(['020','048'])('T4A %s counts once and a fully reported slip leaves no activity',box=>{
  for (const late of [true,false]) {
    const s=business({sales:late?'0':'4500',t4aReportedEarlier:late?'6000':'1500',
      ...box==='020' && {kind:'commission',commissionMethod:'accrual'}});
    choose(s,'selfEmployment',false);
    choose(s,'t4aSlips',true);
    Object.assign(s.draft.values,{'selfEmployment.confirm':'true','t4aSlips.0.reviewed':paperSignature('t4aSlips'),'t4aSlips.marked':'false','t4aSlips.latest':latestCopy,
      't4aSlips.0.hasOtherBoxes':'false',pensionFromSpouseDeath:'false',['t4aSlips.0.box'+box]:'6000','t4aSlips.0.box022':'123'});
    expect(order(s)).toContain('selfEmployment');
    const line=rows(s);
    expect(line('8299')).toBe(late?undefined:450000);
    expect(line('43700','T1')).toBe(12300);
    if(late) expect(line('42100','T1')).toBeUndefined();
  }
});
test('the route blocks two businesses, quick method, uncertain and unclaimed costs without confirmation',()=>{
  for(const [key,text] of Object.entries({one:'false',gst:'quick',confirm:'',sales:'',stock:'unsure'}))
    expect(issues(business({[key]:text}),'selfEmployment').map(p=>p.field)).toContain(owner+key);
});

function driver() {
  const s=business();
  choose(s,'businessVehicle',true);
  Object.assign(s.draft.values,{'businessVehicle.runningOnly':'true','businessVehicle.businessKm':'3000','businessVehicle.totalKm':'12000',
    'businessVehicle.fuel':'1000','businessVehicle.insurance':'200','businessVehicle.licence':'0','businessVehicle.maintenance':'0',
    'businessVehicle.electricity':'0','businessVehicle.other':'0','businessVehicle.parking':'40','businessVehicle.supplementaryInsurance':'60',
    'businessVehicle.loan':'true','businessVehicle.interest.amount':'500','businessVehicle.interest.days':'30',
    'businessVehicle.interest.vehicle':'passengerAfter2023'});
  return s;
}
test('one delivery car, capped interest and two business-only costs',()=>{
  const s=driver();
  const line=rows(s);
  // B19 is 350 for 30 days. A13 is (1,200 + 350) × 1/4, A16 adds 100.
  expect(line('Chart B 19')).toBe(35000);
  expect(line('9281')).toBe(48750);
  expect(line('9946')).toBe(3951250);
  s.draft.values['businessVehicle.loan']='false';
  expect(issues(s,'businessVehicle')[0]?.field).toBe('businessVehicle.loan');
  for(const path of Object.keys(s.draft.values)) if(path.startsWith('businessVehicle.interest.')) delete s.draft.values[path];
  s.draft.values['businessVehicle.totalKm']='2999';
  expect(issues(s,'businessVehicle').some(p=>p.message.includes('cannot exceed'))).toBe(true);
  for (const key of ['businessKm','totalKm','fuel','insurance']) s.draft.values['businessVehicle.'+key]='0';
  expect(rows(s)('9281')).toBe(10000);
});
