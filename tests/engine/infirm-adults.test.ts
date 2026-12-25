// Invented amounts in cents from Schedule 5 pp. 2–4, SK428 and Worksheet SK428 (25).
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
const interest = (noSlip: string) => ({ noSlip, onTaxRefund: z, creditedNotReceived: z });
const empty = { tuitionTransferred: z, medicalExpenses: z, line109: z };
const common = { federalCaregiver: false, transfer: null, meetsConditions: true, saskatchewanAmount: 'none' };
const person = (netIncome: string, caregiver = true, changes = {}) => ({
  ...empty, care: { ...common, netIncome, eligibleDependant: { caregiver, meetsConditions: true }, ...changes },
});
const adult = (net: string, caregiver = true, changes = {}) => ({ otherDependants: [person(net, caregiver, changes)] });
const couple = (netIncome: string, changes = {}) => ({ maritalStatus: 'married',
  partner: { netIncome, claimPartnerAmount: true, caregiver: true, meetsConditions: true, ...changes } });
const run = (changes: object) => calculateReturn({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, questions, otherInterest: interest('50000.00'), ...changes,
}, files);
function estimate(changes: object) {
  const answer = run(changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
const t = (line: string) => ({ form: 'T1' as const, line });
const p = (line: string) => ({ form: 'SK428' as const, line });
const row = (code: string) => (line: string) => ({ form: 'Schedule 5' as const, part: 'Line ' + code, line });
const src = (name: string) => ({ kind: 'input', name });
const prior = (ref: object) => ({ kind: 'line', ref });
const rate = (id: string, jurisdiction = 'federal') => ({ kind: 'rate', year: 2025, jurisdiction, id });
const money = (ref: object, label: string, amount: number, working: string, ...basis: object[]) =>
  ({ ref, label, value: { kind: 'money', amount }, working, basis });
const path = 'otherDependants[0].care.';
const eligible = path + 'eligibleDependant';

// Row 3 = 16129 + 2687. Subtract income, floor at zero. Between 8624 and 28798,
// subtract that result from min(8601, 28798 - income), floor at zero. Thus 10215
// starts the difference and 20197 ends the plateau. SK = 21440 less income, 0 to 19491.
test.each([
  ['0.00', 1881600, null, 1949100],
  ['0.01', 1881599, null, 1949100],
  ['1948.99', 1686701, null, 1949100],
  ['1949.00', 1686700, null, 1949100],
  ['1949.01', 1686699, null, 1949099],
  ['8623.99', 1019201, null, 1281601],
  ['8624.00', 1019200, null, 1281600],
  ['8624.01', 1019199, 0, 1281599],
  ['10214.99', 860101, 0, 1122501],
  ['10215.00', 860100, 0, 1122500],
  ['10215.01', 860099, 1, 1122499],
  ['18815.99', 1, 860099, 262401],
  ['18816.00', 0, 860100, 262400],
  ['18816.01', 0, 860100, 262399],
  ['20196.99', 0, 860100, 124301],
  ['20197.00', 0, 860100, 124300],
  ['20197.01', 0, 860099, 124299],
  ['21439.99', 0, 735801, 1],
  ['21440.00', 0, 735800, 0],
  ['21440.01', 0, 735799, 0],
  ['28797.99', 0, 1, 0],
  ['28798.00', 0, null, 0],
  ['28798.01', 0, null, 0],
  ['90071992547409.91', 0, null, 0],
] as const)('both Schedule 5 calculations at income %s', (net, first, extra, provincial) => {
  for (const [input, line, code, skLine] of [[couple(net), '30300', '51090', '58120'], [adult(net), '30400', '51100', '58160']] as const) {
    const { result } = estimate(input);
    expect(moneyAt(result, t('15000'))).toBe(5000000);
    expect(moneyAt(result, row(line)(code))).toBe(268700);
    expect(moneyAt(result, t(line))).toBe(first);
    expect(moneyAt(result, p(skLine))).toBe(provincial);
    if (extra === null) expect(result.lines.some(({ ref }) => ref.line === '30425' || ref.part === 'Line 30425')).toBe(false);
    else expect(moneyAt(result, t('30425'))).toBe(extra);
    expect(moneyAt(result, t('84'))).toBe(1612900 + first + (extra ?? 0));
  }
});

// D1 row 9 at the midpoint = 1591 × 37766 / 75532 = 795.50. At the top
// 14538 + 2687 - 8624.01 = 8600.99, one cent short of the 8601 maximum.
test.each([
  ['215648.00', '9500.00', 1533350, 852050, 8050],
  ['253414.00', '8624.01', 1453800, 860099, 1],
  ['253414.01', '9500.00', 1453800, 772500, 87600],
] as const)('the actual 30000 at %s determines both amounts', (income, net, basic, first, extra) => {
  for (const [input, line] of [[adult(net), '30400'], [couple(net), '30300']] as const) {
    const { result } = estimate({ ...input, otherInterest: interest(income) });
    expect(moneyAt(result, t('30000'))).toBe(basic);
    expect(moneyAt(result, t(line))).toBe(first);
    expect(moneyAt(result, t('30425'))).toBe(extra);
  }
});

test.each(['30300', '30400'])('complete Schedule 5 for %s including every source', line => {
  const partner = line === '30300';
  const { result, outcome } = estimate(partner ? couple('12000.00') : adult('12000.00'));
  const a = row(line);
  const b = row('30425');
  const code = partner ? '51090' : '51100';
  const net = partner ? '4' : '51106';
  const sources = partner ? [src('partner.claimPartnerAmount'), src('partner.meetsConditions')]
    : [src(eligible + '.meetsConditions'), src(path + 'meetsConditions'), src('maritalStatus'),
      src('questions.childSupportPayable'), src('questions.sharedCustodyDisagreement')];
  // 18816 - 12000 = 6816. The remaining credit is 8601 - 6816 = 1785.
  expect(result.lines.filter(({ ref }) => ref.form === 'Schedule 5' || [line, '30425'].includes(ref.line))).toEqual([
    money(a('1'), 'Basic personal amount from line 30000 of your return', 1612900, 'T1 line 30000', prior(t('30000'))),
    money(a(code), partner
      ? 'If you are eligible for the Canada caregiver amount for your spouse or common-law partner, enter $2,687 (see line 30425 on page 4).'
      : 'If you are eligible for the Canada caregiver amount for your dependant (other than your infirm child under 18 years of age), enter $2,687 (2) (see line 30425 below).',
    268700, '$2,687.00', rate(partner ? 'infirmPartner' : 'infirmEligibleDependant'), src(partner ? 'partner.caregiver' : eligible + '.caregiver')),
    money(a('3'), 'Line 1 plus line 2', 1881600, '$16,129.00 plus $2,687.00', prior(a('1')), prior(a(code))),
    partner ? money(a(net), "Your spouse's or common-law partner's net income from line 23600 of their return (1)",
      1200000, 'Partner’s net income from T1 page 1', prior({ ...t('Partner net income'), part: 'Step 1 – Identification and other information' }))
      : money(a(net), "Dependant's net income from line 23600 of their return", 1200000, 'Dependant’s net income for all of 2025', src(path + 'netIncome')),
    money(a('5'), `Line 3 minus line 4 (if negative, enter "0") Enter this amount on line ${line} of your return.`,
      681600, '$18,816.00 minus $12,000.00, not below zero', prior(a('3')), prior(a(net))),
    money(t(line), partner ? 'Spouse or common-law partner amount (complete Schedule 5)' : 'Amount for an eligible dependant (complete Schedule 5)',
      681600, 'Schedule 5, line 5', prior(a('5')), ...sources),
    money(b('1'), 'Base amount', 2879800, '$28,798.00', rate('infirmAdultBase')),
    money(b('2'), 'Net income for this person from line 23600 of their return', 1200000, `Schedule 5, line ${line}, row 4`,
      prior(a(net)), prior(a(code)), rate('infirmAdultThreshold')),
    money(b('3'), 'Line 1 minus line 2 (if negative, enter "0") (maximum $8,601)', 860100,
      '$28,798.00 minus $12,000.00, not below zero and at most $8,601.00', prior(b('1')), prior(b('2')), rate('infirmAdultMaximum')),
    money(b('4'), 'Amount claimed on line 30300 or line 30400 of your return, if applicable', 681600, 'T1 line ' + line, prior(t(line))),
    money(b('5'), 'Line 3 minus line 4 (if negative, enter "0") Enter this amount on line 30425 of your return. Allowable amount for this person',
      178500, '$8,601.00 minus $6,816.00, not below zero', prior(b('3')), prior(b('4'))),
    money(t('30425'), 'Canada caregiver amount for spouse or common-law partner, or eligible dependant age 18 or older (complete Schedule 5)',
      178500, 'Schedule 5, line 5', prior(b('5'))),
  ]);
  if (!partner) expect(result.lines.filter(({ ref }) => ref.form === 'SK428' && ['14', '15', '58160'].includes(ref.line))).toEqual([
    money(p('14'), 'Base amount', 2144000, 'Printed base amount', rate('eligibleDependantBase', 'saskatchewan')),
    money(p('15'), "Your eligible dependant's net income from line 23600 of their return", 1200000,
      'Dependant’s net income for all of 2025', src(path + 'netIncome')),
    money(p('58160'), 'Amount for an eligible dependant', 944000, '$21,440.00 minus $12,000.00, not below zero and at most $19,491.00',
      prior(p('14')), prior(p('15')), rate('eligibleDependantMaximum', 'saskatchewan'), ...sources),
  ]);
  // 7250 - 14.5% of 24730 plus 5250 - 10.5% of 28931, each rounded.
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 587639 });
});

test.each([
  ['58200', 'infirmDependant', 992400, '$9,924.00', 48400],
  ['58400', 'caregiver', 1398600, '$13,986.00', 454600],
] as const)('5008-D %s row 4 applies to this person only', (line, choice, amount, shown, left) => {
  // At 12000, row 3 is 21924 - 12000 or min(33094 - 12000,13986).
  // Row 4 is 21440 - 12000. The other adult has income zero and no offset.
  const other = { ...empty, care: { ...common, netIncome: z, saskatchewanAmount: choice, federalCaregiver: true } };
  const { result } = estimate({ otherDependants: [other, person('12000.00', true, { saskatchewanAmount: choice })] });
  const r = (lineNumber: string, i = 2) => ({ form: '5008-D' as const, part: `Line ${line} worksheet, Dependant ${i}`, line: lineNumber });
  expect(result.lines.filter(({ ref }) => ref.part === r('').part && ['4', '5'].includes(ref.line))).toEqual([
    money(r('4'), 'Amount claimed for this dependant on line 58160 of your Form SK428, if any', 944000,
      'SK428 line 58160 for this dependant', prior(p('58160')), src('otherDependants[1].care.eligibleDependant.meetsConditions')),
    money(r('5'), 'Allowable amount for this dependant: line 3 minus line 4 (if negative, enter "0")', left,
      shown + ' minus $9,440.00, not below zero', prior(r('3')), prior(r('4'))),
  ]);
  expect(moneyAt(result, r('3'))).toBe(amount);
  expect(result.lines.some(({ ref }) => ref.part === r('', 1).part && ref.line === '4')).toBe(false);
  expect(moneyAt(result, p(line))).toBe(1398600 + left);
  expect(moneyAt(result, t('30450'))).toBe(860100);
  expect(moneyAt(result, t('30425'))).toBe(178500);
});

// 21440 - 13986 = 7454. At or below it the 58160 subtraction uses up both ceilings.
// 58200 begins falling at 7938. The 484 difference lasts until 58160 reaches zero.
test.each([
  ['0.00', 1949100, 0, 0], ['7453.99', 1398601, 0, 0], ['7454.00', 1398600, 0, 0],
  ['7454.01', 1398599, 1, 1], ['7937.99', 1350201, 48399, 48399], ['7938.00', 1350200, 48400, 48400],
  ['7938.01', 1350199, 48400, 48401], ['19107.99', 233201, 48400, 1165399],
  ['19108.00', 233200, 48400, 1165400], ['19108.01', 233199, 48400, 1165400],
  ['21439.99', 1, 48400, 1165400], ['21440.00', 0, 48400, 1165400], ['21440.01', 0, 48399, 1165399],
  ['21923.99', 0, 1, 1117001], ['21924.00', 0, 0, 1117000], ['21924.01', 0, 0, 1116999],
  ['33093.99', 0, 0, 1], ['33094.00', 0, 0, 0], ['33094.01', 0, 0, 0],
] as const)('Saskatchewan offset and choice reminders at %s', (net, offset, infirm, caregiver) => {
  for (const [saskatchewanAmount, line, value] of [['infirmDependant', '58200', infirm], ['caregiver', '58400', caregiver]] as const) {
    const { result, checklist } = estimate(adult(net, true, { saskatchewanAmount }));
    expect(moneyAt(result, p('58160'))).toBe(offset);
    expect(moneyAt(result, { form: '5008-D', part: `Line ${line} worksheet, Dependant 1`, line: '4' })).toBe(offset);
    expect(moneyAt(result, p(line))).toBe(value);
    expect(checklist.some(c => c.code === 'CHECK_SK_CAREGIVER')).toBe(line === '58200' && caregiver > infirm);
  }
  const omitted = estimate(adult(net, false));
  expect(omitted.checklist.some(c => c.code === 'ELIGIBLE_SK_CAREGIVER')).toBe(caregiver > 0);
  expect(omitted.result.lines.some(({ ref }) => ref.line === '58400')).toBe(false);
});

test('a healthy parent at home can receive both provincial amounts without the federal supplement', () => {
  const { result, outcome } = estimate(adult('12000.00', false, { saskatchewanAmount: 'caregiver' }));
  expect(result.lines.some(({ ref }) => ['51100', '30425'].includes(ref.line))).toBe(false);
  expect(result.lines).toContainEqual(money(row('30400')('3'), 'Line 1 plus line 2', 1612900,
    'Line 1. No Canada caregiver amount on line 2', prior(row('30400')('1')), src(eligible + '.caregiver')));
  // 16129 - 12000 = 4129. SK 9440 + 4546 = 13986.
  expect(moneyAt(result, t('30400'))).toBe(412900);
  expect(moneyAt(result, p('58400'))).toBe(454600);
  // 7250 - 2937.41 + 5250 - 3515.09.
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 604750 });
  expect(estimate(adult('12000.00', false)).checklist).toContainEqual(expect.objectContaining({
    code: 'ELIGIBLE_SK_CAREGIVER', field: path + 'saskatchewanAmount',
    message: 'Check line 58400 as well as line 58160. You may qualify even for a healthy parent or grandparent. If you qualify, the amount left after subtracting line 58160 could lower your tax.',
  }));
});

test('a partner’s unused disability amounts still transfer on both schedules', () => {
  const zero = { ageAmount: z, pensionIncomeAmount: z, tuitionUsed: z };
  const partnerTransfers = { taxableIncome: '12000.00',
    federal: { ...zero, disabilityAmount: '10138.00', basicPersonalAmount: '16129.00', line96: z, tuitionTransferred: z },
    saskatchewan: { ...zero, disabilityAmount: '13986.00', basicPersonalAmount: '19491.00', line31: z, seniorSupplementary: z },
  };
  const { result, outcome, checklist } = estimate({ ...couple('12000.00'), partnerTransfers, taxInstalments: '5000.00' });
  // Both schedules have row 12 zero (12000 below both bases), so transfer row 6 in full.
  for (const [ref, value] of [[t('32600'), 1013800], [p('58640'), 1398600], [t('30425'), 178500],
    [t('33500'), 3486800], [p('58800'), 4291700]] as const) expect(moneyAt(result, ref)).toBe(value);
  // 5000 - (7250 - 5055.86 + 5250 - 4506.29).
  expect(outcome).toEqual({ kind: 'refund', amount: 206215 });
  expect(checklist).toContainEqual(expect.objectContaining({ code: 'PARTNER_CAREGIVER_PROOF', field: 'partner.caregiver',
    message: 'Unless the CRA has approved Form T2201 for the period, it may ask for a signed statement from a medical practitioner showing when your partner’s infirmity began and how long it is expected to last.' }));
});

// A child who turned 18, lived at home at year-end and qualifies for both claims.
// Schedule 5 gives 28798 less income. At 21440 or more, SK428 row 16 gives zero.
// T1 tax = 8319.38 + 20.5% × 22625 less 14.5% × (16129 + 30425).
// SK tax = 5613.62 + 12.5% × 26537 less 10.5% × (19491 + 7704).
test.each([
  ['21440.00', 735800, 1562716],
  ['22000.00', 679800, 1570836],
] as const)('30425 leaves 58210 available at child income %s', (netIncome, extra, balance) => {
  const input = { ...adult(netIncome), otherInterest: interest('80000.00') };
  const child = (claim: string) => estimate({ ...input, dependentChildren: [{ netIncome, claim }] });
  const { result, outcome } = child('childAmount');
  expect(moneyAt(result, t('30425'))).toBe(extra);
  expect(moneyAt(result, p('58160'))).toBe(0);
  expect(moneyAt(result, p('58210'))).toBe(770400);
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: balance });
  // Forgoing 58210 costs 10.5% × 7704.
  expect(child('none').outcome).toEqual({ kind: 'balanceOwing', amount: balance + 80892 });
});

test('a child who turned 18 can use adult care, disability, tuition and medical worksheets together', () => {
  // 12000 is below their 16129 and 19491, so D1 row 13 and 5008-D row 12 give full bases.
  // D1 33199: 1000 - 3% of 12000 = 640. T1 = 16129 + 8601 + 10138 + 5000 + 640.
  // SK = 19491 + 9440 + 4546 + 13986 + 640. No second child amount.
  const transfer = { line98: '16129.00', saskatchewanRow35: '19491.00', taxableIncome: '12000.00' };
  const child = person('12000.00', true, { transfer, saskatchewanAmount: 'caregiver' });
  const { result, outcome } = estimate({ otherDependantsConditions: true,
    otherDependants: [{ ...child, tuitionTransferred: '5000.00', medicalExpenses: '1000.00', line109: '360.00' }],
    dependentChildren: [{ netIncome: '12000.00', claim: 'none' }] });
  for (const [ref, value] of [[t('30400'), 681600], [t('30425'), 178500], [t('31800'), 1013800], [p('58480'), 1398600],
    [t('33500'), 4050800], [p('58800'), 4810300]] as const) expect(moneyAt(result, ref)).toBe(value);
  expect(result.lines.some(({ ref }) => ['30500', '58210', '30450'].includes(ref.line))).toBe(false);
  // 7250 - 5873.66 + 5250 - 5050.82.
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 157552 });
});

test.each([adult('12000.00'), couple('12000.00')])('T691 Part 5 row 11 crosses zero by one cent', input => {
  // G = T5 box 18. Tax = 20081.25 + 26% × (rounded half G - 114750).
  // Part 2 credit = 14.5% × (16129 + 6816 + 1785) = 3585.85. Part 1 row 98 = 1792.93.
  // Minimum = 20.5% × (G - 177882) - 1792.93. At 332255.25, 29853.59 vs 33439.43 - 3585.85.
  const gain = (box18: string) => ({ ...input, otherInterest: null, t5Slips: [{ box18, hasOtherBoxesOrCodes: false }] });
  for (const [g, regular, minimum] of [['332255.00', 3343940, 2985354], ['332255.10', 3343941, 2985356]] as const) {
    const draft = createDraft(2025);
    draft.lines.push(...estimate(gain(g)).result.lines);
    const check = checkMinimumTax(draft, files.federal, false);
    expect(check.part1).toMatchObject({ 98: 179293, 103: minimum });
    expect(check.part2).toMatchObject({ 1: regular, 2: 358585 });
    expect(check.part3[15]).toBe(regular - 358585);
    expect(check.part5[11]).toBe(0);
  }
  expect(run(gain('332255.25'))).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'MINIMUM_TAX_OWED' })] });
});

test('missing optional keys equal false or null, including no claims with zero amounts', () => {
  const partner = { netIncome: z, claimPartnerAmount: true, meetsConditions: true };
  const old = { maritalStatus: 'commonLaw', partner };
  expect(estimate(old)).toEqual(estimate({ ...old, partner: { ...partner, caregiver: false } }));
  const care = { ...common, netIncome: z, meetsConditions: false };
  const blank = estimate({ otherDependants: [{ ...empty, care }] });
  expect(blank).toEqual(estimate({ otherDependants: [{ ...empty, care: { ...care, eligibleDependant: null } }] }));
  expect(blank.result).toEqual(estimate({}).result);
  expect(estimate(couple(z, { caregiver: false, claimPartnerAmount: false, meetsConditions: false })).result.lines
    .some(({ ref }) => ref.form === 'Schedule 5')).toBe(false);
});

test('unconfirmed choices stop only when the income limit still allows something', () => {
  for (const [caregiver, last, limit] of [[true, '28797.99', '28798.00'], [false, '21439.99', '21440.00']] as const) {
    const choice = { caregiver, meetsConditions: false };
    const unconfirmed = { eligibleDependant: choice };
    expect(run(adult(last, caregiver, unconfirmed))).toEqual({ status: 'unsupported', reasons: [{
      field: eligible + '.meetsConditions', code: 'ADULT_ELIGIBLE_CONDITIONS', cra: 'Schedule 5 pages 1 to 4 and SK428 line 58160',
      message: 'Confirm the eligible dependant conditions for this adult. If unsure, check with the CRA or leave the claim out.',
    }] });
    expect(run(adult(last, caregiver, { meetsConditions: false }))).toEqual({ status: 'unsupported', reasons: [
      expect.objectContaining({ field: path + 'meetsConditions', code: 'ADULT_CARE_CONDITIONS' }),
    ] });
    expect(run(couple(last, choice))).toEqual({ status: 'unsupported', reasons: [
      expect.objectContaining({ field: 'partner.meetsConditions', code: 'PARTNER_CONDITIONS' }),
    ] });
    for (const input of [adult(limit, caregiver, { ...unconfirmed, meetsConditions: false }), couple(limit, choice)]) {
      expect(estimate(input).outcome).toEqual(estimate({}).outcome);
    }
  }
});

test('competing claims, support and status changes give reasons without estimates', () => {
  const child = adult('12000.00');
  for (const [input, code] of [
    [{ ...child, ...couple(z) }, 'ELIGIBLE_DEPENDANT_PARTNER'],
    [{ ...child, ...couple(z, { claimPartnerAmount: false, caregiver: false }) }, 'ELIGIBLE_DEPENDANT_PARTNER'],
    [{ ...child, maritalStatus: 'separated', statusChangedIn2025: true }, 'PARTNER_STATUS_CHANGED'],
    [{ ...child, maritalStatus: 'widowed', statusChangedIn2025: true }, 'PARTNER_STATUS_CHANGED'],
    [{ ...child, hasDependants: true }, 'DEPENDANTS'],
    [{ ...child, questions: { ...questions, childSupportPayable: true } }, 'CHILD_SUPPORT_PAYABLE'],
    [{ ...child, questions: { ...questions, sharedCustodyDisagreement: true } }, 'SHARED_CUSTODY_DISAGREEMENT'],
    [{ ...child, questions: { ...questions, childInfirmity: true } }, 'CHILD_INFIRMITY'],
    [{ ...couple('12000.00'), questions: { ...questions, partnerInfirmity: true } }, 'PARTNER_INFIRMITY'],
    [{ ...couple('12000.00'), questions: { ...questions, supportPaid: true } }, 'SUPPORT_PAID'],
  ] as const) expect(run(input)).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code })] });
  for (const maritalStatus of ['separated', 'widowed', 'divorced']) {
    expect(estimate({ ...child, maritalStatus }).outcome).toEqual(estimate(child).outcome);
  }
});

function invalid(changes: object, field: string) {
  const answer = run(changes);
  expect(answer).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field })] });
  expect(JSON.stringify(answer)).not.toMatch(/PrivateMarker|900719925|12345\.67/);
}

test('one eligible dependant across lists, 30450 for a different adult only, and no caregiver without the partner choice', () => {
  invalid(couple(z, { claimPartnerAmount: false }), 'partner.caregiver');
  invalid({ ...adult(z), dependentChildren: [{ netIncome: z, claim: 'eligibleDependant' }] }, eligible);
  invalid({ otherDependants: [person(z, false), person(z)] }, 'otherDependants[1].care.eligibleDependant');
  for (const caregiver of [true, false]) invalid(adult(z, caregiver, { federalCaregiver: true }), path + 'federalCaregiver');
  // The household's one 30400 can be for an adult while 58210 is for a different child.
  const { result } = estimate({ ...adult(z), dependentChildren: [{ netIncome: z, claim: 'childAmount' }] });
  expect(moneyAt(result, p('58210'))).toBe(770400);
  expect(moneyAt(result, t('30400'))).toBe(1881600);
});

test('malformed, missing and unknown fields never echo typed text or amounts', () => {
  const group = (eligibleDependant: unknown) => adult('12345.67', true, { eligibleDependant });
  for (const value of [undefined, false, 'PrivateMarker', 12345.67, []]) invalid(group(value), eligible);
  invalid(group({ caregiver: true, meetsConditions: true, PrivateMarker: 'PrivateMarker' }), eligible);
  invalid(group({ caregiver: true }), eligible + '.meetsConditions');
  invalid(group({ meetsConditions: true }), eligible + '.caregiver');
  invalid({ ...couple(z), partner: { ...couple(z).partner, PrivateMarker: 'PrivateMarker' } }, 'partner');
  for (const value of [null, undefined, 'PrivateMarker', 12345.67, []]) {
    invalid(couple(z, { caregiver: value }), 'partner.caregiver');
    for (const key of ['caregiver', 'meetsConditions']) invalid(group({ caregiver: true, meetsConditions: true, [key]: value }), eligible + '.' + key);
  }
  for (const value of ['', 'PrivateMarker', '90071992547409.92', '-0.01', '0.001']) {
    invalid(couple(value), 'partner.netIncome');
    invalid(adult(value), path + 'netIncome');
  }
});

test('SK428 row 42 or T1 row 106 exceeds safe cents by one with student loan interest', () => {
  // SK row 38 = 19491 + 9440. T1 row 101 = 16129 + 8601. Subtract each from the safe cent limit.
  for (const input of [couple('12000.00'), adult('12000.00')]) {
    expect(moneyAt(estimate({ ...input, studentLoanInterest: '90071992518478.91' }).result, p('42'))).toBe(Number.MAX_SAFE_INTEGER);
    for (const studentLoanInterest of ['90071992518478.92', '90071992522679.92']) {
      invalid({ ...input, studentLoanInterest }, 'studentLoanInterest');
    }
  }
});
