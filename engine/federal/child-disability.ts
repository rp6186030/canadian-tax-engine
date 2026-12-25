// Schedule 5 page 6, 5000-D1 page 6 and 5008-D page 2 (25). See docs/child-disability-2025.md.
import type { AddedLine } from '../added-lines';
import { EntryError } from '../entry-error';
import type { ChildTransfer } from '../input/sections/childDisability';
import { add, cents, floorAtZero, minCents, subtract } from '../money';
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

function allowance(s: Worksheet, rates: Rates, child: ChildTransfer, field: string) {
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
  const two = printed('2', federal ? 'Maximum supplement' : 'Maximum amount', 'Supplement');
  const three = s.money('3', federal
    ? 'Total of child care and attendant care expenses for your dependant that you or another person claimed'
    : 'Total child care and attendant care expenses for this dependant claimed by you or another person',
    child.careExpenses, 'Total claimed for this child by everyone', [entry('careExpenses')]);
  const four = printed('4', federal ? 'Threshold for child care and attendant care expenses'
    : 'Threshold for child and attendant care expenses', 'Threshold');
  const five = difference('5', three, four);
  const six = difference('6', two, five);
  const supplement = federal ? s.money('7',
    'If the dependant was under 18 years of age on December 31, 2025, enter the amount from line 6. If the dependant was 18 years of age or older, enter "0".',
    six.amount, 'Under 18 at year-end, so use line 6', [six, { input: field + '.meetsConditions' }]) : six;
  const maximum = rates.amount('childDisabilityMaximum');
  const full = s.money(federal ? '8' : '7',
    `Line 1 plus line ${supplement.ref.line} (maximum ${show(maximum.amount).replace(/\.00$/, '')})`,
    minCents(add(base.amount, supplement.amount), maximum.amount),
    `${show(base.amount)} plus ${show(supplement.amount)}, at most ${show(maximum.amount)}`, [base, supplement, maximum]);
  const credits = federal
    ? s.money('9', "For provinces and territories other than Quebec: amount from line 98 of your dependant's return",
      child.line98, 'Child’s T1 line 98', [entry('line98')])
    : s.money('8', "Enter the amount from line 35 of the dependant's Form SK428.",
      child.saskatchewanRow35, 'Child’s SK428 line 35', [entry('saskatchewanRow35')]);
  if (BigInt(full.amount) + BigInt(credits.amount) > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new EntryError(entry(federal ? 'line98' : 'saskatchewanRow35').input,
      'The total on the disability worksheet is too large. Check the child’s credits.');
  }
  const total = addLines(s, federal ? '10' : '9', federal ? 'Line 8 plus line 9' : 'Line 7 plus line 8', [full, credits]);
  const income = s.money(federal ? '11' : '10', "Dependant's taxable income from line 26000 of their return",
    child.taxableIncome, 'Child’s T1 line 26000', [entry('taxableIncome')]);
  const unused = difference(federal ? '12' : '11', total, income);
  return s.money(federal ? '13' : '12', 'Allowable amount for this dependant', minCents(full.amount, unused.amount),
    `Lesser of ${show(full.amount)} and ${show(unused.amount)}`, [full, unused, { input: field + '.meetsConditions' }]);
}

export const childTransfer = (region: 'federal' | 'saskatchewan'): AddedLine => (input, files) => draft => {
  const federal = region === 'federal';
  const rates = ratesFor(region, files[region], draft.taxYear);
  const claims = input.dependentChildren.flatMap(({ disability }, i) => {
    if (!disability?.transfer) return [];
    const sheet = worksheet(draft.taxYear, federal ? '5000-D1' : '5008-D', `Child ${i + 1}`, draft.lines);
    return [allowance(sheet, rates, disability.transfer, path(i))];
  });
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
  return addLines(worksheet(draft.taxYear, federal ? 'T1' : 'SK428', undefined, draft.lines), federal ? '31800' : '58480',
    `Disability amount transferred from a dependant (use ${federal ? 'Federal Worksheet' : 'Worksheet SK428'})`, claims);
};
