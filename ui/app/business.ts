import { commissionMethodQuestion, costKeys, goodsKeys, homeKeys, t4aReportedEarlierQuestion } from '../../engine/input/sections/selfEmployment';
import type { VehicleCost } from '../../engine/input/sections/businessVehicle';
import type { Control, Draft } from './answers';

export const businessSteps = {selfEmployment:'Working for yourself · T2125', businessVehicle:'Your business vehicle'};
export type BusinessStep = keyof typeof businessSteps;
export const isBusiness = (step:string):step is BusinessStep => Object.hasOwn(businessSteps,step);
export const businessTick=(path:string)=>path==='selfEmployment.meetsConditions' || path==='businessVehicle.meetsConditions';
export const owner = 'selfEmployment.';
export const kind = {business:'Business',professional:'Professional fees',commission:'Commissions'};
export const method = {cash:'When received',accrual:'When earned'};
export const gst = {none:'Not registered',regular:'Registered · regular method',quick:'Registered · quick method',unsure:'Unsure'};

export function fees(d:Draft,box:string) {
  return d.selected.includes('t4aSlips') ? Array.from({length:d.counts.t4aSlips ?? 0},(_,i)=>
    d.values['t4aSlips.'+i+'.box'+box]).filter((t):t is string=>!!t && /[1-9]/.test(t)) : [];
}
export const needsBusiness=(d:Draft)=>!!(d.selected.includes('selfEmployment') || d.selected.includes('businessVehicle') || fees(d,'020').length || fees(d,'048').length);
export function earlier(d:Draft) {
  const commission=d.values[owner+'kind']==='commission';
  return fees(d,commission?'020':'048').length && (!commission || d.values[owner+'commissionMethod']==='accrual')
    ? t4aReportedEarlierQuestion(commission) : undefined;
}
export const mixedFees='BrightTax cannot combine commissions in T4A box 020 with fees in box 048, even for one business. Include both when you prepare your return.';
export const separate='BrightTax can estimate only one business. If you ran two different businesses, report each separately.';
export const motor='businessVehicle.';
export const vehicleCosts:Record<VehicleCost,string>={
  fuel:'3 · Fuel and oil',insurance:'5 · Insurance',licence:'6 · Licence and registration',maintenance:'7 · Maintenance and repairs',
  electricity:'9 · Electricity for a zero-emission vehicle',other:'10 · Other running costs',parking:'14 · Business parking only',
  supplementaryInsurance:'15 · Extra insurance for business use only',
};
export const vehicleTypes={
  passengerAfter2023:'Passenger vehicle bought after 2023',passenger2001To2023:'Passenger vehicle bought from 2001 through 2023',
  notPassenger:'Motor vehicle other than a passenger vehicle',other:'Earlier passenger vehicle or unsure',
};
export const loanKeys=['amount','vehicle','days'];
export const costs:Record<typeof costKeys[number],string>={
  supplies:'8811 · Stationery and supplies',meals:'8523 · Meals and entertainment',utilities:'9220 · Utilities and business phone',
  advertising:'8521 · Advertising',badDebts:'8590 · Bad debts',insurance:'8690 · Insurance',
  interestAndBankCharges:'8710 · Interest and bank charges',taxesLicencesMemberships:'8760 · Business taxes, licences and memberships',
  office:'8810 · Office expenses',professionalFees:'8860 · Professional fees',management:'8871 · Management and administration',
  rent:'8910 · Rent outside your home',repairs:'8960 · Repairs and maintenance',salaries:'9060 · Staff wages and benefits',
  propertyTaxes:'9180 · Property taxes outside your home',travel:'9200 · Travel without meals',
  fuel:'9224 · Fuel other than vehicle fuel',delivery:'9275 · Delivery and freight',other:'9270 · Other eligible costs with no separate line',
};
export const workspace:Record<typeof homeKeys[number],string>={
  heat:'7A · Heat',electricity:'7B · Electricity',insurance:'7C · Insurance',maintenance:'7D · Maintenance',
  mortgageInterest:'7E · Mortgage interest without principal',propertyTaxes:'7F · Property taxes',other:'7G · Other costs, including rent',
  personalPart:'7I · Personal share of these costs in dollars',carriedForward:'7L · Unused home costs from this business for 2024',
};
export const stock:Record<typeof goodsKeys[number],string>={
  openingInventory:'8300 · Opening inventory', purchases:'8320 · Purchases after returns, discounts and personal use',
  directWages:'8340 · Direct wages',subcontracts:'8360 · Subcontracts',otherCosts:'8450 · Other direct costs',
  closingInventory:'8500 · Closing inventory',
};
export function businessParts(d:Draft,id:BusinessStep) {
  if (id!=='selfEmployment') return ['vehicle','checks'];
  return ['income',...(d.values[owner+'kind']==='business' && d.values[owner+'stock']==='true'?['goodsSold']:[]),'expenses',...(d.values[owner+'home']==='true'?['homeOffice']:[]),'checks'];
}
export function businessPart(d:Draft,id:BusinessStep,path:string) {
  const parts=businessParts(d,id);
  const key=path.split('.')[1];
  return Math.max(0,parts.indexOf(key?.startsWith('meetsConditions')?'checks':key==='confirm'?'expenses':key ?? 'income'));
}
export function inactiveBusiness(d:Draft,id:BusinessStep='selfEmployment') {
  if (id==='businessVehicle') return d.values[motor+'loan']==='true'?[]:
    loanKeys.map(k=>motor+'interest.'+k).filter(k=>!!d.values[k]);
  const v=d.values;
  const hidden:string[]=[];
  if (!earlier(d)) hidden.push(owner+'t4aReportedEarlier');
  if (!businessParts(d,'selfEmployment').includes('goodsSold')) hidden.push(...goodsKeys.map(key=>owner+'goodsSold.'+key));
  if (v[owner+'home']!=='true') hidden.push(...homeKeys.map(key=>owner+'homeOffice.'+key));
  return hidden.filter(k=>v[k] && /[1-9]/.test(v[k]!));
}
export const notClaimed='I am not claiming any costs I left blank on this page.';
export const businessLocal=(path:string)=>/^businessVehicle\.(loan|runningOnly)$/.test(path) || /^selfEmployment\.(one|gst|stock|home|confirm)$/.test(path);
export function businessProblem(d:Draft,path:string) {
  const value=d.values[path];
  if (!value) return 'Check this answer before continuing.';
  if (path===motor+'runningOnly' && value!=='true') return 'BrightTax can enter running costs and purchase-loan interest for one vehicle. Leave out depreciation, lease payments and costs included in the lease.';
  if (path===motor+'loan' && !['true','false'].includes(value)) return 'Check whether you are claiming interest on a loan to buy this vehicle.';
  if (path===owner+'one' && value!=='true') return separate;
  if (path===owner+'home' && !['true','false'].includes(value)) return 'Choose whether you are claiming home workspace costs.';
  if (path===owner+'stock' && !['true','false'].includes(value)) return 'Check whether you bought or made goods for sale.';
  if (path===owner+'gst' && value!=='none' && value!=='regular')
    return 'BrightTax cannot use the GST/HST quick method. Check which method you used before continuing.';
  if (path===owner+'confirm' && value!=='true') return 'Check the costs you left out. BrightTax will not claim them.';
}

export function businessControls(d:Draft,id:BusinessStep):Control[] {
  const v=d.values;
  if (id==='businessVehicle') {
    const rows:Control[]=['runningOnly','businessKm','totalKm',...Object.keys(vehicleCosts),'loan','meetsConditions'].map(k=>({path:motor+k}));
    if (v[motor+'loan']==='true') for(const key of loanKeys) rows.push({path:motor+'interest.'+key});
    else rows.push({path:motor+'interest',group:'blank'});
    rows.push({path:motor+'cca',group:'blank'},{path:motor+'lease',group:'blank'});
    return rows;
  }
  const result:Control[]=['one','kind','gst','sales','otherIncome'].map(key=>({path:owner+key}));
  if (v[owner+'kind']==='commission') result.push({path:owner+'commissionMethod',prompt:commissionMethodQuestion});
  const prompt=earlier(d);
  if (prompt) result.push({path:owner+'t4aReportedEarlier',prompt});
  if (v[owner+'kind']==='business') result.push({path:owner+'stock'});
  if (businessParts(d,id).includes('goodsSold')) for(const key of goodsKeys) result.push({path:owner+'goodsSold.'+key});
  else result.push({path:owner+'goodsSold',group:'blank'});
  result.push({path:owner+'home'});
  if (v[owner+'home']==='true') for (const key of homeKeys) result.push({path:owner+'homeOffice.'+key});
  else result.push({path:owner+'homeOffice',group:'blank'});
  for(const key of costKeys) result.push({path:owner+'expenses.'+key});
  result.push({path:owner+'confirm',prompt:notClaimed},{path:id+'.meetsConditions'});
  return result;
}

// Add an implied page only on the calculation copy. The original topic list
// remains an accurate record of what the person chose before seeing the slip.
export function businessDraft(d:Draft) {
  if (!needsBusiness(d)) return d;
  if (!d.selected.includes('selfEmployment')) d.selected=[...d.selected,'selfEmployment'];
  const v=d.values;
  if (earlier(d)) v[owner+'t4aReportedEarlier'] ??= '';
  if (v[owner+'confirm']==='true') for(const key of costKeys) {
    const path=owner+'expenses.'+key;
    if (!v[path]) v[path]='0.00';
  }
  return d;
}
