// Issue 67. Expected answers from 5000-R E (25), 5008-C E (25), Schedule 8 and T2204.
// Empty total display follows the coordinator's issue-67 decision, documented in docs/no-t4-2025.md.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { createDraft } from '../../engine/draft';
import { calculateCpp } from '../../engine/federal/cpp';
import { calculateEi } from '../../engine/federal/ei';
import { calculateFederalCredits } from '../../engine/federal/credits';
import { employmentLine, employmentTotal, hasEmployment } from '../../engine/federal/employment';
import { calculateIncome } from '../../engine/federal/income';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { worksheet } from '../../engine/federal/worksheet';
import { checkInput } from '../../engine/input/check-input';
import { QUESTIONS } from '../../engine/input/scope';
import { DONATION_FIELDS } from '../../engine/input/sections/donations';
import { NO_ENTRIES, feedsOf } from '../../engine/input/sections/index';
import { parseDollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { calculateReturn } from '../../engine/return';
import { calculateSaskatchewanTax } from '../../engine/saskatchewan/tax';

const rates = {
  federal: parseRateFile(JSON.parse(readFileSync(new URL('../../data/2025/federal.json', import.meta.url), 'utf8'))),
  saskatchewan: parseRateFile(JSON.parse(readFileSync(new URL('../../data/2025/saskatchewan.json', import.meta.url), 'utf8'))),
};
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false]));
const entries = (changes: Record<string, unknown> = {}) => ({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions, ...changes,
});
const slip = {
  box10: 'SK', box14: '0.00', box16: null, box16A: null, box18: null, box20: null,
  box22: null, box24: null, box26: null, box44: null, box52: null, box55: null,
  box28: { cppQpp: false, ei: false, ppip: false }, hasOtherBoxesOrCodes: false,
};
const interest = (noSlip: string) => ({ creditedNotReceived: '0.00', onTaxRefund: '0.00', noSlip });
function estimate(changes: Record<string, unknown> = {}) {
  const result = calculateReturn(entries(changes), rates);
  expect(result.status).toBe('estimate');
  if (result.status !== 'estimate') throw new Error('Expected an estimate');
  return result;
}
function supported(changes: Record<string, unknown> = {}) {
  const check = checkInput(entries(changes));
  if (check.status !== 'supported') throw new Error('Expected supported entries');
  return check;
}
const missingT1 = ['10100', '20600', '20700', '21200', '22215', '30800', '31000', '31200', '31260', '43700', '44800', '45000'];

describe('no T4 slips', () => {
  test('no income: blank item rows, zero totals and no refund or balance row', () => {
    const answer = estimate();
    expect(answer.outcome).toEqual({ kind: 'zero' });
    const lines = answer.result.lines;
    expect(lines.filter(({ ref }) => ref.form === 'T1' && missingT1.includes(ref.line))).toEqual([]);
    expect(lines.filter(({ ref }) => ref.form === 'S8' || ref.form === 'T2204')).toEqual([]);
    expect(lines.filter(({ ref }) => ref.form === 'SK428' && ['58240', '58280', '58300', '58305'].includes(ref.line))).toEqual([]);
    expect(lines.filter(({ ref }) => ref.form === 'T1' && ['48400', '48500'].includes(ref.line))).toEqual([]);
    // T1: all income and deductions zero. BPA creates credits, but no tax or refund.
    for (const line of ['21', '28', '15000', '20800', '23300', '23400', '23500', '23600', '26000', '96', '43500', '48200', '167']) {
      expect(lines.find(({ ref }) => ref.form === 'T1' && ref.line === line)?.value).toEqual({ kind: 'money', amount: 0 });
    }
    // Every new wording branch is checked in full, with its printed label and sources.
    for (const [form, line, label] of [
      ['T1', '21', 'Add lines 1 to 20.'], ['T1', '96', 'Add lines 86 to 95.'],
      ['T1', '48200', 'Total credits'], ['SK428', '31', 'Add lines 22 to 30.'],
    ]) {
      expect(lines.find(({ ref }) => ref.form === form && ref.line === line)).toEqual({
        ref: { form, line }, label, value: { kind: 'money', amount: 0 },
        working: 'Nothing was entered for the lines in this total, so zero',
        basis: [{ kind: 'input', name: 't4Slips' }],
      });
    }
  });

  test.each(['0.00', '0.01', '123.45'])('instalments %s flow to the outcome without a withholding row', taxInstalments => {
    // No tax: T1 48200 = instalments, row 167 = minus instalments, refund = instalments.
    const answer = estimate({ taxInstalments });
    expect(answer.outcome).toEqual(taxInstalments === '0.00' ? { kind: 'zero' } : { kind: 'refund', amount: parseDollars(taxInstalments) });
    expect(answer.result.lines.some(({ ref }) => ref.form === 'T1' && ref.line === '43700')).toBe(false);
  });

  test('interest alone: no employment credit or CPP/EI; final tax follows both forms', () => {
    // T1: 30,000 x 14.5% - 16,129 x 14.5% = 4,350 - 2,338.71 = 2,011.29.
    // SK428: 30,000 x 10.5% - 19,491 x 10.5% = 3,150 - 2,046.56 = 1,103.44.
    // T1 43500 and balance: 2,011.29 + 1,103.44 = 3,114.73.
    const answer = estimate({ otherInterest: interest('30000.00') });
    expect(answer.outcome).toEqual({ kind: 'balanceOwing', amount: parseDollars('3114.73') });
    expect(answer.result.lines.filter(({ ref }) => ref.form === 'T1' && missingT1.includes(ref.line))).toEqual([]);
    expect(estimate({ otherInterest: interest('0.00') }).outcome).toEqual({ kind: 'zero' });
    expect(estimate({ otherInterest: interest('0.01') }).outcome).toEqual({ kind: 'zero' });
  });

  test('non-employment credits still enter the same printed totals', () => {
    const answer = estimate({ volunteer: { claim: 'firefighter', had200EligibleHours: true, receivedExemptPay: false } });
    // T1 96 = 6,000 volunteer amount; SK428 31 = 3,000 volunteer amount, with no CPP/EI rows.
    for (const [form, line, amount, source] of [['T1', '96', '6000.00', '31220'], ['SK428', '31', '3000.00', '58315']]) {
      expect(answer.result.lines.find(({ ref }) => ref.form === form && ref.line === line)).toMatchObject({
        value: { kind: 'money', amount: parseDollars(amount!) },
        working: `Line ${source}. Any other line in this total is blank`, basis: [{ kind: 'line', ref: { form, line: source } }],
      });
    }
  });

  test('a refundable training credit can refund a person with no income', () => {
    // S11 rows 2-5: 200 x 50% = 100, within the 100 credit limit; T1 45350 = 100.
    // T1 43500 = 0; 48200 = 100, so row 167 = -100 and 48400 = 100.
    const answer = estimate({ tuition: {
      canadianFees: '200.00', foreignFees: '0.00', unusedFederal: '0.00', unusedSaskatchewan: '0.00',
      trainingCreditLimit: '100.00', trainingCreditClaimed: '100.00', transferredOut: '0.00',
      monthsPartTime: 0, monthsFullTime: 0, disabilityOrImpairment: false, livedInSaskatchewanAtEndOf2024: true,
    } });
    expect(answer.outcome).toEqual({ kind: 'refund', amount: parseDollars('100.00') });
    expect(answer.result.lines.find(({ ref }) => ref.form === 'T1' && ref.line === '48200')).toMatchObject({
      label: 'Total credits', value: { kind: 'money', amount: parseDollars('100.00') },
      working: 'Line 45350. Any other line in this total is blank',
      basis: [{ kind: 'line', ref: { form: 'T1', line: '45350' } }],
    });
  });

  test.each(['0.00', '200.00'])('donations %s work with an empty payroll donation list', charities => {
    const donations = Object.fromEntries(DONATION_FIELDS.map(key => [key, key === 'charities' ? charities : '0.00']));
    // On 30,000 interest: ordinary tax 3,114.73. A 200 gift reduces it by
    // federal 200 x 14.5% = 29 and SK 200 x 10.5% = 21, giving 3,064.73.
    expect(estimate({ otherInterest: interest('30000.00'), donations }).outcome).toEqual({
      kind: 'balanceOwing', amount: parseDollars(charities === '0.00' ? '3114.73' : '3064.73'),
    });
  });

  test('dividends alone use the newly merged calculation without requiring employment', () => {
    // 5000-D1: 1,000 x 138% + 1,000 x 115% = 2,530 taxable dividends.
    // Both basic personal amounts exceed this income, so no tax or refund is due.
    const answer = estimate({ dividendsWithoutSlip: { eligible: '1000.00', other: '1000.00' } });
    expect(answer.outcome).toEqual({ kind: 'zero' });
    expect(answer.result.lines.find(({ ref }) => ref.form === 'T1' && ref.line === '15000')?.value)
      .toEqual({ kind: 'money', amount: parseDollars('2530.00') });
    expect(answer.result.lines.filter(({ ref }) => ref.form === 'T1' && missingT1.includes(ref.line))).toEqual([]);
  });

  test.each([2025, 2008, 2007, 2006, 1961])('age at year-end, all birth months: born %i', birthYear => {
    for (let birthMonth = 1; birthMonth <= 12; birthMonth++) {
      expect(estimate({ birthYear, birthMonth }).outcome).toEqual({ kind: 'zero' });
      const check = supported({ birthYear, birthMonth });
      expect(calculateCpp(check, rates.federal)).toEqual({ lines: [], baseContributions: null, enhancedDeduction: null, overpayment: null });
      expect(calculateEi(check, rates.federal)).toEqual({ lines: [], premiumCredit: null, overpayment: null });
    }
  });

  test.each([1960, 1955, 1954])('age credits apply to people born in %i; no CPP months are needed', birthYear => {
    for (const birthMonth of [1, 12]) {
      const check = checkInput(entries({ birthYear, birthMonth }));
      expect(estimate({ birthYear, birthMonth }).outcome).toEqual({ kind: 'zero' });
      expect(calculateCpp(check, rates.federal).lines).toEqual([]);
      expect(calculateEi(check, rates.federal).lines).toEqual([]);
    }
  });

  test('a zero T4 remains an employment return', () => {
    const check = supported({ t4Slips: [slip] });
    expect(hasEmployment(check.input)).toBe(true);
    const answer = estimate({ t4Slips: [slip] });
    for (const line of ['10100', '22215', '30800', '31200', '31260', '43700']) {
      expect(answer.result.lines.find(({ ref }) => ref.form === 'T1' && ref.line === line)?.value).toEqual({ kind: 'money', amount: 0 });
    }
  });
});

describe('missing slips and unsafe entries', () => {
  test('the whole question uses the year pay was received, including earlier work and excluding 2026 pay', () => {
    expect(QUESTIONS.employmentIncomeNotOnT4.ask.split('\n')).toEqual([
      'Is any regular pay or emergency volunteer pay from 2025 missing from your T4 entries? Answer yes if unsure.',
      '- Include ordinary wages paid in cash and pay for which a T4 has not arrived.',
      '- Include pay for work as a volunteer ambulance technician, volunteer firefighter, search and rescue volunteer or other emergency worker if it is not on a T4 you entered.',
      '- Answer yes if you left taxable volunteer pay in box 87. It is taxable if the same employer also paid you as an employee for the same or similar duties. The T4 help explains how to move it to box 14.',
      '- Include pay received in 2025 for work you did earlier.',
      '- Leave out pay you received in 2026 and tips or occasional earnings that belong in the other employment income section.',
    ]);
    for (const t4Slips of [[], [slip]]) {
      expect(calculateReturn(entries({ t4Slips, questions: { ...questions, employmentIncomeNotOnT4: true } }), rates)).toEqual({
        status: 'unsupported', reasons: [{ code: 'EMPLOYMENT_INCOME_NOT_ON_T4', field: 'questions.employmentIncomeNotOnT4',
          cra: 'T1 lines 10100, 10105 and 10400', message: 'Check your T4 entries for missing pay. If your box 87 pay is taxable, move it to box 14 as the T4 help explains. If a T4 is missing or unclear, ask your employer.' }],
      });
    }
  });
  test.each([undefined, null, {}, 'private-value-8675309', 0, false, [null], [undefined], new Array(1)])('invalid T4 list %j returns problems without echoing input', t4Slips => {
    const answer = calculateReturn(entries({ t4Slips }), rates);
    expect(answer.status).toBe('invalid');
    expect(JSON.stringify(answer)).not.toContain('private-value-8675309');
    expect(answer).not.toHaveProperty('result');
  });
  test('the invalid-list message explains how to enter none', () => {
    expect(calculateReturn(entries({ t4Slips: null }), rates)).toEqual({ status: 'invalid', problems: [{
      field: 't4Slips', message: 'Enter a list of T4 slips. Use an empty list if you have none.',
    }] });
  });
  test.each([undefined, null, 'private-value-8675309', 0])('missing or malformed answer %j cannot silently mean no', answer => {
    const result = calculateReturn(entries({ questions: { ...questions, employmentIncomeNotOnT4: answer } }), rates);
    expect(result.status).toBe('invalid');
    expect(JSON.stringify(result)).not.toContain('private-value-8675309');
  });
  test.each(['selfEmployment', 'rentalExceptions', 'cppBenefits', 'oldAgeSecurity', 'pensionIncome'])('%s remains blocked without a T4', question => {
    const answer = calculateReturn(entries({ questions: { ...questions, [question]: true } }), rates);
    expect(answer.status).toBe('unsupported');
    expect(answer).not.toHaveProperty('result');
  });
});

describe('missing employment lines are still calculation errors', () => {
  test.each(['10100', '22215', '30800', '31200', '31260'])('%s is required when a T4 exists', line => {
    expect(() => employmentLine(true, null, line, value => value)).toThrow(`T1 line ${line}`);
    expect(employmentLine(false, null, line, value => value)).toBeNull();
  });
  test('income cannot lose its feeds or enhanced CPP source', () => {
    const { input } = supported({ t4Slips: [slip] });
    expect(() => calculateIncome(input, null, rates.federal, createDraft(2025))).toThrow('10100');
    expect(() => calculateIncome(input, null, rates.federal, createDraft(2025, feedsOf(input)))).toThrow('22215');
  });
  test.each(['employmentIncome', 'baseCpp', 'eiPremiums'] as const)('federal and provincial credit consumers guard %s', key => {
    const zero = { ref: { form: 'T1' as const, line: '23600' }, amount: parseDollars('0.00') };
    const from = { taxYear: 2025, netIncome: zero, taxableIncome: zero, employmentIncome: zero, baseCpp: zero, eiPremiums: zero, [key]: null };
    expect(() => calculateFederalCredits(from, rates.federal)).toThrow();
    if (key !== 'employmentIncome') expect(() => calculateSaskatchewanTax(from, rates.saskatchewan)).toThrow();
  });
  test('an empty total with a T4 still throws', () => {
    expect(() => employmentTotal(true, worksheet(2025, 'T1'), '96', 'Add lines 86 to 95.', [])).toThrow('nothing to add');
  });
  test.each(['10100', '22215', '30800', '31200', '31260'])('T691 also catches a missing %s', missing => {
    const draft = createDraft(2025);
    const t = worksheet(2025, 'T1', undefined, draft.lines);
    for (const line of ['10100', '22215', '30800', '31200', '31260', '23400', '23500', '33800', '35000', '40400']) {
      if (line !== missing) t.money(line, 'Test', parseDollars('0.00'), 'Test', [{ input: 'test' }]);
    }
    expect(() => checkMinimumTax(draft, rates.federal)).toThrow(`line ${missing}`);
    expect(checkMinimumTax(draft, rates.federal, false).owed).toBe(false);
  });
});

test('minimum tax still refuses a no-T4 return with a large tuition carryforward', () => {
  // T1: 58,399.85 + (1,000,000 - 253,414) x 33% = 304,773.23 before credits.
  // Schedule 11 uses enough of the carryforward to eliminate ordinary federal tax.
  // T691: (1,000,000 - 177,882) x 20.5% = 168,534.19. Only half the
  // 304,773.23 ordinary credits is allowed: 152,386.62, leaving 16,147.57 minimum tax.
  const tuition = {
    canadianFees: '0.00', foreignFees: '0.00', unusedFederal: '3000000.00', unusedSaskatchewan: '0.00',
    trainingCreditLimit: '0.00', trainingCreditClaimed: '0.00', transferredOut: '0.00',
    monthsPartTime: 0, monthsFullTime: 0, disabilityOrImpairment: false, livedInSaskatchewanAtEndOf2024: true,
  };
  const answer = calculateReturn(entries({ otherInterest: interest('1000000.00'), tuition }), rates);
  expect(answer).toEqual({ status: 'unsupported', reasons: [{
    code: 'MINIMUM_TAX_OWED', field: 'input', cra: 'Form T691; T1 line 41700',
    message: 'You owe alternative minimum tax (Form T691). BrightTax cannot calculate it yet, so no amount is shown.',
  }] });
});
