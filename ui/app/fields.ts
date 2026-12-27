import { familyDecision } from './family';
import { confirmations, decisions } from './claims';
// Raw entry paths accepted by this app. Parsed TaxInput also has computed fields
// (gain, index, lateT4a...) and different nesting for rental sales.
import { QUESTIONS } from '../../engine/input/scope';
import type { SectionId } from '../../engine/input/sections';
import { farmExpenses, incomeRows } from '../../engine/input/sections/farming';
import { allowable, nonAllowable, otherIncome, totalA, totalC } from '../../engine/input/sections/agriPrograms';

type Kind = 'money' | 'boolean' | 'stable' | 'number' | 'percent' | 'string';
export type Field = Kind | Group | { repeat: Field };
export interface Group { [key: string]: Field }
const repeat = (field: Field) => ({ repeat: field });
const boxes = (kind: Kind, names: string): Group =>
  Object.fromEntries(names.split(' ').map(name => [name, kind]));
const lines = (rows: readonly (readonly [string, string])[]) =>
  boxes('money', rows.map(([code]) => code).join(' '));

const sections = {
  adoptions: repeat({
    ...boxes('money', 'expenses reimbursed claimedByOtherParent'),
    finalizedIn2025: 'boolean',
  }),
  agriInvest: { fund2: 'money' },
  benefits: {
    children: repeat({
      ...boxes('number', 'birthYear birthMonth'),
      ...boxes('boolean', 'sharedCustody ccb cgeb'),
      ...boxes('string', 'disabilityTaxCredit birthdayOnFirst'),
    }),
    stable: 'stable',
    ...boxes('string', 'ccb cgeb partnerSplitIncome cgebPartner under19Exception'),
    newcomerInfo: 'boolean',
  },
  businessCca: {
    classes: repeat({
      dispositions: repeat({ ...boxes('money', 'capitalCost proceeds sellingExpenses') }),
      class: 'string',
      ...boxes('money', 'openingUcc additions claim'),
      hasPropertyAtYearEnd: 'boolean',
    }),
    days: 'number',
    meetsConditions: 'boolean',
  },
  businessInvestmentLoss: {
    ...boxes('money', 'grossLoss priorDeductions priorReductions'),
    ...boxes('boolean', 'election meetsConditions'),
  },
  businessVehicle: {
    interest: { amount: 'money', days: 'number', vehicle: 'string' },
    cca: {
      class: 'string',
      passenger: 'boolean',
      ...boxes('money', 'openingUcc cost costBeforeTax claim'),
      days: 'number',
    },
    lease: {
      ...boxes('money', 'charges deductedBefore listPrice'),
      ...boxes('number', 'daysLeased year'),
    },
    ...boxes('money', 'electricity fuel insurance licence maintenance other parking supplementaryInsurance'),
    ...boxes('string', 'businessKm totalKm'),
    meetsConditions: 'boolean',
  },
  canadaWorkersBenefit: {
    partner: {
      ...boxes('boolean', 'isEligibleSpouse hasDisabilityTaxCredit'),
      ...boxes('money', 'workingIncome advancedBasic'),
    },
    ...boxes('boolean', 'hasEligibleDependant includeExemptIncome claimBasic claimDisabilitySupplement meetsConditions'),
    ...boxes('money', 'advancedBasic advancedDisability'),
  },
  capitalGains: {
    dispositions: repeat({
      joint: 'boolean',
      type: 'string',
      ...boxes('money', 'proceeds adjustedCostBase outlaysAndExpenses'),
    }),
    meetsConditions: 'boolean',
  },
  capitalGainsDeduction: {
    history: {
      ...boxes('money', 'businessInvestmentLosses deductions gains1985To1991 gains1992To1993 gains1994 gains1995'),
      ...boxes('money', 'gains1996To1999 gains2000 gains2001 gains2002To2024 investmentExpenses investmentIncome'),
      ...boxes('money', 'loss1985 netCapitalLosses'),
    },
    claimed: 'money',
    meetsConditions: 'boolean',
  },
  childCare: {
    otherPerson: {
      situation: { ...boxes('number', 'weeks partTimeMonths') },
      ...boxes('money', 'netIncome claimed'),
    },
    study: { ...boxes('number', 'fullTimeWeeks months') },
    ...boxes('number', 'childrenWithDisability childrenBorn2019OrLater childrenBorn2009To2018'),
    expenses: 'money',
    meetsConditions: 'boolean',
  },
  clergyResidence: {
    ownedOrRented: {
      ...boxes('money', 'qualifyingIncome rentOrValue otherClaims'),
      ...boxes('number', 'monthsOccupied qualifyingMonths partMonths'),
      ...boxes('boolean', 'partMonthsCount costsConfirmed'),
    },
    ...boxes('boolean', 'statusConfirmed functionConfirmed amountsConfirmed homeOfficeOtherJob'),
    ...boxes('money', 'clergyBox30 providedBenefit newWorkplaceDeduction'),
  },
  cppElection: {
    status: 'string',
    receivedRetirementPensionAllYear: 'boolean',
    month: 'number',
  },
  deferredSecurityOptions: {
    ...boxes('money', 'openingBalance benefitsNoLongerDeferred'),
    meetsConditions: 'boolean',
  },
  dependentChildren: repeat({
    disability: {
      transfer: { ...boxes('money', 'careExpenses line98 saskatchewanRow35 taxableIncome') },
      ...boxes('boolean', 'caregiverAmount meetsConditions'),
    },
    netIncome: 'money',
    claim: 'string',
  }),
  disabilityAmount: { meetsConditions: 'boolean' },
  disabilitySupports: {
    ...boxes('money', 'paid reimbursed'),
    schoolWeeks: 'number',
    ...boxes('boolean', 'meetsConditions otherEarnedIncome'),
  },
  dividendsWithoutSlip: { joint: 'boolean', ...boxes('money', 'eligible other') },
  donations: {
    ...boxes('money', 'charities ecologicalAndCultural ecologicalFeb2014To2015 foreignUniversities governments'),
    ...boxes('money', 'unitedNationsAndForeignCharities'),
  },
  educatorSupplies: { expenses: 'money', meetsConditions: 'boolean' },
  employeeGstRebate: {
    meetsConditions: 'boolean',
    ...boxes('money', 'expensesGst5 expensesHst13 expensesHst14 expensesHst15'),
  },
  employmentExpenses: {
    vehicle: {
      ...boxes('money', 'fuel insurance licence maintenance other reimbursements'),
      ...boxes('string', 'workKm totalKm'),
    },
    homeOffice: {
      ...boxes('money', 'maintenance other relatedDeductions relatedIncome utilities insurance propertyTaxes'),
      employmentUsePercent: 'percent',
    },
    ...boxes('money', 'legalFees lodging officeSupplies otherExpenses parking accountingFees advertising entertainment'),
    ...boxes('money', 'meals'),
    method: 'string',
    meetsConditions: 'boolean',
  },
  farmCca: {
    classes: repeat({
      dispositions: repeat({
        ...boxes('money', 'capitalCost proceeds sellingExpenses'),
        ...boxes('number', 'landSale yearAcquired'), qualified: 'string', structure: 'string',
      }),
      class: 'string',
      ...boxes('money', 'openingUcc additions claim classCapitalCost'),
      hasPropertyAtYearEnd: 'boolean',
    }),
    days: 'number',
    meetsConditions: 'boolean',
  },
  farmLandSales: repeat({
    yearAcquired: 'number',
    ...boxes('money', 'proceeds adjustedCostBase outlaysAndExpenses'),
    ...boxes('string', 'use qualified'),
    meetsConditions: 'boolean',
  }),
  farming: {
    income: lines([...incomeRows, totalA, ...otherIncome]),
    expenses: lines([...farmExpenses, totalC, ...allowable, ...nonAllowable]),
    inventory: { ...boxes('money', 'fairMarketValue optional purchasedValue') },
    homeOffice: {
      ...boxes('money', 'carriedForward electricity heat insurance maintenance mortgageInterest other personalPart'),
      ...boxes('money', 'propertyTaxes'),
    },
    ...boxes('string', 'lossType method'),
    ...boxes('boolean', 'agriPrograms meetsConditions'),
    t4aReportedEarlier: 'money',
  },
  fhsa: {
    withdrawals: {
      slips: repeat({
        ...boxes('money', 'box20 box22 box24 box26 box28 box30 box32 box34 box36 box38'),
      }),
      ...boxes('boolean', 'firstQualifyingIn2024 priorTaxableWithdrawal sameAddress'),
      contributionsAfterFirstQualifying: 'money',
    },
    statement: {
      ...boxes('money', 'variableB2024 carryforward2025 annualLimitsPriorYears deductionsPriorYears unusedContributions'),
      ...boxes('money', 'contributions2024 contributionsBeforeFirstQualifying2024 participationRoom2025'),
    },
    openedFirstIn2025: 'boolean',
    ...boxes('money', 'contributions2025 amountToDeduct'),
  },
  foreignIncome: repeat({
    ...boxes('boolean', 'joint treatyExempt'),
    country: 'string',
    ...boxes('money', 'interest dividends taxPaid'),
  }),
  foreignPensions: repeat({
    ...boxes('string', 'country kind'),
    ...boxes('money', 'amount taxPaid exemptAmount eligibleTax'),
    ...boxes('boolean', 'meetsConditions longTerm sourceExempt taxConditions'),
  }),
  homeAccessibility: { ...boxes('money', 'expenses claimedByOthers'), meetsConditions: 'boolean' },
  homeBuyers: {
    ...boxes('money', 'federal saskatchewan'),
    ...boxes('boolean', 'meetsFederalConditions meetsSaskatchewanConditions'),
  },
  homeSales: repeat({
    designatedYears: repeat('number'),
    lifeEvents: repeat('number'),
    spouseTransfer: {
      principalYears: repeat('number'),
      kind: 'string',
      yearTransferred: 'number',
      ...boxes('boolean', 'joint rolloverConfirmed gainIsMine'),
      adjustedCostBase: 'money',
    },
    type: 'string',
    yearAcquired: 'number',
    ...boxes('money', 'proceeds adjustedCostBase outlaysAndExpenses'),
    ...boxes('boolean', 'meetsConditions designationConfirmed held365Days'),
  }),
  investmentExpenses: {
    ...boxes('money', 'carryingCharges interestExpenses otherExpenses'),
    meetsConditions: 'boolean',
  },
  medicalExpenses: {
    expenses: 'money',
    ...boxes('boolean', 'meetsConditions wageLossPlanIncome attendantOrFacilityCare'),
  },
  minimumTaxCarryover: { ...boxes('money', 'available from2018 claimed'), meetsConditions: 'boolean' },
  movingExpenses: {
    ...boxes('money', 'advertising buyingLegalFees incidentalCosts leaseCancellation newWorkDeductions newWorkIncome'),
    ...boxes('money', 'otherSellingCosts realEstateCommission reimbursementNotInIncome sellingLegalFees temporaryAccommodation'),
    ...boxes('money', 'temporaryMeals transferTaxes transportationAndStorage travel travelAccommodation travelMeals'),
    ...boxes('money', 'vacantHomeCosts newWorkExpenses newWorkTips'),
    ...boxes('string', 'oldHomeToNewWorkKm newHomeToNewWorkKm'),
    ...boxes('boolean', 'soldOldHomeBecauseOfMove meetsConditions'),
  },
  multigenerationalRenovations: repeat({
    ...boxes('money', 'expenses reimbursed claimedByOthers'),
    meetsConditions: 'boolean',
  }),
  netCapitalLosses: { ...boxes('money', 'available claimed'), meetsConditions: 'boolean' },
  nonCapitalLosses: {
    ...boxes('money', 'available claimed'),
    ...boxes('boolean', 'meetsConditions rentalOrResource'),
  },
  northernResidents: {
    board: { ...boxes('money', 'zoneA zoneB') },
    travellers: repeat({
      trips: repeat({
        zone: 'string',
        medical: 'boolean',
        ...boxes('money', 'amount expenses airfare'),
      }),
      ...boxes('string', 'person method'),
      othersStandard: 'money',
      othersUsedBenefit: 'boolean',
      othersNonMedicalTrips: 'number',
    }),
    ...boxes('boolean', 'qualifies additionalEligible travelEligible benefitsEligible noMedicalOverlap'),
    ...boxes('number', 'daysA daysB additionalDaysA additionalDaysB'),
  },
  otherDependants: repeat({
    care: {
      eligibleDependant: { ...boxes('boolean', 'caregiver meetsConditions') },
      transfer: { ...boxes('money', 'line98 saskatchewanRow35 taxableIncome') },
      netIncome: 'money',
      ...boxes('boolean', 'federalCaregiver meetsConditions'),
      saskatchewanAmount: 'string',
    },
    ...boxes('money', 'tuitionTransferred medicalExpenses line109'),
  }),
  otherDues: { amount: 'money', meetsConditions: 'boolean' },
  otherEmploymentIncome: { ...boxes('money', 'tips occasionalEarnings'), meetsConditions: 'boolean' },
  otherInterest: { joint: 'boolean', ...boxes('money', 'creditedNotReceived onTaxRefund noSlip') },
  partner: {
    ...boxes('money', 'rdspIncome rdspRepayment netIncome'),
    ...boxes('boolean', 'claimPartnerAmount caregiver meetsConditions'),
  },
  partnerTransfers: {
    federal: {
      ...boxes('money', 'childCaregiver ageAmount pensionIncomeAmount disabilityAmount tuitionTransferred basicPersonalAmount'),
      ...boxes('money', 'line96 tuitionUsed'),
    },
    saskatchewan: {
      ...boxes('money', 'dependentChildren ageAmount seniorSupplementary pensionIncomeAmount disabilityAmount basicPersonalAmount'),
      ...boxes('money', 'line31 tuitionUsed'),
    },
    taxableIncome: 'money',
  },
  pensionSplit: {
    ...boxes('money', 'splitAmount taxDeducted pensionAmountFromSplit'),
    meetsConditions: 'boolean',
    role: 'string',
    monthsTogether: 'number',
  },
  politicalContributions: { ...boxes('money', 'federal saskatchewan') },
  rdspRepayment: { amount: 'money', meetsConditions: 'boolean' },
  rentalIncome: {
    expenses: {
      ...boxes('money', 'advertising insurance interestAndBankCharges management office other professionalFees propertyTaxes'),
      ...boxes('money', 'repairs salaries travel utilities'),
    },
    additionalProperties: repeat({
      expenses: {
        ...boxes('money', 'advertising insurance interestAndBankCharges management office other professionalFees propertyTaxes'),
        ...boxes('money', 'repairs salaries travel utilities'),
      },
      ...boxes('money', 'grossRents otherIncome personalPortion coOwnerExpenses'),
      meetsConditions: 'boolean',
      ownershipPercent: 'percent',
    }),
    cca: {
      classes: repeat({
        dispositions: repeat({
          land: { ...boxes('money', 'adjustedCostBase proceeds sellingExpenses') },
          lifeEvents: repeat('number'),
          yearAcquired: 'number',
          ...boxes('money', 'capitalCost proceeds sellingExpenses'),
          ...boxes('boolean', 'meetsConditions housingUnit held365Days'),
        }),
        class: 'string',
        ...boxes('money', 'openingUcc additions claim classCapitalCost'),
        hasPropertyAtYearEnd: 'boolean',
        rentalGroup: 'number',
      }),
      landAdditions: 'money',
      meetsConditions: 'boolean',
    },
    ...boxes('money', 'grossRents otherIncome personalPortion coOwnerExpenses minimumTaxCarryingCharges'),
    meetsConditions: 'boolean',
    ownershipPercent: 'percent',
  },
  restrictedFarmLosses: {
    ...boxes('money', 'available claimed'),
    ...boxes('boolean', 'meetsConditions rentalOrResource'),
  },
  rrsp: {
    ...boxes('money', 'unusedContributions contributionsMar4ToDec31of2025 contributionsJan1ToMar2of2026 deductionLimit'),
    ...boxes('money', 'amountToDeduct'),
  },
  rrspRepayments: { ...boxes('money', 'hbpRequired hbpDesignated llpRequired llpDesignated') },
  scholarships: {
    ...boxes('money', 'fullTimeExempt partTimeAwards partTimeCosts'),
    meetsConditions: 'boolean',
  },
  selfEmployment: {
    goodsSold: {
      ...boxes('money', 'closingInventory directWages openingInventory otherCosts purchases subcontracts'),
    },
    expenses: {
      ...boxes('money', 'advertising badDebts delivery fuel insurance interestAndBankCharges management meals office'),
      ...boxes('money', 'other professionalFees propertyTaxes rent repairs salaries supplies taxesLicencesMemberships'),
      ...boxes('money', 'travel utilities'),
    },
    homeOffice: {
      ...boxes('money', 'carriedForward electricity heat insurance maintenance mortgageInterest other personalPart'),
      ...boxes('money', 'propertyTaxes'),
    },
    ...boxes('string', 'kind commissionMethod'),
    ...boxes('money', 'sales t4aReportedEarlier otherIncome'),
    meetsConditions: 'boolean',
  },
  skFertility: { expenses: 'money', meetsConditions: 'boolean' },
  skHomeRenovation: {
    ...boxes('money', 'expenses claimedByOthers'),
    ...boxes('boolean', 'allFamilyMembers65OrOlder meetsConditions'),
  },
  spousalPlan: {
    received: {
      prior: {
        ...boxes('money', 'attributed2023 attributed2024 available2021 available2022'),
      },
      ...boxes('money', 'contributions2023 contributions2024 contributions2025'),
    },
    ...boxes('money', 'line10 line21'),
    meetsConditions: 'boolean',
  },
  supportPayments: {
    paid: { ...boxes('money', 'total childSupport') },
    received: { ...boxes('money', 'total childSupport'), ownSupportDue: 'boolean' },
    meetsConditions: 'boolean',
  },
  t3Slips: repeat({
    ...boxes('boolean', 'joint treatyExempt hasOtherBoxesOrCodes'),
    ...boxes('money', 'box21 box22 box23 box24 box25 box26 box30 box31 box32 box33 box34 box35 box37 box38 box39'),
    ...boxes('money', 'box40 box41 box42 box43 box45 box46 box47 box48 box49 box50 box51 box55 box57 foreignCapitalGains'),
    ...boxes('string', 'box18 foreignCountry'),
  }),
  t4Slips: repeat({
    box28: { ...boxes('boolean', 'cppQpp ei ppip') },
    ...boxes('money', 'box17 box17A box30 box31 box32 box33 box34 box36 box38 box39 box40 box41 box42 box43 box56'),
    ...boxes('money', 'box69 box71 box74 box75 box77 box78 box79 box80 box81 box82 box83 box86 box87 box88 box90'),
    ...boxes('money', 'box91 box92 box94 box95 box14 box16 box16A box18 box20 box22 box24 box26 box44 box46 box52'),
    ...boxes('money', 'box55 box66 box67 box85'),
    ...boxes('string', 'box10 box29 box45'),
    hasOtherBoxesOrCodes: 'boolean',
  }),
  t4aOas: { ...boxes('money', 'box18 box20 box21 box22 box23') },
  t4aP: { ...boxes('money', 'box14 box15 box16 box18 box19 box20 box22'), box21: 'number' },
  t4aSlips: repeat({
    ...boxes('money', 'box016 box018 box020 box022 box024 box028 box042 box048 box105 box116 box124 box130 box131'),
    hasOtherBoxes: 'boolean',
    box018Plan: 'string',
  }),
  t4eSlips: repeat({
    ...boxes('money', 'box14 box15 box17 box20 box22 box23 box33 box37'),
    box7: 'string',
    hasStoppingBoxes: 'boolean',
  }),
  t4rifSlips: repeat({ ...boxes('money', 'box16 box22 box28 box24'), spousal: 'boolean' }),
  t4rspSlips: repeat({
    ...boxes('money', 'box16 box22 box25 box26 box27 box28 box30'),
    ...boxes('boolean', 'spousal hasOtherAmounts meetsConditions'),
  }),
  t5007Slips: repeat({ ...boxes('money', 'box10 box11'), box11NeedsReview: 'boolean' }),
  t5013Slips: repeat({
    foreign: repeat({
      country: 'string',
      ...boxes('money', 'box135 box171'),
      treatyExempt: 'boolean',
    }),
    ...boxes('boolean', 'joint hasOtherBoxesOrCodes'),
    ...boxes('string', 'box002 box003 box004 box147 box211Type'),
    ...boxes('money', 'incomeForBox215 rentalCapitalGain box010 box020 box030 box040 box104 box105 box106 box107'),
    ...boxes('money', 'box108 box109 box110 box113 box116 box117 box118 box128 box129 box130 box131 box132 box133'),
    ...boxes('money', 'box134 box146 box151 box168 box169 box170 box210 box211 box212 box215 box220'),
  }),
  t5Slips: repeat({
    ...boxes('boolean', 'joint treatyExempt hasOtherBoxesOrCodes'),
    ...boxes('money', 'box17 box19 box10 box11 box12 box13 box14 box15 box24 box25 box26 box30 box16 box18'),
    ...boxes('string', 'foreignCountry box21 box23 box27'),
  }),
  tuition: {
    ...boxes('money', 'canadianFees foreignFees trainingCreditClaimed trainingCreditLimit transferredOut unusedFederal'),
    ...boxes('money', 'unusedSaskatchewan'),
    ...boxes('number', 'monthsPartTime monthsFullTime'),
    ...boxes('boolean', 'disabilityOrImpairment livedInSaskatchewanAtEndOf2024'),
  },
  volunteer: { claim: 'string', ...boxes('boolean', 'had200EligibleHours receivedExemptPay') },
  wageLossReplacement: {
    ...boxes('money', 'payments contributions unusedContributions'),
    meetsConditions: 'boolean',
  },
  eligibleDependantConditions: 'boolean',
  foreignIncomeConditions: 'boolean',
  foreignTaxConditions: 'boolean',
  jointInvestmentConditions: 'boolean',
  otherDependantsConditions: 'boolean',
  pensionFromSpouseDeath: 'boolean',
  statusChangedIn2025: 'boolean',
  t3Conditions: 'boolean',
  t5013Conditions: 'boolean',
  studentLoanInterest: 'money',
  taxInstalments: 'money',
} satisfies Record<SectionId, Field>;

export const personal: Group = {
  birthYear: 'number',
  birthMonth: 'number',
  residentOfSaskatchewanAllYear: 'boolean',
  hasDependants: 'boolean',
  statusChangedIn2025: 'boolean',
  maritalStatus: 'string',
};

export const fields: Group = {
  ...sections, ...personal, questions: boxes('boolean', Object.keys(QUESTIONS).join(' ')),
};

// Cross-slip entries are separate from the ordinary T5007 boxes.
const assistanceFields: Group = {
  socialAssistance: {
    own: repeat(boxes('money', 'together exempt')),
    partner: repeat(boxes('money', 'box11 together exempt')),
    partnerComparison: 'money', detailsConfirmed: 'boolean', finalAmountsConfirmed: 'boolean',
  },
};

export function fieldAt(path: string): Field | undefined {
  if (/^t5007Slips\.(?:0|[1-9]\d{0,3})\.assistance\.(?:together|exempt)$/.test(path)) return 'money';
  if (/^(?:t4aOas|t4aP|t4(?:a|rif|rsp)Slips)\.(?:marked|latest|single|(?:\d+\.)?reviewed)$/.test(path) ||
      path === 'scholarships.program') return 'string';
  if (path === 'supportPayments.direction' || /^dependentChildren\.\d+\.careGroup$/.test(path)) return 'string';
  if (path === 'partnerTransfers.childCount') return 'number';
  if (path === 'dependentChildren.earlierClaim') return 'string';
  if (path === 'dependentChildren.claimant') return 'string';
  if (path === 'benefits.skippedQuestion') return 'string';
  if (/^t4Slips\.(0|[1-9]\d{0,3})\.portion85$/.test(path)) return 'money';
  if (/^t5007Slips\.(?:latest|(?:0|[1-9]\d{0,3})\.box13)$/.test(path)) return 'string';
  if (decisions.includes(path) || familyDecision(path)) return 'boolean';
  if (confirmations.includes(path)) return 'string';
  if (/^t3Slips\.(0|[1-9]\d{0,3})\.box16$/.test(path) || /^(t3|t5)Slips\.latest$/.test(path)) return 'string';
  if (/^t4Slips\.(0|[1-9]\d{0,3})\.claim85$/.test(path)) return 'boolean';
  if (path === 'rentalIncome.cca.includesHome' || path === 'farmCca.specialAcquisition' || path === 'farmCca.inheritedThisYear') return 'boolean';
  let field: Field = path.split('.')[0] === 'socialAssistance' ? assistanceFields : fields;
  for (const key of path.split('.')) {
    if (typeof field === 'string') return;
    if ('repeat' in field) {
      if (!/^(0|[1-9]\d{0,3})$/.test(key)) return;
      field = field.repeat;
    } else {
      if (!Object.hasOwn(field, key)) return;
      field = field[key]!;
    }
  }
  return field;
}
