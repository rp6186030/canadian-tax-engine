// Expected amounts: 5000-S7 E (25) pp. 1–4, 5000-R E (25), SK428 E (25) and T691 E (25).
// No expected answer is obtained from the engine. Monetary arithmetic in comments is checked
// with exact cents; these are unit/integration tests, not the independent hand-worked returns.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { checkInput } from '../../engine/input/check-input';
import { NO_ENTRIES } from '../../engine/input/sections';
import { QUESTIONS } from '../../engine/input/scope';
import { RRSP_REPAYMENTS_QUESTION } from '../../engine/input/sections/rrspRepayments';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt, type FormId, type Result } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

const rateFiles = {
  federal: parseRateFile(JSON.parse(readFileSync('data/2025/federal.json', 'utf8'))),
  saskatchewan: parseRateFile(JSON.parse(readFileSync('data/2025/saskatchewan.json', 'utf8'))),
};
type Loose = Record<string, unknown>;
const repayments = (changes: Loose = {}) => ({ hbpRequired: '0.00', hbpDesignated: '0.00', llpRequired: '0.00', llpDesignated: '0.00', ...changes });
const rrsp = (changes: Loose = {}) => ({ unusedContributions: '0.00', contributionsMar4ToDec31of2025: '5000.00', contributionsJan1ToMar2of2026: '0.00', deductionLimit: '10000.00', amountToDeduct: null, ...changes });
const answers = (changes: Loose = {}) => ({ ...Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false])), ...changes });
const entries = (changes: Loose = {}): Loose => ({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, questions: answers(), ...changes,
});
const estimate = (changes: Loose = {}) => {
  const answer = calculateReturn(entries(changes), rateFiles);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
};
const row = (result: Result, form: FormId, line: string, part?: string) => result.lines.find(l => l.ref.form === form && l.ref.line === line && l.ref.part === part);
const amount = (result: Result, form: FormId, line: string, part?: string) => moneyAt(result, { form, line, ...(part ? { part } : {}) });
const fields = (changes: Loose) => {
  const result = calculateReturn(entries(changes), rateFiles);
  expect(result.status).toBe('invalid');
  return result.status === 'invalid' ? result.problems.map(p => p.field) : [];
};

describe('Schedule 7 and line 12900 boundaries', () => {
  test.each([null, repayments()])('none or all zero is a harmless entry', rrspRepayments => {
    const answer = estimate({ rrspRepayments });
    expect(row(answer.result, 'T1', '12900')).toBeUndefined();
    expect(answer.outcome).toEqual({ kind: 'zero' });
  });
  // Part B: max(required - designated, 0) separately for each plan. Overpaying HBP
  // cannot offset an LLP shortfall. Designated total is subtracted from 5,000 on row 10.
  test.each([
    ['999.99', '0.00', 1, 400001],
    ['1000.00', '0.00', 0, 400000],
    ['1000.01', '0.00', 0, 399999],
    ['1500.00', '499.99', 1, 300001],
    ['1500.00', '500.00', 0, 300000],
    ['1500.00', '500.01', 0, 299999],
  ])('designations HBP %s LLP %s', (hbpDesignated, llpDesignated, shortfall, available) => {
    const { result } = estimate({ rrsp: rrsp(), rrspRepayments: repayments({ hbpRequired: '1000.00', llpRequired: llpDesignated === '0.00' ? '0.00' : '500.00', hbpDesignated, llpDesignated }) });
    expect(row(result, 'T1', '12900')?.value ?? null).toEqual(shortfall === 0 ? null : { kind: 'money', amount: shortfall });
    expect(amount(result, 'S7', '10', 'Part B')).toBe(available);
    expect(amount(result, 'T1', '20800')).toBe(available);
    expect(amount(result, 'S7', '23', 'Part D')).toBe(0);
  });
  test('required repayment without contributions still creates income', () => {
    const { result } = estimate({ rrspRepayments: repayments({ hbpRequired: '1000.00', llpRequired: '500.00' }) });
    for (const line of ['12900', '15000', '23400', '23600', '26000']) expect(amount(result, 'T1', line)).toBe(150000);
    expect(amount(result, 'T1', '20800')).toBe(0);
    expect(result.lines.some(l => l.ref.form === 'S7')).toBe(false);
  });
  test('early voluntary repayment with no minimum still completes Schedule 7', () => {
    const { result } = estimate({ rrsp: rrsp(), rrspRepayments: repayments({ hbpDesignated: '100.00', llpDesignated: '200.00' }) });
    expect(amount(result, 'S7', '9', 'Part B')).toBe(30000);
    expect(amount(result, 'T1', '20800')).toBe(470000);
    expect(row(result, 'T1', '12900')).toBeUndefined();
  });
  test.each(['0.00', '0.01', '3999.99', '4000.00'])('chosen deduction %s is allowed after a 1000 designation', amountToDeduct => {
    const { result } = estimate({ rrsp: rrsp({ amountToDeduct }), rrspRepayments: repayments({ hbpDesignated: '1000.00' }) });
    expect(amount(result, 'S7', '17', 'Part C')).toBe(400000);
    expect(row(result, 'S7', '18', 'Part C')?.working).toBe('Your choice, at most $4,000.00');
  });
  test('one cent above remaining contributions is invalid', () => {
    expect(fields({ rrsp: rrsp({ amountToDeduct: '4000.01' }), rrspRepayments: repayments({ hbpDesignated: '1000.00' }) })).toEqual(['rrsp.amountToDeduct']);
  });
  test('one cent above deduction limit remains invalid', () => {
    expect(fields({ rrsp: rrsp({ deductionLimit: '100.00', amountToDeduct: '100.01' }), rrspRepayments: repayments({ hbpDesignated: '1000.00' }) })).toEqual(['rrsp.amountToDeduct']);
  });
  test('all contributions designated, with a zero deduction limit', () => {
    const { result } = estimate({ rrsp: rrsp({ deductionLimit: '0.00' }), rrspRepayments: repayments({ hbpDesignated: '3000.00', llpDesignated: '2000.00' }) });
    for (const [part, line] of [['Part B', '10'], ['Part C', '17'], ['Part C', '20'], ['Part D', '23']]) expect(amount(result, 'S7', line!, part)).toBe(0);
    expect(amount(result, 'S7', '9', 'Part B')).toBe(500000);
  });
  test('one cent over contributions, or designation without contributions, is invalid', () => {
    expect(fields({ rrsp: rrsp(), rrspRepayments: repayments({ hbpDesignated: '5000.00', llpDesignated: '0.01' }) })).toEqual(['rrspRepayments']);
    expect(fields({ rrspRepayments: repayments({ llpDesignated: '0.01' }) })).toEqual(['rrspRepayments']);
  });
  test('both contribution periods and unused amounts flow through the schedule', () => {
    // 500 unused + 1000 current + 2000 following-year = 3500; less 400 HBP and 600 LLP
    // gives 2500 available; limit 2000, chosen 1500 leaves 1000 to carry forward.
    const { result } = estimate({ rrsp: rrsp({ unusedContributions: '500.00', contributionsMar4ToDec31of2025: '1000.00', contributionsJan1ToMar2of2026: '2000.00', deductionLimit: '2000.00', amountToDeduct: '1500.00' }), rrspRepayments: repayments({ hbpDesignated: '400.00', llpDesignated: '600.00' }) });
    expect(amount(result, 'S7', '5', 'Part A')).toBe(350000);
    expect(amount(result, 'S7', '10', 'Part B')).toBe(250000);
    expect(amount(result, 'S7', '17', 'Part C')).toBe(200000);
    expect(amount(result, 'S7', '23', 'Part D')).toBe(100000);
  });
});

describe('entries, privacy and unsupported cases', () => {
  test.each([undefined, 'none', [], {}, repayments({ hbpRequired: null }), repayments({ hbpRequired: '-0.01' }), repayments({ hbpRequired: 1 }), repayments({ hbpRequired: '1.0' }), repayments({ hbpRequired: '1,000.00' })])('rejects malformed entry %#', rrspRepayments => {
    expect(fields({ rrspRepayments }).length).toBeGreaterThan(0);
  });
  test.each(['hbpRequired', 'hbpDesignated', 'llpRequired', 'llpDesignated'])('requires %s and never repeats its value', key => {
    const value = repayments();
    delete (value as Loose)[key];
    expect(fields({ rrspRepayments: value })).toEqual([`rrspRepayments.${key}`]);
    const answer = calculateReturn(entries({ rrspRepayments: repayments({ [key]: 'PRIVATE_MARKER' }) }), rateFiles);
    expect(answer.status).toBe('invalid');
    expect(JSON.stringify(answer)).not.toContain('PRIVATE_MARKER');
  });
  test('does not repeat an unknown field name', () => {
    const answer = calculateReturn(entries({ rrspRepayments: repayments({ PRIVATE_MARKER: 'PRIVATE_MARKER' }) }), rateFiles);
    expect(answer.status).toBe('invalid');
    expect(JSON.stringify(answer)).not.toContain('PRIVATE_MARKER');
  });
  test('oversized totals produce field errors, not arithmetic exceptions', () => {
    const huge = '90071992547409.91';
    expect(fields({ rrspRepayments: repayments({ hbpRequired: huge, llpRequired: huge }) })).toEqual(['rrspRepayments']);
    expect(fields({ rrsp: rrsp({ unusedContributions: huge }), rrspRepayments: repayments() })).toEqual(['rrsp']);
    expect(fields({ rrsp: rrsp(), rrspRepayments: repayments({ hbpDesignated: huge, llpDesignated: huge }) })).toEqual(['rrspRepayments']);
    expect(fields({ otherInterest: { noSlip: huge, creditedNotReceived: '0.00', onTaxRefund: '0.00' }, rrspRepayments: repayments({ hbpRequired: '1.00' }) }).length).toBeGreaterThan(0);
  });
  test.each(['hbpOrLlpActivity', 'hbpLlpRepaymentDetails', 'rrspWithdrawals', 'employerPrpp', 'rrspTransfer'])('%s gives reasons and no number', key => {
    const result = calculateReturn(entries({ rrspRepayments: repayments({ hbpRequired: '1000.00' }), questions: answers({ [key]: true }) }), rateFiles);
    expect(result).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ field: `questions.${key}` })] });
  });
  test('earlier unused contributions cannot silently fund a designation', () => {
    expect(fields({ rrsp: rrsp({ unusedContributions: '5000.00', contributionsMar4ToDec31of2025: '0.00' }), rrspRepayments: repayments({ hbpDesignated: '1000.00' }) })).toEqual(['rrspRepayments']);
    expect(calculateReturn(entries({ rrsp: rrsp({ unusedContributions: '5000.00', contributionsMar4ToDec31of2025: '0.00' }), rrspRepayments: repayments({ hbpDesignated: '1000.00' }), questions: answers({ hbpLlpRepaymentDetails: true }) }), rateFiles).status).toBe('unsupported');
  });
  test('other tax years are unsupported without applying 2025 cross-checks', () => {
    expect(checkInput(entries({ taxYear: 2024, rrspRepayments: repayments({ hbpDesignated: '1000.00' }) }))).toMatchObject({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'TAX_YEAR_NOT_COVERED' })] });
  });
});

test('all new lines have full printed labels, workings and sources', () => {
  const { result } = estimate({ rrsp: rrsp(), rrspRepayments: repayments({ hbpRequired: '1000.00', hbpDesignated: '700.00', llpRequired: '500.00', llpDesignated: '600.00' }) });
  const dump = (form: FormId, line: string, part?: string) => {
    const l = row(result, form, line, part)!;
    return [l.label, l.working, l.basis.map(b => b.kind === 'input' ? b.name : b.kind === 'line' ? `${b.ref.form} ${b.ref.part ?? ''} ${b.ref.line}` : b.id)];
  };
  expect(dump('S7', '24600', 'Part B')).toEqual(['Contribution designated as a repayment under the HBP (included at line 24500 of Part A)', 'Your designated HBP repayment for 2025 (Schedule 7 row 7)', ['rrspRepayments.hbpDesignated']]);
  expect(dump('S7', '24620', 'Part B')).toEqual(['Contribution designated as a repayment under the LLP (included at line 24500 of Part A)', 'Your designated LLP repayment for 2025 (Schedule 7 row 8)', ['rrspRepayments.llpDesignated']]);
  expect(dump('S7', '9', 'Part B')).toEqual(['Total repayments under the HBP and the LLP', '$700.00 plus $600.00', ['S7 Part B 24600', 'S7 Part B 24620']]);
  expect(dump('T1', '12900')).toEqual(['Registered retirement savings plan (RRSP) income (from all T4RSP slips)', 'HBP: $1,000.00 minus $700.00, not below zero, is $300.00. LLP: $500.00 minus $600.00, not below zero, is $0.00. Add the two shortfalls', ['rrspRepayments.hbpRequired', 'rrspRepayments.hbpDesignated', 'rrspRepayments.llpRequired', 'rrspRepayments.llpDesignated']]);
});

test('the repayment instructions contain every complete eligibility sentence', () => {
  expect(RRSP_REPAYMENTS_QUESTION.split('\n')).toEqual([
    'Enter each plan separately. Enter zero if no repayment is required or designated for that plan.',
    '- Required: copy the 2025 minimum from your latest notice of assessment or reassessment, or Form T1028 for 2025.',
    '- Designated: enter the contributions you choose to use as that plan’s 2025 repayment. You may repay more than the minimum, up to your remaining balance.',
    '- Use contributions to your own RRSP, PRPP or SPP. Do not use contributions to a spouse’s plan or contributions a spouse made to your plan.',
    '- Do not use employer PRPP contributions, direct transfers from another registered plan, or a recontribution deducted for a provisional past service pension adjustment.',
    '- Do not use amounts already deducted or designated on your 2024 return, amounts refunded to you, or amounts you will deduct or report as transfers on your 2025 Schedule 7.',
    '- Do not designate the same contribution under both plans.',
    '- This version handles designations only from contributions made from March 4, 2025, to March 2, 2026. Include them in the matching RRSP contribution fields.',
    '- If you are unsure of the minimum or whether a contribution qualifies, answer yes to the repayment details question. No estimate will be shown until the details are checked.',
  ]);
});
