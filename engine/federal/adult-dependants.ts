// Schedule 5 page 5 and Worksheet SK428 page 1 (25). See docs/adult-dependants-2025.md.
import type { AddedLine } from '../added-lines';
import { floorAtZero, minCents, subtract } from '../money';
import { addLines, ratesFor, show, worksheet } from './worksheet';

const claims = {
  '30450': { key: 'adultCaregiver', label: 'Canada caregiver amount for other infirm dependants age 18 or older (complete Schedule 5)' },
  '58200': { key: 'infirmDependant', label: 'Amount for infirm dependants age 18 or older (use Worksheet SK428)' },
  '58400': { key: 'adultCaregiver', label: 'Caregiver amount (use Worksheet SK428)' },
};

export const adultAmount = (line: keyof typeof claims): AddedLine => (input, files) => draft => {
  const federal = line === '30450';
  const region = federal ? 'federal' : 'saskatchewan';
  const rates = ratesFor(region, files[region], draft.taxYear);
  const { key, label } = claims[line];
  const part = federal ? 'Line 30450' : `Line ${line} worksheet`;
  const amounts = input.otherDependants.flatMap(({ care }, i) => {
    if (!care || !(federal ? care.federalCaregiver : care.saskatchewanAmount === (line === '58200' ? 'infirmDependant' : 'caregiver'))) return [];
    const field = `otherDependants[${i}].care.`;
    const sheet = worksheet(draft.taxYear, federal ? 'Schedule 5' : '5008-D', `${part}, Dependant ${i + 1}`, draft.lines);
    const base = rates.amount(key + 'Base');
    const maximum = rates.amount(key + 'Maximum');
    const one = sheet.money('1', 'Base amount', base.amount, show(base.amount), [base]);
    const two = sheet.money('2', federal ? "Infirm dependant's net income from line 23600 of their return"
      : "Dependant's net income from line 23600 of their return", care.netIncome, 'Dependant’s net income for all of 2025',
      [{ input: field + 'netIncome' }]);
    const cap = show(maximum.amount).replace(/\.00$/, '');
    const three = sheet.money('3', (federal ? 'Allowable amount for this dependant: ' : '')
      + `Line 1 minus line 2 (if negative, enter "0") (maximum ${cap}${federal ? '' : ' per dependant'})`,
      minCents(maximum.amount, floorAtZero(subtract(one.amount, two.amount))),
      `${show(one.amount)} minus ${show(two.amount)}, not below zero and at most ${show(maximum.amount)}`,
      [one, two, maximum, { input: field + (federal ? 'federalCaregiver' : 'saskatchewanAmount') }, { input: field + 'meetsConditions' }]);
    if (federal) return [three];
    // A 58160 for a different child does not belong on this person's row 4.
    return [sheet.money('5', 'Allowable amount for this dependant: line 3 minus line 4 (if negative, enter "0")',
      three.amount, 'Line 3. No amount on line 58160 for this dependant', [three, { input: 'hasDependants' }])];
  });
  if (!amounts.length) return null;
  const total = worksheet(draft.taxYear, federal ? 'Schedule 5' : '5008-D', part, draft.lines);
  const target = worksheet(draft.taxYear, federal ? 'T1' : 'SK428', undefined, draft.lines);
  if (federal) {
    total.count('51120', 'Enter the number of dependants you are claiming this amount for.',
      amounts.filter(a => a.amount > 0).length, 'Count each dependant with a positive amount on line 3 once', amounts);
    return addLines(target, line, label, amounts);
  }
  const six = addLines(total, '6', 'Add the amounts from line 5 of columns 1, 2, and 3 (and others, if any). '
    + `Enter the total from line 6 on line ${line} of your Form SK428.`, amounts);
  return target.money(line, label, six.amount, `5008-D, ${part}, line 6`, [six]);
};
