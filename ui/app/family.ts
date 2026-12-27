import { MARITAL_STATUSES } from '../../engine/input/types';
import { Reader } from '../../engine/input/reader';
import { PARTNER_QUESTIONS as spouse, partner } from '../../engine/input/sections/partner';
import { CHILD_QUESTIONS as child } from '../../engine/input/sections/dependentChildren';
import { BENEFIT_QUESTIONS as help, ccbConditions, cgebConditions, ccbChildConditions, cgebChildConditions } from '../../engine/input/sections/benefit-questions';
import { childQuestions, householdQuestions } from '../../engine/input/sections/benefits';
import type { ClaimField } from './claims';
import type { Draft } from './answers';
import { dollars } from './dollars';

export const coupled = (d: Draft) => ['married','commonLaw'].includes(d.values.maritalStatus ?? '');
export const childClaims = { eligibleDependant: 'Eligible dependant · 30400 and 58160',
  childAmount: 'Saskatchewan child amount · 58210', none: 'Neither' };
export const familyDecision = (path: string) => path === 'partner.hasRdsp' ||
  /^dependentChildren\.\d+\.disabilityClaim$/.test(path) || /^benefits\.children\.\d+\.include$/.test(path);

function bullets(path: string, text: string) {
  const [prompt,...statements] = text.split('\n- ');
  return { path, prompt: prompt!, statements };
}

export function partnerFields(d: Draft): ClaimField[] {
  const fields: ClaimField[] = [
    { path: 'partner.netIncome', label: 'Partner’s 2025 net income · line 23600', prompt: spouse.netIncome },
    { path: 'partner.hasRdsp', prompt: 'Did your partner have RDSP income on line 12500 or an RDSP repayment on line 23200?' },
  ];
  if (d.values['partner.hasRdsp'] === 'true') fields.push(
    { path: 'partner.rdspIncome', label: 'RDSP income · line 12500', prompt: spouse.rdspIncome },
    { path: 'partner.rdspRepayment', label: 'RDSP repayment only · line 23200', prompt: spouse.rdspRepayment });
  fields.push({ path: 'partner.claimPartnerAmount', prompt: spouse.claimPartnerAmount },
    { path: 'partner.caregiver', prompt: spouse.caregiver },
    d.values['partner.claimPartnerAmount'] === 'true' ? bullets('partner.meetsConditions',spouse.meetsConditions)
      : { path: 'partner.meetsConditions', derived: true });
  return fields;
}

export function childFields(d: Draft): ClaimField[] {
  const fields: ClaimField[] = [];
  let eligible = false;
  for (let i = 0; i < (d.counts.dependentChildren ?? 0); i++) {
    const at = 'dependentChildren.' + i + '.';
    fields.push({ path: at + 'netIncome', label: 'Child’s 2025 net income · line 23600', prompt: child.netIncome },
      { path: at + 'claim', prompt: child.claim, choices: Object.keys(childClaims) },
      { path: at + 'disabilityClaim', prompt: 'Are you claiming a caregiver amount or a disability transfer for this child?' });
    if (d.values[at + 'claim'] === 'eligibleDependant') eligible = true;
  }
  if (eligible) fields.push(bullets('eligibleDependantConditions',child.eligibleDependantConditions));
  return fields;
}

function partnerForQuestions(d: Draft) {
  if (!coupled(d)) return null;
  const v = d.values;
  const check = new Reader();
  const raw = {
    netIncome: dollars(v['partner.netIncome'] ?? ''),
    claimPartnerAmount: v['partner.claimPartnerAmount'] === 'true',
    caregiver: v['partner.caregiver'] === 'true',
    meetsConditions: bullets('',spouse.meetsConditions).statements.every(text => d.ticks['partner.meetsConditions']?.[text]),
    ...(v['partner.hasRdsp'] === 'true' && { rdspIncome: dollars(v['partner.rdspIncome'] ?? ''),
      rdspRepayment: dollars(v['partner.rdspRepayment'] ?? '') }),
  };
  return partner.read(check,raw,'partner',false);
}

const options = ['yes','no','unsure'];
export function benefitFields(d: Draft): ClaimField[] {
  const v = d.values;
  if (v['benefits.skip'] === 'true') return [{ path: 'benefits', group: 'blank', derived: true }];
  const fields: ClaimField[] = [];
  const group = (path: string, prompt: string, statements: readonly string[]) => {
    fields.push({ path, prompt, statements });
    const choice = v[path];
    if (choice === 'unsure' || choice === 'skip') return choice;
    return statements.every(text => d.ticks[path]?.[text]) ? 'yes' : 'no';
  };
  const [title,...stable] = help.stable;
  if (group('benefits.stable',title,stable) !== 'yes') return fields;
  const has = v['benefits.hasChildren'] === 'true';
  const pair = coupled(d);
  fields.push({path:'benefits.hasChildren', prompt:'Do any children under 19 who depend on you live with you at the start of July 2026? Include shared custody.'},
    { path:'benefits.children', derived:true });
  let ccb: 'yes'|'no'|'skip'|'unsure' = 'skip';
  if (has) {
    const [heading,...items] = ccbConditions(pair,true);
    // Citizenship and the other qualifying statuses are alternatives.
    const statuses = items.splice(pair ? 3 : 2);
    ccb = group('benefits.ccb',heading!, [...items,statuses.join(' ')]);
  } else fields.push({path:'benefits.ccb',derived:true});
  const [heading, filed, who, time, ...conditions] = cgebConditions(pair,has);
  const cgeb = group('benefits.cgeb',[heading, who, time].join('\n'),[filed!,...conditions]);
  const maritalStatus = MARITAL_STATUSES.find(status => status === v.maritalStatus);
  const other = partnerForQuestions(d);
  if (!maritalStatus || other === undefined) return fields;
  const person = { birthYear:Number(v.birthYear),birthMonth:Number(v.birthMonth),maritalStatus,partner:other };
  const required = householdQuestions(person,{stable:true,ccb,cgeb});
  const answer = (path: string, prompt: string) => {
    fields.push({path,prompt,choices:options});
    const choice = v[path];
    return choice === 'yes' || choice === 'no' || choice === 'unsure' ? choice : undefined;
  };
  if (required.partnerSplitIncome) answer('benefits.partnerSplitIncome',help.partnerSplitIncome.join('\n'));
  const request: Parameters<typeof childQuestions>[1] = { ccb, cgeb };
  if (required.cgebPartner) {
    const [name,...items] = help.cgebPartner;
    const choice = group('benefits.cgebPartner',name,items);
    if (choice !== 'skip') Object.assign(request,{cgebPartner:choice});
  }
  if (required.under19Exception) {
    const choice = answer('benefits.under19Exception', help.under19Exception.join('\n'));
    if (choice) Object.assign(request,{under19Exception:choice});
  }
  if (cgeb === 'yes') fields.push({path:'benefits.newcomerInfo',prompt:help.newcomerInfo});
  if (!has || (ccb !== 'yes' && cgeb !== 'yes')) return fields;
  for (let i = 0; i < (d.counts['benefits.children'] ?? 0); i++) {
    const at = 'benefits.children.' + i + '.';
    fields.push({path:at+'include',prompt:'Will you still care for this child in July 2026?'});
    if (v[at+'include'] !== 'true') {
      fields.push({path:at.slice(0,-1),derived:true,group:'empty'});
      continue;
    }
    fields.push({path:at+'birthYear',label:'Birth year',prompt:help.birthYear},
      {path:at+'birthMonth',prompt:help.birthMonth,choices:Array.from({length:12},(_,i)=>String(i+1))},
      {path:at+'sharedCustody',prompt:help.sharedCustody.join('\n')});
    const birth = {birthYear:Number(v[at+'birthYear']),birthMonth:Number(v[at+'birthMonth'])};
    if (!birth.birthYear || !birth.birthMonth) continue;
    const applicable = childQuestions(birth,request,person);
    function counts(key: 'ccb'|'cgeb', texts: string[]) {
      if (!applicable[key]) return false;
      const [prompt,...items] = texts;
      return group(at+key,prompt!,items) === 'yes';
    }
    const info = { ...birth, ccb:counts('ccb',ccbChildConditions(pair)), cgeb:counts('cgeb',cgebChildConditions(pair)) };
    const extra = childQuestions(info,request,person);
    if (extra.disabilityTaxCredit) fields.push({path:at+'disabilityTaxCredit',prompt:help.disabilityTaxCredit.join('\n'),
      choices:['all','none','some','unsure']});
    if (extra.birthdayOnFirst) answer(at+'birthdayOnFirst',help.birthdayOnFirst);
  }
  return fields;
}
