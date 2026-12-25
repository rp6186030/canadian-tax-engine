// Schedule 5 pages 2–3 and 5008-PC line 58210. See docs/children-2025.md.
import type { Question } from '../reason';

export const CHILD_SCOPE = {
  childInfirmity: {
    code: 'CHILD_INFIRMITY', cra: 'Schedule 5 and T1 lines 30500 and 31800', lines: [],
    ask: 'Did any listed child depend on others in 2025 because of a mental or physical infirmity? Count it only if it is likely to last for a long and indefinite period and the child needs much more help with personal needs and care than others of the same age. Also answer yes if the child is eligible for the disability tax credit. Leave out temporary illnesses and injuries. Answer yes if you are unsure. Answer no if you listed no children.',
    message: 'A child with an infirmity needs a separate check of caregiver and disability amounts, including lines 30500 and 31800.',
  },
  childSupportPayable: {
    code: 'CHILD_SUPPORT_PAYABLE', cra: 'Schedule 5 page 3, child support', lines: [],
    ask: 'Did you have to pay child support in 2025 for the child you are claiming as an eligible dependant on line 30400 or 58160? Include non-deductible support. Answer yes if you are unsure. Answer no if you are making no such claim.',
    message: 'Required child support needs a separate review, even if both parents had to pay. BrightTax cannot check the exceptions.',
  },
  sharedCustodyDisagreement: {
    code: 'SHARED_CUSTODY_DISAGREEMENT', cra: 'Schedule 5 page 3, shared custody', lines: [],
    ask: 'Is it still undecided or disputed who will claim a child you selected? Include shared custody. If you are claiming the Canada workers benefit, also answer yes if it is still undecided or disputed who counts a child for that benefit, even if neither line 30400 nor line 58210 is claimed. Answer yes if you are unsure. Answer no if you are claiming none of these amounts, if there is nothing to decide, or if everyone agrees who will claim.',
    message: 'BrightTax cannot estimate a disputed child claim. Check who can claim the child and agree before claiming.',
  },
  childAmountExceptions: {
    code: 'CHILD_AMOUNT_EXCEPTIONS', cra: '5008-PC, line 58210', lines: [],
    ask: [
      'Does any of this apply to a child you or your partner counted on SK428 line 58210? Answer yes if you are unsure. Answer no if neither of you claims this amount.',
      '- The child was never under 18 in 2025.',
      '- The child did not live with the claimant at year-end. For a child who died in 2025, use the date of death instead.',
      '- Someone received a payment for the child under the Children’s Special Allowances Act.',
      '- Someone is claiming the child as a spouse or partner on line 58120 or as an eligible dependant on line 58160.',
      '- You and your spouse or common-law partner both claimed line 58210. Only one of you can claim it.',
      '- Both of you qualify but the person with the higher taxable income claimed first. Compare line 26000. If you both qualify, the person with the lower taxable income must claim first. The other can claim any unused amount on Schedule SK(S2).',
    ].join('\n'),
    message: 'Check the child’s age, where they lived, special allowances, other claims and which partner must claim first before using line 58210.',
  },
} as const satisfies Readonly<Record<string, Question>>;
