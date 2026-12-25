// 5000-S6 E (25). With tips alone, lines 5 and 15 equal pay for a single parent.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { CWB_DEPENDANT_QUESTION } from '../../engine/input/sections/canadaWorkersBenefit';
import { parseRateFile } from '../../engine/rate-file';
import { calculateReturn } from '../../engine/return';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const zero = '0.00';
const max = '90071992547409.91';
const child = { netIncome: zero, claim: 'none' };
const basic = { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true };
const both = { claimDisabilitySupplement: true };
const spouse = { isEligibleSpouse: true, workingIncome: '5000.00', hasDisabilityTaxCredit: true };
const couple = { maritalStatus: 'married', partner: { netIncome: '5000.00', claimPartnerAmount: false, meetsConditions: false } };
type Fields = Record<string, unknown>;
function run(pay = '14000.00', claim: Fields = {}, extra: Fields = {}) {
  return calculateReturn({
    ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 12, maritalStatus: 'single',
    hasDependants: false, residentOfSaskatchewanAllYear: true, questions, dependentChildren: [child],
    otherEmploymentIncome: { tips: pay, occasionalEarnings: zero, meetsConditions: true },
    canadaWorkersBenefit: { ...basic, hasEligibleDependant: true, ...claim }, ...extra,
  }, files);
}
function estimate(...args: Parameters<typeof run>) {
  const answer = run(...args);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const row = (line: string, form = line.length === 5 && !line.startsWith('381') ? 'T1' : 'Schedule 6') =>
    answer.result.lines.find(r => r.ref.form === form && r.ref.line === line);
  const amount = (line: string) => {
    const value = row(line)?.value;
    return value?.kind === 'money' ? value.amount : null;
  };
  return { ...answer, row, amount };
}

test('Schedule 6 and subsection 122.7(10) identify who counts the child for both parts', () => {
  expect(CWB_DEPENDANT_QUESTION.split('\n')).toEqual([
    'Did at least one child meet all these conditions for the Canada workers benefit? If unsure, check with the CRA before answering.',
    '- They were your child or your spouse’s or common-law partner’s child. Include a child in your custody and control who depended entirely on you for support.',
    '- They were under 19 and lived with you on December 31, 2025. If they died after June 30, 2025, they must have lived with you when they died and would have been under 19 on December 31.',
    '- They did not qualify for their own Canada workers benefit for 2025. A child who qualified but chose not to claim it cannot count.',
    '- If the child also lived on December 31, 2025 with someone else who could count them, such as the other parent, and that person is not your spouse or common-law partner, you all agreed the child counts for you, or the CRA chose you. If the child died after June 30, 2025, use the date of death instead. If the child did not live with anyone else who could count them, you need no agreement. If you share custody and are unsure, check with the CRA.',
    'A child you lived with and cared for under a federal, provincial, territorial or Indigenous government kinship or close relationship program can qualify. Payments under the program are allowed unless they were a children’s special allowance for that child.',
    'Use the same answer for the basic benefit and the disability supplement, even in shared custody. If the child counts for that other person, answer no unless another child qualifies for you. You can still claim the single amount if eligible. If you cannot agree, the CRA will decide. Until then, answer yes to the shared custody question if you are claiming the benefit.',
  ]);
});

test('two parents who are not a couple agree that only the first counts their child', () => {
  // Schedule 6 page 4. Each earns $20,000. Row 20 = ($20,000 - $3,000) × 27% = $4,590.
  // Row 21 caps this at $2,813 for Yes and $1,633 for No. Both are below
  // their row 24 thresholds ($30,639 and $26,855), so row 27 takes nothing off.
  const first = estimate('20000.00', { hasEligibleDependant: true });
  const other = estimate('20000.00', { hasEligibleDependant: false });
  for (const number of ['21', '28', '45300']) {
    expect(first.amount(number)).toBe(281300);
    expect(other.amount(number)).toBe(163300);
  }
});

const line = (line: string) => ({ kind: 'line', ref: { form: 'Schedule 6', line } });
const rate = (id: string) => ({ kind: 'rate', id, year: 2025, jurisdiction: 'federal' });
const input = (key: string) => ({ kind: 'input', name: 'canadaWorkersBenefit.' + key });

test.each([true, false])('box 38100 = %s selects the printed bases without a second column', hasEligibleDependant => {
  // $14,000 work gives $2,970 before the basic cap and over $843 before
  // the supplement cap. Neither reduction applies. The child claim is separate.
  const { row, amount, outcome } = estimate('14000.00', { ...both, hasEligibleDependant });
  expect(row('38100')).toEqual({
    ref: { form: 'Schedule 6', line: '38100' }, label: 'Do you have an eligible dependant?',
    value: { kind: 'count', count: hasEligibleDependant ? 1 : 2 },
    working: hasEligibleDependant ? 'Yes, box 1' : 'No, box 2', basis: [input('hasEligibleDependant')],
  });
  const bases = hasEligibleDependant ? [
    ['21', 'familyCwbBasicMaximum', 281300, '$2,813.00'],
    ['24', 'familyCwbBasicReductionBase', 3063900, '$30,639.00'],
    ['36', 'familyCwbDisabilityReductionBase', 4938900, '$49,389.00'],
  ] as const : [
    ['21', 'cwbBasicMaximum', 163300, '$1,633.00'],
    ['24', 'cwbBasicReductionBase', 2685500, '$26,855.00'],
    ['36', 'cwbDisabilityReductionBase', 3774000, '$37,740.00'],
  ] as const;
  for (const [number, id, cents, printed] of bases) {
    expect(row(number)).toEqual({
      ref: { form: 'Schedule 6', line: number }, label: number === '21' ? 'Maximum benefit' : 'Base amount',
      value: { kind: 'money', amount: cents }, working: 'Printed amount: ' + printed, basis: [rate(id), line('38100')],
    });
  }
  for (const n of ['14', '38108', '38110']) expect(row(n)).toBeUndefined();
  for (const n of ['5', '6', '13', '15', '15000']) expect(amount(n)).toBe(1400000);
  expect(outcome).toEqual({ kind: 'refund', amount: hasEligibleDependant ? 365600 : 247600 });
});

test('an ineligible spouse cannot add income or lower the 15% reduction but their advance still counts', () => {
  // Page 4 row 36 = 49,389. Row 39 = 100 x 15% = 15. Row 40 = 843 - 15.
  const { amount } = estimate('49489.00', { ...both,
    partner: { ...spouse, isEligibleSpouse: false, workingIncome: max, advancedBasic: '80.00' } }, couple);
  for (const n of ['38108', '38110', '14', '28']) expect(amount(n)).toBeNull();
  expect(amount('15')).toBe(4948900);
  expect(amount('39')).toBe(1500);
  expect(amount('45300')).toBe(82800);
  expect(amount('41500')).toBe(8000);
});

// Page 2 requires working income > 3,000. Row 22 caps 27% of the excess at
// 2,813 (10,418.50 × 27% = 2,812.995). Row 27 takes 15% above 30,639.
// At 49,392.29 the reduction rounds to 2,812.99, at 49,392.30 to 2,813.
// Step 2 still applies through 49,392.99 under the page 3 chart.
test.each([
  [zero, false, 0], ['2999.99', false, 0], ['3000.00', false, 0], ['3000.01', true, 0], ['3000.02', true, 1],
  ['13418.49', true, 281299], ['13418.50', true, 281300], ['13418.51', true, 281300],
  ['30638.99', true, 281300], ['30639.00', true, 281300], ['30639.01', true, 281300], ['30639.04', true, 281299],
  ['49392.29', true, 1], ['49392.30', true, 0], ['49392.31', true, 0],
  ['49392.99', true, 0], ['49393.00', false, 0], ['49393.01', false, 0],
] as const)('single parent, basic at %s', (pay, step, expected) => {
  const { amount } = estimate(pay);
  expect(amount('16') !== null).toBe(step);
  expect(amount('28')).toBe(step ? expected : null);
  expect(amount('45300')).toBe(expected);
});

// Step 3 caps 27% of excess over 1,150 at 843 (842.994 at 4,272.20).
// Deduct 15% above 49,389. At 55,008.97 that rounds to 843.
// The chart stops Step 3 at 55,009. No basic claim, so row 41 is zero.
test.each([
  ['1149.99', false, 0], ['1150.00', false, 0], ['1150.01', true, 0], ['1150.02', true, 1],
  ['4272.20', true, 84299], ['4272.21', true, 84300], ['4272.22', true, 84300],
  ['49388.99', true, 84300], ['49389.00', true, 84300], ['49389.01', true, 84300], ['49389.04', true, 84299],
  ['55008.96', true, 1], ['55008.97', true, 0], ['55008.99', true, 0], ['55009.00', false, 0], ['55009.01', false, 0],
] as const)('single parent, supplement at %s', (pay, step, expected) => {
  const { amount, checklist } = estimate(pay, { claimBasic: false, ...both });
  expect(amount('29') !== null).toBe(step);
  expect(amount('41')).toBe(step ? 0 : null);
  expect(amount('45300')).toBe(expected);
  expect(checklist.map(item => item.code)).toContain('CWB_BASIC_AMOUNT_CHECK');
});

test.each([true, false])('the zero claim and advance cap cite the selected limits, 38100 = %s', hasEligibleDependant => {
  // At 55,009 neither step applies in either chart row. No repayment of the advance.
  const { row, amount } = estimate('55009.00', { ...both, advancedBasic: '500.00', hasEligibleDependant });
  const basis = [line('5'), line('15'), input('claimBasic'), input('claimDisabilitySupplement'), line('38100'),
    rate('cwbBasicWorkingBase'), rate(hasEligibleDependant ? 'familyCwbBasicNetLimit' : 'cwbBasicNetLimit'),
    rate('cwbDisabilityWorkingBase'), rate(hasEligibleDependant ? 'familyCwbDisabilityNetLimit' : 'cwbDisabilityNetLimit')];
  const working = 'No requested part meets the Schedule 6 working-income and adjusted-net-income limits, so zero';
  for (const [number, label] of [
    ['43', 'Enter whichever is more: amount from line 28 or line 42. If you are not claiming the basic CWB or the CWB disability supplement, enter "0".'],
    ['45300', 'Canada workers benefit (CWB) (complete Schedule 6)'],
  ] as const) expect(row(number)).toMatchObject({ label, working, basis, value: { kind: 'money', amount: 0 } });
  expect(amount('41500')).toBe(0);
});

// Row 14 takes the partner's 5,000 from row 13, so adjusted income = pay.
// With two DTCs, line 39 uses 7.5% of excess over 49,389. At 60,628.93
// this is 842.99475, one cent more income takes the last cent of benefit.
// With or without children the page 3 limit is 60,629.
test.each([
  ['14000.00', 281300, 84300], ['49389.06', 49, 84300], ['49389.07', 49, 84299],
  ['49489.00', null, 83550], ['60628.93', null, 1], ['60628.94', null, 0],
  ['60628.99', null, 0], ['60629.00', null, null], ['60629.01', null, null],
] as const)('both DTCs at %s, same Schedule 6 amounts with or without children', (pay, base, supplement) => {
  const claim = { ...both, partner: spouse };
  const family = estimate(pay, claim, couple);
  const noChildren = estimate(pay, { ...claim, hasEligibleDependant: false }, { ...couple, dependentChildren: [] });
  expect(family.amount('14')).toBe(500000);
  expect(family.amount('28')).toBe(base);
  expect(family.amount('40')).toBe(supplement);
  expect(family.amount('45300')).toBe((base ?? 0) + (supplement ?? 0));
  expect(family.result.lines.filter(r => r.ref.line !== '38100')).toEqual(noChildren.result.lines);
  expect(family.outcome).toEqual(noChildren.outcome);
});

// 19,000 tips. T1 pages 5–6: (19,000 - 16,129 - 1,471) × 14.5% = 203.
// SK428 page 1 basic amount alone exceeds income. Schedule 6 row 28 = 2,813.
// Payable = 203 + min(advance, 2,813). Credits = 2,813. No withholding.
test.each([
  [null, 0, 'refund', 261000], [zero, 0, 'refund', 261000], ['2500.00', 250000, 'refund', 11000],
  ['2700.00', 270000, 'balanceOwing', 9000], ['2812.99', 281299, 'balanceOwing', 20299],
  ['2813.00', 281300, 'balanceOwing', 20300], ['2813.01', 281300, 'balanceOwing', 20300],
] as const)('RC210 box 10 %s through the refund or balance', (advancedBasic, advance, kind, cents) => {
  const { amount, row, outcome } = estimate('19000.00', { advancedBasic });
  expect(row('41500')).toMatchObject({ label: 'Advanced Canada workers benefit (ACWB) (complete Schedule 6)',
    working: 'Schedule 6, line 49', basis: [line('49')] });
  expect(row('45300')).toMatchObject({ label: 'Canada workers benefit (CWB) (complete Schedule 6)',
    working: 'Schedule 6, line 28', basis: [line('28')] });
  for (const n of ['49', '41500']) expect(amount(n)).toBe(advance);
  for (const n of ['42000', '43500']) expect(amount(n)).toBe(20300 + advance);
  for (const n of ['45300', '48200']) expect(amount(n)).toBe(281300);
  expect(amount(kind === 'refund' ? '48400' : '48500')).toBe(cents);
  expect(outcome).toEqual({ kind, amount: cents });
});

const tuition = (monthsFullTime: number, disabilityOrImpairment = false) => ({
  canadianFees: '500.00', foreignFees: zero, unusedFederal: zero, unusedSaskatchewan: zero,
  trainingCreditLimit: zero, trainingCreditClaimed: zero, transferredOut: zero,
  monthsPartTime: 0, monthsFullTime, disabilityOrImpairment, livedInSaskatchewanAtEndOf2024: true,
});

test.each([3, 4, 7, 8, 12])('eligible child overrides the study check at %i full-time months', months => {
  // Schedule 6 p1: the >13-week exclusion has an exception. Schedule 11
  // still records the actual months in box 32020. No tax at 14,000.
  const { checklist, amount, row } = estimate('14000.00', {}, { birthYear: 2007, tuition: tuition(months) });
  expect(checklist.map(item => item.code)).not.toContain('CWB_STUDY_WEEKS_CHECK');
  expect(row('32020', 'Schedule 11')?.value).toEqual({ kind: 'count', count: months });
  expect(amount('45300')).toBe(281300);
  // Without an eligible child the existing project consistency checks remain.
  const answer = run('14000.00', { hasEligibleDependant: false }, { tuition: tuition(months) });
  if (months >= 8) {
    expect(answer).toEqual({ status: 'unsupported', reasons: ['canadaWorkersBenefit.meetsConditions', 'tuition.monthsFullTime']
      .map(field => expect.objectContaining({ field, code: 'CWB_STUDY_CONFLICT' })) });
  } else {
    if (answer.status !== 'estimate') throw new Error('Expected an estimate');
    expect(answer.checklist.some(item => item.code === 'CWB_STUDY_WEEKS_CHECK')).toBe(months >= 4);
  }
});

test('full-time parent claiming both parts still needs consistent Schedule 11 disability answers', () => {
  expect(run('14000.00', both, { tuition: tuition(12) })).toEqual({ status: 'unsupported',
    reasons: ['canadaWorkersBenefit.meetsConditions', 'tuition.disabilityOrImpairment']
      .map(field => expect.objectContaining({ field, code: 'CWB_TUITION_DISABILITY_CONFLICT' })) });
  // Both parts at their maximum, 2,813 + 843.
  expect(estimate('14000.00', both, { tuition: tuition(12, true) }).amount('45300')).toBe(365600);
});

test('living with a child can meet the age test even if the child does not meet box 38100', () => {
  // Page 1 age condition differs from the full-time exception. Row 21
  // stays at 1,633. A claim on line 30400 does not decide box 38100.
  const parent = { birthYear: 2007, dependentChildren: [{ ...child, claim: 'eligibleDependant' }], eligibleDependantConditions: true };
  expect(estimate('14000.00', { hasEligibleDependant: false }, parent).amount('45300')).toBe(163300);
  for (const hasEligibleDependant of [false, true]) {
    expect(run('14000.00', { hasEligibleDependant, meetsConditions: false }, parent)).toEqual({
      status: 'unsupported', reasons: [expect.objectContaining({ code: 'CWB_CONDITIONS_NOT_MET' })],
    });
  }
});

test('one or more listed children need a single explicit box 38100 answer for a claim', () => {
  const field = 'canadaWorkersBenefit.hasEligibleDependant';
  for (const claim of [basic, { ...basic, ...both, claimBasic: false }]) {
    expect(run(undefined, {}, { canadaWorkersBenefit: claim })).toEqual({
      status: 'invalid', problems: [{ field, message: 'Answer yes or no about an eligible dependant for the Canada workers benefit.' }],
    });
  }
  for (const claimBasic of [true, false]) {
    expect(run(undefined, { claimBasic }, { dependentChildren: [] })).toEqual({
      status: 'invalid', problems: [{ field, message: 'List the child who qualifies for the Canada workers benefit or correct your answer.' }],
    });
  }
  // No per-child multiplier. No child's income goes into lines 6, 13 or 15000.
  const { amount } = estimate(undefined, {}, { dependentChildren: [child, { ...child, netIncome: max }] });
  for (const n of ['6', '13', '15000']) expect(amount(n)).toBe(1400000);
  expect(amount('45300')).toBe(281300);
  const old = run(undefined, {}, { dependentChildren: [], canadaWorkersBenefit: basic });
  expect(run(undefined, { hasEligibleDependant: false }, { dependentChildren: [] })).toEqual(old);
});

test('wrong types, unknown fields and private text never reach the result or error messages', () => {
  const privateText = 'private-test-marker';
  for (const hasEligibleDependant of [undefined, null, 0, 1, 'false', privateText, [], { [privateText]: true }]) {
    const answer = run(undefined, { hasEligibleDependant });
    expect(answer).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field: 'canadaWorkersBenefit.hasEligibleDependant' })] });
    expect(JSON.stringify(answer)).not.toContain(privateText);
  }
  const answer = run(undefined, { [privateText]: privateText });
  expect(answer.status).toBe('invalid');
  expect(JSON.stringify(answer)).not.toContain(privateText);
});

test('no claim, zero answers or an RC210 alone leave Step 1 blank and keep the parent reminder', () => {
  const inactive = { ...basic, claimBasic: false, meetsConditions: false, hasEligibleDependant: false };
  for (const canadaWorkersBenefit of [null, inactive, { ...inactive, advancedBasic: zero, advancedDisability: zero },
    { ...inactive, advancedBasic: '200.00' }]) {
    const { checklist, row, amount } = estimate(undefined, {}, { birthYear: 2007, canadaWorkersBenefit, tuition: tuition(12) });
    expect(row('38100')).toBeUndefined();
    expect(amount('45300')).toBeNull();
    // Step 4 caps any advance at the zero on row 43.
    expect(amount('41500')).toBe(canadaWorkersBenefit && 'advancedBasic' in canadaWorkersBenefit
      && canadaWorkersBenefit.advancedBasic !== zero ? 0 : null);
    expect(checklist).toContainEqual({ code: 'CANADA_WORKERS_BENEFIT', cra: 'T1 line 45300; Schedule 6', field: null,
      message: 'The Canada workers benefit is not included. If you worked, check Schedule 6. You may qualify even if you studied full time or were under 19. Only one person can claim the basic benefit for the same child.' });
  }
  expect(estimate().checklist.map(item => item.code)).not.toContain('CANADA_WORKERS_BENEFIT');
});

test.each([
  ['indianActExemptIncome', 'INDIAN_ACT_EXEMPT_INCOME'], ['rdspIncome', 'RDSP_INCOME'],
  ['universalChildCareBenefit', 'UCCB'], ['sharedCustodyDisagreement', 'SHARED_CUSTODY_DISAGREEMENT'],
  ['cwbPartnerDied', 'CWB_PARTNER_DIED'], ['cwbPartnerExemptIncome', 'CWB_PARTNER_EXEMPT_INCOME'],
  ['partnerMedicalAdjustments', 'CWB_PARTNER_ADJUSTMENTS'],
])('a child does not bypass %s', (key, code) => {
  expect(run(undefined, { partner: spouse }, { ...couple, questions: { ...questions, [key]: true } }))
    .toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code })] });
});

test('parents still need matching partner details and must resolve who reports box 10', () => {
  for (const answer of [run(undefined, {}, couple), run(undefined, { partner: spouse })]) {
    expect(answer).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field: 'canadaWorkersBenefit.partner' })] });
  }
  const supplement = { ...both, claimBasic: false, advancedBasic: '1.00', partner: { ...spouse, workingIncome: zero } };
  for (const cwbBox10Choice of [true, false]) {
    expect(run(undefined, supplement, { ...couple, questions: { ...questions, cwbBox10Choice } })).toEqual({
      status: 'unsupported', reasons: [expect.objectContaining({ code: cwbBox10Choice ? 'CWB_BOX_10_CHOICE' : 'CWB_BOX_10_CONFLICT' })],
    });
  }
});

test('oversized family, advance and credit totals are field errors', () => {
  // The largest safe amount is already at the limit before adding another cent.
  const invalid = (field: string, answer: ReturnType<typeof run>) => {
    expect(answer).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field })] });
    expect(JSON.stringify(answer)).not.toContain(max);
  };
  invalid('canadaWorkersBenefit.partner.workingIncome', run('0.01', { partner: { ...spouse, workingIncome: max } }, couple));
  invalid('partner.netIncome', run('0.01', { partner: spouse }, { ...couple, partner: { ...couple.partner, netIncome: max } }));
  invalid('canadaWorkersBenefit', run(undefined, { advancedBasic: max, advancedDisability: '0.01' }));
  invalid('input', run('3000.02', {}, { taxInstalments: max }));
});

// T691 Part 1: row 1 = -100,000. Rows 51 and 80 add back half of 1,100,000.
// (450,000 - 177,882) × 20.5% = 55,784.19. Less half of (16,129 + 1,471)
// × 14.5% leaves 54,508.19. Part 3 regular tax is zero, so Part 5 line 11
// stays positive even with a 3,656 benefit and a 500 advance.
test.each([zero, '500.00'])('minimum tax still stops a family claim with %s advances', advancedBasic => {
  expect(run('1000000.00', { ...both, advancedBasic }, { otherDues: { amount: '1100000.00', meetsConditions: true } }))
    .toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'MINIMUM_TAX_OWED' })] });
});

test('without children the conditions refusal still precedes the age refusal', () => {
  expect(run(undefined, { hasEligibleDependant: false, meetsConditions: false }, { birthYear: 2007, dependentChildren: [] }))
    .toEqual({ status: 'unsupported', reasons: [
      expect.objectContaining({ code: 'CWB_CONDITIONS_NOT_MET' }), expect.objectContaining({ code: 'CWB_UNDER_19' }),
    ] });
});
