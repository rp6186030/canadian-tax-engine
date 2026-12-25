// T1163 and T1175 E (25), AGR-1 (25) and RC4060. Invented entries.
import { expect, test } from 'vitest';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { agriInvestQuestion } from '../../engine/input/sections/agriInvest';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt, type FormId } from '../../engine/result';
import { calculateReturn } from '../../engine/return';
import { rates } from './federal/helpers';

const files = { federal: rates, saskatchewan: parseRateFile(saskatchewan) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
type Fields = Record<string, unknown>;
const z = '0.00';
const max = '90071992547409.91';
const run = (farming: unknown, extra: Fields = {}) => calculateReturn({ ...NO_ENTRIES, taxYear: 2025,
  birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, questions, farming, ...extra }, files);
function estimate(farming: unknown, extra?: Fields) {
  const answer = run(farming, extra);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const amount = (line: string, form: FormId = 'T1', part?: string) =>
    moneyAt(answer.result, part ? { form, line, part } : { form, line });
  return { ...answer, amount };
}

test('AGR-1 box 18, including an old account without a farm', () => {
  expect(agriInvestQuestion).toBe(`How much taxable money did you take out of AgriInvest Fund 2 in 2025?
- Use box 18 of your AGR-1 slip. If you have no slip, check the taxable withdrawals on your annual statement. Count each amount once.
- Include government contributions and interest withdrawn, even from an old account. Leave out your own deposits from Fund 1.
- Enter cents. Leave this off the farm and interest lines. Say none if you took nothing out of Fund 2.
- If a box 18 is negative, enter that amount separately with a minus sign. If unsure, ask the CRA before continuing.`);
  const withFund = (fund2: unknown) => run(null, { agriInvest: { fund2 } });
  expect(withFund(z)).toEqual(run(null));
  for (const bad of [null, undefined, 1, 'private-text']) {
    const answer = withFund(bad);
    expect(answer).toMatchObject({ status: 'invalid', problems: [{ field: 'agriInvest.fund2' }] });
    expect(JSON.stringify(answer)).not.toContain('private-text');
  }
  expect(withFund('-0.01')).toMatchObject({ status: 'unsupported', reasons: [{ code: 'AGRI_INVEST_NEGATIVE',
    field: 'agriInvest.fund2', cra: 'AGR-1 box 18 and T1 line 23200',
    message: 'A negative amount in AGR-1 box 18 goes on line 23200. BrightTax cannot calculate that deduction. Check the slip instructions before filing.' }] });
  // AGR-1 p. 2 sends the full positive amount to other income, with cents.
  const a = estimate(null, { agriInvest: { fund2: '123.45' } });
  expect(a.result.lines).toContainEqual({ ref: { form: 'T1', line: '13000' }, label: 'Other income (specify):',
    value: { kind: 'money', amount: 12345 }, working: 'Sum of slips: $123.45', basis: [{ kind: 'input', name: 'agriInvest.fund2' }] });
  expect(a.amount('15000')).toBe(12345);
  expect(run(null, { agriInvest: { fund2: max }, t4aSlips: [{ box028: '0.01', hasOtherBoxes: false }] }))
    .toMatchObject({ status: 'invalid', problems: [{ field: 'agriInvest.fund2' }] });
});

const farm = (value = '5000.00', changes: Fields = {}) => ({ agriPrograms: true, method: 'cash',
  income: { 9950: value }, expenses: {}, inventory: null, homeOffice: null, meetsConditions: true, ...changes });
const plain = (value: string, changes: Fields = {}) => ({ ...farm(), agriPrograms: false, income: { 9371: value }, ...changes });
const home = { heat: z, electricity: z, insurance: z, maintenance: z, mortgageInterest: z, propertyTaxes: z, other: z, carriedForward: z };
const stock = (purchasedValue = z, fairMarketValue = purchasedValue, optional = z) => ({ purchasedValue, fairMarketValue, optional });
const interest = (noSlip: string) => ({ otherInterest: { noSlip, creditedNotReceived: z, onTaxRefund: z } });
const form = 'T1163';
const office = 'T1175';
const blank = '. Any other line in this total is blank';
const row = (line: string, label: string, amount: number, working: string, sources: string[], sheet = form) => ({
  ref: { form: sheet, line }, label, value: { kind: 'money', amount }, working,
  basis: sources.map(s => s.startsWith('@') ? { kind: 'input', name: s.slice(1) }
    : { kind: 'line', ref: { form: s.startsWith('#') ? office : form, line: s.replace(/^#/, '') } }),
});
const entry = (line: string, label: string, amount: number, path: string, sheet = form) =>
  row(line, label, amount, 'Entered on Form ' + sheet, ['@farming.' + path], sheet);
const lines = (a: ReturnType<typeof estimate>, sheet = form) => a.result.lines.filter(l => l.ref.form === sheet);
const note = (a: ReturnType<typeof estimate>, code: string) => a.checklist.find(n => n.code === code);

test('T1163 pp. 3–5, T1175 p. 1. Check the home costs before the inventory adjustment and after it', () => {
  // 10 + 2 - (3 + 2 + 1 + 10) = -4 before carry-in. MIA = min(4, 6).
  // A = -4 - 5. B = 1 + 4. C = -4. Add back min(15, 4), carry 4.
  const costs = { ...home, heat: '10.00', carriedForward: '5.00' };
  const inventory = stock('6.00', '8.00', '1.00');
  const a = estimate(farm(z, { income: { 9950: '10.00', 9544: '2.00' }, expenses: { 9960: '3.00', 9661: '2.00', 9896: '1.00' },
    homeOffice: costs, inventory }));
  expect(lines(a, office)).toEqual([
    entry('1', 'Heat', 1000, 'homeOffice.heat', office),
    row('9', 'Subtotal: Add amounts 1 to 8', 1000, 'Line 1' + blank, ['#1'], office),
    entry('10', 'Business-use-of-home expenses carryforward claimed on line 9940 of Form T1163, T1164, T1273, or T1274',
      500, 'homeOffice.carriedForward', office),
    row('Total', 'Total: Add amounts 9 and 10', 1500, '$10.00 + $5.00' + blank, ['#9', '#10'], office),
  ]);
  expect(lines(a)).toEqual([
    entry('9950', 'Total A: Total of commodity sales and program payments', 1000, 'income.9950'),
    entry('9544', 'Business risk management (BRM) and disaster assistance program payments', 200, 'income.9544'),
    row('Total B', 'Total B: Total of other farming income', 200, 'Line 9544' + blank, ['9544']),
    row('9959', 'Gross farming income', 1200, '$10.00 + $2.00' + blank, ['9950', 'Total B']),
    entry('9960', 'Total C: Total of commodity purchases and repayment of program benefits', 300, 'expenses.9960'),
    entry('9661', 'Containers and twine', 200, 'expenses.9661'),
    row('Total D', 'Total D: Total of allowable expenses', 200, 'Line 9661' + blank, ['9661']),
    row('9896', 'Other (specify):', 1100, 'Current home expenses from T1175 line 9 plus the other amount entered', ['@farming.expenses.9896', '#9']),
    row('Total E', 'Total E: Total of non-allowable expenses', 1100, 'Line 9896' + blank, ['9896']),
    row('9968', 'Total expenses', 1600, '$3.00 + $2.00 + $11.00' + blank, ['9960', 'Total D', 'Total E']),
    row('9969', 'Net income (loss) before adjustments', -400, '$12.00 minus $16.00', ['9959', '9968']),
    row('9940', 'Other deductions', 500, 'Form T1175, line 10', ['#10']),
    row('A', 'Subtotal: Line 9969 minus line 9940', -900, '-$4.00 minus $5.00', ['9969', '9940']),
    row('9941', 'Optional inventory adjustment – current year (if applicable)', 100,
      'Chosen amount, up to $8.00 minus $4.00 mandatory adjustment',
      ['@farming.inventory.optional', '@farming.inventory.fairMarketValue', '9969', '@farming.inventory.purchasedValue', '@farming.method']),
    row('9942', 'Mandatory inventory adjustment – current year (if applicable)', 400,
      'Lesser of the loss of $4.00 and purchased inventory of $6.00', ['9969', '@farming.inventory.purchasedValue', '@farming.method']),
    row('B', 'Subtotal: Line 9941 plus line 9942', 500, '$1.00 + $4.00' + blank, ['9941', '9942']),
    row('C', 'Subtotal: Amount A plus amount B', -400, '-$9.00 + $5.00' + blank, ['A', 'B']),
    row('9944', 'Net income (loss) after adjustments', -400, 'Sole owner. Use amount C', ['C', '@farming.meetsConditions']),
    row('9934', 'Adjustment to business-use-of-home expenses', 400,
      'Lesser of home expenses of $15.00 and the loss of $4.00 on line 9944', ['#Total', '9944']),
    row('9946', 'Net farming income (loss)', 0, '-$4.00 + $4.00' + blank, ['9944', '9934']),
  ]);
  expect(lines(a, 'T1').filter(l => ['14099', '14100'].includes(l.ref.line))).toEqual([
    row('14099', 'Farming income Gross', 1200, 'Form T1163, line 9959', ['9959'], 'T1'),
    row('14100', 'Farming income Net', 0, 'Form T1163, line 9946', ['9946'], 'T1'),
  ]);
  expect(note(a, 'BUSINESS_HOME_CARRYFORWARD')).toEqual({ code: 'BUSINESS_HOME_CARRYFORWARD', field: 'farming.homeOffice',
    cra: 'T1163 line 9934', message: 'Keep a record of $4.00 in unused business-use-of-home expenses. You can carry them forward for this business if your workspace still qualifies.' });
  expect(note(a, 'FARM_INVENTORY')?.cra).toBe('T1163 lines 9941 and 9942');
  // On T2042, inventory comes first. The profit of 6 plus 1 optional leaves 15 - 7 = 8 to carry.
  const b = estimate(plain('12.00', { expenses: { 9664: '3.00', 9661: '2.00', 9790: '1.00' },
    homeOffice: { ...costs, personalPart: z }, inventory }));
  expect([b.amount('9899', 'T2042'), b.amount('4C', 'T2042'), b.amount('7O', 'T2042'), b.amount('14100')]).toEqual([600, 700, 800, 0]);
});

test('RC4060 p. 27 grain ticket and p. 32 crop insurance. The program deadlines leave the tax dates alone', () => {
  // Grain 7,000 + insurance 6,000. Line 575 is 1,500 + 300 within 9960. Deduct premiums 2,000 once.
  const a = estimate(farm('13000.00', { expenses: { 9960: '1800.00', 9665: '2000.00' } }));
  expect([a.amount('14099'), a.amount('14100')]).toEqual([1300000, 920000]);
  expect(note(a, 'AGRI_PROGRAMS')?.message).toBe('Complete the program sections of T1163. For AgriStability, also send the supplemental form to your provincial administration. BrightTax does not calculate benefits, deposits or fees. Send the forms by June 30, 2026 to avoid a penalty. The final deadline with a penalty is September 30, 2026. These dates do not extend the tax deadlines.');
  expect(note(a, 'BUSINESS_DEADLINES')?.message).toBe('File your 2025 return by June 15, 2026. Pay any balance by April 30, 2026.');
  expect(note(estimate(plain('9200.00')), 'AGRI_PROGRAMS')).toBeUndefined();
});

test('T1 and Schedule 8 match T2042, box 18 never adds to CPP or working income', () => {
  // 5,000 less 500. CPP is (4,500 - 3,500) x 11.9%. 69.50 deduction, 49.50 base credit.
  const f = farm('5000.00', { expenses: { 9811: '500.00' } });
  const a = estimate(f);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 11900 });
  const old = estimate(plain('5000.00', { expenses: { 9811: '500.00' } }));
  for (const id of ['T1', 'SK428', 'S8']) expect(lines(a, id).map(r => r.value)).toEqual(lines(old, id).map(r => r.value));
  // $0.01 Fund 2 adds only to 13000. CWB 27% of 1,500 plus medical 25% of (1,000 - 132.92) less CPP.
  const b = estimate(f, { agriInvest: { fund2: '0.01' },
    canadaWorkersBenefit: { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true, advancedBasic: z, advancedDisability: z },
    medicalExpenses: { expenses: '1000.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false } });
  expect([b.amount('13000'), b.amount('14100'), b.amount('3', 'Schedule 6'), b.amount('23600'), b.amount('45300'), b.amount('45200')])
    .toEqual([1, 450000, 450000, 443051, 40500, 21677]);
  expect(b.outcome).toEqual({ kind: 'refund', amount: 50277 });
});

test.each([
  ['362707.25', '367137.76', 117293], ['362707.35', '367137.86', 117294], ['362707.37', '367137.88', 117295],
] as const)('T691 Part 5 line 11 with interest %s and Fund 2', (noSlip, interestExpenses, gross) => {
  // 4500 + interest + 0.01 - CPP 69.50 - 22100 = 0. T691 97 = ((22100 + 69.50)/2 - 177882) x .205.
  // Row 98 = half of round(16178.50 x .145). No regular tax. Stop when 97 exceeds 98 by a cent.
  const extra = { ...interest(noSlip), agriInvest: { fund2: '0.01' },
    investmentExpenses: { carryingCharges: z, interestExpenses, otherExpenses: z, meetsConditions: true } };
  const f = farm('4500.00');
  if (gross > 117294) {
    const answer = run(f, extra);
    expect(answer).toMatchObject({ status: 'unsupported', reasons: [{ code: 'MINIMUM_TAX_OWED' }] });
    expect(answer).not.toHaveProperty('outcome');
    expect(answer).not.toHaveProperty('result');
    return;
  }
  const a = estimate(f, extra);
  const draft = createDraft(2025);
  draft.lines.push(...a.result.lines);
  expect(checkMinimumTax(draft, rates, false).part1).toMatchObject({ 1: 0, 8: 0, 11: 0, 57: 6950, 58: 0, 97: gross, 98: 117294, 103: 0 });
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 11900 });
});
