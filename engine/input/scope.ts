// What version 1 cannot handle. Change scope here.
// Sources: docs/line-map-2025-sk.md sections 5.3, 7 and 8, PLAN.md and DECISIONS.md.

export type Reason = { readonly code: string; readonly cra: string; readonly message: string };

// --- Map 8.1 #1: age 65+ credits are not covered (working default) ---
// Line 30100 is for people born in 1960 or earlier (65 or older at the end of 2025).
export const UNSUPPORTED_FROM_AGE = 65;
export const AGE_REASON: Reason = {
  code: 'AGE_65_OR_OLDER',
  cra: 'T1 line 30100; SK428 lines 58080 and 58220',
  message: 'The age credits for people 65 or older are not covered yet, so the return would be incomplete.',
};

// --- Map 8.1 #2: no HBP, LLP, transfers or employer PRPP (working default) ---
const RRSP_QUESTIONS = {
  hbpOrLlpActivity: {
    code: 'HBP_OR_LLP', cra: 'Schedule 7 lines 24600 and 24620; T1 line 12900',
    ask: 'For 2025, must you repay the Home Buyers\' Plan or Lifelong Learning Plan, are you designating a repayment, or did you withdraw under either plan?',
    message: 'Home Buyers\' Plan and Lifelong Learning Plan repayments and withdrawals are not covered yet.',
  },
  rrspTransfer: {
    code: 'RRSP_TRANSFER', cra: 'Schedule 7 line 24640',
    ask: 'Did you transfer any income, such as a retiring allowance or pension payment, to an RRSP, PRPP or SPP?',
    message: 'Transfers to an RRSP, PRPP or SPP are not covered yet.',
  },
  employerPrpp: {
    code: 'EMPLOYER_PRPP', cra: 'T1 line 20810; Schedule 7 line 12',
    ask: 'Did your employer contribute to a pooled registered pension plan (PRPP) for you?',
    message: 'Employer PRPP contributions are not covered yet.',
  },
} as const;

// --- Map 8.1 #3: union and professional dues from T4 box 44 only (working default) ---
const DUES_QUESTIONS = {
  duesOutsideT4: {
    code: 'DUES_OUTSIDE_T4', cra: 'T1 line 21200',
    ask: 'Did you pay union dues or professional fees that are not in box 44 of a T4?',
    message: 'Only the dues in T4 box 44 are covered. Other dues and professional fees are not covered yet.',
  },
} as const;

// --- Map 8.1 #4: Quebec employment, QPP and PPIP are not covered (working default) ---
export const QUEBEC_PROVINCE_REASON: Reason = {
  code: 'QUEBEC_EMPLOYMENT', cra: 'Form RC381',
  message: 'Employment in Quebec is not covered yet.',
};
const QUEBEC_QPP: Reason = {
  code: 'QUEBEC_QPP', cra: 'Form RC381',
  message: 'Quebec Pension Plan contributions are not covered yet.',
};
const QUEBEC_PPIP: Reason = {
  code: 'QUEBEC_PPIP', cra: 'T2204 line 4; T1 line 31200',
  message: 'Quebec parental insurance (PPIP) premiums are not covered yet.',
};

// Every question must be answered. Yes means unsupported.
export const QUESTIONS = {
  // CRA "Reporting FHSA activities on your income tax and benefit return" (2025): Schedule 15 is
  // needed even when nothing is claimed, for example after only opening a first FHSA.
  fhsaActivity: {
    code: 'FHSA_ACTIVITY', cra: 'Schedule 15; T1 lines 20805, 12905 and 12906',
    ask: 'For 2025, did you open your first FHSA, contribute to an FHSA, transfer money from an RRSP to an FHSA, make any withdrawal or transfer out of an FHSA, become a successor holder of one, get a T4FHSA slip or any amount from an FHSA, or do you want to claim an FHSA deduction?',
    message: 'First home savings account (FHSA) activity is not covered yet.',
  },
  // CRA "Line 41500 - Advanced Canada workers benefit": recipients must report the payments.
  advancedCwbPayments: {
    code: 'ADVANCED_CWB_PAYMENTS', cra: 'T1 line 41500; Schedule 6',
    ask: 'Did you receive advance payments of the Canada workers benefit for 2025 (an RC210 slip)?',
    message: 'Advance Canada workers benefit payments must be reported, which is not covered yet.',
  },
  // Schedule 11 (5000-S11 E (25)) and SK(S11) (5008-S11 E (25)): carried-forward amounts are
  // calculated, not chosen, so ask what the person has, not what they want to claim.
  tuitionAmounts: {
    code: 'TUITION', cra: 'Schedule 11 lines 32000, 32001 and 32300; T1 line 45350; Schedule SK(S11); SK428 line 58560',
    ask: 'Answer yes even if you do not want to claim anything. Were tuition fees for your own studies paid for 2025, at a school in or outside Canada (you may have a T2202, TL11A or TL11C certificate or a receipt)? Or do you have unused tuition, education or textbook amounts from earlier years? To check, look for unused federal or Saskatchewan amounts on your 2024 notice of assessment or reassessment.',
    message: 'Tuition, and unused tuition amounts from earlier years, are not covered yet.',
  },
  selfEmployment: {
    code: 'SELF_EMPLOYMENT', cra: 'T1 lines 13499 to 14300; Schedule 8 Parts 4 and 5',
    ask: 'Did you have any self-employment, business, commission, farming or fishing income?',
    message: 'Self-employment income is not covered yet.',
  },
  employmentIncomeNotOnT4: {
    code: 'EMPLOYMENT_INCOME_NOT_ON_T4', cra: 'T1 line 10400',
    ask: 'Did you have employment income, such as tips, that is not on a T4?',
    message: 'Employment income that is not on a T4 is not covered yet.',
  },
  otherIncome: {
    code: 'OTHER_INCOME', cra: 'T1 lines 11300 to 13010 and 14400 to 14600',
    ask: 'Did you have any other income, such as CPP, OAS, EI or other benefits, pensions, interest, dividends, rent, capital gains, RRSP withdrawals, scholarships, support, workers\' compensation or social assistance?',
    message: 'Income other than T4 employment income is not covered yet.',
  },
  indianActExemptIncome: {
    code: 'INDIAN_ACT_EXEMPT_INCOME', cra: 'Form T90',
    ask: 'Do you have income that is exempt under the Indian Act?',
    message: 'Income exempt under the Indian Act is not covered yet.',
  },
  foreignPropertyReporting: {
    code: 'FOREIGN_PROPERTY', cra: 'T1 line 26600; Form T1135',
    ask: 'Did you own specified foreign property that you must report on Form T1135?',
    message: 'Foreign property reporting is not covered yet.',
  },
  taxInstalments: {
    code: 'TAX_INSTALMENTS', cra: 'T1 line 47600',
    ask: 'Did you pay any 2025 tax by instalments?',
    message: 'Tax paid by instalments is not covered yet, so the balance would be wrong.',
  },
  otherDeductions: {
    code: 'OTHER_DEDUCTIONS', cra: 'T1 line 20700 (not in T4 box 20); T1 lines 20806 to 25600 (other than RRSP, dues and CPP)',
    ask: 'Do you want to claim any other deduction, such as pension plan contributions that are not in box 20 of a T4, child care, moving, disability supports, support paid, interest or carrying charges, employment expenses, northern residents or losses from other years?',
    message: 'That deduction is not covered yet.',
  },
  otherFederalCredits: {
    code: 'OTHER_FEDERAL_CREDITS', cra: 'T1 lines 30100 to 34900 (other than 30800, 31200 and 31260), 40425 to 41500 and 45200 to 47555',
    ask: 'Do you want to claim any other federal credit or benefit, such as tuition transferred to you by a child or grandchild, training, student loan interest, medical, donations, disability, home buyers, home accessibility or renovation, adoption, volunteer firefighter or search and rescue, political contributions, labour-sponsored funds, Canada workers benefit, teacher supplies or a GST/HST rebate?',
    message: 'That federal credit is not covered yet.',
  },
  saskatchewanCredits: {
    code: 'SASKATCHEWAN_CREDITS', cra: 'SK428; Forms SK479, RC360 and T1279',
    ask: 'Do you want to claim any other Saskatchewan credit, such as home renovation, fertility treatment, first-time home buyer, graduate retention, volunteer emergency services, political contributions, labour-sponsored funds or mineral exploration?',
    message: 'That Saskatchewan credit is not covered yet.',
  },
  cppDisabilityPension: {
    code: 'CPP_QPP_DISABILITY', cra: 'Schedule 8 Part 2, condition (b)',
    ask: 'Did you receive a CPP or QPP disability pension in any month of 2025?',
    message: 'A CPP or QPP disability pension changes your CPP months, which is not covered yet.',
  },
  cpt30ElectionOrRevocation: {
    code: 'CPT30_ELECTION', cra: 'Schedule 8 Part 2, conditions (c), (d) and (e); Form CPT30',
    ask: 'Did you elect to stop CPP contributions or revoke that election in 2025, or is an earlier election still in effect?',
    message: 'Elections to stop or restart CPP contributions are not covered yet.',
  },
  cpt20Election: {
    code: 'CPT20_ELECTION', cra: 'Schedule 8 lines 50373 and 50399; Form CPT20',
    ask: 'Are you electing to pay additional CPP contributions on Form CPT20?',
    message: 'Paying additional CPP contributions is not covered yet.',
  },
  diedIn2025: {
    code: 'DEATH_IN_YEAR', cra: 'Schedule 8 Part 2, condition (h)',
    ask: 'Is this return for a person who died in 2025?',
    message: 'A return for a person who died in the year is not covered.',
  },
  ...RRSP_QUESTIONS,
  ...DUES_QUESTIONS,
} as const satisfies Readonly<Record<string, Reason & { readonly ask: string }>>;

export type QuestionId = keyof typeof QUESTIONS;

// T4 boxes already inside box 14 or for information only (map 5.2). Box 45 is a code, not money.
// Box 90 is not in the map: CRA's T4 slip page reports that benefit in box 14 and code 38 or 90.
export const INFO_BOXES = [
  'box30', 'box31', 'box32', 'box33', 'box34', 'box36', 'box38', 'box40', 'box56', 'box86', 'box90',
] as const;
export type InfoBox = (typeof INFO_BOXES)[number];

// Checklist notes from map 5.2. These do not block.
export const NORTHERN_BOXES = ['box32', 'box33'] as const satisfies readonly InfoBox[];

const SECURITY_OPTIONS: Reason = {
  code: 'SECURITY_OPTIONS', cra: 'T1 line 24900',
  message: 'Security options deductions are not covered yet.',
};
const RETIRING_ALLOWANCE: Reason = {
  code: 'RETIRING_ALLOWANCE', cra: 'T1 line 13000',
  message: 'Retiring allowances are not covered yet.',
};
const INDIAN_ACT: Reason = {
  code: 'INDIAN_ACT_EXEMPT_INCOME', cra: 'Form T90',
  message: 'Income exempt under the Indian Act is not covered yet.',
};
const PAST_SERVICE: Reason = {
  code: 'PAST_SERVICE_PENSION', cra: 'T1 line 20700',
  message: 'Past service pension contributions for 1989 or earlier are not covered yet.',
};
const WORKER_INCOME: Reason = {
  code: 'SELF_EMPLOYMENT_SLIP_INCOME', cra: 'Forms T2121 and T2125',
  message: 'Fishing, agency, taxi and barber income is not covered yet.',
};

// Map 5.3, plus codes 94 and 95 (RC4120). A non-zero amount means unsupported.
export const OUT_OF_SCOPE_BOXES = {
  box17: QUEBEC_QPP,
  box17A: QUEBEC_QPP,
  box39: SECURITY_OPTIONS,
  box41: SECURITY_OPTIONS,
  box42: { code: 'COMMISSIONS', cra: 'T1 lines 10120 and 22900', message: 'Employment commissions are not covered yet.' },
  box43: { code: 'FORCES_POLICE_DEDUCTION', cra: 'T1 line 24400', message: 'The Canadian Armed Forces and police deduction is not covered yet.' },
  box46: { code: 'DONATIONS', cra: 'Schedule 9; T1 line 34900', message: 'Charitable donations are not covered yet.' },
  box66: RETIRING_ALLOWANCE,
  box67: RETIRING_ALLOWANCE,
  box69: INDIAN_ACT,
  box71: INDIAN_ACT,
  box74: PAST_SERVICE,
  box75: PAST_SERVICE,
  box77: { code: 'WORKERS_COMPENSATION_REPAID', cra: 'T1 line 22900', message: 'Workers\' compensation repaid to an employer is not covered yet.' },
  box78: WORKER_INCOME,
  box79: WORKER_INCOME,
  box80: WORKER_INCOME,
  box81: WORKER_INCOME,
  box82: WORKER_INCOME,
  box83: WORKER_INCOME,
  box85: { code: 'MEDICAL_PREMIUMS', cra: 'T1 lines 33099 and 33199', message: 'Medical expenses, including health plan premiums, are not covered yet.' },
  box87: { code: 'EMERGENCY_VOLUNTEER', cra: 'T1 lines 10105, 31220 and 31240', message: 'Emergency services volunteer amounts are not covered yet.' },
  box88: INDIAN_ACT,
  box91: SECURITY_OPTIONS,
  box92: SECURITY_OPTIONS,
  box94: INDIAN_ACT,
  box95: INDIAN_ACT,
} as const satisfies Readonly<Record<string, Reason>>;
export type OutOfScopeBox = keyof typeof OUT_OF_SCOPE_BOXES;

export const BOX55_REASON: Reason = QUEBEC_PPIP;

export const TAX_YEAR_REASON: Reason = {
  code: 'TAX_YEAR_NOT_COVERED', cra: 'T1 2025 (5000-R E (25))',
  message: 'Only the 2025 tax year is covered.',
};
export const RESIDENCY_REASON: Reason = {
  code: 'NOT_SASKATCHEWAN_ALL_YEAR', cra: 'T1 page 1; SK428',
  message: 'Only people who lived in Saskatchewan for all of 2025 are covered.',
};
export const MARITAL_REASON: Reason = {
  code: 'NOT_SINGLE', cra: 'T1 page 1; Schedule 5',
  message: 'Only the marital status "single" is covered.',
};
export const DEPENDANTS_REASON: Reason = {
  code: 'DEPENDANTS', cra: 'Schedule 5; T1 lines 30400 to 30500',
  message: 'Returns with dependants are not covered yet.',
};
export const OUTSIDE_CANADA_REASON: Reason = {
  code: 'EMPLOYMENT_OUTSIDE_CANADA', cra: 'T4 box 10',
  message: 'Employment outside a Canadian province or territory is not covered yet.',
};
// The question behind T4Slip.hasOtherBoxesOrCodes. It catches entries the person left out.
export const OTHER_BOX_QUESTION =
  'Does this slip show any box or code with something in it that you have not entered here? Ignore your SIN (box 12), the pension plan registration number (box 50) and the employer\'s account number (box 54).';
export const OTHER_BOX_REASON: Reason = {
  code: 'T4_OTHER_BOX', cra: 'T4 slip',
  message: 'This slip has a box or code that was not entered and may not be covered yet.',
};
export const NEGATIVE_LIMIT_REASON: Reason = {
  code: 'NEGATIVE_RRSP_LIMIT', cra: 'Schedule 7 line 11',
  message: 'A negative RRSP deduction limit needs a manual review.',
};

// DECISIONS.md (Raj): under 18 all year with CPP contributions gets no number.
export const ADULT_AGE = 18;
export const UNDER_18_CPP_REASON: Reason = {
  code: 'UNDER_18_WITH_CPP', cra: 'Schedule 8 Part 2; T4 boxes 16 and 16A',
  message: 'CPP contributions for someone under 18 for all of 2025 are not covered.',
};

// TEMPORARY, waiting on Raj: born in December, turning 18 in 2025, gives zero CPP months under
// Schedule 8 condition (a). No 0-month row is printed and DECISIONS.md does not cover it.
// Remove this, and its one use in check-input.ts, once Raj decides.
export const TURNED_18_IN_DECEMBER_CPP_REASON: Reason = {
  code: 'TURNED_18_IN_DECEMBER_WITH_CPP', cra: 'Schedule 8 Part 2, condition (a); T4 boxes 16 and 16A',
  message: 'CPP contributions for someone who turned 18 in December 2025 are waiting on a BrightTax project decision, so no number is shown yet. This is not a CRA rule excluding them.',
};
