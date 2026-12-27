import { QUESTIONS } from '../../engine/input/scope';
import { JOINT_ENTRY_HELP } from '../../engine/input/sections/jointInvestments';
import { amounts, conditions, kinds, lossHelp, matching, owners, prefixes, reconciled, repeatCheck, reports, sources, trades, type SaleStep } from './sales';
import { steps, type Employee } from './employee';
import { decision, investments } from './pages';
import { btn, details, div, el, field, h1, h2, p, question, row, tick } from './elements';

const labels = ['Proceeds before selling costs','Adjusted cost base','Selling costs'];
function summary(s:Employee,at:string,i:number) {
  const v=s.draft.values;
  return ['Sale '+(i+1), kinds[v[at+'type'] ?? ''], v[at+'proceeds'] && 'Proceeds '+v[at+'proceeds']].filter(Boolean).join(' · ');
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
    decision('capitalGains.loss','Did you sell any of these investments at a loss? Check each sale separately, even if you made a gain overall.',v['capitalGains.loss']),
    el('div',{id:'loss-check',hidden:v['capitalGains.loss']!=='true'},
      h2('Check for a superficial loss'),
      p('A loss can be denied if you or someone connected to you bought back the investment and still held it. BrightTax cannot handle a superficial loss, even on part of a sale.'),
      ...lossHelp.slice(1).flatMap(point=>point.split('\n').map(line=>p(line))),
      p(lossHelp[0]!.slice(lossHelp[0]!.indexOf('. ')+2)),
      decision('capitalGains.superficial','Is any part of a loss superficial after checking the exceptions?',v['capitalGains.superficial'])),
    el('div',{id:'joint-sales'},...investments(s,'capitalGains')),
    h2('Check all your sales'),decision('capitalGains.meetsConditions',conditions,v['capitalGains.meetsConditions'])];
}

export function salePage(s:Employee,id:SaleStep) {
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
        ...amounts.map((key,j)=>field(at+key,labels[j]!,v[at+key])),
        btn('Remove sale '+(i+1),'remove-sale:'+i));
      card.id='sale-'+i;
      card.open=i===rows.length-1;
      return card;
    }),btn('Add another sale','add-sale','outline'),el('div',{id:'sale-checks'},...checks(s))];
}

export function updateSales(s:Employee,path:string) {
  const at=path.slice(0,path.lastIndexOf('.')+1);
  if (path.startsWith(trades+'.')) {
    const v=s.draft.values;
    document.getElementById(at+'slip')!.hidden=v[at+'record']!=='slip';
    document.getElementById(at+'exception')!.hidden=v[at+'type']!=='other';
    document.getElementById(at+'share')!.hidden=v[at+'joint']!=='true';
    const i=Number(path.split('.')[2]);
    document.getElementById(at+'type')!.closest('details')!.querySelector('summary')!.textContent=summary(s,at,i);
    document.getElementById('duplicates')!.replaceChildren(...duplicateCheck(s));
    document.getElementById('joint-sales')!.replaceChildren(...investments(s,'capitalGains'));
  }
  document.getElementById('loss-check')!.hidden=s.draft.values['capitalGains.loss']!=='true';
}

export function saleReview(s:Employee,_id:SaleStep) {
  const d=s.draft, v=d.values;
  return prefixes(d).flatMap((at,i)=>[h2(summary(s,at,i)),row('Records',sources[v[at+'record']!] ?? 'Check'),
    row('Joint sale',v[at+'joint']==='true'?'Yes':v[at+'joint']==='false'?'No':'Check'),
    ...amounts.map((key,j)=>row(labels[j]!,v[at+key] || 'Blank'))]);
}
