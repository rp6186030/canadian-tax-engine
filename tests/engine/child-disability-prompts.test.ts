import { expect, test } from 'vitest';
import { CHILD_QUESTIONS } from '../../engine/input/sections/dependentChildren';

const q = CHILD_QUESTIONS.disability;

test('Schedule 5 and RC4064 permit a caregiver claim without an approved disability tax credit', () => {
  expect(q.disability).toBe([
    'Does this child qualify for the disability tax credit, or do you want to claim the Canada caregiver amount for them?',
    '- Leave this section blank if neither applies. If your partner claims the caregiver amount for this child, answer no to that amount. You may still be able to claim the disability transfer.',
    '- If the CRA approved the child’s disability tax credit for 2025, you may qualify for both amounts.',
    '- If the credit is approved and neither of you claims either amount, choose no for the caregiver amount and no transfer.',
    '- If unsure, check Schedule 5 and the child’s disability tax credit approval before continuing.',
  ].join('\n'));
  expect(q.caregiverAmount).toBe('Do you want to claim the Canada caregiver amount for this child on line 30500? You do not need disability tax credit approval for this claim. If unsure, answer no and check Schedule 5 before filing.');
});

test('5000-D1 rows 3, 9 and 11, 5008-D rows 3, 8 and 10 and RC4064 specify the amounts to copy', () => {
  expect(q.transfer).toBe([
    'Do you want to claim this child’s unused disability amount on lines 31800 and 58480?',
    '- If no, skip the four amounts below. If unsure, check with the CRA before continuing.',
    '- Use the child’s 2025 return or what it would show. Enter 0.00 for a blank line.',
  ].join('\n'));
  expect(q.careExpenses).toBe([
    'How much did everyone claim in total for this child’s child care and attendant care in 2025?',
    '- Include the part of line 21400 for this child on each return and any attendant care the child deducted on line 21500.',
    '- Use the amounts claimed after limits. If unsure how to divide costs between children, ask the CRA before continuing.',
  ].join('\n'));
  expect(q.line98).toBe('What is the total on row 98 of the child’s federal return?');
  expect(q.saskatchewanRow35).toBe('What is the total on row 35 of the child’s Form SK428?');
  expect(q.taxableIncome).toBe('What is the child’s taxable income on line 26000?');
});

test('Schedule 5 pages 1 and 6, 5000-D1 page 6, RC4064 support rules and 5008-D residence note', () => {
  expect(q.meetsConditions).toBe([
    'Are all the statements for the claims you chose true? Skip any claim you did not choose. Answer no if unsure or making no claim.',
    '- The child was under 18 at the end of 2025.',
    'If you chose the caregiver amount (30500)',
    '- This is your or your partner’s biological or adopted child, your child’s spouse or common-law partner, or someone in your custody and control who depends entirely on you for support.',
    '- In 2025 the child depended on you solely because of a mental or physical infirmity. They needed much more help with personal needs and care than others their age.',
    '- They are likely to keep depending on others for a long, continuous period with no known end. Leave out temporary illnesses and injuries.',
    '- Nobody else claims this child on line 30500. You can claim the full amount in the year of birth, death or adoption.',
    '- At least one of these applies to this child.',
    '  - They lived with both parents throughout 2025.',
    '  - You or your spouse or common-law partner claimed line 30400 for this child.',
    '  - You or your partner could not claim line 30400 for this child for one of these reasons.',
    '    - You or your partner claimed line 30300.',
    '    - You, your partner or someone else in your household claimed line 30400 for another dependant.',
    '    - The child’s income was too high.',
    '- If you shared custody all year, you are the parent claiming line 30400 for this child and both parents agree you will claim.',
    'If you chose a disability transfer (31800 and 58480)',
    '- A medical practitioner certified a severe and prolonged impairment in physical or mental functions on Form T2201. CRA approval covers 2025.',
    '- If the child qualified in 2024 and still qualifies, send a new form only if approval expired before 2025 or the CRA asks for one.',
    '- The child was a Canadian resident at some time in 2025 and a Saskatchewan resident at year-end.',
    '- The child is not your spouse or common-law partner. They regularly relied on you for some or all basic needs such as food, clothing or shelter.',
    '- At least one of these applies. Check Schedule 5 before answering.',
    '  - You claimed line 30400 for this child or could have if you had no spouse or common-law partner and the child had no income.',
    '  - This is your or your partner’s child and you could have claimed line 30450 for them if they had no income and were at least 18 in 2025.',
    '- Nobody else claims this child on line 30400. You alone claim the unused disability amount. BrightTax cannot split it.',
    '- If the child has a spouse or common-law partner, that person claims no non-refundable credit for the child except possibly medical expenses.',
    '- Nobody claims attendant care or care in a facility for this child as a medical expense. BrightTax cannot check those special rules.',
    'For either claim',
    '- If you and someone else had to pay support for this child, everyone who had to pay agrees you will claim.',
    '- If only you had to pay support for this child, both statements below must be true.',
    '  - You were separated from your spouse or common-law partner because of a relationship breakdown for only part of 2025.',
    '  - You did not deduct support paid to that person on line 22000.',
  ].join('\n'));
});
