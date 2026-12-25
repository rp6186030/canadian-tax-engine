// Schedule 5 pages 2–4 and SK428 rows 14–18 (25). See docs/children-2025.md.
import { CHILD_DISABILITY_QUESTIONS, disabilityReasons, readChildDisability, type ChildDisability } from './childDisability';
import sk from '../../../data/2025/saskatchewan.json';
import { formatDollars, parseDollars, type Cents } from '../../money';
import { reasonAt, type Section } from '../section';
import type { TaxInput, UnsupportedReason } from '../types';

export const CHILD_QUESTIONS = {
  disability: CHILD_DISABILITY_QUESTIONS,
  dependentChildren: [
    'Which dependent children did you have in 2025?',
    '- List each child born in 2007 or later once, including a child who turned 18 in 2025 or was born in December 2025.',
    '- Include children your spouse or common-law partner claims. Leave the list empty if there are none.',
    '- Leave out a child living only with the other parent if neither you nor your current partner claims the child.',
    '- If unsure, check with the CRA before continuing. Do not enter names, birth dates or identification numbers.',
  ].join('\n'),
  netIncome: [
    'What was this child’s net income on line 23600 for all of 2025?',
    '- If they did not file, use what they would have reported. Enter 0.00 for zero.',
    '- Include any universal child care benefit lump sum you chose to report on their return.',
    '- If unsure, check their return or ask the CRA before continuing.',
  ].join('\n'),
  claim: [
    'Which amount do you want to claim for this child?',
    '- Eligible dependant (lines 30400 and 58160). Choose only one person across both lists. BrightTax can estimate this only if you had no spouse or common-law partner at year-end.',
    `- Leave out the eligible dependant claim on this list if the child’s net income was ${formatDollars(parseDollars(sk.values.eligibleDependantBase.amount)).replace(/\.00$/, '')} or more.`,
    '- If a child turned 18 in 2025 and depended on you because of an infirmity, use adult care under other dependants for the eligible dependant claim. Choose neither here if you make that claim there.',
    '- Saskatchewan child amount (line 58210). Check the conditions below. You cannot claim both amounts for the same child.',
    '- Neither. Choose this if your partner claims the child or if you are unsure. Check before filing.',
  ].join('\n'),
  eligibleDependantConditions: [
    'Are all these statements true for your eligible dependant? Answer no if you are unsure or are making no such claim.',
    '- At some point in 2025, while this child was under 18, you helped pay their living expenses or other financial needs and lived with them in a home you maintained.',
    '- At that time you had no spouse or common-law partner, or you lived apart and neither of you supported the other.',
    '- The child was more than a visitor. Time away at school counts if they normally live with you outside school. Your child need not live in Canada.',
    '- This is your child by blood, marriage, common-law partnership or adoption. They are not your spouse or common-law partner.',
    '- You are not claiming a spouse or common-law partner amount. Nobody else is claiming this child on line 30300 or 30400, or on SK428 line 58120 or 58160.',
    '- Nobody else in your household is claiming an eligible dependant. You are not splitting this claim.',
    '- If anyone else could claim this child, they agreed that you will claim. Answer the separate child support question even if you both pay support.',
  ].join('\n'),
};

const choices = ['eligibleDependant', 'childAmount', 'none'] as const;
type Child = { readonly netIncome: Cents; readonly claim: typeof choices[number]; readonly disability: ChildDisability | null };

export const eligibleDependantConditions: Section<boolean> = {
  none: false,
  read: (reader, raw, path) => typeof raw === 'boolean' ? raw : reader.fail(path, 'Answer yes or no.'),
  reasons: () => [], warnings: () => [], feeds: () => [],
};

export const dependentChildren: Section<readonly Child[]> = {
  none: [],
  read: (reader, raw, path, otherYear) => {
    if (!Array.isArray(raw)) return reader.fail(path, 'List your dependent children or enter an empty list if you have none.');
    const children: Child[] = [];
    let eligible = false;
    for (let i = 0; i < raw.length; i++) {
      const field = `${path}[${i}]`;
      const child = reader.object(Object.hasOwn(raw, i) ? raw[i] : undefined, field, ['netIncome', 'claim', 'disability']);
      if (!child) return undefined;
      const netIncome = reader.requiredMoney(child, 'netIncome', field);
      const claim = reader.choice(child, 'claim', field, choices);
      if (claim === 'eligibleDependant' && !otherYear) {
        if (eligible) reader.fail(field + '.claim', 'Choose only one eligible dependant.');
        eligible = true;
      }
      const disability = readChildDisability(reader, child, field, netIncome, otherYear);
      if (netIncome !== undefined && claim !== undefined && disability !== undefined) children.push({ netIncome, claim, disability });
    }
    return children;
  },
  reasons: (children, field) => children.flatMap((child, i) => disabilityReasons(child.disability, `${field}[${i}].disability`)),
  warnings: (children, field) => children.length === 0 ? [] : [
    ...children.flatMap(({ disability }, i) => disability && (!disability.caregiverAmount || !disability.transfer) ? [{
      field: `${field}[${i}].disability`, code: 'CHILD_DISABILITY_CHECK',
      message: 'Check any child amounts you left out. The caregiver amount on line 30500 and an unused disability amount on lines 31800 and 58480 have different rules. You may be able to lower your tax.',
    }] : []),
    ...(children.some(child => child.disability?.transfer) ? [{
      field, code: 'CHILD_DISABILITY_TRANSFER',
      message: 'These credits can only reduce tax to zero. If you cannot use the full transfer, check whether another eligible person could claim some of it. If you claim line 30400 for the child, only you can claim their unused disability amount.',
    }] : []),
    ...(children.some(child => child.disability?.caregiverAmount) ? [{
      field, code: 'CHILD_CAREGIVER_PROOF',
      message: 'Unless the CRA has approved Form T2201 for the period, it may ask for a signed statement from a medical practitioner. It should describe when the infirmity began, how long it is expected to last and the extra help the child needs.',
    }] : []),
    { field, code: 'CHILD_CARE_OMITTED', message: 'Child care expenses are left out. Check Form T778 and line 21400. A deduction could lower your tax.' },
    { field, code: 'ACTIVE_FAMILIES_OMITTED', message: 'The Saskatchewan active families benefit is left out. Check your activity receipts and Form SK479, line 59800.' },
    { field, code: 'CANADA_CHILD_BENEFIT', message: 'File on time for the Canada child benefit, even with no income. Your spouse or common-law partner must file too if you have one.' },
    { field, code: 'CHILD_CLAIMS_CHECK', message: 'Check for missed child amounts. If you had no partner at year-end, compare lines 30400 and 58160 with line 58210 for each qualifying child. A different choice may lower your tax. Complete the child chart on SK428 for line 58210.' },
  ],
  feeds: () => [],
};

export function childReasons(input: TaxInput) {
  const reasons: UnsupportedReason[] = [];
  if (!input.dependentChildren.length) return reasons;
  const index = input.dependentChildren.findIndex(child => child.claim === 'eligibleDependant');
  if (index < 0) return reasons;
  if (input.partner) reasons.push(reasonAt(`dependentChildren[${index}].claim`, {
    code: 'ELIGIBLE_DEPENDANT_PARTNER', cra: 'Schedule 5, line 30400',
    message: 'BrightTax cannot estimate an eligible dependant claim if you had a spouse or common-law partner at year-end. Check whether you can claim the Saskatchewan child amount instead.',
  }));
  // At the provincial base or higher, neither credit can be positive.
  else if (!input.eligibleDependantConditions && input.dependentChildren[index]!.netIncome < parseDollars(sk.values.eligibleDependantBase.amount)) {
    reasons.push(reasonAt('eligibleDependantConditions', {
      code: 'ELIGIBLE_DEPENDANT_CONDITIONS', cra: 'Schedule 5 pages 2 and 3 and SK428 line 58160',
      message: 'Confirm every eligible dependant condition or choose another option for this child.',
    }));
  }
  return reasons;
}
