import { expect, test } from 'vitest';
import { BENEFIT_QUESTIONS, ccbConditions, ccbChildConditions, cgebConditions, cgebChildConditions }
  from '../../engine/input/sections/benefit-questions';
import { childQuestions, householdQuestions } from '../../engine/input/sections/benefits';

test('scope first, then separate questions about T1206, the claimant and individual children', () => {
  expect(BENEFIT_QUESTIONS).toEqual({
    stable: [
      'Are both statements true? Answer no if unsure. You can skip benefits and still see your tax estimate.',
      'My marital status has stayed the same since December 31, 2025 and I expect no change through June 2027. A separation counts as a change.',
      'From July 2026 through June 2027, there are no past or expected changes in the children I care for, custody, residence or other benefits.',
    ],
    partnerSplitIncome: [
      'Did your spouse or common-law partner deduct split income from Form T1206 on line 23200 of their 2025 return?',
      'Check even if you claim no tax credits for your partner. Choose Unsure if you cannot tell.',
    ],
    newcomerInfo: 'Would you like information about applying for the groceries benefit as a newcomer to Canada? Choose yes if unsure.',
    children: [
      'Which children live with you at the start of July 2026?',
      'List each child who could qualify for either requested benefit once. Include shared custody. Leave the list empty if you have none.',
      'Use a separate list from your 2025 tax claims. Leave out names and the day of birth.',
      'If you are unsure who counts, choose Unsure for that benefit.',
    ],
    birthYear: 'What year was the child born? Enter four digits. Check the birth record if unsure.',
    birthMonth: 'What month was the child born? Enter 1 for January through 12 for December. Check the birth record if unsure.',
    sharedCustody: [
      'Does this child spend about equal time in your home and another home?',
      'Answer yes for 40% to 60% of the time with you, including alternate weeks.',
      'Answer no for more than 60% with you. Leave this child out for less than 40%.',
      'If you are unsure or the arrangement is temporary, check with the CRA first.',
    ],
    under19Exception: [
      'Before July 2026, did you ever have a spouse or common-law partner or live with your own child as a parent?',
      'Either can qualify you for the groceries benefit before you turn 19. Choose Unsure if you cannot tell.',
    ],
    disabilityTaxCredit: [
      'Which months does the CRA’s disability tax credit approval on Form T2201 cover for this child?',
      'Count only months when the child qualifies for the child benefit from July 2026 through June 2027.',
      'Choose All, Some or None. Check the CRA approval and choose Unsure if you cannot tell.',
    ],
    birthdayOnFirst: 'Does this child turn 19 on the first day of the month? Choose Unsure if you cannot tell.',
  });
});

test('CCB Who can apply, protected status, temporary permits, primary care and kinship', () => {
  for (const couple of [false, true]) {
    expect(ccbConditions(couple, false)).toEqual([]);
    expect(ccbConditions(couple, true)).toEqual([
      'Do you meet the child benefit conditions? Choose Yes, No or Unsure. Choose Skip to leave out this estimate.',
      'The person applying is a Canadian resident for tax purposes.',
      'I have filed or will file my 2025 return, even if I had no income.',
      ...(couple ? ['My spouse or common-law partner has filed or will file their 2025 return, even with no income.'] : []),
      couple ? 'For each payment, at least one of us has one of these statuses.' : 'For each payment, I have one of these statuses.',
      'Canadian citizen or permanent resident.',
      'Protected person with a positive decision. A refugee claim alone does not count.',
      'Registered or entitled to register under the Indian Act.',
      'Temporary resident who lived in Canada for the previous 18 months and has a valid permit in month 19.',
      'A temporary resident’s permit cannot say “does not confer status” or “does not confer temporary resident status”.',
    ]);
    expect(ccbChildConditions(couple)).toEqual([
      'Does this child count for the child benefit? If unsure, choose Unsure for the child benefit.',
      'The child lives with me and was under 18 at the end of June 2026. The month they turn 18 still counts.',
      couple ? 'My partner or I take primary responsibility for the child’s care while they live with us.'
        : 'I take primary responsibility for the child’s care while they live with me.',
      'Care includes daily needs, medical care and arranging child care.',
      'No Children’s Special Allowance is payable for this child. Kinship or close relationship care can qualify.',
    ]);
  }
});

test('RC4210 checks both dates, partner information, children’s history and kinship separately from CCB', () => {
  for (const [couple, kids, who] of [
    [false, false, 'Check these conditions for yourself.'],
    [true, false, 'Check these conditions for yourself and your spouse or common-law partner.'],
    [false, true, 'Check these conditions for yourself. Check each child you count too.'],
    [true, true, 'Check these conditions for yourself and your spouse or common-law partner. Check each child you count too.'],
  ] as const) {
    expect(cgebConditions(couple, kids)).toEqual([
      'Do you meet the groceries benefit conditions? Choose Yes, No or Unsure. Choose Skip to leave out this estimate.',
      'I have filed or will file my 2025 return, even if I had no income.',
      ...(couple ? ['My return includes or will include my partner’s information and income.'] : []),
      who,
      'Check the end of the previous month and the start of each payment month. Payments are in July, October, January and April.',
      'Each person is alive and a Canadian resident for tax purposes.',
      'Nobody is exempt from Canadian tax as a foreign official, a member of their family or their employee.',
      'Nobody is confined to a prison or similar institution for at least 90 days in a row.',
    ]);
    expect(cgebChildConditions(couple)).toEqual([
      'Does this child count for the groceries benefit? If unsure, choose Unsure for the groceries benefit.',
      'The child lives with me and is under 19 both at the end of the previous month and at the start of the payment month. Count only those quarters.',
      couple ? 'This is my child or a child who depends on me or my partner for support.'
        : 'This is my child or a child who depends on me for support.',
      'The child has never had a spouse or common-law partner.',
      'The child has never lived with their own child as a parent.',
      'Leave out foster children. Kinship or close relationship care can qualify even if an agency is involved.',
    ]);
  }
});

test('only applicable follow-ups are shown', () => {
  const entry = { stable: true, ccb: 'yes', cgeb: 'yes' } as const;
  const person = { partner: null, maritalStatus: 'single', birthYear: 2007, birthMonth: 7 } as const;
  expect(householdQuestions(person, entry)).toEqual({ partnerSplitIncome: false, under19Exception: true });
  expect(householdQuestions({ ...person, birthMonth: 6 }, entry).under19Exception).toBe(false);
  expect(householdQuestions(person, { ...entry, cgeb: 'skip' }).under19Exception).toBe(false);
  expect(householdQuestions({ ...person, maritalStatus: 'divorced' }, entry).under19Exception).toBe(false);
  const child = { birthYear: 2023, birthMonth: 3, ccb: true, cgeb: true };
  expect(childQuestions(child, entry)).toEqual({ ccb: true, cgeb: true, disabilityTaxCredit: true, birthdayOnFirst: false });
  expect(childQuestions({ ...child, ccb: false }, entry).disabilityTaxCredit).toBe(false);
  expect(childQuestions({ ...child, birthYear: 2008 }, entry).disabilityTaxCredit).toBe(false);
  for (let month = 1; month <= 12; month++) {
    const birth = { ...child, birthYear: month < 7 ? 2008 : 2007, birthMonth: month };
    expect(childQuestions(birth, entry).birthdayOnFirst).toBe([7, 10, 1, 4].includes(month));
    expect(childQuestions({ ...birth, cgeb: false }, entry).birthdayOnFirst).toBe(false);
    expect(childQuestions(birth, { ...entry, cgeb: 'skip' }).birthdayOnFirst).toBe(false);
  }
});
