// Yes means unsupported. When an item is built, remove its question here in the same pull request.
// Federal credits, taxes and payments, T1 lines 31220 to 47600 (5000-R E (25) pages 6 to 8).
import type { Question } from '../reason';
import { DONATION_RECIPIENTS_QUESTION, DONATIONS_QUESTION, ECOLOGICAL_AND_CULTURAL_QUESTION } from '../sections/donations';

export const FEDERAL_CREDIT_QUESTIONS = {
  cwbPartnerDied: {
    code: 'CWB_PARTNER_DIED', cra: 'Schedule 6 page 1', lines: [],
    ask: 'Did your spouse or common-law partner die in 2025? Answer no if you had no partner in 2025 or are not completing Schedule 6. Answer yes if you are unsure.',
    message: 'A partner’s death in 2025 needs a check of the date of death and your circumstances at year-end before completing Schedule 6.',
  },
  cwbPartnerExemptIncome: {
    code: 'CWB_PARTNER_EXEMPT_INCOME', cra: 'Schedule 6 lines 4 and 8', lines: [],
    ask: [
      'Did your spouse or common-law partner have either of these amounts in 2025? Answer no if you have no partner or are not claiming the Canada workers benefit. Answer yes if you are unsure.',
      '- Tax-exempt income earned on a reserve on Form T90, line 10000 or 10026.',
      '- The tax-exempt part of an emergency volunteer allowance on line 10105.',
    ].join('\n'),
    message: 'BrightTax cannot include a partner’s exempt income on Schedule 6. Check the choice for both partners on lines 4 and 8.',
  },
  cwbBox10Choice: {
    code: 'CWB_BOX_10_CHOICE', cra: 'Schedule 6 lines 44 to 46', lines: [],
    ask: [
      'Do all these statements apply? Answer no if you have no partner, no claim or no box 10 amounts between you. Answer yes if you are unsure.',
      '- You are claiming only the Canada workers benefit disability supplement.',
      '- Neither you nor your spouse or common-law partner is claiming the basic benefit.',
      '- At least one of you received a 2025 RC210 slip with an amount in box 10.',
    ].join('\n'),
    message: 'If neither of you claims the basic benefit, you must first choose who reports both RC210 box 10 totals. BrightTax cannot allocate them for a supplement-only claim in this case.',
  },
  // Disability amount for self (T1 31600, SK428 58440) is in sections/disabilityAmount.ts.
  disabilityAmount: {
    code: 'DISABILITY_AMOUNT', cra: 'T1 line 31800; SK428 line 58480; Form T2201',
    lines: [],
    ask: 'Do you want to claim a disability transfer on line 31800 or 58480 from a dependant outside the child disability and adult care sections? Leave out your spouse or common-law partner. Use child disability for a listed child who was under 18 at year-end or died in 2025 before turning 18. Answer no if none. Answer yes if unsure.',
    message: 'BrightTax can only estimate dependant disability transfers covered by child disability or adult care.',
  },
  tuitionTransferredToYou: {
    code: 'TUITION_TRANSFER', cra: 'T1 line 32400',
    lines: [],
    ask: 'Are you claiming a tuition transfer on line 32400 without a signed designation or outside the tuition transfer conditions? Answer no if you have no such claim or all your transfers meet the conditions. Answer yes if unsure.',
    message: 'Check the signed designation and the student’s Schedule 11 before claiming this transfer.',
  },
  medicalExpensesForOthers: {
    code: 'MEDICAL_EXPENSES_FOR_OTHERS', cra: 'T1 line 33199; SK428 line 58729',
    lines: [],
    ask: 'Are you claiming medical expenses for another dependant outside the line 33199 conditions, including attendant or facility care or a special 24-month period after a death? Answer no for expenses covered by line 33099 or the line 33199 questions, or if you have no claim. Answer yes if unsure.',
    message: 'BrightTax cannot estimate medical expenses for other dependants outside the line 33199 conditions. Check the expenses and claim period.',
  },
  donations: {
    code: 'DONATIONS', cra: 'T1 line 34900; Schedule 9; SK428 line 58969',
    lines: [], // The supported claim is built; these conditions still stop the return.
    ask: `Before answering, check who received your gifts:\n${DONATION_RECIPIENTS_QUESTION}\n\nEcological and cultural carryforwards:\n${ECOLOGICAL_AND_CULTURAL_QUESTION}\n\nEntry instructions:\n${DONATIONS_QUESTION}\n\nStop question: Did you give capital property or depreciable property in 2025, including ecological land, cultural property or securities? Are you claiming such a 2025 gift from your partner? Do you want to claim gifts to charities in the United States, claim any amount already claimed by someone else, or claim gifts that do not meet the conditions above? Answer yes if any condition is not met or you are unsure. Otherwise, answer no.`,
    message: 'A 2025 gift of capital or depreciable property is not covered yet: its disposition can change other tax calculations. Gifts to United States charities, duplicate claims, and gifts that do not meet the stated eligibility conditions are also not covered. No estimate is shown.',
  },
  splitIncome: {
    code: 'SPLIT_INCOME', cra: 'T1 line 40424; Form T1206; SK428 line 61510',
    lines: ['T1 40424', 'SK428 61510'],
    ask: 'Must you pay tax on split income (Form T1206)?',
    message: 'Tax on split income is not covered yet.',
  },
  // T1206 E (25), page 1: a reserve on line C of the prior-year form requires T1206.
  splitIncomeReserve: {
    code: 'SPLIT_INCOME_RESERVE', cra: 'Form T1206, 2024 line C and 2025 page 6', lines: [],
    ask: 'Did you claim a reserve on line C of your 2024 Form T1206 (Tax on Split Income)? This can require the 2025 form even if you received no dividends or sold no shares in 2025.',
    message: 'A reserve from the 2024 tax-on-split-income form is not covered yet.',
  },
  minimumTaxExceptions: {
    code: 'MINIMUM_TAX_EXCEPTIONS', cra: 'Form T691, Parts 1, 3, 8 and 9', lines: [],
    ask: [
      'Do any of these apply to you for 2025? Answer yes if unsure.',
      '- You paid alternative minimum tax for any year from 2018 to 2024 and cannot confirm how much is still unused or how much is from 2018.',
      '- You need the section 119 credit for a former resident of Canada.',
      '- You have resource property or flow-through shares to report in Part 9 of Form T691.',
      '- Your business had a permanent establishment outside Saskatchewan, such as an office, shop or other fixed place of business, or you have to pay income tax to more than one province or territory. Customers or online sales elsewhere do not count by themselves.',
      '- You need the federal surtax on income earned outside Canada or the federal logging tax credit.',
      '- You have a certified film property or tax shelter adjustment on Form T691.',
    ].join('\n'),
    message: 'Check the minimum tax exceptions with the CRA. BrightTax needs confirmed balances and cannot calculate the special credits, adjustments or taxes listed here.',
  },
  foreignIncomeTax: {
    code: 'FOREIGN_TAX', cra: 'T1 line 40500; Forms T2209 and T2036; SK428 line 70',
    lines: [],
    ask: [
      'Did any of these apply in 2025? Answer yes if unsure. Ignore investments inside registered plans.',
      '- You paid foreign tax on Canadian income or on anything other than the foreign pensions, interest, dividends and T3 foreign amounts entered here. Count T5013 box 135 as foreign interest and dividends.',
      '- A treaty exempted any of your foreign income from Canadian tax. Leave out the foreign pension treaty deduction calculated here.',
      '- You need a business foreign tax credit, a credit from another year or a treaty credit for tax you did not pay.',
    ].join('\n'),
    message: 'Foreign tax on other income, treaty exemptions outside the foreign pension entries, business credits, carryovers and tax deemed paid need a separate review.',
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
  // Paid on its own return, not on T1 line 41800, so building line 41800 must not remove this.
  // https://www.canada.ca/en/revenue-agency/services/forms-publications/forms/t1-ovp.html (checked 2026-12-22)
  excessRrspContributions: {
    code: 'EXCESS_RRSP_CONTRIBUTIONS', cra: 'Form T1-OVP',
    lines: [],
    ask: 'Did you contribute more than allowed to your RRSP, PRPP or SPP or to your partner’s RRSP or SPP, so that you may need Form T1-OVP? Answer yes if you are unsure.',
    message: 'The tax on extra RRSP, PRPP or SPP contributions is paid on a separate form, which is not covered.',
  },
  // https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-41800-special-taxes.html
  specialTaxes: {
    code: 'SPECIAL_TAXES', cra: 'T1 line 41800',
    lines: ['T1 41800'],
    ask: 'Must you pay any special tax on your return, such as on accumulated income payments from an RESP or extra payments from an employees profit sharing plan?',
    message: 'Special taxes are not covered yet.',
  },
  partXii2Credit: {
    code: 'PART_XII_2_CREDIT', cra: 'T1 line 45600',
    lines: ['T1 45600'],
    ask: 'Do you have a Part XII.2 tax credit (box 38 of a T3 slip or box 209 of a T5013 slip)?',
    message: 'The Part XII.2 tax credit is not covered yet.',
  },
  gstHstRebate: {
    code: 'GST_HST_REBATE', cra: 'T1 line 45700; Form GST370',
    lines: [],
    ask: [
      'Does your GST/HST rebate claim include any of these? Answer yes if unsure. Answer no if you have no claim.',
      '- A claim as a partner in a partnership.',
      '- A claim for an earlier year.',
      '- Capital cost allowance on a vehicle, musical instrument or aircraft (GST370 Chart 2, lines 2 and 6 of Part B).',
      '- Property or services brought into a province with HST for which you paid some or all of the provincial part separately (Chart 3).',
      '- An expense for which you received an unreasonable allowance that your employer must report in Part C.',
    ].join('\n'),
    message: 'BrightTax cannot estimate a partner or earlier-year rebate, capital cost allowance, separately paid provincial HST or an unreasonable allowance requiring Part C. Check Form GST370 with the CRA.',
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
  otherFederalCredits: {
    code: 'OTHER_FEDERAL_CREDITS', cra: 'T1 pages 6 to 8, including rows 127 and 133',
    lines: ['T1 127', 'T1 133'],
    ask: 'Do you want to claim, or must you pay, any other federal credit or tax that these questions do not name, such as the federal logging tax credit or the federal surtax on income earned outside Canada?',
    message: 'That federal credit or tax is not covered yet.',
  },
} as const satisfies Readonly<Record<string, Question>>;
