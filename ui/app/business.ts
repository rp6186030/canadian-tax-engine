import { commissionMethodQuestion, costKeys, t4aReportedEarlierQuestion } from '../../engine/input/sections/selfEmployment';
import type { Control, Draft } from './answers';

export const businessSteps = {selfEmployment:'Working for yourself · T2125'};
export type BusinessStep = keyof typeof businessSteps;
export const isBusiness = (step:string):step is BusinessStep => Object.hasOwn(businessSteps,step);
export const owner = 'selfEmployment.';
export const kind = {business:'Business',professional:'Professional fees',commission:'Commissions'};
export const method = {cash:'When received',accrual:'When earned'};
export const gst = {none:'Not registered',regular:'Registered · regular method',quick:'Registered · quick method',unsure:'Unsure'};

export function fees(d:Draft,box:string) {
  return d.selected.includes('t4aSlips') ? Array.from({length:d.counts.t4aSlips ?? 0},(_,i)=>
    d.values['t4aSlips.'+i+'.box'+box]).filter((t):t is string=>!!t && /[1-9]/.test(t)) : [];
}
export const needsBusiness=(d:Draft)=>!!(d.selected.includes('selfEmployment') || fees(d,'020').length || fees(d,'048').length);
export function earlier(d:Draft) {
  const commission=d.values[owner+'kind']==='commission';
  return fees(d,commission?'020':'048').length && (!commission || d.values[owner+'commissionMethod']==='accrual')
    ? t4aReportedEarlierQuestion(commission) : undefined;
}
export const mixedFees='BrightTax cannot combine commissions in T4A box 020 with fees in box 048, even for one business. Include both when you prepare your return.';
export const separate='BrightTax can estimate only one business. If you ran two different businesses, report each separately.';
export const notClaimed='I am not claiming any costs I left blank on this page.';
export const businessLocal=(path:string)=>/^selfEmployment\.(one|gst|confirm)$/.test(path);
export function businessProblem(d:Draft,path:string) {
  const value=d.values[path];
  if (!value) return 'Check this answer before continuing.';
  if (path===owner+'one' && value!=='true') return separate;
  if (path===owner+'gst' && value!=='none' && value!=='regular')
    return 'BrightTax cannot use the GST/HST quick method. Check which method you used before continuing.';
  if (path===owner+'confirm' && value!=='true') return 'Check the costs you left out. BrightTax will not claim them.';
}

export function businessControls(d:Draft,id:BusinessStep):Control[] {
  const v=d.values;
  const result:Control[]=['one','kind','gst','sales','otherIncome'].map(key=>({path:owner+key}));
  if (v[owner+'kind']==='commission') result.push({path:owner+'commissionMethod',prompt:commissionMethodQuestion});
  const prompt=earlier(d);
  if (prompt) result.push({path:owner+'t4aReportedEarlier',prompt});
  result.push({path:owner+'goodsSold',group:'blank'},{path:owner+'homeOffice',group:'blank'});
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
