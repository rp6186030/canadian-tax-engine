// T778 E (25). Test complete questions so the person, year, exceptions and direction of each answer stay together.
import { expect, test } from 'vitest';
import { QUESTIONS } from '../../engine/input/scope';
import { CHILD_CARE_QUESTIONS as care } from '../../engine/input/sections/childCare';

test('page 2 eligible child, Part A all children, Part B lines 1 and 3', () => {
  expect(care.children).toBe([
    'How many eligible children were born in 2019 or later? How many were born from 2009 to 2018?',
    '- Count each eligible child once, even if you paid nothing for that child. Include them in your list of dependent children.',
    '- The child must have been under 16 at some time in 2025.',
    '- Count your children and those of your spouse or common-law partner regardless of their income.',
    '- Count another child only if they depended on you or your partner and their 2025 net income was $16,129.00 or less.',
    '- Enter zero for an empty group. If unsure, check with the CRA before continuing.',
  ].join('\n'));
});

test('pages 1 and 2, eligible services, exceptions, employer payments and Folio S1-F3-C1 ¶1.29', () => {
  expect(care.expenses).toBe([
    'How much did you pay for eligible child care services provided in 2025? Include what the other person paid, if any. If unsure, check Form T778 or ask the CRA.',
    '- Enter the total before the limits or the other person’s claim. Include the whole year even if you married or became common-law during 2025.',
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
    '- The care let you or the other person earn employment income, run a business alone or as an active partner, attend a qualifying program or do grant-funded research or similar work.',
    '- The child lived with you or the other person when the cost arose. If you were the only supporter, you incurred the cost while the child lived with you.',
    '- A Canadian resident provided the care in Canada.',
    '- No individual you counted as a caregiver was the child’s parent or, if you are a parent, your spouse or common-law partner.',
    '- Neither you nor anyone who qualifies as the other person claimed the caregiver on line 30400, 30425, 30450 or 30500.',
    '- No caregiver under 18 was related to you by blood, marriage, common-law partnership or adoption. This includes siblings, siblings-in-law and your or your partner’s children. Nieces, nephews, aunts and uncles do not count as relatives here.',
    '- If you had a partner at year-end and chose no other person, you did not live together at any time in the first 60 days of 2026.',
    '- If your incomes were equal, you both agreed that you would claim.',
    'BrightTax counts T4 pay, tips, occasional employment earnings, business profits, taxable awards, T4A box 130 apprenticeship grants and CPP disability benefits.',
    '- You had no additional earned income listed on page 2 of Form T778.',
    '- Check for research grants, exempt pay and government COVID-19 payments on a T4A or T4E.',
    '- Check for earnings supplements under federal employment projects, Part II of the Employment Insurance Act or similar programs.',
  ].join('\n'));
});

test('page 1 who claims, page 2 comparison and page 3 line 8', () => {
  expect(care.otherPerson).toBe([
    'Did you live with any of these people at some time in 2025 and again at some time in the first 60 days of 2026?',
    '- A parent of the child.',
    '- Your spouse or common-law partner if you are the child’s parent.',
    '- Someone claiming the child on line 30400, 30425, 30450 or 30500.',
    '- If yes, enter that person even if they are not your partner. Choose none only if you were the only person supporting the child.',
    '- If unsure or different people qualify for different children, check with the CRA before continuing.',
  ].join('\n'));
  expect(care.netIncome).toBe([
    'What was the other person’s net income for all of 2025? If unsure, check their return or ask the CRA.',
    '- Recalculate line 23600 without child care expenses on line 21400 or social benefits repayment on line 23500.',
    '- Use this same rule for both incomes, even if you married or became common-law in 2025.',
  ].join('\n'));
  expect(care.claimed).toBe([
    'How much did the other person claim on line 21400? If unsure, check their Form T778.',
    '- Normally the person with lower net income claims, even if their income is zero. If Part C or D applies, the higher earner calculates first. Each person completes a separate form.',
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
    'If you had the higher net income, how many weeks and months qualify for Part C? Enter zero where none apply. If unsure, ask the CRA.',
    '- Count a week in 2025 only once. Include weeks when the other person attended school full time in a qualifying program or was in one of these situations.',
    '- They could not care for children because of a mental or physical infirmity. They were confined to bed, a wheelchair, a hospital or a similar institution for at least two weeks.',
    '- They could not care for children because of a mental or physical infirmity likely to keep them from providing care indefinitely.',
    '- For either infirmity, attach a statement from a medical doctor or nurse practitioner confirming the condition and how long it lasted or is expected to last.',
    '- They were confined to prison or a similar institution for at least two weeks.',
    '- Separately count months when they attended school part time in a qualifying program. Skip any month containing a week you counted.',
  ].join('\n'));
  expect(QUESTIONS.childCareStudy.ask).toBe([
    'Did either situation apply in 2025? Answer no without a child care claim. Answer yes if unsure.',
    '- You were the only person supporting the child and were enrolled in a qualifying educational program at some time in 2025.',
    '- You had the higher net income and both of you were enrolled in qualifying educational programs at the same time.',
  ].join('\n'));
});

test('page 2 other situations, disability and overnight stays from Part A note 1', () => {
  expect(QUESTIONS.childCareAbroad.ask).toBe('Did you live outside Canada for any part of 2025? Answer no without a child care claim. Answer yes if unsure.');
  expect(QUESTIONS.childCareDisability.ask).toBe('Could anyone claim the disability amount for a child on your Form T778, or did a child depend on you or your partner because of a mental or physical infirmity? Leave out minor or temporary illnesses and injuries. Answer no without a child care claim. Answer yes if unsure.');
  expect(QUESTIONS.childCareOvernight.ask).toBe('Are you claiming boarding school, overnight camp or overnight sports school costs? Answer no without a child care claim. Answer yes if unsure.');
});
