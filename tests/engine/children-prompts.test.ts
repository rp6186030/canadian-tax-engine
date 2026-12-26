// Full text reviewed against Schedule 5 pages 2–4 and 5008-PC lines 58160 and 58210.
import { expect, test } from 'vitest';
import { QUESTIONS } from '../../engine/input/scope';
import { CHILD_QUESTIONS } from '../../engine/input/sections/dependentChildren';
import { MEDICAL_CONDITIONS_QUESTION } from '../../engine/input/sections/medicalExpenses';

test('the list includes both age boundaries, a no-claim choice and all of the child’s income', () => {
  expect(CHILD_QUESTIONS.dependentChildren).toBe([
    'Which dependent children did you have in 2025?',
    '- List each child born in 2007 or later once, including a child who turned 18 in 2025 or was born in December 2025.',
    '- Include children your spouse or common-law partner claims. Leave the list empty if there are none.',
    '- Leave out a child living only with the other parent if neither you nor your current partner claims the child.',
    '- If unsure, check with the CRA before continuing. Do not enter names, birth dates or identification numbers.',
  ].join('\n'));
  expect(CHILD_QUESTIONS.netIncome).toBe([
    'What was this child’s net income on line 23600 for all of 2025?',
    '- If they did not file, use what they would have reported. Enter 0.00 for zero.',
    '- Include any universal child care benefit lump sum you chose to report on their return.',
    '- If unsure, check their return or ask the CRA before continuing.',
  ].join('\n'));
  expect(CHILD_QUESTIONS.claim).toBe([
    'Which amount do you want to claim for this child?',
    '- Eligible dependant (lines 30400 and 58160). Choose only one person across both lists. BrightTax can estimate this only if you had no spouse or common-law partner at year-end.',
    '- Leave out the eligible dependant claim on this list if the child’s net income was $21,440 or more.',
    '- Saskatchewan child amount (line 58210). Check the conditions below. You cannot claim both amounts on this list for the same child.',
    '- Neither. Choose this if your partner claims the child or if you are unsure. Check before filing.',
    'For a child who depended on you because of an infirmity',
    '- If this child turned 18 in 2025, keep them on the children list and leave their child disability section blank. Use adult care for their eligible dependant and caregiver claim. If anyone claims an amount for them on Saskatchewan line 58160 or 58120, choose neither on the children list. At net income of $21,440 or more, there is no amount on either of those lines. If nobody claims either amount, check whether you qualify for line 58210. A federal line 30425 claim alone does not prevent line 58210.',
  ].join('\n'));
});

test('Schedule 5 requires simultaneous support, residence and partner conditions, and one claimant', () => {
  expect(CHILD_QUESTIONS.eligibleDependantConditions).toBe([
    'Are all these statements true for your eligible dependant? Answer no if you are unsure or are making no such claim.',
    '- At some point in 2025, while this child was under 18, you helped pay their living expenses or other financial needs and lived with them in a home you maintained.',
    '- At that time you had no spouse or common-law partner, or you lived apart and neither of you supported the other.',
    '- The child was more than a visitor. Time away at school counts if they normally live with you outside school. Your child need not live in Canada.',
    '- This is your child by blood, marriage, common-law partnership or adoption. They are not your spouse or common-law partner.',
    '- You are not claiming a spouse or common-law partner amount. Nobody else is claiming this child on line 30300 or 30400, or on SK428 line 58120 or 58160.',
    '- Nobody else in your household is claiming an eligible dependant. You are not splitting this claim.',
    '- If anyone else could claim this child, they agreed that you will claim. Answer the separate child support question even if you both pay support.',
  ].join('\n'));
  expect(QUESTIONS.childInfirmity.ask).toBe('For a child who turned 18 in 2025, did you fill in the child disability section or choose eligible dependant on the children list when they depended on you because of an infirmity? Answer no if neither applies, including when you made those claims only under other dependants. Answer yes if unsure.');
  expect(QUESTIONS.childSupportPayable.ask).toBe('Did you have to pay child support in 2025 for the child you are claiming as an eligible dependant on line 30400 or 58160? Include non-deductible support. Answer yes if you are unsure. Answer no if you are making no such claim.');
  expect(QUESTIONS.sharedCustodyDisagreement.ask).toBe('Is it still undecided or disputed who will claim a child you selected? Include shared custody. If you are claiming the Canada workers benefit, also answer yes if it is still undecided or disputed who counts a child for that benefit, even if neither line 30400 nor line 58210 is claimed. Answer yes if you are unsure. Answer no if you are claiming none of these amounts, if there is nothing to decide, or if everyone agrees who will claim.');
});

test('5008-PC distinguishes the initial claimant from the recipient of the transfer', () => {
  expect(QUESTIONS.childAmountExceptions.ask).toBe([
    'Does any of this apply to a child you or your partner counted on SK428 line 58210? Answer yes if you are unsure. Answer no if neither of you claims this amount.',
    '- The child was never under 18 in 2025.',
    '- The child did not live with the claimant at year-end. For a child who died in 2025, use the date of death instead.',
    '- Someone received a payment for the child under the Children’s Special Allowances Act.',
    '- Someone is claiming the child as a spouse or partner on line 58120 or as an eligible dependant on line 58160.',
    '- You and your spouse or common-law partner both claimed line 58210. Only one of you can claim it.',
    '- Both of you qualify but the person with the higher taxable income claimed first. Compare line 26000. If you both qualify, the person with the lower taxable income must claim first. The other can claim any unused amount on Schedule SK(S2).',
  ].join('\n'));
  expect(QUESTIONS.saskatchewanCredits.ask).toBe('Do you want to claim any other Saskatchewan credit that these questions do not name? Leave out the active families benefit if you listed children. Check it separately on Form SK479. Answer yes if you are unsure.');
});

test('CRA lines 33099 and 33199 use age at the end of the year, unlike 58210', () => {
  expect(MEDICAL_CONDITIONS_QUESTION.split('\n')).toContain('- You or your spouse or common-law partner paid these expenses for yourself, your spouse or common-law partner, or dependent children of either of you under 18 at the end of 2025.');
  expect(QUESTIONS.medicalExpensesForOthers.ask).toBe('Are you claiming medical expenses for another dependant outside the line 33199 conditions, including attendant or facility care or a special 24-month period after a death? Answer no for expenses covered by line 33099 or the line 33199 questions, or if you have no claim. Answer yes if unsure.');
});
