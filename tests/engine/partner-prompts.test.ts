import { expect, test } from 'vitest';
import { QUESTIONS } from '../../engine/input/scope';
import { PARTNER_QUESTIONS } from '../../engine/input/sections/partner';
import { NO_ENTRIES } from '../../engine/input/sections';
import { checkInput } from '../../engine/input/check-input';

test('T1 page 1, Schedule 5 pages 1–2 and CRA line 30300, including note 1 and who can claim', () => {
  expect(PARTNER_QUESTIONS).toEqual({
    maritalStatus: 'What was your marital status on December 31, 2025? Use the CRA definitions. If unsure, check with the CRA before continuing.',
    statusChangedIn2025: 'Did your status change to separated, divorced or widowed in 2025? Answer yes if your spouse or common-law partner died in 2025. Otherwise answer no if you married, became common-law or got back together by December 31. Also answer no if you were separated all year because of a relationship breakdown and only the divorce became final in 2025. Answer yes if you are unsure.',
    hasDependants: [
      'Do you want to make any of these other dependant claims? Answer yes if unsure. Answer no if none apply.',
      '- An eligible dependant outside your dependent children list who was under 18 at year-end or died in 2025 before turning 18. This could be a grandchild, brother or sister, including someone who qualifies for line 51100.',
      '  - Check this if their net income was below $21,440 and you supported them while they lived with you in a home you maintained.',
      '  - At that time you had no spouse or common-law partner, or you lived apart and neither of you supported the other. Leave this out if you or someone in your household already claims another eligible dependant.',
      '  - Leave this out for your or your partner’s child. Use the child disability section for their caregiver amount on line 30500. A child includes someone in your custody and control who depends entirely on you for support.',
      '- A split caregiver amount, infirm dependant amount or disability transfer. Leave out cases where each person claims a different amount in full.',
      '- Any other dependant claim outside the choices here. Leave out the partner, child and adult claims covered here, including transfers and medical expenses.',
    ].join('\n'),
    netIncome: [
      'Enter your spouse’s or common-law partner’s net income from line 23600 for all of 2025.',
      'Use their line 23600 after each of you reports your share from Form T2205 and after any pension split.',
      'Use the whole year even if you married, became common-law or got back together during the year.',
      'If they did not file, use what they would have reported. Include worldwide income if they were temporarily abroad but still resident in Canada.',
      'Enter "0.00" for zero. If unsure, check their return or ask the CRA before continuing.',
    ].join('\n'),
    rdspIncome: 'Enter your partner’s 2025 registered disability savings plan (RDSP) income from line 12500. Leave it in their net income on line 23600 too.',
    rdspRepayment: 'Enter only the RDSP income repayment included on your partner’s 2025 line 23200. Leave either RDSP box blank if none. If unsure, check their return or ask the CRA.',
    claimPartnerAmount: [
      'Do you want to claim the spouse or common-law partner amount?',
      '- Check lines 30300 and 58120 if their net income was below $21,440.',
      '- If you qualify for the caregiver amount below, choose yes here too. It can apply below $28,798 even when both partner amounts are zero.',
      '- If unsure, check the conditions before choosing.',
    ].join('\n'),
    caregiver: [
      'Do you want to claim the Canada caregiver amount for your partner on Schedule 5?',
      '- Their net income must be below $28,798. Choose yes to the partner amount too.',
      '- Line 51090 increases line 30300 before subtracting their income. If their income was over $8,624, we also check line 30425.',
      '- At some time in 2025 they depended on you solely because of a mental or physical infirmity. They needed your support for a considerable time. A temporary illness or injury does not count.',
      '- Nobody else claims them on line 30400, 30425 or 30450. You cannot split this claim.',
      '- Answer no if you have no claim. If unsure, check with the CRA before choosing.',
    ].join('\n'),
    meetsConditions: [
      'Are both statements true? Answer no if you are unsure or are making no claim.',
      '- At some point in 2025 you supported your spouse or common-law partner by contributing to living expenses or other financial needs.',
      '- They are not claiming the spouse or common-law partner amount for you this year.',
    ].join('\n'),
  });
  expect(QUESTIONS.bankruptcy.ask).toBe('Were you bankrupt at any time in 2025? Answer yes if you are unsure.');
  expect(QUESTIONS.partnerApart.ask).toBe('If married or living common-law at year-end, were you living apart from your partner on December 31, 2025? Answer no if you were apart only for reasons such as work, school, health or being in prison, and not because of a breakdown in your relationship. Answer yes if you are unsure.');
  expect(QUESTIONS.partnerApart.message).toBe('BrightTax cannot give an estimate if you were living apart at year-end because of a relationship breakdown or are unsure. Answer no if you were apart only for reasons such as work, school, health or being in prison, and not because of a breakdown in your relationship.');
  expect(QUESTIONS.partnerNonResident.ask).toBe('Was your spouse or common-law partner a non-resident of Canada for tax purposes at any time in 2025? Answer yes if you are unsure.');
  expect(QUESTIONS.partnerInfirmity.ask).toBe('Are you trying to split a caregiver claim for your partner or claim it while someone else claims them on line 30400, 30425 or 30450? Answer no if you have no caregiver claim or neither applies. Answer yes if unsure.');
});

test('T1 row 107 differs from row 111. D1 column 2 needs both repayments and both income amounts', () => {
  expect(QUESTIONS.medicalExpensesForOthers.ask).toBe('Are you claiming medical expenses for another dependant outside the line 33199 conditions, including attendant or facility care or a special 24-month period after a death? Answer no for expenses covered by line 33099 or the line 33199 questions, or if you have no claim. Answer yes if unsure.');
  expect(QUESTIONS.partnerMedicalAdjustments.ask.split('\n')).toEqual([
    'Does either statement apply to your partner for 2025? Answer yes if you are unsure. Answer no if neither applies or you had no partner.',
    '- They had universal child care benefit income or repayments on line 11700 or 21300.',
    '- You could not enter all their registered disability savings plan income from line 12500 or repayments from line 23200.',
  ]);
});

test('T5007 page 2, T5 box 23, 5000-G property transfers, line 30300 dividend choice', () => {
  expect(QUESTIONS.partnerSocialAssistance.ask.split('\n')).toEqual([
    'Did either of you receive social assistance or provincial or territorial supplements while living together as spouses or common-law partners in 2025? Answer yes if you are unsure.',
    '- Include payments on your partner’s T5007 even if you received no slip.',
    '- Leave out workers’ compensation in box 10.',
  ]);
  expect(QUESTIONS.partnerInvestments.ask.split('\n')).toEqual([
    'Does any of this apply to your investments? Answer yes if you are unsure.',
    '- A loan, gift or transfer between you could change who reports investment income, losses or capital gains. Include anything bought with the money and transfers through a trust. Skip only amounts you already checked in the joint investment question.',
    '- You want to report your partner’s taxable Canadian dividends, or they want to report yours, to increase the spouse or common-law partner amount.',
    'Putting both paycheques in one account does not by itself mean either of you gave the other money. If one of you put in all the money and reports all of its income, gains and losses, answer no to the first point for that account. Answer no if neither point applies.',
  ]);
});

test('Schedule 9 page 1 and D1 page 8 allow both partners’ receipts. 5008-PC political credit uses own receipts', () => {
  expect(QUESTIONS.partnerReceipts.ask.split('\n')).toEqual([
    'Does any of this apply to your claims? Answer yes if you are unsure.',
    '- Both returns include the same part of a donation or political contribution. Count your T4 box 46 gifts here because BrightTax includes them automatically.',
    '- You want to leave any of your T4 box 46 gifts for your partner to claim.',
    '- You included your partner’s receipts in your Saskatchewan political contributions. Only use your own provincial receipts.',
    'For federal political contributions, you may include eligible amounts either of you gave in 2025. Answer no if none of the statements above apply.',
  ]);
});

test('Schedule 7 lines 2, 3, 7 and 8, age of the plan holder and T4RSP boxes 24 and 36', () => {
  expect(QUESTIONS.partnerPlanContributions.ask.split('\n')).toEqual([
    'Does any of this apply to your Schedule 7 contributions? Answer yes if you are unsure.',
    '- You included contributions your spouse or common-law partner made to your plan.',
    '- You included unused contributions made after March 3, 2025, that were refunded to you or your partner in 2025.',
    '- You included contributions to your own RRSP, PRPP or SPP after the end of the year you turned 71.',
    '- You contributed to your partner’s RRSP or SPP after the end of the year they turned 71.',
    '- You used contributions to your partner’s plan for your HBP or LLP repayment.',
    'Answer no if none of the statements apply. You can include eligible contributions to your partner’s RRSP or SPP even after your own age limit.',
  ]);
  expect(QUESTIONS.excessRrspContributions.ask).toBe('Did you contribute more than allowed to your RRSP, PRPP or SPP or to your partner’s RRSP or SPP, so that you may need Form T1-OVP? Answer yes if you are unsure.');
  expect(QUESTIONS.spousalPlanIncome.ask.split('\n')).toEqual([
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
  ]);
});

test('omitted choices and Schedule 6 Step 4 get the complete reminders', () => {
  const answer = checkInput({ ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 1, hasDependants: false,
    residentOfSaskatchewanAllYear: true, maritalStatus: 'commonLaw', questions: Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false])),
    partner: { netIncome: '0.00', claimPartnerAmount: false, meetsConditions: false } });
  if (answer.status !== 'supported') throw new Error('Expected supported');
  expect(answer.warnings.map(warning => warning.message)).toEqual([
    'You left out the spouse or common-law partner amount. Check lines 30300 and 58120. If you qualify, you may pay less tax.',
    'Check Schedule 2 and Schedule SK(S2). If your spouse or common-law partner can reduce their tax to zero without using all their credits, you may be able to claim some unused amounts. This estimate leaves them out.',
    'You and your spouse or common-law partner may be able to jointly elect to split eligible pension income on Form T1032. This estimate leaves that choice out.',
    'If your partner’s taxable Canadian dividends reduce your spouse or common-law partner amount, reporting all of those dividends on your return may reduce your tax. Check line 12000. This estimate leaves that choice out.',
    'If either of you received an RC210, check Schedule 6, Step 4. The person claiming the basic benefit reports both box 10 totals. If neither claims it, one of you must report both. Each reports their own box 11.',
  ]);
});
