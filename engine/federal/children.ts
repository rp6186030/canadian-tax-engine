// Schedule 5 page 4 and SK428 page 1 (25). See docs/children-2025.md.
import type { AddedLine } from '../added-lines';
import type { SupportedTaxInput } from '../input/types';
import { cents, floorAtZero, minCents, subtract } from '../money';
import { schedule5Base } from './infirm-adults';
import { ratesFor, show, worksheet } from './worksheet';

function eligible(input: SupportedTaxInput) {
  const i = input.otherDependants.findIndex(person => person.care?.eligibleDependant);
  if (i >= 0) {
    const care = input.otherDependants[i]!.care!;
    const path = `otherDependants[${i}].care`;
    return {
      income: care.netIncome, working: 'Dependant’s net income for all of 2025',
      caregiver: care.eligibleDependant!.caregiver, field: path + '.eligibleDependant.caregiver',
      source: { input: path + '.netIncome' },
      claim: [{ input: path + '.eligibleDependant.meetsConditions' }, { input: path + '.meetsConditions' },
        { input: 'maritalStatus' }, { input: 'questions.childSupportPayable' }, { input: 'questions.sharedCustodyDisagreement' }],
    };
  }
  const index = input.dependentChildren.findIndex(child => child.claim === 'eligibleDependant');
  if (index < 0) return null;
  const path = `dependentChildren[${index}]`;
  return {
    working: 'Child’s net income for all of 2025', caregiver: false, field: 'questions.childInfirmity',
    income: input.dependentChildren[index]!.netIncome,
    source: { input: path + '.netIncome' },
    claim: [{ input: path + '.claim' }, { input: 'eligibleDependantConditions' }, { input: 'maritalStatus' },
      { input: 'questions.childSupportPayable' }, { input: 'questions.sharedCustodyDisagreement' }],
  };
}

export const federalDependant: AddedLine = (input, files) => draft => {
  const person = eligible(input);
  if (!person) return null;
  const s = worksheet(draft.taxYear, 'Schedule 5', 'Line 30400', draft.lines);
  const three = schedule5Base(draft, s, files.federal, false, person.caregiver, person.field);
  const four = s.money('51106', "Dependant's net income from line 23600 of their return", person.income,
    person.working, [person.source]);
  const five = s.money('5', 'Line 3 minus line 4 (if negative, enter "0") Enter this amount on line 30400 of your return.',
    floorAtZero(subtract(three.amount, four.amount)), `${show(three.amount)} minus ${show(four.amount)}, not below zero`, [three, four]);
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('30400', 'Amount for an eligible dependant (complete Schedule 5)',
    five.amount, 'Schedule 5, line 5', [five, ...person.claim]);
};

export const skDependant: AddedLine = (input, files) => draft => {
  const person = eligible(input);
  if (!person) return null;
  const s = worksheet(draft.taxYear, 'SK428', undefined, draft.lines);
  const rates = ratesFor('saskatchewan', files.saskatchewan, draft.taxYear);
  const base = rates.amount('eligibleDependantBase');
  const cap = rates.amount('eligibleDependantMaximum');
  const fourteen = s.money('14', 'Base amount', base.amount, 'Printed base amount', [base]);
  const fifteen = s.money('15', "Your eligible dependant's net income from line 23600 of their return", person.income,
    person.working, [person.source]);
  return s.money('58160', 'Amount for an eligible dependant',
    minCents(cap.amount, floorAtZero(subtract(fourteen.amount, fifteen.amount))),
    `${show(fourteen.amount)} minus ${show(fifteen.amount)}, not below zero and at most ${show(cap.amount)}`,
    [fourteen, fifteen, cap, ...person.claim]);
};

export const skChildren: AddedLine = (input, files) => draft => {
  const claims = input.dependentChildren.flatMap((child, i) =>
    child.claim === 'childAmount' ? [{ input: `dependentChildren[${i}].claim` }] : []);
  if (!claims.length) return null;
  const s = worksheet(draft.taxYear, 'SK428', undefined, draft.lines);
  const perChild = ratesFor('saskatchewan', files.saskatchewan, draft.taxYear).amount('dependentChildAmount');
  const count = s.count('58209', 'Number of children', claims.length, 'Count only children claimed on line 58210',
    [...claims, { input: 'questions.childAmountExceptions' }, { input: 'questions.childSupportPayable' },
      { input: 'questions.sharedCustodyDisagreement' }]);
  return s.money('58210', 'Amount for dependent children born in 2007 or later (complete the chart on the last page)',
    cents(claims.length * perChild.amount), `${claims.length} times ${show(perChild.amount)}`, [count, perChild]);
};
