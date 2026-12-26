// Lines worked out by their own file, by printed form and line, such as 'T1 33200' or 'SK428 73'.
// Each calculation runs when its form reaches that line, so earlier lines are ready to read.
import { carryover40427 } from './federal/minimum-tax-return';
import { skAdditionalTax, skCarryover } from './saskatchewan/minimum-tax';
import { caregiver30425 } from './federal/infirm-adults';
import { adultAmount } from './federal/adult-dependants';
import { transferredTuition } from './federal/other-dependants';
import { childCaregiver, disabilityTransfer } from './federal/child-disability';
import { disabilitySupportsDeduction } from './federal/disability-supports';
import { childCareDeduction } from './federal/child-care';
import { federalDependant, skDependant, skChildren } from './federal/children';
import { pensionCredit, splitDeduction, splitIncome, taxDeducted } from './federal/pension-split';
import { foreignPensionDeduction } from './federal/foreign-pension';
import { pensionIncome, skPensionCredit } from './federal/pensions';
import { federalPartnerTransfer, skPartnerTransfer } from './federal/partner-transfers';
import { federalPartner, skPartner } from './federal/partner';
import { federalAge, skAge, skSenior } from './federal/age';
import { cppBenefits, supplements, socialRepayment, otherPaymentsDeduction } from './federal/seniors';
import { eiBenefits } from './federal/ei-social-benefits';
import { federalMedicalExpenses, refundableMedicalSupplement } from './federal/medical';
import { hbpLlpIncome } from './federal/hbp-llp';
import { skMedicalExpenses } from './saskatchewan/medical';
import { multigenerationalCredit } from './federal/multigenerational';
import { federalTuitionAmount, studentLoanInterestAmount, canadaTrainingCredit } from './federal/tuition';
import { saskatchewanTuitionAmount, skStudentLoanInterestAmount } from './saskatchewan/tuition';
import type { AddedLines } from './draft';
import { allowableBusinessInvestmentLoss } from './federal/business-investment-loss';
import { farmLandDeduction } from './federal/capital-gains-deduction';
import { taxableCapitalGains } from './federal/capital-gains';
import { supportPayments } from './federal/support-payments';
import { exemptPay, planContributions } from './federal/t4-amounts';
import { employmentIncome, securityOptionsDeduction } from './federal/security-options';
import { northernDeduction } from './federal/northern-residents';
import { nonCapitalLosses, otherYearLosses } from './federal/other-year-losses';
import { dividendIncome, federalDividendCredit } from './federal/dividends';
import { federalDonations } from './federal/donations';
import { federalDisabilityAmount } from './federal/disability';
import { advancedWorkersBenefit, workersBenefit } from './federal/workers-benefit';
import { employeeRebate } from './federal/employee-gst';
import { educatorSupplyCredit } from './federal/educator';
import { fhsaDeduction } from './federal/fhsa';
import { adoptionExpenses, federalHomeBuyersAmount, homeAccessibilityExpenses } from './federal/home-adoption';
import { instalmentsPaid } from './federal/instalments';
import { scholarshipIncome } from './federal/scholarships';
import { federalForeignCredit } from './federal/foreign-income';
import { saskatchewanForeignCredit } from './saskatchewan/foreign-income';
import { interestLine } from './federal/interest';
import { investmentExpenseDeduction } from './federal/investment-expenses';
import { employmentDeduction } from './federal/employment-expenses';
import { clergyDeduction } from './federal/clergy-residence';
import { movingDeduction } from './federal/moving';
import { annualDues } from './federal/other-dues';
import { farmingNet } from './federal/farming';
import { businessNet, partnershipNet } from './federal/self-employment';
import { selfCpp, skSelfCpp } from './federal/self-cpp';
import { rentalNet } from './federal/rental';
import { tipsIncome } from './federal/tips';
import { federalPoliticalCredit } from './federal/political';
import { firefighterAmount, searchAndRescueAmount } from './federal/volunteer';
import type { SupportedTaxInput } from './input/types';
import type { RateFiles } from './rate-file';
import { skFirstTimeHomeBuyersAmount } from './saskatchewan/home-buyers';
import { skFertilityCredit } from './saskatchewan/fertility';
import { skHomeRenovationExpenses } from './saskatchewan/home-renovation';
import { skDisabilityAmount } from './saskatchewan/disability';
import { saskatchewanPoliticalCredit } from './saskatchewan/political';
import { saskatchewanDividendCredit } from './saskatchewan/dividends';
import { saskatchewanDonations } from './saskatchewan/donations';
import { skFirefighterAmount, skMedicalResponderAmount, skSearchAndRescueAmount } from './saskatchewan/volunteer';

export type AddedLine = (input: SupportedTaxInput, rateFiles: RateFiles) => AddedLines[string];

export const ADDED_LINES: Readonly<Record<string, AddedLine>> = {
  'T1 10100': employmentIncome,
  'T1 10105': exemptPay,
  'T1 10130': planContributions,
  'T1 24900': securityOptionsDeduction,
  'T1 25600': foreignPensionDeduction,
  'T1 11500': pensionIncome('11500'),
  'T1 13000': pensionIncome('13000'),
  'T1 11600': splitIncome,
  'T1 21000': splitDeduction,
  'T1 43700': taxDeducted,
  'T1 31400': pensionCredit,
  'SK428 58360': skPensionCredit,
  'T1 30100': federalAge,
  'T1 30300': federalPartner,
  'T1 30400': federalDependant,
  'T1 30425': caregiver30425,
  'T1 30450': adultAmount('30450'),
  'SK428 58200': adultAmount('58200'),
  'SK428 58400': adultAmount('58400'),
  'T1 30500': childCaregiver,
  'T1 31800': disabilityTransfer('federal'),
  'SK428 58480': disabilityTransfer('saskatchewan'),
  'SK428 58160': skDependant,
  'SK428 58210': skChildren,
  'T1 32600': federalPartnerTransfer,
  'SK428 58640': skPartnerTransfer,
  'SK428 58120': skPartner,
  'SK428 58080': skAge,
  'SK428 58220': skSenior,
  'T1 10400': tipsIncome,
  'T1 11900': eiBenefits,
  'T1 11400': cppBenefits,
  'T1 14600': supplements,
  'T1 23500': socialRepayment,
  'T1 25000': otherPaymentsDeduction,
  'T1 21400': childCareDeduction,
  'T1 21500': disabilitySupportsDeduction(addedLinesFor),
  'T1 21900': movingDeduction,
  'T1 22900': employmentDeduction,
  'T1 23100': clergyDeduction,
  'T1 22100': investmentExpenseDeduction,
  'T1 21200': annualDues,
  'T1 20805': fhsaDeduction,
  'T1 13010': scholarshipIncome,
  'T1 12900': hbpLlpIncome,
  'T1 12600': rentalNet,
  'T1 13500': businessNet('business'),
  'T1 13700': businessNet('professional'),
  'T1 13900': businessNet('commission'),
  'T1 14100': farmingNet,
  'T1 22200': selfCpp('22200'),
  'T1 31000': selfCpp('31000'),
  'T1 42100': selfCpp('42100'),
  'SK428 58280': skSelfCpp,
  'T1 12700': taxableCapitalGains,
  'T1 21700': allowableBusinessInvestmentLoss,
  'T1 25200': nonCapitalLosses,
  'T1 12800': supportPayments('received'),
  'T1 22000': supportPayments('paid'),
  'T1 25300': otherYearLosses,
  'T1 25400': farmLandDeduction,
  'T1 25500': northernDeduction,
  'T1 33200': federalMedicalExpenses,
  'T1 45200': refundableMedicalSupplement,
  'SK428 58769': skMedicalExpenses,
  'T1 41500': advancedWorkersBenefit,
  'T1 45300': workersBenefit,
  'T1 45355': multigenerationalCredit,
  'T1 12000': dividendIncome,
  'T1 40425': federalDividendCredit,
  'SK428 61520': saskatchewanDividendCredit,
  'T1 34900': federalDonations,
  'SK428 58969': saskatchewanDonations,
  'T1 31900': studentLoanInterestAmount,
  'T1 32300': federalTuitionAmount,
  'T1 32400': transferredTuition,
  'T1 45350': canadaTrainingCredit,
  'SK428 58520': skStudentLoanInterestAmount,
  'SK428 58560': saskatchewanTuitionAmount,
  'T1 31220': firefighterAmount,
  'T1 31240': searchAndRescueAmount,
  'T1 31270': federalHomeBuyersAmount,
  'T1 31285': homeAccessibilityExpenses,
  'T1 31300': adoptionExpenses,
  'T1 31600': federalDisabilityAmount,
  'T1 45700': employeeRebate,
  'T1 46900': educatorSupplyCredit,
  'T1 47600': instalmentsPaid,
  'T1 47900': skFertilityCredit,
  'SK428 58315': skFirefighterAmount,
  'SK428 58316': skSearchAndRescueAmount,
  'SK428 58317': skMedicalResponderAmount,
  'SK428 58357': skFirstTimeHomeBuyersAmount,
  'SK428 58340': skHomeRenovationExpenses,
  'SK428 58440': skDisabilityAmount,
  'T1 12100': interestLine,
  'T1 12200': partnershipNet,
  'T1 40427': carryover40427,
  'SK428 61540': skCarryover,
  'SK428 68': skAdditionalTax,
  'T1 40500': federalForeignCredit,
  'SK428 70': saskatchewanForeignCredit,
  'T1 41000': federalPoliticalCredit,
  'SK428 73': saskatchewanPoliticalCredit,
};

export function addedLinesFor(input: SupportedTaxInput, rateFiles: RateFiles, registered = ADDED_LINES): AddedLines {
  return Object.fromEntries(Object.entries(registered).map(([name, line]) => [name, line(input, rateFiles)]));
}
