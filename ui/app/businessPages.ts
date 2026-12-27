import { commissionMethodQuestion } from '../../engine/input/sections/selfEmployment';
import { businessParts, businessSteps, inactiveBusiness, stock, earlier, fees, gst, kind, method, mixedFees, owner, type BusinessStep } from './business';
import type { Draft } from './answers';
import { btn, field, h1, p, question, row } from './elements';

export function businessPage(d:Draft,id:BusinessStep,index:number) {
  const part=businessParts(d,id)[index];
  const v=d.values, commissions=fees(d,'020'), services=fees(d,'048');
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
    ...(inactiveBusiness(d).length ? [p('These amounts no longer apply. Change your answers or clear them before continuing.','notice'),
      ...inactiveBusiness(d).map(k=>row(stock[k.split('.')[2] as keyof typeof stock] ?? 'Reported earlier',v[k]!)),
      btn('Clear these earlier amounts','clear-business','outline')] : []),
  ];
}
export function businessReview(d:Draft) {
  const v=d.values;
  return [row('Type',kind[v[owner+'kind'] as keyof typeof kind] ?? 'Check'),
    row('8000 · Sales',v[owner+'sales'] || 'Blank'),row('8230 · Other income',v[owner+'otherIncome'] || 'Blank'),
    ...businessParts(d,'selfEmployment').includes('goodsSold') ? Object.entries(stock).map(([k,label])=>row(label,v[owner+'goodsSold.'+k] || 'Blank')) : []];
}
