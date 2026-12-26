import { expect, test } from 'vitest';
import { business, claim, estimate, fees, gain, history, interest, losses, max, parcel, questions, rent, run, z } from './farm-land-helpers';

const secret = 'private-test-only';
const sale = (changes: object) => ({ farmLandSales: [{ ...parcel, ...changes }] });
const ask = (changes: object) => ({ capitalGainsDeduction: { ...claim, ...changes } });
const old = (changes: object) => ask({ history: { ...history, ...changes } });
function invalid(fields: object, field?: string) {
  const a = run(fields);
  expect(a.status).toBe('invalid');
  if (a.status !== 'invalid') return;
  if (field) expect(a.problems.map(p => p.field)).toContain(field);
  expect(JSON.stringify(a)).not.toMatch(/private-test-only|90071992547409|625000\.01|2000\.01|50000\.01/);
  expect(a).not.toHaveProperty('result');
}
function stop(fields: object, field: string, code: string) {
  const a = run(fields);
  expect(a).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ field, code, message: expect.any(String), cra: expect.any(String) })] });
  expect(JSON.stringify(a)).not.toMatch(/151000|private-test-only|50000\.01/);
}
const row = 'farmLandSales[0].';
const key = 'capitalGainsDeduction.';
const past = key + 'history.';

test('missing, malformed and unknown entries name only known fields', () => {
  for (const raw of [secret, false, 0, null, {}]) invalid({ farmLandSales: raw }, 'farmLandSales');
  for (const raw of [Array(1), [secret], [null], [[]], [undefined]]) invalid({ farmLandSales: raw }, 'farmLandSales[0]');
  for (const raw of [secret, [], false, 1]) {
    invalid({ capitalGainsDeduction: raw }, 'capitalGainsDeduction');
    invalid(ask({ history: raw }), key + 'history');
  }
  for (const name of Object.keys(parcel)) {
    for (const bad of [undefined, null, secret]) invalid(sale({ [name]: bad }), row + name);
  }
  for (const name of Object.keys(claim)) {
    for (const bad of [undefined, secret]) invalid(ask({ [name]: bad }), key + name);
  }
  for (const name of Object.keys(history)) {
    for (const bad of [undefined, secret, '-0.01', '1.001', 1]) invalid(old({ [name]: bad }), past + name);
  }
  for (const name of ['investmentExpenses', 'businessInvestmentLosses', 'loss1985', 'netCapitalLosses', 'deductions']) invalid(old({ [name]: null }), past + name);
  for (const bad of ['-0.01', '1.001', 100, '90071992547409.92']) {
    for (const name of ['proceeds', 'adjustedCostBase', 'outlaysAndExpenses']) invalid(sale({ [name]: bad }), row + name);
    invalid(ask({ claimed: bad }), key + 'claimed');
  }
  invalid(sale({ [secret]: secret }), 'farmLandSales[0]');
  invalid(ask({ [secret]: secret }), 'capitalGainsDeduction');
  invalid(old({ [secret]: secret }), key + 'history');
  invalid(ask({ refundInterestRepaid: z }), 'capitalGainsDeduction');
});

test('the year belongs to this owner, and only the year before 1972 needs the special calculation', () => {
  for (const yearAcquired of [2026, 2000.5, '2000', 999]) invalid(sale({ yearAcquired }), row + 'yearAcquired');
  invalid({ ...sale({ yearAcquired: 1980 }), birthYear: 1981 }, row + 'yearAcquired');
  stop(sale({ yearAcquired: 1971 }), row + 'yearAcquired', 'FARM_LAND_EARLY');
  for (const yearAcquired of [1972, 1986, 1987, 1988, 2025]) {
    const a = estimate(sale({ yearAcquired }));
    expect(a.amount('25400')).toBe(5000000);
    expect(a.codes.includes('FARM_LAND_PURCHASE')).toBe(yearAcquired === 2025);
  }
});

test('unsupported parcels, transfers, unknown history and special slips give reasons without numbers', () => {
  stop({ ...sale({ use: 'unsure' }), capitalGainsDeduction: null }, row + 'use', 'FARM_LAND_USE');
  stop(sale({ meetsConditions: false }), row + 'meetsConditions', 'FARM_LAND_CONDITIONS');
  stop(sale({ qualified: 'unsure' }), row + 'qualified', 'FARM_LAND_QUALIFICATION');
  expect(run(sale({ qualified: 'unsure' }))).toMatchObject({ reasons: [{ message: 'Check who owned and farmed the land and when in Guide T4002, Chapter 6. To see an estimate without the deduction, choose No. Your tax may be lower if the land qualifies. Check with the CRA before you file.' }] });
  stop(ask({ history: 'unsure' }), key + 'history', 'FARM_LAND_HISTORY');
  stop(ask({ meetsConditions: false }), key + 'meetsConditions', 'FARM_LAND_DEDUCTION');
  stop({ questions: { ...questions, capitalGainsDeduction: true }, capitalGainsDeduction: null }, 'questions.capitalGainsDeduction', 'CAPITAL_GAINS_DEDUCTION');
  stop({ questions: { ...questions, capitalGains: true } }, 'questions.capitalGains', 'CAPITAL_GAINS');
  for (const box of ['30', '55', '57']) stop({ t3Slips: [{ ['box' + box]: '1.00', hasOtherBoxesOrCodes: false }] },
    't3Slips[0].box' + box, 'T3_BOX_' + box);
});

test('a positive choice must have a net qualified gain, and the earlier deduction must agree with T1436', () => {
  invalid({ capitalGainsDeduction: null }, 'capitalGainsDeduction');
  invalid({ farmLandSales: [], ...ask({ claimed: '1.00' }) }, key + 'claimed');
  invalid(sale({ qualified: 'no' }), key + 'claimed');
  for (const proceeds of ['51000.00', '50999.99']) {
    invalid({ ...sale({ proceeds }), ...ask({ claimed: '0.01' }) }, key + 'claimed');
    expect(estimate({ ...sale({ proceeds }), capitalGainsDeduction: null }).lines('T657')).toEqual([]);
  }
  invalid({ ...business('3.00', '2.01'), ...old({ deductions: '1.00', gains2001: '1.00' }) }, key + 'history');
  invalid(business('3.00', '2.00'), key + 'history');
  // T1436 reduction $2, 21700 = 50 cents. 11000 unaffected, row 19900 = 49999.
  expect(estimate({ ...business('3.00', '2.00'), ...old({ deductions: '1.00', gains2001: '1.00' }) }).amount('25400')).toBe(4999850);
});

test('1985 loss, earlier deductions and exact current claim have cent boundaries', () => {
  // No earlier gains, so an old loss reduces the $50000 limit dollar for dollar.
  expect(estimate(old({ loss1985: '2000.00' })).amount('25400')).toBe(4800000);
  invalid(old({ loss1985: '2000.01' }), past + 'loss1985');
  invalid(old({ deductions: '625000.01' }), past + 'deductions');
  const full = old({ deductions: '625000.00', gains2002To2024: '625000.00' });
  expect(estimate(full).amount('Q', 'T657', 'Chart 2025 Part 2')).toBe(0);
  expect(estimate(full).lines('T1')).not.toContain('25400');
  expect(estimate(old({ deductions: '624999.99', gains2002To2024: '625000.00' })).amount('25400')).toBe(1);
  expect(estimate(ask({ claimed: '50000.00' })).amount('25400')).toBe(5000000);
  invalid(ask({ claimed: '50000.01' }), key + 'claimed');
  invalid({ ...gain('1250000.01'), ...ask({ claimed: '625000.01' }) }, key + 'claimed');
  // Schedule 3 rounds 0.005 once, yielding one cent on K and Q.
  expect(estimate(gain('0.01')).amount('25400')).toBe(1);
});

test('missing earlier income or gains can never increase the limit', () => {
  // 50000 + 8000 earlier gains - (15000 - 5000) = 48000. Each missing
  // $1000 gain reduces that by $1000, and missing income by $5000.
  const gains = Object.keys(history).filter(k => k.startsWith('gains'));
  const known = { investmentExpenses: '15000.00', investmentIncome: '5000.00', ...Object.fromEntries(gains.map(k => [k, '1000.00'])) };
  expect(estimate(old(known)).amount('25400')).toBe(4800000);
  for (let n = 0; n <= gains.length; n++) {
    for (const income of [true, false]) {
      const h = { ...known, ...Object.fromEntries(gains.slice(0, n).map(k => [k, null])), investmentIncome: income ? '5000.00' : null };
      const a = estimate(old(h));
      expect(a.amount('25400')).toBe(4800000 - 100000 * n - (income ? 0 : 500000));
      expect(a.codes.includes('FARM_LAND_HISTORY_ROOM')).toBe(!income || n > 0);
      expect(a.lines('T936', 'Part 3').includes('20')).toBe(income);
      for (let i = 0; i < 7; i++) expect(a.lines('T657', 'Step 2').includes(String(i + 1))).toBe(i >= n);
    }
  }
  // No prior expenses or deductions. Current CNIL $100. Positive earlier income can only help.
  expect(estimate(fees('100.00')).amount('25400')).toBe(4990000);
  expect(estimate({ ...fees('100.00'), ...old({ investmentIncome: '100.00' }) }).amount('25400')).toBe(5000000);
  // Known gains and no investment expenses. Missing income cannot offset an earlier loss.
  const noExpenses = estimate(old({ investmentIncome: null, loss1985: '1.00' }));
  expect(noExpenses.codes).not.toContain('FARM_LAND_HISTORY_ROOM');
  for (const investmentExpenses of ['50000.00', '50000.01']) {
    const a = estimate(old({ investmentExpenses, investmentIncome: null }));
    expect(a.amount('19', 'T657', 'Step 2')).toBe(0);
    expect(a.lines('T657', 'Chart 2025 Part 2')).toEqual([]);
    expect(a.codes).toContain('FARM_LAND_HISTORY_ROOM');
    expect(a.lines('T1')).not.toContain('25400');
  }
});

test('T1A B includes 25400 and 25300 but excludes 25200', () => {
  // Prior investment income covers the $1000 rental loss in T936. T1A net = 49000.
  // With 10000 on 25300, 39000 uses all net income. The next cent creates a carry.
  const fields = { ...losses('10000.00'), ...rent('100.00', '1100.00') };
  const chosen = (claimed: string) => ({ ...fields, ...ask({ claimed, history: { ...history, investmentIncome: '1000.00' } }) });
  stop(chosen('39000.01'), key + 'claimed', 'FARM_LAND_LOSS_CARRY');
  expect(estimate(chosen('39000.00')).amount('26000')).toBe(0);
  const a = estimate({ ...chosen('39000.00'), nonCapitalLosses: { available: '1.00', claimed: '1.00', meetsConditions: true } });
  expect(a.codes).toContain('FARM_LAND_EXCESS');
  expect(a.codes).toContain('FARM_LAND_LOSSES');
  expect(a.codes).toContain('FARM_LAND_CREDIT'); // 12700 - 25300 leaves 40000, claim 39000
});

const pensionSale = {
  ...gain('100.00'),
  foreignPensions: [{ country: 'USA', kind: 'socialSecurity', amount: '100.00', longTerm: false, meetsConditions: true }],
};

test('T936 excludes a regular foreign pension while T1 deducts both the farm gain and treaty exemption', () => {
  // Schedule 3: $100 × 50% = $50. T936 pp. 1–2: no investment income from the pension.
  // $10 of interest expense leaves C = $10, so T657 Step 2 limits Q to $40.
  // T1: 100 + 50 − 10 = 140. Line 25600: 15% × 100 = 15. 26000 = 140 − (40 + 15) = 85.
  const a = estimate({ ...pensionSale, ...fees('10.00') });
  expect(a.notes.find(n => n.code === 'FARM_LAND_FORMS')?.message).toBe(
    'Complete Form T657 for a deduction. Check Form T936 even without a claim if you had investment income or expenses. Check line 11 and page 2 for other property income, including certain annuity payments. It may increase your limit. Keep regular foreign pensions off Form T936, even if taxable. Keep a copy and attach the required forms to a paper return.');
  expect(a.lines('T936', 'Part 2')).toEqual(['13', 'B']);
  expect(a.amount('B', 'T936', 'Part 2')).toBe(0);
  expect(a.amount('C', 'T936', 'Part 3')).toBe(1000);
  expect(['11500', '12700', '23600', '25400', '25600', '25700', '26000'].map(id => a.amount(id)))
    .toEqual([10000, 5000, 14000, 4000, 1500, 5500, 8500]);
});

test('T1A Part 2 counts both 25400 and treaty relief on 25600 at the rental loss boundary', () => {
  // Earlier investment income covers either loss on T936, so T657 allows $50.
  // A = $100 pension + $50 taxable gain. B = $85 rental loss + $50 + $15 treaty exemption.
  // E = 0, F = $150. G is zero at $85 and one cent at $85.01.
  const fields = { ...pensionSale, ...old({ investmentIncome: '100.00' }) };
  const a = estimate({ ...fields, ...rent(z, '85.00') });
  expect(['23600', '25400', '25600', '25700', '26000'].map(id => a.amount(id))).toEqual([6500, 5000, 1500, 6500, 0]);
  expect(a.codes).not.toContain('FARM_LAND_EXCESS');
  stop({ ...fields, ...rent(z, '85.01') }, key + 'claimed', 'FARM_LAND_LOSS_CARRY');
  // At $135.01 even dropping 25400 leaves $135.01 + $15 > $150. Keep the rental stop.
  stop({ ...fields, ...rent(z, '135.01') }, 'rentalIncome', 'RENTAL_LOSS_CARRY');
});

test('the combined deductions trigger excess notes and the 25700 size check', () => {
  // With $85.01 on 22100 instead of a rental loss, net income is $64.99.
  // Both deductions together exceed it by one cent. No rental or business loss requires a stop.
  const a = estimate({ ...pensionSale, ...old({ investmentIncome: '100.00' }), ...fees('85.01') });
  expect(a.amount('23600')).toBe(6499);
  expect(a.amount('25700')).toBe(6500);
  expect(a.checklist.map(n => n.code)).toEqual(expect.arrayContaining(['FARM_LAND_EXCESS', 'TREATY_PENSION_LOSS']));
  // 25200 + 25400 + 25600 = maximum safe cents − $65 + $50 + $15. One more cent fails.
  const withLoss = (claimed: string) => ({ ...pensionSale, nonCapitalLosses: { available: claimed, claimed, meetsConditions: true } });
  expect(estimate(withLoss('90071992547344.91')).amount('25700')).toBe(Number.MAX_SAFE_INTEGER);
  invalid(withLoss('90071992547344.92'), 'foreignPensions');
});

test('unsafe individual amounts and combined totals are field problems', () => {
  invalid(sale({ proceeds: z, adjustedCostBase: max, outlaysAndExpenses: '0.01' }), 'farmLandSales[0]');
  invalid({ farmLandSales: [parcel, { ...parcel, proceeds: max }] }, 'farmLandSales');
  invalid({ farmLandSales: [parcel, { ...parcel, qualified: 'no', proceeds: max, adjustedCostBase: max }] }, 'farmLandSales');
  invalid({ ...interest(max) });
  invalid({ ...rent('1.00'), farmLandSales: [{ ...parcel, use: 'rental' },
    { ...parcel, use: 'rental', qualified: 'no', proceeds: max, adjustedCostBase: max }] }, 'farmLandSales');
  invalid({ ...fees('0.01'), ...old({ investmentExpenses: max }) }, 'capitalGainsDeduction');
  invalid({ ...interest('0.01'), ...old({ investmentIncome: max }) }, 'capitalGainsDeduction');
  invalid(old({ gains2002To2024: max }), 'capitalGainsDeduction');
  invalid(old({ gains1995: max }), 'capitalGainsDeduction');
  invalid(old({ netCapitalLosses: max, loss1985: '0.01' }), 'capitalGainsDeduction');
  invalid({ nonCapitalLosses: { available: max, claimed: max, meetsConditions: true } }, 'capitalGainsDeduction');
});
