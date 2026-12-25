// T1163 and T1175 E (25), AGR-1 (25) and RC4060. Invented entries.
import { expect, test } from 'vitest';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { expenseKeys } from '../../engine/input/sections/rentalIncome';
import { costKeys } from '../../engine/input/sections/selfEmployment';
import { checkInput } from '../../engine/input/check-input';
import { agriHelp } from '../../engine/input/sections/agriPrograms';
import { farmingConditionsQuestion } from '../../engine/input/sections/farming';
import { businessVehicleConditionsQuestion } from '../../engine/input/sections/businessVehicle';
import { businessCcaConditionsQuestion } from '../../engine/input/sections/businessCca';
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
const entries = (farming: unknown, extra: Fields = {}) => ({ ...NO_ENTRIES, taxYear: 2025,
  birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, questions, farming, ...extra });
const run = (farming: unknown, extra?: Fields) => calculateReturn(entries(farming, extra), files);
function estimate(farming: unknown, extra?: Fields) {
  const answer = run(farming, extra);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const amount = (line: string, form: FormId = 'T1', part?: string) =>
    moneyAt(answer.result, part ? { form, line, part } : { form, line });
  return { ...answer, amount };
}

test('AGR-1 box 18, including an old account without a farm', () => {
  expect(agriInvestQuestion).toBe(`How much taxable money did you take out of AgriInvest Fund 2 in 2025?
- Add the positive amounts from box 18 of your AGR-1 slips. For withdrawals without a slip, check the taxable amount on your annual statement. Count each amount once.
- Include government contributions and interest withdrawn, even from an old account. Leave out your own deposits from Fund 1.
- Enter cents. Leave this off the farm and interest lines. Say none if you took nothing out of Fund 2.
- If any box 18 is negative, enter just that amount with a minus sign. Do not subtract it from positive amounts. If unsure, ask the CRA before continuing.`);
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
  expect(note(a, 'AGRI_PROGRAMS')?.message).toBe('Complete the program sections of T1163. For AgriStability, also send the supplemental form to your provincial administration. BrightTax does not calculate benefits, deposits or fees. Send the forms by June 30, 2026 to avoid a penalty. The final deadline with a penalty is September 30, 2026. To qualify for benefits, also file your 2025 return showing the farm by the final deadline. These dates do not extend the tax deadlines.');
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

// T1163 pp. 3 and 4, in print order. The engine adds lines 9819, 9829 and 9936 separately.
const incomeB = [
  ['9540', 'Other program payments'],
  ['9544', 'Business risk management (BRM) and disaster assistance program payments'],
  ['9574', 'Resales, rebates, GST/HST for allowable expenses'],
  ['9575', 'Resales, rebates, GST/HST for non-allowable expenses, and recapture of capital cost allowance (CCA)'],
  ['9601', 'Agricultural contract work'],
  ['9605', 'Patronage dividends'],
  ['9607', 'Interest'],
  ['9610', 'Gravel'],
  ['9611', 'Trucking (farm-related only)'],
  ['9612', 'Resales of commodities purchased'],
  ['9613', 'Leases (gas, oil well, surface, etc.)'],
  ['9614', 'Machine rentals'],
  ['9600', 'Other (specify):'],
] as const;
const expensesD = [
  ['9661', 'Containers and twine'],
  ['9662', 'Fertilizers and soil supplements'],
  ['9663', 'Pesticides and chemical treatments'],
  ['9665', 'Insurance premiums (crop or production)'],
  ['9713', 'Veterinary fees, medicine, and breeding fees'],
  ['9714', 'Minerals and salts'],
  ['9764', 'Machinery (gasoline, diesel fuel, oil)'],
  ['9799', 'Electricity'],
  ['9801', 'Freight and shipping'],
  ['9802', 'Heating fuel'],
  ['9815', 'Arm\'s length salaries'],
  ['9822', 'Storage/drying'],
  ['9836', 'Commissions and levies'],
  ['9953', 'Private insurance premiums for allowable commodities'],
] as const;
const expensesE = [
  ['9760', 'Machinery (repairs, licences, insurance)'],
  ['9765', 'Machinery lease/rental'],
  ['9792', 'Advertising and promotion costs'],
  ['9795', 'Building and fence repairs'],
  ['9796', 'Land clearing and draining'],
  ['9798', 'Agricultural contract work'],
  ['9804', 'Other insurance premiums'],
  ['9805', 'Interest (real estate, mortgage, other)'],
  ['9807', 'Memberships/subscription fees'],
  ['9808', 'Office expenses'],
  ['9809', 'Legal and accounting fees'],
  ['9810', 'Property taxes'],
  ['9811', 'Rent (land, buildings, pastures)'],
  ['9816', 'Non-arm\'s length salaries'],
  ['9820', 'Small tools'],
  ['9821', 'Soil testing'],
  ['9823', 'Licences/permits'],
  ['9824', 'Telephone'],
  ['9825', 'Quota rental (tobacco, dairy)'],
  ['9826', 'Gravel'],
  ['9827', 'Purchases of commodities resold'],
  ['9937', 'Mandatory inventory adjustments – prior year'],
  ['9938', 'Optional inventory adjustments – prior year'],
  ['9896', 'Other (specify):'],
] as const;

type Codes = readonly (readonly [string, string])[];
const values = (rows: Codes, value: string) => Object.fromEntries(rows.map(([code]) => [code, value]));
const all = farm(z, { income: { 9950: '500.50', ...values(incomeB, '1.49') },
  expenses: { 9960: '1.51', ...values(expensesD, '1.50'), ...values(expensesE, '3.49') } });

test('T1163 rounds each entry, including the list totals, without mixing the program categories', () => {
  // 501 + 13 × 1 - (2 + 14 × 2 + 24 × 3) = 412. Both D and E reduce taxable income.
  const a = estimate(all);
  const check = (items: Codes, dollars: number, line: string, label: string, group: string) => {
    const codes = items.map(([code]) => code);
    expect(lines(a).filter(r => codes.includes(r.ref.line) || line === r.ref.line)).toEqual([
      ...items.map(([code, name]) => entry(code, name, dollars * 100, group + '.' + code)),
      row(line, label, dollars * 100 * items.length, items.map(() => '$' + dollars + '.00').join(' + ') + blank, codes),
    ]);
  };
  check(incomeB, 1, 'Total B', 'Total B: Total of other farming income', 'income');
  check(expensesD, 2, 'Total D', 'Total D: Total of allowable expenses', 'expenses');
  check(expensesE, 3, 'Total E', 'Total E: Total of non-allowable expenses', 'expenses');
  expect([a.amount('14099'), a.amount('9968', form), a.amount('14100')]).toEqual([51400, 10200, 41200]);
});

test('A missing list is blank, and there are no inferred codes, adjustments or carryforwards', () => {
  const a = estimate(farm(z, { income: { 9544: '1.50', 9607: z, 9600: null }, expenses: { 9795: '0.49' } }));
  // $1.50 rounds up, $0.49 down. No other income or expenses.
  expect(lines(a).map(r => r.ref.line)).toEqual(['9950', '9544', 'Total B', '9959', '9960', 'Total D', 'Total E', '9968',
    '9969', 'A', 'B', 'C', '9944', '9946']);
  const empty = 'No amounts entered for this total';
  expect(lines(a)).toEqual(expect.arrayContaining([
    row('9950', 'Total A: Total of commodity sales and program payments', 0, empty, ['@farming.income']),
    row('9960', 'Total C: Total of commodity purchases and repayment of program benefits', 0, empty, ['@farming.expenses']),
    row('Total D', 'Total D: Total of allowable expenses', 0, empty, ['@farming.expenses']),
    row('Total E', 'Total E: Total of non-allowable expenses', 0, empty, ['@farming.expenses']),
    row('A', 'Subtotal: Line 9969 minus line 9940', 200, 'Line 9969. Line 9940 is blank', ['9969']),
    row('B', 'Subtotal: Line 9941 plus line 9942', 0, empty, ['@farming.inventory']),
    row('9946', 'Net farming income (loss)', 200, 'Line 9944' + blank, ['9944']),
  ]));
  expect(lines(a, office)).toEqual([]);
  expect(run(farm(z, { income: {}, meetsConditions: false }))).toEqual(run(null));
  const zero = farm(z, { income: values(incomeB, z), expenses: values([...expensesD, ...expensesE], z),
    inventory: stock(), homeOffice: home, meetsConditions: false });
  expect(run(zero, { agriInvest: { fund2: z } })).toEqual(run(null));
});

test('T1175 p. 1. Each farm share rounds before subtotal 9. No CCA, no personal share', () => {
  // Seven costs of $0.50 each make $7. Carry-in $0.49 rounds down. Income exactly covers home costs.
  const fields = ['heat', 'electricity', 'insurance', 'maintenance', 'mortgageInterest', 'propertyTaxes', 'other'];
  const costs = { ...Object.fromEntries(fields.map(k => [k, '0.50'])), carriedForward: '0.49' };
  const a = estimate(farm('7.00', { homeOffice: costs }));
  const labels = ['Heat', 'Electricity', 'Insurance', 'Maintenance', 'Mortgage interest', 'Property taxes', 'Other expenses (specify)'];
  expect(lines(a, office).slice(0, 7)).toEqual(fields.map((key, i) =>
    entry(String(i === 6 ? 8 : i + 1), labels[i]!, 100, 'homeOffice.' + key, office)));
  expect(lines(a)).toContainEqual(row('9896', 'Other (specify):', 700, 'Current home expenses from T1175 line 9', ['#9']));
  expect(a.amount('14100')).toBe(0);
  expect(note(a, 'BUSINESS_HOME_CARRYFORWARD')).toBeUndefined();
  // Carry-in alone does not make a 9969 loss. No purchased inventory question, carry the remaining $1.
  const b = estimate(farm('1.00', { homeOffice: { ...home, carriedForward: '2.00' } }));
  expect([b.amount('9', office), b.amount('9969', form), b.amount('9934', form), b.amount('14100')]).toEqual([0, 100, 100, 0]);
});

test('RC4060 pp. 25 and 56. Accrual Total A may be negative. Round signed halves away from zero', () => {
  for (const [value, amount] of [['-1.49', -100], ['-1.50', -200], ['-1.51', -200]] as const) {
    const a = estimate(farm(value, { method: 'accrual', lossType: 'main' }), interest('50.00'));
    expect([a.amount('14099'), a.amount('14100'), a.amount('15000')]).toEqual([amount, amount, 5000 + amount]);
    expect(lines(a, 'T1')).toContainEqual(row('14100', 'Farming income Net', amount,
      'Farming was your main source of income. Deduct the full loss on Form T1163, line 9946.', ['9946', '@farming.lossType'], 'T1'));
  }
  for (const changes of [{ inventory: stock('0.01') }, { expenses: { 9937: '0.01' } }, { expenses: { 9938: '0.01' } }]) {
    expect(run(farm('10.00', { method: 'accrual', ...changes }))).toMatchObject({ status: 'invalid', problems: [{ field: 'farming' }] });
  }
});

test('RC4060 pp. 56–57. Purchased stock, market value and optional adjustment', () => {
  // Loss = $10. Purchased value caps 9942 until it reaches $10. A specified animal may be worth less.
  const loss = (inventory: unknown) => farm(z, { expenses: { 9960: '10.00' }, inventory, lossType: 'main' });
  for (const [purchased, mia] of [['8.49', 800], ['8.50', 900], ['10.00', 1000], ['11.00', 1000]] as const) {
    const a = estimate(loss(stock(purchased, '6.00')), interest('40.00'));
    expect([a.amount('9942', form), a.amount('14100')]).toEqual([mia, mia - 1000]);
  }
  expect(run(loss(null))).toMatchObject({ status: 'invalid', problems: [{ field: 'farming.inventory',
    message: 'Line 9969 shows a loss. Enter the purchased stock you still held at year-end and the value of all farm stock. Enter zero if none.' }] });
  // FMV 12 less MIA 10 leaves 2.00. Even one cent above that is too much.
  for (const optional of ['1.99', '2.00']) expect(estimate(loss(stock('10.00', '12.00', optional))).amount('14100')).toBe(200);
  expect(run(loss(stock('10.00', '12.00', '2.01')))).toMatchObject({ status: 'invalid', problems: [{ field: 'farming.inventory.optional' }] });
});

test('T1A Part 4 P keeps the part above the section 31 deduction. Do not round the T1 again', () => {
  // First $2,500 plus half of the rest up to $17,500. At $32,500 the cap binds.
  for (const [loss, claimed] of [[2499, 249900], [2500, 250000], [2501, 250050], [32499, 1749950], [32500, 1750000], [32501, 1750000]] as const) {
    const a = estimate(farm(z, { expenses: { 9960: loss + '.00' }, inventory: stock(), lossType: 'restricted' }), interest('40000.00'));
    expect(a.amount('14100')).toBe(-claimed);
    if (loss > 2500) {
      expect(a.amount('P', 'T1A', 'Part 4')).toBe(loss * 100 - claimed);
      expect(note(a, 'RESTRICTED_FARM_LOSS')).toBeDefined();
    } else expect(lines(a, 'T1A')).toEqual([]);
  }
});

const checked = (f: unknown, extra?: Fields) => {
  const a = checkInput(entries(f, extra));
  if (a.status !== 'supported' || !a.input.farming || !('method' in a.input.farming)) throw new Error('Expected a farm');
  return { ...a.input, question: farmingConditionsQuestion(a.input.farming, a.input.t4aSlips) };
};
const fees = (box048: string) => ({ t4aSlips: [{ box048, hasOtherBoxes: false }] });

test('Explain both program lists, all AGR-1 amounts and the adjustments the owner must leave out', () => {
  // RC4060 pp. 25–27, 32–35, 40–44, 49, 56 and 100–106. AGR-1 p. 2.
  expect(agriHelp).toBe(`Use the 2025 lists on pages 100 to 106 of Guide RC4060. Check each code there. If unsure, ask your program office before continuing.
- List each commodity sale and each payment with a program code at its full amount. Leave out resales and payments on 9540 or 9544. Include crop insurance, even without an AGR-1. Round each entry to the nearest dollar and copy Total A to 9950.
- For Total C on 9960, include purchases such as seed, feed and livestock. Include costs after the point of sale on 575, such as freight and elevation after delivery. Count them only once. Round each entry before adding.
- If you were paid to feed other people's livestock, include that income in Total A under code 243, 246 or 576, not on 9601. Include custom feeding costs in Total C.
- Include listed program repayments in Total C under the program code. Check AGR-1 boxes 16 and 17 for insurance proceeds and repayments.
- Use 9544 for business risk and disaster payments, including AgriStability in AGR-1 box 14, interim payments and targeted advances. Use 9540 for other subsidies with no program code. Put repayments for either line, including negative box 14 amounts, on 9896 as positive costs.
- Leave AgriInvest withdrawals off this form. Enter Fund 2 separately. If box 15 has an amount, answer yes to the other income question and ask the CRA about the debt settlement.
- Both expense lists count for income tax. Include paid AgriStability fees and the administrative cost share on 9807. Use 9815 for unrelated employees and 9816 for related employees, including a spouse or common-law partner.
- Enter other lines in cents. BrightTax rounds them to whole dollars. Use separate sections for road vehicles, depreciation and home costs. Leave recapture out of 9575 and terminal losses and home costs out of 9896. BrightTax adds them.`);
});

test('RC4060 chapter 3. Only ask about the entries present. A cash farm with all categories and an accrual farm with none', () => {
  const start = `Are these statements true for your farm? Answer no if any is false or you are unsure.
- I ran one farm for profit in Saskatchewan only. I was its sole owner. My farm year ended on December 31, 2025.
- I did not run it through a corporation, partnership or joint venture. If I rented out land for a share of the crop, the deal was not a joint venture under Guide RC4060, page 27, and I reported that share separately as rental income.
- I am not claiming immediate expensing or depreciation on my home, quota or property under the old Part XVII rules. Any building claim is in Class 6 under farm depreciation.
- I checked any codes and totals on my lists. I included taxable amounts once, even without a slip. I left out loans on unsold crops and sales taxes collected.`;
  const common = `- I used the same method for tax and the programs. If I farmed last year, I kept the same tax method.
- I included the market value of any products I normally sell that I traded, gave away or paid as wages. If I farmed as a crop-share tenant, I counted only my share of income and expenses.
- I did not defer any livestock sales or compensation for destroyed animals. I had none deferred from earlier years.`;
  expect(checked(farm('1.00', { method: 'accrual' })).question).toBe(`${start}
- I counted income when earned and costs when incurred. I worked out the cost of goods sold separately. I listed any changes in opening and closing stock separately under their commodity codes in Total A or Total C, and counted each only once.
${common}`);
  const homeOffice = { ...home, mortgageInterest: '1.00', other: '2.00', carriedForward: '1.00' };
  expect(checked({ ...all, homeOffice, inventory: stock() }, fees('1.00')).question).toBe(`${start}
- I counted income when received and costs when paid. I checked any prepaid costs, post-dated cheques and deferred grain tickets. I put any previous 9942 on 9937 and previous 9941 on 9938.
${common}
- I included all my T4A box 048 fees once, before GST/HST. I put any farm contract work on 9601, farm trucking on 9611, machine rentals on 9614, pay for feeding other people's livestock in Total A and other farm work with no separate line on 9600.
- I kept payments with a program code and disaster or business risk payments off 9540.
- I left crop insurance off 9544. I included any AgriStability advances only once.
- My contract work was a side activity of this farm. I put any machine rentals on 9614.
- I included only taxable farm patronage dividends. I checked any tax-deferred shares.
- I included only incidental farm account interest on 9607. I kept it out of other interest income.
- I checked any sales of soil, sand, gravel or stone for a depletion allowance. I am not claiming one.
- I included only trucking related to my farm.
- I included the sales of goods bought for resale on 9612 and left them out of Total A.
- I checked the income part of any surface leases. I left out capital payments and checked whether I must report a gain.
- I used 9614 only for renting out farm machinery.
- I used 9600 only for other farm income with no separate line. I included any insurance for damage to depreciable property only if I spent it all on repairs in a reasonable time.
- I left out rebates already deducted from an expense or asset cost. I left recapture to BrightTax.
- I valued any stock under Guide RC4060, including any horses or designated cattle.
- I claimed reasonable farm costs once, after any GST/HST I claimed back. I left out capital purchases and improvements.
- I kept any farm machinery separate from road vehicles. I entered only the farm share of expenses outside the vehicle section.
- I used 9665 only for crop, production or hail insurance premiums. I used 9953 for any private livestock premiums.
- I left out my own pay. I put any pay for related employees on 9816. I did not claim payroll deductions twice.
- On 9836 I left out penalties, fines, salespeople’s commissions and costs after the point of sale.
- On 9953 I included only private insurance for allowable commodities. I put any hail premiums on 9665.
- On 9765 I excluded passenger vehicles and any leases treated as purchases.
- On 9795 I left out my own labour, improvements and farmhouse repairs.
- I checked eligible land work paid for under Guide RC4060. I excluded rented-out land, paved roads and capital equipment.
- I separated any itemized allowable costs from contract work. I left out custom feeding.
- I checked the limits for any life or health insurance. I did not also claim these premiums as medical expenses.
- On 9805 I excluded principal, vehicle interest and personal borrowing. I checked any limit for vacant land and left out interest on money borrowed to pay overdue income taxes.
- I excluded dues for clubs mainly for dining, recreation or sports.
- I left out office equipment and furniture.
- I left out fees for capital purchases and for income tax, CPP or EI objections and appeals.
- I left out payments on land drainage loans.
- I kept records of reasonable wages actually paid for necessary work. I left out my own pay and board for related employees. I did not claim payroll deductions twice.
- Each small tool cost less than $500.00. I did not also claim depreciation on it.
- I left out any basic monthly charge for my home phone.
- I kept purchases for resale out of Total C.
- I checked the limits on my other expenses on 9896. I left home costs and terminal losses to BrightTax.
- Either my home workspace is my main place of business, or I use it only to earn business income and regularly meet clients, customers or patients there on an ongoing basis.
- I entered only the farm share of home costs. I used a reasonable basis such as floor area and left out home depreciation.
- For shared rooms I allowed only the business hours out of each day. I adjusted for any part weeks or years.
- I left mortgage principal out of mortgage interest.
- Other home costs, such as rent, relate to the workspace.
- I brought forward only unused eligible home costs from this business for 2024.`);
});

const car = { businessKm: '1', totalKm: '2', fuel: '50.00', insurance: z, licence: z, maintenance: z, electricity: z,
  other: z, interest: null, parking: '1.00', supplementaryInsurance: z, cca: null, lease: null, meetsConditions: true };
const vehicle = { ...car, interest: { amount: '350.01', vehicle: 'passengerAfter2023', days: 30 },
  cca: { class: '10', passenger: true, openingUcc: '1000.00', costBeforeTax: z, cost: z, days: 365, claim: null } };
const group = (classes: unknown[], days = 365, meetsConditions = true) => ({ days, classes, meetsConditions });
const equipment = group([{ class: '8', openingUcc: '1000.00', additions: z, claim: null }]);
test('Opening balances may come from either 2024 farm form. The farm trip rules stay the same', () => {
  const { businessVehicle: v, businessCca: e } = checked(farm(), { businessVehicle: vehicle, businessCca: equipment });
  if (!v || !e) throw new Error('Expected both claims');
  expect(businessCcaConditionsQuestion(e, form)).toBe(businessCcaConditionsQuestion(e, 'T2042')
    .replace('your Form T2042', 'your Form T1175').replace('2024 Form T2042', '2024 Form T2042 or T1175'));
  const prompt = 'Can you confirm these statements? Answer no if any is false or you are unsure. Check Guide RC4060, lines 9819 and 9829 and chapter 4.';
  for (const claim of [v, { ...v, cca: null }]) expect(businessVehicleConditionsQuestion(claim, form))
    .toBe([prompt, ...businessVehicleConditionsQuestion(claim, 'T2042').split('\n').slice(1)].join('\n').replace('2024 Form T2042', '2024 Form T2042 or T1175'));
});

const area = (part: string, line: string, sheet = office) => ({ kind: 'line', ref: { form: sheet, part, line } });
const source = (name: string) => ({ kind: 'input', name });
const rate = (id: string) => ({ kind: 'rate', year: 2025, jurisdiction: 'federal', id });
const item = (number = '10', changes: Fields = {}) => ({ class: number, openingUcc: '100.00', additions: z,
  dispositions: [], hasPropertyAtYearEnd: true, claim: null, ...changes });
const sale = (proceeds: string, capitalCost = '200.00', sellingExpenses = z) => ({ proceeds, capitalCost, sellingExpenses });

test('T1175 Area A, note 3. A loss and a recapture go on separate T1163 lines even with a zero claim', () => {
  // 150 - 100 = 50 recaptured, 100 - 80 = 20 terminal. $5,000 + 50 - 20 with no entries on those lines.
  const farmCca = group([item('10', { dispositions: [sale('150.00')], claim: z }),
    item('16', { dispositions: [sale('80.00')], hasPropertyAtYearEnd: false })]);
  const a = estimate(farm(), { farmCca });
  const balances = [area('Area A, Class 16', '7'), source('farmCca.classes[1].hasPropertyAtYearEnd')];
  const recapture = [area('Area A, Class 10', '7')];
  const terminal = 'Terminal losses from positive amounts in Area A column 7 with no property left';
  const addBack = 'Recapture from negative amounts in Area A column 7';
  const recover = 'Resales, rebates, GST/HST for non-allowable expenses, and recapture of capital cost allowance (CCA)';
  const adjustment = (line: string, amount: number, working: string, basis: unknown[]) =>
    ({ ...row(line, line === '9575' ? recover : 'Other (specify):', amount, working, []), basis });
  expect(lines(a)).toEqual(expect.arrayContaining([adjustment('9575', 5000, addBack, recapture), adjustment('9896', 2000, terminal, balances)]));
  expect(a.amount('14100')).toBe(503000);
  expect(a.amount('9926', office, 'Area D')).toBe(23000);
  for (const [part, working, basis] of [['Area A, Class 10', 'Recapture on line 9575', recapture],
    ['Area A, Class 16', 'No property left. Terminal loss on line 9896', balances]] as const) {
    for (const [line, label] of [['21', 'CCA for the year'], ['22', 'UCC at the end of the year']]) {
      expect(lines(a, office)).toContainEqual({ ref: { form: office, part, line }, label, value: { kind: 'money', amount: 0 }, working, basis });
    }
  }
  expect(note(a, 'FARM_CCA_BALANCES')?.message).toContain('Check whether you can defer any recapture for replacement property.');
  // $10 rebate + 50 recapture, less $35 repayment + 5 heat + 20 terminal and $500 CCA leaves $4,500.
  const extra = { farmCca, businessCca: group([{ class: '8', openingUcc: '2500.00', additions: z, claim: null }]) };
  const f = farm(z, { income: { 9950: '5000.00', 9575: '10.00' }, expenses: { 9896: '35.00' }, homeOffice: { ...home, heat: '5.00' } });
  const b = estimate(f, extra);
  expect(lines(b)).toEqual(expect.arrayContaining([
    adjustment('9575', 6000, addBack + ' plus the other amount entered', [source('farming.income.9575'), ...recapture]),
    adjustment('9896', 6000, terminal + ' plus current home expenses from T1175 line 9 plus the other amount entered',
      [source('farming.expenses.9896'), ...balances, { kind: 'line', ref: { form: office, line: '9' } }]),
    { ...row('9936', 'Capital cost allowance (complete Form T1175)', 50000,
      'Area A amount ii. Personal use and business-use-of-home CCA are already excluded', []),
      basis: [area('Area A', 'ii'), source('businessCca.meetsConditions'), source('farmCca.meetsConditions')] },
  ]));
  expect([b.amount('14099'), b.amount('14100'), b.amount('42100')]).toEqual([506000, 450000, 11900]);
  expect(estimate(f, { ...extra, taxInstalments: '150.00' }).outcome).toEqual({ kind: 'refund', amount: 3100 });
  const old = estimate(plain(z, { income: { 9371: '5000.00', 9600: '10.00' }, expenses: { 9790: '40.00' } }), extra);
  expect(old.outcome).toEqual(b.outcome);
  // 9896 also works when the only additions are the terminal loss and heat.
  expect(lines(estimate({ ...f, expenses: {} }, extra))).toContainEqual(adjustment('9896', 2500,
    terminal + ' plus current home expenses from T1175 line 9', [...balances, { kind: 'line', ref: { form: office, line: '9' } }]));
});

test('T1175 note 8. Round each column once and cap column 21 at column 7', () => {
  // $109.50 rounds to $110. Multiply by half, zero or 9/11, then the increased base by the class rate.
  const cases = [['6', 5500, 1700], ['8', 5500, 3300], ['10', 5500, 5000], ['12', 0, 11000], ['16', 5500, 6600], ['50', 9000, 11000]] as const;
  const farmCca = group(cases.map(([n]) => item(n, { openingUcc: z, additions: '109.50' })));
  const a = estimate(farm(), { farmCca });
  expect([a.amount('9927', office, 'Area C'), a.amount('9925', office, 'Area B'), a.amount('9936', form)]).toEqual([11000, 55000, 38600]);
  for (const [n, adj, claim] of cases) {
    expect(['3', '17', '19', '21', '22'].map(k => a.amount(k, office, 'Area A, Class ' + n))).toEqual([11000, adj, 11000 + adj, claim, 11000 - claim]);
  }
  const part = 'Area A, Class 10';
  const column = (line: string, label: string, amount: number, working: string, basis: unknown[]) =>
    ({ ref: { form: office, part, line }, label, value: { kind: 'money', amount }, working, basis });
  expect(lines(a, office)).toEqual(expect.arrayContaining([
    column('17', 'UCC adjustment for current-year additions of RIIPs and ZEVs acquired after 2024', 5500,
      'Column 12 times 50%, rounded to whole dollars', [area(part, '12'), rate('farmCcaFactor')]),
    column('21', 'CCA for the year', 5000, 'Maximum claimed. Limit is column 19 times 30% times 365/365, rounded once to whole dollars, up to column 7 ($50.00 maximum)',
      [area(part, '19'), rate('businessCcaRateVehicle'), source('farmCca.days'), rate('businessCcaYearDays'), area(part, '7'),
        source('farmCca.classes[2].claim'), source('farmCca.meetsConditions'), source('farmCca.classes[2].hasPropertyAtYearEnd')]),
  ]));
  // $607 × 30% / 365 = $0.4989, still zero. $609 × 30% / 365 = $0.5005, hence one dollar.
  for (const [openingUcc, expected] of [['607.00', 0], ['609.00', 100]] as const) {
    expect(estimate(farm(), { farmCca: group([item('10', { openingUcc })], 1) }).amount('9936', form)).toBe(expected);
  }
  // $100 opening + $101 additions - $50 net sale. $51 × 50% = $25.50 → 26. $177 × 30% = 53.10.
  const choose = (claim: string | null) => ({ farmCca: group([item('10', { claim, additions: '101.00', dispositions: [sale('51.49', '200.00', '1.00')] })]) });
  for (const claim of [null, '53.00', '52.50']) {
    const b = estimate(farm(), choose(claim));
    expect(['7', '17', '21', '22'].map(k => b.amount(k, office, part))).toEqual([15100, 2600, 5300, 9800]);
    expect(lines(b, office).find(l => l.ref.line === '21')?.working).toBe((claim ? 'Chosen claim' : 'Maximum claimed')
      + '. Limit is column 19 times 30% times 365/365, rounded once to whole dollars, up to column 7 ($53.00 maximum)');
  }
  expect(run(farm(), choose('53.50'))).toMatchObject({ status: 'invalid', problems: [{ field: 'farmCca.classes[0].claim' }] });
  expect(note(estimate(farm(), choose(z)), 'FARM_CCA_BALANCES')?.message).toContain('Claiming less depreciation than allowed may mean paying more tax or CPP now');
});

test('RC4060 pp. 52–55. Split interest and leasing off Chart A and keep full vehicle CCA on T1175', () => {
  // (50 × 1/2) + 1 = 26. Cap interest at 350 × 30/30, then take half. CCA 1,000 × .30 × 1/2.
  const a = estimate(farm(), { businessVehicle: vehicle });
  expect([a.amount('Chart A 12', form), a.amount('Chart A 16', form), a.amount('ii', office, 'Area A'), a.amount('14100')])
    .toEqual([5000, 2600, 30000, 464900]);
  expect(lines(a)).toEqual(expect.arrayContaining([
    row('9819', 'Motor vehicle expenses', 2600, 'Chart A amount 16 rounded to whole dollars. Interest and leasing go on line 9829',
      ['Chart A 16', '@businessVehicle.meetsConditions']),
    row('9829', 'Motor vehicle interest and leasing costs', 17500, '1/2 times $350.00, rounded to whole dollars',
      ['Chart A 1', 'Chart A 2', 'Chart A 4', '@businessVehicle.meetsConditions']),
    { ...row('9936', 'Capital cost allowance (complete Form T1175)', 15000,
      'Area A amount ii minus $150.00 of personal use. Business share is 1/2 of vehicle column 21, rounded to whole dollars', []),
      basis: [area('Area A', 'ii'), area('Area A, Class 10', '21'), ...['businessKm', 'totalKm', 'meetsConditions'].map(k => source('businessVehicle.' + k))] },
  ]));
  expect(estimate(plain('5000.00'), { businessVehicle: vehicle }).outcome).toEqual(a.outcome);
  // Caps of $300 vs $350, plus one case outside the passenger limits. Check the chart before rounding.
  for (const [kind, limit] of [['passenger2001To2023', 30000], ['passengerAfter2023', 35000]] as const) {
    for (const diff of [-1, 0, 1]) {
      const amount = ((limit + diff) / 100).toFixed(2);
      const b = estimate(farm(), { businessVehicle: { ...car, interest: { vehicle: kind, days: 30, amount } } });
      expect([b.amount('Chart B 19', form), b.amount('9829', form)]).toEqual([limit + Math.min(diff, 0), limit / 2]);
    }
  }
  const other = { ...car, totalKm: '3', interest: { vehicle: 'notPassenger', days: 1, amount: '601.49' } };
  // $601.49 / 3 = $200.4966… rounds once to $200, no passenger cap.
  expect(estimate(farm(), { businessVehicle: other }).amount('9829', form)).toBe(20000);
  // $850 × $42,180 / ($60,000 × .85) = $703, below $1,221. Half rounds up to $352.
  const lease = { charges: '850.00', deductedBefore: z, daysLeased: 30, listPrice: '60000.00', year: 2025 };
  const c = estimate(farm(), { businessVehicle: { ...car, lease } });
  expect([c.amount('28', form, 'Chart C'), c.amount('9819', form), c.amount('9829', form), c.amount('14100')])
    .toEqual([70300, 2600, 35200, 462200]);
  // Class 54 capped at $61,000 × 1.11. 7/3 of $67,710 is $157,990. Column 21 is $67,710.
  const cca = { ...vehicle.cca, class: '54', costBeforeTax: '70000.00', cost: '77700.00', openingUcc: z };
  const d = estimate(farm('50000.00'), { businessVehicle: { ...car, cca } });
  expect(['3', '17', '21', '22'].map(k => d.amount(k, office, 'Area A, Class 54'))).toEqual([6771000, 15799000, 6771000, 0]);
  expect(d.amount('9936', form)).toBe(3385500);
  expect(lines(d).some(l => l.ref.line === '9829')).toBe(false);
});

function invalid(f: unknown, field: string, extra?: Fields) {
  const a = run(f, extra);
  if (a.status !== 'invalid') throw new Error('Expected invalid for ' + field);
  expect(a.problems.map(p => p.field)).toContain(field);
  expect(JSON.stringify(a.problems)).not.toMatch(/private-entry|90071992547409|32456\.78/);
  return a.problems[0]?.message;
}
function blocked(f: unknown, code: string, extra?: Fields) {
  const a = run(f, extra);
  if (a.status !== 'unsupported') throw new Error('Expected unsupported for ' + code);
  expect(a).not.toHaveProperty('result');
  expect(a).not.toHaveProperty('outcome');
  expect(a.reasons.map(r => r.code)).toContain(code);
  expect(JSON.stringify(a.reasons)).not.toContain('32456.78');
  return a.reasons.find(r => r.code === code);
}

test('Missing fields, invalid signs, copied codes and computed lines are errors without any private text', () => {
  for (const key of Object.keys(farm())) invalid({ ...farm(), [key]: undefined }, 'farming.' + key);
  for (const key of Object.keys(home)) invalid(farm(z, { homeOffice: { ...home, [key]: null } }), 'farming.homeOffice.' + key);
  invalid({ agriPrograms: true, income: 'private-entry' }, 'farming.income');
  invalid(farm('private-entry'), 'farming.income.9950');
  invalid(farm('-0.01'), 'farming.income.9950');
  invalid(farm(z, { method: 'accrual', income: { 9544: '-32456.78' } }), 'farming.income.9544');
  invalid(farm(z, { expenses: { 9960: '-0.01' } }), 'farming.expenses.9960');
  invalid(farm(z, { inventory: stock(z, z, '-0.01') }), 'farming.inventory.optional');
  invalid(farm(z, { homeOffice: { ...home, personalPart: z } }), 'farming.homeOffice');
  invalid(farm(z, { homeOffice: { ...home, cca: '32456.78' } }), 'farming.homeOffice');
  invalid(farm(z, { lossType: 'private-entry' }), 'farming.lossType');
  invalid(null, 'agriInvest', { agriInvest: { fund2: z, 'private-entry': '32456.78' } });
  for (const [group, keys] of [['income', ['046', '661', '9371', '9542', '9959', '9960', 'private-entry']],
    ['expenses', ['575', '9664', '9790', '9819', '9829', '9936', '9940', '9941', '9942', '9934', 'private-entry']]] as const) {
    for (const key of keys) expect(invalid(farm(z, { [group]: { [key]: '32456.78' } }), 'farming.' + group))
      .toBe('Use the printed entry lines of T1163. Put commodity and program codes on your own list and enter only their totals on 9950 and 9960. Enter vehicle, depreciation and home costs separately.');
  }
});

test('No number for unsupported operations, accounts, losses, sales and unconfirmed claims', () => {
  blocked({ agriPrograms: true }, 'FARM_PROGRAMS');
  const f = farm('32456.78');
  expect(blocked({ ...f, meetsConditions: false }, 'AGRI_CONDITIONS')).toEqual({ field: 'farming.meetsConditions',
    code: 'AGRI_CONDITIONS', cra: 'Forms T1163 and T1175 and Guide RC4060',
    message: 'Check your farm, program payments and costs against Guide RC4060. BrightTax covers one Saskatchewan sole owner with a December 31 year-end. Ask the CRA about any amounts or conditions you cannot confirm.' });
  blocked(f, 'SELF_EMPLOYMENT', { questions: { ...questions, selfEmployment: true } });
  expect(blocked(null, 'OTHER_INCOME', { questions: { ...questions, otherIncome: true } })?.message)
    .toBe('That other income is not covered yet. For an AGR-1 amount in box 15, ask the CRA how to report the debt settlement.');
  const business = { kind: 'business', sales: '1.00', otherIncome: z, goodsSold: null, homeOffice: null, meetsConditions: true,
    expenses: Object.fromEntries(costKeys.map(k => [k, z])) };
  expect(blocked(f, 'MULTIPLE_BUSINESSES', { selfEmployment: business })?.cra).toBe('Forms T1163 and T2125');
  for (const [lossType, code] of [[null, 'FARM_LOSS'], ['unsure', 'FARM_LOSS'], ['personal', 'FARM_PERSONAL'], ['main', 'FARM_LOSS_CARRY']] as const) {
    blocked(farm(z, { expenses: { 9896: '32456.78' }, inventory: stock(), lossType }), code);
  }
  expect(blocked(f, 'BUSINESS_VEHICLE_CONDITIONS', { businessVehicle: { ...car, meetsConditions: false } })?.cra)
    .toBe('Form T1163, lines 9819, 9829 and 9936 and Guide RC4060');
  expect(blocked(f, 'BUSINESS_CCA_CONDITIONS', { businessCca: { ...equipment, meetsConditions: false } })?.cra)
    .toBe('Form T1175, Area A and Guide RC4060, Chapter 4');
  expect(blocked(f, 'FARM_CCA_CONDITIONS', { farmCca: group([item()], 365, false) })?.cra)
    .toBe('Form T1175, Areas A to D and Guide RC4060, Chapter 4');
  // $200 cost + $1 expense. One cent over cost still needs Schedule 3 even when it would round down.
  const sold = (price: string, n = '10') => ({ farmCca: group([item(n, { dispositions: [sale(price, '200.00', '1.00')] })]) });
  expect(estimate(f, sold('201.00')).amount('9575', form)).toBe(10000);
  expect(blocked(f, 'FARM_CAPITAL_GAIN', sold('201.01'))?.message)
    .toBe('After selling costs, you received more than the machine cost. Check the capital gain on Schedule 3 and any depreciation to add back on Form T1163, line 9575. Ask the CRA or a tax preparer about both before filing.');
  expect(blocked(f, 'FARM_SALE_COSTS', sold('0.99'))?.message).toBe('Selling costs exceed what you received. Ask the CRA how to report the costs and the sale on Form T1175.');
  blocked(f, 'FARM_BUILDING_SALE', sold('10.00', '6'));
  invalid(f, 'farmCca.classes[0].class', { farmCca: group([item()]), businessVehicle: vehicle });
  invalid(f, 'farmCca.classes[0].class', { farmCca: group([item('8')]), businessCca: equipment });
  invalid(f, 'farmCca.days', { farmCca: group([item('16')], 364), businessVehicle: vehicle });
});

test('Incidental custom work and trucking can share a T4A. Never add the slip a second time', () => {
  // Compare the fees before rounding. 5.51 + 4.52 = 10.03. Whole-dollar entries make $11.
  const f = farm(z, { income: { 9601: '5.51', 9611: '4.52' } });
  expect(estimate(f, fees('10.03')).amount('15000')).toBe(1100);
  expect(estimate(f, fees('10.02')).amount('15000')).toBe(1100);
  expect(blocked(f, 'T4A_048_SALES', fees('10.04'))?.message).toBe("Include all T4A box 048 fees before GST/HST. Use 9601 for farm contract work, 9611 for farm trucking, 9614 for machine rentals, Total A for feeding other people's livestock and 9600 for other farm work with no separate line. BrightTax cannot combine a farm with a separate business.");
});

test('Earlier restricted losses are still limited to positive 14100, never Fund 2, and reach T691 row 48', () => {
  const earlier = (claimed: string) => ({ agriInvest: { fund2: '1.00' },
    restrictedFarmLosses: { claimed, available: '2000.00', meetsConditions: true, rentalOrResource: false } });
  // Gross $2,000 - costs $500 leaves $1,500. Claim $600, so 26000 = $901 with the extra dollar.
  const f = farm('2000.00', { expenses: { 9960: '500.00' } });
  const a = estimate(f, earlier('600.00'));
  expect(a.amount('26000')).toBe(90100);
  expect(note(a, 'RESTRICTED_FARM_LOSS_ROOM')?.message).toBe('You have farm profit, taxable income and unused restricted farm losses. You can choose to claim more on line 25200.');
  const draft = createDraft(2025);
  draft.lines.push(...a.result.lines);
  expect(checkMinimumTax(draft, rates, false).part1).toMatchObject({ 1: 90100, 41: 0, 48: 60000, 49: 0, 50: 60000 });
  expect(estimate(f, earlier('1500.00')).amount('26000')).toBe(100);
  invalid(f, 'restrictedFarmLosses.claimed', earlier('1500.01'));
});

test('Overflow is a field error, even when an offsetting amount would hide it later', () => {
  // MAX ends in .91, so the last whole dollar still fits, and its next dollar does not.
  const whole = '90071992547409.00';
  invalid(farm(max), 'farming.income.9950');
  invalid(farm('-' + max, { method: 'accrual' }), 'farming.income.9950');
  invalid(farm(whole, { expenses: { 9960: whole }, income: { 9950: whole, 9600: '1.00' } }), 'farming.income');
  invalid(farm(z, { income: { 9950: '-' + whole, 9544: whole, 9574: '1.00' }, method: 'accrual' }), 'farming.income');
  invalid(farm(whole, { expenses: { 9960: whole, 9663: '1.00' } }), 'farming.expenses');
  invalid(farm('-' + whole, { method: 'accrual', expenses: { 9960: '1.00' } }), 'farming.expenses');
  invalid(farm(z, { homeOffice: { ...home, heat: whole, carriedForward: '1.00' } }), 'farming.homeOffice');
  invalid(farm(z, { homeOffice: { ...home, heat: whole }, expenses: { 9896: '1.00' } }), 'farming.expenses.9896');
  invalid(farm(), 'farmCca.classes[0].openingUcc', { farmCca: group([item('8', { openingUcc: max })]) });
  invalid(farm(), 'farmCca.classes[0]', { farmCca: group([item('8', { openingUcc: whole, additions: '1.00' })]) });
  invalid(farm(), 'businessVehicle', { businessVehicle: { ...car, fuel: z, parking: max } });
  invalid(farm('1.00'), 'farming', { agriInvest: { fund2: max } });
  invalid(farm('-1.00', { method: 'accrual', lossType: 'main' }), 'agriInvest.fund2',
    { agriInvest: { fund2: max }, t4aSlips: [{ box028: '0.01', hasOtherBoxes: false }] });
  // Restricted deduction $17,500. Add Fund 2, then the MAX compensation benefit on T5007.
  const extra = (fund2: string) => ({ agriInvest: { fund2 }, t5007Slips: [{ box10: max, box11NeedsReview: false }] });
  const f = farm('-50000.00', { method: 'accrual', lossType: 'restricted' });
  expect(estimate(f, extra('17500.00')).amount('15000')).toBe(Number.MAX_SAFE_INTEGER);
  invalid(f, 't5007Slips[0].box10', extra('17500.01'));
});

test('With no Total A, cash box 048 compares the other four T1163 categories before rounding. Machine rentals can be the only work', () => {
  // Four $1.49 amounts cover 5.96 in fees although only $4 is printed.
  const f = farm(z, { income: { 9601: '1.49', 9611: '1.49', 9614: '1.49', 9600: '1.49' } });
  const slips = { t4aSlips: [...fees('2.98').t4aSlips, ...fees('2.98').t4aSlips] };
  const a = estimate(f, slips);
  expect(a.amount('14100')).toBe(400);
  expect(note(a, 'FARM_ACCRUED_FEES')).toBeUndefined();
  expect(blocked(f, 'T4A_048_SALES', fees('5.97'))?.cra).toBe('T4A box 048 and T1163 lines 9950, 9601, 9611, 9614 and 9600');
  for (const line of ['9601', '9611', '9614', '9600']) {
    expect(estimate(farm(z, { income: { [line]: '1.49' } }), fees('1.49')).amount('14100')).toBe(100);
  }
});

test('RC4060 p. 10. Box 048 on an accrual farm may already have been reported, in part or in full', () => {
  const f = farm(z, { method: 'accrual' });
  // Of $6,000 paid this year, $1,500 was earned and reported last year. Only $4,500 enters CPP.
  const partial = { ...f, income: { 9601: '4500.00' } };
  const slip = fees('6000.00');
  const a = estimate(partial, slip);
  expect([a.amount('14099'), a.amount('14100'), a.amount('42100')]).toEqual([450000, 450000, 11900]);
  expect(note(a, 'FARM_ACCRUED_FEES')).toEqual({ code: 'FARM_ACCRUED_FEES', cra: 'RC4060 page 10', field: 't4aSlips',
    message: 'If your T4A includes fees you reported in an earlier year, write a letter giving the amount and the year you reported it. You can include the letter with a paper return. If you file electronically, keep it in case the CRA asks.' });
  const b = estimate(f, slip);
  expect([b.amount('14099'), b.amount('14100'), b.amount('15000')]).toEqual([0, 0, 0]);
  expect(note(b, 'AGRI_PROGRAMS')).toBeDefined();
  expect(checked(f, slip).question).toBe(checked(f).question + '\n- My T4A box 048 fees were for this farm. I included all fees earned in 2025 before GST/HST, even if unpaid. I left out any fees I reported in an earlier year.');
  expect(note(estimate(partial, fees(z)), 'FARM_ACCRUED_FEES')).toBeUndefined();
  blocked({ ...partial, meetsConditions: false }, 'AGRI_CONDITIONS', slip);
  // Existing T2042 refuses the smaller line. If the fees fit, the slip adds nothing on top of 9601.
  const old = plain(z, { method: 'accrual', income: { 9601: '4500.00' } });
  blocked(old, 'T4A_048_SALES', slip);
  expect(estimate(old, fees('4500.00')).amount('14100')).toBe(450000);
});

test('Amounts below half a dollar still point to the source list, and a Fund 2 withdrawal keeps its cents', () => {
  // Both list totals round to $0. Fund 2 adds $0.49 to the $1.51 T4A amount on 13000, for $2.00.
  const a = estimate(farm('0.49', { expenses: { 9960: '0.49' } }),
    { agriInvest: { fund2: '0.49' }, t4aSlips: [{ box028: '1.51', hasOtherBoxes: false }] });
  expect(lines(a)).toEqual(expect.arrayContaining([
    entry('9950', 'Total A: Total of commodity sales and program payments', 0, 'income.9950'),
    entry('9960', 'Total C: Total of commodity purchases and repayment of program benefits', 0, 'expenses.9960'),
  ]));
  expect([a.amount('14099'), a.amount('14100'), a.amount('13000'), a.amount('15000')]).toEqual([0, 0, 200, 200]);
});

test('T1163 Charts A and C. Lease amounts stay in cents until 9829, even for earlier leases', () => {
  // Earlier leases used up all prior 30-day periods. In the final 30 days, high charges
  // against a low list price leave the 30-day maximum × 1.11 in each case.
  // Divide equally between personal and farm trips. $999 / 2 rounds up, $1,054.50 / 2 down.
  for (const [year, maxCents, share] of [[2021, 88800, 44400], [2022, 99900, 50000], [2023, 105450, 52700],
    [2024, 116550, 58300], [2025, 122100, 61100]] as const) {
    const priorPeriods = (2025 - year) * 12;
    const lease = { charges: '1500.00', deductedBefore: (maxCents * priorPeriods / 100).toFixed(2),
      daysLeased: 30 * (priorPeriods + 1), listPrice: '30000.00', year };
    const a = estimate(farm(), { businessVehicle: { ...car, lease } });
    expect([a.amount('28', form, 'Chart C'), a.amount('Chart A 8', form), a.amount('9829', form)]).toEqual([maxCents, maxCents, share]);
    expect(lines(a)).toContainEqual({ ...row('Chart A 8', 'Leasing (use Chart C below)', maxCents, 'Chart C amount 28', []),
      basis: [area('Chart C', '28', form)] });
  }
});

test('RC4060 pp. 29 and 41. Cash fees for feeding livestock are already in Total A', () => {
  // $70,000 of other sales and $20,000 of feeding fees less $10,000 of purchases.
  const f = farm('90000.00', { expenses: { 9960: '10000.00' } });
  const a = estimate(f, fees('20000.00'));
  expect([a.amount('9950', form), a.amount('Total B', form), a.amount('14099'), a.amount('14100')])
    .toEqual([9000000, 0, 9000000, 8000000]);
  blocked(farm('10000.00'), 'T4A_048_SALES', fees('20000.00'));
  // Total A alone cannot tell which sales were for feeding. The confirmation still matters.
  blocked({ ...f, meetsConditions: false }, 'AGRI_CONDITIONS', fees('20000.00'));

  // Add $10 and four unrounded $1.49 fees. The guard allows another 3 × $0.50
  // for codes 243, 246 and 576. Only $10 + four printed dollars enters income.
  const mixed = farm(z, { income: { 9950: '10.00', 9601: '1.49', 9611: '1.49', 9614: '1.49', 9600: '1.49' } });
  for (const total of ['17.45', '17.46']) expect(estimate(mixed, fees(total)).amount('14100')).toBe(1400);
  blocked(mixed, 'T4A_048_SALES', fees('17.47'));
  // Zero or blank Total A gives no rounding allowance.
  for (const amount of [z, null]) {
    const other = farm(z, { income: { 9950: amount, 9614: '1.49' } });
    expect(estimate(other, fees('1.49')).amount('14100')).toBe(100);
    blocked(other, 'T4A_048_SALES', fees('1.50'));
  }
});

test('RC4060 pp. 27 and 34. Ordinary crop-share rent stays on T776. A joint venture still stops', () => {
  // $1,000 of crop-share rent plus $4,500 of grain. Only the grain attracts CPP:
  // ($4,500 - $3,500) × 11.9% = $119.
  const rent = { rentalIncome: { grossRents: '1000.00', otherIncome: z, personalPortion: z, meetsConditions: true,
    expenses: Object.fromEntries(expenseKeys.map(key => [key, z])) } };
  const f = farm('4500.00');
  const a = estimate(f, rent);
  expect([a.amount('8141', 'T776'), a.amount('12600'), a.amount('14099'), a.amount('14100'), a.amount('15000'), a.amount('42100')])
    .toEqual([100000, 100000, 450000, 450000, 550000, 11900]);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 11900 });
  blocked({ ...f, meetsConditions: false }, 'AGRI_CONDITIONS', rent);
  blocked(f, 'SELF_EMPLOYMENT', { ...rent, questions: { ...questions, selfEmployment: true } });
});

test('RC4060 pp. 25 and 37. An accrual stock increase can raise A or reduce C, once', () => {
  // Sales $4,000, purchases $500, stock increase $1,000. Net $4,500 by either route.
  const inA = estimate(farm('5000.00', { method: 'accrual', expenses: { 9960: '500.00' } }));
  const inC = estimate(farm('4000.00', { method: 'accrual', expenses: { 9960: '-500.00' } }));
  expect([inA.amount('14099'), inC.amount('14099'), inA.amount('14100'), inC.amount('14100')])
    .toEqual([500000, 400000, 450000, 450000]);
  expect(inC.outcome).toEqual(inA.outcome);
  expect(lines(inC)).toContainEqual(entry('9960', 'Total C: Total of commodity purchases and repayment of program benefits',
    -50000, 'expenses.9960'));
  // A decline on one commodity and an increase on another can leave both totals negative.
  // $-100 minus $-101 is $1. The $20,000 slip can all have been accrued earlier (p. 10).
  const both = farm('-100.00', { method: 'accrual', expenses: { 9960: '-101.00' } });
  const a = estimate(both, fees('20000.00'));
  expect([a.amount('14099'), a.amount('9968', form), a.amount('14100')]).toEqual([-10000, -10100, 100]);
  expect(note(a, 'FARM_ACCRUED_FEES')).toBeDefined();
  for (const [amount, net] of [['-0.50', 1100], ['-0.49', 1000], [z, 1000], ['0.49', 1000], ['0.50', 900]] as const) {
    // Subtract each whole-dollar Total C from $10 of sales.
    expect(estimate(farm('10.00', { method: 'accrual', expenses: { 9960: amount } })).amount('14100')).toBe(net);
  }
  invalid(farm('10.00', { expenses: { 9960: '-0.01' } }), 'farming.expenses.9960');
  invalid(farm('10.00', { method: 'accrual', expenses: { 9896: '-0.01' } }), 'farming.expenses.9896');
  invalid(farm('-0.01'), 'farming.income.9950', fees('1.00'));
  invalid(farm('1.00', { method: 'accrual', expenses: { 9960: '-90071992547409.00' } }), 'farming.expenses');
});
