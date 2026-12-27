import { RDSP_REPAYMENT } from '../../engine/input/sections/rdspRepayment';
import { DISABILITY_CONDITIONS_QUESTION } from '../../engine/input/sections/disabilityAmount';
import { DISABILITY_SUPPORTS_QUESTIONS as supports } from '../../engine/input/sections/disabilitySupports';
import type { Draft } from './answers';
import type { ClaimField } from './claims';
import { dollars } from './dollars';

// Keep the qualifications beside their short statements. The whole engine
// question, including the care exceptions, is part of the stored evidence.
const [opening, renewal, medical, ...exceptions] = DISABILITY_CONDITIONS_QUESTION.split(/ (?=If you were eligible|Neither you|A claim limited)/);
const [condition, options] = medical!.split(': ');
export const approvalHelp = renewal!;
export const careOptions = [options!, ...exceptions];
export function amountFields(): ClaimField[] {
  return [{path:'disabilityAmount.meetsConditions',prompt:'Your disability amount · lines 31600 and 58440',
    statements:[opening!.replace('Answer yes only if all of this is true. ',''),condition+'.']}];
}

export const once = 'Each dollar can go on Form T929 or on a medical claim, never both. BrightTax does not choose for you.';
export const medicalHelp = 'The refundable medical expense supplement also counts disability supports, so answer the wage-loss question in Medical expenses and enter 0.00 on line 33099 if you have no medical claim.';
export function needsMedical(d: Draft) {
  return d.selected.includes('t4Slips') && !d.selected.includes('medicalExpenses') &&
    Array.from({length:d.counts.t4Slips ?? 0},(_,i)=>dollars(d.values['t4Slips.'+i+'.box14'] ?? ''))
      .some(pay=>pay && pay!=='0.00');
}

export function supportCosts(): ClaimField[] {
  // The indented purposes are alternatives under a single statement.
  const [prompt,...statements] = supports.meetsConditions.split('\n- ');
  return [
    {path:'disabilitySupports.paid',label:'Your cost before reimbursements · T929 column 2',prompt:supports.paid},
    {path:'disabilitySupports.reimbursed',label:'Non-taxable help received or owed to you or anyone else · column 3 (0.00 if none)',prompt:supports.reimbursed},
    {path:'disabilitySupports.schoolWeeks',label:'Weeks you attended school in 2025 (0 if none)',prompt:supports.schoolWeeks},
    {path:'disabilitySupports.otherEarnedIncome',prompt:supports.otherEarnedIncome},
    {path:'disabilitySupports.meetsConditions',prompt:prompt!,statements},
  ];
}

// Only selected, surviving T4As supply line 12500. Do not ask for
// another income amount on the repayment page.
export function rdspSlips(d:Draft) {
  if (!d.selected.includes('t4aSlips')) return [];
  return Array.from({length:d.counts.t4aSlips ?? 0},(_,i)=>i).flatMap(i=>{
    const amount=dollars(d.values['t4aSlips.'+i+'.box131'] ?? '');
    return amount && !amount.startsWith('-') && amount!=='0.00' ? ['T4A '+(i+1)+' · box 131 · $'+amount] : [];
  });
}

// A prior year's income may be repaid even without a 2025 slip.
export function repaymentFields(d: Draft): ClaimField[] {
  const income='rdspRepayment.hasIncome', repaid='rdspRepayment.repaid';
  const hasSlip=rdspSlips(d).length>0;
  const fields:ClaimField[]=hasSlip ? [] : [{path:income,prompt:'Did you have taxable registered disability savings plan (RDSP) income for 2025, including any T4A box 131?'}];
  if (hasSlip || d.values[income]==='false') {
    fields.push({path:repaid,prompt:'Did you pay back RDSP income in 2025 that you reported for 2025 or an earlier year?'});
    if (d.values[repaid]==='true') {
      const [label,prompt,...statements]=RDSP_REPAYMENT.split(/\n-? ?/);
      fields.push({path:'rdspRepayment.amount',label:'RDSP income you paid back · line 23200',prompt:label!},
        {path:'rdspRepayment.meetsConditions',prompt:prompt!,statements});
      return fields;
    }
  }
  return [...fields,{path:'rdspRepayment',group:'blank',derived:true}];
}
