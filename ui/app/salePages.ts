import { HOME_SALE_QUESTIONS as land } from '../../engine/input/sections/homeSaleQuestions';
import { QUESTIONS } from '../../engine/input/scope';
import { JOINT_ENTRY_HELP } from '../../engine/input/sections/jointInvestments';
import { amounts, conditions, kinds, landQuestion, landStop, landTypes, saleList, lossHelp, matching, owners, prefixes, reconciled, repeatCheck, reports, sources, soldAtLoss, trades, type SaleStep } from './sales';
import { steps, type Employee } from './employee';
import { decision, investments } from './pages';
import { btn, details, div, el, field, h1, h2, p, question, row, tick } from './elements';

const labels = ['Proceeds before selling costs','Adjusted cost base','Selling costs'];
function summary(s:Employee,at:string,i:number) {
  const v=s.draft.values;
  return ['Sale '+(i+1), (at.startsWith('homeSales.') ? landTypes : kinds)[v[at+'type'] ?? ''], v[at+'proceeds'] && 'Proceeds '+v[at+'proceeds']].filter(Boolean).join(' · ');
}

function duplicateCheck(s:Employee) {
  const v=s.draft.values, pairs=matching(s.draft);
  return pairs.length ? [div('notice',p('Matching entries · '+pairs.join(', ')),
    tick('capitalGains.separate',repeatCheck,v['capitalGains.separate']==='true'))] : [];
}

function checks(s:Employee) {
  const v=s.draft.values;
  return [
    el('div',{id:'duplicates'},...duplicateCheck(s)),
    tick('capitalGains.checked',reconciled,v['capitalGains.checked']==='true'),
    el('div',{id:'loss-check',hidden:!prefixes(s.draft).some(at=>soldAtLoss(s.draft,at))},
      h2('Check for a superficial loss'),
      p('A loss can be denied if you or someone connected to you bought back the investment and still held it. BrightTax cannot handle a superficial loss, even on part of a sale.'),
      ...lossHelp.flatMap(point=>point.split('\n').map(line=>p(line))),
      decision('capitalGains.superficial','Is any part of a loss superficial after checking the exceptions?',v['capitalGains.superficial'])),
    el('div',{id:'joint-sales'},...investments(s,'capitalGains')),
    h2('Check all your sales'),decision('capitalGains.meetsConditions',conditions,v['capitalGains.meetsConditions'])];
}

function landFields(s:Employee,at:string) {
  const v=s.draft.values, prompt=landQuestion(s.draft,at);
  if (!prompt) return v[at+'type'] ? [p(landStop,'notice')] : [];
  return [field(at+'yearAcquired',land.yearAcquired.split('?')[0]+'?',v[at+'yearAcquired'],'numeric'),
    ...amounts.flatMap(key=>{
      const [label,help]=land[key].split('? ');
      return [field(at+key,label+'?',v[at+key]),p(help!)];
    }),
    ...(v[at+'type']==='investmentLand' ? [p('If you sold at a loss, check the two events below. BrightTax cannot calculate a superficial loss, even on part of this sale.')] : []),
    decision(at+'meetsConditions',prompt,v[at+'meetsConditions'])];
}

export function salePage(s:Employee,id:SaleStep) {
  if (id==='homeSales') {
    const rows=prefixes(s.draft,id);
    return [h1(steps[id]),p('Have the purchase and sale statements ready. Enter only your share in Canadian dollars.','lead'),
      p('Enter vacant land sold on its own. Keep land sold with a home on the home sale. Farm and rental sales need their own pages.'),
      ...rows.map((at,i)=>{
        const card=details(summary(s,at,i),question(at+'type',land.type,s.draft.values[at+'type'],Object.keys(landTypes),landTypes),
          el('div',{id:at+'fields'},...landFields(s,at)),btn('Remove sale '+(i+1),'remove-sale:'+i));
        card.open=i===rows.length-1;
        return card;
      }),btn('Add another land sale','add-sale','outline')];
  }
  const d=s.draft, v=d.values, rows=prefixes(d);
  return [h1(steps[id]),p('Have your trade records and any T5008 slips ready. Leave out registered plans.','lead'),
    p('Enter each sale or crypto exchange once in Canadian dollars, including 0.00 for no costs. Leave T3 box 21 and T5 box 18 on their slips.'),
    details('Using a broker’s summary or T5008',p('Match each trade to the statement. A T5008 dated December 31 can combine sales. Use the individual trades and check against the total. Never enter both.'),
      p('Match boxes 14 to 18 to your records. Check the currency in box 13. Check proceeds against box 21 and the adjusted cost against your own records. Box 20 may need adjusting. Report bond interest separately.')),
    ...rows.map((at,i)=>{
      const card=details(summary(s,at,i),
        question(at+'type','What did you sell or exchange?',v[at+'type'],Object.keys(kinds),kinds),
        el('div',{id:at+'exception',hidden:v[at+'type']!=='other'},p(QUESTIONS.capitalGains.message,'notice'),
          details('Which sales need a separate check?',...QUESTIONS.capitalGains.ask.split('\n').map(line=>p(line)))),
        question(at+'record','Which records cover this sale?',v[at+'record'],Object.keys(sources),sources),
        el('div',{id:at+'slip',hidden:v[at+'record']!=='slip'},
          question(at+'report','Box 10 · Report code',v[at+'report'],Object.keys(reports),reports),
          question(at+'owner','Box 11 · Recipient type',v[at+'owner'],Object.keys(owners),owners),
          p('Use the latest valid copy. Omit void and cancelled slips. A negative box 21 needs a separate check.')),
        question(at+'joint','Was this a joint sale?',v[at+'joint']),
        el('p',{id:at+'share',hidden:v[at+'joint']!=='true',class:'notice'},JOINT_ENTRY_HELP.capitalGains),
        field(at+'proceeds',labels[0]!,v[at+'proceeds']),
        el('p',{id:at+'swap',hidden:v[at+'type']!=='crypto'},'Enter the Canadian-dollar value of what you received at the time of the swap, even if you received no cash.'),
        el('p',{id:at+'property',hidden:v[at+'record']!=='slip'},'If T5008 boxes 22 to 24 show property you received, box 21 may show only the cash portion. Check the value of what you received and any deferral before using this page.'),
        field(at+'adjustedCostBase',labels[1]!,v[at+'adjustedCostBase']),
        p('Use your records if box 20 is blank. Include purchase costs and any applicable T3 box 42 adjustments once.'),
        field(at+'outlaysAndExpenses',labels[2]!,v[at+'outlaysAndExpenses']),
        el('p',{id:at+'loss',hidden:!soldAtLoss(d,at),class:'notice'},'Your proceeds are less than your adjusted cost plus selling costs. Check whether this loss is superficial.'),
        btn('Remove sale '+(i+1),'remove-sale:'+i));
      card.id='sale-'+i;
      card.open=i===rows.length-1;
      return card;
    }),btn('Add another sale','add-sale','outline'),el('div',{id:'sale-checks'},...checks(s))];
}

export function updateSales(s:Employee,path:string) {
  const at=path.slice(0,path.lastIndexOf('.')+1);
  if (path.startsWith('homeSales.')) {
    const fields=document.getElementById(at+'fields')!;
    if(path.endsWith('.type')) fields.replaceChildren(...landFields(s,at));
    fields.closest('details')!.querySelector('summary')!.textContent=summary(s,at,Number(path.split('.')[1]));
    return;
  }
  if (path.startsWith(trades+'.')) {
    const v=s.draft.values;
    document.getElementById(at+'swap')!.hidden=v[at+'type']!=='crypto';
    document.getElementById(at+'property')!.hidden=v[at+'record']!=='slip';
    document.getElementById(at+'loss')!.hidden=!soldAtLoss(s.draft,at);
    document.getElementById(at+'slip')!.hidden=v[at+'record']!=='slip';
    document.getElementById(at+'exception')!.hidden=v[at+'type']!=='other';
    document.getElementById(at+'share')!.hidden=v[at+'joint']!=='true';
    const i=Number(path.split('.')[2]);
    document.getElementById(at+'type')!.closest('details')!.querySelector('summary')!.textContent=summary(s,at,i);
    document.getElementById('duplicates')!.replaceChildren(...duplicateCheck(s));
    document.getElementById('joint-sales')!.replaceChildren(...investments(s,'capitalGains'));
  }
  document.getElementById('loss-check')!.hidden=!prefixes(s.draft).some(key=>soldAtLoss(s.draft,key));
}

export function saleReview(s:Employee,id:SaleStep) {
  const d=s.draft, v=d.values;
  return prefixes(d,saleList(id)).flatMap((at,i)=>[h2(summary(s,at,i)),
    ...(id==='homeSales' ? [row('Year acquired',v[at+'yearAcquired'] || 'Blank')] :
      [row('Records',sources[v[at+'record']!] ?? 'Check'),
       row('Joint sale',v[at+'joint']==='true'?'Yes':v[at+'joint']==='false'?'No':'Check')]),
    ...amounts.map((key,j)=>row(labels[j]!,v[at+key] || 'Blank'))]);
}
