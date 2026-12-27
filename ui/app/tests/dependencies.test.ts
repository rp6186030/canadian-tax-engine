import { expect, test } from 'vitest';
import { ids, pageFor, type Page } from '../answers';
import { confirmations, decisions } from '../claims';
import { fields, type Field } from '../fields';
import { invalidateAnswers, dependencies, beforeEdit, settleEdit, typeValue } from '../dependencies';
import { about, fresh, validEmployee, calculationDraft } from '../employee';
import { rrsp, slips, spec, isSlip } from '../slips';

test('each saved control outside the printed boxes has an explicit rule, even when independent', () => {
  const rules = new Map(Object.entries(dependencies));
  for (const path of [...about,...ids.map(id=>'questions.'+id), ...confirmations,...decisions,
    ...Object.keys(rrsp).map(key=>'rrsp.'+key), 'listReviewed','checked','first','last','deduction','studentLoanInterest',
    't4Slips.#.claim85','t4Slips.#.portion85','t5Slips.latest','t3Slips.latest','benefits.skippedQuestion',
    't5007Slips.latest','t5007Slips.#.box13','taxInstalments','investmentExpenses.meetsConditions',
    'otherInterest.joint','dividendsWithoutSlip.joint',
    't3Conditions','foreignIncomeConditions','foreignTaxConditions','jointInvestmentConditions',
    ...Object.keys(slips).flatMap(id=>isSlip(id) ? ['confirmed',spec(id).check,
      ...(spec(id).common.includes('joint') ? ['joint','treatyExempt'] : [])].map(k=>id+'.#.'+k) : [])])
    expect(rules.has(path),path).toBe(true);
});

test('changing each source clears its answer and reopens its page without deleting amounts or unrelated answers', () => {
  for (const [pattern,sources] of Object.entries(dependencies)) for (const source of sources) {
    if (pattern.startsWith('questions.')) continue;
    const s = fresh();
    s.draft.selected = ['t3Slips','t4Slips','t5Slips','t4eSlips'];
    for (const id of s.draft.selected) if (isSlip(id)) {
      s.slips[id].push('');
      s.draft.counts[id] = 1;
    }
    const d = s.draft;
    if (pattern.includes('#')) d.counts[pattern.split('.')[0]!] = 1;
    d.counts.otherDependants = d.counts['benefits.children'] = d.counts.dependentChildren = 1;
    const target = pattern.replace('#','0');
    const change = source.replace('#','0').replace('*.selected','t4Slips.selected')
      .replace(/\.\*\*$/,'.box14').replace(/\.\*$/,'.0.box14').replace('.*.', '.0.');
    const owner = target.split('.')[0]!;
    const page = target === 'listReviewed' ? 'pick' : target === 'checked' ? 'scope' : pageFor(target,d.selected) as Page;
    const slip = isSlip(owner) && target.endsWith('.confirmed') ? s.slips[owner] : undefined;
    if (slip) slip[0] = 'done';
    else if (target === 'listReviewed') s.list = 'done';
    else if (target === 'checked') s.checked = 'done';
    else {
      d.values[target] = 'true';
      d.ticks[target] = {sentence:true};
      d.subjects[target] = 'old';
    }
    d.finished[page] = 'done';
    d.values['medicalExpenses.expenses'] = '1800';
    d.values['questions.foreignPropertyReporting'] = 'false';
    invalidateAnswers(s,change);
    const message = change+' → '+target;
    const saved = slip ? slip[0] : target === 'listReviewed' ? s.list : target === 'checked' ? s.checked : d.values[target];
    expect(saved,message).toBeFalsy();
    expect(d.ticks[target],message).toBeUndefined();
    expect(d.subjects[target],message).toBeUndefined();
    expect(d.finished[page],message).toBeUndefined();
    expect(d.values['medicalExpenses.expenses']).toBe('1800');
    expect(d.values['questions.foreignPropertyReporting']).toBe('false');
  }
});

// Independent examples. An empty source list means no other answer changes
// this fact. Every row must survive the unrelated edits below.
const expected: Record<string,string[]> = {
  selfEmployment:['businessCca.classes.0.claim'],
  employmentIncomeNotOnT4:['t4Slips.0.box14','t4Slips.0.box87'],
  wageLossReplacement:['t4Slips.1.box14'],
  otherLine10400Income:['t4Slips.0.box30'],
  oldAgeSecurity:['t4aOas.box18','t4aOas.box23'],
  cppBenefits:['t4aP.box16'],
  pensionIncome:['foreignPensions.0.amount','t4rifSlips.0.box16','t4rspSlips.0.box16','t4aSlips.1.box018'],
  rrifExceptions:['t4rifSlips.0.box22'],
  universalChildCareBenefit:[],
  benefitsOutsideSlips:['t4eSlips.0.box14','t5007Slips.0.box11'],
  dividends:['t5Slips.0.box18','t3Slips.0.box21'],
  dividendType:['t5Slips.1.box24'],
  familyDividendTransfers:['t3Slips.0.box49','t5Slips.0.joint'],
  relatedBusinessDividends:['t5Slips.0.box10'],
  sharedDividends:['t3Slips.0.box42','t3Slips.0.box34','t5Slips.0.box16','t4Slips.1.box86','t5Slips.1.box30','t5Slips.0.joint','t3Slips.0.box18'],
  minorT5Dividends:['birthYear','t5Slips.0.box13','t5Slips.1.box14','t5Slips.count','t5Slips.selected'],
  otherInvestmentIncome:['t5Slips.1.box30','t3Slips.0.box26','t5Slips.0.box13'],
  interestFromPrivateDebtor:['t5Slips.1.box30','birthYear','t5Slips.0.box13','t5Slips.1.box14'],
  familyTransferInterest:['t5Slips.1.box30','birthYear','t5Slips.0.box13','t5Slips.1.joint'],
  limitedPartnership:['t5013Slips.count'],
  rdspIncome:['rdspRepayment.amount','rdspRepayment.hasIncome','t4aSlips.0.box131','t4rspSlips.1.box28','t4rifSlips.0.box22'],
  rentalExceptions:['rentalIncome.grossRents'],
  capitalGains:['t3Slips.0.box21','t5Slips.0.box18'],
  capitalGainsSplitIncome:['birthYear','t3Slips.0.foreignCapitalGains','t5Slips.0.box18'],
  supportReceived:['supportPayments.received.total','supportPayments.direction'],
  rrspWithdrawals:['t4rspSlips.0.box22','t4rspSlips.0.box16'],
  scholarships:['tuition.monthsFullTime','tuition.disabilityOrImpairment','t4aSlips.0.box105'],
  otherIncome:['t4Slips.0.box66','t3Slips.0.box26'],
  indianActExemptIncome:['t4Slips.0.box69','t4Slips.0.box71','t4Slips.1.box88'],
  rrspContributionsBeforeWithdrawal:['rrsp.contributionsJan1ToMar2of2026'],
  hbpOrLlpActivity:['rrspRepayments.hbpDesignated'],
  hbpLlpRepaymentDetails:['rrspRepayments.llpRequired'],
  rrspTransfer:['t4Slips.0.box66','rrsp.contributionsMar4ToDec31of2025'],
  employerPrpp:[],
  fhsaActivity:['fhsa.selected'],
  pensionContributionsNotInBox20:['t4Slips.0.box20'],
  childCareOvernight:['childCare.expenses'],
  childCareDisability:['childCare.childrenWithDisability','dependentChildren.1.careGroup'],
  childCareAbroad:['residentOfSaskatchewanAllYear'],
  childCareStudy:['disabilitySupports.schoolWeeks','rdspRepayment.amount','comparison.T778','t5007Slips.0.box10','t5007Slips.1.box11','investmentExpenses.carryingCharges','otherInterest.noSlip','dividendsWithoutSlip.eligible','t4aP.box20','t4aOas.box21','t4aSlips.0.box016','t4rifSlips.1.box16','t4rspSlips.0.box28','foreignPensions.0.amount','partner.netIncome','t4Slips.1.box14','t5Slips.1.box30','childCare.otherPerson.netIncome','childCare.sameIncome','childCare.otherPerson.situation.weeks','supportPayments.received.total','supportPayments.paid.childSupport'],
  supportPaid:['supportPayments.paid.total','supportPayments.direction'],
  explorationExpenses:[],
  employmentExpenses:['t4Slips.0.box77'],
  securityOptions:['t4Slips.0.box86','t4Slips.0.box39'],
  lossesOfOtherYears:['netCapitalLosses.claimed'],
  capitalGainsDeduction:['t3Slips.0.box21'],
  otherDeductions:['rdspRepayment.amount'],
  cwbPartnerDied:['statusChangedIn2025'],
  cwbPartnerExemptIncome:['canadaWorkersBenefit.partner.isEligibleSpouse','canadaWorkersBenefit.partner.workingIncome','canadaWorkersBenefit.includeExemptIncome'],
  cwbBox10Choice:['canadaWorkersBenefit.advancedBasic','canadaWorkersBenefit.partner.workingIncome','canadaWorkersBenefit.partner.advancedBasic','canadaWorkersBenefit.claimBasic'],
  disabilityAmount:['hasDependants','otherDependants.0.transferClaim','dependentChildren.0.transferClaim','otherDependants.0.care.transfer.line98'],
  tuitionTransferredToYou:['otherDependants.count','otherDependants.0.tuitionClaim','otherDependants.0.tuitionTransferred'],
  medicalExpensesForOthers:['medicalExpenses.expenses','medicalExpenses.forOthers','otherDependants.0.medicalClaim','otherDependants.1.line109'],
  donations:['t4Slips.1.box46','t4Slips.count','donations.charities'],
  splitIncome:['t5Slips.1.box30','t5Slips.0.box24'],
  splitIncomeReserve:[],
  minimumTaxExceptions:['t4Slips.0.box46','t4Slips.count','donations.ecologicalAndCultural'],
  foreignIncomeTax:['foreignPensions.0.eligibleTax','foreignPensions.1.sourceExempt','t3Slips.0.box25','t5Slips.1.foreignCountry'],
  investmentTaxCredit:['t3Slips.1.box43'],
  labourSponsoredFunds:[],
  excessRrspContributions:['rrsp.deductionLimit','rrsp.unusedContributions'],
  specialTaxes:['t4aSlips.0.box040'],
  partXii2Credit:['t3Slips.0.box38'],
  gstHstRebate:['t4Slips.1.box44','t4Slips.0.box77'],
  journalismLabour:['t5013Slips.0.box236'],
  farmersFuelCharge:['farming.selected'],
  otherFederalCredits:[],
  skMineralExploration:[],
  skGraduateRetention:[],
  saskatchewanCredits:['children','dependentChildren.selected','dependentChildren.count'],
  livedOutsideSaskatchewanAtEndOf2024:[],
  tuitionEligibilityUncertain:['birthYear','tuition.foreignFees','tuition.canadianFees'],
  foreignPropertyReporting:[],
  cppPensionStarted:['t4Slips.0.box14','t4aP.box14'],
  cppDisabilityPension:['t4Slips.1.box14','t4aP.box16'],
  cpt30ElectionOrRevocation:['t4aP.box16','t4Slips.0.box16A','birthMonth','t4Slips.0.box28.cppQpp'],
  cpt20Election:['t4Slips.0.box14'],
  diedIn2025:[],
  bankruptcy:[],
  partnerApart:['maritalStatus'],
  partnerNonResident:['partner.selected'],
  partnerInfirmity:['partner.caregiver'],
  partnerTransferProvince:['partnerTransfers.claim'],
  otherPersonSplitIncome:['comparison.claims'],
  partnerTransferChildren:['partnerTransfers.claim','partnerTransfers.use.childCaregiver','dependentChildren.claimant','dependentChildren.0.disabilityClaim','dependentChildren.0.claim','dependentChildren.count','partnerTransfers.federal.childCaregiver'],
  partnerMedicalAdjustments:['partner.hasRdsp','partner.netIncome','partner.rdspIncome','partner.rdspRepayment'],
  partnerSocialAssistance:['t5007Slips.0.box11'],
  partnerPlanContributions:['birthYear','rrsp.contributionsMar4ToDec31of2025','maritalStatus'],
  spousalPlanIncome:['t4rspSlips.0.box24','t4rspSlips.0.box26','t4rifSlips.1.box16'],
  partnerInvestments:['t5Slips.1.box30','t5Slips.0.box13'],
  partnerReceipts:['t4Slips.0.box46','donations.charities'],
  childInfirmity:['dependentChildren.0.claim','dependentChildren.0.disabilityClaim'],
  childSupportPayable:['dependentChildren.0.claim','supportPayments.paid.childSupport','supportPayments.direction'],
  sharedCustodyDisagreement:['dependentChildren.claimant','canadaWorkersBenefit.hasEligibleDependant','canadaWorkersBenefit.claimBasic'],
  childAmountExceptions:['comparison.26000','dependentChildren.1.included','dependentChildren.markedRemoved','dependentChildren.1.claim'],
};

test('the 95 independent examples clear only relevant answers, including both sides of combined topics', () => {
  expect(Object.keys(expected).sort()).toEqual([...ids].sort());
  for (const change of new Set(Object.values(expected).flat().concat('t4Slips.0.box22','t5Slips.0.box21','t3Slips.0.box16','first'))) {
    const s = fresh();
    s.chosen = ['t4Slips','t4aP','partner','partnerTransfers','dependentChildren','t5Slips','t3Slips'];
    const d = s.draft;
    for (const id of ids) d.values['questions.'+id] = 'false';
    d.finished.scope = 'reviewed';
    invalidateAnswers(s,change);
    const unaffected = ['t4Slips.0.box22','t5Slips.0.box21','t3Slips.0.box16','first'].includes(change);
    if (unaffected) expect(d.finished.scope,change).toBe('reviewed');
    const cleared = Object.keys(expected).filter(id => d.values['questions.'+id] === undefined);
    if (unaffected) expect(cleared).toEqual([]);
    for (const [id,sources] of Object.entries(expected)) {
      if (!unaffected && !sources.includes(change) && sources.length) continue;
      expect(d.values['questions.'+id],change+' → '+id).toBe(unaffected || !sources.length ? 'false' : undefined);
    }
  }
});

test('age boundaries, vanishing questions and precise medical, investment and tuition dependencies', () => {
  const s = fresh(), d = s.draft;
  s.chosen = ['t4Slips','t5Slips','rrsp','tuition','medicalExpenses'];
  const age = ['interestFromPrivateDebtor','familyTransferInterest','capitalGainsSplitIncome','minorT5Dividends'];
  const setYear = (year:string) => {
    const before = beforeEdit(s);
    d.values.birthYear = year;
    invalidateAnswers(s,'birthYear',false,before);
  };
  d.values.birthYear = '2006';
  for (const key of [...age,'partnerPlanContributions']) d.values['questions.'+key] = 'false';
  setYear('2007');
  for (const key of age) expect(d.values['questions.'+key]).toBe('false');
  setYear('2008');
  for (const key of age) expect(d.values['questions.'+key]).toBeUndefined();
  expect(d.values['questions.partnerPlanContributions']).toBe('false');
  setYear('1954');
  expect(d.values['questions.partnerPlanContributions']).toBeUndefined();
  d.values['t5Slips.0.box10'] = '200';
  d.values['questions.splitIncomeReserve'] = 'false';
  const before = beforeEdit(s);
  delete d.values['t5Slips.0.box10'];
  invalidateAnswers(s,'t5Slips.0.box10',false,before);
  expect(d.values['questions.splitIncomeReserve']).toBeUndefined();
  for (const key of ['foreignIncomeConditions','foreignTaxConditions','jointInvestmentConditions','t3Conditions']) d.ticks[key] = {seen:true};
  for (const change of ['t5Slips.0.box21','t3Slips.0.box16','t5Slips.latest','t3Slips.latest']) invalidateAnswers(s,change);
  expect(Object.keys(d.ticks)).toHaveLength(4);
  d.values['medicalExpenses.attendantOrFacilityCare'] = d.values['medicalExpenses.forOthers'] = 'false';
  d.values['medicalExpenses.wageLossPlanIncome'] = 'false';
  invalidateAnswers(s,'medicalExpenses.expenses');
  expect(d.values['medicalExpenses.attendantOrFacilityCare']).toBeUndefined();
  expect(d.values['medicalExpenses.forOthers']).toBeUndefined();
  expect(d.values['medicalExpenses.wageLossPlanIncome']).toBe('false');
  d.values['tuition.claimTraining'] = d.values['tuition.confirm'] = 'true';
  invalidateAnswers(s,'questions.livedOutsideSaskatchewanAtEndOf2024');
  expect(d.values['tuition.claimTraining']).toBe('true');
  expect(d.values['tuition.confirm']).toBeUndefined();
  invalidateAnswers(s,'residentOfSaskatchewanAllYear');
  expect(d.values['tuition.claimTraining']).toBeUndefined();
});

test('a final age edit keeps same-band answers and reopens only crossed boundaries', () => {
  const s = fresh();
  s.chosen = ['t5Slips','tuition','rrsp'];
  const v = s.draft.values;
  const fee = 'questions.tuitionEligibilityUncertain';
  const family = 'questions.familyTransferInterest';
  const privateDebt = 'questions.interestFromPrivateDebtor';
  const set = (text:string) => {
    const before = beforeEdit(s);
    v.birthYear = text;
    invalidateAnswers(s,'birthYear',false,before);
  };
  Object.assign(v,{birthYear:'2008',[fee]:'false',[family]:'false',[privateDebt]:'false',
    'tuition.canadianFees':'4500','tuition.confirm':'checked'});
  for (const partial of ['','2','20','200','2035']) {
    set(partial);
    expect(v[fee]).toBe('false');
    expect(v[family]).toBe('false');
    expect(v['tuition.confirm']).toBe('checked');
  }
  set('2009');
  expect(v[fee]).toBe('false');
  expect(v[privateDebt]).toBe('false');
  v['tuition.confirm']='reviewed';
  s.draft.finished.scope = 'done';
  for (const partial of ['','2','20','201','2010']) set(partial);
  expect(v[fee]).toBeUndefined();
  expect(v['tuition.confirm']).toBeUndefined();
  expect(v['tuition.canadianFees']).toBe('4500');
  expect(s.draft.finished.scope).toBeUndefined();
  expect(v[family]).toBe('false');
  expect(v[privateDebt]).toBe('false');
  v[fee]='false';
  for (const partial of ['','2','20','200','2009']) set(partial);
  expect(v[fee]).toBeUndefined();
  expect(v[family]).toBe('false');
  set('2007');
  expect(v[family]).toBeUndefined();
  expect(v[privateDebt]).toBeUndefined();
});

test('linked-note interest revisits a minor’s answers while report code and withholding edits keep them', () => {
  const s = fresh();
  s.chosen = ['t5Slips','t4Slips'];
  const v = s.draft.values;
  v.birthYear = '2010';
  v['t5Slips.0.box13'] = '16000';
  const affected = ['familyTransferInterest','interestFromPrivateDebtor','sharedDividends','otherInvestmentIncome','splitIncome'];
  for (const k of [...affected,'minorT5Dividends','foreignPropertyReporting']) v['questions.'+k] = 'false';
  for (const path of ['t5Slips.0.box21','t4Slips.0.box22','first']) {
    invalidateAnswers(s,path,false,beforeEdit(s));
    for (const k of affected) expect(v['questions.'+k]).toBe('false');
  }
  const previous = beforeEdit(s);
  v['t5Slips.0.box30']='5000';
  invalidateAnswers(s,'t5Slips.0.box30',false,previous);
  for (const k of affected) expect(v['questions.'+k]).toBeUndefined();
  expect(v['questions.minorT5Dividends']).toBe('false');
  expect(v['questions.foreignPropertyReporting']).toBe('false');
});

test('CPP and the T4A plan question compare complete years on both sides of the age limits', () => {
  const s = fresh(), v = s.draft.values;
  s.chosen = ['t4Slips','t4aP','t4aSlips'];
  s.draft.counts.t4aSlips = 1;
  const status = 'cppElection.status', month = 'cppElection.month', plan = 't4aSlips.0.box018Plan';
  const edit = (year:string) => {
    const before = beforeEdit(s);
    v.birthYear = year;
    invalidateAnswers(s,'birthYear',false,before);
  };
  Object.assign(v,{birthYear:'1959',[status]:'electedIn2025',[month]:'6',[plan]:'yes'});
  for (const year of ['195','','1','19','195','1956']) {
    edit(year);
    expect([v[status],v[month],v[plan]]).toEqual(['electedIn2025','6','yes']);
  }
  for (const year of ['1955','1954','1960','1961']) {
    v[status] = 'electedIn2025';
    v[month] = '6';
    edit(year);
    expect([v[status],v[month]]).toEqual([undefined,undefined]);
    expect(v[plan]).toBe(year === '1961' ? undefined : 'yes');
  }
});

test('a positive withholding correction reopens the copied boxes only', () => {
  const s = fresh(), v = s.draft.values;
  s.chosen = ['t4aSlips','t4aOas','t4aP'];
  s.draft.counts.t4aSlips = 1;
  for (const [at,box,ask] of [['t4aSlips.0.','box022','pensionIncome'],['t4aOas.','box23','oldAgeSecurity'],['t4aP.','box22','cppBenefits']] as const) {
    const owner = at.split('.')[0]!;
    const keep = [owner+'.marked',owner+'.latest','pensionFromSpouseDeath','questions.'+ask];
    for (const key of keep) v[key] = 'saved';
    v[at+box] = '15';
    v[at+'reviewed'] = 'saved';
    const before = beforeEdit(s);
    v[at+box] = '157';
    invalidateAnswers(s,at+box,false,before);
    expect(v[at+'reviewed']).toBeUndefined();
    for (const key of keep) expect(v[key],key).toBe('saved');
    const removed = beforeEdit(s);
    v[at+box] = '';
    invalidateAnswers(s,at+box,false,removed);
    expect(v['questions.'+ask]).toBeUndefined();
  }
});

test('changing disability months reopens the copy check and leaves other answers for the calculated comparison', () => {
  const s = fresh(), d = s.draft, v = d.values;
  s.chosen = ['t4Slips','t4aP','partner','dependentChildren','childCare','canadaWorkersBenefit'];
  Object.assign(v,{'t4aP.box16':'4200','t4aP.box21':'4','t4aP.reviewed':'copied',
    'questions.cppBenefits':'false','questions.cppDisabilityPension':'true','childCare.exceptions':'false',
    'questions.childAmountExceptions':'false','questions.otherPersonSplitIncome':'false'});
  d.ticks['childCare.meetsConditions'] = { reviewed: true };
  d.ticks['canadaWorkersBenefit.meetsConditions'] = { reviewed: true };
  const before = beforeEdit(s);
  v['t4aP.box21'] = '6';
  expect([...invalidateAnswers(s,'t4aP.box21',false,before)]).toEqual(['t4aP.reviewed']);
  expect(v['t4aP.box16']).toBe('4200');
  expect(v['questions.cppDisabilityPension']).toBe('true');

  for (const path of ['t4Slips.0.box14','selfEmployment.sales','farming.income.grain']) {
    d.ticks['childCare.meetsConditions'] = { reviewed: true };
    d.ticks['canadaWorkersBenefit.meetsConditions'] = { reviewed: true };
    invalidateAnswers(s,path);
    expect(d.ticks['childCare.meetsConditions'],path).toBeUndefined();
    expect(d.ticks['canadaWorkersBenefit.meetsConditions'],path).toBeUndefined();
  }
});

test('LLP statements span only slips with LLP withdrawals, including a removed copy', () => {
  const s = fresh(), d = s.draft, v = d.values;
  s.chosen = ['t4rspSlips'];
  d.counts.t4rspSlips = 3;
  const key = (i:number) => 't4rspSlips.'+i+'.meetsConditions';
  for (let i=0;i<3;i++) v[key(i)] = 'true';
  v['t4rspSlips.0.box27'] = '15000';
  v['t4rspSlips.1.box25'] = '6000';
  const before = beforeEdit(s);
  v['t4rspSlips.2.box25'] = '20';
  invalidateAnswers(s,'t4rspSlips.2.box25',false,before);
  expect([v[key(0)],v[key(1)],v[key(2)]]).toEqual(['true',undefined,undefined]);
  v[key(1)] = 'true';
  const removed = beforeEdit(s);
  delete v['t4rspSlips.2.box25'];
  d.counts.t4rspSlips = 2;
  invalidateAnswers(s,'t4rspSlips.count',false,removed);
  expect([v[key(0)],v[key(1)]]).toEqual(['true',undefined]);
});

test('an investment treaty answer on the pension page leaves the original slip reviewed', () => {
  for (const id of ['t3Slips','t5Slips'] as const) {
    const s = fresh(), d = s.draft;
    s.chosen = d.selected = [id,'foreignPensions'];
    d.counts[id] = 1;
    s.slips[id] = ['confirmed'];
    d.finished[id] = 'done';
    d.values[id+'.latest'] = 'checked';
    invalidateAnswers(s,id+'.0.treatyExempt');
    expect(d.finished[id]).toBe('done');
    expect(s.slips[id][0]).toBe('confirmed');
    expect(d.values[id+'.latest']).toBe('checked');
  }
});

test('backspace and restore on every money, date and count path preserves the whole draft', () => {
  const visit = (path:string, field:Field) => {
    if (typeof field !== 'string') {
      if ('repeat' in field) visit(path+'.0',field.repeat);
      else for (const [key,value] of Object.entries(field)) visit(path+'.'+key,value);
    } else if (field === 'money' || field === 'number' || field === 'percent') {
      const s = fresh();
      const value = field === 'money' ? '514.20' : path.endsWith('Year') ? '1959' : '12';
      s.draft.values[path] = value;
      s.draft.values.pensionFromSpouseDeath = 'false';
      s.draft.ticks.jointInvestmentConditions = {share:true};
      s.draft.finished[pageFor(path,[]) as Page] = 'done';
      const before = structuredClone(s);
      typeValue(s,path,value.slice(0,-1));
      expect(calculationDraft(s)).toBeUndefined();
      typeValue(s,path,value);
      expect(settleEdit(s).size,path).toBe(0);
      expect(s,path).toStrictEqual(before);
    }
  };
  for (const [key,value] of Object.entries(fields)) visit(key,value);
  visit('t4Slips.0.portion85','money');
});

test('a saved edit is compared with its initial amount before the next estimate', () => {
  const s = fresh(), key = 't4aSlips.0.box018', plan = key+'Plan';
  s.draft.counts.t4aSlips = 1;
  s.chosen = s.draft.selected = ['t4aSlips'];
  Object.assign(s.draft.values,{[key]:'1514.20',[plan]:'yes',pensionFromSpouseDeath:'false'});
  typeValue(s,key,'1,514.2');
  expect(settleEdit(s).size).toBe(0);
  typeValue(s,key,'1514.21');
  const resumed = JSON.parse(JSON.stringify(s));
  expect(validEmployee(resumed)).toBe(true);
  expect(resumed.draft.values[plan]).toBe('yes');
  expect(calculationDraft(resumed)).toBeUndefined();
  settleEdit(resumed);
  expect(resumed.draft.values[key]).toBe('1514.21');
  expect(resumed.draft.values[plan]).toBeUndefined();
  expect(resumed.draft.values.pensionFromSpouseDeath).toBeUndefined();
});

test('Schedule 6 reopens for a completed change across age 19, not partial years or an RC210 correction',()=>{
  const s=fresh(), d=s.draft;
  const conditions='canadaWorkersBenefit.meetsConditions';
  d.values.birthYear='2005';
  d.values['canadaWorkersBenefit.advancedBasic']='340';
  d.ticks[conditions]={statement:true};
  d.finished.canadaWorkersBenefit='done';
  const edit=(year:string)=>{
    const before=beforeEdit(s);
    d.values.birthYear=year;
    invalidateAnswers(s,'birthYear',false,before);
  };
  for (const year of ['','2','20','200','2006','2','20','200']) edit(year);
  expect(d.ticks[conditions]).toBeDefined();
  expect(d.finished.canadaWorkersBenefit).toBeDefined();
  edit('2007');
  expect(d.ticks[conditions]).toBeUndefined();
  expect(d.finished.canadaWorkersBenefit).toBeUndefined();
  expect(d.values['canadaWorkersBenefit.advancedBasic']).toBe('340');
  d.ticks[conditions]={statement:true};
  invalidateAnswers(s,'canadaWorkersBenefit.advancedBasic');
  expect(d.ticks[conditions]).toBeDefined();
});
