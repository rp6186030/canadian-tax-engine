import { dispositionGain } from '../../engine/federal/capital-gains';
import { parseDollars } from '../../engine/money';
import { saleConditions } from '../../engine/input/sections/homeSaleQuestions';
import { CAPITAL_GAINS_QUESTION } from '../../engine/input/sections/capitalGains';
import type { Control, Draft } from './answers';
import { dollars } from './dollars';

export const saleSteps = { capitalGains:'Investment sales and exchanges', homeSales:'Vacant land sales' };
export type SaleStep = keyof typeof saleSteps;
export const isSale = (id:string):id is SaleStep => Object.hasOwn(saleSteps,id);
export const trades = 'capitalGains.dispositions';
export const saleList=(id:SaleStep)=>id==='homeSales' ? id : trades;
export const landTypes:Record<string,string> = {investmentLand:'Vacant land held for growth in value',personalLand:'Vacant land for personal use',other:'Home, cottage or other property'};
export const landStop='BrightTax can enter only vacant personal or investment land here. A home, cottage, building or land sold with a home needs a different page. Do not leave it out to get an estimate.';
export const amounts = ['proceeds','adjustedCostBase','outlaysAndExpenses'] as const;
export const kinds:Record<string,string> = {shares:'Shares or fund units',bonds:'Ordinary bonds',crypto:'Crypto-assets',other:'Other sale, reserve, exemption or unsure'};
export const sources:Record<string,string> = {slip:'T5008 and trade records',broker:'Broker’s trade details',own:'My own records',total:'Only a summary total',other:'Other or unsure'};
export const reports:Record<string,string> = {O:'O · Original',A:'A · Latest amended copy',C:'C · Cancelled or void',other:'Other or unsure'};
export const owners:Record<string,string> = {'1':'1 · Individual','2':'2 · Joint account',other:'Other or unsure'};
export const reconciled = 'I matched each sale to my records and entered it once, even if it appears on a T5008 and a statement.';
export const repeatCheck = 'I checked the matching entries. They are separate sales.';
export const lossStop = 'BrightTax cannot include a superficial loss, even on part of a sale. Check your purchases and Guide T4037 before continuing.';
const points = CAPITAL_GAINS_QUESTION.split('\n- ');
export const lossHelp = points.slice(9,12);
export const conditions = [...points.slice(0,9),...points.slice(12)].join('\n- ');

export function prefixes(d: Draft,list=trades) {
  return Array.from({length:d.counts[list] ?? 0},(_,i)=>list+'.'+i+'.');
}

export function soldAtLoss(d:Draft,at:string) {
  const [price,cost,fees]=amounts.map(k=>dollars(d.values[at+k] ?? ''));
  if (!price || !cost || !fees) return false;
  return dispositionGain(parseDollars(price),parseDollars(cost),parseDollars(fees)) < 0n;
}

export function matching(d: Draft) {
  const seen = new Map<string,number>();
  const pairs:string[] = [];
  for (const [i,at] of prefixes(d).entries()) {
    const money = amounts.map(k=>dollars(d.values[at+k] ?? ''));
    if (!d.values[at+'type'] || !money.every(Boolean)) continue;
    const key = [d.values[at+'type'],...money].join('/');
    const first = seen.get(key);
    if (first) pairs.push(first+' and '+(i+1));
    else seen.set(key,i+1);
  }
  return pairs;
}

export function landQuestion(d:Draft,at:string) {
  const type=d.values[at+'type'];
  return type==='personalLand' || type==='investmentLand' ? saleConditions(type) : undefined;
}

export function saleControls(d:Draft, id:SaleStep):Control[] {
  if (id==='homeSales') {
    const fields:Control[]=[{path:id}];
    for(const at of prefixes(d,id)) {
      fields.push({path:at+'type'});
      const prompt=landQuestion(d,at);
      if (prompt) fields.push(...['yearAcquired',...amounts].map(key=>({path:at+key})),{path:at+'meetsConditions',prompt});
    }
    return fields;
  }
  const fields:Control[] = [{path:trades}];
  for (const at of prefixes(d)) {
    const slip = d.values[at+'record']==='slip';
    for (const key of ['type','record',...(slip ? ['report','owner'] : []),'joint',...amounts])
      fields.push({path:at+key});
  }
  if (matching(d).length) fields.push({path:'capitalGains.separate',prompt:repeatCheck});
  fields.push({path:'capitalGains.checked',prompt:reconciled});
  if (prefixes(d).some(at=>soldAtLoss(d,at))) fields.push({path:'capitalGains.superficial'});
  fields.push({path:'capitalGains.meetsConditions',prompt:CAPITAL_GAINS_QUESTION});
  return fields;
}

// These guide the interview and never become additional Schedule 3 entries.
export const saleLocal = (path:string) => /^capitalGains\.(?:dispositions\.\d+\.(?:record|report|owner)|checked|separate|superficial)$/.test(path);
export function saleProblem(d:Draft,path:string) {
  const answer=d.values[path] ?? '';
  if (!answer) return 'Check this entry before continuing.';
  if (path.endsWith('.record')) {
    if (answer==='total') return 'Get the trade details before continuing. A yearly total can hide a loss.';
    if (!['slip','broker','own'].includes(answer)) return 'Check the proceeds and cost against your trade records before continuing.';
  } else if (path.endsWith('.report')) {
    if (answer==='C') return 'Remove the void, cancelled or replaced copy. Use the latest valid copy.';
    if (!['O','A'].includes(answer)) return 'Check box 10 with the issuer. Use only the latest valid T5008.';
  } else if (path.endsWith('.owner')) {
    if (!['1','2'].includes(answer)) return 'BrightTax covers individual and joint accounts only. Check box 11.';
    const joint=d.values[path.replace(/owner$/,'joint')];
    if (joint && (joint==='true') !== (answer==='2')) return 'Check your joint answer against box 11. Code 2 means joint.';
  } else if (path.endsWith('.superficial')) {
    if (answer!=='false') return lossStop;
  } else if (answer!=='true') return 'Check your list and confirm that each sale appears once.';
}
