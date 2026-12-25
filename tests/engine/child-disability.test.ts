// Invented amounts worked in cents from the 2025 T1, SK428, both worksheets, Schedule 2, T778 and T691.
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
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const z = '0.00';
const none = { claim: 'none', netIncome: z };
const full = { careExpenses: z, line98: z, saskatchewanRow35: z, taxableIncome: z };
const both = { caregiverAmount: true, transfer: full, meetsConditions: true };
const child = { ...none, disability: both };
const partial = { careExpenses: '4200.00', line98: '16129.00', saskatchewanRow35: '19491.00', taxableIncome: '21000.00' };
const second = { ...none, netIncome: '21000.00', disability: { ...both, transfer: partial } };
const path = 'dependentChildren[0].disability';
type Fields = Record<string, unknown>;
const run = (dependentChildren: unknown[], changes: Fields = {}) => calculateReturn({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, questions, otherInterest: { noSlip: '50000.00', onTaxRefund: z, creditedNotReceived: z },
  dependentChildren, ...changes,
}, files);
function estimate(children: unknown[], changes?: Fields) {
  const answer = run(children, changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
function invalid(children: unknown[], field: string, changes?: Fields) {
  const answer = run(children, changes);
  expect(answer).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field })] });
  expect(JSON.stringify(answer)).not.toMatch(/PrivateMarker|900719925|12345\.67/);
}
const t = (line: string) => ({ form: 'T1' as const, line });
const p = (line: string) => ({ form: 'SK428' as const, line });
const f = (line: string, part = 'Child 2') => ({ form: '5000-D1' as const, part, line });
const s = (line: string, part = 'Child 2') => ({ form: '5008-D' as const, part, line });
const src = (name: string) => ({ kind: 'input', name });
const prior = (ref: object) => ({ kind: 'line', ref });
const rate = (id: string, jurisdiction = 'federal') => ({ kind: 'rate', id, year: 2025, jurisdiction });
const money = (ref: object, label: string, amount: number, working: string, ...basis: object[]) =>
  ({ ref, label, value: { kind: 'money', amount }, working, basis });

test('the second listed child gets Child 2 on both worksheets even when the first makes no claim', () => {
  // 4200 - 3464 = 736. 10138 + 5914 - 736 = 15316. Subtract the 4871 used by the child.
  // 4200 - 3277 = 923. 13986 + 13986 - 923 = 27049. Subtract the 1509 used by the child.
  const { result } = estimate([none, second]);
  const field = (key: string) => src('dependentChildren[1].disability.' + key);
  const conditions = field('meetsConditions');
  const care = field('transfer.careExpenses');
  const taxable = field('transfer.taxableIncome');
  const fed = (key: string) => rate('childDisability' + key);
  const prov = (key: string) => rate('childDisability' + key, 'saskatchewan');
  const diff = 'Line 3 minus line 4 (if negative, enter "0")';
  const less = 'Line 2 minus line 5 (if negative, enter "0")';
  const income = "Dependant's taxable income from line 26000 of their return";
  const allowed = 'Allowable amount for this dependant';
  expect(result.lines.filter(({ ref }) => ref.part === 'Child 2' || ['30499', '30500', '31800', '58480'].includes(ref.line))).toEqual([
    { ref: t('30499'), label: 'Number of children you are claiming this amount for', value: { kind: 'count', count: 1 },
      working: 'Count each child claimed on line 30500 once', basis: [field('caregiverAmount'), conditions,
        src('questions.childInfirmity'), src('questions.sharedCustodyDisagreement')] },
    money(t('30500'), 'Canada caregiver amount for infirm children under 18 years of age (see Schedule 5)',
      268700, '1 times $2,687.00', prior(t('30499')), rate('childCaregiver')),
    money(f('1'), 'Base amount', 1013800, '$10,138.00', fed('Base')),
    money(f('2'), 'Maximum supplement', 591400, '$5,914.00', fed('Supplement')),
    money(f('3'), 'Total of child care and attendant care expenses for your dependant that you or another person claimed',
      420000, 'Total claimed for this child by everyone', care),
    money(f('4'), 'Threshold for child care and attendant care expenses', 346400, '$3,464.00', fed('Threshold')),
    money(f('5'), diff, 73600, '$4,200.00 minus $3,464.00, not below zero', prior(f('3')), prior(f('4'))),
    money(f('6'), less, 517800, '$5,914.00 minus $736.00, not below zero', prior(f('2')), prior(f('5'))),
    money(f('7'), 'If the dependant was under 18 years of age on December 31, 2025, enter the amount from line 6. If the dependant was 18 years of age or older, enter "0".',
      517800, 'Under 18 at year-end, so use line 6', prior(f('6')), conditions),
    money(f('8'), 'Line 1 plus line 7 (maximum $16,052)', 1531600, '$10,138.00 plus $5,178.00, at most $16,052.00',
      prior(f('1')), prior(f('7')), fed('Maximum')),
    money(f('9'), "For provinces and territories other than Quebec: amount from line 98 of your dependant's return",
      1612900, 'Child’s T1 line 98', field('transfer.line98')),
    money(f('10'), 'Line 8 plus line 9', 3144500, '$15,316.00 + $16,129.00. Any other line in this total is blank', prior(f('8')), prior(f('9'))),
    money(f('11'), income, 2100000, 'Child’s T1 line 26000', taxable),
    money(f('12'), 'Line 10 minus line 11 (if negative, enter "0")', 1044500, '$31,445.00 minus $21,000.00, not below zero', prior(f('10')), prior(f('11'))),
    money(f('13'), allowed, 1044500, 'Lesser of $15,316.00 and $10,445.00', prior(f('8')), prior(f('12')), conditions),
    money(t('31800'), 'Disability amount transferred from a dependant (use Federal Worksheet)', 1044500,
      '5000-D1 Child 2 line 13. Any other line in this total is blank', prior(f('13'))),
    money(s('1'), 'Base amount', 1398600, '$13,986.00', prov('Base')),
    money(s('2'), 'Maximum amount', 1398600, '$13,986.00', prov('Supplement')),
    money(s('3'), 'Total child care and attendant care expenses for this dependant claimed by you or another person',
      420000, 'Total claimed for this child by everyone', care),
    money(s('4'), 'Threshold for child and attendant care expenses', 327700, '$3,277.00', prov('Threshold')),
    money(s('5'), diff, 92300, '$4,200.00 minus $3,277.00, not below zero', prior(s('3')), prior(s('4'))),
    money(s('6'), less, 1306300, '$13,986.00 minus $923.00, not below zero', prior(s('2')), prior(s('5'))),
    money(s('7'), 'Line 1 plus line 6 (maximum $27,972)', 2704900, '$13,986.00 plus $13,063.00, at most $27,972.00',
      prior(s('1')), prior(s('6')), prov('Maximum')),
    money(s('8'), "Enter the amount from line 35 of the dependant's Form SK428.", 1949100, 'Child’s SK428 line 35', field('transfer.saskatchewanRow35')),
    money(s('9'), 'Line 7 plus line 8', 4654000, '$27,049.00 + $19,491.00. Any other line in this total is blank', prior(s('7')), prior(s('8'))),
    money(s('10'), income, 2100000, 'Child’s T1 line 26000', taxable),
    money(s('11'), 'Line 9 minus line 10 (if negative, enter "0")', 2554000, '$46,540.00 minus $21,000.00, not below zero', prior(s('9')), prior(s('10'))),
    money(s('12'), allowed, 2554000, 'Lesser of $27,049.00 and $25,540.00', prior(s('7')), prior(s('11')), conditions),
    money(p('58480'), 'Disability amount transferred from a dependant (use Worksheet SK428)', 2554000,
      '5008-D Child 2 line 12. Any other line in this total is blank', prior(s('12'))),
  ]);
});

test('two caregivers and transfers use individual thresholds and distinct worksheet sources', () => {
  // Add the full unused amounts to 10445 and 25540. T1 row 83 is 2 × 2687.
  const { result } = estimate([child, second]);
  expect(moneyAt(result, t('30500'))).toBe(537400);
  expect(result.lines.find(row => row.ref.line === '30499')).toMatchObject({ value: { kind: 'count', count: 2 },
    basis: [src(path + '.caregiverAmount'), src(path + '.meetsConditions'), src('dependentChildren[1].disability.caregiverAmount'),
      src('dependentChildren[1].disability.meetsConditions'), src('questions.childInfirmity'), src('questions.sharedCustodyDisagreement')] });
  expect(result.lines.find(row => row.ref.line === '31800')).toEqual(money(t('31800'),
    'Disability amount transferred from a dependant (use Federal Worksheet)', 2649700,
    '$16,052.00 + $10,445.00. Any other line in this total is blank', prior(f('13', 'Child 1')), prior(f('13'))));
  expect(result.lines.find(row => row.ref.line === '58480')).toEqual(money(p('58480'),
    'Disability amount transferred from a dependant (use Worksheet SK428)', 5351200,
    '$27,972.00 + $25,540.00. Any other line in this total is blank', prior(s('12', 'Child 1')), prior(s('12'))));
});

// Federal: 10138 + max(0, 5914 - max(0, care - 3464)). SK: 13986 + max(0, 13986 - max(0, care - 3277)).
test.each([
  ['3276.99', 1605200, 2797200], ['3277.00', 1605200, 2797200], ['3277.01', 1605200, 2797199],
  ['3463.99', 1605200, 2778501], ['3464.00', 1605200, 2778500], ['3464.01', 1605199, 2778499],
  ['9377.99', 1013801, 2187101], ['9378.00', 1013800, 2187100], ['9378.01', 1013800, 2187099],
  ['17262.99', 1013800, 1398601], ['17263.00', 1013800, 1398600], ['17263.01', 1013800, 1398600],
  ['90071992547409.91', 1013800, 1398600],
] as const)('care expenses %s', (careExpenses, fed, prov) => {
  const { result } = estimate([{ ...none, disability: { ...both, transfer: { ...full, careExpenses } } }]);
  expect(moneyAt(result, t('31800'))).toBe(fed);
  expect(moneyAt(result, p('58480'))).toBe(prov);
});

// With care of 4200, the child starts using 15316 and 27049 above 16129 and 19491 respectively.
// The two amounts run out at 31445 and 46540, independently. Net income may exceed taxable income.
test.each([
  ['16128.99', 1531600, 2704900], ['16129.00', 1531600, 2704900], ['16129.01', 1531599, 2704900],
  ['19490.99', 1195401, 2704900], ['19491.00', 1195400, 2704900], ['19491.01', 1195399, 2704899],
  ['31444.99', 1, 1509501], ['31445.00', 0, 1509500], ['31445.01', 0, 1509499],
  ['46539.99', 0, 1], ['46540.00', 0, 0], ['46540.01', 0, 0],
] as const)('child taxable income %s', (taxableIncome, fed, prov) => {
  const { result } = estimate([{ ...none, netIncome: '50000.00', disability: { ...both, transfer: { ...partial, taxableIncome } } }]);
  expect(moneyAt(result, t('31800'))).toBe(fed);
  expect(moneyAt(result, p('58480'))).toBe(prov);
});

test('separate and combined claims reach both Step 6 outcomes without changing income', () => {
  // Interest 50000. Tax before credits 7250 + 5250. Basic amounts 16129 and 19491.
  // Apply 14.5% to federal credits and 10.5% to provincial credits, rounded once on each return.
  for (const [caregiverAmount, transfer, owing] of [[true, null, 772512], [false, full, 285013], [true, full, 246052]] as const) {
    const children = [{ ...none, disability: { caregiverAmount, transfer, meetsConditions: true } }];
    const { result, outcome } = estimate(children);
    expect(result.lines.some(row => row.ref.line === '30500')).toBe(caregiverAmount);
    expect(result.lines.some(row => row.ref.line === '31800')).toBe(!!transfer);
    expect(result.lines.some(row => row.ref.line === '58480')).toBe(!!transfer);
    expect(moneyAt(result, t('15000'))).toBe(5000000);
    expect(outcome).toEqual({ kind: 'balanceOwing', amount: owing });
    expect(estimate(children, { taxInstalments: '8000.00' }).outcome).toEqual({ kind: 'refund', amount: 800000 - owing });
  }
  // Schedule 5 page 4 note 2 keeps 51100 blank. 16129 + 16129 + 2687 = 34945.
  const { result, outcome } = estimate([{ ...child, claim: 'eligibleDependant' }], { eligibleDependantConditions: true });
  expect(result.lines.some(row => row.ref.line === '51100')).toBe(false);
  expect(moneyAt(result, t('30400'))).toBe(1612900);
  expect(moneyAt(result, t('84'))).toBe(3494500);
  expect(moneyAt(result, t('101'))).toBe(5099700);
  expect(moneyAt(result, p('38'))).toBe(6695400);
  expect(outcome).toEqual({ kind: 'zero' });
});

test('T691 Part 5 line 11 refuses even one cent of minimum tax', () => {
  // T5 box 18. Half the gain is taxable. 20081.25 + 26% over 114750 = 32165.41 here.
  // (16129 + 2687 + 16052) × 14.5% = 5055.86. Regular tax 27109.55.
  // T691 takes 20.5% of the full gain over 177882, less 2527.93 (half the credit).
  const gain = (box18: string) => ({ otherInterest: null, t5Slips: [{ box18, hasOtherBoxesOrCodes: false }] });
  for (const [amount, minimum] of [['322455.04', 2710954], ['322455.09', 2710955]] as const) {
    const draft = createDraft(2025);
    draft.lines.push(...estimate([child], gain(amount)).result.lines);
    const check = checkMinimumTax(draft, files.federal, false);
    expect(check.part1).toMatchObject({ 98: 252793, 103: minimum });
    expect(check.part2).toMatchObject({ 1: 3216541, 2: 505586 });
    expect(check.part3[15]).toBe(2710955);
    expect(check.part5[11]).toBe(0);
  }
  // 29637.49 less 2527.93 = 27109.56, one cent above regular tax.
  expect(run([child], gain('322455.10'))).toEqual({ status: 'unsupported', reasons: [
    expect.objectContaining({ code: 'MINIMUM_TAX_OWED' }),
  ] });
});

const partner = (childCaregiver: unknown, netIncome = z, tuitionUsed = z) => {
  const base = { ageAmount: z, disabilityAmount: z, pensionIncomeAmount: z, tuitionUsed: z };
  return {
    maritalStatus: 'married', partner: { netIncome, claimPartnerAmount: false, meetsConditions: false },
    partnerTransfers: { taxableIncome: netIncome,
      federal: { ...base, childCaregiver, basicPersonalAmount: '16129.00', tuitionTransferred: z, line96: z, tuitionUsed },
      saskatchewan: { ...base, dependentChildren: z, basicPersonalAmount: '19491.00', seniorSupplementary: z, line31: z } },
  };
};

test('Schedule 2 places 35300 after age, and only transfers what the partner did not need', () => {
  const schedule = (line: string) => ({ form: 'Schedule 2' as const, line });
  const { result, outcome } = estimate([none], partner('2687.00'));
  expect(result.lines.filter(row => row.ref.form === 'Schedule 2').map(row => row.ref.line).slice(0, 5))
    .toEqual(['35200', '35300', '35500', '35700', '36000']);
  expect(result.lines.find(row => row.ref.line === '35300')).toEqual(money(schedule('35300'),
    'Canada caregiver amount for infirm children under 18 years of age:', 268700, 'Partner’s T1 line 30500',
    src('partnerTransfers.federal.childCaregiver')));
  expect(result.lines.find(row => row.ref.form === 'Schedule 2' && row.ref.line === '6')).toEqual(money(schedule('6'),
    'Add lines 1 to 5.', 268700, '$0.00 + $2,687.00 + $0.00 + $0.00 + $0.00. Any other line in this total is blank',
    ...['35200', '35300', '35500', '35700', '36000'].map(id => prior(schedule(id)))));
  expect(moneyAt(result, t('32600'))).toBe(268700);
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 772512 });
  // Schedule 2 rows 11–13. 16129 basic + 2687 = 18816. Beyond this there can be room for tuition.
  for (const [income, expected] of [['16128.99', 268700], ['16129.00', 268700], ['16129.01', 268699],
    ['18815.99', 1], ['18816.00', 0], ['18816.01', 0]] as const) {
    expect(moneyAt(estimate([none], partner('2687.00', income)).result, t('32600'))).toBe(expected);
  }
  invalid([none], 'partnerTransfers.federal.tuitionUsed', partner('2687.00', '18816.00', '0.01'));
  expect(estimate([none], partner('2687.00', '18816.01', '0.01')).status).toBe('estimate');
  expect(moneyAt(estimate([none, none], partner('5374.00')).result, t('32600'))).toBe(537400);
  expect(moneyAt(estimate([child, none], partner('2687.00')).result, t('32600'))).toBe(268700);
  for (const value of [null, undefined, 0, '', '-0.01', 'PrivateMarker', '2686.99', '2687.01', '5374.00']) {
    invalid([none], 'partnerTransfers.federal.childCaregiver', partner(value));
  }
  invalid([], 'partnerTransfers.federal.childCaregiver', partner('2687.00'));
});

test('one partner claims 30500 and the other takes the same child’s disability transfer', () => {
  // The child has $5,000 taxable interest and no care costs. Even without a filed return,
  // T1 row 98 includes 16129 and SK428 row 35 includes 19491. 5000-D1 rows 12–13 give
  // min(16052, 16052 + 16129 - 5000) = 16052. 5008-D rows 11–12 give min(27972, 42463) = 27972.
  // The partner has no taxable income. Schedule 2 row 12 is zero, so all 2687 on 35300 reaches 32600.
  // Federal credits = (16129 + 16052 + 2687) × 14.5% = 5055.86. SK credits = (19491 + 27972)
  // × 10.5% = 4983.62. On 50000 interest, 7250 + 5250 - 5055.86 - 4983.62 = 2460.52.
  const transfer = { ...partial, careExpenses: z, taxableIncome: '5000.00' };
  const teen = { ...none, netIncome: '5000.00', disability: { caregiverAmount: false, transfer, meetsConditions: true } };
  const { result, outcome } = estimate([teen], partner('2687.00'));
  expect(result.lines.some(({ ref }) => ref.form === 'T1' && ['30499', '30500'].includes(ref.line))).toBe(false);
  expect(moneyAt(result, { form: 'Schedule 2', line: '35300' })).toBe(268700);
  expect(moneyAt(result, t('32600'))).toBe(268700);
  expect(moneyAt(result, f('12', 'Child 1'))).toBe(2718100);
  expect(moneyAt(result, s('11', 'Child 1'))).toBe(4246300);
  expect(moneyAt(result, t('31800'))).toBe(1605200);
  expect(moneyAt(result, p('58480'))).toBe(2797200);
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 246052 });
});

test('the same child cannot count twice on 30500, even when a disability amount is transferred', () => {
  // Schedule 5 page 6 allows just one 2687 claim for the only child listed.
  for (const transfer of [null, full]) {
    expect(run([{ ...none, disability: { ...both, transfer } }], partner('2687.00'))).toEqual({
      status: 'invalid', problems: [{ field: 'partnerTransfers.federal.childCaregiver',
        message: 'Copy the full amount on line 30500. Count only whole child amounts. List those children and do not claim the caregiver amount for them yourself.' }],
    });
  }
});

test('a disability transfer alone still prompts the parent to check the caregiver amount', () => {
  const { checklist } = estimate([{ ...none, disability: { ...both, caregiverAmount: false } }]);
  expect(checklist.find(item => item.code === 'CHILD_DISABILITY_CHECK')).toEqual({
    field: path, code: 'CHILD_DISABILITY_CHECK', cra: null,
    message: 'Check any child amounts you left out. The caregiver amount on line 30500 and an unused disability amount on lines 31800 and 58480 have different rules. You may be able to lower your tax.',
  });
});

const care = { childrenBorn2019OrLater: 1, childrenBorn2009To2018: 0, childrenWithDisability: 1,
  expenses: '20000.00', meetsConditions: true, otherPerson: null };
const pay = { otherInterest: null, otherEmploymentIncome: { tips: '50000.00', occasionalEarnings: z, meetsConditions: true } };

test('T778 annual and Part C limits use all three groups, including children without costs', () => {
  const form = (line: string) => ({ form: 'T778' as const, line });
  const children = [none, none];
  // Row 4 = 8000 + 11000 + 0 = 19000, less than costs and 2/3 of 50000.
  const { result, checklist, outcome } = estimate(children, { ...pay, childCare: care });
  expect(result.lines.find(row => row.ref.line === '67960')).toEqual(money(form('67960'),
    'Number of eligible children born in 2025 or earlier whom the disability amount can be claimed for (2)',
    1100000, '1 times $11,000.00', src('childCare.childrenWithDisability'), rate('childCareDisability'), src('questions.childCareDisability')));
  expect(moneyAt(result, form('4'))).toBe(1900000);
  expect(moneyAt(result, t('21400'))).toBe(1900000);
  expect(checklist.find(item => item.code === 'CHILD_CARE_T2201')?.message).toBe(
    'For line 67960, attach Form T2201. If already filed, attach a note to your paper return with the filer’s name, SIN and tax year. Do not enter personal details here. Check for any unclaimed amounts on lines 30500, 31800 and 58480.');
  // 31000 × 25% less 2552 federal and 2046.56 provincial credits.
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 315144 });
  const draft = createDraft(2025);
  draft.lines.push(...result.lines);
  expect(checkMinimumTax(draft, files.federal, false).part1).toMatchObject({ 1: 3100000, 52: 1900000, 80: 950000, 93: 4050000 });
  // 19000 × 2.5% = 475 per period, 2 weeks and 1 part-time month = 1425.
  const otherPerson = { netIncome: z, claimed: z, situation: { weeks: 2, partTimeMonths: 1 } };
  const higher = estimate(children, { ...pay, childCare: { ...care, otherPerson } });
  for (const [line, amount] of [['10', 47500], ['11', 95000], ['12', 47500], ['67980', 142500], ['14', 142500]] as const) {
    expect(moneyAt(higher.result, form(line))).toBe(amount);
  }
  expect(moneyAt(higher.result, t('21400'))).toBe(142500);
  expect(higher.outcome).toEqual({ kind: 'balanceOwing', amount: 754520 });
  // 2 × 11000 plus 8000 and 5000 exceeds the earned income limit of 33333.33.
  const mixed = { ...care, childrenWithDisability: 2, childrenBorn2009To2018: 1, expenses: '36000.00' };
  expect(moneyAt(estimate([none, none, none, none], { ...pay, childCare: mixed }).result, t('21400'))).toBe(3333333);
  for (const [expenses, amount] of [['10999.99', 1099999], ['11000.00', 1100000], ['11000.01', 1100000]] as const) {
    const one = estimate([none], { ...pay, childCare: { ...care, childrenBorn2019OrLater: 0, expenses } });
    expect(moneyAt(one.result, t('21400'))).toBe(amount);
    expect(one.checklist.some(item => item.code === 'CHILD_CARE_67954')).toBe(true);
  }
});

test('omission, blank sections and zero choices stay distinct from a transfer with zero entries', () => {
  expect(estimate([{ ...none, disability: null }])).toEqual(estimate([none]));
  const empty = { caregiverAmount: false, transfer: null, meetsConditions: false };
  for (const disability of [empty, { ...empty, meetsConditions: true }]) {
    const unclaimed = estimate([{ ...none, disability }]);
    expect(unclaimed.result).toEqual(estimate([none]).result);
    expect(unclaimed.checklist.find(item => item.code === 'CHILD_DISABILITY_CHECK')).toEqual({
      field: path, code: 'CHILD_DISABILITY_CHECK', cra: null,
      message: 'Check any child amounts you left out. The caregiver amount on line 30500 and an unused disability amount on lines 31800 and 58480 have different rules. You may be able to lower your tax.',
    });
  }
  const notes = estimate([child]).checklist;
  expect(notes.some(item => item.code === 'CHILD_DISABILITY_CHECK')).toBe(false);
  expect(notes.find(item => item.code === 'CHILD_DISABILITY_TRANSFER')?.message).toBe(
    'These credits can only reduce tax to zero. If you cannot use the full transfer, check whether another eligible person could claim some of it. If you claim line 30400 for the child, only you can claim their unused disability amount.');
  expect(notes.find(item => item.code === 'CHILD_CAREGIVER_PROOF')?.message).toBe(
    'Unless the CRA has approved Form T2201 for the period, it may ask for a signed statement from a medical practitioner. It should describe when the infirmity began, how long it is expected to last and the extra help the child needs.');
  for (const disability of [{ ...empty, caregiverAmount: true }, { ...empty, transfer: full }, { ...both, meetsConditions: false }]) {
    // Even with all four amounts zero a transfer claims 16052 and 27972. It needs confirmation.
    expect(run([{ ...none, disability }])).toEqual({ status: 'unsupported', reasons: [{
      field: path + '.meetsConditions', code: 'CHILD_DISABILITY_CONDITIONS', cra: 'Schedule 5 page 6, 5000-D1 page 6 and 5008-D page 2',
      message: 'Check the conditions for each child claim you chose. BrightTax cannot estimate the claim without confirmation.',
    }] });
  }
  const { childrenWithDisability, ...legacy } = care;
  expect(childrenWithDisability).toBe(1);
  expect(estimate([none], { childCare: { ...legacy, childrenWithDisability: 0 } })).toEqual(estimate([none], { childCare: legacy }));
  expect(estimate([child], { childCare: { ...care, childrenBorn2019OrLater: 0, expenses: z, meetsConditions: false } }))
    .toEqual(estimate([child]));
  const coupled = partner(z);
  const { childCaregiver, ...old } = coupled.partnerTransfers.federal;
  expect(childCaregiver).toBe(z);
  expect(estimate([none], coupled)).toEqual(estimate([none], { ...coupled, partnerTransfers: { ...coupled.partnerTransfers, federal: old } }));
});

test('wrong entries identify only the relevant field and never repeat typed information', () => {
  for (const value of [undefined, false, [], 'PrivateMarker', { ...both, PrivateMarker: true }]) {
    invalid([{ ...none, disability: value }], path);
  }
  for (const key of ['caregiverAmount', 'meetsConditions']) {
    for (const value of [undefined, null, 0, 'PrivateMarker']) invalid([{ ...none, disability: { ...both, [key]: value } }], path + '.' + key);
  }
  const withTransfer = (transfer: unknown) => [{ ...none, disability: { ...both, transfer } }];
  for (const value of [undefined, false, [], 'PrivateMarker', { ...full, PrivateMarker: true }]) {
    invalid(withTransfer(value), path + '.transfer');
  }
  for (const key of Object.keys(full)) {
    for (const value of [undefined, null, '', -1, '-0.01', '1.001', '90071992547409.92', 'PrivateMarker']) {
      invalid(withTransfer({ ...full, [key]: value }), path + '.transfer.' + key);
    }
  }
  invalid(withTransfer({ ...full, taxableIncome: '0.01' }), path + '.transfer.taxableIncome');
  for (const value of [undefined, null, '', -1, 1.5, '1', 'PrivateMarker', Number.MAX_SAFE_INTEGER + 1]) {
    invalid([none, none], 'childCare.childrenWithDisability', { childCare: { ...care, childrenWithDisability: value } });
  }
  invalid([none], 'childCare', { childCare: care });
  invalid([none, none], 'childCare', { childCare: { ...care, childrenBorn2009To2018: 1 } });
  invalid([none], 'childCare', { childCare: { ...care, childrenWithDisability: Number.MAX_SAFE_INTEGER } });
  invalid([child], 'childCare.childrenWithDisability', { childCare: { ...care, childrenWithDisability: 0 } });
});

test('a single excess cent on either worksheet gives a field error, even if the other worksheet fits', () => {
  // Maximum safe cents less 1605200 and 2797200 respectively. Accept the exact ceiling.
  const exact = { ...full, line98: '90071992531357.91', saskatchewanRow35: '90071992519437.91' };
  const withCredits = (transfer: Fields) => [{ ...none, disability: { ...both, transfer } }];
  const { result } = estimate(withCredits(exact));
  expect(moneyAt(result, f('10', 'Child 1'))).toBe(Number.MAX_SAFE_INTEGER);
  expect(moneyAt(result, s('9', 'Child 1'))).toBe(Number.MAX_SAFE_INTEGER);
  invalid(withCredits({ ...exact, line98: '90071992531357.92' }), path + '.transfer.line98');
  invalid(withCredits({ ...exact, saskatchewanRow35: '90071992519437.92' }), path + '.transfer.saskatchewanRow35');
  invalid([child], 'studentLoanInterest', { studentLoanInterest: '90071992547409.91' });
});

test('row 3 covers the full student deduction including the amount on T778 line 23', () => {
  // T778: 11,000 × 2.5% × 16 weeks = 4,400. No earned income. Interest covers line 21.
  // D1 line 31800: 16,052 − (4,400 − 3,464) = 15,116.
  const entry = { questions: { ...questions, childCareStudy: true },
    childCare: { ...care, childrenBorn2019OrLater: 0, study: { fullTimeWeeks: 16, months: 0 } } };
  const children = (careExpenses: string) => [{ ...child, disability: { ...both, transfer: { ...full, careExpenses } } }];
  expect(run(children('4399.99'), entry)).toEqual({ status: 'invalid', problems: [{ field: 'dependentChildren',
    message: 'Include all the child care you are claiming on line 21400 for these children in their care expenses. Use the amount after the limits, from line 25 of Form T778.' }] });
  const { result } = estimate(children('4400.00'), entry);
  expect(moneyAt(result, t('21400'))).toBe(440000);
  expect(moneyAt(result, t('31800'))).toBe(1511600);
});

test('row 3 covers this person’s own claim and asks about the other person’s claim (#145)', () => {
  // Row 4 = 11000. Of 20000 paid only 11000 is claimed. The other person used 2000 and this parent uses 9000.
  const one = { ...care, childrenBorn2019OrLater: 0, otherPerson: {
    netIncome: '55000.00', claimed: '2000.00', situation: { weeks: 0, partTimeMonths: 0 },
  } };
  const withCare = (careExpenses: string) => ({ ...none, disability: { ...both, transfer: { ...full, careExpenses } } });
  const reminder = (r: ReturnType<typeof estimate>) => r.checklist.find(item => item.code === 'CHILD_DISABILITY_CARE');
  // This parent's own 9000 covers listed children only, so a smaller row 3 is an entry error.
  invalid([withCare('8999.99')], 'dependentChildren', { ...pay, childCare: one });
  expect(() => estimate([withCare('8999.99')], { ...pay, childCare: one })).toThrow(
    'Include all the child care you are claiming on line 21400 for these children in their care expenses. Use the amount after the limits, from line 9 or 14 of Form T778.');
  // The other 2000 may be for a child who is not listed here. 5000-D1: 5914 - (9000 - 3464) + 10138. 5008-D: 27972 - (9000 - 3277).
  const own = estimate([withCare('9000.00')], { ...pay, childCare: one });
  expect(moneyAt(own.result, t('21400'))).toBe(900000);
  expect(moneyAt(own.result, t('31800'))).toBe(1051600);
  expect(moneyAt(own.result, p('58480'))).toBe(2224900);
  expect(reminder(own)).toEqual({
    code: 'CHILD_DISABILITY_CARE', cra: '5000-D1 page 6, row 3', field: 'dependentChildren',
    message: 'The person you entered for child care made a claim on line 21400. Check that each child’s care expenses here include any part of that claim for that child, counted once. Leave out amounts for other children.',
  });
  expect(reminder(estimate([withCare('10999.99')], { ...pay, childCare: one }))).toBeDefined();
  // Both claims are for this child: 27972 - (11000 - 3277), and the federal supplement is used up.
  const both11 = estimate([withCare('11000.00')], { ...pay, childCare: one });
  expect(moneyAt(both11.result, t('31800'))).toBe(1013800);
  expect(moneyAt(both11.result, p('58480'))).toBe(2024900);
  expect(reminder(both11)).toBeUndefined();
  // The other person's one-cent claim is for another child, so row 3 is 0.00 and the full amounts transfer.
  const cent = estimate([withCare('0.00')], { ...pay, childCare: { ...one, expenses: '0.01', otherPerson: { ...one.otherPerson, claimed: '0.01' } } });
  expect(moneyAt(cent.result, t('21400'))).toBe(0);
  expect(moneyAt(cent.result, t('31800'))).toBe(1605200);
  expect(moneyAt(cent.result, p('58480'))).toBe(2797200);
  expect(reminder(cent)).toBeDefined();
  // Nothing to ask without a claim by the other person.
  expect(reminder(estimate([withCare('9000.00')], { ...pay, childCare: { ...one, expenses: '9000.00', otherPerson: { ...one.otherPerson, claimed: '0.00' } } }))).toBeUndefined();
  // More is possible with attendant care. Another child without a worksheet can account for all the costs.
  expect(estimate([withCare('12345.67')], { ...pay, childCare: one }).status).toBe('estimate');
  expect(estimate([child, none], { ...pay, childCare: care }).status).toBe('estimate');
  expect(estimate([withCare('90071992547409.91'), withCare('90071992547409.91')],
    { ...pay, childCare: { ...one, childrenWithDisability: 2 } }).status).toBe('estimate');
});
