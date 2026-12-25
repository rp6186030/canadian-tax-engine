// T778 E (25). Test complete questions so the person, year, exceptions and direction of each answer stay together.
import { expect, test } from 'vitest';
import { QUESTIONS } from '../../engine/input/scope';
import { CHILD_CARE_QUESTIONS as care } from '../../engine/input/sections/childCare';

test('page 2 eligible child, Part A all children, Part B lines 1 and 3', () => {
  expect(care.children).toBe([
    'How many eligible children belong in each group on Form T778?',
    '- Line 2 first. Count every child who qualifies for the disability amount, even if nobody claims it. Leave these children out of lines 1 and 3.',
    '- Line 1. Count the remaining children born in 2019 or later.',
    '- Line 3. Count the remaining children born from 2009 to 2018. Include eligible children born in 2008 with an infirmity here too.',
    '- Count each eligible child once, even if you paid nothing for that child. Include them in your list of dependent children.',
    '- The child must have been under 16 at some time in 2025 unless they had a mental or physical infirmity and depended on you or your partner.',
    '- Count your children and those of your spouse or common-law partner regardless of their income.',
    '- Count another child only if they depended on you or your partner and their 2025 net income was $16,129.00 or less.',
    '- Enter zero for an empty group. If unsure, check with the CRA before continuing.',
  ].join('\n'));
});

test('pages 1 and 2, eligible services, exceptions, employer payments and Folio S1-F3-C1 ¶1.12, 1.27–1.29 and 1.34', () => {
  expect(care.expenses).toBe([
    'How much did you pay for eligible child care services provided in 2025? If you enter another person for this claim, add what they paid. Count only care for the time the child lived with you or the person you entered.',
    '- Enter the total before the limits and before subtracting any claim by the person you entered. Include the whole year even if you married or became common-law during 2025.',
    '- If you share custody, leave out the other parent’s costs unless they are the person you entered. If one parent reimbursed the other or you are unsure what to count, check with the CRA.',
    '- Include caregivers, nursery schools and daycare. For a school, count only the child care portion.',
    '- Count day camps and day sports schools mainly for child care. A sports study program does not qualify.',
    '- Include your share of CPP and EI paid for a caregiver in your home.',
    '- Leave out medical or hospital care, clothing, transportation, tuition, lessons and recreation fees.',
    '- Leave out the part covered by reimbursement or financial help anyone received or could receive, including employment credits for hiring.',
    '- For care paid by your employer, include only the part included in your income.',
    '- Taxable help can qualify if it was included in income and cannot be deducted. Check other costs with the CRA.',
  ].join('\n'));
  expect(care.meetsConditions).toBe([
    'Are all the statements that apply to your claim true? Answer no if you are unsure.',
    '- The care let you or the person you entered earn employment income, run a business alone or as an active partner, attend a qualifying program or do grant-funded research or similar work. Fees that keep a child care place during a temporary leave, such as maternity leave, may count if the parent stayed employed and planned to return to the same employer. This applies if you or the person you entered paid to keep a daycare place or babysitter available for that return to work.',
    '- The child lived with you or the person you entered when the cost arose. If you chose no other person, you paid the cost of care for the time the child lived with you.',
    '- A Canadian resident provided the care in Canada.',
    '- No individual you counted as a caregiver was the child’s parent or, if you are a parent, your spouse or common-law partner.',
    '- Neither you nor anyone who qualifies as the other person claimed the caregiver on line 30400, 30425, 30450 or 30500.',
    '- No caregiver under 18 was related to you by blood, marriage, common-law partnership or adoption. This includes siblings, siblings-in-law and your or your partner’s children. Nieces, nephews, aunts and uncles do not count as relatives here.',
    '- If you chose no other person and lived with your year-end partner at any time in 2025, you did not live with that partner at any time in the first 60 days of 2026.',
    '- If you and the person you entered had equal net incomes, you both agreed that you would claim.',
    'BrightTax counts T4 pay, including exempt emergency volunteer pay, tips, occasional employment earnings, business profits, taxable awards, T4A box 130 apprenticeship grants and CPP disability benefits.',
    '- You had no additional earned income listed on page 2 of Form T778.',
    '- Check for research grants, other exempt pay and government COVID-19 payments on a T4A or T4E.',
    '- Check for earnings supplements under federal employment projects, Part II of the Employment Insurance Act or similar programs.',
  ].join('\n'));
});

test('page 1 and Folio ¶1.10 and 1.34 identify the other person before comparison and line 8', () => {
  const order = Object.keys(care);
  expect(order.indexOf('otherPerson')).toBeLessThan(order.indexOf('expenses'));
  expect(order.slice(order.indexOf('netIncome'), order.indexOf('program'))).toEqual(['netIncome', 'claimed', 'situation']);
  expect(care.otherPerson).toBe([
    'Did you live with any one of these people at some time in 2025 and at some time in the first 60 days of 2026?',
    '- A parent of the child.',
    '- Your spouse or common-law partner if you are the child’s parent.',
    '- Someone claiming the child on line 30400, 30425, 30450 or 30500.',
    '- If yes, enter that person even if they are not your partner. If no, choose none, even if you share custody or the other parent pays support.',
    '- Consider a new partner too. If someone who lived with you in both periods could claim one of these amounts but did not, check with the CRA before choosing none.',
    '- If unsure or different people qualify for different children, check with the CRA before continuing.',
  ].join('\n'));
  expect(care.netIncome).toBe([
    'If you chose none, skip this question and the next two about the other person. Otherwise, what was their net income for all of 2025? If unsure, check their return or ask the CRA.',
    '- Recalculate line 23600 without child care expenses on line 21400 or social benefits repayment on line 23500.',
    '- Use this same rule for both incomes, even if you married or became common-law in 2025.',
  ].join('\n'));
  expect(care.claimed).toBe([
    'How much did the person you entered claim on line 21400? If unsure, check their Form T778.',
    '- Normally the person with lower net income claims, even if their income is zero. If Part C or D applies, the higher earner calculates first and each person completes a separate Form T778.',
    '- Enter their claim if they had the higher net income. Otherwise enter 0.00. With equal incomes, agree who claims before continuing.',
  ].join('\n'));
});

test('page 2 educational program, page 4 Part C periods without overlap and Part D enrolment', () => {
  expect(care.program).toBe([
    'Does the program qualify? If unsure, check with the school or the CRA.',
    '- It must last at least three consecutive weeks at a secondary school, college, university or other designated institution.',
    '- Include institutions certified by the Minister of Employment and Social Development Canada for courses that develop or improve job skills.',
    '- Full time requires at least 10 hours a week on courses or program work. Part time requires at least 12 hours of courses in a calendar month.',
  ].join('\n'));
  expect(care.situation).toBe([
    'If you had a higher net income than the person you entered, how many weeks and months qualify for Part C? Enter zero where none apply. If unsure, ask the CRA.',
    '- Count a week in 2025 only once. Include weeks when the other person attended school full time in a qualifying program or was in one of these situations.',
    '- They could not care for children because of a mental or physical infirmity. They were confined to bed, a wheelchair, a hospital or a similar institution for at least two weeks.',
    '- They could not care for children because of a mental or physical infirmity likely to keep them from providing care indefinitely.',
    '- For either infirmity, attach a statement from a medical doctor or nurse practitioner confirming the condition and how long it lasted or is expected to last.',
    '- They were confined to prison or a similar institution for at least two weeks.',
    '- Separately count months when they attended school part time in a qualifying program. Skip any month containing a week you counted.',
  ].join('\n'));
  expect(care.fullTimeWeeks).toBe([
    'If you answered yes about studying, how many full-time weeks qualify for line 16 of Form T778?',
    '- Use your school records for 2025. Count each week you attended school in a qualifying full-time program once.',
    '- If you entered another person, count only weeks when both of you attended school in qualifying full-time programs.',
    '- Enter zero if none. If unsure about either count, leave both blank and check with the school or the CRA.',
  ].join('\n'));
  expect(care.months).toBe([
    'How many other months in 2025 qualify for line 17 of Form T778?',
    '- Skip any month that includes even part of a week you counted on line 16.',
    '- If you chose no other person, count months when you attended school in a qualifying part-time program.',
    '- If you entered another person, count months when you both attended school in qualifying programs at the same time. Each of you could be full time or part time.',
    '- Count each month once. Enter zero if none. If unsure, leave both counts blank and check with the school or the CRA.',
  ].join('\n'));
  expect(QUESTIONS.childCareStudy.ask).toBe([
    'Did either situation apply in 2025? Answer yes if unsure. Answer no if neither applies or you have no child care claim.',
    '- You chose no other person and attended school in a qualifying full-time or part-time program.',
    '- Your net income was higher than the other person’s and you both attended school in qualifying programs at the same time. Each of you could be full time or part time.',
    '- Compare incomes before child care expenses and social benefits repayment. Check school records even if you entered tuition or a scholarship.',
  ].join('\n'));
});

test('page 2 other situations, disability and overnight stays from Part A note 1', () => {
  expect(QUESTIONS.childCareAbroad.ask).toBe('Did you live outside Canada for any part of 2025? Answer no without a child care claim. Answer yes if unsure.');
  expect(QUESTIONS.childCareDisability.ask).toBe('Did you include a child aged 18 or older at the end of 2025 on Form T778? Answer no without a child care claim or if all the children on the form were under 18. Answer yes if unsure.');
  expect(QUESTIONS.childCareOvernight.ask).toBe('Are you claiming boarding school, overnight camp or overnight sports school costs? Answer no without a child care claim. Answer yes if unsure.');
});
