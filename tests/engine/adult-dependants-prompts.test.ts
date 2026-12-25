import { expect, test } from 'vitest';
import { OTHER_DEPENDANT_QUESTIONS } from '../../engine/input/sections/otherDependants';

const q = OTHER_DEPENDANT_QUESTIONS.care;

test('Schedule 5 pages 1–6 and Worksheet SK428 page 1 separate adult and child claims', () => {
  expect(q.care.split('\n')).toEqual([
    'Are you claiming a caregiver amount, an infirm dependant amount or a disability transfer for this person?',
    '- Use this section if they were born in 2007 or earlier. If they died in 2025, they must have turned 18 first. Leave it blank if you have no claim.',
    '- If your dependent child turned 18 in 2025, keep them on the dependent children list too. Leave their child disability section blank. Enter these claims only here.',
    '- Check each choice separately. You may qualify for more than one amount. If unsure, check the conditions before continuing.',
  ]);
  expect(q.netIncome).toBe('What was their net income on line 23600 for all of 2025? Use what they would have reported if they did not file. Enter 0.00 for zero. If unsure, check with the CRA.');
  expect(q.federalCaregiver.split('\n')).toEqual([
    'Do you want to claim the Canada caregiver amount on line 30450?',
    '- If you had no spouse or common-law partner and lived with this person, check line 30400 first. It may be the right line. BrightTax cannot work it out for an infirm adult yet.',
    '- Their net income must be below $28,798. If unsure, answer no and check Schedule 5 before filing.',
  ]);
  expect(q.saskatchewanAmount.split('\n')).toEqual([
    'Which Saskatchewan amount do you want to claim for this person?',
    '- Choose the infirm dependant amount on line 58200, the caregiver amount on line 58400 or neither.',
    '- Their net income must be below $21,924 for line 58200 or below $33,094 for line 58400.',
    '- If you lived together, check line 58400. It may give you more. If unsure, choose neither and check the Saskatchewan guide before filing.',
  ]);
});

test('D1 page 6 and 5008-D page 2 need the adult’s credit rows even without a return', () => {
  expect(q.transfer).toBe('Do you want to claim their unused disability amount on lines 31800 and 58480? If no, skip the next three amounts. If unsure, check their 2025 return and CRA approval before continuing.');
  const zero = '- If they had no taxable income, you can enter 0.00 and skip the rest of this question. Otherwise use what the row would show if they filed.';
  const check = '- The amount may be lower if they moved to or left Canada in 2025. If unsure, check with the CRA before continuing.';
  expect(q.line98.split('\n')).toEqual([
    'What is the total on row 98 of their federal return?', zero,
    '- Include line 30000. For a full-year Canadian resident with net income of $177,882 or less, this row is at least $16,129.',
    check,
  ]);
  expect(q.saskatchewanRow35.split('\n')).toEqual([
    'What is the total on row 35 of their Form SK428?', zero,
    '- Include line 58040. For a full-year Canadian resident in Saskatchewan at year-end, this row is at least $19,491.',
    check,
  ]);
  expect(q.taxableIncome).toBe('What was their taxable income on line 26000 for 2025? Enter 0.00 for zero. If they did not file, use what they would have reported. If unsure, check with the CRA.');
});

test('Schedule 5, Folio 2.51–64, 5008-PC, RC4064 and D1 apply only to the named choices', () => {
  const support = [
    '  - You were separated from your partner for only part of 2025 because the relationship broke down.',
    '  - You did not deduct support paid to that partner on line 22000.',
  ];
  expect(q.meetsConditions.split('\n')).toEqual([
    'Is every statement for your choices true? Skip groups you did not choose. Answer no if unsure or making no claim.',
    'For all your choices (“partner” means spouse or common-law partner)',
    '- This person was born in 2007 or earlier. If they died in 2025, they had turned 18. They are not your partner.',
    '- You listed them only once here. You left their child disability section blank if they are also on your dependent children list.',
    '- You are not claiming them as an eligible dependant on line 30400 or 58160.',
    '- Nobody else claims any part of the amounts you chose for this person. BrightTax cannot split them.',
    'For line 30450, 58200 or 58400',
    '- They are your or your partner’s child, grandchild, parent, grandparent, brother, sister, aunt, uncle, niece or nephew.',
    '- A parent includes someone who had custody and control of you when you were under 19 and on whom you depended completely.',
    '- A child includes someone in your custody and control who depends entirely on you for support, even if older than you.',
    '- If you had to pay child support for them, both statements below are true.',
    ...support,
    'For line 30450',
    '- They depended on you for a considerable time solely because of a mental or physical infirmity. A temporary illness or injury does not count. This applies even to an older parent.',
    '- They were a resident of Canada at some time in 2025. They were not just visiting you. They need not have lived with you. BrightTax requires this even for children and grandchildren.',
    '- Nobody, including you, can claim line 30300 or 30400 for them. Choosing to leave a claim out does not count.',
    '- If you or someone in your household claims line 30400 for someone else, your household cannot claim it again. Check whether anyone else can claim for this person.',
    '- Answer no if the dependant’s income is the only reason someone gets zero on line 30300 or 30400 for them. Check line 30425 with the CRA.',
    'For either Saskatchewan amount',
    '- Unless they are your or your partner’s child or grandchild, they were a resident of Canada at some time in 2025.',
    '- Nobody else claims line 58200 or 58400 for this person.',
    'For line 58200',
    '- They depended on you, alone or with others, because of an impairment in physical or mental functions.',
    'For line 58400',
    '- You kept a home, alone or with someone else. This person was 18 or older when they lived there with you in 2025. They were more than a visitor.',
    '- Nobody else claims line 58160 for them.',
    '- At least one of these applies.',
    '  - They depended on you because of an impairment in physical or mental functions.',
    '  - They are your or your partner’s parent or grandparent born in 1960 or earlier. They do not need an impairment.',
    'For the disability transfer on lines 31800 and 58480',
    '- A medical practitioner certified a severe and prolonged impairment in physical or mental functions on Form T2201. CRA approval covers 2025.',
    '- If they qualified in 2024 and still qualify, send a new form only if approval expired before 2025 or the CRA asks for one.',
    '- They were a Canadian resident at some time in 2025 and a Saskatchewan resident at year-end. BrightTax cannot estimate a transfer from someone who died in 2025.',
    '- Their income and other assistance did not cover their basic needs. They regularly relied on you for some or all of those needs, such as food, clothing or shelter.',
    '- At least one of these applies. Check Schedule 5 before answering.',
    '  - You could have claimed line 30400 for them if you had no partner and they had no income.',
    '  - They are one of the relatives listed under line 30450. You claimed line 30450 for them or could have claimed it if they had no income.',
    '- Nobody else claims line 30400 for them. If they have a partner, that partner claims no non-refundable credit for them except possibly medical expenses.',
    '- Nobody claims attendant care or care in a facility for them as a medical expense. BrightTax cannot check those special rules.',
    '- If you and others had to pay support for this child, everyone required to pay agrees you will claim the transfer.',
    '- If only you had to pay support for this child, both statements below are true.',
    ...support,
  ]);
});
