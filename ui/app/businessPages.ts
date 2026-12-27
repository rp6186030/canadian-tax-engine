import { followUps, type Employee } from './employee';
import { statements } from './pages';
import { commissionMethodQuestion } from '../../engine/input/sections/selfEmployment';
import { motor, vehicleCosts, vehicleTypes, workspace, costs, notClaimed, businessParts, businessSteps, inactiveBusiness, stock, earlier, fees, gst, kind, method, mixedFees, owner, type BusinessStep } from './business';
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
  if (part==='vehicle') return [
    h1('Business vehicle costs'),p('Have your trip log and receipts for one vehicle ready. Enter 0 for none.','lead'),
    question(motor+'runningOnly','Are you claiming only running costs or purchase-loan interest for one vehicle?',v[motor+'runningOnly']),
    p('Vehicle lease payments and depreciation need a later page. You can leave those claims out and still claim separate running costs. Leave out any costs bundled into a lease.'),
    field(motor+'businessKm','1 · Kilometres for this business',v[motor+'businessKm'],'numeric'),
    field(motor+'totalKm','2 · All kilometres in the same period',v[motor+'totalKm'],'numeric'),
    p('Include personal travel and commuting in the total only. If home is your business base, trips from there to clients count. Never count a trip twice.'),
    p('Enter full running costs before dividing by use. BrightTax works out the business share. Enter only business parking and extra insurance on lines 14 and 15.'),
    ...Object.entries(vehicleCosts).map(([key,label])=>field(motor+key,label,v[motor+key])),
    question(motor+'loan','Are you claiming interest on money borrowed to buy this vehicle?',v[motor+'loan']),
    ...v[motor+'loan']==='true' ? [
      p('Check the vehicle table in Guide T4002. A van or pickup can be a passenger vehicle.'),
      question(motor+'interest.vehicle','Which vehicle did you buy?',v[motor+'interest.vehicle'],Object.keys(vehicleTypes),vehicleTypes),
      field(motor+'interest.amount','4 · Interest for the period before limits, excluding principal',v[motor+'interest.amount']),
      p('Use interest payable for the period, or interest paid if you use the cash method.'),
      field(motor+'interest.days','Days covered by the interest',v[motor+'interest.days'],'numeric'),
    ] : inactiveBusiness(d,id).length ? [p('Clear your earlier loan details or change your answer.'),btn('Clear loan details','clear-business','outline')] : [],
  ];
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
export function businessReview(d:Draft,id:BusinessStep) {
  const v=d.values;
  if (id==='businessVehicle') return [
    row('Business kilometres',v[motor+'businessKm'] || 'Blank'),row('Total kilometres',v[motor+'totalKm'] || 'Blank'),
    ...Object.entries(vehicleCosts).map(([k,label])=>row(label,v[motor+k] || 'Blank')),
    ...v[motor+'loan']==='true' ? [row('Vehicle',vehicleTypes[v[motor+'interest.vehicle'] as keyof typeof vehicleTypes] ?? 'Check'),
      row('Interest',v[motor+'interest.amount'] || 'Blank'),row('Days',v[motor+'interest.days'] || 'Blank')] : []];
  return [row('GST/HST',gst[v[owner+'gst'] as keyof typeof gst] ?? 'Check'),
    ...v[owner+'kind']==='commission'?[row('Commissions',method[v[owner+'commissionMethod'] as keyof typeof method] ?? 'Check')]:[],
    ...earlier(d)?[row('Reported earlier',v[owner+'t4aReportedEarlier'] || 'None')]:[],
    row('Type',kind[v[owner+'kind'] as keyof typeof kind] ?? 'Check'),
    row('8000 · Sales',v[owner+'sales'] || 'Blank'),row('8230 · Other income',v[owner+'otherIncome'] || 'Blank'),
    ...v[owner+'home']==='true' ? Object.entries(workspace).map(([k,label])=>row(label,v[owner+'homeOffice.'+k] || 'Blank')) : [],
    ...Object.entries(costs).flatMap(([k,label])=>v[owner+'expenses.'+k]?[row(label,v[owner+'expenses.'+k]!)]:[]),
    ...businessParts(d,'selfEmployment').includes('goodsSold') ? Object.entries(stock).map(([k,label])=>row(label,v[owner+'goodsSold.'+k] || 'Blank')) : []];
}
