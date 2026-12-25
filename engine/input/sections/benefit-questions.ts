// Show the common question first. Use householdQuestions and childQuestions in benefits.ts
// to decide which answers to collect. The checklists apply only to the requested benefit.
export const BENEFIT_QUESTIONS = {
  stable: [
    'Are both statements true? Choose Yes, No or Unsure. You can skip benefits and still see your tax estimate.',
    'My marital status has stayed the same since December 31, 2025 and I expect no change through June 2027. A separation counts as a change.',
    'From July 2026 through June 2027, there are no past or expected changes in the children I care for, custody, residence or other benefits.',
  ],
  partnerSplitIncome: [
    'Did your spouse or common-law partner deduct split income from Form T1206 on line 23200 of their 2025 return?',
    'Check even if you claim no tax credits for your partner. Choose Unsure if you cannot tell.',
  ],
  cgebPartner: [
    'Can your spouse or common-law partner be included in the groceries benefit payment? Choose Yes, No or Unsure.',
    'My partner is a Canadian resident for tax purposes at the end of the previous month and the start of each payment month.',
    'At the start of each payment month, my partner is alive.',
    'At that time, my partner is not exempt from Canadian tax as a foreign official, a member of their family or their employee.',
    'At that time, my partner is not confined to a prison or similar institution for at least 90 days in a row.',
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
  disabilityTaxCredit: [
    'Does the CRA’s approval cover all, some or none of the months this child qualifies for the child benefit?',
    'Check the disability tax credit approval on Form T2201 for July 2026 through June 2027. Choose Unsure if you cannot tell.',
  ],
  birthdayOnFirst: 'If this child turns 19 in a month when you could receive the groceries benefit, is their birthday on the first day of that month? Choose Unsure if you cannot tell.',
  under19Exception: [
    'Before July 2026, did you ever have a spouse or common-law partner or live with your own child as a parent?',
    'Either can qualify you for the groceries benefit before you turn 19. Choose Unsure if you cannot tell.',
  ],
} as const;

export function ccbConditions(partner: boolean, children: boolean) {
  if (!children) return [];
  return [
    'Do you meet the child benefit conditions? Choose Yes, No or Unsure. Choose Skip to leave out this estimate.',
    'The person applying is a Canadian resident for tax purposes.',
    'I have filed or will file my 2025 return, even if I had no income.',
    ...(partner ? ['My spouse or common-law partner has filed or will file their 2025 return, even with no income.'] : []),
    partner ? 'For each payment, at least one of us has one of these statuses.' : 'For each payment, I have one of these statuses.',
    'Canadian citizen or permanent resident.',
    'Protected person with a positive decision. A refugee claim alone does not count.',
    'Registered or entitled to register under the Indian Act.',
    'Temporary resident who lived in Canada for the previous 18 months and has a valid permit in month 19.',
    'A temporary resident’s permit cannot say “does not confer status” or “does not confer temporary resident status”.',
  ];
}

export function ccbChildConditions(partner: boolean) {
  return [
    'Does this child count for the child benefit? If unsure, choose Unsure for the child benefit.',
    'The child lives with me and was under 18 at the end of June 2026. The month they turn 18 still counts.',
    partner ? 'My partner or I take primary responsibility for the child’s care while they live with us.'
      : 'I take primary responsibility for the child’s care while they live with me.',
    'Care includes daily needs, medical care and arranging child care.',
    'No Children’s Special Allowance is payable for this child. Kinship or close relationship care can qualify.',
  ];
}

export function cgebConditions(partner: boolean, children: boolean) {
  const who = partner ? 'Check these conditions for yourself first. Then check whether your spouse or common-law partner meets the CRA’s conditions to be included in the payment.'
    : 'Check these conditions for yourself.';
  return [
    'Do you meet the groceries benefit conditions? Choose Yes, No or Unsure. Choose Skip to leave out this estimate.',
    'I have filed or will file my 2025 return, even if I had no income.',
    ...(partner ? ['My return includes or will include my partner’s information and income.'] : []),
    who + (children ? ' Check each child you count too.' : ''),
    'Check the end of the previous month and the start of each payment month. Payments are in July, October, January and April.',
    'I am alive and a Canadian resident for tax purposes.',
    'I am not exempt from Canadian tax as a foreign official, a member of their family or their employee.',
    'I am not confined to a prison or similar institution for at least 90 days in a row.',
  ];
}

export function cgebChildConditions(partner: boolean) {
  return [
    'Does this child count for the groceries benefit? If unsure, choose Unsure for the groceries benefit.',
    'The child lives with me and is under 19 both at the end of the previous month and at the start of the payment month. Count only those quarters.',
    partner ? 'This is my child or a child who depends on me or my partner for support.'
      : 'This is my child or a child who depends on me for support.',
    'At those times the child is alive and a Canadian resident for tax purposes.',
    'The child is not exempt from Canadian tax as a foreign official, a member of their family or their employee.',
    'The child is not confined to a prison or similar institution for at least 90 days in a row.',
    'The child has never had a spouse or common-law partner.',
    'The child has never lived with their own child as a parent.',
    'Leave out foster children. Kinship or close relationship care can qualify even if an agency is involved.',
  ];
}
