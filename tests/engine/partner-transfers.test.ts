// Invented amounts. Schedule 2, Schedule SK(S2), T1 and SK428 (25). Expected money is in cents.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { PARTNER_TRANSFER_QUESTIONS } from '../../engine/input/sections/partnerTransfers';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false]));
type Fields = Record<string, unknown>;
const common = { ageAmount: '0.00', pensionIncomeAmount: '0.00', disabilityAmount: '0.00', basicPersonalAmount: '0.00', tuitionUsed: '0.00' };
const claim = (taxableIncome = '0.00', f: Fields = {}, s: Fields = {}) => ({
  taxableIncome, federal: { ...common, tuitionTransferred: '0.00', line96: '0.00', ...f },
  saskatchewan: { ...common, dependentChildren: '0.00', seniorSupplementary: '0.00', line31: '0.00', ...s },
});
const partner = (netIncome: string, claimPartnerAmount = false) => ({ netIncome, claimPartnerAmount, meetsConditions: claimPartnerAmount });
const run = (partnerTransfers: unknown, changes: Fields = {}) => calculateReturn({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1980, birthMonth: 2, maritalStatus: 'commonLaw', partner: partner('21000.00'),
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions, partnerTransfers, ...changes,
}, files);
function estimate(value: unknown, changes: Fields = {}) {
  const answer = run(value, changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
const fed = 'Schedule 2';
const prov = 'Schedule SK(S2)';
const ref = (form: string, line: string) => ({ form, line });
const input = (name: string) => ({ kind: 'input', name: 'partnerTransfers.' + name });
const rate = (jurisdiction: string, id: string) => ({ kind: 'rate', year: 2025, jurisdiction, id });
const prev = (form: string, ...lines: string[]) => lines.map(line => ({ kind: 'line', ref: ref(form, line) }));
const money = (form: string, line: string, label: string, amount: number, working: string, ...basis: object[]) =>
  ({ ref: ref(form, line), label, value: { kind: 'money', amount }, working, basis });
const t1 = (line: string) => ({ form: 'T1' as const, line });
const sk428 = (line: string) => ({ form: 'SK428' as const, line });
const both = claim('21000.00', {
  ageAmount: '9028.00', pensionIncomeAmount: '2000.00', disabilityAmount: '10138.00', tuitionTransferred: '5000.00',
  basicPersonalAmount: '16129.00', line96: '1111.00',
}, {
  ageAmount: '5785.00', seniorSupplementary: '2028.00', pensionIncomeAmount: '1000.00', disabilityAmount: '13986.00',
  basicPersonalAmount: '19491.00', line31: '2222.00',
});
const otherInterest = { noSlip: '50000.00', creditedNotReceived: '0.00', onTaxRefund: '0.00' };

test('both schedules in printed order, with child lines blank, through the final balance and refund', () => {
  const { result, outcome, checklist } = estimate(both, { otherInterest, maritalStatus: 'married' });
  const age = 'Age amount (if your spouse or common-law partner was born in 1960 or earlier):';
  const taxable = "Spouse's or common-law partner's taxable income:";
  const adjusted = "Spouse's or common-law partner's adjusted taxable income:";
  const rest = '. Any other line in this total is blank';
  // Federal: 26166 - (21000 - 17240) = 22406. SK: 21000 < 21713 so all 22799 transfers.
  expect(result.lines.filter(({ ref }) => [fed, prov].includes(ref.form) || ['32600', '58640'].includes(ref.line))).toEqual([
    money(fed, '35200', age, 902800, 'Partner’s T1 line 30100', input('federal.ageAmount')),
    money(fed, '35500', 'Pension income amount: (maximum $2,000)', 200000, 'Partner’s T1 line 31400',
      input('federal.pensionIncomeAmount'), rate('federal', 'pensionIncomeMaximum')),
    money(fed, '35700', 'Disability amount:', 1013800, 'Partner’s T1 line 31600', input('federal.disabilityAmount')),
    money(fed, '36000', 'Tuition amount:', 500000, 'Current-year amount designated to you on T2202, TL11A or TL11C, up to Schedule 11 line 23',
      input('federal.tuitionTransferred'), rate('federal', 'tuitionTransferMaximum')),
    money(fed, '6', 'Add lines 1 to 5.', 2616600, '$9,028.00 + $2,000.00 + $10,138.00 + $5,000.00' + rest,
      ...prev(fed, '35200', '35500', '35700', '36000')),
    money(fed, '7', taxable, 2100000, 'Partner’s line 26000 is $57,375.00 or less', input('taxableIncome'), rate('federal', 'partnerTransferThreshold')),
    money(fed, '8', 'Amount from line 30000 of their return', 1612900, 'Partner’s T1 line 30000', input('federal.basicPersonalAmount')),
    money(fed, '9', 'Amount from line 96 of their return', 111100, 'Partner’s T1 line 96', input('federal.line96')),
    money(fed, '10', 'Amount from line 32300 of their return', 0, 'Partner’s T1 line 32300', input('federal.tuitionUsed')),
    money(fed, '11', 'Add lines 8 to 10.', 1724000, '$16,129.00 + $1,111.00 + $0.00' + rest, ...prev(fed, '8', '9', '10')),
    money(fed, '36100', adjusted, 376000, '$21,000.00 minus $17,240.00, not below zero', ...prev(fed, '7', '11')),
    money(fed, '13', 'Federal amounts transferred from your spouse or common-law partner', 2240600,
      '$26,166.00 minus $3,760.00, not below zero', ...prev(fed, '6', '36100')),
    money('T1', '32600', 'Amounts transferred from your spouse or common-law partner (complete Schedule 2)', 2240600,
      'Schedule 2, line 13', ...prev(fed, '13')),
    money(prov, '59020', age, 578500, 'Partner’s SK428 line 58080', input('saskatchewan.ageAmount')),
    money(prov, '59030', 'Senior supplementary amount:', 202800, 'Partner’s SK428 line 58220', input('saskatchewan.seniorSupplementary')),
    money(prov, '59050', 'Pension income amount: (maximum $1,000)', 100000, 'Partner’s SK428 line 58360',
      input('saskatchewan.pensionIncomeAmount'), rate('saskatchewan', 'pensionIncomeMaximum')),
    money(prov, '59070', 'Disability amount:', 1398600, 'Partner’s SK428 line 58440', input('saskatchewan.disabilityAmount')),
    money(prov, '6', 'Add lines 1 to 5.', 2279900, '$5,785.00 + $2,028.00 + $1,000.00 + $13,986.00' + rest,
      ...prev(prov, '59020', '59030', '59050', '59070')),
    money(prov, '7', taxable, 2100000, 'Partner’s line 26000 is $53,463.00 or less', input('taxableIncome'), rate('saskatchewan', 'partnerTransferThreshold')),
    money(prov, '8', 'Amount from line 58040 of their Form SK428', 1949100, 'Partner’s SK428 line 58040', input('saskatchewan.basicPersonalAmount')),
    money(prov, '9', 'Amount from line 31 of their Form SK428', 222200, 'Partner’s SK428 line 31', input('saskatchewan.line31')),
    money(prov, '10', 'Amount from line 58560 of their Form SK428', 0, 'Partner’s SK428 line 58560', input('saskatchewan.tuitionUsed')),
    money(prov, '11', 'Add lines 8 to 10.', 2171300, '$19,491.00 + $2,222.00 + $0.00' + rest, ...prev(prov, '8', '9', '10')),
    money(prov, '59120', adjusted, 0, '$21,000.00 minus $21,713.00, not below zero', ...prev(prov, '7', '11')),
    money(prov, '13', 'Provincial amounts transferred from your spouse or common-law partner', 2279900,
      '$22,799.00 minus $0.00, not below zero', ...prev(prov, '6', '59120')),
    money('SK428', '58640', 'Amounts transferred from your spouse or common-law partner (attach Schedule SK(S2))', 2279900,
      'Schedule SK(S2), line 13', ...prev(prov, '13')),
  ]);
  // 7250 - 14.5% × 38535 = 1662.42. SK 5250 - 10.5% × 42290 = 809.55. Less 3000 paid gives 528.03 back.
  expect(moneyAt(result, t1('15000'))).toBe(5000000);
  expect(moneyAt(result, t1('33500'))).toBe(3853500);
  expect(moneyAt(result, t1('35000'))).toBe(558758);
  expect(moneyAt(result, sk428('58800'))).toBe(4229000);
  expect(moneyAt(result, sk428('61500'))).toBe(444045);
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 247197 });
  expect(estimate(both, { otherInterest, taxInstalments: '3000.00' }).outcome).toEqual({ kind: 'refund', amount: 52803 });
  expect(checklist.some(item => item.code === 'PARTNER_TRANSFERS_OMITTED')).toBe(false);
});

// Line 7 uses 26000 up to the first threshold, then (printed constant + rounded tax on excess) / first rate.
// Four cents at 12.5% is a half-cent. The next columns use the printed constants plus tax on $1,000.
test.each([
  [fed, '57374.99', 5737499], [fed, '57375.00', 5737500], [fed, '57375.01', 5737503],
  [fed, '57375.04', 5737510], [fed, '58375.00', 5878883], [fed, '115750.00', 14028448],
  [fed, '178882.00', 25369359], [fed, '254414.00', 40503345],
  [prov, '53462.99', 5346299], [prov, '53463.00', 5346300], [prov, '53463.01', 5346305],
  [prov, '53463.04', 5346314], [prov, '54463.00', 5465352], [prov, '153750.00', 17304276],
] as const)('%s line 7 at %s', (form, income, expected) => {
  const { result } = estimate(claim(income, { pensionIncomeAmount: '2000.00' }, { pensionIncomeAmount: '1000.00' }),
    { partner: partner(income) });
  expect(moneyAt(result, { form, line: '7' })).toBe(expected);
  expect(moneyAt(result, t1('32600'))).toBe(0);
  expect(moneyAt(result, sk428('58640'))).toBe(0);
});

test('both higher-income workings show the partner’s own brackets, rounded taxes and divisors', () => {
  // T1: 8319.38 + 20.5% × 1000. SK428: 5613.62 + 12.5% × 4912.
  const { result } = estimate(claim('58375.00', { pensionIncomeAmount: '1000.00' }), { partner: partner('60000.00') });
  const label = "Spouse's or common-law partner's taxable income:";
  expect(result.lines).toContainEqual(money(fed, '7', label, 5878883,
    'Partner’s T1 line 76 is $8,319.38 plus 20.5% of ($58,375.00 minus $57,375.00). Divide $8,524.38 by 14.5%',
    input('taxableIncome'), rate('federal', 'partnerTransferThreshold'), rate('federal', 'federalTaxBrackets'), rate('federal', 'partnerTransferRate')));
  expect(result.lines).toContainEqual(money(prov, '7', label, 5931067,
    'Partner’s SK428 line 8 is $5,613.62 plus 12.5% of ($58,375.00 minus $53,463.00). Divide $6,227.62 by 10.5%',
    input('taxableIncome'), rate('saskatchewan', 'partnerTransferThreshold'), rate('saskatchewan', 'taxBrackets'), rate('saskatchewan', 'partnerTransferRate')));
});

// With no taxable income, rows 12 are zero. Each transfer equals its own row 6, even when the other is zero.
test.each([
  ['federal', 'ageAmount', '9028.00', 902800], ['federal', 'pensionIncomeAmount', '2000.00', 200000],
  ['federal', 'disabilityAmount', '16052.00', 1605200], ['federal', 'tuitionTransferred', '5000.00', 500000],
  ['saskatchewan', 'ageAmount', '5785.00', 578500], ['saskatchewan', 'seniorSupplementary', '2028.00', 202800],
  ['saskatchewan', 'pensionIncomeAmount', '1000.00', 100000], ['saskatchewan', 'disabilityAmount', '27972.00', 2797200],
] as const)('%s %s alone, no tax available to reduce', (region, key, value, amount) => {
  const c = claim();
  const { result, outcome, checklist } = estimate({ ...c, [region]: { ...c[region], [key]: value } }, { partner: partner('0.00') });
  expect(moneyAt(result, t1('32600'))).toBe(region === 'federal' ? amount : 0);
  expect(moneyAt(result, sk428('58640'))).toBe(region === 'saskatchewan' ? amount : 0);
  expect(outcome).toEqual({ kind: 'zero' });
  expect(checklist).toContainEqual({ code: 'PARTNER_TRANSFERS_CHECK', field: 'partnerTransfers', cra: null,
    message: 'Check both schedules for unused credits, including any 2025 tuition designated to you. Transfers can only reduce your tax to zero. If you cannot use all the tuition, your partner may be able to transfer less and carry the rest forward.' });
});

// Federal row 13 = max(0, 2000 - max(0, income - 16129)). SK uses 1000 and 19491.
test.each([
  ['16128.99', 200000, 100000], ['16129.00', 200000, 100000], ['16129.01', 199999, 100000],
  ['18128.99', 1, 100000], ['18129.00', 0, 100000], ['18129.01', 0, 100000],
  ['19490.99', 0, 100000], ['19491.00', 0, 100000], ['19491.01', 0, 99999],
  ['20490.99', 0, 1], ['20491.00', 0, 0], ['20491.01', 0, 0],
] as const)('rows 12 and 13 at %s', (income, federal, provincial) => {
  const { result } = estimate(claim(income, { basicPersonalAmount: '16129.00', pensionIncomeAmount: '2000.00' },
    { basicPersonalAmount: '19491.00', pensionIncomeAmount: '1000.00' }));
  expect(moneyAt(result, t1('32600'))).toBe(federal);
  expect(moneyAt(result, sk428('58640'))).toBe(provincial);
});

test('tuition used on row 10 can be from an earlier year, with a full current-year designation', () => {
  // S11 row 14 = 6000. Row 16 = 0 so row 23 can still be 5000. SK uses 2638 of old tuition only.
  const { result } = estimate(claim('22129.00',
    { basicPersonalAmount: '16129.00', tuitionUsed: '6000.00', tuitionTransferred: '5000.00' },
    { basicPersonalAmount: '19491.00', tuitionUsed: '2638.00' }), { partner: partner('22129.00') });
  expect(moneyAt(result, { form: fed, line: '11' })).toBe(2212900);
  expect(moneyAt(result, { form: prov, line: '11' })).toBe(2212900);
  expect(moneyAt(result, t1('32600'))).toBe(500000);
  expect(moneyAt(result, sk428('58640'))).toBe(0);
});

test('T691 is level at one gain and refuses a cent of minimum tax at the next cent', () => {
  // Taxable gain 162005.77: 20081.25 + 26% × 47255.77 = 32367.75.
  // (16129 + 16129 + 1000) × 14.5% = 4822.41. Regular tax 27545.34.
  // (324011.53 - 177882) × 20.5% = 29956.55, less 50% × 4822.41 = 27545.34.
  const gain = (box18: string) => ({ partner: partner('0.00', true), t5Slips: [{ box18, hasOtherBoxesOrCodes: false }] });
  const c = claim('0.00', { tuitionTransferred: '1000.00' });
  const draft = createDraft(2025);
  draft.lines.push(...estimate(c, gain('324011.53')).result.lines);
  const check = checkMinimumTax(draft, files.federal, false);
  expect(check.part1).toMatchObject({ 97: 2995655, 98: 241121, 103: 2754534 });
  expect(check.part2).toMatchObject({ 1: 3236775, 2: 482241 });
  expect(check.part3[15]).toBe(2754534);
  expect(check.part5[11]).toBe(0);
  // .54 changes only gross minimum tax to 29956.56. Without the transfer regular tax still covers it.
  expect(run(c, gain('324011.54'))).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'MINIMUM_TAX_OWED' })] });
  expect(estimate(null, gain('324011.54')).status).toBe('estimate');
});

// The introductions to both schedules cover non-filers and SK eligibility. Rows 1–5, 7–10 identify each source.
// Federal note 2 and S11 rows 21–23 exclude carryforwards from the designation, not from line 32300.
test('the claim questions identify whose lines to copy and what to do when unsure', () => {
  expect(PARTNER_TRANSFER_QUESTIONS).toEqual({
    claim: [
      'Do you want to claim unused credits from the person who was your spouse or common-law partner on December 31, 2025?',
      '- Use only amounts they qualify for on their 2025 return. If they do not file, use what they would enter on their return, schedules and worksheets.',
      '- If you split pension income, copy all amounts from your partner’s return after the split. Check taxable income on line 26000, the pension amount on line 31400, row 96 and both age amounts.',
      '- For Saskatchewan, check that you are eligible for the equivalent federal amounts. The two schedules can give different results, including zero on just one.',
      '- Enter 0.00 for a blank or zero line. If unsure, choose no for now and check both schedules before filing.',
    ].join('\n'),
    taxableIncome: 'What is your partner’s taxable income on line 26000?',
    federal: {
      childCaregiver: 'What is your partner’s full caregiver amount for children on line 30500? List those children and do not claim the caregiver amount for them yourself. Enter 0.00 for a blank line. If unsure, check Schedule 5 and both returns.',
      ageAmount: 'What is their age amount on line 30100?',
      pensionIncomeAmount: 'What is their pension income amount on line 31400?',
      disabilityAmount: 'What is their disability amount for themselves on line 31600?',
      tuitionTransferred: [
        'How much 2025 federal tuition did your partner designate to you on their T2202, TL11A or TL11C?',
        '- Enter only current-year tuition, up to line 23 of their Schedule 11. Never include tuition carried forward.',
        '- Enter 0.00 if none or if you are unsure.',
      ].join('\n'),
      basicPersonalAmount: 'What is their basic personal amount on line 30000?',
      line96: 'What is their total on row 96 of the federal return?',
      tuitionUsed: 'What is their tuition amount on line 32300? Include any prior-year amount they used.',
    },
    saskatchewan: {
      dependentChildren: 'What amount did your partner enter on SK428 line 58210? Copy the full amount before any transfer. List those children with no claim of your own. Enter 0.00 for a blank line. If unsure, check their SK428 first.',
      ageAmount: 'What is their age amount on SK428 line 58080?',
      seniorSupplementary: 'What is their senior supplementary amount on SK428 line 58220?',
      pensionIncomeAmount: 'What is their pension income amount on SK428 line 58360?',
      disabilityAmount: 'What is their disability amount for themselves on SK428 line 58440?',
      basicPersonalAmount: 'What is their basic personal amount on SK428 line 58040?',
      line31: 'What is their total on SK428 row 31?',
      tuitionUsed: 'What is their unused tuition and education amount claimed on SK428 line 58560?',
    },
  });
});

test.each([
  ['partnerTransferProvince', 'PARTNER_TRANSFER_PROVINCE', 'Schedule SK(S2), residence at year-end',
    'For this transfer, was your partner a tax resident outside Saskatchewan on December 31, 2025? Answer yes if you are unsure. Answer no if you are making no transfer claim.',
    'Special rules may apply if your partner was not a Saskatchewan resident at year-end. Check Schedule SK(S2) with the CRA before claiming a transfer.'],
  ['partnerTransferSplitIncome', 'PARTNER_TRANSFER_SPLIT_INCOME', 'Form T1206 page 5, Charts B and C',
    'For this transfer, did your partner complete or need to complete Form T1206 for tax on split income in 2025? Answer yes if you are unsure. Answer no if you are making no transfer claim.',
    'Your partner’s Form T1206 changes the income used on line 7 of both transfer schedules. BrightTax cannot include that adjustment.'],
  ['partnerTransferChildren', 'PARTNER_TRANSFER_CHILDREN', 'Schedule 2 row 2',
    'For this transfer, are you and your partner both claiming the same child on line 30500, or is it undecided who will claim that line? Answer no if neither applies or you are making no transfer claim. Answer yes if unsure.',
    'Only one person can claim line 30500 for each child. Agree who claims each child before using Schedule 2.'],
] as const)('%s gives its own reason only for a transfer', (key, code, cra, ask, message) => {
  expect(QUESTIONS[key].ask).toBe(ask);
  const changes = { questions: { ...questions, [key]: true } };
  expect(run(both, changes)).toEqual({ status: 'unsupported', reasons: [{ field: 'questions.' + key, code, cra, message }] });
  expect(estimate(claim(), changes)).toEqual(estimate(null));
  expect(estimate(null, changes)).toEqual(estimate(null));
});

test('null and all-zero entries are identical, including the reminder, with or without a partner', () => {
  for (const changes of [{ otherInterest }, { otherInterest, maritalStatus: 'single', partner: null }]) {
    expect(estimate(claim(), changes)).toEqual(estimate(null, changes));
    expect(estimate(null, changes).checklist.some(item => item.code === 'PARTNER_TRANSFERS_OMITTED')).toBe(!changes.maritalStatus);
  }
  expect(estimate(null).result.lines.some(({ ref }) => [fed, prov].includes(ref.form) || ['32600', '58640'].includes(ref.line))).toBe(false);
});

function invalid(c: unknown, field: string, changes: Fields = {}, secret = 'PrivateMarker') {
  const answer = run(c, changes);
  expect(answer).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field })] });
  expect(JSON.stringify(answer)).not.toContain(secret);
}

test('each amount is required, private and non-negative, with no other personal details accepted', () => {
  for (const value of [undefined, [], 'PrivateMarker', 1, { ...both, PrivateMarker: true }]) invalid(value, 'partnerTransfers');
  for (const region of ['federal', 'saskatchewan'] as const) {
    for (const value of [undefined, null, [], 'PrivateMarker', { ...both[region], PrivateMarker: 'PrivateMarker' }]) {
      invalid({ ...both, [region]: value }, 'partnerTransfers.' + region);
    }
  }
  for (const value of [undefined, null, '', 0, '-0.01', '0.001', '90071992547409.92', 'PrivateMarker']) {
    invalid({ ...both, taxableIncome: value }, 'partnerTransfers.taxableIncome');
    for (const region of ['federal', 'saskatchewan'] as const) {
      for (const key of Object.keys(both[region])) {
        invalid({ ...both, [region]: { ...both[region], [key]: value } }, `partnerTransfers.${region}.${key}`);
      }
    }
  }
});

test('a claim requires a year-end partner, within the existing family scope', () => {
  for (const maritalStatus of ['single', 'separated', 'divorced', 'widowed']) {
    invalid(both, 'partnerTransfers', { maritalStatus, partner: null });
  }
  invalid({ ...both, taxableIncome: '21000.01' }, 'partnerTransfers.taxableIncome', {}, '21000.01');
  for (const [changes, code] of [
    [{ hasDependants: true }, 'DEPENDANTS'], [{ statusChangedIn2025: true }, 'PARTNER_STATUS_CHANGED'],
    [{ questions: { ...questions, partnerApart: true } }, 'PARTNER_APART'],
    [{ questions: { ...questions, partnerNonResident: true } }, 'PARTNER_NON_RESIDENT'],
    [{ questions: { ...questions, partnerInfirmity: true } }, 'PARTNER_INFIRMITY'],
  ] as const) {
    expect(run(both, changes)).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code })] });
  }
});

// One cent above each maximum from 5000-R, 5008-C, S11 row 21 and both disability worksheets row 7.
test.each([
  ['federal', 'ageAmount', '9028.01'], ['federal', 'basicPersonalAmount', '16129.01'],
  ['federal', 'pensionIncomeAmount', '2000.01'], ['federal', 'tuitionTransferred', '5000.01'],
  ['federal', 'disabilityAmount', '16052.01'], ['saskatchewan', 'disabilityAmount', '27972.01'],
  ['saskatchewan', 'basicPersonalAmount', '19491.01'], ['saskatchewan', 'ageAmount', '5785.01'],
  ['saskatchewan', 'seniorSupplementary', '2028.01'], ['saskatchewan', 'pensionIncomeAmount', '1000.01'],
] as const)('%s %s above the largest possible credit', (region, key, amount) => {
  const c = claim();
  invalid({ ...c, [region]: { ...c[region], [key]: amount } }, `partnerTransfers.${region}.${key}`, {}, amount);
});

test('the under-18 supplement cannot coexist with an age or senior amount on either schedule', () => {
  for (const [f, s] of [[{ ageAmount: '1.00' }, {}], [{}, { ageAmount: '1.00' }], [{}, { seniorSupplementary: '2028.00' }]]) {
    invalid(claim('0.00', { ...f, disabilityAmount: '10138.01' }, s), 'partnerTransfers.federal.disabilityAmount');
    invalid(claim('0.00', f, { ...s, disabilityAmount: '13986.01' }), 'partnerTransfers.saskatchewan.disabilityAmount');
  }
});

test('oversized schedule totals, divisions and combined credits give field errors, never a number', () => {
  const huge = '90071992547409.91';
  for (const [region, row] of [['federal', 'line96'], ['saskatchewan', 'line31']] as const) {
    const c = claim();
    const details = { ...c[region], [row]: huge };
    expect(estimate({ ...c, [region]: details }).status).toBe('estimate');
    for (const key of ['tuitionUsed', 'basicPersonalAmount']) {
      invalid({ ...c, [region]: { ...details, [key]: '0.01' } }, 'partnerTransfers.' + region, {}, huge);
    }
  }
  invalid(claim(huge), 'partnerTransfers.taxableIncome', { partner: partner(huge) }, huge);
  // $20,000 of headroom covers both personal amounts alone. A $5,000 transfer on either side exceeds it.
  const studentLoanInterest = '90071992527409.91';
  invalid(claim('0.00', { tuitionTransferred: '5000.00' }), 'partnerTransfers', { studentLoanInterest }, studentLoanInterest);
  invalid(claim('0.00', {}, { ageAmount: '5000.00' }), 'partnerTransfers', { studentLoanInterest }, studentLoanInterest);
});

test('T691 uses half of 33800 before the top-up and all of 35000 after it', () => {
  // T1 33500 = 16129 + 21465 + 22406 = 60000. At 14.5%, 33800 = 8700.
  // D1 page 7: (8700 - 8319.38) × 3.45% = 13.13. T691 Part 1 uses only 8700 × 50%.
  const entries = { otherInterest: { ...otherInterest, noSlip: '100000.00' }, studentLoanInterest: '21465.00' };
  const { result } = estimate(both, entries);
  expect(moneyAt(result, t1('34990'))).toBe(1313);
  const draft = createDraft(2025);
  draft.lines.push(...result.lines);
  const check = checkMinimumTax(draft, files.federal, false);
  expect(check.part1[98]).toBe(435000);
  expect(check.part2[2]).toBe(871313);
  expect(moneyAt(estimate(null, entries).result, t1('34990'))).toBe(0);
});

test('row 10 cannot exceed tuition room after known credits, even by a cent', () => {
  // S11: 21000 - (16129 + 2000 + 871) = 2000. SK(S11): 21000 - (19491 + 1000 + 109) = 400.
  // The federal designation does not enter the partner’s line 101. Prior-year use can coexist with it.
  const f = { basicPersonalAmount: '16129.00', pensionIncomeAmount: '2000.00', line96: '871.00',
    tuitionUsed: '2000.00', tuitionTransferred: '5000.00' };
  const s = { basicPersonalAmount: '19491.00', pensionIncomeAmount: '1000.00', line31: '109.00', tuitionUsed: '400.00' };
  const { result } = estimate(claim('21000.00', f, s));
  expect(moneyAt(result, t1('32600'))).toBe(500000);
  expect(moneyAt(result, sk428('58640'))).toBe(0);
  invalid(claim('21000.00', { ...f, tuitionUsed: '2000.01' }, s), 'partnerTransfers.federal.tuitionUsed', {}, '2000.01');
  invalid(claim('21000.00', f, { ...s, tuitionUsed: '400.01' }), 'partnerTransfers.saskatchewan.tuitionUsed', {}, '400.01');
});
