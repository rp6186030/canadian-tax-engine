// Invented cases in cents, from the 2025 forms in docs/adult-dependants-2025.md.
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
const none = { tuitionTransferred: z, medicalExpenses: z, line109: z };
const blank = { netIncome: z, federalCaregiver: false, saskatchewanAmount: 'none', transfer: null, meetsConditions: true };
const full = { line98: z, saskatchewanRow35: z, taxableIncome: z };
const fed = { ...blank, federalCaregiver: true };
const infirm = { ...blank, saskatchewanAmount: 'infirmDependant' };
const caregiver = { ...blank, saskatchewanAmount: 'caregiver' };
const both = { ...infirm, federalCaregiver: true, transfer: full };
const adult = (care: unknown) => ({ ...none, care });
const couple = { maritalStatus: 'married', partner: { netIncome: '40000.00', claimPartnerAmount: false, meetsConditions: false } };
const path = 'otherDependants[0].care';
const run = (otherDependants: unknown[], changes = {}) => calculateReturn({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, questions, otherInterest: { noSlip: '50000.00', onTaxRefund: z, creditedNotReceived: z },
  otherDependants, ...changes,
}, files);
function estimate(people: unknown[], changes = {}) {
  const answer = run(people, changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
const t = (line: string) => ({ form: 'T1' as const, line });
const p = (line: string) => ({ form: 'SK428' as const, line });
const f = (line: string, part = 'Dependant 2') => ({ form: '5000-D1' as const, part, line });
const s = (line: string, part = 'Dependant 2') => ({ form: '5008-D' as const, part, line });
const schedule = (line: string, i?: number) => ({ form: 'Schedule 5' as const, line, part: 'Line 30450' + (i ? ', Dependant ' + i : '') });
const src = (name: string) => ({ kind: 'input', name });
const prev = (ref: object) => ({ kind: 'line', ref });
const rate = (id: string, jurisdiction = 'federal') => ({ kind: 'rate', id, year: 2025, jurisdiction });
const money = (ref: object, label: string, amount: number, working: string, ...basis: object[]) =>
  ({ ref, label, value: { kind: 'money', amount }, working, basis });
const single = '. Any other line in this total is blank';
const federalLabel = 'Canada caregiver amount for other infirm dependants age 18 or older (complete Schedule 5)';

test('Schedule 5 page 5 uses the list position, even for a single claim', () => {
  // 28798 - 21000 = 7798, below 8601.
  const { result } = estimate([none, adult({ ...fed, netIncome: '21000.00' })]);
  const field = (key: string) => src('otherDependants[1].care.' + key);
  expect(result.lines.filter(({ ref }) => ref.form === 'Schedule 5' || ref.line === '30450')).toEqual([
    money(schedule('1', 2), 'Base amount', 2879800, '$28,798.00', rate('adultCaregiverBase')),
    money(schedule('2', 2), "Infirm dependant's net income from line 23600 of their return",
      2100000, 'Dependant’s net income for all of 2025', field('netIncome')),
    money(schedule('3', 2), 'Allowable amount for this dependant: Line 1 minus line 2 (if negative, enter "0") (maximum $8,601)',
      779800, '$28,798.00 minus $21,000.00, not below zero and at most $8,601.00',
      prev(schedule('1', 2)), prev(schedule('2', 2)), rate('adultCaregiverMaximum'), field('federalCaregiver'), field('meetsConditions')),
    { ref: schedule('51120'), label: 'Enter the number of dependants you are claiming this amount for.',
      value: { kind: 'count', count: 1 }, working: 'Count each dependant with a positive amount on line 3 once', basis: [prev(schedule('3', 2))] },
    money(t('30450'), federalLabel, 779800, 'Schedule 5 Line 30450, Dependant 2 line 3' + single, prev(schedule('3', 2))),
  ]);
});

test('5008-D page 1 keeps two choices apart and leaves row 4 blank even with another child on 58160', () => {
  // 21924 - 10000 = 11924. A healthy parent aged 70 living with the filer gets 33094 - 21000 = 12094.
  const { result } = estimate([adult({ ...infirm, netIncome: '10000.00' }), adult({ ...caregiver, netIncome: '21000.00' })],
    { dependentChildren: [{ netIncome: z, claim: 'eligibleDependant' }], eligibleDependantConditions: true });
  expect(moneyAt(result, p('58160'))).toBe(1949100);
  for (const [line, i, key, label, base, text, net, dollars, allowed] of [
    ['58200', 1, 'infirmDependant', 'Amount for infirm dependants age 18 or older', 2192400, '$21,924.00', 1000000, '$10,000.00', 1192400],
    ['58400', 2, 'caregiver', 'Caregiver amount', 3309400, '$33,094.00', 2100000, '$21,000.00', 1209400],
  ] as const) {
    const part = 'Line ' + line + ' worksheet';
    const row = (n: string) => s(n, part + ', Dependant ' + i);
    const field = (name: string) => src(`otherDependants[${i - 1}].care.${name}`);
    expect(result.lines.filter(({ ref }) => ref.part?.startsWith(part) || ref.line === line)).toEqual([
      money(row('1'), 'Base amount', base, text, rate(key + 'Base', 'saskatchewan')),
      money(row('2'), "Dependant's net income from line 23600 of their return", net, 'Dependant’s net income for all of 2025', field('netIncome')),
      money(row('3'), 'Line 1 minus line 2 (if negative, enter "0") (maximum $13,986 per dependant)', allowed,
        text + ' minus ' + dollars + ', not below zero and at most $13,986.00',
        prev(row('1')), prev(row('2')), rate(key + 'Maximum', 'saskatchewan'), field('saskatchewanAmount'), field('meetsConditions')),
      money(row('5'), 'Allowable amount for this dependant: line 3 minus line 4 (if negative, enter "0")', allowed,
        'Line 3. No amount on line 58160 for this dependant', prev(row('3')), src('hasDependants')),
      money(s('6', part), 'Add the amounts from line 5 of columns 1, 2, and 3 (and others, if any). Enter the total from line 6 on line '
        + line + ' of your Form SK428.', allowed, 'Line 5' + single, prev(row('5'))),
      money(p(line), label + ' (use Worksheet SK428)', allowed, '5008-D, ' + part + ', line 6', prev(s('6', part))),
    ]);
  }
});

test('5000-D1 page 6 and 5008-D page 2 skip the child rows and transfer only unused credits', () => {
  // Adult child with 21000 taxable. 10138 + 16129 - 21000 = 5267. 13986 + 19491 - 21000 = 12477.
  const transfer = { line98: '16129.00', saskatchewanRow35: '19491.00', taxableIncome: '21000.00' };
  const { result } = estimate([none, adult({ ...blank, netIncome: '22000.00', transfer })]);
  const field = (key: string) => src('otherDependants[1].care.transfer.' + key);
  const conditions = src('otherDependants[1].care.meetsConditions');
  const zero = 'Age 18 or older at year-end, so enter zero';
  const income = "Dependant's taxable income from line 26000 of their return";
  const allowed = 'Allowable amount for this dependant';
  expect(result.lines.filter(({ ref }) => ref.part === 'Dependant 2' || ['31800', '58480'].includes(ref.line))).toEqual([
    money(f('1'), 'Base amount', 1013800, '$10,138.00', rate('childDisabilityBase')),
    money(f('7'), 'If the dependant was under 18 years of age on December 31, 2025, enter the amount from line 6. If the dependant was 18 years of age or older, enter "0".',
      0, zero, conditions),
    money(f('8'), 'Line 1 plus line 7 (maximum $16,052)', 1013800, '$10,138.00 plus $0.00, at most $16,052.00',
      prev(f('1')), prev(f('7')), rate('childDisabilityMaximum')),
    money(f('9'), "For provinces and territories other than Quebec: amount from line 98 of your dependant's return",
      1612900, 'Dependant’s T1 line 98', field('line98')),
    money(f('10'), 'Line 8 plus line 9', 2626700, '$10,138.00 + $16,129.00' + single, prev(f('8')), prev(f('9'))),
    money(f('11'), income, 2100000, 'Dependant’s T1 line 26000', field('taxableIncome')),
    money(f('12'), 'Line 10 minus line 11 (if negative, enter "0")', 526700, '$26,267.00 minus $21,000.00, not below zero', prev(f('10')), prev(f('11'))),
    money(f('13'), allowed, 526700, 'Lesser of $10,138.00 and $5,267.00', prev(f('8')), prev(f('12')), conditions),
    money(t('31800'), 'Disability amount transferred from a dependant (use Federal Worksheet)', 526700,
      '5000-D1 Dependant 2 line 13' + single, prev(f('13'))),
    money(s('1'), 'Base amount', 1398600, '$13,986.00', rate('childDisabilityBase', 'saskatchewan')),
    money(s('6'), 'Line 2 minus line 5 (if negative, enter "0")', 0, zero, conditions),
    money(s('7'), 'Line 1 plus line 6 (maximum $27,972)', 1398600, '$13,986.00 plus $0.00, at most $27,972.00',
      prev(s('1')), prev(s('6')), rate('childDisabilityMaximum', 'saskatchewan')),
    money(s('8'), "Enter the amount from line 35 of the dependant's Form SK428.", 1949100, 'Dependant’s SK428 line 35', field('saskatchewanRow35')),
    money(s('9'), 'Line 7 plus line 8', 3347700, '$13,986.00 + $19,491.00' + single, prev(s('7')), prev(s('8'))),
    money(s('10'), income, 2100000, 'Dependant’s T1 line 26000', field('taxableIncome')),
    money(s('11'), 'Line 9 minus line 10 (if negative, enter "0")', 1247700, '$33,477.00 minus $21,000.00, not below zero', prev(s('9')), prev(s('10'))),
    money(s('12'), allowed, 1247700, 'Lesser of $13,986.00 and $12,477.00', prev(s('7')), prev(s('11')), conditions),
    money(p('58480'), 'Disability amount transferred from a dependant (use Worksheet SK428)', 1247700,
      '5008-D Dependant 2 line 12' + single, prev(s('12'))),
  ]);
});

// Schedule 5 p5: cap 28798 - net at 8601 through 20197, then decline to zero at 28798.
test.each([
  ['20196.99', 860100], ['20197.00', 860100], ['20197.01', 860099],
  ['28797.99', 1], ['28798.00', 0], ['28798.01', 0],
] as const)('30450 at %s and the count on 51120', (netIncome, expected) => {
  const { result, checklist } = estimate([adult({ ...fed, netIncome, meetsConditions: expected > 0 })]);
  expect(moneyAt(result, t('30450'))).toBe(expected);
  expect(result.lines.find(row => row.ref.line === '51120')?.value).toEqual({ kind: 'count', count: expected ? 1 : 0 });
  expect(checklist.filter(item => item.code === 'ADULT_FEDERAL_ZERO')).toEqual(expected ? [] : [{
    field: path + '.federalCaregiver', code: 'ADULT_FEDERAL_ZERO', cra: null,
    message: 'This person’s net income is too high for line 30450. Nothing is claimed for them on that line or counted on line 51120.',
  }]);
});

// 5008-D p1: 21924 and 33094 less net, each limited to 13986. The second is strictly
// larger only between 21924 - 13986 = 7938 and 33094, even if the first is zero.
test.each([
  ['7937.99', 1398600, 1398600], ['7938.00', 1398600, 1398600], ['7938.01', 1398599, 1398600],
  ['19107.99', 281601, 1398600], ['19108.00', 281600, 1398600], ['19108.01', 281599, 1398599],
  ['21923.99', 1, 1117001], ['21924.00', 0, 1117000], ['21924.01', 0, 1116999],
  ['33093.99', 0, 1], ['33094.00', 0, 0], ['33094.01', 0, 0],
] as const)('58200 or 58400 at %s', (netIncome, a, b) => {
  for (const [claim, line, expected, absent] of [[infirm, '58200', a, '58400'], [caregiver, '58400', b, '58200']] as const) {
    const { result, checklist } = estimate([adult({ ...claim, netIncome, meetsConditions: expected > 0 })]);
    expect(moneyAt(result, p(line))).toBe(expected);
    expect(result.lines.some(row => row.ref.line === absent)).toBe(false);
    expect(checklist.filter(item => item.code === 'CHECK_SK_CAREGIVER')).toEqual(line === '58200' && b > a ? [{
      field: path + '.saskatchewanAmount', code: 'CHECK_SK_CAREGIVER', cra: null,
      message: 'Line 58400 would give a larger amount than line 58200 for this person. If you lived together, check the conditions for line 58400. This estimate keeps your choice.',
    }] : []);
    expect(checklist.filter(item => item.code === 'ADULT_SK_ZERO')).toEqual(expected ? [] : [{
      field: path + '.saskatchewanAmount', code: 'ADULT_SK_ZERO', cra: null,
      message: 'This person’s net income is too high for the Saskatchewan amount you chose. Nothing is claimed for them on that line.',
    }]);
  }
});

// 5000-D1 row 13 and 5008-D row 12 start falling above 16129 and 19491.
// The last cent disappears at 16129 + 10138 = 26267 and 19491 + 13986 = 33477.
test.each([
  ['16128.99', 1013800, 1398600], ['16129.00', 1013800, 1398600], ['16129.01', 1013799, 1398600],
  ['19490.99', 677601, 1398600], ['19491.00', 677600, 1398600], ['19491.01', 677599, 1398599],
  ['26266.99', 1, 721001], ['26267.00', 0, 721000], ['26267.01', 0, 720999],
  ['33476.99', 0, 1], ['33477.00', 0, 0], ['33477.01', 0, 0],
] as const)('transfer at %s of taxable income', (taxableIncome, federalAmount, provincial) => {
  const transfer = { line98: '16129.00', saskatchewanRow35: '19491.00', taxableIncome };
  const { result } = estimate([adult({ ...blank, netIncome: '40000.00', transfer, meetsConditions: provincial > 0 })]);
  expect(moneyAt(result, t('31800'))).toBe(federalAmount);
  expect(moneyAt(result, p('58480'))).toBe(provincial);
});

test('four columns, two positive Schedule 5 claims, a child and an adult with the same net income', () => {
  // Federal 8601 + 7798. SK 13986 + 924 + 0 + 0. Only the younger child gets supplements.
  const people = [adult(both), adult({ ...infirm, federalCaregiver: true, netIncome: '21000.00' }),
    adult({ ...infirm, federalCaregiver: true, netIncome: '30000.00' }), adult({ ...infirm, netIncome: '22000.00' })];
  const child = { claim: 'none', netIncome: z, disability: { caregiverAmount: false, transfer: { ...full, careExpenses: z }, meetsConditions: true } };
  const { result } = estimate(people, { dependentChildren: [child] });
  expect(result.lines).toContainEqual(money(t('30450'), federalLabel, 1639900, '$8,601.00 + $7,798.00 + $0.00' + single,
    prev(schedule('3', 1)), prev(schedule('3', 2)), prev(schedule('3', 3))));
  expect(result.lines.find(row => row.ref.line === '51120')).toMatchObject({ value: { kind: 'count', count: 2 },
    basis: [prev(schedule('3', 1)), prev(schedule('3', 2)), prev(schedule('3', 3))] });
  expect(result.lines.find(row => row.ref.part === 'Line 58200 worksheet')).toMatchObject({
    working: '$13,986.00 + $924.00 + $0.00 + $0.00' + single, value: { amount: 1491000 },
    basis: [1, 2, 3, 4].map(i => prev(s('5', 'Line 58200 worksheet, Dependant ' + i))),
  });
  expect(result.lines).toContainEqual(money(t('31800'), 'Disability amount transferred from a dependant (use Federal Worksheet)',
    2619000, '$16,052.00 + $10,138.00' + single, prev(f('13', 'Child 1')), prev(f('13', 'Dependant 1'))));
  expect(result.lines).toContainEqual(money(p('58480'), 'Disability amount transferred from a dependant (use Worksheet SK428)',
    4195800, '$27,972.00 + $13,986.00' + single, prev(s('12', 'Child 1')), prev(s('12', 'Dependant 1'))));
});

test('credits change both balance and refund without adding the dependant’s income to line 15000', () => {
  // Interest 50000. T1 7250 less 14.5% of (16129 + federal claims), SK 5250 less 10.5% of
  // (19491 + SK claims). Round the combined credit once in each jurisdiction.
  for (const [care, owing] of [[null, 811473], [fed, 686759], [infirm, 664620], [caregiver, 664620],
    [{ ...blank, transfer: full }, 517619], [both, 246052]] as const) {
    expect(estimate([adult(care)]).outcome).toEqual({ kind: 'balanceOwing', amount: owing });
    expect(estimate([adult(care)], { taxInstalments: '9000.00' }).outcome).toEqual({ kind: 'refund', amount: 900000 - owing });
  }
  // A parent aged 70, no impairment. No federal claim. 33094 - 20000 = 13094.
  const { result } = estimate([adult({ ...caregiver, netIncome: '20000.00' })], couple);
  expect(moneyAt(result, t('15000'))).toBe(5000000);
  expect(moneyAt(result, p('58400'))).toBe(1309400);
  expect(result.lines.some(row => ['30450', '51120', '58200'].includes(row.ref.line))).toBe(false);
});

test('a child who turned 18 can stay on 58210 and use only the adult worksheets with tuition and medical', () => {
  // 16129 + 8601 + 10138 + 5000 + 4000 = 43868. 7250 - 6360.86 = 889.14.
  // 19491 + 13986 + 7704 + 13986 + 4000 = 59167. SK credit 6212.54 reduces 5250 to zero.
  const person = { ...adult(both), tuitionTransferred: '5000.00', medicalExpenses: '4000.00' };
  const changes = { dependentChildren: [{ claim: 'childAmount', netIncome: z }], otherDependantsConditions: true };
  const { result, outcome } = estimate([person], changes);
  expect(moneyAt(result, t('33500'))).toBe(4386800);
  expect(moneyAt(result, p('58800'))).toBe(5916700);
  expect(result.lines.some(row => row.ref.part === 'Child 1' || row.ref.line === '30500')).toBe(false);
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 88914 });
  expect(run([person], { ...changes, otherDependantsConditions: false })).toMatchObject({
    status: 'unsupported', reasons: [{ code: 'OTHER_DEPENDANTS_CONDITIONS' }],
  });
});

// Gain G in T5 box 18, taxable half rounded up. Regular = 20081.25 + 26% over 114750
// less 14.5% of (16129 + 8601 and/or 10138). Minimum = (G - 177882) × 20.5%
// less half that credit. Values in order give minimum minus regular of -1, 0 and +1 cent.
test.each([
  [fed, 358585, 179293, '332254.96', 3343939, '332255.10', 3343941, '332255.25'],
  [{ ...blank, transfer: full }, 380872, 190436, '330769.10', 3324623, '330769.25', 3324625, '330769.40'],
  [both, 505586, 252793, '322454.86', 3216538, '322454.96', 3216539, '322455.10'],
] as const)('T691 Parts 1, 2, 3 and 5 at credit %s', (care, credit, half, below, taxBelow, equal, taxEqual, above) => {
  const gain = (box18: string) => ({ otherInterest: null, t5Slips: [{ box18, hasOtherBoxesOrCodes: false }] });
  for (const [amount, tax, delta] of [[below, taxBelow, -1], [equal, taxEqual, 0]] as const) {
    const draft = createDraft(2025);
    draft.lines.push(...estimate([adult(care)], gain(amount)).result.lines);
    const check = checkMinimumTax(draft, files.federal, false);
    expect(check.part1).toMatchObject({ 98: half, 103: tax - credit + delta });
    expect(check.part2).toMatchObject({ 1: tax, 2: credit });
    expect(check.part3[15]).toBe(tax - credit);
    expect(check.part5[11]).toBe(0);
  }
  expect(run([adult(care)], gain(above))).toEqual({ status: 'unsupported', reasons: [
    expect.objectContaining({ code: 'MINIMUM_TAX_OWED' }),
  ] });
});

test('omitted, null and no claims, including a false answer, leave the lines unchanged', () => {
  expect(estimate([adult(null)])).toEqual(estimate([none]));
  const noClaims = estimate([adult({ ...blank, meetsConditions: false })]);
  expect(noClaims.result).toEqual(estimate([]).result);
  expect(noClaims.outcome).toEqual(estimate([]).outcome);
  expect(estimate([adult(both)]).checklist).toEqual(expect.arrayContaining([
    expect.objectContaining({ code: 'OTHER_DEPENDANT_CREDITS',
      message: 'Check any amounts you left out on lines 30400, 58160, 30450, 58200, 58400, 31800 and 58480. They can only reduce tax to zero. If you cannot use them all, check whether another eligible person could claim. BrightTax cannot split these claims or estimate line 30425.' }),
    expect.objectContaining({ code: 'ADULT_CARE_PROOF',
      message: 'Unless the CRA has an approved Form T2201 for the period, it may ask for a signed statement from a medical practitioner showing when the impairment began and how long it is expected to last.' }),
  ]));
  expect(estimate([adult(caregiver)]).checklist.some(item => item.code === 'ADULT_CARE_PROOF')).toBe(false);
});

test('a positive claim needs its own confirmation even when the transfer entries are all zero', () => {
  for (const care of [fed, infirm, caregiver, { ...caregiver, netIncome: '30000.00' }, { ...blank, transfer: full }, both,
    { ...fed, netIncome: '33476.99', transfer: { line98: '16129.00', saskatchewanRow35: '19491.00', taxableIncome: '33476.99' } }]) {
    const prefix = care === fed || care === both
      ? 'Check line 30400 first if you had no spouse or common-law partner and lived with the dependant. BrightTax cannot estimate that claim for an infirm adult. ' : '';
    expect(run([none, adult({ ...care, meetsConditions: false })], { otherDependantsConditions: true })).toEqual({
      status: 'unsupported', reasons: [{
        field: 'otherDependants[1].care.meetsConditions', code: 'ADULT_CARE_CONDITIONS',
        cra: 'Schedule 5, 5000-D1 line 31800 and 5008-PC lines 58200, 58400 and 58480',
        message: prefix + 'Confirm the conditions for each adult claim. If you cannot confirm them, check with the CRA or leave the claim out.',
      }],
    });
  }
  expect(run([adult(both)], { hasDependants: true })).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({
    code: 'DEPENDANTS', field: 'hasDependants',
    message: 'BrightTax cannot estimate this dependant claim. If you had no spouse or common-law partner and lived with an adult you support, check lines 30400 and 58160. BrightTax cannot work out an eligible dependant claim for an infirm adult or split a claim.',
  })] });
  for (const [changes, code] of [
    [{ questions: { ...questions, childInfirmity: true } }, 'CHILD_INFIRMITY'],
    [{ ...couple, questions: { ...questions, partnerInfirmity: true } }, 'PARTNER_INFIRMITY'],
    [{ questions: { ...questions, childCareDisability: true }, dependentChildren: [{ claim: 'none', netIncome: z }],
      childCare: { childrenBorn2019OrLater: 0, childrenBorn2009To2018: 0, childrenWithDisability: 1,
        expenses: '200.00', meetsConditions: true, otherPerson: null } }, 'CHILD_CARE_DISABILITY'],
  ] as const) {
    expect(run([adult(both)], changes)).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code })] });
  }
});

function invalid(care: unknown, suffix = '', changes = {}, field = path + suffix) {
  const answer = run([adult(care)], changes);
  expect(answer).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field })] });
  expect(JSON.stringify(answer)).not.toMatch(/PrivateMarker|900719925|12345\.67/);
}

test('required amounts, choices and incompatible entries fail at the field without repeating typed values', () => {
  invalid({ ...both, PrivateMarker: 'PrivateMarker' });
  invalid({ ...both, transfer: { ...full, PrivateMarker: 'PrivateMarker' } }, '.transfer');
  for (const bad of [undefined, false, [], 'PrivateMarker']) {
    invalid(bad);
    invalid({ ...both, transfer: bad }, '.transfer');
  }
  for (const key of ['meetsConditions', 'federalCaregiver']) {
    for (const bad of [null, undefined, 0, 'PrivateMarker']) invalid({ ...both, [key]: bad }, '.' + key);
  }
  for (const bad of [null, undefined, 0, 'PrivateMarker', 'both', ['infirmDependant', 'caregiver']]) {
    invalid({ ...both, saskatchewanAmount: bad }, '.saskatchewanAmount');
  }
  for (const bad of [null, undefined, 12345.67, '', '-0.01', '1.001', 'PrivateMarker', '90071992547409.92']) {
    invalid({ ...both, netIncome: bad }, '.netIncome');
    for (const key of Object.keys(full)) invalid({ ...both, transfer: { ...full, [key]: bad } }, '.transfer.' + key);
  }
  invalid({ ...both, transfer: { ...full, careExpenses: z } }, '.transfer');
  invalid({ ...both, transfer: { ...full, taxableIncome: '0.01' } }, '.transfer.taxableIncome');
});

test('maximum safe totals on both adult worksheets, then one excess cent', () => {
  // 90071992547409.91 less the bases of 10138 and 13986. The two totals never enter 15000.
  const transfer = { line98: '90071992537271.91', saskatchewanRow35: '90071992533423.91', taxableIncome: z };
  const { result } = estimate([adult({ ...both, transfer })]);
  expect(moneyAt(result, f('10', 'Dependant 1'))).toBe(Number.MAX_SAFE_INTEGER);
  expect(moneyAt(result, s('9', 'Dependant 1'))).toBe(Number.MAX_SAFE_INTEGER);
  invalid({ ...both, transfer: { ...transfer, line98: '90071992537271.92' } }, '.transfer.line98');
  invalid({ ...both, transfer: { ...transfer, saskatchewanRow35: '90071992533423.92' } }, '.transfer.saskatchewanRow35');
  // T1 row 101 is 34868, SK428 row 38 is 47463. The second case fits federally only.
  for (const studentLoanInterest of ['90071992547409.91', '90071992507409.91']) {
    invalid(both, '', { studentLoanInterest }, 'studentLoanInterest');
  }
});
