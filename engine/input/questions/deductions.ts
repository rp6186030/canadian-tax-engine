// Yes means unsupported. When an item is built, remove its question here in the same pull request.
// Deductions on T1 lines 20700 to 25600 (5000-R E (25) pages 4 and 5). RRSP, dues and FHSA included.
import type { Question } from '../reason';
import { FHSA_ACTIVITY_QUESTION } from '../sections/fhsa';

export const DEDUCTION_QUESTIONS = {
  // Schedule 7 E (25) p. 2; CRA HBP withdrawal page, deduction calculation.
  // Checked 2026-12-23. Asked independently of the repayment section.
  rrspContributionsBeforeWithdrawal: {
    code: 'RRSP_CONTRIBUTIONS_BEFORE_WITHDRAWAL', cra: 'Schedule 7 Part A, lines 2 and 3', lines: [],
    ask: 'Could an HBP or LLP withdrawal affect any RRSP contributions you entered for your 2025 return? Check this even if you have no repayments.\n- Include withdrawals in early 2026, not just 2025.\n- Check contributions made less than 90 days before a withdrawal from that RRSP.\n- Check your own RRSP and a spouse’s or common-law partner’s RRSP to which you contributed.\n- Some or all of these contributions may not be deductible. Check the CRA rules for each withdrawal, including the value left in that RRSP immediately afterwards.\n- Answer yes if any entered contribution is affected, or if you are unsure.\n- Answer no if none is affected. A 2026 withdrawal alone does not mean yes: if you have confirmed that enough value remained in that RRSP to leave the contributions fully deductible, answer no.',
    message: 'An HBP or LLP withdrawal may limit the deduction of contributions made shortly before it. Those contribution exclusions need checking before a 2025 estimate can be shown.',
  },
  hbpOrLlpActivity: {
    code: 'HBP_OR_LLP', cra: 'Schedule 7 lines 24600 and 24620; T1 line 12900',
    lines: [],
    ask: 'For 2025, does any of this apply to your Home Buyers\' Plan or Lifelong Learning Plan? Answer yes if any item applies or you are unsure.\n- You made a 2025 withdrawal under either plan that you have not entered on a T4RSP.\n- Your participation ended or was cancelled. Do not count simply paying off the remaining balance.\n- You took over a deceased participant’s balance.\nOrdinary repayments are entered separately.',
    message: 'Unreported HBP or LLP withdrawals, ended or cancelled participation, and taking over a deceased participant’s balance need rules that are not covered yet.',
  },
  hbpLlpRepaymentDetails: {
    code: 'HBP_LLP_REPAYMENT_DETAILS', cra: 'Schedule 7 Part B, lines 24600 and 24620', lines: [],
    ask: 'Does any of this apply to the HBP or LLP repayments you entered? Answer yes if any item applies or you are unsure.\n- Your designated contributions were made before March 4, 2025, or after March 2, 2026.\n- You cannot confirm your 2025 minimum repayment from your latest notice of assessment or reassessment, or Form T1028.\n- Any designated contribution fails a condition in the repayment instructions, or exceeds the plan’s remaining balance.\nAnswer no if you have no required or designated repayment.',
    message: 'These HBP or LLP repayment details need checking. Designations from January 1 to March 3, 2025, and other contributions outside the supported dates are not covered. No estimate is shown.',
  },
  rrspTransfer: {
    code: 'RRSP_TRANSFER', cra: 'Schedule 7 line 24640',
    lines: [],
    ask: [
      'Do any of these transfers apply to your 2025 return? Answer yes if you are unsure.',
      'Leave out ordinary RRSP contributions within your limit, even if the money came from severance. Enter them in the RRSP section.',
      '- You transferred a pension payment or other income apart from a retiring allowance to an RRSP, PRPP or SPP.',
      '- You moved money from T4 box 66 to your RRSP, PRPP or SPP and want to deduct it on top of your normal RRSP limit.',
      '- You moved any part of a retiring allowance to a registered pension plan.',
    ].join('\n'),
    message: 'BrightTax cannot calculate these transfers. Ordinary RRSP contributions within your limit are covered, even if the money came from severance.',
  },
  employerPrpp: {
    code: 'EMPLOYER_PRPP', cra: 'T1 line 20810; Schedule 7 line 12',
    lines: ['T1 20810'],
    ask: 'Did your employer contribute to a pooled registered pension plan (PRPP) for you?',
    message: 'Employer PRPP contributions are not covered yet.',
  },
  // CRA "Reporting FHSA activities on your income tax and benefit return" (2025): Schedule 15 is
  // needed even when nothing is claimed, for example after only opening a first FHSA.
  fhsaActivity: {
    code: 'FHSA_ACTIVITY', cra: 'Schedule 15; T1 lines 20805, 12905 and 12906',
    lines: [],
    ask: FHSA_ACTIVITY_QUESTION,
    message: 'Check the FHSA opening and withdrawal details, transfers, excess amounts and any activity after a death. BrightTax cannot estimate a return with any of the listed situations.',
  },
  pensionContributionsNotInBox20: {
    code: 'RPP_NOT_IN_BOX_20', cra: 'T1 line 20700',
    lines: [],
    ask: 'Do you want to deduct registered pension plan contributions that are not in box 20 of a T4?',
    message: 'Pension plan contributions that are not in T4 box 20 are not covered yet.',
  },
  childCareOvernight: {
    code: 'CHILD_CARE_OVERNIGHT', cra: 'Form T778, Part A, note 1', lines: [],
    ask: 'Are you claiming boarding school, overnight camp or overnight sports school costs? Answer no without a child care claim. Answer yes if unsure.',
    message: 'BrightTax cannot apply the weekly limits for boarding schools or overnight camps and sports schools.',
  },
  childCareDisability: {
    code: 'CHILD_CARE_DISABILITY', cra: 'Form T778, Part B, lines 2 and 3', lines: [],
    ask: 'Did you include a child aged 18 or older at the end of 2025 on Form T778? Answer no without a child care claim or if all the children on the form were under 18. Answer yes if unsure.',
    message: 'BrightTax cannot check the eligibility of a child aged 18 or older on Form T778.',
  },
  childCareAbroad: {
    code: 'CHILD_CARE_ABROAD', cra: 'Form T778, page 2', lines: [],
    ask: 'Did you live outside Canada for any part of 2025? Answer no without a child care claim. Answer yes if unsure.',
    message: 'Living outside Canada in 2025 requires a separate review of child care costs and residency.',
  },
  childCareStudy: {
    code: 'CHILD_CARE_PART_D', cra: 'Form T778, Part D', lines: [],
    ask: [
      'Did either situation apply in 2025? Answer yes if unsure. Answer no if neither applies or you have no child care claim.',
      '- You chose no other person and attended school in a qualifying full-time or part-time program.',
      '- You and the other person both attended school in qualifying programs at the same time, full time or part time, and your net income was higher. Compare incomes before child care expenses and social benefits repayment.',
    ].join('\n'),
    message: 'You may be able to deduct more child care expenses. Check the program with your school or the CRA and enter both counts for Part D of Form T778. Enter zero where none apply.',
  },
  supportPaid: {
    code: 'SUPPORT_PAID', cra: 'T1 lines 21999 and 22000',
    lines: [],
    ask: [
      'Do you want to claim any of these deductions for 2025? Answer yes if unsure. Answer no if none apply.',
      '- Support outside the support payments section, including deductible child support under older rules.',
      '- Support paid to a third party or for a specific expense. Ignore payments through an agency collecting support.',
      '- A court-ordered repayment of support you received.',
      '- Legal or accounting fees you can deduct as a support recipient.',
      '- Only if you paid more than one person, did one get less than the child support due to them while another got more than theirs? Count zero if no child support was due.',
    ].join('\n'),
    message: 'These deductions need a separate review. You can leave the deductions out of this estimate. Still report all taxable support you received.',
  },
  explorationExpenses: {
    code: 'EXPLORATION_EXPENSES', cra: 'T1 line 22400; Form T1229',
    lines: ['T1 22400'],
    ask: 'Do you want to claim exploration and development expenses?',
    message: 'Exploration and development expenses are not covered yet.',
  },
  employmentExpenses: {
    code: 'EMPLOYMENT_EXPENSES', cra: 'T1 line 22900; Form T777',
    lines: [],
    ask: [
      'Does your employment expense claim involve any of these? Answer yes if unsure.',
      '- Expenses for more than one commission job, or a mix of the commission and salaried methods.',
      '- Transport expenses on Form TL2 or a claim for leased equipment.',
      '- Capital cost allowance, vehicle interest or leasing, or more than one vehicle.',
      '- Tradesperson’s tools, apprentice mechanic’s tools or the labour mobility deduction.',
      '- Musical instruments or artists’ employment expenses.',
      '- More than one home office, upkeep of the work space alone or unused home office expenses from an earlier year.',
      '- Workers’ compensation repaid to your employer that is missing from T4 box 77.',
      '- Salary or wage repayments, disability top-up repayments, employee profit-sharing plan amounts or forfeited deferred pay.',
      '- Other costs outside the employment expense questions. Leave out amounts you are not claiming.',
    ].join('\n'),
    message: 'BrightTax cannot cover these employment expenses. Check the claim with the CRA before using an estimate.',
  },
  securityOptions: {
    code: 'SECURITY_OPTIONS', cra: 'T1 line 24900; Form T1212',
    lines: [],
    ask: [
      'Did any of these apply to your employee stock options in 2025? Answer yes if unsure.',
      '- You donated shares or mutual fund units from the plan, or had a broker sell them and donate the money.',
      '- You had a benefit or deduction for 2025 that is not on a T4 or Form T1212 you entered, such as one from an employer outside Canada. A blank deduction box on a T4 does not count by itself.',
      '- Your 2024 notice of assessment or reassessment shows a deferred benefit that you did not enter on Form T1212.',
      '- Leave out options you have not used. Also leave out shares you still own in a Canadian-controlled private corporation, if you and your employer are unrelated and deal at arm’s length. You report that benefit for the year you sell.',
    ].join('\n'),
    message: 'BrightTax cannot cover these gifts or missing option amounts. Check missing benefits or deductions with your employer or the CRA. For gifts, see Guide P113 and Form T1170.',
  },
  lossesOfOtherYears: {
    code: 'LOSSES_OF_OTHER_YEARS', cra: 'T1 line 25200',
    lines: [],
    ask: [
      'Do you want to claim any of these losses from years before 2025? Answer no if unsure. The line 25200 section checks the type before any claim.',
      '- A fishing loss.',
      '- A business investment loss on shares of a small business corporation or money it owed you. Look under Business investment loss on your earlier return.',
      '- Answer no for any other loss. Business, rental, job and farm losses go in the line 25200 section. Enter restricted farm losses separately there. Net capital losses go in the line 25300 section.',
    ].join('\n'),
    message: 'BrightTax does not cover these losses yet. For a fishing loss, ask the CRA whether you can use it against your 2025 income. Business investment losses have different carryforward rules. To continue without claiming them, answer no.',
  },
  capitalGainsDeduction: {
    code: 'CAPITAL_GAINS_DEDUCTION', cra: 'T1 lines 25395 and 25400; Forms T2048 and T657',
    lines: ['T1 25395'],
    ask: 'Do you want a deduction for a qualifying business transfer or cooperative conversion on line 25395, or a capital gains deduction other than one for land, buildings or structures you entered under farm land sales or farm depreciation? Answer yes if unsure.',
    message: 'BrightTax covers only the capital gains deduction for qualified farm land and qualifying farm buildings or structures sold with it. Check Form T2048 for a transfer or conversion and Form T657 for other qualified property.',
  },
  otherDeductions: {
    code: 'OTHER_DEDUCTIONS', cra: 'T1 lines 23200 and 25600',
    lines: [],
    ask: [
      'Do you want any other deduction that these questions do not cover? Answer yes if unsure.',
      '- Include any amount on line 23200 except the recovery in T4A(OAS) box 20 and the RDSP income repayment you entered.',
      '- Include any amount on line 25600 except the foreign pension treaty deduction calculated here. Examples include a vow of perpetual poverty, pay from a prescribed international organization and adult basic education tuition assistance.',
    ].join('\n'),
    message: 'That deduction is not covered yet.',
  },
} as const satisfies Readonly<Record<string, Question>>;
