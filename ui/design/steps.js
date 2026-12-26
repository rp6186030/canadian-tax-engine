'use strict';
// Keep each control mounted. A hidden step is still part of the same answer.
// Only data-condition hides a statement that no longer applies.
const panel=(title,body)=>body?'<div data-panel="'+escapeText(title)+'">'+body+'</div>':'';
let currentPart=0,parts=[];
function showPart(index,focus=false){
 if(!parts.length)return;
 currentPart=Math.max(0,Math.min(parts.length-1,index));
 const active=parts[currentPart];
 for(const step of parts)step.hidden=step!==active;
 const title=app.querySelector('h1');
 title.textContent=active.dataset.panel;
 document.getElementById('part-count').textContent=steps[page]+' · Step '+(currentPart+1)+' of '+parts.length;
 document.title=title.textContent+' · BrightTax';
 if(focus){window.scrollTo(0,0);title.focus({preventScroll:true})}
}
function revealPart(el){
 const index=parts.indexOf(el?.closest('[data-panel]'));
 if(index>=0)showPart(index)
}
function prepareParts(){
 parts=Array.from(app.querySelectorAll('[data-panel]'));
 if(!parts.length)return;
 const marker=document.createElement('div');marker.id='part-count';marker.className='kicker';
 app.querySelector('h1').before(marker);
 showPart(currentPart)
}
const tri=['yes','no','unsure'];
function pensionEntry(){
 const q=k=>prompts.foreignPensions['FOREIGN_PENSION_QUESTIONS.'+k];
 return Array.from({length:counts.foreignPensions||1},(_,i)=>{
 const path='foreignPensions.'+i+'.',get=k=>values[path+k];
 const ask=(k,type)=>field(path+k,'',type,q(k));
 const title='Pension '+(i+1)+' · ';
 const us=get('country')?.toUpperCase()==='USA'&&get('kind')==='socialSecurity';
 const foreignTax=[['t3Slips','box34'],['t5Slips','box16'],['foreignIncome','taxPaid']].some(([id,key])=>selected.has(id)&&Object.keys(values).some(k=>k.startsWith(id+'.')&&k.endsWith('.'+key)&&entered(k)&&values[k.slice(0,-key.length)+(id==='foreignIncome'?'country':'foreignCountry')]===get('country')));
 const last=i===(counts.foreignPensions||1)-1;
 const controls=last?(i?btn('Remove pension','remove:foreignPensions'):'')+btn('+ Add pension','add:foreignPensions','outline'):'';
 const active=entered(path+'amount')&&get('country')&&get('kind');
 const confirmed=active&&get('meetsConditions')==='true';
 let body=panel(title+'Country and payments',ask('country','string')+ask('kind',fields.foreignPensions.repeat.kind)+ask('amount','money')+(active?'':controls));
 if(active)body+=panel(title+'Payment conditions',ask('meetsConditions','boolean')+(confirmed?'':controls));
 if(confirmed){
 const source=foreignTax&&get('exemptAmount')&&Number(get('exemptAmount'))<Number(get('amount'));
 body+=panel(title+(us?'U.S. Social Security':'Tax treaty'),(us?ask('longTerm',tri):ask('exemptAmount','money')+btn('Unsure','pensionHelp')+(source?ask('sourceExempt',tri):''))+controls)
 }
 return body;
 }).join('')
}
function parcelEntry(){
 const p=prompts.farmLandSales;
 const count=counts.farmLandSales||1;
 let body='',qualified=false;
 for(let i=0;i<count;i++){
 const path='farmLandSales.'+i+'.',title='Parcel '+(i+1)+' · ';
 const ask=(key,type)=>field(path+key,'',type,p['farmLandQuestions.'+key]);
 body+=panel(title+'The sale',instructions(p['farmLandQuestions.sales'],'What to include')+ask('yearAcquired','number')+['proceeds','adjustedCostBase','outlaysAndExpenses'].map(k=>ask(k,'money')).join('')+(i&&i===count-1?btn('Remove parcel','remove:farmLandSales'):''));
 body+=panel(title+'Sale conditions',field(path+'meetsConditions','','boolean',p.farmLandConditions)+detail('If you sold at a loss',paragraphs(p.farmLandLoss)));
 body+=panel(title+'How the land was used',ask('use',fields.farmLandSales.repeat.use)+ask('qualified',tri)+(i===count-1?btn('+ Add parcel','add:farmLandSales','outline'):''));
 qualified ||=values[path+'qualified']==='yes';
 }
 if(!qualified)return body;
 const q=k=>p['deductionQuestions.'+k],prefix='capitalGainsDeduction.',h=prefix+'history.';
 body+=panel('Earlier deductions',field(prefix+'history','',tri,q('history')));
 if(values[prefix+'history']==='yes'){
 body+=panel('Earlier investments',instructions(q('amounts'),'Earlier amounts')+wording(h,q('investment'))+field(h+'investmentExpenses','T936 line 15 · Investment expenses','money')+field(h+'investmentIncome','T936 line 20 · Investment income','money'));
 body+=panel('Earlier gains',wording(h,q('gains'))+preview.earlierGains.map((key,i)=>field(h+key,'T657 line '+(i+1)+' · '+key.slice(5).replace('To',' to '),'money')).join(''));
 body+=panel('Losses and past claims',['loss1985','businessInvestmentLosses','netCapitalLosses','deductions'].map(k=>field(h+k,'','money',q(k))).join(''));
 }
 return body+panel('The claim',field(prefix+'claimed','','money',q('claimed'))+whenEntered(()=>!values[prefix+'claimed']||entered(prefix+'claimed'),field(prefix+'meetsConditions','','boolean',q('meetsConditions'))));
}
function stepStop(){
 const reasons=preview.entryStops;
 for(const el of parts[currentPart]?.querySelectorAll('[name],[data-answer]')||[]){
 if(el.closest('[data-condition][hidden]'))continue;
 const path=el.name||el.dataset.answer,v=values[path],key=path.split('.').at(-1);
 if(page==='foreignPensions'){
 if(key==='meetsConditions'&&v==='false')return reasons.FOREIGN_PENSION_CONDITIONS;
 if(v==='unsure')return reasons[key==='longTerm'?'US_SOCIAL_SECURITY_HISTORY':'FOREIGN_PENSION_SOURCE'];
 }
 if(page==='farmLandSales'){
 if(key==='meetsConditions'&&v==='false')return reasons[path.startsWith('farmLand')?'FARM_LAND_CONDITIONS':'FARM_LAND_DEDUCTION'];
 if(v==='unsure'&&key!=='history')return reasons[key==='use'?'FARM_LAND_USE':'FARM_LAND_QUALIFICATION'];
 if(key==='claimed'&&values['capitalGainsDeduction.history']==='unsure'&&(!v||entered(path)))return reasons.FARM_LAND_HISTORY;
 }
 }
}
