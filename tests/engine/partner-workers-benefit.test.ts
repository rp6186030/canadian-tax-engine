// Schedule 6 E (25), Saskatchewan, no dependants. Invented entries, dollars to two decimals.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { CWB_PARTNER_QUESTIONS } from '../../engine/input/sections/canadaWorkersBenefit';
import { costKeys } from '../../engine/input/sections/selfEmployment';
import { parseDollars as dollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { calculateReturn } from '../../engine/return';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const zero = '0.00';
const max = '90071992547409.91';
const partner = { isEligibleSpouse: true, workingIncome: '5000.00', hasDisabilityTaxCredit: false, advancedBasic: zero };
const basic = { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true };
const supplement = { claimBasic: false, claimDisabilitySupplement: true, meetsConditions: true };
const none = { claimBasic: false, claimDisabilitySupplement: false, meetsConditions: false };
type Fields = Record<string, unknown>;
type Case = { pay?: string; net?: string; spouse?: Fields; claim?: Fields; extra?: Fields };
function run({ pay = '10000.00', net = '5000.00', spouse, claim, extra }: Case = {}) {
  return calculateReturn({
    ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 12, maritalStatus: 'married',
    hasDependants: false, residentOfSaskatchewanAllYear: true, questions,
    partner: { netIncome: net, claimPartnerAmount: false, meetsConditions: false },
    otherEmploymentIncome: { tips: pay, occasionalEarnings: zero, meetsConditions: true },
    canadaWorkersBenefit: { ...basic, partner: { ...partner, ...spouse }, ...claim }, ...extra,
  }, files);
}
function estimate(input: Case = {}) {
  const answer = run(input);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const row = (line: string, part?: string, form = 'Schedule 6') =>
    answer.result.lines.find(r => r.ref.form === form && r.ref.line === line && r.ref.part === part);
  const amount = (line: string, part?: string) => {
    const value = row(line, part, line.length < 5 || line.startsWith('381') ? 'Schedule 6' : 'T1')?.value;
    return value?.kind === 'money' ? value.amount : null;
  };
  return { ...answer, row, amount };
}

test('both parts, both box 10 totals and only the filer’s box 11 reach the refund', () => {
  // 10,000 + 5,000 working. Row 14 removes 5,000. Basic = min(3,240, 2,813).
  // Supplement = min(8,850 x 27%, 843). Advance = min(3,656, 100 + 150 + 200).
  // No ordinary tax at 10,000. Refund = 3,656 - 450.
  const { amount, outcome } = estimate({ spouse: { advancedBasic: '150.00', hasDisabilityTaxCredit: true },
    claim: { claimDisabilitySupplement: true, advancedBasic: '100.00', advancedDisability: '200.00' } });
  for (const [line, expected] of Object.entries({
    '15000': '10000.00', '6': '15000.00', '13': '15000.00', '14': '5000.00', '15': '10000.00',
    '20': '3240.00', '28': '2813.00', '40': '843.00', '42': '3656.00', '43': '3656.00',
    '38120': '100.00', '38121': '150.00', '46': '250.00', '38122': '200.00', '48': '450.00',
    '49': '450.00', '41500': '450.00', '42000': '450.00', '43500': '450.00',
    '45300': '3656.00', '48200': '3656.00', '48400': '3206.00',
  })) expect(amount(line), line).toBe(dollars(expected));
  expect(outcome).toEqual({ kind: 'refund', amount: dollars('3206.00') });
});

test('partner claims basic, filer claims only their supplement', () => {
  // Step 4 skips 44/45, so 49 = min(843, 0 + 200). The partner reports both boxes 10.
  const { amount, outcome, checklist } = estimate({ spouse: { advancedBasic: '150.00', hasDisabilityTaxCredit: true },
    claim: { ...supplement, advancedBasic: '100.00', advancedDisability: '200.00' } });
  for (const line of ['28', '38120', '38121']) expect(amount(line)).toBeNull();
  expect(amount('46')).toBe(0);
  expect(amount('41500')).toBe(20000);
  expect(amount('45300')).toBe(84300);
  expect(outcome).toEqual({ kind: 'refund', amount: 64300 });
  expect(checklist).toContainEqual({ field: 'canadaWorkersBenefit.partner.hasDisabilityTaxCredit',
    code: 'CWB_PARTNER_SUPPLEMENT_CHECK', cra: null,
    message: 'Your partner may qualify for their own disability supplement. Ask them to check Step 3 on a separate Schedule 6. This estimate covers only your return.' });
  expect(checklist).toContainEqual({ field: 'canadaWorkersBenefit.claimBasic', code: 'CWB_BASIC_AMOUNT_CHECK', cra: null,
    message: 'Only your disability supplement is included. If neither of you claims the basic Canada workers benefit, check Schedule 6. One of you may qualify.' });
});

test('ineligible partner still counts on line 45 but not in either income column or the DTC test', () => {
  // Working = 10,000 and net = 10,000. No eligible spouse means 1,633 + 843.
  const { amount } = estimate({ net: max, spouse: { isEligibleSpouse: false, workingIncome: max,
    hasDisabilityTaxCredit: true, advancedBasic: '125.00' }, claim: { claimDisabilitySupplement: true } });
  expect(amount('38108', 'Column 2')).toBeNull();
  expect(amount('38110', 'Column 2')).toBeNull();
  expect(amount('14')).toBeNull();
  expect(amount('6')).toBe(1000000);
  expect(amount('15')).toBe(1000000);
  expect(amount('45300')).toBe(247600);
  expect(amount('41500')).toBe(12500);
});

test('partner’s slip alone still requires Step 4 when neither part is claimed', () => {
  // 43 is zero, so 49 is zero whoever reports box 10. Leave that choice open.
  const { amount, checklist } = estimate({ claim: none, spouse: { advancedBasic: '800.00' } });
  for (const line of ['5', '38120', '38121', '45300']) expect(amount(line)).toBeNull();
  for (const line of ['43', '49', '41500']) expect(amount(line)).toBe(0);
  expect(checklist).toContainEqual({ field: null, code: 'CANADA_WORKERS_BENEFIT', cra: 'T1 line 45300; Schedule 6',
    message: 'The Canada workers benefit is not included. If neither of you claims it, check Schedule 6. One of you may qualify.' });
});

const business = (sales: string, rent: string) => ({
  kind: 'business', sales, otherIncome: zero, homeOffice: null, goodsSold: null, meetsConditions: true,
  expenses: { ...Object.fromEntries(costKeys.map(key => [key, zero])), rent },
});

test.each([zero, '3000.00', '3000.01', '20000.00'])('no personal work, partner working income %s', workingIncome => {
  // Page 1 still requires personal work. A loss does not count as work on line 3.
  // $20 of interest absorbs the $10 business loss so no T1A review is needed.
  const otherInterest = { noSlip: '20.00', onTaxRefund: zero, creditedNotReceived: zero };
  for (const selfEmployment of [null, business('100.00', '110.00')]) {
    expect(run({ pay: zero, spouse: { workingIncome }, extra: { selfEmployment, otherInterest } })).toEqual({
      status: 'unsupported', reasons: [{ code: 'CWB_NO_WORKING_INCOME', field: 'canadaWorkersBenefit.claimBasic',
        cra: 'Schedule 6 page 1 and line 5',
        message: 'You need working income of your own to claim the basic Canada workers benefit. The partner with working income should claim if eligible. Leave out your claim to get an estimate.' }],
    });
  }
});

// Page 2 tests family working income strictly above 3,000. Line 20 is 27%
// of the excess. At 13,418.50, 10,418.50 x 27% = 2,812.995, rounded up.
test.each([
  ['1999.99', false, 0], ['2000.00', false, 0], ['2000.01', true, 0], ['2000.02', true, 1],
  ['12418.49', true, 281299], ['12418.50', true, 281300], ['12418.51', true, 281300],
  ['12418.54', true, 281300],
] as const)('basic working income, 1,000 plus %s', (workingIncome, step2, cents) => {
  const { amount } = estimate({ pay: '1000.00', spouse: { workingIncome } });
  expect(amount('16') !== null).toBe(step2);
  expect(amount('45300')).toBe(cents);
});

// Only the filer's column counts on line 29. Line 33 = 27% of the excess over
// 1,150. At 4,272.20 it is 842.994, at 4,272.21 it is 842.9967, capped at 843.
test.each([
  ['1149.99', false, 0], ['1150.00', false, 0], ['1150.01', true, 0], ['1150.02', true, 1],
  ['4272.20', true, 84299], ['4272.21', true, 84300], ['4272.22', true, 84300], ['5000.00', true, 84300],
] as const)('own working income %s', (pay, step3, cents) => {
  const { amount } = estimate({ pay, claim: supplement });
  expect(amount('29') !== null).toBe(step3);
  expect(amount('45300')).toBe(cents);
});

// Set the partner's working income to zero. Row 14 is then zero and line 15
// is the partner's net plus 15,000. Check the printed chart even where rounding
// or a zero floor has already exhausted the benefit before the chart cutoff.
test.each([
  // Basic: 2,813 less 15% above 30,639. At 49,392.30 the reduction is 2,812.995.
  ['15638.99', true, 281300], ['15639.00', true, 281300], ['15639.01', true, 281300],
  ['15639.04', true, 281299], ['34392.29', true, 1], ['34392.30', true, 0],
  ['34392.99', true, 0], ['34393.00', false, 0], ['34393.01', false, 0],
] as const)('adjusted basic limit, 15,000 plus %s', (net, step2, cents) => {
  const { amount } = estimate({ pay: '15000.00', net, spouse: { workingIncome: zero } });
  expect(amount('16') !== null).toBe(step2);
  expect(amount('45300')).toBe(cents);
});

test.each([
  // 843 less 15% (only filer) or 7.5% (both) above 49,389.
  // At 50,000 the reductions are 91.65 and 45.825 -> 45.83.
  [false, '34388.99', true, 84300], [false, '34389.00', true, 84300], [false, '34389.01', true, 84300],
  [false, '34389.04', true, 84299], [false, '35000.00', true, 75135],
  [false, '40008.96', true, 1], [false, '40008.97', true, 0],
  [false, '40008.99', true, 0], [false, '40009.00', false, 0], [false, '40009.01', false, 0],
  [true, '34388.99', true, 84300], [true, '34389.00', true, 84300], [true, '34389.01', true, 84300],
  [true, '34389.06', true, 84300], [true, '34389.07', true, 84299], [true, '35000.00', true, 79717],
  [true, '45628.93', true, 1], [true, '45628.94', true, 0],
  [true, '45628.99', true, 0], [true, '45629.00', false, 0], [true, '45629.01', false, 0],
] as const)('both DTC %s, adjusted supplement limit, 15,000 plus %s', (hasDisabilityTaxCredit, net, step3, cents) => {
  const { amount } = estimate({ pay: '15000.00', net, spouse: { workingIncome: zero, hasDisabilityTaxCredit }, claim: supplement });
  expect(amount('29') !== null).toBe(step3);
  expect(amount('45300')).toBe(cents);
});

// Row 14 = min(working, adjusted, 16,386) in the lower working column, second on a tie.
test.each([
  ['20000.00', '16385.99', '18000.00', '16385.99'], ['20000.00', '16386.00', '18000.00', '16386.00'],
  ['20000.00', '16386.01', '18000.00', '16386.00'], ['16386.01', '20000.00', '18000.00', '16386.00'],
  ['10000.00', '9999.99', '100.00', '100.00'], ['10000.00', '10000.00', '100.00', '100.00'],
  ['10000.00', '10000.01', '100.00', '10000.00'], ['10000.00', '5000.00', zero, zero],
] as const)('working %s vs %s, partner net %s', (pay, workingIncome, net, expected) => {
  expect(estimate({ pay, spouse: { workingIncome }, net }).amount('14')).toBe(dollars(expected));
});

test('taxable awards count on both sides, social assistance only on the net side', () => {
  // 2,500 box 105 less 500 exemption = 2,000 taxable. Assistance before living
  // together adds 700 to 23600, then comes off at 25000. Family work = 7,000.
  // Row 14 = min(2,000, 2,700). Net = 7,700 - 2,000. Basic = 4,000 x 27%.
  const { amount } = estimate({ pay: zero, extra: {
    t4aSlips: [{ hasOtherBoxes: false, box105: '2500.00' }],
    t5007Slips: [{ box10: null, box11: '700.00', box11NeedsReview: false }],
  } });
  expect(amount('5')).toBe(200000);
  expect(amount('6')).toBe(700000);
  expect(amount('7')).toBe(270000);
  expect(amount('15')).toBe(570000);
  expect(amount('45300')).toBe(108000);
});

const slip = {
  box10: 'SK', box14: '20000.00', box16: '981.75', box16A: null, box18: '328.00', box20: null, box22: null,
  box24: null, box26: null, box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null, box55: null,
  hasOtherBoxesOrCodes: false,
};

test.each([['2812.99', 15808], ['2813.00', 15809], ['2813.01', 15809]] as const)('box 10 of %s caps at the benefit', (advancedBasic, balance) => {
  // 20,000 - 165 enhanced CPP = 19,835. Tax = 2,876.08 less 14.5% of
  // (16,129 + 816.75 + 328 + 1,471) rounded to 2,717.99. SK tax zero.
  // Of 2,813, only any unadvanced cent reduces the 158.09 balance.
  const { amount, outcome } = estimate({ pay: zero, spouse: { advancedBasic }, extra: { t4Slips: [slip] } });
  expect(amount('48500')).toBe(balance);
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: balance });
});

test.each([zero, '500.00'])('T691 still refuses minimum tax with partner advances %s', advancedBasic => {
  // T691 Part 1: -100,000 + 50% of 1,100,000 dues = 450,000.
  // (450,000 - 177,882) x 20.5% = 55,784.19. Half the 2,552 ordinary
  // credits leaves 54,508.19 > 0 regular tax. Neither 41500 nor 45300 enters.
  expect(run({ pay: zero, spouse: { advancedBasic }, claim: { claimDisabilitySupplement: true },
    extra: { t4Slips: [{ ...slip, box14: '1000000.00', box44: '1100000.00', box16: null,
      box18: null, box24: zero, box26: zero }] } })).toEqual({
    status: 'unsupported', reasons: [expect.objectContaining({ code: 'MINIMUM_TAX_OWED' })],
  });
});

test.each(['married', 'commonLaw'])('under 19 and living with a partner, %s', maritalStatus => {
  // Page 1 tests residence with the partner, independently of column 2 eligibility.
  for (const isEligibleSpouse of [true, false]) {
    expect(estimate({ spouse: { isEligibleSpouse }, extra: { birthYear: 2007, maritalStatus } }).amount('45300'))
      .toBe(isEligibleSpouse ? 281300 : 163300);
    expect(run({ spouse: { isEligibleSpouse }, claim: { meetsConditions: false }, extra: { birthYear: 2007, maritalStatus } }))
      .toMatchObject({ status: 'unsupported', reasons: [{ code: 'CWB_CONDITIONS_NOT_MET' }] });
  }
});

test('ineligible spouse uses only the filer’s income limits and rate', () => {
  const spouse = { isEligibleSpouse: false, hasDisabilityTaxCredit: true };
  // 40,000: basic over 37,742, supplement 843 - (40,000 - 37,740) x 15% = 504.
  const { amount } = estimate({ spouse, pay: '40000.00', claim: { claimDisabilitySupplement: true } });
  expect(amount('28')).toBeNull();
  expect(amount('45300')).toBe(50400);
  expect(estimate({ spouse, pay: '43360.00', claim: supplement }).amount('42')).toBeNull();
});

test('empty, zero and false answers with no claim leave the schedule blank', () => {
  for (const advancedBasic of [zero, null, undefined]) {
    const { result } = estimate({ claim: none, spouse: { workingIncome: zero, isEligibleSpouse: false, advancedBasic },
      extra: { questions: { ...questions, partnerMedicalAdjustments: true } } });
    expect(result.lines.filter(row => row.ref.form === 'Schedule 6')).toEqual([]);
  }
  expect(estimate({ claim: { partner: null }, extra: { partner: null, maritalStatus: 'single' } }).amount('45300')).toBe(163300);
});

test.each([
  ['partnerMedicalAdjustments', 'CWB_PARTNER_ADJUSTMENTS'], ['cwbPartnerDied', 'CWB_PARTNER_DIED'],
  ['cwbPartnerExemptIncome', 'CWB_PARTNER_EXEMPT_INCOME'], ['indianActExemptIncome', 'INDIAN_ACT_EXEMPT_INCOME'],
  ['partnerSocialAssistance', 'PARTNER_SOCIAL_ASSISTANCE'],
])('named refusal for %s', (key, code) => {
  expect(run({ extra: { questions: { ...questions, [key]: true } } })).toEqual({ status: 'unsupported',
    reasons: [expect.objectContaining({ field: 'questions.' + key, code })] });
});

test('dependants and the filer’s volunteer allowance still stop a partnered claim', () => {
  expect(run({ extra: { hasDependants: true } })).toMatchObject({ status: 'unsupported', reasons: [{ code: 'DEPENDANTS' }] });
  expect(run({ extra: { t4Slips: [{ ...slip, box87: '25.00' }] } })).toMatchObject({
    status: 'unsupported', reasons: expect.arrayContaining([expect.objectContaining({ code: 'CWB_EXEMPT_ALLOWANCE' })]),
  });
});

test('neither claiming basic with a supplement and either box 10 needs a reporting decision', () => {
  for (const [own, other] of [[zero, '1.00'], ['1.00', zero]]) {
    const input = { claim: { ...supplement, advancedBasic: own }, spouse: { advancedBasic: other } };
    expect(run({ ...input, extra: { questions: { ...questions, cwbBox10Choice: true } } })).toEqual({
      status: 'unsupported', reasons: [{ field: 'questions.cwbBox10Choice', code: 'CWB_BOX_10_CHOICE',
        cra: 'Schedule 6 lines 44 to 46',
        message: 'If neither of you claims the basic benefit, you must first choose who reports both RC210 box 10 totals. BrightTax cannot allocate them for a supplement-only claim in this case.' }],
    });
    // A no would imply the partner is claiming basic, which requires page 1 eligibility and work.
    for (const conflict of [{ isEligibleSpouse: false }, { workingIncome: zero }]) {
      expect(run({ ...input, spouse: { ...input.spouse, ...conflict } })).toEqual({
        status: 'unsupported', reasons: [{ code: 'CWB_BOX_10_CONFLICT', field: 'questions.cwbBox10Choice',
          cra: 'Schedule 6 lines 44 to 46',
          message: 'Your answers suggest your partner is claiming the basic benefit. Check that they are an eligible spouse with working income and confirm who reports both RC210 box 10 totals.' }],
      });
    }
  }
  // Box 11 alone needs no allocation, even if the partner cannot claim.
  expect(estimate({ claim: { ...supplement, advancedDisability: '2.00' }, spouse: { isEligibleSpouse: false } }).amount('41500')).toBe(200);
});

test('partner details are required for a partnered claim and excluded for a single person', () => {
  for (const input of [{ extra: { partner: null, maritalStatus: 'single' } },
    ...[null, undefined, false, [], 'private'].map(partner => ({ claim: { partner } }))]) {
    expect(run(input)).toMatchObject({ status: 'invalid', problems: [{ field: 'canadaWorkersBenefit.partner' }] });
  }
});

test('invalid amounts, booleans, private fields and values are never echoed', () => {
  const secret = 'PrivateField123456789';
  for (const key of Object.keys(partner)) {
    const values: unknown[] = ['isEligibleSpouse', 'hasDisabilityTaxCredit'].includes(key)
      ? [undefined, null, 1, 'true', secret] : [secret, '1', '$1.00', '-0.01', '90071992547409.92', 1, false];
    if (key === 'workingIncome') values.push(null, undefined);
    for (const value of values) {
      const answer = run({ spouse: { [key]: value } });
      expect(answer).toMatchObject({ status: 'invalid', problems: [{ field: 'canadaWorkersBenefit.partner.' + key }] });
      expect(JSON.stringify(answer)).not.toContain(secret);
    }
  }
  const extra = run({ spouse: { [secret]: secret } });
  expect(extra.status).toBe('invalid');
  expect(JSON.stringify(extra)).not.toContain(secret);
});

test('Schedule 6 rows 6, 13, 46 and 48 have field errors one cent beyond safe cents', () => {
  // 90,071,992,547,409.91 less 10,000.00. A one-cent increase overflows the sum.
  const safe = '90071992537409.91';
  const large = '90071992537409.92';
  const invalid = (input: Case, field: string) => expect(run(input)).toEqual({
    status: 'invalid', problems: [expect.objectContaining({ field })],
  });
  expect(estimate({ net: safe }).amount('13')).toBe(Number.MAX_SAFE_INTEGER);
  invalid({ net: large }, 'partner.netIncome');
  expect(estimate({ spouse: { workingIncome: safe } }).amount('6')).toBe(Number.MAX_SAFE_INTEGER);
  invalid({ spouse: { workingIncome: large } }, 'canadaWorkersBenefit.partner.workingIncome');
  for (const extra of [{ selfEmployment: business('0.01', zero) },
    { t4aSlips: [{ box105: '500.01', hasOtherBoxes: false }] }]) {
    invalid({ spouse: { workingIncome: safe }, extra }, 'canadaWorkersBenefit.partner.workingIncome');
  }
  expect(estimate({ spouse: { advancedBasic: safe }, claim: { advancedBasic: '10000.00' } }).amount('48')).toBe(Number.MAX_SAFE_INTEGER);
  invalid({ spouse: { advancedBasic: large }, claim: { advancedBasic: '10000.00' } }, 'canadaWorkersBenefit');
  invalid({ spouse: { advancedBasic: safe }, claim: { advancedBasic: '10000.00', advancedDisability: '0.01' } }, 'canadaWorkersBenefit');
});

const input = (name: string) => ({ kind: 'input', name });
const rate = (id: string) => ({ kind: 'rate', jurisdiction: 'federal', year: 2025, id });
const line = (line: string, part?: string, form = 'Schedule 6') =>
  ({ kind: 'line', ref: part ? { form, line, part } : { form, line } });
const detail = (label: string, amount: number, working: string, ...basis: unknown[]) =>
  ({ label, value: { kind: 'money', amount }, working, basis });
const col = 'Column 2';
const partnerNet = line('Partner net income', 'Step 1 – Identification and other information', 'T1');
const adjustments = [input('questions.cwbPartnerExemptIncome'), input('questions.partnerMedicalAdjustments')];
const eligible = input('canadaWorkersBenefit.partner.isEligibleSpouse');
const dtc = input('canadaWorkersBenefit.partner.hasDisabilityTaxCredit');
const claims = [input('canadaWorkersBenefit.claimBasic'), input('canadaWorkersBenefit.claimDisabilitySupplement')];
const basicAdvance = input('canadaWorkersBenefit.partner.advancedBasic');
const adjustedLabel = 'Line 10 minus line 11 (if negative, enter "0")';
const rateLabel = 'Line 37 multiplied by the percentage from line 38';
const exemption = 'Secondary earner exemption';

test('Schedule 6 column 2 and all changed rows show their complete amounts, labels, workings and sources', () => {
  // Working and net are 10,000 and 5,000 as in the refund test. Neither reduction applies.
  const { row } = estimate({ claim: { claimDisabilitySupplement: true, advancedBasic: '100.00' },
    spouse: { advancedBasic: '150.00', hasDisabilityTaxCredit: true } });
  expect(row('38108', col)).toMatchObject(detail('Working income', 500000, 'Partner’s total from lines 1 to 4 in column 2',
    eligible, input('canadaWorkersBenefit.partner.workingIncome')));
  expect(row('6')).toMatchObject(detail('Family working income', 1500000,
    '$10,000.00 + $5,000.00. Any other line in this total is blank', line('5'), line('38108', col)));
  expect(row('7', col)).toMatchObject(detail('Net income from line 23600 of the return (or the amount you would have entered if the instructions on line 23600 said "if negative, show in brackets")',
    500000, 'Partner’s net income from T1 page 1', partnerNet));
  expect(row('10', col)).toMatchObject(detail('Add lines 7 to 9.', 500000,
    'Line 7. Any other line in this total is blank', line('7', col)));
  expect(row('38110', col)).toMatchObject(detail(adjustedLabel, 500000, 'Line 10, not below zero. Line 11 is blank',
    line('10', col), ...adjustments));
  expect(row('13')).toMatchObject(detail('Add the amounts from line 12 in columns 1 and 2.', 1500000,
    '$10,000.00 + $5,000.00. Any other line in this total is blank', line('12'), line('38110', col)));
  expect(row('14')).toMatchObject(detail(exemption, 500000,
    'Use the lower earner’s column (column 2 for a tie), here column 2. Least of $5,000.00, $5,000.00 and $16,386.00',
    line('5'), line('38108', col), line('38110', col), rate('familyCwbSecondaryMaximum')));
  expect(row('15')).toMatchObject(detail('Adjusted family net income', 1000000,
    '$15,000.00 minus $5,000.00', line('13'), line('14')));
  expect(row('21')).toMatchObject(detail('Maximum benefit', 281300, 'Printed amount: $2,813.00', rate('familyCwbBasicMaximum')));
  expect(row('24')).toMatchObject(detail('Base amount', 3063900, 'Printed amount: $30,639.00', rate('familyCwbBasicReductionBase')));
  expect(row('36')).toMatchObject(detail('Base amount', 4938900, 'Printed amount: $49,389.00', rate('familyCwbDisabilityReductionBase')));
  expect(row('39')).toMatchObject(detail(rateLabel, 0, '$0.00 times 7.5%', line('37'), rate('familyCwbBothReductionRate'), dtc));
  expect(row('38121')).toMatchObject(detail('Total basic ACWB paid to your spouse or common-law partner (box 10 of their RC210 slip)',
    15000, 'Total from your partner’s RC210 box 10', basicAdvance, claims[0]));
  expect(row('46')).toMatchObject(detail('Line 44 plus line 45', 25000,
    '$100.00 + $150.00. Any other line in this total is blank', line('38120'), line('38121')));
});

test('signed partner net unknown, filer is lower earner, no advances', () => {
  // 23600 could hide a loss. Row 12 is always zero and the filer earns less.
  const { row } = estimate({ net: zero, pay: '2000.00' });
  expect(row('7', col)).toBeUndefined();
  expect(row('10', col)).toBeUndefined();
  expect(row('38110', col)).toMatchObject(detail(adjustedLabel, 0,
    'Partner’s line 23600 is zero. With no adjustments, zero or a loss gives zero on line 12', partnerNet, ...adjustments));
  expect(row('14')).toMatchObject(detail(exemption, 200000,
    'Use the lower earner’s column (column 2 for a tie), here column 1. Least of $2,000.00, $2,000.00 and $16,386.00',
    line('5'), line('38108', col), line('12'), rate('familyCwbSecondaryMaximum')));
  expect(row('49')).toMatchObject(detail('Advanced Canada workers benefit', 0, 'No RC210 advance payments, so zero',
    input('canadaWorkersBenefit.advancedBasic'), input('canadaWorkersBenefit.advancedDisability'), basicAdvance));
});

test('no eligible spouse, and supplement-only working with one DTC', () => {
  expect(estimate({ spouse: { isEligibleSpouse: false } }).row('15')).toMatchObject(detail('Adjusted family net income',
    1000000, 'Line 13. Line 14 is blank because there is no eligible spouse', line('13'), eligible));
  // Net 50,000 gives (50,000 - 49,389) x 15% = 91.65. Only box 11 was paid.
  const { row } = estimate({ net: '40000.00', claim: { ...supplement, advancedDisability: '250.00' }, spouse: { workingIncome: zero } });
  expect(row('39')).toMatchObject(detail(rateLabel, 9165, '$611.00 times 15%', line('37'), rate('cwbReductionRate'), dtc));
  expect(row('46')).toMatchObject(detail('Line 44 plus line 45', 0,
    'Supplement only. Any box 10 amounts are reported by your partner',
    ...claims, input('questions.cwbBox10Choice'), input('maritalStatus')));
});

test.each([true, false])('family limits explain a zero benefit, both DTC %s', hasDisabilityTaxCredit => {
  // 10,000 + 70,000 - 5,000 exceeds all three income limits.
  const { row } = estimate({ net: '70000.00', spouse: { hasDisabilityTaxCredit, advancedBasic: '1.00' },
    claim: { claimDisabilitySupplement: true } });
  const basis = [line('5'), line('15'), ...claims, line('6'), dtc, rate('cwbBasicWorkingBase'),
    rate('familyCwbBasicNetLimit'), rate('cwbDisabilityWorkingBase'),
    rate(hasDisabilityTaxCredit ? 'familyCwbBothNetLimit' : 'familyCwbDisabilityNetLimit')];
  const working = 'No requested part meets the Schedule 6 working-income and adjusted-net-income limits, so zero';
  expect(row('43')).toMatchObject(detail('Enter whichever is more: amount from line 28 or line 42. If you are not claiming the basic CWB or the CWB disability supplement, enter "0".',
    0, working, ...basis));
  expect(row('45300', undefined, 'T1')).toMatchObject(detail('Canada workers benefit (CWB) (complete Schedule 6)', 0, working, ...basis));
});

test('partner prompts cover Schedule 6 pages 1 and 2 without requiring partner earnings or an age test', () => {
  // No dependants or year-of-death claims. A no selects different rates, so check uncertainty first.
  expect(CWB_PARTNER_QUESTIONS.isEligibleSpouse.split('\n')).toEqual([
    'Do all these statements apply to your spouse or common-law partner? If unsure, check with the CRA before answering.',
    '- They were your cohabiting spouse or common-law partner on December 31, 2025.',
    '- Count them as cohabiting unless you lived apart because of a relationship breakdown for at least 90 days in a row including December 31.',
    '- They were a resident of Canada throughout 2025.',
    '- If they were enrolled full time at a designated educational institution for more than 13 weeks in total in 2025, they had an eligible dependant for this benefit at year-end.',
    '- They were not confined to a prison or similar institution for a period of at least 90 days in 2025.',
    '- They were never exempt from Canadian income tax in 2025 as an officer or servant of another country while residing in Canada, such as a diplomat.',
    '- They were never exempt from Canadian income tax in 2025 as a family member living with such a person or as their employee.',
  ]);
  expect(CWB_PARTNER_QUESTIONS.workingIncome.split('\n')).toEqual([
    'Enter your eligible partner’s working income from Schedule 6, line 5, column 2. Enter "0.00" if the amount is zero or your partner is not an eligible spouse.',
    '- Add their employment income from lines 10100 and 10400 and taxable awards from line 13010.',
    '- Add profits from lines 13500, 13700, 13900, 14100 and 14300. Leave out each business loss, even if another business on the same line made a profit.',
    '- Leave out social assistance. If unsure, check their return and Schedule 6 before continuing.',
  ]);
  expect(CWB_PARTNER_QUESTIONS.hasDisabilityTaxCredit).toBe('Is your partner an eligible spouse for this benefit who also qualified for the disability tax credit for themselves in 2025? If unsure, check with the CRA before continuing.');
  expect(QUESTIONS.cwbPartnerDied.ask).toBe('Did your spouse or common-law partner die in 2025? Answer no if you had no partner in 2025 or are not completing Schedule 6. Answer yes if you are unsure.');
  expect(QUESTIONS.cwbPartnerExemptIncome.ask.split('\n')).toEqual([
    'Did your spouse or common-law partner have either of these amounts in 2025? Answer no if you have no partner or are not claiming the Canada workers benefit. Answer yes if you are unsure.',
    '- Tax-exempt income earned on a reserve on Form T90, line 10000 or 10026.',
    '- The tax-exempt part of an emergency volunteer allowance on line 10105.',
  ]);
});

test('Steps 2 to 4 distinguish reporting advances from claiming a benefit', () => {
  expect(CWB_PARTNER_QUESTIONS.claimBasic.split('\n')).toEqual([
    'Are you claiming the basic Canada workers benefit? Only one of you can claim it. If unsure, check with your partner or the CRA before choosing.',
    '- If you have an eligible spouse and only one of you qualifies for the disability tax credit, the CRA recommends that person claim both parts if eligible.',
    '- If you and your eligible spouse both qualify for the disability tax credit, claim your supplements on separate copies of Schedule 6. This estimate covers only your claim.',
    '- Whoever claims the basic benefit reports both box 10 totals. If neither claims it, choose one person to report both.',
  ]);
  expect(CWB_PARTNER_QUESTIONS.claimDisabilitySupplement).toBe('Are you claiming your own Canada workers benefit disability supplement? If unsure, check your eligibility and Form T2201 approval with the CRA before choosing.');
  expect(CWB_PARTNER_QUESTIONS.advancedBasic).toBe('Enter the total from box 10 of all your partner’s 2025 RC210 slips, even if they are not an eligible spouse or neither of you claims the benefit. Leave it blank if none. They report their own box 11. If unsure, check their slips before continuing.');
  expect(QUESTIONS.cwbBox10Choice.ask.split('\n')).toEqual([
    'Do all these statements apply? Answer no if you have no partner, no claim or no box 10 amounts between you. Answer yes if you are unsure.',
    '- You are claiming only the Canada workers benefit disability supplement.',
    '- Neither you nor your spouse or common-law partner is claiming the basic benefit.',
    '- At least one of you received a 2025 RC210 slip with an amount in box 10.',
  ]);
});
