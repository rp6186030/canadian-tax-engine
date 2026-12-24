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
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';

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
const slip = (changes: Loose = {}) => ({
  box10: 'SK', box14: '60000.00', box16: '3361.75', box16A: null, box18: '984.00', box20: null, box22: '9000.00',
  box24: null, box26: null, box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null, box55: null,
  hasOtherBoxesOrCodes: false, ...changes,
});
const exemptSlip = (pay: string, changes: Loose = {}) => slip({ box14: pay, box16: null, box18: null, box22: null, box24: '0.00', box26: '0.00', ...changes });

describe('income consumers and the final outcome', () => {
  // T1/SK428 printed columns; decimal arithmetic independently checked outside the engine:
  // 60,000 + (1000 - 700) - 565 enhanced CPP - (5000 - 700) = 55,435 taxable.
  // Federal 55,435 x 14.5% - (16,129 + 2,796.75 + 984 + 1,471) x 14.5% = 4,937.87.
  // SK 5,613.62 + (55,435 - 53,463) x 12.5% - (19,491 + 2,796.75 + 984) x 10.5% = 3,416.59.
  // Payable 8,354.46; with 9,000 tax deducted, refund 645.54. Without tax deducted, balance 8,354.46.
  test.each([['9000.00', 'refund', 64554], ['0.00', 'balanceOwing', 835446]] as const)('withheld %s reaches %s', (withheld, kind, expected) => {
    const answer = estimate({ t4Slips: [slip({ box22: withheld })], rrsp: rrsp(), rrspRepayments: repayments({ hbpRequired: '1000.00', hbpDesignated: '700.00' }) });
    for (const [line, expectedAmount] of [['12900', 30000], ['15000', 6030000], ['20800', 430000], ['23600', 5543500], ['26000', 5543500], ['42000', 493787], ['42800', 341659], ['43500', 835446]] as const) {
      expect(amount(answer.result, 'T1', line), line).toBe(expectedAmount);
    }
    expect(answer.outcome).toEqual({ kind, amount: expected });
    const draft = createDraft(2025);
    draft.lines.push(...answer.result.lines);
    const minimum = checkMinimumTax(draft, rateFiles.federal);
    expect(minimum.part1[1]).toBe(5543500);
    expect(minimum.owed).toBe(false);
  });

  test('medical thresholds include the shortfall and the reduced deduction', () => {
    // 50,000 + 1,000 shortfall - (5,000 - 1,000 designated) = 47,000.
    // T1 row 108 / SK428 row 46: 47,000 x 3% = 1,410, below both caps.
    // 5,000 expenses - 1,410 = 3,590 on both medical expense lines.
    const { result } = estimate({ t4Slips: [exemptSlip('50000.00')], rrsp: rrsp(),
      rrspRepayments: repayments({ hbpRequired: '2000.00', hbpDesignated: '1000.00' }),
      medicalExpenses: { expenses: '5000.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false },
    });
    expect(amount(result, 'T1', '23600')).toBe(4700000);
    expect(amount(result, 'T1', '33200')).toBe(359000);
    expect(amount(result, 'SK428', '58769')).toBe(359000);
  });

  test('CWB includes the shortfall in net income but never working income', () => {
    // Schedule 6 rows 1/5 only include employment, scholarships, business and exempt working
    // income. Part B row 7 uses T1 net income. 30,000 + 10,000 = 40,000, above the printed
    // 37,742 single-person basic CWB net-income ceiling, so no basic benefit.
    const { result } = estimate({ t4Slips: [exemptSlip('30000.00')],
      rrspRepayments: repayments({ llpRequired: '10000.00' }),
      canadaWorkersBenefit: { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true, advancedBasic: null, advancedDisability: null },
    });
    expect(amount(result, 'Schedule 6', '5')).toBe(3000000);
    expect(amount(result, 'Schedule 6', '7')).toBe(4000000);
    expect(amount(result, 'T1', '45300')).toBe(0);
  });

  test('repayment income alone cannot qualify for CWB or the refundable medical supplement', () => {
    const { result } = estimate({ rrspRepayments: repayments({ hbpRequired: '10000.00' }),
      canadaWorkersBenefit: { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true, advancedBasic: null, advancedDisability: null },
      medicalExpenses: { expenses: '7000.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false },
    });
    expect(amount(result, 'Schedule 6', '5')).toBe(0);
    expect(amount(result, 'Schedule 6', '7')).toBe(1000000);
    expect(amount(result, 'T1', '45300')).toBe(0);
    expect(amount(result, 'T1', '45200')).toBe(0);
  });

  test('minimum tax still refuses a return with a designation and a shortfall', () => {
    // 600,000 pay + (2,000 - 1,000) shortfall - 500,000 dues - (5,000 - 1,000) RRSP = 97,000.
    // T691 row 82 = 97,000 + 50% of 500,000 = 347,000.
    // Row 103 = (347,000 - 177,882) x 20.5% - 50% of 2,552 = 33,393.19.
    // Regular federal tax = 8,319.38 + (97,000 - 57,375) x 20.5% - 2,552 = 13,890.51.
    // Part 5 row 11 = 19,502.68 > 0. Therefore no estimate may be returned.
    const result = calculateReturn(entries({ t4Slips: [exemptSlip('600000.00', { box44: '500000.00' })], rrsp: rrsp(),
      rrspRepayments: repayments({ hbpRequired: '2000.00', hbpDesignated: '1000.00' }),
    }), rateFiles);
    expect(result).toEqual({ status: 'unsupported', reasons: [{ code: 'MINIMUM_TAX_OWED', field: 'input', cra: 'Form T691; T1 line 41700', message: 'You owe alternative minimum tax (Form T691). BrightTax cannot calculate it yet, so no amount is shown.' }] });
  });
});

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
  test('the deduction limit binds after repayments, with one cent left over', () => {
    // 5,000 - 1,000 = 4,000 available, limited to 3,999.99; row 23 = 0.01.
    const { result } = estimate({ rrsp: rrsp({ deductionLimit: '3999.99' }), rrspRepayments: repayments({ llpDesignated: '1000.00' }) });
    expect(amount(result, 'T1', '20800')).toBe(399999);
    expect(amount(result, 'S7', '23', 'Part D')).toBe(1);
    expect(row(result, 'S7', '18', 'Part C')?.working).toBe('The maximum on line 17, $3,999.99');
  });
  test('a zero repayment object leaves RRSP arithmetic unchanged when the schedule is needed', () => {
    const { result } = estimate({ rrsp: rrsp({ deductionLimit: '100.00' }), rrspRepayments: repayments() });
    expect(amount(result, 'S7', '24600', 'Part B')).toBe(0);
    expect(amount(result, 'S7', '24620', 'Part B')).toBe(0);
    expect(row(result, 'S7', '9', 'Part B')?.working).toBe('$0.00 plus $0.00');
    expect(amount(result, 'S7', '23', 'Part D')).toBe(490000);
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
    expect(fields({ otherInterest: { noSlip: huge, creditedNotReceived: '0.00', onTaxRefund: '0.00' }, rrspRepayments: repayments({ hbpRequired: '1.00' }) })).toEqual(['rrspRepayments']);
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
  test('a negative RRSP deduction limit still needs the existing manual review', () => {
    expect(calculateReturn(entries({ rrsp: rrsp({ deductionLimit: '-1.00' }), rrspRepayments: repayments({ llpDesignated: '1000.00' }) }), rateFiles))
      .toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'NEGATIVE_RRSP_LIMIT' })] });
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
    '- Do not use employer PRPP contributions or direct transfers from an RPP, DPSP, RRIF, FHSA, SPP, RRSP or PRPP.',
  '- Do not use money withdrawn to have a provisional past service pension adjustment approved, then recontributed to that plan and for which you can claim a deduction.',
    '- Do not use amounts already deducted or designated on your 2024 return, amounts refunded to you, or amounts you will deduct or report as transfers on your 2025 Schedule 7.',
    '- Do not designate the same contribution under both plans.',
    '- This version handles designations only from contributions made from March 4, 2025, to March 2, 2026. Include them in the matching RRSP contribution fields.',
    '- If you are unsure of the minimum or whether a contribution qualifies, answer yes to the repayment details question. No estimate will be shown until the details are checked.',
  ]);
});

test('scope questions give the complete conditions and a clear answer when unsure', () => {
  expect(QUESTIONS.rrspContributionsBeforeWithdrawal.ask).toBe([
    'Could an HBP or LLP withdrawal affect any RRSP contributions you entered for your 2025 return? Check this even if you have no repayments.',
    '- Include withdrawals in early 2026, not just 2025.',
    '- Check contributions made less than 90 days before a withdrawal from that RRSP.',
    '- Check your own RRSP and a spouse’s or common-law partner’s RRSP to which you contributed.',
    '- Some or all of these contributions may not be deductible. Check the CRA rules for each withdrawal, including the value left in that RRSP immediately afterwards.',
    '- Answer yes if any entered contribution is affected, or if you are unsure.',
    '- Answer no if none is affected. A 2026 withdrawal alone does not mean yes: if you have confirmed that enough value remained in that RRSP to leave the contributions fully deductible, answer no.',
  ].join('\n'));
  expect(QUESTIONS.hbpOrLlpActivity.ask).toBe([
    "For 2025, does any of this apply to your Home Buyers' Plan or Lifelong Learning Plan? Answer yes if any item applies or you are unsure.",
    '- You made a 2025 withdrawal under either plan that you have not entered on a T4RSP.',
    '- Your participation ended or was cancelled. Do not count simply paying off the remaining balance.',
    '- You took over a deceased participant’s balance.',
    'Ordinary repayments are entered separately.',
  ].join('\n'));
  expect(QUESTIONS.hbpLlpRepaymentDetails.ask).toBe([
    'Does any of this apply to the HBP or LLP repayments you entered? Answer yes if any item applies or you are unsure.',
    '- Your designated contributions were made before March 4, 2025, or after March 2, 2026.',
    '- You cannot confirm your 2025 minimum repayment from your latest notice of assessment or reassessment, or Form T1028.',
    '- Any designated contribution fails a condition in the repayment instructions, or exceeds the plan’s remaining balance.',
    'Answer no if you have no required or designated repayment.',
  ].join('\n'));
  expect(QUESTIONS.rrspWithdrawals.ask).toBe('Did you have any RRSP income or T4RSP slip you have not entered here? Leave out HBP and LLP repayment shortfalls entered separately. Answer yes if you are unsure.');
});

describe('contributions before a withdrawal across year-end', () => {
  // Review example: June 2025 contribution of 1,000 to A pays the LLP minimum.
  // January 5, 2026 contribution of 5,000 to B precedes February 10 HBP withdrawal.
  // B is emptied: CRA withdrawal worksheet 5,000 - 0 = 5,000 not deductible.
  const example = () => ({ t4Slips: [slip()],
    rrsp: rrsp({ contributionsMar4ToDec31of2025: '1000.00', contributionsJan1ToMar2of2026: '5000.00' }),
    rrspRepayments: repayments({ llpRequired: '1000.00', llpDesignated: '1000.00' }),
  });
  test('the affected receipt gives a reason and no erroneous refund', () => {
    expect(calculateReturn(entries({ ...example(), questions: answers({ rrspContributionsBeforeWithdrawal: true }) }), rateFiles))
      .toEqual({ status: 'unsupported', reasons: [{ code: 'RRSP_CONTRIBUTIONS_BEFORE_WITHDRAWAL', field: 'questions.rrspContributionsBeforeWithdrawal', cra: 'Schedule 7 Part A, lines 2 and 3', message: 'An HBP or LLP withdrawal may limit the deduction of contributions made shortly before it. Those contribution exclusions need checking before a 2025 estimate can be shown.' }] });
  });
  test('the question is mandatory even without a repayment entry', () => {
    const questions = answers();
    delete questions.rrspContributionsBeforeWithdrawal;
    expect(fields({ rrsp: rrsp(), questions })).toEqual(['questions.rrspContributionsBeforeWithdrawal']);
    expect(calculateReturn(entries({ rrsp: rrsp(), questions: answers({ rrspContributionsBeforeWithdrawal: true }) }), rateFiles).status).toBe('unsupported');
  });
  test('confirmed sufficient remaining value does not block an early 2026 withdrawal', () => {
    // Same receipts, but B retains at least 5,000 after withdrawal. CRA worksheet
    // exclusion is zero; existing arithmetic remains 5,000 deduction and 915.54 refund.
    const answer = estimate(example());
    expect(amount(answer.result, 'T1', '20800')).toBe(500000);
    expect(answer.outcome).toEqual({ kind: 'refund', amount: 91554 });
  });
});
