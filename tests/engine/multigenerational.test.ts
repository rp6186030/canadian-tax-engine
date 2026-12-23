// Expected answers from 5000-S12 E (25), page 3: each row 7 is
// min(expenses - reimbursements, 50,000, 50,000 - others); add, then multiply by 14.5% once.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections/index';
import {
  MULTIGENERATIONAL_CONDITIONS_QUESTION, MULTIGENERATIONAL_CONDITIONS_REASON,
  MULTIGENERATIONAL_EXPENSES_QUESTION, MULTIGENERATIONAL_OTHERS_QUESTION, MULTIGENERATIONAL_REIMBURSED_QUESTION,
} from '../../engine/input/sections/multigenerationalRenovations';
import { parseDollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { getLine, moneyAt, type LineRef } from '../../engine/result';
import { calculateReturn } from '../../engine/return';
import { T691_T1_LINES } from '../../engine/federal/minimum-tax';

type Loose = Record<string, unknown>;
const federal = parseRateFile(JSON.parse(readFileSync(new URL('../../data/2025/federal.json', import.meta.url), 'utf8')));
const saskatchewan = parseRateFile(JSON.parse(readFileSync(new URL('../../data/2025/saskatchewan.json', import.meta.url), 'utf8')));
const rateFiles = { federal, saskatchewan };
const claim = (expenses = '1000.00', changes: Loose = {}) => ({ expenses, reimbursed: '0.00', claimedByOthers: '0.00', meetsConditions: true, ...changes });
// Zero pay, no CPP/EI pensionable/insurable earnings: federal and provincial tax are zero.
const entries = (items: unknown = [], changes: Loose = {}, slip: Loose = {}): Loose => ({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, questions: Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false])),
  t4Slips: [{ box10: 'SK', box14: '0.00', box16: null, box16A: null, box18: null, box20: null, box22: '0.00',
    box24: '0.00', box26: '0.00', box28: { cppQpp: false, ei: false, ppip: false }, box44: null,
    box52: null, box55: null, hasOtherBoxesOrCodes: false, ...slip }],
  multigenerationalRenovations: items, ...changes,
});
function estimate(items: unknown, changes: Loose = {}, slip: Loose = {}) {
  const answer = calculateReturn(entries(items, changes, slip), rateFiles);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
const t1 = (line: string): LineRef => ({ form: 'T1', line });
const row = (line: string, index = 1): LineRef => ({ form: 'Schedule 12', part: `Renovation ${index}`, line });
const sum = (line: string): LineRef => ({ form: 'Schedule 12', line });
const $ = parseDollars;

describe('Schedule 12 amounts', () => {
  test.each([
    // Below/at/above the cap: 49,999.99 x .145 = 7,249.99855, rounded to 7,250.00.
    ['49999.99', '49999.99', '7250.00'], ['50000.00', '50000.00', '7250.00'], ['50000.01', '50000.00', '7250.00'],
    // Cent rounding: .03 x .145 = .00435; .04 x .145 = .0058; 1 x .145 = .145.
    ['0.01', '0.01', '0.00'], ['0.03', '0.03', '0.00'], ['0.04', '0.04', '0.01'], ['1.00', '1.00', '0.15'],
    ['1000.00', '1000.00', '145.00'],
  ])('expenses %s give qualifying %s and credit %s', (expenses, qualifying, credit) => {
    const { result, outcome } = estimate([claim(expenses)]);
    expect(moneyAt(result, row('3'))).toBe($(qualifying));
    expect(moneyAt(result, row('7'))).toBe($(qualifying));
    expect(moneyAt(result, sum('45354'))).toBe($(qualifying));
    expect(moneyAt(result, sum('10'))).toBe($(credit));
    expect(moneyAt(result, t1('45355'))).toBe($(credit));
    expect(moneyAt(result, t1('48200'))).toBe($(credit));
    expect(outcome).toEqual(credit === '0.00' ? { kind: 'zero' } : { kind: 'refund', amount: $(credit) });
  });

  test.each([
    // 60,000 - 10,000.01 = 49,999.99; at/below reimbursement boundary cap remains 50,000.
    ['60000.00', '9999.99', '0.00', '50000.00'],
    ['60000.00', '10000.00', '0.00', '50000.00'],
    ['60000.00', '10000.01', '0.00', '49999.99'],
    ['1000.00', '999.99', '0.00', '0.01'], ['1000.00', '1000.00', '0.00', '0.00'],
    // Others use THEIR expenses. Their claims can exceed this person's expenses.
    ['1000.00', '0.00', '40000.00', '1000.00'],
    ['1000.00', '0.00', '48999.99', '1000.00'],
    ['1000.00', '0.00', '49000.00', '1000.00'],
    ['1000.00', '0.00', '49000.01', '999.99'],
    ['1000.00', '0.00', '49999.99', '0.01'], ['1000.00', '0.00', '50000.00', '0.00'],
  ])('expenses %s less reimbursement %s and other claims %s', (expenses, reimbursed, claimedByOthers, expected) => {
    expect(moneyAt(estimate([claim(expenses, { reimbursed, claimedByOthers })]).result, row('7'))).toBe($(expected));
  });

  test('each renovation has its own limit; total credit can exceed one renovation maximum', () => {
    // min(15,000,50,000) + min(63,000,50,000) = 65,000; 65,000 x .145 = 9,425.
    const { result, outcome } = estimate([claim('15000.00'), claim('63000.00')]);
    expect(moneyAt(result, row('7', 1))).toBe($('15000.00'));
    expect(moneyAt(result, row('7', 2))).toBe($('50000.00'));
    expect(moneyAt(result, sum('45354'))).toBe($('65000.00'));
    expect(outcome).toEqual({ kind: 'refund', amount: $('9425.00') });
  });

  test('adds row 7 before rounding the percentage', () => {
    // .03 + .03 = .06; .06 x .145 = .0087 -> .01, not two separately rounded zero credits.
    expect(estimate([claim('0.03'), claim('0.03')]).outcome).toEqual({ kind: 'refund', amount: $('0.01') });
  });

  test('large individually valid expenses are capped before adding; there is no unsafe raw sum', () => {
    // Each expense fits cents, but their raw sum would not. Two capped 50,000 amounts x .145 = 14,500.
    expect(estimate([claim('90071992547409.91'), claim('90071992547409.91')]).outcome)
      .toEqual({ kind: 'refund', amount: $('14500.00') });
  });

  test.each([null, [], [claim('0.00', { meetsConditions: false })], [claim('0.00', { claimedByOthers: '50000.00', meetsConditions: false })]])(
    'no expenses leave all new lines blank', items => {
      const { result, outcome } = estimate(items);
      expect(result.lines.filter(line => line.ref.form === 'Schedule 12' || line.ref.line === '45355')).toEqual([]);
      expect(outcome).toEqual({ kind: 'zero' });
    });

  test('zero entries do not change the input index of later renovations', () => {
    const { result } = estimate([claim('0.00', { meetsConditions: false }), claim('1000.00')]);
    expect(moneyAt(result, row('7', 2))).toBe($('1000.00'));
    expect(getLine(result, row('1', 2)).basis).toEqual([{ kind: 'input', name: 'multigenerationalRenovations[1].expenses' }]);
  });
});

describe('all printed labels, workings and sources', () => {
  test('every new line is fully explained, including zero reimbursements and capped expenses', () => {
    const { result } = estimate([claim('60000.00', { claimedByOthers: '10000.00' })]);
    const input = (field: string) => ({ kind: 'input', name: `multigenerationalRenovations[0].${field}` });
    const basis = (ref: LineRef) => ({ kind: 'line', ref });
    const limit = { kind: 'rate', year: 2025, jurisdiction: 'federal', id: 'multigenerationalExpensesMax' };
    const expected = [
      [row('1'), 'Total qualifying expenditures', '60000.00', 'Your qualifying expenses for this renovation, including applicable taxes', [input('expenses')]],
      [row('2'), 'Any amount that can reasonably be considered to be reimbursed (including government assistance received or receivable) included in the amount on line 1', '0.00', 'Reimbursements and assistance included in line 1', [input('reimbursed')]],
      [row('3'), 'Line 1 minus line 2 (maximum $50,000 per qualifying renovation)', '50000.00', 'Lesser of $60,000.00 minus $0.00 and $50,000.00', [basis(row('1')), basis(row('2')), limit]],
      [row('4'), 'Maximum amount per qualifying renovation', '50000.00', 'Maximum printed on Schedule 12, line 4', [limit]],
      [row('5'), 'Amount of eligible expenses being claimed by other eligible individuals', '10000.00', 'Other eligible individuals\' expense claims for this renovation', [input('claimedByOthers')]],
      [row('6'), 'Line 4 minus line 5', '40000.00', '$50,000.00 minus $10,000.00', [basis(row('4')), basis(row('5'))]],
      [row('7'), 'Your qualifying expenditures for the qualifying renovation', '40000.00', 'Lesser of $50,000.00 and $40,000.00', [basis(row('3')), basis(row('6'))]],
      [sum('45354'), 'Your total qualifying expenditures', '40000.00', 'Add line 7 for each qualifying renovation', [basis(row('7'))]],
      [sum('10'), 'Multigenerational home renovation tax credit (maximum $7,250 per qualifying renovation)', '5800.00', '$40,000.00 times 14.5%', [basis(sum('45354')), { kind: 'rate', year: 2025, jurisdiction: 'federal', id: 'multigenerationalCreditRate' }]],
      [t1('45355'), 'Multigenerational home renovation tax credit (MHRTC) (complete Schedule 12)', '5800.00', 'Schedule 12, line 10', [basis(sum('10'))]],
    ] as const;
    expect(result.lines.filter(line => line.ref.form === 'Schedule 12' || line.ref.line === '45355'))
      .toEqual(expected.map(([ref, label, amount, working, sources]) => ({ ref, label, value: { kind: 'money', amount: $(amount) }, working, basis: sources })));
  });

  test('uncapped, fully reimbursed and multiple-renovation workings keep all their sources', () => {
    const { result } = estimate([claim('1000.00', { reimbursed: '1000.00' }), claim('2000.00')]);
    expect(getLine(result, row('3')).working).toBe('Lesser of $1,000.00 minus $1,000.00 and $50,000.00');
    expect(getLine(result, row('7')).working).toBe('Lesser of $0.00 and $50,000.00');
    expect(getLine(result, row('3', 2)).working).toBe('Lesser of $2,000.00 minus $0.00 and $50,000.00');
    expect(getLine(result, row('7', 2)).working).toBe('Lesser of $2,000.00 and $50,000.00');
    expect(getLine(result, sum('45354')).basis).toEqual([row('7'), row('7', 2)].map(ref => ({ kind: 'line', ref })));
    expect(getLine(result, sum('10')).working).toBe('$2,000.00 times 14.5%');
    expect(getLine(result, t1('48200')).basis).toContainEqual({ kind: 'line', ref: t1('45355') });
  });
});

describe('invalid and unsupported claims', () => {
  test.each([
    undefined, false, {}, 'private-text', [null], [undefined], new Array(1),
    [claim('100.0')], [claim('-1.00')], [claim('90071992547409.92')],
    [claim('100.00', { reimbursed: '100.01' })], [claim('0.00', { reimbursed: '0.01' })],
    [claim('100.00', { claimedByOthers: '50000.01' })],
    [claim('100.00', { claimedByOthers: '-0.01' })], [claim('100.00', { reimbursed: '-0.01' })],
    [claim('100.00', { meetsConditions: 'private-text' })],
    [claim('100.00', { 'private-text': 'private-text' })],
  ])('invalid input yields field errors and no number', items => {
    const answer = calculateReturn(entries(items === undefined ? [] : items,
      items === undefined ? { multigenerationalRenovations: undefined } : {}), rateFiles);
    expect(answer.status).toBe('invalid');
    expect(answer).not.toHaveProperty('result');
    expect(answer).not.toHaveProperty('outcome');
    expect(JSON.stringify(answer)).not.toContain('private-text');
  });

  test.each(['expenses', 'reimbursed', 'claimedByOthers', 'meetsConditions'])('%s cannot be omitted or blank', field => {
    for (const value of [undefined, null, '']) {
      const answer = calculateReturn(entries([claim('1000.00', { [field]: value })]), rateFiles);
      expect(answer.status).toBe('invalid');
      if (answer.status === 'invalid') expect(answer.problems).toContainEqual(expect.objectContaining({ field: `multigenerationalRenovations[0].${field}` }));
    }
  });

  test('false conditions, including uncertain dates, stop the whole return without numbers', () => {
    expect(calculateReturn(entries([claim('1000.00', { meetsConditions: false })]), rateFiles)).toEqual({
      status: 'unsupported', reasons: [{ ...MULTIGENERATIONAL_CONDITIONS_REASON, field: 'multigenerationalRenovations[0].meetsConditions' }],
    });
  });

  test.each(['expenses', 'reimbursed', 'claimedByOthers', 'meetsConditions'])(
    'messages never echo a typed value in %s', field => {
      const privateText = 'invented-private-marker';
      const answer = calculateReturn(entries([claim('1000.00', { [field]: privateText })]), rateFiles);
      expect(answer.status).toBe('invalid');
      expect(JSON.stringify(answer)).not.toContain(privateText);
    });

  test('invalid numeric amounts are not repeated in messages either', () => {
    const answer = calculateReturn(entries([claim('987.65', { reimbursed: '1234.57', claimedByOthers: '87654.32' })]), rateFiles);
    expect(answer.status).toBe('invalid');
    for (const typed of ['987.65', '1234.57', '87654.32']) expect(JSON.stringify(answer)).not.toContain(typed);
  });

  test('another year is unsupported without applying the 2025 maximum', () => {
    const answer = calculateReturn(entries([claim('1.00', { reimbursed: '2.00', claimedByOthers: '60000.00' })], { taxYear: 2026 }), rateFiles);
    expect(answer.status).toBe('unsupported');
  });
});

describe('other claims and the final return', () => {
  test('home accessibility may coexist for distinct expenses confirmed by the question', () => {
    expect(estimate([claim()], { homeAccessibility: { expenses: '1000.00', claimedByOthers: '0.00', meetsConditions: true } }).status).toBe('estimate');
  });
  test('medical expenses for others remain unsupported', () => {
    const raw = entries([claim()]);
    const answer = calculateReturn({ ...raw, questions: { ...raw.questions as Loose, medicalExpensesForOthers: true } }, rateFiles);
    expect(answer.status).toBe('unsupported');
    expect(answer).not.toHaveProperty('result');
  });
  test('Saskatchewan home renovation is independent; both claims can be entered', () => {
    const { result } = estimate([claim('5000.00')], { skHomeRenovation: { expenses: '5000.00', claimedByOthers: '0.00', allFamilyMembers65OrOlder: false, meetsConditions: true } });
    expect(moneyAt(result, t1('45355'))).toBe($('725.00')); // 5,000 x .145
    expect(moneyAt(result, { form: 'SK428', line: '58340' })).toBe($('4000.00')); // 5,000 - 1,000
  });
  test('the credit reduces a balance or increases a refund dollar for dollar', () => {
    // T1 2025, $60,000 pay: 42000 = 5,641.47; SK428 82 = 3,916.59; payable = 9,558.06.
    // With $9,000 withheld: 1,000 x .145 = 145 -> 413.06 owing;
    // 50,000 x .145 = 7,250 -> 6,691.94 refund.
    const slip = { box14: '60000.00', box16: '3361.75', box18: '984.00', box22: '9000.00', box24: null, box26: null };
    expect(estimate([claim('1000.00')], {}, slip).outcome).toEqual({ kind: 'balanceOwing', amount: $('413.06') });
    const full = estimate([claim('50000.00')], {}, slip);
    expect(full.outcome).toEqual({ kind: 'refund', amount: $('6691.94') });
    expect(moneyAt(full.result, t1('43500'))).toBe($('9558.06'));
    expect(moneyAt(full.result, t1('48200'))).toBe($('16250.00'));
  });
  test('minimum tax is still refused even with the maximum refundable credit', () => {
    // T691: 600,000 - 500,000 dues + 50% of dues = 350,000 adjusted income.
    // (350,000 - 177,882) x .205 - 1,276 = 34,008.19, greater than regular federal 14,505.51.
    const answer = calculateReturn(entries([claim('50000.00')], {}, { box14: '600000.00', box44: '500000.00' }), rateFiles);
    expect(answer).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'MINIMUM_TAX_OWED' })] });
    expect(T691_T1_LINES).not.toHaveProperty('45355');
  });
});

describe('entry questions', () => {
  test('amount questions distinguish own expenses, reimbursements and other claims', () => {
    expect(MULTIGENERATIONAL_EXPENSES_QUESTION).toBe('Enter one row for each qualifying renovation, even if it houses more than one qualifying individual. Enter your qualifying expenses, including applicable taxes, before reimbursements. If you are a trust beneficiary, also include once the qualifying trust amount notified to you that is reasonably attributable to the dwelling. Do not enter another individual\'s expenses. Enter an empty list if you have no claim.');
    expect(MULTIGENERATIONAL_REIMBURSED_QUESTION).toBe('Enter the part of your expenses that was reimbursed or can reasonably be considered reimbursed. Include assistance received or receivable and related rebates, including GST/HST rebates. Enter "0.00" if none.');
    expect(MULTIGENERATIONAL_OTHERS_QUESTION).toBe('Enter the eligible expenses other eligible individuals are claiming for this same renovation, not their tax credits. This can exceed your own expenses, but cannot exceed the shared $50,000 limit. Enter "0.00" if none.');
  });
  test('conditions are listed as complete sentences, including the explicit safe answer when unsure', () => {
    const lines = MULTIGENERATIONAL_CONDITIONS_QUESTION.split('\n');
    expect(lines).toHaveLength(23);
    expect(lines.every(line => line.startsWith('- ') && line.endsWith('.'))).toBe(true);
    expect(lines[0]).toBe('- Answer yes only if every statement below is true. Answer no if you are unsure; BrightTax will give a reason and no estimate.');
    expect(lines[14]).toBe('- Every expense entered was paid or incurred after December 31, 2023. If any were paid or incurred in 2023, answer no and ask the CRA: the 2025 Schedule 12 page 2 allows them, but the CRA expenses page does not, so BrightTax gives no estimate. Expenses from 2022 or earlier do not qualify.');
    expect(lines[20]).toBe('- None of these expenses is also claimed as medical expenses or home accessibility expenses (line 31285). If you enter a home accessibility claim too, BrightTax accepts both only on your confirmation that their expenses do not overlap. If you enter a medical expense claim too, its expenses must not overlap this claim.');
  });
  test('each remaining condition matches its full CRA-based wording (source map in the research note)', () => {
    const lines = MULTIGENERATIONAL_CONDITIONS_QUESTION.split('\n');
    const expected: Record<number, string> = {
      1: 'You were resident in Canada throughout 2025.',
      2: 'The renovation was completed in 2025. The renovation period starts with the first qualifying expense and ends when the work is complete, such as at final inspection.',
      3: 'The qualifying individual was at least 65 at the end of 2025, or at least 18 and eligible for the disability tax credit during 2025 (including someone who would qualify without the attendant-care restriction).',
      4: 'A qualifying relation was at least 18 at the end of 2025. They were a parent, grandparent, child, grandchild, brother, sister, aunt, uncle, niece or nephew of the qualifying individual or their cohabiting spouse or common-law partner at some time in 2025.',
      5: 'You are the qualifying individual, their cohabiting spouse or common-law partner at some time in 2025, or a qualifying relation, and you normally live, or intend to normally live, in the dwelling within 12 months after completion. This means making it your usual home, not just visiting or staying temporarily. Alternatively, you are a qualifying relation who owns the dwelling or is a beneficiary of the trust that owns it; this ownership route does not require you to live there.',
      6: 'The dwelling is in Canada. At some time in 2025, it was owned, alone or jointly, by the qualifying individual or a qualifying relation, or by a trust of which either is a beneficiary.',
      7: 'Both the qualifying individual and a qualifying relation normally live, or reasonably expect to normally live, in the dwelling within 12 months after completion. They will make it their usual home, not just visit or stay temporarily.',
      8: 'The land included is no more than half a hectare (1.24 acres), unless more is needed to use and enjoy the home.',
      9: 'The renovation is lasting and integral to the dwelling. It creates a secondary unit so the qualifying individual can normally live with a qualifying relation; either may occupy the secondary unit.',
      10: 'The secondary unit is self-contained, with a private entrance and its own kitchen, bathroom and sleeping area. It meets applicable local permits, codes, by-laws and other requirements. It is newly built or made from space that did not already meet the local requirements for a secondary unit. A separate building on the same land can qualify.',
      11: 'Only this one renovation is being claimed for the qualifying individual in their lifetime. You have not entered the same renovation twice or claimed another renovation for that individual.',
      12: 'Each person sharing the claim is eligible and claims only expenses they incurred or qualifying trust expenses attributed and notified to them. The shared expense limit is $50,000 for this renovation, even if it houses more than one qualifying individual. Your claims follow the portions you agreed on, or those decided by the Minister of National Revenue.',
      13: 'Your expenses are reasonable, directly relate to this renovation and were paid or incurred before the renovation period ended.',
      15: 'For expenses incurred by a trust of which you are a beneficiary, the trust notified you of the amount reasonably attributable to the dwelling, and the expense would qualify if you had incurred it yourself.',
      16: 'You have excluded your own labour and tools, annual, recurring or routine repairs or maintenance, household appliances, home-entertainment electronics, housekeeping, security monitoring, gardening, outdoor maintenance, similar services and financing costs.',
      17: 'Anyone supplying goods or services who is related to the qualifying individual or an eligible individual, or otherwise not dealing at arm\'s length with them, is registered for GST/HST.',
      18: 'You have receipts and records showing the supplier, business address and GST/HST number if any, the type and quantity of goods or services, the goods and purchase and delivery dates, or the work, address and dates, the invoice amount and proof of payment. Keep these records; do not enter identifying details here.',
      19: 'You have entered all reimbursements, assistance received or receivable and related rebates separately.',
      21: 'The Saskatchewan home renovation credit is separate. Its eligible expenses are not reduced by other tax credits or grants; BrightTax does not refuse both claims just because both are entered. The MHRTC reimbursement rule still applies.',
      22: 'No eligible or qualifying individual died in 2025. BrightTax does not yet apply the special MHRTC rules for a death.',
    };
    for (const [index, sentence] of Object.entries(expected)) expect(lines[Number(index)]).toBe(`- ${sentence}`);
  });
});
