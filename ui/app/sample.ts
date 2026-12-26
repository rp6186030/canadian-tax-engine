// Temporary test page only. Explicit answers from 04-middle, never defaults
// for a new person. A newly added question remains unanswered.
import { OTHER_BOX_QUESTION } from '../../engine/input/sections/t4';
import { answerNone, finish, newDraft, pages, type Form } from './answers';

export function sample() {
  const draft = newDraft();
  draft.selected = ['t4Slips'];
  draft.counts.t4Slips = 1;
  const slip = {
    box10: 'SK', box14: '140123.45', box16: '4034.10', box16A: '396.00', box18: '1077.48',
    box20: '', box22: '30000.00', box24: '140123.45', box26: '140123.45',
    'box28.cppQpp': 'false', 'box28.ei': 'false', 'box28.ppip': 'false',
    box44: '', box52: '', box55: '', hasOtherBoxesOrCodes: 'false',
  };
  draft.values = {
    birthYear: '1990', birthMonth: '6', maritalStatus: 'single', hasDependants: 'false',
    statusChangedIn2025: 'false', residentOfSaskatchewanAllYear: 'true', pickedAll: 'true',
  };
  for (const [box, value] of Object.entries(slip)) draft.values['t4Slips.0.' + box] = value;
  const form: Form = [{ path: 't4Slips' }, ...Object.keys(slip).map(key =>
    ({ path: 't4Slips.0.' + key, ...(key === 'hasOtherBoxesOrCodes' && { prompt: OTHER_BOX_QUESTION }) }))];
  answerNone(draft, [
    'bankruptcy', 'benefitsOutsideSlips', 'capitalGains', 'capitalGainsDeduction',
    'capitalGainsSplitIncome', 'childAmountExceptions', 'childCareAbroad', 'childCareDisability',
    'childCareOvernight', 'childCareStudy', 'childInfirmity', 'childSupportPayable', 'cppBenefits',
    'cppDisabilityPension', 'cppPensionStarted', 'cpt20Election', 'cpt30ElectionOrRevocation',
    'cwbBox10Choice', 'cwbPartnerDied', 'cwbPartnerExemptIncome', 'diedIn2025', 'disabilityAmount',
    'dividendType', 'dividends', 'donations', 'employerPrpp', 'employmentExpenses',
    'employmentIncomeNotOnT4', 'excessRrspContributions', 'explorationExpenses',
    'familyDividendTransfers', 'familyTransferInterest', 'farmersFuelCharge', 'fhsaActivity',
    'foreignIncomeTax', 'foreignPropertyReporting', 'gstHstRebate', 'hbpLlpRepaymentDetails',
    'hbpOrLlpActivity', 'indianActExemptIncome', 'interestFromPrivateDebtor', 'investmentTaxCredit',
    'journalismLabour', 'labourSponsoredFunds', 'limitedPartnership',
    'livedOutsideSaskatchewanAtEndOf2024', 'lossesOfOtherYears', 'medicalExpensesForOthers',
    'minimumTaxExceptions', 'minorT5Dividends', 'oldAgeSecurity', 'otherDeductions',
    'otherFederalCredits', 'otherIncome', 'otherInvestmentIncome', 'otherLine10400Income',
    'otherPersonSplitIncome', 'partXii2Credit', 'partnerApart', 'partnerInfirmity',
    'partnerInvestments', 'partnerMedicalAdjustments', 'partnerNonResident',
    'partnerPlanContributions', 'partnerReceipts', 'partnerSocialAssistance',
    'partnerTransferChildren', 'partnerTransferProvince', 'pensionContributionsNotInBox20',
    'pensionIncome', 'rdspIncome', 'relatedBusinessDividends', 'rentalExceptions', 'rrifExceptions',
    'rrspContributionsBeforeWithdrawal', 'rrspTransfer', 'rrspWithdrawals', 'saskatchewanCredits',
    'scholarships', 'securityOptions', 'selfEmployment', 'sharedCustodyDisagreement',
    'sharedDividends', 'skGraduateRetention', 'skMineralExploration', 'specialTaxes', 'splitIncome',
    'splitIncomeReserve', 'spousalPlanIncome', 'supportPaid', 'supportReceived',
    'tuitionEligibilityUncertain', 'tuitionTransferredToYou', 'universalChildCareBenefit',
    'wageLossReplacement',
  ]);
  for (const page of pages(draft)) finish(draft, page, form);
  return { draft, form };
}
