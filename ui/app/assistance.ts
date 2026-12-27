import { SOCIAL_ASSISTANCE_QUESTIONS as prompts } from '../../engine/input/social-assistance';
import type { Control, Draft } from './answers';
import { dollars } from './dollars';

export const assistance = 'socialAssistance';
export const assistanceQuestion = 'questions.partnerSocialAssistance';
export const partnerSlips = 'socialAssistance.partner';
export const finalAmounts = 'socialAssistance.finalAmountsConfirmed';
export const comparisonIncome = 'socialAssistance.partnerComparison';
export const detailsConfirmed = 'socialAssistance.detailsConfirmed';

export const assistanceActive = (d: Draft) => d.selected.includes('partner') &&
  ['married','commonLaw'].includes(d.values.maritalStatus ?? '') &&
  d.values.statusChangedIn2025 === 'false' && d.values[assistanceQuestion] === 'true';

export function positiveAmount(value?: string) {
  const amount = dollars(value ?? '');
  return !!amount && amount !== '0.00' && !amount.startsWith('-');
}
export function ownSlips(d: Draft) {
  return d.selected.includes('t5007Slips') ? Array.from({length:d.counts.t5007Slips ?? 0}, (_,i) => i)
    .filter(i => positiveAmount(d.values['t5007Slips.'+i+'.box11'])) : [];
}
export const ownPortion = (i: number, key: 'together'|'exempt') => 't5007Slips.' + i + '.assistance.' + key;
export function sharedPayments(d: Draft) {
  return ownSlips(d).some(i => positiveAmount(d.values[ownPortion(i,'together')])) ||
    Array.from({length:d.counts[partnerSlips] ?? 0}, (_,i) => d.values[partnerSlips+'.'+i+'.together']).some(positiveAmount);
}

// Store each of your portions with its own slip. Compress only the positive
// boxes in the engine input, which expects the same order with blanks removed.
export function projectAssistance(d: Draft) {
  if (!assistanceActive(d)) return;
  const own = ownSlips(d);
  d.counts['socialAssistance.own'] = own.length;
  d.counts[partnerSlips] ??= 0;
  for (const [i, slip] of own.entries()) {
    const at = 'socialAssistance.own.' + i + '.';
    const together = d.values[ownPortion(slip,'together')];
    if (together !== undefined) d.values[at+'together'] = together;
    d.values[at+'exempt'] = d.values[ownPortion(slip,'exempt')] ?? '';
  }
  for (let i=0; i<d.counts[partnerSlips]; i++) d.values[partnerSlips+'.'+i+'.exempt'] ??= '';
  if (!sharedPayments(d)) d.values[comparisonIncome] = '';
}

export function assistanceControls(d: Draft): Control[] {
  const rows = (list: string, count: number, keys: string[]) =>
    Array.from({length:count},(_,i) => keys.map(key => ({path:list+'.'+i+'.'+key}))).flat();
  return [{path:'socialAssistance.own'}, {path:partnerSlips},
    ...rows('socialAssistance.own',ownSlips(d).length,['together','exempt']),
    ...rows(partnerSlips,d.counts[partnerSlips] ?? 0,['box11','together','exempt']),
    {path:detailsConfirmed,prompt:prompts.detailsConfirmed},
    {path:comparisonIncome,prompt:prompts.partnerComparison},
    {path:finalAmounts,prompt:prompts.finalAmountsConfirmed}];
}

export function assistanceBox(path: string, d: Draft) {
  const match = /^socialAssistance\.own\.(\d+)\.(together|exempt)$/.exec(path);
  if (match) {
    const index = ownSlips(d)[Number(match[1])];
    if (index !== undefined) return ownPortion(index,match[2] as 'together'|'exempt');
  }
  return path === assistance || path === 'socialAssistance.own' || path === partnerSlips ? detailsConfirmed : path;
}

export function removeAssistance(d: Draft) {
  for (const key of Object.keys(d.values))
    if (key.startsWith(assistance+'.') || /^t5007Slips\.\d+\.assistance\./.test(key)) delete d.values[key];
  delete d.counts[partnerSlips];
  delete d.finished[assistance];
}
