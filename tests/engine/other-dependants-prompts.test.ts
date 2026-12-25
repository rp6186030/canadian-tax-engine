import { expect, test } from 'vitest';
import { QUESTIONS } from '../../engine/input/scope';
import { OTHER_DEPENDANT_QUESTIONS as prompts } from '../../engine/input/sections/otherDependants';

test('T1 rows 104, 107 and 111 separate partner transfers, tuition and medical expenses', () => {
  expect(prompts.otherDependants.split('\n')).toEqual([
    'Are you claiming tuition from a child or grandchild on line 32400, medical expenses for another dependant on line 33199 or any adult dependant amounts?',
    '- If you supported a parent or grandparent who lived with you, check the eligible dependant amount in adult care even if they were healthy. Their net income must be below $21,440 unless they depended on you because of an infirmity.',
    '- Check the adult care section for a relative aged 18 or older who depended on you because of a mental or physical infirmity.',
    `- Check both your family and your partner’s. A parent or grandparent born in 1960 or earlier may qualify even if healthy. Check line 58400 if they lived with you in a home you kept and their net income was below $33,094.`,
    '- List each person once, even if you make several claims for them. Leave the list empty if you have no claims.',
    '- Include tuition from a child already on your dependent children list. Enter tuition from your spouse or common-law partner separately on Schedule 2.',
    '- For a dependent child of yours or your partner’s who was under 18 at the end of 2025, put medical expenses on line 33099 instead.',
    '- Enter 0.00 for amounts you are not claiming. If unsure, check the conditions below. Do not enter names or identification numbers.',
  ]);
  expect(prompts.tuitionTransferred).toBe('How much federal tuition did this student transfer to you on line 32700 of their 2025 Schedule 11? If unsure, check their signed transfer before continuing.');
  expect(QUESTIONS.tuitionTransferredToYou.ask).toBe('Are you claiming a tuition transfer on line 32400 without a signed designation or outside the tuition transfer conditions? Answer no if you have no such claim or all your transfers meet the conditions. Answer yes if unsure.');
});

test('5000-D1 p7 asks for gross eligible spending and the dependant’s own threshold', () => {
  expect(prompts.medicalExpenses).toBe('How much did you or your spouse or common-law partner pay in eligible medical expenses for this person? Enter only the part you are claiming, before subtracting their income threshold. If unsure, check the CRA list of eligible expenses.');
  expect(prompts.line109.split('\n')).toEqual([
    'What amount goes on row 2 of the line 33199 worksheet for this person?',
    '- Enter the lesser of $2,834 and 3% of their net income for 2025 (line 23600 of their return). Work it out even if they did not file or claimed no medical expenses.',
    '- This is line 109 of their return, or line 113 if they lived in Quebec.',
    '- Enter 0.00 if they had no net income or you are not claiming medical expenses for them. If unsure, check their return or ask the CRA.',
  ]);
});

test('Schedule 11, signed T2202, D1 and RC4065 apply only to the amounts entered', () => {
  expect(prompts.otherDependantsConditions.split('\n')).toEqual([
    'Is every statement for your tuition and medical claims true? Skip any group you are not claiming. Answer no if unsure or if you have neither claim.',
    'For each tuition transfer on line 32400',
    '- You are a parent or grandparent of the student or of their spouse or common-law partner. This includes a step-parent, an adoptive parent and the spouse or common-law partner of the student’s grandparent.',
    '- The student signed the transfer on their tuition certificate, such as Form T2202. You are the only person designated and the only one claiming the transfer.',
    '- The amount you entered matches the signed transfer and line 32700 of the student’s 2025 Schedule 11. It is no more than line 23 of that schedule.',
    '- The transfer includes only unused 2025 tuition. It excludes any fees carried forward from earlier years.',
    '- If the student has a spouse or common-law partner, that person is not claiming line 30300, 30425 or 32600 for the student.',
    'For each medical claim on line 33199 (“partner” means your spouse or common-law partner)',
    '- The person depended on you or your partner for support.',
    '- You used this person’s income threshold, even if the line was blank or they did not file.',
    '- The person belongs to at least one of these groups.',
    '  1. A child of either of you aged 18 or older at the end of 2025, or a grandchild of either of you of any age.',
    '  2. A parent, grandparent, sibling, aunt, uncle, niece or nephew of either of you who was resident in Canada at some point in 2025.',
    '- You or your partner paid the expenses in one 12-month period ending in 2025. You used the same period for everyone, including your own claim on line 33099.',
    '- Nobody claimed these expenses for 2024. No one else is claiming them for 2025. You counted each expense only once.',
    '- You left out amounts anyone has been or will be reimbursed for, unless the reimbursement is included in income and is not deducted elsewhere on the return.',
    '- Each expense meets the CRA rules. You have the required records and any required prescription, written certification or approved Form T2201.',
    '- None of these costs is also claimed for disability supports or the multigenerational home renovation tax credit.',
    '- You left out attendant care, full-time nursing home care, group home care or supervision, and specialized care or training in a school, institution or other place.',
  ]);
});
