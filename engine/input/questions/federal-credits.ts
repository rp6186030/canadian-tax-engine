// Yes means unsupported. When an item is built, remove its question here in the same pull request.
// Federal credits, taxes and payments, T1 lines 31220 to 47600 (5000-R E (25) pages 6 to 8).
import type { Question } from '../reason';

export const FEDERAL_CREDIT_QUESTIONS = {
  volunteerFirefighterOrSearch: {
    code: 'VOLUNTEER_AMOUNT', cra: 'T1 lines 31220 and 31240; SK428 lines 58315 and 58316',
    lines: ['T1 10105', 'T1 31220', 'T1 31240', 'SK428 58315', 'SK428 58316'],
    ask: 'Were you a volunteer firefighter or a search and rescue volunteer who wants to claim an amount for it?',
    message: 'The volunteer firefighter and search and rescue amounts are not covered yet.',
  },
  homeBuyers: {
    code: 'HOME_BUYERS', cra: 'T1 line 31270; SK428 line 58357',
    lines: ['T1 31270', 'SK428 58357'],
    ask: 'Do you want to claim the home buyers\' amount, federal or Saskatchewan?',
    message: 'The home buyers\' amounts are not covered yet.',
  },
  homeAccessibility: {
    code: 'HOME_ACCESSIBILITY', cra: 'T1 line 31285',
    lines: ['T1 31285'],
    ask: 'Do you want to claim home accessibility expenses?',
    message: 'Home accessibility expenses are not covered yet.',
  },
  multigenerationalHome: {
    code: 'MULTIGENERATIONAL_HOME', cra: 'T1 line 45355; Schedule 12',
    lines: ['T1 45355'],
    ask: 'Do you want to claim the multigenerational home renovation tax credit?',
    message: 'The multigenerational home renovation tax credit is not covered yet.',
  },
  adoption: {
    code: 'ADOPTION', cra: 'T1 line 31300',
    lines: ['T1 31300'],
    ask: 'Do you want to claim adoption expenses?',
    message: 'Adoption expenses are not covered yet.',
  },
  disabilityAmount: {
    code: 'DISABILITY_AMOUNT', cra: 'T1 lines 31600 and 31800; Form T2201',
    lines: ['T1 31600', 'T1 31800', 'SK428 58440', 'SK428 58480'],
    ask: 'Do you want to claim the disability amount, for yourself or transferred to you?',
    message: 'The disability amount is not covered yet.',
  },
  studentLoanInterest: {
    code: 'STUDENT_LOAN_INTEREST', cra: 'T1 line 31900; SK428 line 58520',
    lines: ['T1 31900', 'SK428 58520'],
    ask: 'Do you want to claim interest paid on student loans?',
    message: 'Student loan interest is not covered yet.',
  },
  // Schedule 11 (5000-S11 E (25)) and SK(S11) (5008-S11 E (25)): carried-forward amounts are
  // calculated, not chosen, so ask what the person has, not what they want to claim.
  tuitionAmounts: {
    code: 'TUITION', cra: 'Schedule 11 lines 32000, 32001 and 32300; T1 line 45350; Schedule SK(S11); SK428 line 58560',
    lines: ['T1 32300', 'T1 45350', 'SK428 58560'],
    ask: 'Answer yes even if you do not want to claim anything. Were tuition fees for your own studies paid for 2025, at a school in or outside Canada (you may have a T2202, TL11A or TL11C certificate or a receipt)? Or do you have unused tuition, education or textbook amounts from earlier years? To check, look for unused federal or Saskatchewan amounts on your 2024 notice of assessment or reassessment.',
    message: 'Tuition, and unused tuition amounts from earlier years, are not covered yet.',
  },
  tuitionTransferredToYou: {
    code: 'TUITION_TRANSFER', cra: 'T1 line 32400',
    lines: ['T1 32400'],
    ask: 'Did a child or grandchild transfer a tuition amount to you?',
    message: 'Tuition amounts transferred to you are not covered yet.',
  },
  medicalExpenses: {
    code: 'MEDICAL_EXPENSES', cra: 'T1 lines 33099, 33199 and 45200; SK428 lines 58689 and 58729',
    lines: ['T1 33099', 'T1 33199', 'T1 33200', 'T1 45200', 'SK428 58689', 'SK428 58729', 'SK428 58769'],
    ask: 'Do you want to claim medical expenses or the refundable medical expense supplement?',
    message: 'Medical expenses are not covered yet.',
  },
  donations: {
    code: 'DONATIONS', cra: 'T1 line 34900; Schedule 9; SK428 line 58969',
    lines: ['T1 34900', 'SK428 54', 'SK428 55', 'SK428 58969'],
    ask: 'Do you want to claim donations or gifts?',
    message: 'Donations and gifts are not covered yet.',
  },
  splitIncome: {
    code: 'SPLIT_INCOME', cra: 'T1 line 40424; Form T1206; SK428 line 61510',
    lines: ['T1 40424', 'SK428 61510'],
    ask: 'Must you pay tax on split income (Form T1206)?',
    message: 'Tax on split income is not covered yet.',
  },
  // The engine checks whether 2025 minimum tax is owed: see federal/minimum-tax.ts.
  minimumTax: {
    code: 'MINIMUM_TAX', cra: 'T1 line 40427; Form T691; SK428 lines 61540 and 68',
    lines: ['T1 40427', 'SK428 61540', 'SK428 68'],
    ask: 'Did you pay alternative minimum tax in an earlier year, and is some of it still left to use?',
    message: 'Minimum tax carried over from an earlier year is not covered yet.',
  },
  foreignIncomeTax: {
    code: 'FOREIGN_TAX', cra: 'T1 line 40500; Forms T2209 and T2036; SK428 line 70',
    lines: ['T1 40500', 'SK428 70'],
    ask: 'Did you pay income tax to another country that you want to claim?',
    message: 'Foreign tax credits are not covered yet.',
  },
  federalPolitical: {
    code: 'FEDERAL_POLITICAL', cra: 'T1 lines 40900 and 41000',
    lines: ['T1 40900', 'T1 41000'],
    ask: 'Do you want to claim federal political contributions?',
    message: 'Federal political contributions are not covered yet.',
  },
  investmentTaxCredit: {
    code: 'INVESTMENT_TAX_CREDIT', cra: 'T1 lines 41200 and 45400; Form T2038(IND)',
    lines: ['T1 41200', 'T1 45400', 'T1 131'],
    ask: 'Do you have an investment tax credit to claim or pay back (Form T2038(IND))?',
    message: 'Investment tax credits are not covered yet.',
  },
  labourSponsoredFunds: {
    code: 'LABOUR_SPONSORED_FUNDS', cra: 'T1 lines 41300 and 41400; SK428 lines 75 to 77',
    lines: ['T1 41300', 'T1 41400', 'SK428 75', 'SK428 76', 'SK428 63557'],
    ask: 'Do you want to claim a labour-sponsored fund or venture capital credit, federal or Saskatchewan?',
    message: 'Labour-sponsored fund credits are not covered yet.',
  },
  // CRA "Line 41500 - Advanced Canada workers benefit": recipients must report the payments.
  advancedCwbPayments: {
    code: 'ADVANCED_CWB_PAYMENTS', cra: 'T1 line 41500; Schedule 6',
    lines: ['T1 41500'],
    ask: 'Did you receive advance payments of the Canada workers benefit for 2025 (an RC210 slip)?',
    message: 'Advance Canada workers benefit payments must be reported, which is not covered yet.',
  },
  // Paid on its own return, not on T1 line 41800, so building line 41800 must not remove this.
  // https://www.canada.ca/en/revenue-agency/services/forms-publications/forms/t1-ovp.html (checked 2026-12-22)
  excessRrspContributions: {
    code: 'EXCESS_RRSP_CONTRIBUTIONS', cra: 'Form T1-OVP',
    lines: [],
    ask: 'Did you put more into your RRSP, PRPP or SPP than you were allowed, so that you may have to file Form T1-OVP and pay a tax on the extra?',
    message: 'The tax on extra RRSP, PRPP or SPP contributions is paid on a separate form, which is not covered.',
  },
  // https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-41800-special-taxes.html
  specialTaxes: {
    code: 'SPECIAL_TAXES', cra: 'T1 line 41800',
    lines: ['T1 41800'],
    ask: 'Must you pay any special tax on your return, such as on accumulated income payments from an RESP or extra payments from an employees profit sharing plan?',
    message: 'Special taxes are not covered yet.',
  },
  canadaWorkersBenefit: {
    code: 'CANADA_WORKERS_BENEFIT_CLAIM', cra: 'T1 line 45300; Schedule 6',
    lines: ['T1 45300'],
    ask: 'Do you want to claim the Canada workers benefit?',
    message: 'The Canada workers benefit is not covered yet.',
  },
  partXii2Credit: {
    code: 'PART_XII_2_CREDIT', cra: 'T1 line 45600',
    lines: ['T1 45600'],
    ask: 'Do you have a Part XII.2 tax credit (box 38 of a T3 slip or box 209 of a T5013 slip)?',
    message: 'The Part XII.2 tax credit is not covered yet.',
  },
  gstHstRebate: {
    code: 'GST_HST_REBATE', cra: 'T1 line 45700; Form GST370',
    lines: ['T1 45700'],
    ask: 'Do you want to claim the employee and partner GST/HST rebate?',
    message: 'The employee and partner GST/HST rebate is not covered yet.',
  },
  educatorSupplies: {
    code: 'EDUCATOR_SUPPLIES', cra: 'T1 lines 46800 and 46900',
    lines: ['T1 46800', 'T1 46900'],
    ask: 'Are you an educator who wants to claim school supplies?',
    message: 'The eligible educator school supply tax credit is not covered yet.',
  },
  journalismLabour: {
    code: 'JOURNALISM_LABOUR', cra: 'T1 line 47555',
    lines: ['T1 47555'],
    ask: 'Do you have a Canadian journalism labour tax credit (box 236 of a T5013 slip)?',
    message: 'The Canadian journalism labour tax credit is not covered yet.',
  },
  farmersFuelCharge: {
    code: 'FARMERS_FUEL_CHARGE', cra: 'T1 line 47556; Form T2043',
    lines: ['T1 47556'],
    ask: 'Do you want to claim the return of fuel charge proceeds to farmers?',
    message: 'The return of fuel charge proceeds to farmers is not covered yet.',
  },
  taxInstalments: {
    code: 'TAX_INSTALMENTS', cra: 'T1 line 47600',
    lines: ['T1 47600'],
    ask: 'Did you pay any 2025 tax by instalments?',
    message: 'Tax paid by instalments is not covered yet, so the balance would be wrong.',
  },
  otherFederalCredits: {
    code: 'OTHER_FEDERAL_CREDITS', cra: 'T1 pages 6 to 8, including rows 127 and 133',
    lines: ['T1 127', 'T1 133'],
    ask: 'Do you want to claim, or must you pay, any other federal credit or tax that these questions do not name, such as the federal logging tax credit or the federal surtax on income earned outside Canada?',
    message: 'That federal credit or tax is not covered yet.',
  },
} as const satisfies Readonly<Record<string, Question>>;
