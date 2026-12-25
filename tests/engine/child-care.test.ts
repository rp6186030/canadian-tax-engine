// Invented examples worked in cents from T778, T1, SK428 and T691 E (25).
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false]));
const z = '0.00';
const max = '90071992547409.91';
type Fields = Record<string, unknown>;
const child = { netIncome: z, claim: 'none' };
const tips = (tips: string, occasionalEarnings = z) => ({ tips, occasionalEarnings, meetsConditions: true });
const care = { childrenBorn2019OrLater: 1, childrenBorn2009To2018: 1, expenses: '10000.00', otherPerson: null, meetsConditions: true };
const other = (netIncome: string, claimed = z, weeks = 0, partTimeMonths = 0) =>
  ({ netIncome, claimed, situation: { weeks, partTimeMonths } });
const run = (childCare: unknown, changes: Fields = {}) => calculateReturn({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, questions, dependentChildren: [child, child],
  otherEmploymentIncome: tips('50000.00'), childCare, ...changes,
}, files);
const t = (line: string) => ({ form: 'T1' as const, line });
const f = (line: string) => ({ form: 'T778' as const, line });
function estimate(claim: unknown, changes?: Fields) {
  const answer = run(claim, changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const amount = (line: string) => moneyAt(answer.result, t(line));
  const row = (line: string) => moneyAt(answer.result, f(line));
  const note = (code: string) => answer.checklist.find(item => item.code === code)?.message;
  const ledger = answer.result.lines.filter(({ ref }) => ref.form === 'T778' || ref.line === '21400');
  return { ...answer, row, amount, ledger, note };
}
const src = (name: string) => ({ kind: 'input', name });
const field = (key: string) => src('childCare.' + key);
const prior = (ref: object) => ({ kind: 'line', ref });
const rate = (name: string) => ({ kind: 'rate', jurisdiction: 'federal', year: 2025, id: 'childCare' + name });
const money = (ref: object, label: string, amount: number, working: string, ...basis: object[]) =>
  ({ ref, label, value: { kind: 'money', amount }, working, basis });
const finish = (row: string, amount: number) => money(t('21400'), 'Child care expenses (complete Form T778)', amount,
  'Form T778, line ' + row, prior(f(row)), src('questions.childCareStudy'));
const sixSources = [field('meetsConditions'), rate('EarnedNumerator'), rate('EarnedDenominator')];
const eight = 'Enter the amount that the other person with the higher net income entered on line 21400 of their 2025 return.';
const compare = [field('otherPerson.netIncome'), prior(t('15000')), prior(t('20800'))];
const net = 'Net income before lines 21400 and 23500 is $50,000.00 minus $0.00, not below zero. $50,000.00 is ';

test('Parts A and B, two age groups, no other person and tax after the claim', () => {
  // 8000 + 5000 = 13000. 50000 × 2/3 = 33333.33. Expenses of 10000 are least.
  const { ledger, amount, outcome, note } = estimate(care);
  expect(ledger).toEqual([
    money(f('67950'), 'Total', 1000000, 'Eligible child care expenses paid for 2025',
      field('expenses'), field('meetsConditions'), src('questions.childCareOvernight'), src('questions.childCareAbroad')),
    money(f('1'), 'Number of eligible children born in 2019 or later whom the disability amount cannot be claimed for',
      800000, '1 times $8,000.00', field('childrenBorn2019OrLater'), rate('Younger')),
    money(f('67960'), 'Number of eligible children born in 2025 or earlier whom the disability amount can be claimed for (2)',
      0, 'No eligible child qualifies for the disability amount', src('questions.childCareDisability')),
    money(f('3'), 'Number of eligible children born in 2009 to 2018 (and born in 2008 or earlier with a mental or physical infirmity whom the disability amount cannot be claimed for)',
      500000, '1 times $5,000.00', field('childrenBorn2009To2018'), rate('Older')),
    money(f('4'), 'Add lines 1 to 3.', 1300000, '$8,000.00 + $0.00 + $5,000.00. Any other line in this total is blank',
      prior(f('1')), prior(f('67960')), prior(f('3'))),
    money(f('5'), 'Enter the amount from line 67950.', 1000000, 'Line 67950', prior(f('67950'))),
    money(f('6'), 'Enter your earned income.', 3333333, '($50,000.00) times 2/3. Exclude business losses', prior(t('10400')), ...sixSources),
    money(f('7'), 'Enter whichever amount is the least: line 4, line 5 or line 6.', 1000000,
      'Least of $13,000.00, $10,000.00 and $33,333.33', prior(f('4')), prior(f('5')), prior(f('6'))),
    money(f('8'), eight, 0, 'You chose no other person for this claim, so zero', field('otherPerson')),
    money(f('9'), 'Allowable deduction', 1000000, '$10,000.00 minus $0.00, not below zero', prior(f('7')), prior(f('8'))),
    finish('9', 1000000),
  ]);
  expect(note('CHILD_CARE_OMITTED')).toBeUndefined();
  expect(note('CHILD_CARE_LIMIT')).toBeUndefined();
  expect(note('CHILD_CARE_67954')).toBe('Fill in box 67954 on Form T778 for costs incurred while a child aged 6 or younger at year-end lived with you.');
  expect(note('CHILD_CARE_RECEIPTS')).toBe('Keep receipts and get the SIN of any individual caregiver for Form T778. Do not enter it here. Attach the form if filing on paper. Check employer duties for care in your home.');
  // T1 tax 14.5% × 40000 less 14.5% × (16129 + 1471) = 3248.
  // SK tax 10.5% × 40000 less 10.5% × 19491 = 2153.44. Tax fell by 25% × 10000.
  expect(amount('15000')).toBe(5000000);
  expect(amount('23300')).toBe(1000000);
  for (const id of ['23400', '23600', '26000']) expect(amount(id)).toBe(4000000);
  expect(amount('42000')).toBe(324800);
  expect(amount('42800')).toBe(215344);
  expect(estimate(null).outcome).toEqual({ kind: 'balanceOwing', amount: 790144 });
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 540144 });
  expect(estimate(care, { taxInstalments: '8000.00' }).outcome).toEqual({ kind: 'refund', amount: 259856 });
});

test('the other person earns one cent more, or exactly the same', () => {
  // Row 8 uses only the higher earner’s claim. Row 9 = 10000 − 123.45.
  const lower = estimate({ ...care, otherPerson: other('50000.01', '123.45') });
  expect(lower.ledger.slice(8)).toEqual([
    money(f('8'), eight, 12345, net + 'lower than $50,000.01. Use the other person’s claim', ...compare, field('otherPerson.claimed')),
    money(f('9'), 'Allowable deduction', 987655, '$10,000.00 minus $123.45, not below zero', prior(f('7')), prior(f('8'))),
    finish('9', 987655),
  ]);
  expect(lower.note('CHILD_CARE_LIMIT')).toBe('The deduction is less than the costs entered. Check the child counts and earned income on Form T778. Check line 8 only if you entered someone with higher net income.');
  const equal = estimate({ ...care, otherPerson: other('50000.00') });
  expect(equal.ledger[8]).toEqual(money(f('8'), eight, 0, net + 'equal to $50,000.00. You agreed to claim, so the other claim is zero', ...compare, field('otherPerson.claimed')));
  expect(equal.amount('21400')).toBe(1000000);
});

test('one cent higher skips 8 and 9 and uses Part C', () => {
  // 13000 × 2.5% = 325. Two weeks and three separate months allow 650 + 975.
  const answer = estimate({ ...care, otherPerson: other('49999.99', z, 2, 3) });
  expect(answer.ledger.slice(8)).toEqual([
    money(f('10'), 'Enter the amount from line 4.', 32500, net + 'higher than $49,999.99. $13,000.00 times 2.5%',
      prior(f('4')), rate('PeriodRate'), ...compare),
    money(f('11'), 'Multiply the amount on line 10 by the number of weeks in 2025 that b) to f) applied.',
      65000, '$325.00 times 2 weeks', prior(f('10')), field('otherPerson.situation.weeks')),
    money(f('12'), 'Multiply the amount on line 10 by the number of months in 2025 that a) applied (except for any month that includes a week used to calculate the amount on line 11).',
      97500, '$325.00 times 3 months', prior(f('10')), field('otherPerson.situation.partTimeMonths')),
    money(f('67980'), 'Line 11 plus line 12', 162500, '$650.00 + $975.00. Any other line in this total is blank', prior(f('11')), prior(f('12'))),
    money(f('14'), 'Allowable deduction', 162500, 'Lesser of $10,000.00 and $1,625.00', prior(f('7')), prior(f('67980'))),
    finish('14', 162500),
  ]);
  expect(answer.note('CHILD_CARE_LIMIT')).toBe('Part C allows less than the costs entered. Check that you lived together at some point in 2025 and again in the first 60 days of 2026. If so, check both copies of Form T778. The other person may be able to claim some of the rest.');
});

// At $325 per period line 14 is capped by $10,000 on line 7.
test.each([[0, 0, 0], [0, 1, 32500], [0, 12, 390000], [1, 0, 32500], [30, 0, 975000], [31, 0, 1000000], [53, 0, 1000000]] as const)(
  'Part C with %i weeks and %i months', (weeks, months, claim) => {
    const answer = estimate({ ...care, otherPerson: other(z, z, weeks, months) });
    expect(answer.amount('21400')).toBe(claim);
    if (!claim) expect(answer.note('CHILD_CARE_LIMIT')).toBe('You have the higher net income and no qualifying weeks or months in Part C. Your deduction is zero. Did the person you entered live with you at some point in 2025 and again in the first 60 days of 2026? If yes, they may be able to claim. If no, remove them and check your costs.');
  });

// Lines 4, 5, 6 and 7. A cent either side of $12,000 changes 2/3 by a rounded cent.
// 11999.98 gives 7999.98666..., which rounds up once to 7999.99.
test.each([
  ['12000.01', '7999.99', 800001, 799999], ['12000.01', '8000.00', 800001, 800000],
  ['12000.01', '8000.01', 800001, 800000], ['12000.00', '8000.00', 800000, 800000],
  ['11999.99', '8000.01', 799999, 799999], ['11999.98', '8000.00', 799999, 799999],
  ['11999.99', '7999.98', 799999, 799998], ['11999.99', '7999.99', 799999, 799999],
  ['11999.99', '8000.00', 799999, 799999], ['0.01', '0.02', 1, 1], ['0.02', '0.01', 1, 1],
] as const)('earned %s and spent %s', (pay, expenses, limit, deduction) => {
  const { row, amount } = estimate({ ...care, childrenBorn2009To2018: 0, expenses }, { otherEmploymentIncome: tips(pay) });
  expect(row('4')).toBe(800000);
  expect(row('6')).toBe(limit);
  expect(row('7')).toBe(deduction);
  expect(amount('21400')).toBe(deduction);
});

test('row 9 never deducts a negative amount, even when the other claim exceeds this person’s earnings limit', () => {
  // 300 × 2/3 = 200. The higher earner can claim more than 200.
  for (const [claimed, expected] of [['199.99', 1], ['200.00', 0], ['200.01', 0]] as const) {
    const answer = estimate({ ...care, otherPerson: other('70000.00', claimed) }, { otherEmploymentIncome: tips('300.00') });
    expect(answer.amount('21400')).toBe(expected);
    if (!expected) expect(answer.note('CHILD_CARE_LIMIT')).toBe('The claim on line 8 of Form T778 already uses your limit. Your deduction is zero. Check that the person you entered lived with you at some point in 2025 and again in the first 60 days of 2026.');
  }
});

const t4 = (fields: Fields = {}) => ({
  box10: 'SK', box14: '50000.00', box16: null, box16A: null, box18: null, box20: null, box22: null,
  box24: z, box26: z, box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null,
  box55: null, hasOtherBoxesOrCodes: false, ...fields,
});
const business = (kind: string, sales: string, supplies = z) => ({
  kind, sales, otherIncome: z, goodsSold: null, homeOffice: null, meetsConditions: true,
  expenses: { advertising: z, meals: z, badDebts: z, insurance: z, interestAndBankCharges: z, taxesLicencesMemberships: z,
    office: z, supplies, professionalFees: z, management: z, rent: z, repairs: z, salaries: z, propertyTaxes: z,
    travel: z, utilities: z, fuel: z, delivery: z, other: z },
});
const investments = (otherExpenses: string) => ({ carryingCharges: z, interestExpenses: z, otherExpenses, meetsConditions: true });
const invalid = (claim: unknown, field: string, changes?: Fields) => {
  const answer = run(claim, changes);
  expect(answer).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field })] });
  expect(JSON.stringify(answer)).not.toContain('PrivateMarker');
  expect(JSON.stringify(answer)).not.toContain(max);
};
const blocked = (claim: Fields, changes: Fields, code: string) =>
  expect(run(claim, changes)).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code })] });

test('T778 page 2 includes tips, occasional pay, disability benefits, taxable awards and apprenticeship grants only once', () => {
  const answer = estimate(care, {
    otherEmploymentIncome: tips('300.00', '30.00'),
    t4aP: { box14: null, box15: '600.00', box16: '900.00', box18: null, box19: null, box20: '1500.00', box22: null },
    t4aSlips: [{ box105: '800.00', box042: '700.00', box130: '90.00', hasOtherBoxes: false },
      { box028: '200.00', box130: '180.00', hasOtherBoxes: false }],
    otherInterest: { noSlip: '500.00', creditedNotReceived: z, onTaxRefund: z },
  });
  // CPP survivor benefits, RESP, other income and interest excluded. Taxable award = 800 − 500.
  // (330 + 900 + 300 + 90 + 180) × 2/3 = 1200.
  expect(answer.ledger.find(r => r.ref.line === '6')).toEqual(money(f('6'), 'Enter your earned income.', 120000,
    '($330.00 + $900.00 + $300.00 + $90.00 + $180.00) times 2/3. Exclude business losses',
    prior(t('10400')), prior(t('11410')), prior(t('13010')), src('t4aSlips[0].box130'), src('t4aSlips[1].box130'), ...sixSources));
  expect(answer.amount('21400')).toBe(120000);
  expect(estimate(care, { otherEmploymentIncome: null }).ledger.find(r => r.ref.line === '6')).toEqual(
    money(f('6'), 'Enter your earned income.', 0, '($0.00) times 2/3. Exclude business losses', ...sixSources));
});

test.each(['business', 'professional', 'commission'])('row 6 counts only positive %s income', kind => {
  // $900 sales less $300 supplies plus $300 in tips = $900, two thirds is $600.
  expect(estimate(care, { selfEmployment: business(kind, '900.00', '300.00'), otherEmploymentIncome: tips('300.00') }).row('6')).toBe(60000);
  // $50,000 T4 + $1,000 tips, excluding $500 loss even though it reduces 15000.
  const loss = estimate(care, { selfEmployment: business(kind, z, '500.00'), t4Slips: [t4()], otherEmploymentIncome: tips('1000.00') });
  expect(loss.amount('15000')).toBe(5050000);
  expect(loss.ledger.find(r => r.ref.line === '6')).toEqual(money(f('6'), 'Enter your earned income.', 3400000,
    '($50,000.00 + $1,000.00) times 2/3. Exclude business losses', prior(t('10100')), prior(t('10400')), ...sixSources));
});

test('compare after both earlier and later deductions and retain the printed order', () => {
  // 50000 − 100 dues − 1000 moving − 50 carrying costs = 48850. Subtracting care first would reverse the comparison.
  const changes = {
    t4Slips: [t4({ box44: '100.00' })], otherEmploymentIncome: null, investmentExpenses: investments('50.00'),
    movingExpenses: {
      oldHomeToNewWorkKm: '50', newHomeToNewWorkKm: '10', transportationAndStorage: z, travel: '1000.00',
      travelAccommodation: z, travelMeals: z, temporaryAccommodation: z, temporaryMeals: z, leaseCancellation: z,
      incidentalCosts: z, vacantHomeCosts: z, realEstateCommission: z, sellingLegalFees: z, advertising: z,
      otherSellingCosts: z, buyingLegalFees: z, transferTaxes: z, soldOldHomeBecauseOfMove: false,
      reimbursementNotInIncome: z, newWorkIncome: '50000.00', newWorkDeductions: '100.00', meetsConditions: true,
    },
  };
  const higher = estimate({ ...care, otherPerson: other('48849.99', z, 1) }, changes);
  expect(higher.amount('21400')).toBe(32500);
  expect(higher.amount('23300')).toBe(147500);
  expect(higher.amount('23400')).toBe(4852500);
  // Schedule 8 (25) pages 5–6: no pensionable pay or contributions, line 24 = 0. Part 3b, line 48 feeds 22215.
  expect(higher.ledger[8]?.basis).toEqual([prior(f('4')), rate('PeriodRate'), field('otherPerson.netIncome'),
    ...['15000', '20700', '20800', '21200'].map(line => prior(t(line))),
    prior({ form: 'T1-M', line: '29' }), prior({ form: '5000-D1', part: 'Line 22100 worksheet', line: '4' }),
    prior({ form: 'S8', part: 'Part 3b', line: '48' }), { kind: 'rate', year: 2025, jurisdiction: 'federal', id: 'cppMaxEnhancedDeduction' }]);
  const lines = ['20700', '20800', '21200', '21400', '21900', '22100', '22215'];
  expect(higher.result.lines.filter(r => r.ref.form === 'T1' && lines.includes(r.ref.line)).map(r => r.ref.line)).toEqual(lines);
  expect(higher.result.lines.find(r => r.ref.line === '23300')?.basis).toEqual(lines.map(line => prior(t(line))));
  expect(estimate({ ...care, otherPerson: other('48850.01') }, changes).amount('21400')).toBe(1000000);
  // After deductions exceed income, line 23600 is zero, tied with zero.
  expect(estimate({ ...care, otherPerson: other(z) }, { investmentExpenses: investments('50000.01') }).amount('21400')).toBe(1000000);
});

test('employment insurance repayment changes after child care and never enters the comparison', () => {
  // T4E: (83125 − 82125) × 30% = 300. After 1 week of care, 675 × 30% = 202.50.
  const changes = { otherEmploymentIncome: tips('80125.00'),
    t4eSlips: [{ box7: '30%', box14: '3000.00', box15: '3000.00', hasStoppingBoxes: false }] };
  expect(estimate(null, changes).amount('23500')).toBe(30000);
  const answer = estimate({ ...care, otherPerson: other('83124.99', z, 1) }, changes);
  expect(answer.row('6')).toBe(5341667); // 80125 × 2/3, no EI
  expect(answer.amount('23400')).toBe(8280000);
  expect(answer.amount('23500')).toBe(20250);
  expect(answer.amount('42200')).toBe(20250);
  expect(answer.amount('23600')).toBe(8259750);
  expect(estimate({ ...care, expenses: '1000.00' }, changes).amount('23500')).toBe(0);
});

test('T691 Part 1 row 52 and the first cent of minimum tax', () => {
  // T5 gain × 50% + 1500 tips − 1000 care. Tax = 20081.25 + 26% over 114750.
  // Credit = (16129 + 1471) × 14.5% = 2552. T691 adds back the untaxed gain and half of care.
  // Minimum = (gain + 1000 − 177882) × 20.5% − 1276. Round each row once.
  const claim = { ...care, expenses: '1000.00' };
  const gain = (box18: string) => ({ otherEmploymentIncome: tips('1500.00'), t5Slips: [{ box18, hasOtherBoxesOrCodes: false }] });
  for (const [box, taxable, tax, minimum] of [['338147.39', 16957370, 3433541, 3178340],
    ['338147.40', 16957370, 3433541, 3178341], ['338147.53', 16957377, 3433543, 3178343]] as const) {
    const draft = createDraft(2025);
    draft.lines.push(...estimate(claim, gain(box)).result.lines);
    const check = checkMinimumTax(draft, files.federal, false);
    expect(check.part1).toMatchObject({ 1: taxable, 52: 100000, 53: 100000, 63: 100000, 78: 100000, 80: 50000, 98: 127600, 103: minimum });
    expect(check.part2).toMatchObject({ 1: tax, 2: 255200 });
    expect(check.part3[15]).toBe(tax - 255200);
    expect(check.part5[11]).toBe(0);
  }
  // 31783.44 − 31783.43 = one cent, so no estimate.
  blocked(claim, gain('338147.54'), 'MINIMUM_TAX_OWED');
});

test('oversized deductions or row 6 give field errors even if a rental loss hides the total', () => {
  invalid({ ...care, otherPerson: other('100.00') }, 'input', { investmentExpenses: investments(max) });
  const rentalIncome = { grossRents: z, otherIncome: z, personalPortion: z, meetsConditions: true, expenses: {
    advertising: '100.00', insurance: z, interestAndBankCharges: z, office: z, professionalFees: z, management: z,
    repairs: z, salaries: z, propertyTaxes: z, travel: z, utilities: z, other: z,
  } };
  invalid(care, 't4aSlips[0].box130', { otherEmploymentIncome: tips(max), rentalIncome,
    t4aSlips: [{ box130: '0.01', hasOtherBoxes: false }] });
  invalid(care, 't4aSlips', { otherEmploymentIncome: tips(max), rentalIncome,
    t4aSlips: [{ box105: '500.01', hasOtherBoxes: false }] });
  invalid(care, 't4aP.box16', { otherEmploymentIncome: tips(max), rentalIncome,
    t4aP: { box14: null, box15: null, box16: '0.01', box18: null, box19: null, box20: '0.01', box22: null } });
  // Very large care costs are still limited on line 4. The other income is only compared.
  expect(estimate({ ...care, expenses: max, otherPerson: other(max) }).amount('21400')).toBe(1300000);
});

test('blank and all-zero claims keep the original result and reminders', () => {
  const blank = estimate(null);
  expect(blank.ledger).toEqual([]);
  expect(blank.note('CHILD_CARE_OMITTED')).toBe('Child care expenses are left out. Check Form T778 and line 21400. A deduction could lower your tax.');
  const empty = { ...care, childrenBorn2019OrLater: 0, childrenBorn2009To2018: 0, expenses: z, meetsConditions: false };
  const answers = { ...questions, childCareStudy: true, childCareAbroad: true, childCareDisability: true, childCareOvernight: true };
  expect(run(empty)).toEqual(run(null));
  expect(run({ ...empty, otherPerson: other(z) }, { questions: answers })).toEqual(run(null));
  expect(run(null, { questions: answers })).toEqual(run(null));
  expect(run({ ...care, expenses: z, meetsConditions: false })).toEqual(run(null));
  expect(run(empty, { dependentChildren: [] })).toEqual(run(null, { dependentChildren: [] }));
  const older = estimate({ ...care, childrenBorn2019OrLater: 0 });
  expect(older.note('CHILD_CARE_67954')).toBeUndefined();
  expect(older.amount('21400')).toBe(500000); // Only the $5000 band.
  // The income test does not apply to the claimant’s or partner’s own child.
  expect(estimate(care, { dependentChildren: [{ ...child, netIncome: '16129.01' }, child] }).amount('21400')).toBe(1000000);
});

test('missing, unknown and mistyped fields give only known field names', () => {
  const person = other(z);
  invalid(undefined, 'childCare');
  invalid('PrivateMarker', 'childCare');
  invalid({ ...care, PrivateMarker: 1 }, 'childCare');
  invalid({ ...care, otherPerson: { ...person, PrivateMarker: 1 } }, 'childCare.otherPerson');
  invalid({ ...care, otherPerson: { ...person, situation: { ...person.situation, PrivateMarker: 1 } } }, 'childCare.otherPerson.situation');
  for (const key of Object.keys(care)) {
    for (const value of [undefined, 'PrivateMarker', ...(key === 'otherPerson' ? [] : [null])]) {
      invalid({ ...care, [key]: value }, 'childCare.' + key);
    }
  }
  for (const key of Object.keys(person)) {
    for (const value of [undefined, null, 'PrivateMarker', 1, '-0.01', '90071992547409.92']) {
      invalid({ ...care, otherPerson: { ...person, [key]: value } }, 'childCare.otherPerson.' + key);
    }
  }
  for (const [key, above] of [['weeks', 54], ['partTimeMonths', 13]] as const) {
    for (const value of [undefined, null, -1, 0.1, above, 'PrivateMarker']) {
      invalid({ ...care, otherPerson: { ...person, situation: { ...person.situation, [key]: value } } }, 'childCare.otherPerson.situation.' + key);
    }
  }
  for (const key of ['childrenBorn2019OrLater', 'childrenBorn2009To2018']) {
    for (const value of [-1, 1.1, Number.MAX_SAFE_INTEGER + 1]) invalid({ ...care, [key]: value }, 'childCare.' + key);
  }
  for (const value of [-1, '1', '-0.01', '90071992547409.92']) invalid({ ...care, expenses: value }, 'childCare.expenses');
});

test('impossible counts, overlapping periods or claims exceeding the available amounts', () => {
  invalid(care, 'childCare', { dependentChildren: [child] });
  invalid({ ...care, childrenBorn2009To2018: 0, childrenBorn2019OrLater: 0 }, 'childCare');
  invalid({ ...care, childrenBorn2019OrLater: Number.MAX_SAFE_INTEGER }, 'childCare');
  for (const [w, m] of [[1, 12], [53, 1]] as const) {
    invalid({ ...care, otherPerson: other(z, z, w, m) }, 'childCare.otherPerson.situation');
  }
  const field = 'childCare.otherPerson.claimed';
  expect(run({ ...care, otherPerson: other('50000.00', '0.01') })).toEqual({ status: 'invalid', problems: [
    { field, message: 'Only one person can claim with equal incomes. Agree who will claim before continuing.' },
  ] });
  invalid({ ...care, otherPerson: other('50000.01', '10000.01') }, field);
  for (const income of ['50000.00', '50000.01']) {
    expect(run({ ...care, expenses: '14000.00', otherPerson: other(income, '13000.01') })).toEqual({ status: 'invalid', problems: [
      { field, message: 'The other person’s claim cannot exceed the annual limit.' },
    ] });
  }
  // $325 for one week, leaving at most $9675.
  invalid({ ...care, otherPerson: other('30000.00', '9675.01', 1) }, field);
  expect(estimate({ ...care, otherPerson: other('30000.00', '9675.00', 1) }).amount('21400')).toBe(32500);
});

test.each([
  ['childCareOvernight', 'CHILD_CARE_OVERNIGHT'], ['childCareDisability', 'CHILD_CARE_DISABILITY'],
  ['childCareAbroad', 'CHILD_CARE_ABROAD'], ['childInfirmity', 'CHILD_INFIRMITY'], ['diedIn2025', 'DEATH_IN_YEAR'],
] as const)('%s stops the estimate without returning a number', (key, code) => {
  blocked(care, { questions: { ...questions, [key]: true } }, code);
});

test('conditions and separation stop a claim, exempt volunteer pay counts as earnings', () => {
  blocked({ ...care, meetsConditions: false }, {}, 'CHILD_CARE_CONDITIONS');
  blocked(care, { statusChangedIn2025: true }, 'PARTNER_STATUS_CHANGED');
  // T778 page 2 includes the exemption. Two thirds of 1.50 = 1.00.
  expect(estimate(care, { otherEmploymentIncome: null, t4Slips: [t4({ box14: z, box87: '1.50' })] }).row('6')).toBe(100);
});

const studying = { questions: { ...questions, childCareStudy: true } };
const periods = (fullTimeWeeks: number, months: number) => ({ fullTimeWeeks, months });

test('Part D checks both counts and reports only known fields', () => {
  for (const study of [[], 'PrivateMarker', { ...periods(1, 0), PrivateMarker: 1 }]) {
    invalid({ ...care, study }, 'childCare.study', studying);
  }
  for (const [key, above] of [['fullTimeWeeks', 54], ['months', 13]] as const) {
    for (const value of [undefined, null, -1, 0.1, above, 'PrivateMarker']) {
      invalid({ ...care, study: { ...periods(0, 0), [key]: value } }, 'childCare.study.' + key, studying);
    }
  }
  // Every month or every week used leaves no room for the other period.
  for (const study of [periods(1, 12), periods(53, 1)]) invalid({ ...care, study }, 'childCare.study', studying);
  invalid({ ...care, study: periods(2, 0), otherPerson: other(z, z, 1) }, 'childCare.study.fullTimeWeeks', studying);
  for (const study of [periods(0, 0), periods(1, 0)]) invalid({ ...care, study }, 'childCare.study');
  invalid(care, 'questions.childCareStudy', { questions: { ...questions, childCareStudy: undefined } });
  expect(run({ ...care, study: null })).toEqual(run(care));
  expect(run({ ...care, expenses: z, study: periods(0, 0), meetsConditions: false })).toEqual(run(null));
});

const tuition = {
  canadianFees: z, foreignFees: z, unusedFederal: z, unusedSaskatchewan: z, trainingCreditLimit: z,
  trainingCreditClaimed: z, transferredOut: z, monthsFullTime: 0, monthsPartTime: 0,
  disabilityOrImpairment: false, livedInSaskatchewanAtEndOf2024: true,
};
const award = { fullTimeExempt: z, partTimeAwards: z, partTimeCosts: z, meetsConditions: true };

test('Schedule 11 and study awards prompt a check without assuming T778 eligibility', () => {
  const t4aSlips = [{ box105: '900.00', hasOtherBoxes: false }];
  for (const input of [
    { tuition: { ...tuition, monthsFullTime: 1 } }, { tuition: { ...tuition, monthsPartTime: 1 } },
    { t4aSlips, scholarships: { ...award, fullTimeExempt: '900.00' } },
    { t4aSlips, scholarships: { ...award, partTimeAwards: '900.00' } },
  ]) {
    expect(estimate(care, input).note('CHILD_CARE_STUDY')).toBe('You entered study months or a scholarship. Check your 2025 school records against Part D of Form T778. If you qualify, you may be able to deduct more child care expenses.');
    expect(estimate(null, input).note('CHILD_CARE_STUDY')).toBeUndefined();
    expect(estimate(care, { ...studying, ...input }).note('CHILD_CARE_STUDY')).toBeUndefined();
  }
  expect(estimate(care, { tuition, t4aSlips, scholarships: award }).note('CHILD_CARE_STUDY')).toBeUndefined();
});

test('Part D requires line 7 = line 6 and study with no other person or concurrent study as the higher earner', () => {
  // $15,000 × 2/3 = $10,000. A tie still goes to Part D, one cent more of pay rounds to $10,000.01.
  const study = { questions: { ...questions, childCareStudy: true }, otherEmploymentIncome: tips('15000.00') };
  // Keep the other income below even the lower pay case, so both examples test the higher earner.
  const higher = { ...care, otherPerson: other('14999.98', z, 3) };
  for (const claim of [care, higher]) {
    blocked(claim, study, 'CHILD_CARE_PART_D');
    blocked(claim, { ...study, otherEmploymentIncome: tips('14999.99') }, 'CHILD_CARE_PART_D');
    expect(estimate(claim, { ...study, otherEmploymentIncome: tips('15000.01') }).row('7')).toBe(1000000);
  }
  blocked(care, { ...study, otherEmploymentIncome: null }, 'CHILD_CARE_PART_D');
  expect(estimate({ ...care, otherPerson: other('15000.01') }, study).amount('21400')).toBe(1000000);
  expect(estimate({ ...care, otherPerson: other('15000.00') }, study).amount('21400')).toBe(1000000);
  const partner = { maritalStatus: 'married', partner: { netIncome: z, claimPartnerAmount: false, meetsConditions: false } };
  // A partner at year-end alone does not prove the first-60-days condition.
  expect(estimate(care, partner).amount('21400')).toBe(1000000);
  expect(estimate({ ...care, otherPerson: other('49999.99', z, 1) }, partner).amount('21400')).toBe(32500);
});
test('Part C compares the period limit with expenses one cent below, at and above it', () => {
  // Only an older child. Line 10 is 5000 × 2.5% = 125. One month and two weeks give 375.
  for (const [expenses, expected] of [['374.99', 37499], ['375.00', 37500], ['375.01', 37500]] as const) {
    const answer = estimate({ ...care, childrenBorn2019OrLater: 0, expenses, otherPerson: other(z, z, 2, 1) });
    expect(answer.row('67980')).toBe(37500);
    expect(answer.amount('21400')).toBe(expected);
  }
});

test('a lower net income increases both medical expense credits', () => {
  // T1 page 6 and SK428 page 2. Each subtracts 3% of net income below its cap.
  // 2000 − 1500 before care. 2000 − 1200 after deducting 10000.
  const medicalExpenses = { expenses: '2000.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false };
  for (const [claim, amount] of [[null, 50000], [care, 80000]] as const) {
    const answer = estimate(claim, { medicalExpenses });
    expect(answer.amount('33200')).toBe(amount);
    expect(moneyAt(answer.result, { form: 'SK428', line: '58769' })).toBe(amount);
  }
});
