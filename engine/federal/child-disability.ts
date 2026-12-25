// Schedule 5 page 6, 5000-D1 page 6 and 5008-D page 2 (25). See docs/child-disability-2025.md.
import type { AddedLine } from '../added-lines';
import { EntryError } from '../entry-error';
import type { ChildTransfer } from '../input/sections/childDisability';
import { add, cents, floorAtZero, minCents, subtract, ZERO } from '../money';
import { addLines, federalRates, ratesFor, show, worksheet, type LineAmount, type Rates, type Worksheet } from './worksheet';

const path = (i: number) => `dependentChildren[${i}].disability`;

export const childCaregiver: AddedLine = (input, files) => draft => {
  const claims = input.dependentChildren.flatMap(({ disability }, i) => disability?.caregiverAmount
    ? [path(i)] : []);
  if (!claims.length) return null;
  const t = worksheet(draft.taxYear, 'T1', undefined, draft.lines);
  const unit = federalRates(files.federal, draft.taxYear).amount('childCaregiver');
  const n = claims.length;
  const sources = claims.flatMap(field => [{ input: field + '.caregiverAmount' }, { input: field + '.meetsConditions' }]);
  const count = t.count('30499', 'Number of children you are claiming this amount for', n,
    'Count each child claimed on line 30500 once', [...sources, { input: 'questions.childInfirmity' },
      { input: 'questions.sharedCustodyDisagreement' }]);
  return t.money('30500', 'Canada caregiver amount for infirm children under 18 years of age (see Schedule 5)',
    cents(n * unit.amount), `${n} times ${show(unit.amount)}`, [count, unit]);
};

function allowance(s: Worksheet, rates: Rates, person: ChildTransfer | Omit<ChildTransfer, 'careExpenses'>, field: string) {
  const federal = s.form === '5000-D1';
  const entry = (key: keyof ChildTransfer) => ({ input: field + '.transfer.' + key });
  const printed = (row: string, label: string, key: string) => {
    const value = rates.amount('childDisability' + key);
    return s.money(row, label, value.amount, show(value.amount), [value]);
  };
  const difference = (row: string, a: LineAmount, b: LineAmount) =>
    s.money(row, `Line ${a.ref.line} minus line ${b.ref.line} (if negative, enter "0")`,
      floorAtZero(subtract(a.amount, b.amount)), `${show(a.amount)} minus ${show(b.amount)}, not below zero`, [a, b]);
  const base = printed('1', 'Base amount', 'Base');
  const under18 = Object.hasOwn(person, 'careExpenses') && 'careExpenses' in person;
  const who = under18 ? 'Child' : 'Dependant';
  const ageRule = 'If the dependant was under 18 years of age on December 31, 2025, enter the amount from line 6. If the dependant was 18 years of age or older, enter "0".';
  const less = 'Line 2 minus line 5 (if negative, enter "0")';
  const conditions = { input: field + '.meetsConditions' };
  let supplement: LineAmount;
  if (!under18) {
    supplement = s.money(federal ? '7' : '6', federal ? ageRule : less, ZERO,
      'Age 18 or older at year-end, so enter zero', [conditions]);
  } else {
    const two = printed('2', federal ? 'Maximum supplement' : 'Maximum amount', 'Supplement');
    const three = s.money('3', federal
      ? 'Total of child care and attendant care expenses for your dependant that you or another person claimed'
      : 'Total child care and attendant care expenses for this dependant claimed by you or another person',
      person.careExpenses, 'Total claimed for this child by everyone', [entry('careExpenses')]);
    const four = printed('4', federal ? 'Threshold for child care and attendant care expenses'
      : 'Threshold for child and attendant care expenses', 'Threshold');
    const five = difference('5', three, four);
    const six = difference('6', two, five);
    supplement = federal ? s.money('7', ageRule, six.amount, 'Under 18 at year-end, so use line 6', [six, conditions]) : six;
  }
  const maximum = rates.amount('childDisabilityMaximum');
  const full = s.money(federal ? '8' : '7',
    `Line 1 plus line ${supplement.ref.line} (maximum ${show(maximum.amount).replace(/\.00$/, '')})`,
    minCents(add(base.amount, supplement.amount), maximum.amount),
    `${show(base.amount)} plus ${show(supplement.amount)}, at most ${show(maximum.amount)}`, [base, supplement, maximum]);
  const credits = federal
    ? s.money('9', "For provinces and territories other than Quebec: amount from line 98 of your dependant's return",
      person.line98, `${who}’s T1 line 98`, [entry('line98')])
    : s.money('8', "Enter the amount from line 35 of the dependant's Form SK428.",
      person.saskatchewanRow35, `${who}’s SK428 line 35`, [entry('saskatchewanRow35')]);
  if (BigInt(full.amount) + BigInt(credits.amount) > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new EntryError(entry(federal ? 'line98' : 'saskatchewanRow35').input,
      `The total on the disability worksheet is too large. Check the ${who.toLowerCase()}’s credits.`);
  }
  const total = addLines(s, federal ? '10' : '9', federal ? 'Line 8 plus line 9' : 'Line 7 plus line 8', [full, credits]);
  const income = s.money(federal ? '11' : '10', "Dependant's taxable income from line 26000 of their return",
    person.taxableIncome, `${who}’s T1 line 26000`, [entry('taxableIncome')]);
  const unused = difference(federal ? '12' : '11', total, income);
  return s.money(federal ? '13' : '12', 'Allowable amount for this dependant', minCents(full.amount, unused.amount),
    `Lesser of ${show(full.amount)} and ${show(unused.amount)}`, [full, unused, conditions]);
}

export const disabilityTransfer = (region: 'federal' | 'saskatchewan'): AddedLine => (input, files) => draft => {
  const federal = region === 'federal';
  const rates = ratesFor(region, files[region], draft.taxYear);
  const claims = input.dependentChildren.flatMap(({ disability }, i) => {
    if (!disability?.transfer) return [];
    const sheet = worksheet(draft.taxYear, federal ? '5000-D1' : '5008-D', `Child ${i + 1}`, draft.lines);
    return [allowance(sheet, rates, disability.transfer, path(i))];
  });
  // If every listed child has a worksheet, row 3 across them must cover at least
  // both known deductions. Other payers and attendant care can make it higher.
  if (federal && claims.length && input.childCare?.expenses && claims.length === input.dependentChildren.length) {
    const claimed = BigInt(draft.get('T1', '21400').amount) + BigInt(input.childCare.otherPerson?.claimed ?? 0);
  if (!claims.length) return null;
  // If every listed child has a worksheet, row 3 across them must cover at least this
  // person's own deduction. The other person's claim can be for a child not listed here,
  // so the checklist asks about it instead (#145).
  if (federal && input.childCare?.expenses && claims.length === input.dependentChildren.length) {
    const claimed = BigInt(draft.get('T1', '21400').amount);
    const reported = input.dependentChildren.reduce((sum, child) => sum + BigInt(child.disability!.transfer!.careExpenses), 0n);
    if (reported < claimed) throw new EntryError('dependentChildren',
      'Include all the child care you are claiming on line 21400 for these children in their care expenses. Use the amount after the limits, from line 9 or 14 of Form T778.');
  }
  input.otherDependants.forEach(({ care }, i) => {
    if (!care?.transfer) return;
    const sheet = worksheet(draft.taxYear, federal ? '5000-D1' : '5008-D', `Dependant ${i + 1}`, draft.lines);
    claims.push(allowance(sheet, rates, care.transfer, `otherDependants[${i}].care`));
  });
  if (!claims.length) return null;
  return addLines(worksheet(draft.taxYear, federal ? 'T1' : 'SK428', undefined, draft.lines), federal ? '31800' : '58480',
    `Disability amount transferred from a dependant (use ${federal ? 'Federal Worksheet' : 'Worksheet SK428'})`, claims);
};
