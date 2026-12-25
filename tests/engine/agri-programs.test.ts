// T1163 and T1175 E (25), AGR-1 (25) and RC4060. Invented entries.
import { expect, test } from 'vitest';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import saskatchewan from '../../data/2025/saskatchewan.json';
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

test('RC4060 pp. 25 and 56. Only accrual Total A may be negative. Round signed halves away from zero', () => {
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
- Include listed program repayments in Total C under the program code. Check AGR-1 boxes 16 and 17 for insurance proceeds and repayments.
- Use 9544 for business risk and disaster payments, including AgriStability in AGR-1 box 14, interim payments and targeted advances. Use 9540 for other subsidies with no program code. Put repayments for either line, including negative box 14 amounts, on 9896 as positive costs.
- Leave AgriInvest withdrawals off this form. Enter Fund 2 separately. If box 15 has an amount, answer yes to the other income question and ask the CRA about the debt settlement.
- Both expense lists count for income tax. Include paid AgriStability fees and the administrative cost share on 9807. Use 9815 for unrelated employees and 9816 for related employees, including a spouse or common-law partner.
- Enter other lines in cents. BrightTax rounds them to whole dollars. Use separate sections for road vehicles, depreciation and home costs. Leave recapture out of 9575 and terminal losses and home costs out of 9896. BrightTax adds them.`);
});

test('RC4060 chapter 3. Only ask about the entries present. A cash farm with all categories and an accrual farm with none', () => {
  const start = `Are these statements true for your farm? Answer no if any is false or you are unsure.
- I ran one farm for profit in Saskatchewan only. I was its sole owner. My farm year ended on December 31, 2025.
- I did not run it through a corporation, partnership or joint venture. I was not a landlord receiving a share of the crop.
- I am not claiming immediate expensing or depreciation on my home, quota or property under the old Part XVII rules. Any building claim is in Class 6 under farm depreciation.
- I checked any codes and totals on my lists. I included taxable amounts once, even without a slip. I left out loans on unsold crops and sales taxes collected.`;
  const common = `- I used the same method for tax and the programs. If I farmed last year, I kept the same tax method.
- I included the market value of any products I normally sell that I traded, gave away or paid as wages. If I farmed as a crop-share tenant, I counted only my share of income and expenses.
- I did not defer any livestock sales or compensation for destroyed animals. I had none deferred from earlier years.`;
  expect(checked(farm('1.00', { method: 'accrual' })).question).toBe(`${start}
- I counted income when earned and costs when incurred. I listed any changes in opening and closing stock separately under the commodity codes in Total A.
${common}`);
  const homeOffice = { ...home, mortgageInterest: '1.00', other: '2.00', carriedForward: '1.00' };
  expect(checked({ ...all, homeOffice, inventory: stock() }, fees('1.00')).question).toBe(`${start}
- I counted income when received and costs when paid. I checked any prepaid costs, post-dated cheques and deferred grain tickets. I put any previous 9942 on 9937 and previous 9941 on 9938.
${common}
- I counted all T4A box 048 fees before GST/HST as incidental farm work on 9601 or farm trucking on 9611.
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
