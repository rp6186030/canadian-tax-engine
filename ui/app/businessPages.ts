import { followUps, type Employee } from './employee';
import { statements } from './pages';
import { commissionMethodQuestion } from '../../engine/input/sections/selfEmployment';
import { workspace, costs, notClaimed, businessParts, businessSteps, inactiveBusiness, stock, earlier, fees, gst, kind, method, mixedFees, owner, type BusinessStep } from './business';
import type { Draft } from './answers';
import { btn, details, tick, field, h1, p, question, row } from './elements';

export function businessPage(s:Employee,id:BusinessStep,index:number) {
  const d=s.draft;
  const part=businessParts(d,id)[index];
  const v=d.values, commissions=fees(d,'020'), services=fees(d,'048');
  if (part==='checks') {
    const group=followUps(s,id).find(c=>c.path===id+'.meetsConditions');
    return [h1('Check your business entries'),group?.statements ? statements(s,{...group,prompt:group.prompt!.split('\n')[0]!})
      : p('Complete the earlier entries first. Continue to return to the missing entry.','notice')];
  }
  if (part==='homeOffice') return [
    h1('Your workspace at home'),p('Enter full home costs before taking out personal use. Enter 0.00 for none.'),
    p('For the personal part, use a reasonable split such as floor area. For a shared room, allow only the hours you worked there. Adjust for partial weeks and years.'),
    p('BrightTax limits your claim to your profit and shows what you can carry forward.'),
    ...Object.entries(workspace).map(([key,label])=>field(owner+'homeOffice.'+key,label,v[owner+'homeOffice.'+key])),
  ];
  if (part==='expenses') {
    const amounts=Object.entries(costs).map(([k,label])=>field(owner+'expenses.'+k,label,v[owner+'expenses.'+k]));
    const more=details('More costs · advertising, insurance, wages, fees, rent, travel and other costs',...amounts.slice(3));
    more.open=!!more.querySelector('input:not([value=""])');
    return [h1('Business costs'),p('Enter only the business share. Leave out personal spending, your own pay, equipment purchases and any costs already counted with stock.'),
      p('Enter the full reasonable cost of ordinary business meals, including travel meals. BrightTax applies the ordinary limit. Special courier food claims need a separate calculation.'),
      p('Keep home workspace and vehicle costs on their own pages. If an app kept a fee, include the eligible fee only once.'),
      ...amounts.slice(0,3),more,
      p('A cost you leave out will not be claimed. Check More costs before continuing.'),
      tick(owner+'confirm',notClaimed,v[owner+'confirm']==='true')];
  }
  if (part==='goodsSold') return [
    h1('Cost of goods sold'),p('Use your inventory records. Include raw materials, unfinished goods and finished goods.'),
    p('Opening stock is last year’s closing stock or zero in your first year. Enter 0.00 for none. Keep these costs off the next page.'),
    ...Object.entries(stock).map(([key,label])=>field(owner+'goodsSold.'+key,label,v[owner+'goodsSold.'+key])),
  ];
  const prompt=earlier(d);
  const pick=(key:string,label:string,options:Record<string,string>)=>question(owner+key,label,v[owner+key],Object.keys(options),options);
  return [
    h1(businessSteps[id]),p('Have your sales records, receipts and any T4A slips ready.','lead'),
    p('Delivering for two apps is one delivery business. Running a cleaning business and a shop is two businesses.'),
    question(owner+'one','Did you run just one business on your own?',v[owner+'one']),
    pick('kind','What kind of income did you earn?',kind),
    ...(v[owner+'kind']==='commission' ? [pick('commissionMethod',commissionMethodQuestion,method),
      p('Use the same method for income and costs.')] : [p('Count what you earned, even if payment came later. Being paid in cash does not change this.')]),
    pick('gst','Were you registered for GST/HST?',gst),
    p(v[owner+'gst']==='regular' ? 'Take off GST/HST and provincial sales tax, returns, allowances, discounts and GST/HST adjustments.' :
      'If you were not registered, enter sales after returns, allowances, discounts and any provincial sales tax.'),
    ...(commissions.length && services.length ? [p(mixedFees,'notice')] : []),
    ...commissions.map(t=>row('T4A · box 020',t)),...services.map(t=>row('T4A · box 048',t)),
    ...(prompt ? [p(prompt),field(owner+'t4aReportedEarlier','Amount reported earlier',v[owner+'t4aReportedEarlier'])] : []),
    p('Include cash, tips and app earnings before fees. Count this year’s T4A fees or commissions once. Leave out anything you already reported.'),
    field(owner+'sales','8000 · Sales, fees or commissions after adjustments',v[owner+'sales']),
    field(owner+'otherIncome','8230 · Other business income, such as bad debts recovered',v[owner+'otherIncome']),
    p('Enter 0.00 for none. Keep equipment sales out of these amounts.'),
    ...(v[owner+'kind']==='business' ? [question(owner+'stock','Did you buy goods to resell or make goods for sale?',v[owner+'stock'])] : []),
    question(owner+'home','Do you want to claim costs for working at home, including any unused costs from 2024?',v[owner+'home']),
    p('Your workspace must be your main place of business, or used only to earn business income and to meet customers, clients or patients regularly.'),
    ...(inactiveBusiness(d).length ? [p('These amounts no longer apply. Change your answers or clear them before continuing.','notice'),
      ...inactiveBusiness(d).map(k=>row(({...stock,...workspace})[k.split('.')[2] as keyof typeof stock] ?? 'Reported earlier',v[k]!)),
      btn('Clear these earlier amounts','clear-business','outline')] : []),
  ];
}
export function businessReview(d:Draft) {
  const v=d.values;
  return [row('Type',kind[v[owner+'kind'] as keyof typeof kind] ?? 'Check'),
    row('8000 · Sales',v[owner+'sales'] || 'Blank'),row('8230 · Other income',v[owner+'otherIncome'] || 'Blank'),
    ...v[owner+'home']==='true' ? Object.entries(workspace).map(([k,label])=>row(label,v[owner+'homeOffice.'+k] || 'Blank')) : [],
    ...Object.entries(costs).flatMap(([k,label])=>v[owner+'expenses.'+k]?[row(label,v[owner+'expenses.'+k]!)]:[]),
    ...businessParts(d,'selfEmployment').includes('goodsSold') ? Object.entries(stock).map(([k,label])=>row(label,v[owner+'goodsSold.'+k] || 'Blank')) : []];
}
