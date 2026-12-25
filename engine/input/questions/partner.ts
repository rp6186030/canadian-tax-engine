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
    ask: 'At any time in 2025, did your spouse or common-law partner depend on you for a considerable period of time solely because of a mental or physical infirmity? Leave out temporary illnesses and injuries. Answer yes if you are unsure.',
    message: 'A partner who depends on you because of an infirmity needs a check of the Canada caregiver amount on lines 30300 and 30425.',
  },
  partnerTransfers: {
    code: 'PARTNER_TRANSFERS', cra: 'Schedule 2 and Schedule SK(S2)', lines: ['T1 32600', 'SK428 58640'],
    ask: 'Do you want to claim unused amounts transferred from your spouse or common-law partner on line 32600 or Saskatchewan line 58640? Answer no if you are unsure. The checklist will remind you to check these transfers.',
    message: 'Transfers from a spouse or common-law partner require their tax and credit details. This estimate cannot include them.',
  },
  partnerMedicalAdjustments: {
    code: 'PARTNER_MEDICAL_ADJUSTMENTS', cra: '5000-D1 line 45200, column 2, rows 2 and 4', lines: [],
    ask: [
      'Did your partner have either of these amounts in 2025? Answer yes if you are unsure. Answer no if you had no partner.',
      '- Universal child care benefit income or repayments on line 11700 or 21300.',
      '- Registered disability savings plan income on line 12500 or a repayment included on line 23200.',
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
      'Could a withdrawal from a spousal or common-law partner RRSP, RRIF or SPP require either of you to report the other’s income on Form T2205? Answer yes if you are unsure.',
      '- Check withdrawals from either person’s plan, even if you received no slip.',
      '- Contributions alone do not count.',
    ].join('\n'),
    message: 'Spousal plan income may have to be divided using Form T2205. BrightTax cannot allocate it.',
  },
  partnerInvestments: {
    code: 'PARTNER_INVESTMENTS', cra: '5000-G, transfers and loans of property and line 12000', lines: [],
    ask: [
      'Does any of this apply to your investments? Answer yes if you are unsure.',
      '- A joint T5 shows amounts other than Canadian interest in box 13, or you cannot work out your share of the interest. Check even if box 23 is blank.',
      '- Either of you may have to report income, losses or capital gains from money or property lent or transferred between you. Include replacement property and transfers through a trust.',
      '- You want to report your partner’s taxable Canadian dividends, or they want to report yours, to increase the spouse or common-law partner amount.',
      'For a joint T5 with only Canadian interest, enter only your share in box 13. Generally, use the share each person contributed. Answer no if none of the statements apply.',
    ].join('\n'),
    message: 'BrightTax cannot work out your share of a joint T5, allocate investment income or losses between partners, or move dividends to the other return.',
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
