// Invented amounts, 2025 T1, Schedule 5, SK428, 5000-D1 and T691. All expectations in cents.
import { expectMinimumTax } from './minimum-tax-assertions';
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

type Fields = Record<string, unknown>;
const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false]));
const partner = (netIncome = '0.00', claimPartnerAmount = true, meetsConditions = true) =>
  ({ netIncome, claimPartnerAmount, meetsConditions });
const interest = (noSlip = '50000.00') => ({ creditedNotReceived: '0.00', onTaxRefund: '0.00', noSlip });
const run = (changes: Fields = {}) => calculateReturn({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'married', partner: partner(),
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions, ...changes,
}, files);
function estimate(changes: Fields = {}) {
  const answer = run(changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
function blocked(changes: Fields, code: string) {
  expect(run(changes)).toEqual({ status: 'unsupported', reasons: expect.arrayContaining([expect.objectContaining({ code })]) });
}
const t1 = (line: string) => ({ form: 'T1' as const, line });
const province = (line: string) => ({ form: 'SK428' as const, line });
const s5 = (line: string) => ({ form: 'Schedule 5', part: 'Line 30300', line });
const page = (line: string) => ({ form: 'T1', part: 'Step 1 – Identification and other information', line });
const net = page('Partner net income');
const source = (name: string) => ({ kind: 'input', name });
const prior = (ref: object) => ({ kind: 'line', ref });
const rate = (id: string, jurisdiction = 'federal') => ({ kind: 'rate', year: 2025, jurisdiction, id });
const money = (ref: object, label: string, amount: number, working: string, ...basis: object[]) =>
  ({ ref, label, value: { kind: 'money', amount }, working, basis });

test.each([
  ['married', 1, 'Married'], ['commonLaw', 2, 'Living common-law'], ['widowed', 3, 'Widowed'],
  ['divorced', 4, 'Divorced'], ['separated', 5, 'Separated'],
] as const)('T1 page 1 box for %s and no change to other lines for those without a partner', (maritalStatus, count, label) => {
  const otherInterest = interest();
  const answer = estimate({ maritalStatus, partner: count <= 2 ? partner() : null, otherInterest });
  expect(answer.result.lines[0]).toEqual({ ref: page('Marital status'), label: 'Marital status on December 31, 2025:',
    value: { kind: 'count', count }, working: `Box ${count} – ${label}`, basis: [source('maritalStatus')] });
  if (count > 2) {
    const single = estimate({ maritalStatus: 'single', partner: null, otherInterest });
    expect(answer.result.lines.slice(1)).toEqual(single.result.lines);
    expect(answer.checklist).toEqual(single.checklist);
    expect(answer.outcome).toEqual(single.outcome);
    blocked({ maritalStatus, partner: null, statusChangedIn2025: true }, 'PARTNER_STATUS_CHANGED');
  }
});

test('the whole year, with both claims and no caregiver line 51090', () => {
  // S5 line 5 = 16129 - 1949. SK428 13 = min(19491, 21440 - 1949).
  const { result, outcome } = estimate({ otherInterest: interest(), partner: partner('1949.00') });
  const claim = [source('partner.claimPartnerAmount'), source('partner.meetsConditions')];
  const label = "Your spouse's or common-law partner's net income from line 23600 of their return";
  expect(result.lines.filter(({ ref }) => ref.form === 'Schedule 5' || ['Partner net income', '30300', '58120'].includes(ref.line)
    || (ref.form === 'SK428' && ['11', '12'].includes(ref.line)))).toEqual([
    money(net, 'Net income from line 23600 of their return (or the amount that it would be if they filed a return, even if the amount is "0")',
      194900, 'Your partner’s net income for all of 2025', prior(page('Marital status')), source('partner.netIncome')),
    money(s5('1'), 'Basic personal amount from line 30000 of your return', 1612900, 'T1 line 30000', prior(t1('30000'))),
    money(s5('3'), 'Line 1 plus line 2', 1612900, 'Line 1. No Canada caregiver amount on line 2', prior(s5('1')), source('partner.caregiver')),
    money(s5('4'), label + ' (1)', 194900, 'Partner’s net income from T1 page 1', prior(net)),
    money(s5('5'), 'Line 3 minus line 4 (if negative, enter "0") Enter this amount on line 30300 of your return.',
      1418000, '$16,129.00 minus $1,949.00, not below zero', prior(s5('3')), prior(s5('4'))),
    money(t1('30300'), 'Spouse or common-law partner amount (complete Schedule 5)', 1418000, 'Schedule 5, line 5', prior(s5('5')), ...claim),
    money(province('11'), 'Base amount', 2144000, 'Printed base amount', rate('partnerBase', 'saskatchewan')),
    money(province('12'), label, 194900, 'Partner’s net income from T1 page 1', prior(net)),
    money(province('58120'), 'Spouse or common-law partner amount', 1949100, '$21,440.00 minus $1,949.00, not below zero and at most $19,491.00',
      prior(province('11')), prior(province('12')), rate('partnerMaximum', 'saskatchewan'), ...claim),
  ]);
  // T1: 7250 - 14.5% of 30309 = 2855.19. SK: 5250 - 10.5% of 38982 = 1156.89.
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 401208 });
});

// S5 floors 16129 minus income. SK has a plateau through 21440 - 19491, then a dollar-for-dollar fall.
test.each([
  ['0.00', 1612900, 1949100], ['0.01', 1612899, 1949100],
  ['1948.99', 1418001, 1949100], ['1949.00', 1418000, 1949100], ['1949.01', 1417999, 1949099],
  ['16128.99', 1, 531101], ['16129.00', 0, 531100], ['16129.01', 0, 531099],
  ['21439.99', 0, 1], ['21440.00', 0, 0], ['21440.01', 0, 0], ['90071992547409.91', 0, 0],
] as const)('whole-year partner income %s is never part of total income', (income, fed, provincial) => {
  const { result } = estimate({ maritalStatus: 'commonLaw', otherInterest: interest(), partner: partner(income) });
  expect(moneyAt(result, t1('15000'))).toBe(5000000);
  expect(moneyAt(result, t1('30300'))).toBe(fed);
  expect(moneyAt(result, province('58120'))).toBe(provincial);
});

test('use the actual line 30000 even partway through the reduction and at age 65', () => {
  // D1 page 3: midpoint (215648 - 177882) / 75532 reduces 16129 by half of 1591.
  for (const [income, amount] of [['177882.00', 1612900], ['215648.00', 1533350], ['253414.00', 1453800]] as const) {
    const { result } = estimate({ birthYear: 1960, otherInterest: interest(income) });
    expect(moneyAt(result, t1('30300'))).toBe(amount);
    expect(moneyAt(result, province('58120'))).toBe(1949100);
    expect(moneyAt(result, province('58220'))).toBe(202800);
  }
  const { result } = estimate({ birthYear: 1960 });
  expect(moneyAt(result, t1('84'))).toBe(1612900 + 902800 + 1612900);
  expect(moneyAt(result, province('20'))).toBe(1949100 + 578500 + 1949100 + 202800);
});

test('opting out leaves both claims blank and warns up to the provincial limit', () => {
  // With no partner credits: 7250 - 2338.71 + 5250 - 2046.56.
  for (const income of ['0.00', '21439.99', '21440.00']) {
    const { result, checklist, outcome } = estimate({ otherInterest: interest(), partner: partner(income, false, false) });
    expect(result.lines.filter(({ ref }) => ref.form === 'Schedule 5' || ['30300', '58120'].includes(ref.line))).toEqual([]);
    expect(outcome).toEqual({ kind: 'balanceOwing', amount: 811473 });
    expect(checklist.some(item => item.code === 'PARTNER_AMOUNT_OMITTED')).toBe(income !== '21440.00');
  }
  blocked({ partner: partner('21439.99', true, false) }, 'PARTNER_CONDITIONS');
  expect(estimate({ partner: partner('21440.00', true, false) }).outcome).toEqual({ kind: 'zero' });
});

test('Schedule 9 and federal political receipts can come from either partner', () => {
  // Tax before gifts: 7250 - 4677.41 + 5250 - 4093.11. S9 200 × 14.5% + 100 × 29%,
  // SK 200 × 10.5% + 100 × 14.5%. Federal political contribution 100 × 75%.
  const { result, outcome } = estimate({ otherInterest: interest(), donations: { charities: '300.00', governments: '0.00',
    foreignUniversities: '0.00', unitedNationsAndForeignCharities: '0.00', ecologicalAndCultural: '0.00', ecologicalFeb2014To2015: '0.00' },
    politicalContributions: { federal: '100.00', saskatchewan: '0.00' } });
  expect(result.lines).toContainEqual(money(t1('40900'), 'Total federal political contributions (attach receipts)', 10000,
    'Eligible amount on federal receipts from either of you', source('politicalContributions.federal'), source('maritalStatus')));
  expect(moneyAt(result, t1('34900'))).toBe(5800);
  expect(moneyAt(result, province('58969'))).toBe(3550);
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 372948 - 5800 - 3550 - 7500 });
});

test('T691 Part 5 line 11 on both sides of zero and at equality', () => {
  // S3 × 50%. For .12, .17, .18 the taxable halves are 162489.06, .09, .09.
  // T1 40400 = 20081.25 + 26% of the excess over 114750 = 32493.41 in all three.
  // 33800 and 35000 = 32258 × 14.5% = 4677.41. Regular tax 27816.00.
  // T691 97 = (full gain - 177882) × 20.5%. Subtract 2338.71 (50% of 33800).
  const gain = (box18: string) => ({ t5Slips: [{ box18, hasOtherBoxesOrCodes: false }] });
  for (const [amount, minimum] of [['324978.12', 2781599], ['324978.17', 2781600]] as const) {
    const { result } = estimate(gain(amount));
    const draft = createDraft(2025);
    draft.lines.push(...result.lines);
    const check = checkMinimumTax(draft, files.federal, false);
    expect(check.part1).toMatchObject({ 98: 233871, 103: minimum });
    expect(check.part2).toMatchObject({ 1: 3249341, 2: 467741 });
    expect(check.part3[15]).toBe(2781600);
    expect(check.part5[11]).toBe(0);
  }
  // .18 gives 30154.72 - 2338.71 = 27816.01, a cent more than regular tax.
  expectMinimumTax(run(gain('324978.18')), 1);
  expect(estimate({ ...gain('324978.18'), partner: partner('0.00', false) }).status).toBe('estimate');
});

const medical = (netIncome: string, expenses = '7000.00', wageLossPlanIncome = false) => ({
  partner: partner(netIncome, false, false),
  t4Slips: [{ box10: 'SK', box14: '10000.00', box16: null, box16A: null, box18: null, box20: null, box22: null,
    box24: '0.00', box26: '0.00', box28: { cppQpp: false, ei: false, ppip: false },
    box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false }],
  medicalExpenses: { expenses, meetsConditions: true, wageLossPlanIncome, attendantOrFacilityCare: false },
});
const d1 = (line: string, second = false) => ({ form: '5000-D1', line, part: 'Line 45200 worksheet' + (second ? ', column 2' : '') });
const adjustments = source('questions.partnerMedicalAdjustments');
const supplementLabel = 'Refundable medical expense supplement (use Federal Worksheet)';
const ageTests = [source('birthYear'), source('residentOfSaskatchewanAllYear'), rate('medicalSupplementBornBy'),
  prior(t1('33200')), prior(t1('23600')), rate('medicalSupplementNetLimit'), prior(net), adjustments];
const payTests = [prior(t1('10100')), prior(t1('20700')), prior(t1('21200')), rate('medicalSupplementEarnedMinimum'),
  source('medicalExpenses.wageLossPlanIncome')];

test('5000-D1 page 9 uses both columns even when neither partner credit is requested', () => {
  // 7000 - 3% of own 10000 = 6700 on both forms. 25% = 1675, capped at 1504.
  // Adjusted family net = 40000. Less 33294 leaves 6706. 5% = 335.30. Refund 1168.70.
  const { result, outcome } = estimate(medical('30000.00'));
  expect(moneyAt(result, t1('33200'))).toBe(670000);
  expect(moneyAt(result, province('58769'))).toBe(670000);
  expect(result.lines.filter(({ ref }) => ref.part === d1('', true).part || (ref.part === d1('').part && ref.line === '6')
    || ref.line === '45200')).toEqual([
    money(d1('1', true), 'Net income amount from line 23600 of the return (or the amount you would have entered if the instructions on line 23600 said "if negative, show in brackets")',
      3000000, 'Partner’s net income from T1 page 1', prior(net)),
    money(d1('3', true), 'Line 1 plus line 2', 3000000, 'Line 1. Any other line in this total is blank', prior(d1('1', true))),
    money(d1('5', true), 'Line 3 minus line 4 (if negative, enter "0")', 3000000, 'Line 3, not below zero. Line 4 is blank', prior(d1('3', true)), adjustments),
    money(d1('6'), 'Adjusted family net income', 4000000, '$10,000.00 + $30,000.00. Any other line in this total is blank', prior(d1('5')), prior(d1('5', true))),
    money(t1('45200'), supplementLabel, 116870, '5000-D1, Line 45200 worksheet, line 16. Earned income: $10,000.00 minus $0.00 for lines 20700, 21200, 22900 and 23100, not below zero, is $10,000.00; at least $4,390.00. Age and full-year residence tests met',
      prior(d1('16')), ...ageTests, ...payTests),
  ]);
  expect(outcome).toEqual({ kind: 'refund', amount: 116870 });
});

// At 5%, the first half-cent is 10 cents above 33294. At 63374 the chart no longer applies.
test.each([
  ['0.00', 150400], ['23293.99', 150400], ['23294.00', 150400], ['23294.01', 150400],
  ['23294.09', 150400], ['23294.10', 150399], ['53373.89', 1], ['53373.90', 0],
  ['53373.99', 0], ['53374.00', 0], ['53374.01', 0],
] as const)('medical reduction at partner income %s', (income, amount) => {
  const { result } = estimate(medical(income));
  expect(moneyAt(result, t1('45200'))).toBe(amount);
  if (income === '0.00') expect(result.lines).toContainEqual(money(d1('5', true), 'Line 3 minus line 4 (if negative, enter "0")', 0,
    'Partner’s line 23600 is zero. With no adjustments, zero or a loss gives zero on line 5', prior(net), adjustments));
  if (income >= '53374.00') expect(result.lines).toContainEqual(money(t1('45200'), supplementLabel, 0,
    'Adjusted family net income is at or above the supplement limit, so no supplement', ...ageTests));
});

test('unknown adjustments and wage-loss pay stop only a possible supplement', () => {
  const adjusted = { questions: { ...questions, partnerMedicalAdjustments: true } };
  blocked({ ...medical('70000.00'), ...adjusted }, 'PARTNER_MEDICAL_ADJUSTMENTS');
  expect(estimate(adjusted).outcome).toEqual({ kind: 'zero' });
  // One cent above the medical floor gives 0.25 cents before reduction, rounded to zero.
  const tiny = estimate({ ...medical('0.00', '300.01'), ...adjusted });
  expect(tiny.result.lines).toContainEqual(money(t1('45200'), supplementLabel, 0,
    'Even a zero partner share of adjusted family net income gives no supplement', ...ageTests, ...payTests,
    rate('medicalSupplementRate'), rate('medicalSupplementMaximum'), rate('medicalSupplementThreshold'), rate('medicalSupplementReductionRate')));
  blocked(medical('53373.89', '7000.00', true), 'MEDICAL_WAGE_LOSS_PLAN');
  expect(estimate(medical('53373.90', '7000.00', true)).outcome).toEqual({ kind: 'zero' });
  expect(estimate({ ...adjusted, medicalExpenses: { expenses: '0.00', meetsConditions: false,
    wageLossPlanIncome: false, attendantOrFacilityCare: false } }).outcome).toEqual({ kind: 'zero' });
  expect(run(medical('90071992537409.92'))).toEqual({ status: 'invalid', problems: [
    { field: 'partner.netIncome', message: 'The combined net income is too large. Check both returns.' },
  ] });
  expect(estimate(medical('90071992537409.91')).outcome).toEqual({ kind: 'zero' });
});

test('a partner does not prevent RC210 reporting without a benefit claim', () => {
  const cwb = { claimBasic: false, claimDisabilitySupplement: false, meetsConditions: false, advancedBasic: '500.00', advancedDisability: '100.00' };
  for (const key of ['claimBasic', 'claimDisabilitySupplement']) {
    expect(run({ canadaWorkersBenefit: { ...cwb, [key]: true, meetsConditions: true } })).toMatchObject({
      status: 'invalid', problems: [{ field: 'canadaWorkersBenefit.partner' }],
    });
  }
  // S6 Step 4, 43 = 0 so 49 = min(0, advances) = 0 regardless of box 10 allocation.
  const { result } = estimate({ canadaWorkersBenefit: cwb });
  expect(moneyAt(result, t1('41500'))).toBe(0);
  expect(result.lines).toContainEqual(money({ form: 'Schedule 6', line: '49' }, 'Advanced Canada workers benefit', 0,
    'Line 43 is zero. Neither partner’s advances can change the lesser amount', prior({ form: 'Schedule 6', line: '43' }), source('maritalStatus')));
  expect(result.lines.some(({ ref }) => ['45300', '38120', '38121'].includes(ref.line))).toBe(false);
  const claim = { ...cwb, claimBasic: true, meetsConditions: true };
  const single = { maritalStatus: 'single', partner: null, canadaWorkersBenefit: claim, t4Slips: medical('0.00').t4Slips };
  for (const maritalStatus of ['divorced', 'separated', 'widowed']) {
    expect(estimate({ ...single, maritalStatus }).outcome).toEqual(estimate(single).outcome);
  }
});

test('Schedule 7 allows the partner’s plan after the contributor’s age limit, but never for repayments', () => {
  const rrsp = { unusedContributions: '0.00', contributionsMar4ToDec31of2025: '200.00', contributionsJan1ToMar2of2026: '100.00',
    deductionLimit: '300.00', amountToDeduct: null };
  const repayments = { hbpRequired: '200.00', hbpDesignated: '200.00', llpRequired: '0.00', llpDesignated: '0.00' };
  // Born 1954: own $200 by December, $100 to partner after December. Born 1953: both must be to partner.
  expect(moneyAt(estimate({ birthYear: 1954, rrsp, rrspRepayments: repayments }).result, t1('20800'))).toBe(10000);
  expect(moneyAt(estimate({ birthYear: 1953, rrsp }).result, t1('20800'))).toBe(30000);
  blocked({ birthYear: 1953, rrsp, rrspRepayments: repayments }, 'RRSP_AFTER_71');
  blocked({ birthYear: 1954, rrsp, rrspRepayments: { ...repayments, llpDesignated: '0.01' } }, 'RRSP_AFTER_71');
  blocked({ rrsp, questions: { ...questions, partnerPlanContributions: true } }, 'PARTNER_PLAN_CONTRIBUTIONS');
});

test('payments before living together and box 10 are still allowed', () => {
  const slip = { box10: '2500.00', box11: '100.00', box11NeedsReview: false };
  const { result } = estimate({ t5007Slips: [slip] });
  expect(moneyAt(result, t1('14500'))).toBe(10000);
  expect(moneyAt(result, t1('25000'))).toBe(260000);
  blocked({ t5007Slips: [{ ...slip, box11NeedsReview: true }] }, 'T5007_BOX11_REVIEW');
});

test('divorced in 2019, no deduction for child support and no claim for the child living with the other parent', () => {
  const answer = estimate({ maritalStatus: 'divorced', partner: null, hasDependants: false,
    questions: { ...questions, supportPaid: false } });
  expect(answer.result.lines.some(({ ref }) => ['21999', '22000'].includes(ref.line))).toBe(false);
});

test('separated since 2023, divorce final in 2025 uses the divorced box and no second medical column', () => {
  const { result } = estimate({ ...medical('0.00'), maritalStatus: 'divorced', statusChangedIn2025: false, partner: null });
  // D1 page 9: 25% of (7000 - 300) capped at 1504, no reduction at 10000.
  expect(moneyAt(result, t1('45200'))).toBe(150400);
  expect(result.lines.some(({ ref }) => ref.part === d1('', true).part)).toBe(false);
});

test('retired couple, arthritis without dependency, unsure about transfers and pension splitting', () => {
  const { result, checklist } = estimate({ birthYear: 1950, questions: { ...questions,
    partnerInfirmity: false, partnerApart: false } });
  // S5 row 1 less zero. No caregiver addition.
  expect(moneyAt(result, t1('30300'))).toBe(1612900);
  expect(checklist.map(item => item.code)).toEqual(expect.arrayContaining(['PARTNER_TRANSFERS_OMITTED', 'PENSION_SPLIT_OMITTED']));
});

test('joint T5 interest uses the entered share, including when box 23 is blank', () => {
  // CRA 12100: 30% contributed, $200 interest. Enter 60 on D1 row 2 only once.
  const slip = { box13: '60.00', box23: '2', hasOtherBoxesOrCodes: false };
  for (const box23 of ['2', null]) {
    const { result, checklist } = estimate({ t5Slips: [{ ...slip, box23, box18: '0.00', box10: '0.00' }] });
    expect(moneyAt(result, t1('12100'))).toBe(6000);
    expect(moneyAt(result, t1('15000'))).toBe(6000);
    if (box23) expect(checklist).toContainEqual(expect.objectContaining({ field: 't5Slips[0].box13',
      message: 'Check that box 13 includes only your share of the joint interest, generally based on how much you contributed.' }));
  }
  for (const extra of [{ box14: '0.01' }, { box30: '0.01' }, { box18: '0.01' },
    { box10: '1.00', box11: '1.15', box12: '0.10' }, { box24: '1.00', box25: '1.38', box26: '0.20' }]) {
    blocked({ t5Slips: [{ ...slip, ...extra }], jointInvestmentConditions: false }, 'JOINT_INVESTMENT_CONDITIONS');
  }
  blocked({ foreignIncomeConditions: true, foreignTaxConditions: true, t5Slips: [{ ...slip, foreignCountry: 'USA', box15: '1.00', box16: '0.01' }], jointInvestmentConditions: false }, 'JOINT_INVESTMENT_CONDITIONS');
  blocked({ t5Slips: [{ ...slip, box23: null }], questions: { ...questions, partnerInvestments: true } }, 'PARTNER_INVESTMENTS');
});

test('shared home claims use the amounts remaining after the partner’s claim', () => {
  // D1 31285: min(25000,20000) - 5000. SK(S12): min(7000,5000) - 1000 - 900.
  const claims = { homeBuyers: { federal: '5000.00', saskatchewan: '7500.00', meetsFederalConditions: true, meetsSaskatchewanConditions: true },
    homeAccessibility: { expenses: '25000.00', claimedByOthers: '5000.00', meetsConditions: true },
    skHomeRenovation: { expenses: '7000.00', claimedByOthers: '900.00', allFamilyMembers65OrOlder: false, meetsConditions: true } };
  const { result } = estimate({ ...claims, birthYear: 1960 });
  expect(moneyAt(result, t1('31270'))).toBe(500000);
  expect(moneyAt(result, province('58357'))).toBe(750000);
  expect(moneyAt(result, t1('31285'))).toBe(1500000);
  expect(moneyAt(result, province('58340'))).toBe(310000);
  expect(moneyAt(estimate({ birthYear: 1960, skHomeRenovation: { ...claims.skHomeRenovation, allFamilyMembers65OrOlder: true } }).result,
    province('58340'))).toBe(410000);
});

test('status and partner details must agree and every entry is required', () => {
  const secret = 'PrivateMarker';
  function invalid(changes: Fields, field: string) {
    const answer = run(changes);
    expect(answer).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field })] });
    expect(JSON.stringify(answer)).not.toContain(secret);
  }
  for (const maritalStatus of ['married', 'commonLaw']) invalid({ maritalStatus, partner: null }, 'partner');
  for (const maritalStatus of ['single', 'widowed', 'divorced', 'separated']) invalid({ maritalStatus }, 'partner');
  for (const value of [undefined, null, secret, 1]) invalid({ statusChangedIn2025: value }, 'statusChangedIn2025');
  for (const value of [undefined, secret, [], { ...partner(), [secret]: secret }, { ...partner(), sin: secret },
    { ...partner(), name: secret }]) invalid({ partner: value }, 'partner');
  for (const key of ['netIncome', 'claimPartnerAmount', 'meetsConditions']) {
    for (const value of [undefined, null, 0, secret]) invalid({ partner: { ...partner(), [key]: value } }, 'partner.' + key);
  }
  for (const value of ['', '-0.01', '0', '0.001', '90071992547409.92']) invalid({ partner: partner(value) }, 'partner.netIncome');
  blocked({ hasDependants: true }, 'DEPENDANTS');
  const refusal = run({ partner: partner('12345.67', true, false) });
  expect(JSON.stringify(refusal)).not.toContain('12345.67');
});

test.each([
  ['partnerApart', 'PARTNER_APART'], ['partnerNonResident', 'PARTNER_NON_RESIDENT'],
  ['partnerInfirmity', 'PARTNER_INFIRMITY'], ['bankruptcy', 'BANKRUPTCY'],
  ['supportReceived', 'SUPPORT_RECEIVED'], ['supportPaid', 'SUPPORT_PAID'],
  ['partnerSocialAssistance', 'PARTNER_SOCIAL_ASSISTANCE'], ['spousalPlanIncome', 'SPOUSAL_PLAN_INCOME'],
  ['partnerInvestments', 'PARTNER_INVESTMENTS'], ['partnerReceipts', 'PARTNER_RECEIPTS'],
  ['medicalExpensesForOthers', 'MEDICAL_EXPENSES_FOR_OTHERS'], ['fhsaActivity', 'FHSA_ACTIVITY'],
] as const)('%s is a named refusal even without a partner credit', (key, code) => {
  blocked({ partner: partner('0.00', false, false), questions: { ...questions, [key]: true } }, code);
});
