// See docs/partner-2025.md for the scope and sources of each question.
import type { Question } from '../reason';

export const PARTNER_SCOPE = {
  bankruptcy: {
    code: 'BANKRUPTCY', cra: 'CRA line 30300, special situations', lines: [],
    ask: 'Were you bankrupt at any time in 2025? Answer yes if you are unsure.',
    message: 'Bankruptcy needs special tax returns and credit calculations that BrightTax cannot estimate.',
  },
  partnerApart: {
    code: 'PARTNER_APART', cra: 'Schedule 5 page 2, note 1', lines: [],
    ask: 'If married or living common-law at year-end, were you living apart from your partner on December 31, 2025? Answer no if you were apart only for reasons such as work, school, health or being in prison, and not because of a breakdown in your relationship. Answer yes if you are unsure.',
    message: 'BrightTax cannot give an estimate if you were living apart at year-end because of a relationship breakdown or are unsure. Answer no if you were apart only for reasons such as work, school, health or being in prison, and not because of a breakdown in your relationship.',
  },
  partnerNonResident: {
    code: 'PARTNER_NON_RESIDENT', cra: 'Schedule 5 page 2, note 1', lines: [],
    ask: 'Was your spouse or common-law partner a non-resident of Canada for tax purposes at any time in 2025? Answer yes if you are unsure.',
    message: 'A non-resident partner needs a separate review of worldwide income and eligibility.',
  },
  partnerInfirmity: {
    code: 'PARTNER_INFIRMITY', cra: 'Schedule 5 pages 1 and 2, line 51090', lines: [],
    ask: 'Are you trying to split a caregiver claim for your partner or claim it while someone else claims them on line 30400, 30425 or 30450? Answer no if you have no caregiver claim or neither applies. Answer yes if unsure.',
    message: 'Only one person can claim this caregiver amount. Check Schedule 5 and agree who will claim before continuing.',
  },
  partnerTransferProvince: {
    code: 'PARTNER_TRANSFER_PROVINCE', cra: 'Schedule SK(S2), residence at year-end', lines: [],
    ask: 'For this transfer, was your partner a tax resident outside Saskatchewan on December 31, 2025? Answer yes if you are unsure. Answer no if you are making no transfer claim.',
    message: 'Special rules may apply if your partner was not a Saskatchewan resident at year-end. Check Schedule SK(S2) with the CRA before claiming a transfer.',
  },
  otherPersonSplitIncome: {
    code: 'OTHER_PERSON_SPLIT_INCOME', cra: 'Form T1206 pages 4 and 5, Charts A, B and C', lines: [],
    ask: [
      'Is either statement below true for a claim you are making for 2025? Answer no if neither applies or you have none of these claims.',
      '- For each person, skip claims that are zero using the income you entered. Answer yes if unsure about any remaining claim.',
      '- Form T1206 covers tax on split income. Examples include taxable dividends or shareholder benefits on unlisted shares of a private company. Certain interest, taxable capital gains or profits can also count.',
      '- Income from a partnership or trust can count if it comes from a related business or certain rentals. Leave out rent from property the person owns directly, interest on bank or credit union deposits and pension splitting.',
      '1. The person deducted split income from Form T1206 on line 23200 of their return.',
      '  - For the partner amount (30300 or 58120), check your partner.',
      '  - For an eligible dependant (30400 or 58160), check that child or adult.',
      '  - For a caregiver or infirm dependant amount (30425, 30450, 58200 or 58400), check the person you claim it for.',
      '  - For the refundable medical expense supplement (45200), check only your partner. For the Canada workers benefit (45300), check only your eligible spouse or common-law partner on Schedule 6.',
      '2. The person transferring an amount to you completed or needed to complete Form T1206.',
      '  - For a disability transfer (31800 or 58480), check the child or adult transferring it. For a partner transfer (32600 or 58640), check your partner.',
    ].join('\n'),
    message: 'The CRA uses this person’s adjusted net income from line 6 of Form T1206 for this claim. BrightTax cannot estimate this claim using line 23600 alone.',
  },
  partnerTransferChildren: {
    code: 'PARTNER_TRANSFER_CHILDREN', cra: 'Schedule 2 row 2', lines: [],
    ask: 'For this transfer, are you and your partner both claiming the same child on line 30500, or is it undecided who will claim that line? Answer no if neither applies or you are making no transfer claim. Answer yes if unsure.',
    message: 'Only one person can claim line 30500 for each child. Agree who claims each child before using Schedule 2.',
  },
  partnerMedicalAdjustments: {
    code: 'PARTNER_MEDICAL_ADJUSTMENTS', cra: '5000-D1 line 45200, column 2, rows 2 and 4', lines: [],
    ask: [
      'Does either statement apply to your partner for 2025? Answer yes if you are unsure. Answer no if neither applies or you had no partner.',
      '- They had universal child care benefit income or repayments on line 11700 or 21300.',
      '- You could not enter all their registered disability savings plan income from line 12500 or repayments from line 23200.',
    ].join('\n'),
    message: 'To calculate the medical expense supplement, BrightTax needs your partner’s benefit or savings plan amounts as well as their net income.',
  },
  partnerSocialAssistance: {
    code: 'PARTNER_SOCIAL_ASSISTANCE', cra: 'T5007 box 11 and T1 line 14500', lines: [],
    ask: [
      'Did either of you receive social assistance or provincial or territorial supplements while living together as spouses or common-law partners in 2025? Answer yes if you are unsure.',
      '- Include payments on your partner’s T5007 even if you received no slip.',
      '- Leave out workers’ compensation in box 10.',
    ].join('\n'),
    message: 'The partner with higher net income reports the payments. If incomes are equal, the person named on the slip reports them. BrightTax cannot compare both incomes before adjustments.',
  },
  partnerPlanContributions: {
    code: 'PARTNER_PLAN_CONTRIBUTIONS', cra: 'Schedule 7, Parts A and B', lines: [],
    ask: [
      'Does any of this apply to your Schedule 7 contributions? Answer yes if you are unsure.',
      '- You included contributions your spouse or common-law partner made to your plan.',
      '- You included unused contributions made after March 3, 2025, that were refunded to you or your partner in 2025.',
      '- You included contributions to your own RRSP, PRPP or SPP after the end of the year you turned 71.',
      '- You contributed to your partner’s RRSP or SPP after the end of the year they turned 71.',
      '- You used contributions to your partner’s plan for your HBP or LLP repayment.',
      'Answer no if none of the statements apply. You can include eligible contributions to your partner’s RRSP or SPP even after your own age limit.',
    ].join('\n'),
    message: 'Check who contributed, whose plan it was and the age limit for that plan. Leave out refunded contributions. Only your own plans qualify for HBP or LLP repayments.',
  },
  spousalPlanIncome: {
    code: 'SPOUSAL_PLAN_INCOME', cra: 'Form T2205 and T4RSP box 24', lines: [],
    ask: [
      'Do any of these points apply to a spousal or common-law partner plan for 2025? Answer yes if unsure. Check both people’s withdrawals, even if you got no slip.',
      '- You left out one of your spousal slips, or did not mark a slip as spousal when your current partner paid into that plan or into a plan its money came from. Check T4RSP boxes 24 and 36 and T4RIF boxes 26 and 32. Never enter a SIN.',
      '- A specified pension plan (SPP) is involved in the withdrawal or in the contributions for Form T2205.',
      '- Money went directly from a spousal RRSP to a first home savings account (FHSA).',
      '- All or part of an amount in T4RSP box 22 or T4RIF box 24 from a spousal plan went directly to an RRSP, RRIF, PRPP or SPP, or paid for an annuity that could not be cashed in for at least three years. Moving an RRSP into a RRIF does not count if the amount is not on one of these slips.',
      '- A spousal plan was deregistered, or either of you was a non-resident of Canada when the payment was made.',
      '- You have a current partner and were living apart because of a relationship breakdown when a payment was made. Time apart only for work, school, health or prison does not count.',
      '- Either of you needs Form T746 for contributions that were never deducted.',
      '- You missed income from your partner’s Form T2205 or combined amounts from different partners’ Forms T2205.',
      'Answer no if none apply. Contributions alone do not count.',
    ].join('\n'),
    message: 'Check both people’s slips and Form T2205. Missing amounts, different partners, SPPs, transfers, deregistration, non-residence, separation at payment or a Form T746 deduction need separate review.',
  },
  partnerInvestments: {
    code: 'PARTNER_INVESTMENTS', cra: '5000-G, transfers and loans of property and line 12000', lines: [],
    ask: [
      'Does any of this apply to your investments? Answer yes if you are unsure.',
      '- A loan, gift or transfer between you could change who reports investment income, losses or capital gains. Include anything bought with the money and transfers through a trust. Skip only amounts you already checked in the joint investment question.',
      '- You want to report your partner’s taxable Canadian dividends, or they want to report yours, to increase the spouse or common-law partner amount.',
      'Putting both paycheques in one account does not by itself mean either of you gave the other money. If one of you put in all the money and reports all of its income, gains and losses, answer no to the first point for that account. Answer no if neither point applies.',
    ].join('\n'),
    message: 'BrightTax cannot allocate a partner’s investment income, gains or losses after a transfer or move dividends to the other return.',
  },
  partnerReceipts: {
    code: 'PARTNER_RECEIPTS', cra: 'Schedule 9, 5000-D1 line 41000 and 5008-PC political contributions', lines: [],
    ask: [
      'Does any of this apply to your claims? Answer yes if you are unsure.',
      '- Both returns include the same part of a donation or political contribution. Count your T4 box 46 gifts here because BrightTax includes them automatically.',
      '- You want to leave any of your T4 box 46 gifts for your partner to claim.',
      '- You included your partner’s receipts in your Saskatchewan political contributions. Only use your own provincial receipts.',
      'For federal political contributions, you may include eligible amounts either of you gave in 2025. Answer no if none of the statements above apply.',
    ].join('\n'),
    message: 'Check for duplicate gifts, payroll donations claimed by your partner and Saskatchewan political receipts that are not yours.',
  },
} as const satisfies Readonly<Record<string, Question>>;
