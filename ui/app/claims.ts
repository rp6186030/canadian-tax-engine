import { amountFields, repaymentFields, supportCosts } from './disability';
import { dependantFields, projectDependants } from './dependants';
import { INVESTMENT_EXPENSES_QUESTION } from '../../engine/input/sections/investmentExpenses';
import { INSTALMENTS_QUESTION } from '../../engine/input/sections/taxInstalments';
import { supportFields, careFields, workerFields, projectWorkers, projectCare } from './working-family';
import { benefitFields, childFields, childChoice, coupled, partnerFields, transferFields } from './family';
import { DONATIONS_QUESTION, DONATION_RECIPIENTS_QUESTION, ECOLOGICAL_AND_CULTURAL_QUESTION,
  ECOLOGICAL_FEB_2014_TO_2015_QUESTION } from '../../engine/input/sections/donations';
import { MEDICAL_CARE_QUESTION, MEDICAL_CONDITIONS_QUESTION, MEDICAL_EXPENSES_QUESTION,
  MEDICAL_WAGE_LOSS_QUESTION } from '../../engine/input/sections/medicalExpenses';
import { STUDENT_LOAN_INTEREST_QUESTION } from '../../engine/input/sections/studentLoanInterest';
import { TUITION_AMOUNT_QUESTIONS as fees, TUITION_ENROLMENT_QUESTIONS as study } from '../../engine/input/sections/tuition';
import { occupationalYear } from './scope-dependencies';
import type { Control, Draft } from './answers';

export const savings = { otherInterest: 'Canadian interest without a slip', dividendsWithoutSlip: 'Canadian dividends without a slip' };
export const claims = {
  rdspRepayment:'RDSP income and repayments', partner: 'Your partner', dependentChildren: 'Dependent children', partnerTransfers: 'Transfers from your partner',
  supportPayments:'Support payments', childCare:'Child care · Form T778',
  ...savings, investmentExpenses: 'Investment expenses',
  donations: 'Donations and gifts', medicalExpenses: 'Medical expenses', otherDependants:'Other dependants',
  disabilityAmount:'Disability amount for yourself',
  tuition: 'Tuition and Canada training credit',
  disabilitySupports:'Disability supports · Form T929', studentLoanInterest: 'Student loan interest', canadaWorkersBenefit:'Canada workers benefit · Schedule 6 and RC210', taxInstalments: 'Tax instalments for 2025', benefits: 'Child and groceries benefits',
};
export type Claim = keyof typeof claims;
export const isClaim = (id: string): id is Claim => Object.hasOwn(claims, id);
export type ClaimField = Control & {
  labels?: Record<string,string>;
  warning?: string;
  option?: boolean; label?: string; more?: boolean; optional?: boolean; derived?: boolean; choices?: string[];
};
export const decisions = ['rdspRepayment.hasIncome','rdspRepayment.repaid','canadaWorkersBenefit.reportsBoth','childCare.hasOther','childCare.sameIncome','childCare.exceptions','medicalExpenses.forOthers', 'tuition.claimTraining', 'tuition.transfer', 'benefits.hasChildren', 'benefits.skip'];
export const confirmations = ['canadaWorkersBenefit.confirm','donations.confirm', 'tuition.confirm', 'partner.confirm', 'partnerTransfers.confirm'];
const statement = 'I checked all the boxes on this page, including More. The boxes I left blank do not apply to me.';
const gifts = DONATION_RECIPIENTS_QUESTION.split('\n');
export const payrollGifts = (d: Draft) => d.selected.includes('t4Slips')
  ? Array.from({length:d.counts.t4Slips ?? 0},(_,i) => d.values['t4Slips.'+i+'.box46'] ?? '') : [];
export function premiums(d: Draft, claim: boolean) {
  if (!d.selected.includes('t4Slips')) return [];
  return Array.from({ length: d.counts.t4Slips ?? 0 }, (_, i) => {
    const key = 't4Slips.' + i + '.';
    const total = d.values[key+'box85'];
    const amount = claim ? d.values[key+'portion85'] ?? '' : total;
    return total && d.values[key+'claim85'] === String(claim) ? [{ slip: i+1, amount:amount!, total }] : [];
  }).flat();
}

export function claimFields(d: Draft, id: Claim): ClaimField[] {
  const v = d.values;
  const box = (key: string, label: string, prompt?: string, more = false, optional = false) =>
    ({ path: id + '.' + key, label, ...(prompt && { prompt }), more, optional });
  const ask = (key: string, prompt: string) => ({ path: id + '.' + key, prompt });
  const warning = id === 'tuition' && Number(v.birthYear) > occupationalYear
    ? 'If you were under 16 at the end of 2025, leave out fees that qualify only under the occupational-skills rules.' : '';
  const confirm = { path: id + '.confirm', ...(warning && {warning}), prompt: statement + (id === 'donations' && payrollGifts(d).some(Boolean)
    ? ' I left gifts already reported in T4 box 46 out of the amounts I entered here.' : '') };
  switch (id) {
    case 'otherInterest': return [
      ask('joint', 'Was any of this investment interest yours jointly with someone else? Leave out interest on your tax refund.'),
      box('creditedNotReceived','Interest credited to you but not paid out, such as reinvested interest'),
      box('onTaxRefund','Interest on a tax refund you received in 2025, as shown on your notice'),
      box('noSlip','Other Canadian interest without a slip, including bank accounts, term deposits, GICs, treasury bills and life insurance policies'),
    ];
    case 'dividendsWithoutSlip': return [
      ask('joint','Did you receive any of these dividends jointly with someone else?'),
      box('eligible','Actual eligible dividends'), box('other','Actual dividends other than eligible'),
    ];
    case 'investmentExpenses': return [
      box('carryingCharges','Carrying charges, including eligible investment management fees'),
      box('interestExpenses','Interest you paid on money borrowed to earn investment income'),
      box('otherExpenses','Other eligible investment expenses'),
      ask('meetsConditions',INVESTMENT_EXPENSES_QUESTION),
    ];
    case 'taxInstalments': return [{ path:id, label: 'Tax paid by instalments · line 47600', prompt: INSTALMENTS_QUESTION }];
    case 'donations': return [
      box('charities', 'Charities · leave out T4 box 46', DONATIONS_QUESTION + '\n' + gifts[0], false, true),
      box('governments', 'Governments and municipalities', gifts[1], true, true),
      box('foreignUniversities', 'Registered universities outside Canada', gifts[2], true, true),
      box('unitedNationsAndForeignCharities', 'United Nations and eligible foreign charities', gifts[3], true, true),
      box('ecologicalAndCultural', 'Unused ecological and cultural gifts', ECOLOGICAL_AND_CULTURAL_QUESTION, true, true),
      box('ecologicalFeb2014To2015', '2015 ecological gifts already in that total', ECOLOGICAL_FEB_2014_TO_2015_QUESTION, true, true),
      confirm,
    ];
    case 'rdspRepayment': return repaymentFields(d);
    case 'disabilityAmount': return amountFields();
    case 'disabilitySupports': return supportCosts();
    case 'medicalExpenses': {
      const [heading, ...statements] = MEDICAL_CONDITIONS_QUESTION.split('\n').map(line => line.slice(2));
      for (const { slip } of premiums(d, true))
        statements.push('I included the eligible premiums from T4 slip ' + slip + ', box 85, once in this total.');
      return [
        box('expenses', 'Eligible expenses for 12 months in a row ending in 2025 · line 33099', MEDICAL_EXPENSES_QUESTION),
        ask('forOthers', 'Are you claiming expenses for another dependant on line 33199?'),
        ask('attendantOrFacilityCare', MEDICAL_CARE_QUESTION), ask('wageLossPlanIncome', MEDICAL_WAGE_LOSS_QUESTION),
        { path: 'medicalExpenses.meetsConditions', prompt: heading!, statements },
      ];
    }
    case 'studentLoanInterest': return [{ path: id, label: 'Interest to claim for 2025 · line 31900', prompt: STUDENT_LOAN_INTEREST_QUESTION }];
    case 'tuition': return [
      { ...ask('livedInSaskatchewanAtEndOf2024', study.livedInSaskatchewanAtEndOf2024), derived: true },
      box('canadianFees', 'Eligible Canadian fees · T2202 box 26 and qualifying exam receipts', fees.canadianFees, false, true),
      box('monthsPartTime', 'Part-time months · box 24 or column B', study.monthsPartTime, false, true),
      box('monthsFullTime', 'Full-time months · box 25 or column C', study.monthsFullTime, false, true),
      box('foreignFees', 'Eligible fees outside Canada · TL11A or TL11C', fees.foreignFees, true, true),
      ask('disabilityOrImpairment', study.disabilityOrImpairment),
      box('unusedFederal', '2024 notice · unused federal tuition, education and textbook amounts', fees.unusedFederal),
      box('unusedSaskatchewan', '2024 notice · unused Saskatchewan tuition and education amounts', fees.unusedSaskatchewan),
      box('trainingCreditLimit', 'Latest notice · Canada training credit limit for 2025', fees.trainingCreditLimit),
      ask('claimTraining', 'Do you want to claim the Canada training credit for 2025?'),
      { ...box('trainingCreditClaimed', 'Canada training credit to claim', fees.trainingCreditClaimed), derived: v['tuition.claimTraining'] !== 'true' },
      ask('transfer', coupled(d) ? 'Did you sign over unused 2025 tuition to your partner, parent or grandparent?' : 'Did you sign over unused 2025 tuition to a parent or grandparent?'),
      { ...box('transferredOut', 'Federal amount signed over · back of T2202 Certificate 2 or equivalent', fees.transferredOut), derived: v['tuition.transfer'] !== 'true' },
      confirm,
    ];
    case 'otherDependants': return dependantFields(d);
    case 'childCare': return careFields(d);
    case 'supportPayments': return supportFields(d);
    case 'canadaWorkersBenefit': return workerFields(d);
    case 'partnerTransfers': return transferFields(d);
    case 'partner': return partnerFields(d);
    case 'dependentChildren': return childFields(d);
    case 'benefits': return benefitFields(d);
  }
}

export function claimSignature(d: Draft, id: Claim) {
  if (id === 'canadaWorkersBenefit') return JSON.stringify(workerFields(d).filter(c=>c.optional || c.path.endsWith('.confirm'))
    .map(c=>[c,c.optional && d.values[c.path]]));
  if (id === 'partner') return JSON.stringify([d.values['partner.rdspIncome'],d.values['partner.rdspRepayment'],partnerFields(d).filter(c=>c.optional || c.path==='partner.confirm')]);
  return JSON.stringify([id === 'donations' ? payrollGifts(d) : id === 'tuition' && d.values['questions.livedOutsideSaskatchewanAtEndOf2024'],
    claimFields(d, id).map(c => [c, c.path.endsWith('.confirm') || c.derived ? null : d.values[c.path]])]);
}

// Work on a temporary copy. Optional amounts become no claim only after
// a review of these exact controls. Hidden elections never carry an amount.
export function projectClaims(d: Draft) {
  const v = d.values;
  for (const id of d.selected) if (isClaim(id)) {
    if (id==='otherDependants' || id==='dependentChildren') projectDependants(d,id);
    if (id === 'dependentChildren' && coupled(d)) for (let i=0; i<(d.counts.dependentChildren ?? 0); i++) {
      const path = 'dependentChildren.'+i+'.claim';
      const claim = childChoice(d,i);
      if (claim) v[path] = claim;
      else delete v[path];
    }
    if (id === 'childCare') projectCare(d);
    if (id === 'canadaWorkersBenefit') projectWorkers(d);
    if (id === 'canadaWorkersBenefit' || id === 'tuition' || id === 'donations' || id === 'partner' && v['partner.hasRdsp'] === 'true' || id === 'partnerTransfers' && v['partnerTransfers.claim'] === 'true') {
      const key = id + '.confirm';
      if (v[key] === claimSignature(d,id)) {
        v[key] = 'true';
        for (const c of claimFields(d,id)) {
          if (c.optional && !v[c.path] || id === 'partnerTransfers' && c.derived) v[c.path] = id === 'partner' || id === 'canadaWorkersBenefit' ? '' : '0';
          if (c.option) v[c.path] ??= 'false';
        }
      } else delete v[key];
    }
    if (id === 'tuition') {
      const outside = v['questions.livedOutsideSaskatchewanAtEndOf2024'];
      if (outside === 'true' || outside === 'false') v['tuition.livedInSaskatchewanAtEndOf2024'] = String(outside === 'false');
      for (const [key, action] of [['trainingCreditClaimed','claimTraining'], ['transferredOut','transfer']] as const)
        if (v['tuition.' + action] !== 'true') v['tuition.' + key] = '0';
    }
    if (id === 'partner' && v['partner.claimPartnerAmount'] === 'false') v['partner.meetsConditions'] = 'false';
    if (id === 'benefits' && v['benefits.hasChildren'] === 'false') v['benefits.ccb'] = 'skip';
  }
}
