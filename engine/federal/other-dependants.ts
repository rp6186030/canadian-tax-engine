// T1 p6, Schedule 11 p2 and 5000-D1 p7 (25). See docs/other-dependants-2025.md.
import type { AddedLine } from '../added-lines';
import type { Draft } from '../draft';
import type { SupportedTaxInput } from '../input/types';
import { add, floorAtZero, subtract } from '../money';
import { addLines, federalRates, show, worksheet, type Rates, type Worksheet } from './worksheet';

const conditions = { input: 'otherDependantsConditions' };

export const transferredTuition: AddedLine = (input, files) => draft => {
  const transfers = input.otherDependants.flatMap(({ tuitionTransferred }, i) => tuitionTransferred
    ? [{ amount: tuitionTransferred, input: `otherDependants[${i}].tuitionTransferred` }] : []);
  if (!transfers.length) return null;
  const maximum = federalRates(files.federal, draft.taxYear).amount('tuitionTransferMaximum');
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('32400',
    'Tuition amount transferred from a child or grandchild', add(...transfers.map(t => t.amount)),
    `2025 Schedule 11 line 32700 amounts designated to you: ${transfers.map(t => show(t.amount)).join(' + ')}`,
    [...transfers, conditions, maximum]);
};

export function otherMedical(input: SupportedTaxInput, draft: Draft, t: Worksheet, rates: Rates) {
  const part = 'Line 33199 worksheet';
  const amounts = input.otherDependants.flatMap(({ medicalExpenses, line109 }, i) => {
    if (!medicalExpenses) return [];
    const path = `otherDependants[${i}]`;
    const w = worksheet(draft.taxYear, '5000-D1', `${part}, dependant ${i + 1}`, draft.lines);
    const one = w.money('1', 'Medical expenses for other dependant', medicalExpenses,
      'Eligible expenses for this dependant in the selected 12-month period', [{ input: path + '.medicalExpenses' }, conditions]);
    const two = w.money('2', "For provinces and territories other than Quebec: amount from line 109 of the dependant's return For Quebec: amount from line 113 of the dependant's return",
      line109, 'Dependant’s federal income threshold from line 109 or, for Quebec, line 113',
      [{ input: path + '.line109' }, rates.amount('medicalIncomeMaximum')]);
    return [w.money('3', 'Line 1 minus line 2 (if negative, enter "0")', floorAtZero(subtract(one.amount, two.amount)),
      `${show(one.amount)} minus ${show(two.amount)}, not below zero`, [one, two])];
  });
  if (!amounts.length) return null;
  const total = addLines(worksheet(draft.taxYear, '5000-D1', part, draft.lines), '4',
    'Add the amounts from line 3 of columns 1, 2, and 3 (and others, if any). Enter this amount on line 33199 of your return.', amounts);
  return t.money('33199', 'Allowable amount of medical expenses for other dependants (use Federal Worksheet)',
    total.amount, '5000-D1, Line 33199 worksheet, line 4', [total]);
}
