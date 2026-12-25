// Schedule 6 E (25), Saskatchewan, no dependants. Invented entries, dollars to two decimals.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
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
    expect(run({ ...input, spouse: { ...input.spouse, isEligibleSpouse: false } })).toMatchObject({
      status: 'unsupported', reasons: [{ code: 'CWB_BOX_10_CONFLICT' }],
    });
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
