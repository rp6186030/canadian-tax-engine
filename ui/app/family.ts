import { childDisability } from './dependants';
import { PARTNER_TRANSFER_QUESTIONS as transfer } from '../../engine/input/sections/partnerTransfers';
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
export const claimant = 'dependentChildren.claimant';
export const claimantOptions = { me:'I claim it', partner:'My partner claims it', neither:'Neither of us claims it' };
export const earlierClaim = 'dependentChildren.earlierClaim';
export const earlierClaimLimit = 'BrightTax cannot estimate this eligible-dependant claim. Check Schedule 5, even if you had a partner on December 31.';
export const included = (d:Draft) => Array.from({length:d.counts.dependentChildren ?? 0},(_,i)=>
  d.values['dependentChildren.'+i+'.included']==='true').filter(Boolean).length;
export function childChoice(d: Draft,i: number) {
  if (!coupled(d)) return d.values['dependentChildren.'+i+'.claim'];
  const who = d.values[claimant];
  const mark = d.values['dependentChildren.'+i+'.included'];
  if (who === 'neither' || mark === 'false') return 'none';
  if (mark !== 'true') return;
  return who === 'me' ? 'childAmount' : who === 'partner' ? 'none' : undefined;
}
export const omittedTransfer = (d: Draft) => d.selected.includes('partnerTransfers') &&
  d.selected.includes('dependentChildren') && d.values['partnerTransfers.claim'] === 'false' && d.values[claimant] === 'partner';

// The engine sees only included July rows and a claim per child.
export function familyBox(path: string,d: Draft,code?: string) {
  const v = d.values;
  if (/^otherDependants\.\d+\.care\.eligibleDependant$/.test(path)) return path.replace('.care.eligibleDependant','.eligibleClaim');
  if (path==='otherDependants') return 'otherDependants.0.adultClaim';
  if (path==='dependentChildren' && code===undefined) {
    const at=Object.keys(v).find(k=>/^dependentChildren\.\d+\.transferClaim$/.test(k) && v[k]==='true');
    if (at) return at.replace('transferClaim','disability.transfer.careExpenses');
  }
  if (path === 'childCare.otherPerson.situation') return 'childCare.otherPerson.situation.weeks';
  if (path === 'childCare.study') return 'childCare.study.fullTimeWeeks';
  if (path === 'childCare') return 'dependentChildren.0.careGroup';
  if (path === 'canadaWorkersBenefit') return code === 'CWB_UNDER_19' ? 'canadaWorkersBenefit.claimBasic' : 'canadaWorkersBenefit.advancedBasic';
  if (/^dependentChildren\.\d+\.claim$/.test(path) && coupled(d) && v[claimant])
    return v[claimant]==='neither' ? claimant : path.replace(/claim$/,'included');
  if (!path.startsWith('benefits.children') || !d.counts['benefits.children']) return path;
  const rows = Array.from({length:d.counts['benefits.children']},(_,i)=>'benefits.children.'+i)
    .filter(at => v[at+'.include'] !== 'false');
  if (path === 'benefits.children') {
    const key = code === 'CCB_MIXED_CUSTODY' ? '.ccb' : '.cgeb';
    const shared = rows.find(at => v[at+'.sharedCustody'] === 'true' && d.ticks[at+key] && Object.values(d.ticks[at+key]!).every(Boolean));
    return shared ? shared+'.sharedCustody' : 'benefits.hasChildren';
  }
  return path.replace(/^benefits\.children\.(\d+)/,(match,n)=>rows[Number(n)] ?? match);
}

export const familyDecision = (path: string) => path === 'partner.hasRdsp' ||
  path === 'partnerTransfers.claim' || path.startsWith('partnerTransfers.use.') && Object.hasOwn(transferKinds,path.slice('partnerTransfers.use.'.length)) ||
  /^dependentChildren\.\d+\.(included|disabilityClaim|transferClaim|careChecked)$/.test(path) || /^otherDependants\.\d+\.(adultClaim|eligibleClaim|transferClaim|medicalClaim|tuitionClaim)$/.test(path) || /^benefits\.children\.\d+\.include$/.test(path);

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
    { path: 'partner.rdspIncome', label: 'RDSP income · line 12500', prompt: spouse.rdspIncome, optional:true },
    { path: 'partner.rdspRepayment', label: 'RDSP repayment only · line 23200', prompt: spouse.rdspRepayment, optional:true },
    { path: 'partner.confirm', prompt:'I checked lines 12500 and 23200. A blank RDSP box means there was no amount.' });
  fields.push({ path: 'partner.claimPartnerAmount', prompt: spouse.claimPartnerAmount },
    { path: 'partner.caregiver', prompt: spouse.caregiver },
    d.values['partner.claimPartnerAmount'] === 'true' ? bullets('partner.meetsConditions',spouse.meetsConditions)
      : { path: 'partner.meetsConditions', derived: true });
  return fields;
}

export function childFields(d: Draft): ClaimField[] {
  const fields: ClaimField[] = [];
  if (coupled(d)) fields.push({path:claimant,prompt:'Who is claiming the Saskatchewan child amount on line 58210 for the children who qualify?',choices:Object.keys(claimantOptions)});
  if (coupled(d)) fields.push({path:earlierClaim,choices:['yes','no','unsure'],
    prompt:'Do you want to claim an eligible dependant on line 30400 or 58160 based on a time in 2025 when you had no partner, or were living apart and neither supported the other?'});
  let eligible = false;
  for (let i = 0; i < (d.counts.dependentChildren ?? 0); i++) {
    const at = 'dependentChildren.' + i + '.';
    fields.push({ path: at + 'netIncome', label: 'Child’s 2025 net income · line 23600', prompt: child.netIncome },
      ...(coupled(d) && ['me','partner'].includes(d.values[claimant] ?? '') ?
        [{ path:at+'included',prompt:'Is this child included on the claimant’s SK428 line 58210?' }] : []),
      { path: at + 'claim', prompt: child.claim, choices: Object.keys(childClaims), derived:coupled(d) },
      ...childDisability(d,at));
    if (childChoice(d,i) === 'eligibleDependant') eligible = true;
  }
  if (eligible) fields.push(bullets('eligibleDependantConditions',child.eligibleDependantConditions));
  return fields;
}

export const transferKinds = {
  ageAmount:'Age and senior amounts · lines 30100, 58080 and 58220',
  pensionIncomeAmount:'Pension income amounts · lines 31400 and 58360',
  disabilityAmount:'Disability amounts · lines 31600 and 58440',
  childCaregiver:'Caregiver amount for children · line 30500',
  tuitionTransferred:'Current tuition signed over to you · T2202, TL11A or TL11C',
};
export function transferFields(d: Draft): ClaimField[] {
  const v = d.values;
  const fields: ClaimField[] = [{path:'partnerTransfers.claim',prompt:transfer.claim}];
  if (v['partnerTransfers.claim'] !== 'true') {
    if (d.selected.includes('dependentChildren') && included(d))
      fields.push({path:'partnerTransfers.taxableIncome', label:transfer.taxableIncome,
        prompt:'Copy line 26000 even without a transfer. You need it to check who claims the Saskatchewan child amount first.'});
    return [...fields,{path:'partnerTransfers',derived:true,group:'blank'}];
  }
  for (const [key,prompt] of Object.entries(transferKinds))
    fields.push({path:'partnerTransfers.use.'+key, prompt, option:true});
  fields.push({path:'partnerTransfers.taxableIncome',label:transfer.taxableIncome});
  if (d.selected.includes('dependentChildren') && v[claimant]==='partner')
    fields.push({path:'partnerTransfers.childCount',label:'Number of children on your partner’s SK428 line 58209'});
  for (const region of ['federal','saskatchewan'] as const) {
    for (const [key,prompt] of Object.entries(transfer[region])) {
      const kind = key === 'seniorSupplementary' ? 'ageAmount' : key;
      const derived = key === 'dependentChildren' ? !d.selected.includes('dependentChildren') || v[claimant] !== 'partner'
        : Object.hasOwn(transferKinds,kind) && v['partnerTransfers.use.'+kind] !== 'true';
      fields.push({path:'partnerTransfers.'+region+'.'+key, label:prompt.split(/(?<=\?)\s/)[0]!,prompt,derived});
    }
  }
  fields.push({path:'partnerTransfers.confirm',prompt:'I checked both returns. The amounts I left unticked do not apply to this transfer.'});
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
    ...(v['partner.hasRdsp'] === 'true' && { rdspIncome: dollars(v['partner.rdspIncome'] ?? '') ?? null,
      rdspRepayment: dollars(v['partner.rdspRepayment'] ?? '') ?? null }),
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
  if (!['true','false'].includes(v['benefits.hasChildren'] ?? '')) return fields;
  let ccb: 'yes'|'no'|'skip'|'unsure' = 'skip';
  if (has) {
    const [heading,...items] = ccbConditions(pair,true);
    // Citizenship and the other qualifying statuses are alternatives.
    const statuses = items.splice(pair ? 3 : 2);
    ccb = group('benefits.ccb',heading!, [...items,statuses.join(' ')]);
  } else fields.push({path:'benefits.ccb',derived:true});
  const [heading, ...conditions] = cgebConditions(pair,has);
  const instructions = conditions.splice(pair ? 2 : 1,2);
  const cgeb = group('benefits.cgeb',[heading,...instructions].join('\n'),conditions);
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
      {path:at+'sharedCustody',prompt:help.sharedCustody[0]});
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
