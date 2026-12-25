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
