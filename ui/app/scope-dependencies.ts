import { DIVIDEND_BOXES, INTEREST_BOXES } from '../../engine/input/sections/t5';
import type { QuestionId } from '../../engine/input/scope';

// Answer sources, independent of what makes a question visible. A list
// includes adding, removing and selecting rows. Only named boxes count.
// Revisit with each new form: rental exceptions need separately reported
// home and farm sales. Capital gains need T1212 and business investment
// losses. Farm depreciation can affect the gains deduction. T4 box 88 is
// included below and still stops until exempt self-employment is supported.
// Add partner age, UCCB and residence if collected. T778 needs both comparison
// incomes and the age of each child with a disability. Revisit FHSA opening
// dates and ownership, pension exception boxes and partnership allocations.
// CRA tuition folio S1-F2-C2, paragraph 2.7. See the live Canadian fees prompt.
export const occupationalYear = 2025 - 16;
const nothing: string[] = [];
export function boxes(topic: string, ...keys: string[]) {
  return [topic+'.selected',topic+'.count',...keys.map(k=>topic+'.*.'+(/^\d/.test(k) ? 'box' : '')+k)];
}
const t4 = (...keys:string[]) => boxes('t4Slips',...keys);
const t5 = (...keys:string[]) => boxes('t5Slips',...keys);
const t3 = (...keys:string[]) => boxes('t3Slips',...keys);
const partnership = (...keys:string[]) => boxes('t5013Slips',...keys);
const relationship = ['maritalStatus','statusChangedIn2025','partner.selected'];
const t4a = (...keys:string[]) => boxes('t4aSlips',...keys);
const rif = (...keys:string[]) => boxes('t4rifSlips',...keys);
const rsp = (...keys:string[]) => boxes('t4rspSlips',...keys);
export const pensions = [...t4a('016','018','024'),...rif('16','22','24'),...rsp('16')];
export const cppWork = [...t4('14','16','16A','26','28.cppQpp'),'t4aP.selected','t4aP.box14','t4aP.box16'];
export const businessEarnings = ['selfEmployment.selected','selfEmployment.sales','selfEmployment.otherIncome',
  'selfEmployment.goodsSold.*','selfEmployment.expenses.*','selfEmployment.homeOffice.*',
  'farming.selected','farming.income.*','farming.expenses.*','farming.inventory.*','farming.homeOffice.*',
  'farming.method','farming.lossType','farming.t4aReportedEarlier','businessVehicle.*','businessCca.*','farmCca.*'];
const work = [...t4('14','26'),'otherEmploymentIncome.*','selfEmployment.*','farming.*'];
const plans = ['rrsp.selected','rrsp.unusedContributions','rrsp.contributionsMar4ToDec31of2025','rrsp.contributionsJan1ToMar2of2026'];
const fees = ['tuition.selected','tuition.canadianFees','tuition.foreignFees'];
const receipts = ['donations.*',...t4('46')];
const t5Dividends = t5(...DIVIDEND_BOXES);
const dividends = [...t5Dividends,...t3('23','32','39','49','50','51'),'dividendsWithoutSlip.*'];
const interest = [...t5(...INTEREST_BOXES),...t3('25','26'),'otherInterest.*'];
const joint = [...t3('18','joint'),...t5('23','joint'),'jointInvestmentConditions','otherInterest.joint','dividendsWithoutSlip.joint'];
const gains = [...t3('21','foreignCapitalGains'),...t5('18'),...partnership('151'),'capitalGains.*'];
const investments = [...interest,...dividends,...joint,...gains,'t5013Slips.*'];
const foreignPayments = boxes('foreignPensions','country','kind','amount','taxPaid','meetsConditions');
const treaty = [...foreignPayments,...boxes('foreignPensions','exemptAmount','longTerm','sourceExempt','eligibleTax','taxConditions')];
const foreign = [...t3('25','34','foreignCapitalGains','foreignCountry','treatyExempt'),
  ...t5('15','16','foreignCountry','treatyExempt'),'foreignIncome.*',...treaty,...partnership('foreign.*')];
const others = ['otherDependants.selected','otherDependants.count'];
const children = ['children','dependentChildren.selected','dependentChildren.count','dependentChildren.claimant',
  'dependentChildren.*.claim','dependentChildren.*.included','dependentChildren.*.disabilityClaim','dependentChildren.*.transferClaim','dependentChildren.*.disability.caregiverAmount'];
const cwb = ['canadaWorkersBenefit.claimBasic','canadaWorkersBenefit.claimDisabilitySupplement',
  'canadaWorkersBenefit.selected','canadaWorkersBenefit.partner.isEligibleSpouse',...relationship];
const options = [...t4('38','39','41','86','90','91','92'),'deferredSecurityOptions.*'];
const transfer = [...relationship,'partnerTransfers.selected','partnerTransfers.claim'];
const care = ['childCare.selected','childCare.expenses','childCare.hasOther','dependentChildren.selected',
  'dependentChildren.count','dependentChildren.*.careGroup'];
// Recheck income comparisons on the inputs that can change the two
// returns. A tax-withheld box or report code never changes that comparison.
// CPP disability months affect deductions through Schedule 8. Compare the
// calculated figures before retiring a family answer.
export const incomes = ['rdspRepayment.selected','rdspRepayment.hasIncome','rdspRepayment.repaid','rdspRepayment.amount',
  'disabilitySupports.selected','disabilitySupports.paid','disabilitySupports.reimbursed',
  'disabilitySupports.schoolWeeks','partner.netIncome','supportPayments.selected','supportPayments.direction',
  'supportPayments.received.total','supportPayments.received.childSupport','supportPayments.paid.total','supportPayments.paid.childSupport', ...work,...interest,...dividends,...gains,
  ...t4('16','16A','20','26','28.cppQpp','44','66','67','77','87'),
  ...boxes('t5007Slips','10','11'),'investmentExpenses.selected','investmentExpenses.carryingCharges',
  'investmentExpenses.interestExpenses','investmentExpenses.otherExpenses',
  't4aOas.selected','t4aOas.box18','t4aOas.box20','t4aOas.box21','t4aP.selected','t4aP.box20',
  ...t4a('016','018','024','028','042','105','130','131'),...rif('16','22'),...rsp('16','22','26','28'),
  ...boxes('foreignPensions','amount'),'scholarships.*','cppElection.*',
  ...boxes('t4eSlips','7','14','15','17','20','33','37'),...plans,
  'rrsp.deductionLimit','rrsp.amountToDeduct','deduction'];
// C1 asks directly about the partner’s age-71 limit and UCCB in Last checks.
// No separate partner birth date or UCCB amount is stored. The July 2026
// child list does not supply 2025 age, eligibility, custody or death dates.
export const scopeSources: Record<QuestionId, readonly string[]> = {
  selfEmployment:['selfEmployment.*','farming.*','farmCca.*','businessCca.*','farmLandSales.*','rentalIncome.*','homeSales.*',...t4a('020','028','048')], // Business count, unreported work, disposals and CCA
  employmentIncomeNotOnT4:t4('14','87'), // Missing wages or taxable volunteer pay
  wageLossReplacement:[...t4('14'),'wageLossReplacement.*'], // Plan payments inside and outside T4 pay
  otherLine10400Income:[...t4('14','30','40'),'otherEmploymentIncome.*'], // Separately reported employment amounts
  oldAgeSecurity:['t4aOas.selected','t4aOas.box18','t4aOas.box20','t4aOas.box21','t4aOas.box22','t4aOas.box23'], // Missing pension or supplement entries
  cppBenefits:['t4aP.selected',...['14','15','16','17','18','19','20','22'].map(k=>'t4aP.box'+k)], // Missing CPP amounts and exceptional benefits
  pensionIncome:[...pensions,...t4a('022','032','hasOtherBoxes'),...rif('28'),...rsp('30'),'pensionFromSpouseDeath',
    ...foreignPayments,'pensionSplit.*',...plans], // Pension sources and transfers
  rrifExceptions:rif('18','20','22','30','36'), // RRIF exception boxes and adjustment
  universalChildCareBenefit:nothing, // Receipt or repayment of RC62 is independent
  benefitsOutsideSlips:[...boxes('t4eSlips','14','15','17','20','33','37'),...boxes('t5007Slips','10','11','13'),...t4('77')], // Benefits missing from entered slips
  dividends:[...gains,'dividendsWithoutSlip.*'], // Capital gain dividends outside listed slips
  dividendType:[...t5Dividends,'dividendsWithoutSlip.*','foreignIncome.*'], // Issuer and dividend classification
  familyDividendTransfers:['birthYear',...relationship,...dividends,...joint], // Family-funded dividends outside joint review
  relatedBusinessDividends:dividends, // Business behind the dividends
  sharedDividends:[...investments,...t3('34','42'),...t5('16'),...options], // Every joint box, including costs, tax and option shares
  minorT5Dividends:['birthYear',...t5('13','14')], // Minor and dividends in interest or other income
  otherInvestmentIncome:[...investments,...foreign], // Missing or previously reported investment income
  interestFromPrivateDebtor:['birthYear',...t5(...INTEREST_BOXES),...t5Dividends,'otherInterest.*','dividendsWithoutSlip.*'], // Private debtor rule changes at 18
  familyTransferInterest:['birthYear',...interest.filter(key=>key !== 'otherInterest.*'),'otherInterest.selected','otherInterest.creditedNotReceived','otherInterest.noSlip',...joint], // Family interest attribution changes at 18
  limitedPartnership:['t5013Slips.*','limitedPartnershipLosses.*'], // Omitted partnership income or losses
  rdspIncome:[...t4a('131'),...rsp('28'),...rif('22'),'rdspRepayment.*'], // RDSP amounts and repayment
  rentalExceptions:['rentalIncome.*','t5013Slips.*',...relationship], // Rentals, ownership and partnership reporting
  capitalGains:[...gains,'homeSales.*','rentalIncome.*','farmLandSales.*','farmCca.*','businessCca.*','netCapitalLosses.*','nonCapitalLosses.*'], // Gains and exceptions to separate reporting
  capitalGainsSplitIncome:['birthYear',...gains], // Age at 18 changes private gain test
  supportReceived:['supportPayments.direction','supportPayments.received.*','supportPayments.selected'], // Taxability of received support
  rrspWithdrawals:[...rsp('16','22','26','28'),'rrspRepayments.*'], // Missing withdrawals or repayment shortfalls
  scholarships:[...boxes('t4aSlips','105'),'scholarships.*','tuition.disabilityOrImpairment','tuition.monthsPartTime','tuition.monthsFullTime','tuition.selected'], // Awards and student status
  otherIncome:[...t4('66','67'),...t3('26'),...t4a('028','040','106','hasOtherBoxes'),'t4aP.box18','t4aP.selected','supportPayments.direction','supportPayments.received.*','agriInvest.*'], // Other income excludes amounts already entered
  indianActExemptIncome:[...t4('69','71','88'),...t4a('144','146','148','195','hasOtherBoxes')], // Exempt income on the slip
  rrspContributionsBeforeWithdrawal:[...plans,'rrspRepayments.*',...boxes('t4rspSlips','25','27')], // Contributions before HBP or LLP withdrawals
  hbpOrLlpActivity:['rrspRepayments.*',...boxes('t4rspSlips','25','27')], // Withdrawals and repayment activity
  hbpLlpRepaymentDetails:['rrspRepayments.*',...plans], // Repayment requirements and designations
  rrspTransfer:[...plans,...pensions,...foreignPayments,...rsp('22','26','28'),...t4('66','67'),'rrsp.deductionLimit','rrsp.amountToDeduct','deduction'], // Transfers including retiring allowances
  employerPrpp:nothing, // Employer PRPP contribution is separate
  fhsaActivity:['fhsa.*','t4fhsaSlips.*'], // FHSA slips, deductions and transfers
  pensionContributionsNotInBox20:[...t4('20'),...t4a('032','hasOtherBoxes')], // Pension contributions outside box 20
  childCareOvernight:care, // Boarding and overnight care expenses
  childCareDisability:[...care,'childCare.childrenWithDisability'], // Age and disability group on T778
  childCareAbroad:[...care,'residentOfSaskatchewanAllYear','province'], // Residence during the care year
  childCareStudy:[...care,...incomes,'comparison.T778',...relationship,'childCare.sameIncome','childCare.exceptions','childCare.otherPerson.*','tuition.selected','tuition.monthsFullTime','tuition.monthsPartTime'], // Study and other supporting person
  supportPaid:['supportPayments.direction','supportPayments.selected','supportPayments.paid.*'], // Nature of deductible support
  explorationExpenses:nothing, // Separate exploration expense claim
  employmentExpenses:[...t4('42','77'),'employmentExpenses.*'], // Expenses and allowances
  securityOptions:options, // Option benefits, deductions and dispositions
  lossesOfOtherYears:['nonCapitalLosses.*','netCapitalLosses.*','businessInvestmentLoss.*'], // Earlier losses claimed
  capitalGainsDeduction:[...gains,'farmLandSales.*','capitalGainsDeduction.*'], // Gain type and deduction sought
  otherDeductions:['rdspRepayment.*','t4aOas.box20','t4aOas.selected',...rsp('22','28'),...rif('22'),...boxes('foreignPensions','country','amount','kind','exemptAmount','longTerm')], // Exceptions on lines 23200 and 25600
  cwbPartnerDied:cwb, // Schedule 6 and partner status
  cwbPartnerExemptIncome:[...cwb,'canadaWorkersBenefit.partner.workingIncome','canadaWorkersBenefit.includeExemptIncome'], // Exempt pay for an eligible partner
  cwbBox10Choice:[...cwb,'canadaWorkersBenefit.partner.workingIncome','canadaWorkersBenefit.advancedBasic','canadaWorkersBenefit.partner.advancedBasic'], // Basic claimant and both RC210 slips
  disabilityAmount:[...children,...others,'otherDependants.*.adultClaim','otherDependants.*.transferClaim','otherDependants.*.care.transfer.*','hasDependants'], // Disability transfer and selected dependants
  tuitionTransferredToYou:[...others,'otherDependants.*.tuitionClaim','otherDependants.*.tuitionTransferred','hasDependants'], // Signed designation from a dependant
  medicalExpensesForOthers:['medicalExpenses.selected','medicalExpenses.expenses','medicalExpenses.forOthers',...others,'otherDependants.*.medicalClaim','otherDependants.*.medicalExpenses','otherDependants.*.line109'], // Which expenses belong on line 33199
  donations:receipts, // Gifts including T4 box 46
  splitIncome:[...investments,'birthYear'], // Investment sources subject to T1206
  splitIncomeReserve:nothing, // Prior-year reserve is fixed
  minimumTaxExceptions:[...receipts,'minimumTaxCarryover.*','selfEmployment.*','farming.*','rentalIncome.*','capitalGains.*','foreignIncome.*'], // T691 exceptions including gifts and property
  foreignIncomeTax:foreign, // Foreign source, tax paid and treaty treatment
  investmentTaxCredit:[...t3('40','41','43'),'investmentTaxCredit.*'], // Credits claimed or repaid
  labourSponsoredFunds:nothing, // Separate venture capital decision
  excessRrspContributions:[...plans,'rrsp.deductionLimit',...relationship], // Contributions against limit for either partner
  specialTaxes:t4a('040','hasOtherBoxes'), // Accumulated income payments
  partXii2Credit:[...t3('38'),...partnership('209')], // T3 or T5013 trust credit
  gstHstRebate:[...t4('44','77'),'employmentExpenses.*','otherDues.*','employeeGstRebate.*','t5013Slips.selected'], // GST370 expense and dues sources
  journalismLabour:partnership('236'), // Partnership credit box
  farmersFuelCharge:['farming.selected'], // Farm claim
  otherFederalCredits:nothing, // Other federal items outside the listed claims
  skMineralExploration:nothing, // Separate mineral exploration decision
  skGraduateRetention:nothing, // Separate graduate retention claim
  saskatchewanCredits:['children','dependentChildren.selected','dependentChildren.count'], // SK479 exception when children are listed
  livedOutsideSaskatchewanAtEndOf2024:nothing, // Historical residence supplied directly
  tuitionEligibilityUncertain:['birthYear',...fees], // Occupational course eligibility changes at 16
  foreignPropertyReporting:nothing, // Total cost of specified property independent of income
  cppPensionStarted:[...work,'t4aP.selected','t4aP.box14','t4aP.box20'], // Work plus retirement pension start
  cppDisabilityPension:[...work,'t4aP.selected','t4aP.box16','t4aP.box20'], // Work plus receipt of a disability pension, regardless of the month count
  cpt30ElectionOrRevocation:[...work,...cppWork,'cppElection.*','birthYear','birthMonth'], // CPP election months and work
  cpt20Election:[...work,...t4('16','16A','28.cppQpp')], // Additional CPP on work
  diedIn2025:nothing, // Death of claimant is a separate fact
  bankruptcy:nothing, // Bankruptcy is a separate fact
  partnerApart:relationship, // Relationship at year-end
  partnerNonResident:relationship, // Which partner lived abroad
  partnerInfirmity:[...relationship,'partner.caregiver','partner.claimPartnerAmount'], // Competing partner caregiver claims
  partnerTransferProvince:transfer, // Partner residence for the transfer
  otherPersonSplitIncome:['comparison.claims'], // Non-zero lines and the person for each claim
  partnerTransferChildren:[...transfer,...children,'partnerTransfers.federal.childCaregiver','partnerTransfers.use.childCaregiver'], // Same children on both caregiver claims
  partnerMedicalAdjustments:[...relationship,'partner.netIncome','partner.hasRdsp','partner.rdspIncome','partner.rdspRepayment'], // Missing partner UCCB or RDSP amounts
  partnerSocialAssistance:[...relationship,...boxes('t5007Slips','11','13')], // Couple and social assistance
  partnerPlanContributions:['birthYear',...relationship,...plans,'rrspRepayments.*'], // Schedule 7 plan owner and age 71 rule
  spousalPlanIncome:[...relationship,'spousalPlan.*',...rsp('22','24','26','36','spousal'),...rif('16','24','26','32','spousal'),...plans,'residentOfSaskatchewanAllYear'], // Spousal withdrawals and transfers
  partnerInvestments:[...relationship,...investments,'partner.claimPartnerAmount'], // Ownership and attribution between partners
  partnerReceipts:[...relationship,...receipts,'politicalContributions.*'], // Gifts and receipts on both returns
  childInfirmity:children, // Child aged 18 and claims chosen
  childSupportPayable:[...children,'supportPayments.direction','supportPayments.selected','supportPayments.paid.total','supportPayments.paid.childSupport'], // Support for the chosen eligible dependant
  sharedCustodyDisagreement:[...children,...cwb,'canadaWorkersBenefit.hasEligibleDependant'], // Dispute over tax or workers benefit claimant
  childAmountExceptions:['comparison.26000','dependentChildren.markedRemoved','dependentChildren.claimant',
    'dependentChildren.*.included','dependentChildren.*.claim','dependentChildren.selected'], // Both 26000s and the marked children
};
