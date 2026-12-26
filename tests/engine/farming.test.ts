// Invented entries. Expected values are worked from T2042 E (25) and the forms named below.
import { expectNegativeBasic } from './minimum-tax-assertions';
import { expect, test } from 'vitest';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { checkInput } from '../../engine/input/check-input';
import { farmIncomeHelp, farmInventoryHelp, farmProgramsQuestion, farmingConditionsQuestion, grainHelp } from '../../engine/input/sections/farming';
import { businessCcaConditionsQuestion } from '../../engine/input/sections/businessCca';
import { businessVehicleConditionsQuestion } from '../../engine/input/sections/businessVehicle';
import { lateT4aConditionsQuestion } from '../../engine/input/sections/selfEmployment';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { ZERO } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt, type FormId } from '../../engine/result';
import { calculateReturn } from '../../engine/return';
import { rates } from './federal/helpers';

const files = { federal: rates, saskatchewan: parseRateFile(saskatchewan) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
type Fields = Record<string, unknown>;
const z = '0.00';
const max = '90071992547409.91';
const home = { heat: z, electricity: z, insurance: z, maintenance: z, mortgageInterest: z, propertyTaxes: z,
  other: z, personalPart: z, carriedForward: z };
const farm = (wheat = z, changes: Fields = {}) => ({ agriPrograms: false, method: 'cash', income: { 9371: wheat },
  expenses: {}, inventory: null, homeOffice: null, meetsConditions: true, ...changes });
const stock = (purchasedValue = z, fairMarketValue = purchasedValue, optional = z) => ({ purchasedValue, fairMarketValue, optional });
const entries = (farming: unknown, changes: Fields = {}) => ({ ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6,
  maritalStatus: 'single', hasDependants: false, residentOfSaskatchewanAllYear: true, questions, farming, ...changes });
const run = (farming: unknown, changes?: Fields) => calculateReturn(entries(farming, changes), files);
function estimate(farming: unknown, changes?: Fields) {
  const answer = run(farming, changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const amount = (line: string, form: FormId = 'T2042', part?: string) => moneyAt(answer.result, part ? { form, line, part } : { form, line });
  const t1 = (line: string) => amount(line, 'T1');
  const note = (code: string) => answer.checklist.find(item => item.code === code);
  return { ...answer, amount, t1, note };
}

test('no farm, zeros and empty groups leave the whole return unchanged', () => {
  expect(run(farm(z, { income: { 9370: null, 9470: z }, expenses: { 9790: z }, homeOffice: home,
    inventory: stock(), meetsConditions: false }))).toEqual(run(null));
  expect(run(undefined)).toMatchObject({ status: 'invalid', problems: [{ field: 'farming' }] });
});
test.each(Object.keys(farm()))('missing farm answer %s is an entry error', key => {
  const entry: Fields = farm('1.00');
  delete entry[key];
  expect(run(entry)).toMatchObject({ status: 'invalid', problems: [{ field: 'farming.' + key }] });
});
test.each([
  ['method', { method: 'invented-private' }], ['income', { income: { 'invented-private': '2.00' } }],
  ['income.9371', { income: { 9371: 'invented-private' } }], ['expenses.9811', { expenses: { 9811: '-1.00' } }],
  ['expenses', { expenses: { 9936: '10.00' } }], ['inventory.optional', { inventory: { ...stock(), optional: 1 } }],
  ['inventory.purchasedValue', { inventory: stock('-0.01', '1.00') }],
  ['homeOffice.personalPart', { homeOffice: { ...home, heat: '1.00', personalPart: '1.01' } }],
] as const)('reject bad %s without repeating typed values', (field, fields) => {
  const a = run(farm('10.00', fields));
  expect(a).toMatchObject({ status: 'invalid', problems: [{ field: 'farming.' + field }] });
  expect(JSON.stringify(a)).not.toContain('invented-private');
});
test('unsure about programs stops before the rest of the farm questions', () => {
  const a = run({ agriPrograms: true });
  expect(a).toMatchObject({ status: 'unsupported', reasons: [{ code: 'FARM_PROGRAMS', field: 'farming.agriPrograms',
    message: 'Check with your program office whether you need Form T1163. Use T1164 for each additional farm and T1175 for depreciation and home expenses. BrightTax covers only one farm. Check Guide RC4060 before continuing.' }] });
  expect(a).not.toHaveProperty('outcome');
  expect(run(farm('0.01', { meetsConditions: false }))).toMatchObject({ status: 'unsupported', reasons: [{ code: 'FARM_CONDITIONS' }] });
  for (const [key, code] of [['selfEmployment', 'SELF_EMPLOYMENT'], ['farmersFuelCharge', 'FARMERS_FUEL_CHARGE']] as const) {
    expect(run(farm('1.00'), { questions: { ...questions, [key]: true } })).toMatchObject({ status: 'unsupported', reasons: [{ code }] });
  }
});

test('accrual stock is already reflected, no cash-method adjustments', () => {
  const f = farm('0.01', { method: 'accrual' });
  expect(estimate(f).t1('14100')).toBe(1);
  for (const extra of [{ expenses: { 9937: '0.01' } }, { expenses: { 9938: '0.01' } }, { inventory: stock(z, '1.00', '0.01') }]) {
    expect(run({ ...f, ...extra })).toMatchObject({ status: 'invalid', problems: [{ field: 'farming' }] });
  }
  expect(run({ ...f, expenses: { 9811: '0.02' } })).toMatchObject({ status: 'unsupported', reasons: [{ code: 'FARM_LOSS' }] });
});

test('T4002 ch 3, 9899 loss needs stock before the remaining loss can be judged', () => {
  // $10 of 2024 reversals and $5 paid, $5 earned. MIA is min($10, purchased value).
  const f = farm('5.00', { expenses: { 9937: '7.00', 9938: '3.00', 9664: '5.00' } });
  expect(run(f)).toMatchObject({ status: 'invalid', problems: [{ field: 'farming.inventory' }] });
  for (const value of [z, '9.99']) {
    const a = run({ ...f, inventory: stock(value) });
    expect(a).toMatchObject({ status: 'unsupported', reasons: [{ code: 'FARM_LOSS',
      message: 'A farm loss remains after inventory adjustments. How much you can deduct depends on whether farming was your main source of income. Check Chapter 5 of Guide T4002 or ask the CRA before claiming the loss. https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-8.html' }] });
    expect(a).not.toHaveProperty('result');
  }
  for (const value of ['10.00', '10.01']) {
    const a = estimate({ ...f, inventory: stock(value) });
    expect([a.amount('9899'), a.amount('9942'), a.amount('4C'), a.t1('14100')]).toEqual([-1000, 1000, 0, 0]);
  }
  // $10 loss less $6 purchased stock. FMV $12 leaves at most $6 optional.
  const withChoice = (choice: string) => ({ ...f, inventory: stock('6.00', '12.00', choice) });
  expect(run(withChoice('3.99')).status).toBe('unsupported');
  for (const [choice, net] of [['4.00', 0], ['4.01', 1], ['5.99', 199], ['6.00', 200]] as const) {
    const a = estimate(withChoice(choice));
    expect([a.amount('9942'), a.amount('4C'), a.t1('14100')]).toEqual([600, net, net]);
    expect(a.note('FARM_INVENTORY')?.message).toBe('Keep your inventory records. Deduct any amounts included on lines 9942 and 9941 this year on lines 9937 and 9938 respectively in your next farm year.');
  }
  expect(run(withChoice('6.01'))).toMatchObject({ status: 'invalid', problems: [{ field: 'farming.inventory.optional' }] });
});
test('9899 at zero needs no inventory and Part 7 cannot create a loss', () => {
  // Cash rent $1.00. A one-cent loss requires stock. At $0 or above, no MIA.
  const cash = (sales: string) => farm(sales, { expenses: { 9811: '1.00' } });
  expect(run(cash('0.99'))).toMatchObject({ status: 'invalid', problems: [{ field: 'farming.inventory',
    message: 'Line 9899 shows a loss. Enter the purchased stock you still held at year-end and the value of all farm stock. Enter zero if none.' }] });
  expect(estimate(cash('1.00')).t1('14100')).toBe(0);
  expect(estimate(cash('1.01')).t1('14100')).toBe(1);
  // 7N = $1.00. 7P is the smaller of current costs and $1.00. Carry any excess on 7O.
  for (const [heat, allowed, carry, net] of [['0.99', 99, 0, 1], ['1.00', 100, 0, 0], ['1.01', 100, 1, 0]] as const) {
    const a = estimate({ ...cash('2.00'), homeOffice: { ...home, heat } });
    expect([a.amount('7P'), a.amount('7O'), a.t1('14100')]).toEqual([allowed, carry, net]);
  }
});

test('overflow on each printed subtotal and on total income is a field error', () => {
  for (const [field, changes] of [
    ['income', { income: { 9370: max, 9420: '0.01' } }], ['expenses', { expenses: { 9661: max, 9662: '0.01' } }],
    ['homeOffice', { homeOffice: { ...home, heat: max, electricity: '0.01' } }],
    ['homeOffice', { homeOffice: { ...home, heat: max, carriedForward: '0.01' } }],
    ['inventory', { inventory: stock(z, '0.01', '0.01') }],
  ] as const) expect(run(farm(max, changes))).toMatchObject({ status: 'invalid', problems: [{ field: 'farming.' + field }] });
  expect(run(farm(max), { otherInterest: { noSlip: '0.01', creditedNotReceived: z, onTaxRefund: z } }))
    .toMatchObject({ status: 'invalid', problems: [{ field: 'farming' }] });
});

test('farm profit reaches Schedule 8, Schedule 6, medical supplement and both outcomes', () => {
  // 5,000 - 500 = 4,500. S8 Part 4: (4,500 - 3,500) × (9.9% + 2%) = 119.
  // 49.50 base credit and 69.50 deduction, no income tax. D1: 25% × (1,000 - 132.92).
  // CWB: 27% × 1,500. Refund = 405 + 216.77 - 119.
  const f = farm('5000.00', { expenses: { 9811: '500.00' } });
  const a = estimate(f);
  expect([a.t1('14099'), a.t1('14100'), a.t1('27'), a.t1('15000'), a.t1('22200'), a.t1('31000'), a.t1('42100')])
    .toEqual([500000, 450000, 450000, 450000, 6950, 4950, 11900]);
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 11900 });
  const b = estimate(f, {
    canadaWorkersBenefit: { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true, advancedBasic: z, advancedDisability: z },
    medicalExpenses: { expenses: '1000.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false },
  });
  expect([b.amount('3', 'Schedule 6'), b.t1('23600'), b.t1('45300'), b.t1('45200')]).toEqual([450000, 443050, 40500, 21677]);
  expect(b.outcome).toEqual({ kind: 'refund', amount: 50277 });
});

test.each([
  ['362707.26', '367137.76', 117293], ['362707.36', '367137.86', 117294], ['362707.38', '367137.88', 117295],
] as const)('T691 one cent below, at and above minimum tax with interest %s', (noSlip, interestExpenses, gross) => {
  // Taxable income = 4500 + interest - 69.50 - 22100 = 0. No partnership loss.
  // Row 97 = (half of (22100 + 69.50) - 177882) × 20.5%. Row 98 = half of round(16178.50 × 14.5%).
  const changes = { otherInterest: { noSlip, creditedNotReceived: z, onTaxRefund: z },
    investmentExpenses: { carryingCharges: z, interestExpenses, otherExpenses: z, meetsConditions: true } };
  const f = farm('4500.00');
  if (gross > 117294) {
    const answer = run(f, changes);
    expectNegativeBasic(answer);
    expect(answer).not.toHaveProperty('outcome');
    return;
  }
  const a = estimate(f, changes);
  const draft = createDraft(2025);
  draft.lines.push(...a.result.lines);
  expect(checkMinimumTax(draft, rates, false).part1).toMatchObject({ 1: 0, 8: 0, 11: 0, 57: 6950, 58: 0, 97: gross, 98: 117294, 103: 0 });
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: 11900 });
});

test('T929 row 4 counts profit and student row 5 recomputes CPP without taking the claim', () => {
  // 5,000 - 500 = 4,500 earned. CPP deduction 69.50. With 500 interest, net before
  // the claim is 4,930.50. One week adds min(430.50, 375) to 4,500 on row 11.
  const f = farm('5000.00', { expenses: { 9811: '500.00' } });
  for (const [schoolWeeks, claim] of [[0, 450000], [1, 487500]] as const) {
    const a = estimate(f, { disabilitySupports: { paid: '5000.00', reimbursed: z, schoolWeeks, meetsConditions: true, otherEarnedIncome: false },
      otherInterest: { noSlip: '500.00', creditedNotReceived: z, onTaxRefund: z } });
    expect(a.result.lines.find(r => r.ref.form === 'T929' && r.ref.line === '4')).toEqual({
      ref: { form: 'T929', line: '4' }, label: 'Enter your earned income', value: { kind: 'money', amount: 450000 },
      working: '$4,500.00 from employment, taxable awards and business profits. Exclude business losses',
      basis: [{ kind: 'line', ref: { form: 'T1', line: '14100' } }, { kind: 'input', name: 'disabilitySupports.otherEarnedIncome' }],
    });
    if (schoolWeeks) expect(a.amount('5', 'T929')).toBe(493050);
    expect([a.amount('12', 'T929'), a.t1('21500')]).toEqual([claim, claim]);
    const draft = createDraft(2025);
    draft.lines.push(...a.result.lines);
    expect(checkMinimumTax(draft, rates, false).part1[55]).toBe(claim);
  }
});

test('T778 includes the farm and Schedule 7 still uses the CRA limit', () => {
  // 2/3 × 4500 = 3000, under the child limit and expenses. Less 69.50 CPP and 200 RRSP.
  const a = estimate(farm('4500.00'), {
    dependentChildren: [{ netIncome: z, claim: 'none' }],
    childCare: { childrenBorn2019OrLater: 1, childrenBorn2009To2018: 0, expenses: '4000.00', otherPerson: null, meetsConditions: true },
    rrsp: { unusedContributions: z, contributionsMar4ToDec31of2025: '1000.00', contributionsJan1ToMar2of2026: z,
      deductionLimit: '200.00', amountToDeduct: null },
  });
  expect([a.amount('6', 'T778'), a.t1('21400'), a.t1('20800'), a.t1('23600')]).toEqual([300000, 300000, 20000, 123050]);
  expect(a.note('FARM_RRSP')?.message).toBe('Use your CRA deduction limit for 2025 on Schedule 7. Do not add this year’s farm profit to that limit.');
});

test('T1-M row 28 uses new job pay less 22215. Farm at the new location still stops', () => {
  // CPP Part 5: 4,500 job less 3,500 leaves 1,000. 1% = 10. Farm profit adds 119 payable.
  const movingExpenses = {
    oldHomeToNewWorkKm: '60', newHomeToNewWorkKm: '10', transportationAndStorage: '5000.00',
    travel: z, travelAccommodation: z, travelMeals: z, temporaryAccommodation: z, temporaryMeals: z, incidentalCosts: z,
    leaseCancellation: z, vacantHomeCosts: z, realEstateCommission: z, sellingLegalFees: z, advertising: z, otherSellingCosts: z,
    buyingLegalFees: z, transferTaxes: z, soldOldHomeBecauseOfMove: false, reimbursementNotInIncome: z, newWorkIncome: '4500.00',
    newWorkDeductions: z, meetsConditions: true,
  };
  const t4Slips = [{ box10: 'SK', box14: '4500.00', box16: '59.50', box16A: z, box18: null, box20: null, box22: null,
    box24: z, box26: '4500.00', box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false }];
  const f = farm('1000.00');
  const a = estimate(f, { t4Slips, movingExpenses });
  expect([a.amount('28', 'T1-M'), a.t1('21900'), a.t1('42100')]).toEqual([449000, 449000, 11900]);
  expect(run(f, { t4Slips, movingExpenses: { ...movingExpenses, meetsConditions: false } }))
    .toMatchObject({ status: 'unsupported', reasons: [{ code: 'MOVING_CONDITIONS' }] });
});

// T2042 pp. 2–3. Keep the form order even for codes ending in zero.
const receipts = [
  ['9371', 'Wheat'], ['9372', 'Oats'], ['9373', 'Barley'], ['9374', 'Mixed grains'],
  ['9375', 'Corn'], ['9376', 'Canola'], ['9377', 'Flaxseed'], ['9378', 'Soybeans'], ['9370', 'Grains and oilseeds'],
  ['9421', 'Fruit'], ['9422', 'Potatoes'], ['9423', 'Vegetables (not including potatoes)'], ['9424', 'Tobacco'],
  ['9420', 'Other crops'], ['9425', 'Greenhouse and nursery products'], ['9426', 'Forage crops or seeds'],
  ['9471', 'Cattle'], ['9472', 'Swine'], ['9473', 'Poultry'], ['9474', 'Sheep and lambs'],
  ['9470', 'Livestock and animal products revenue'], ['9476', 'Milk and cream (not including dairy subsidies)'],
  ['9477', 'Eggs for consumption'], ['9520', 'Other commodities'], ['9541', 'Dairy subsidies'],
  ['9542', 'Crop insurance'], ['9540', 'Other program payments'], ['9570', 'Rebates'],
  ['9601', 'Custom or contract work (includes machine rentals)'], ['9604', 'Insurance proceeds'],
  ['9605', 'Patronage dividends'], ['9600', 'Other income (specify):'],
] as const;
const spending = [
  ['9661', 'Containers and twine'], ['9662', 'Fertilizers and lime'], ['9663', 'Pesticides (herbicides, insecticides, fungicides)'],
  ['9664', 'Seeds and plants'], ['9711', 'Feed, supplements, straw, and bedding'], ['9712', 'Livestock purchased'],
  ['9713', 'Veterinary fees, medicine, and breeding fees'], ['9760', 'Repairs, licences, and insurance'],
  ['9764', 'Gasoline, diesel fuel, and oil'], ['9795', 'Building repairs and maintenance (includes fence repairs)'],
  ['9796', 'Clearing, levelling, and draining land'], ['9797', 'Crop insurance, Revenue Protection Program, and stabilization premiums'],
  ['9798', 'Custom or contract work (includes machine rentals)'], ['9799', 'Electricity'], ['9802', 'Heating fuel and curing fuel'],
  ['9803', 'Insurance program overpayment recapture'], ['9804', 'Insurance'], ['9805', 'Interest and bank charges'],
  ['9808', 'Office expenses'], ['9809', 'Professional fees (includes legal and accounting fees)'], ['9810', 'Property taxes'],
  ['9811', 'Rent (land, buildings, and pasture)'], ['9814', "Salaries, wages, and benefits (including employer's contributions)"],
  ['9820', 'Small tools'], ['9937', 'Mandatory inventory adjustment included in the previous year'],
  ['9938', 'Optional inventory adjustment included in the previous year'], ['9790', 'Total other expenses (see column 7 of Area A on page 5)'],
] as const;
const all = farm(z, {
  income: Object.fromEntries(receipts.map(([line]) => [line, '1.00'])),
  expenses: Object.fromEntries(spending.map(([line]) => [line, '2.00'])),
  inventory: stock('12.00', '27.00', '14.00'),
  homeOffice: { ...Object.fromEntries(Object.keys(home).map(key => [key, '1.00'])), personalPart: '3.00' },
});
const row = (line: string, label: string, amount: number, working: string, sources: string, form = 'T2042') => ({
  ref: { form, line }, label, value: { kind: 'money', amount }, working,
  basis: sources.split(' ').map(s => s.startsWith('@') ? { kind: 'input', name: s.slice(1) }
    : { kind: 'line', ref: { form: 'T2042', line: s } }),
});
const entered = (line: string, label: string, amount: number, field: string) =>
  row(line, label, amount, 'Entered on Form T2042', '@farming.' + field);
const blank = '. Any other line in this total is blank';
const repeat = (count: number, value: string) => Array(count).fill(value).join(' + ') + blank;
const farmLines = (a: ReturnType<typeof estimate>) => a.result.lines.filter(r => r.ref.form === 'T2042');

test('complete statement and transfers, inventory restores a loss, home claim limited to profit', () => {
  // (16 + 8 + 3 + 5) × $1 less 27 × $2 = -$22. MIA = min(22,12). OIA 14 ≤ FMV 27 - 12.
  // 4C = 4. Home 7 - 3 + 1 = 5, claim 4, carry 1. T1 net and CPP are zero.
  const a = estimate(all);
  expect(farmLines(a)).toEqual([
    ...receipts.map(([line, label]) => entered(line, label, 100, 'income.' + line)),
    row('9659', 'Gross income', 3200, repeat(32, '$1.00'), receipts.map(([line]) => line).join(' ')),
    row('4A', 'Gross income (line 9659 of Part 3)', 3200, 'Line 9659', '9659'),
    ...spending.map(([line, label]) => entered(line, label, 200, 'expenses.' + line)),
    row('4B', 'Subtotal of expenses', 5400, repeat(27, '$2.00'), spending.map(([line]) => line).join(' ')),
    row('9898', 'Total farm expenses', 5400, 'Line 4B' + blank, '4B'),
    row('9899', 'Net income (loss) before inventory adjustments', -2200, '$32.00 minus $54.00', '4A 9898'),
    row('9941', 'Optional inventory adjustment included in the current year', 1400,
      'Chosen amount, up to $27.00 minus $12.00 mandatory adjustment',
      '@farming.inventory.optional @farming.inventory.fairMarketValue 9899 @farming.inventory.purchasedValue @farming.method'),
    row('9942', 'Mandatory inventory adjustment included in the current year', 1200,
      'Lesser of the loss of $22.00 and purchased inventory of $12.00', '9899 @farming.inventory.purchasedValue @farming.method'),
    row('4C', 'Net income (loss) after inventory adjustments', 400, '-$22.00 + $14.00 + $12.00' + blank, '9899 9941 9942'),
    row('5A', 'Your share of amount 4C or the amount from your T5013 slip, Statement of Partnership Income',
      400, 'Sole owner. Use all of amount 4C', '4C @farming.meetsConditions'),
    row('5B', 'Total', 400, 'Amount 5A. Lines 9951 and 9974 are blank', '5A'),
    row('5C', 'Net income (loss) after adjustments', 400, 'Amount 5B. Line 9943 is blank', '5B'),
    entered('7A', 'Heat', 100, 'homeOffice.heat'), entered('7B', 'Electricity', 100, 'homeOffice.electricity'),
    entered('7C', 'Insurance', 100, 'homeOffice.insurance'), entered('7D', 'Maintenance', 100, 'homeOffice.maintenance'),
    entered('7E', 'Mortgage interest', 100, 'homeOffice.mortgageInterest'), entered('7F', 'Property taxes', 100, 'homeOffice.propertyTaxes'),
    entered('7G', 'Other expenses (specify):', 100, 'homeOffice.other'),
    row('7H', 'Subtotal', 700, repeat(7, '$1.00'), '7A 7B 7C 7D 7E 7F 7G'),
    entered('7I', 'Personal-use part of the business-use-of-home expenses', 300, 'homeOffice.personalPart'),
    row('7J', 'Subtotal', 400, '$7.00 minus $3.00', '7H 7I'),
    entered('7L', 'Amount carried forward from previous year', 100, 'homeOffice.carriedForward'),
    row('7M', 'Subtotal', 500, '$4.00 + $1.00' + blank, '7J 7L'),
    row('7N', 'Net income (loss) after adjustments (amount 5C) (if negative, enter "0")', 400, 'Amount 5C, not below zero', '5C'),
    row('7O', 'Business-use-of-home expenses available to carry forward', 100, '$5.00 minus $4.00, not below zero', '7M 7N'),
    row('7P', 'Allowable claim', 400, 'Lesser of $5.00 and $4.00', '7M 7N'),
    row('9945', 'Business-use-of-home expenses (amount 7P)', 400, 'Amount 7P', '7P'),
    row('9946', 'Your net income (loss)', 0, '$4.00 minus $4.00', '5C 9945'),
  ]);
  expect(a.result.lines.filter(r => r.ref.form === 'T1' && ['14099', '14100'].includes(r.ref.line))).toEqual([
    row('14099', 'Farming income Gross', 3200, 'Form T2042, line 9659', '9659', 'T1'),
    row('14100', 'Farming income Net', 0, 'Form T2042, line 9946', '9946', 'T1'),
  ]);
  expect(a.note('BUSINESS_HOME_CARRYFORWARD')).toMatchObject({ cra: 'T2042 amount 7O', field: 'farming.homeOffice',
    message: 'Keep a record of $1.00 in unused business-use-of-home expenses. You can carry them forward for this business if your workspace still qualifies.' });
  expect(a.outcome).toEqual({ kind: 'zero' });
});

test('no sales, optional stock only, no home or vehicle', () => {
  // No loss, so no mandatory adjustment. All of the $1 FMV may be included.
  const a = estimate(farm(z, { inventory: stock('1.00', '1.00', '1.00') }));
  expect(farmLines(a)).toEqual([
    row('9659', 'Gross income', 0, 'No amounts entered for this total', '@farming.income'),
    row('4A', 'Gross income (line 9659 of Part 3)', 0, 'Line 9659', '9659'),
    row('4B', 'Subtotal of expenses', 0, 'No amounts entered for this total', '@farming.expenses'),
    row('9898', 'Total farm expenses', 0, 'Line 4B' + blank, '4B'),
    row('9899', 'Net income (loss) before inventory adjustments', 0, '$0.00 minus $0.00', '4A 9898'),
    row('9941', 'Optional inventory adjustment included in the current year', 100,
      'Chosen amount, up to $1.00 minus $0.00 mandatory adjustment',
      '@farming.inventory.optional @farming.inventory.fairMarketValue 9899 @farming.inventory.purchasedValue @farming.method'),
    row('4C', 'Net income (loss) after inventory adjustments', 100, '$0.00 + $1.00' + blank, '9899 9941'),
    row('5A', 'Your share of amount 4C or the amount from your T5013 slip, Statement of Partnership Income',
      100, 'Sole owner. Use all of amount 4C', '4C @farming.meetsConditions'),
    row('5B', 'Total', 100, 'Amount 5A. Lines 9951 and 9974 are blank', '5A'),
    row('5C', 'Net income (loss) after adjustments', 100, 'Amount 5B. Line 9943 is blank', '5B'),
    row('9946', 'Your net income (loss)', 100, 'Amount 5C. Line 9945 is blank', '5C'),
  ]);
});

test('RC4060, T4002 chapters 1–3 and T2042. Complete questions and line help', () => {
  expect(farmProgramsQuestion).toBe(`Are you taking part in AgriStability or AgriInvest for 2025 and producing an allowable commodity?
- For AgriStability, count 2025 coverage, plans to participate and any interim payment or targeted advance for 2025.
- For AgriInvest, count an application you made or plan to make for 2025.
- An old account, a withdrawal or crop insurance alone does not count. Enter taxable Fund 2 withdrawals separately.
- Did you produce an allowable commodity such as grain or cattle? Check Guide RC4060, chapter 3. For AgriInvest, supply-managed products alone do not count. If you produced no allowable commodity, use T2042 and answer no.
- Answer yes only if both parts apply. If unsure, choose Unsure and check with your program office before entering amounts.`);
  expect(farmIncomeHelp).toBe(`Rent from land you rent out is rental income, not farm income, even if you are paid with a share of the crop.
- Use 9470 for beekeeping income and other livestock and animal products with no separate line.
- Use 9540 for other taxable program payments such as disaster aid or compensation for destroying livestock.`);
  expect(grainHelp).toBe(`On T2042, use lines 9371 to 9378 for the grains listed and 9370 for other grains and oilseeds. Put pulses on 9420. On T1163, use the commodity codes for Total A.
Enter the full ticket amount before costs were taken off. Claim eligible costs separately.
With accrual accounting, include all grain you sold in 2025, even if the ticket pays later. The points below are for the cash method.
- A storage ticket is not a sale. Include an ordinary cash purchase ticket in the year you receive it.
- A deferred cash purchase ticket pays without interest after the end of the year you delivered the grain. Include one for grain delivered in 2024. Leave out one for grain delivered in 2025, because it goes in your 2026 income.
- If you swapped a storage ticket for a cash purchase ticket, use the date of the swap as the delivery date.
- These deferral rules apply to wheat, oats, barley, rye, flaxseed and rapeseed (canola) grown in a designated area and delivered to a licensed primary or process elevator. All of Saskatchewan is a designated area.
- For another crop or buyer, a ticket with interest or any uncertainty, check CRA bulletin IT-184R or ask the CRA before continuing.`);
  expect(farmInventoryHelp).toBe(`With the cash method, fill this in if line 9899 of T2042 or line 9969 of T1163 is a loss or you choose to add inventory to income.
- For purchased stock, count feed, seed, fertilizer, fuel, cattle and other animals that you bought, paid for and still had at year-end, whatever year you bought them. Except for the animals in the last point, use the lower of what you paid and market value for each item or group. Add them up. Leave out seed already planted and fertilizer already applied. Enter zero if none.
- For total market value, include all farm stock at year-end, even crops you grew and standing crops. Do not count planted seed or applied fertilizer again.
- Enter any optional amount to add to income, or zero. It cannot be more than the total market value less the mandatory amount. If the mandatory amount is the same or higher, enter zero.
- Horses are valued differently. So are cattle registered under the Animal Pedigree Act if you chose this treatment on your return. If you bought one of these animals from a relative, a connected business or anyone else you did not deal with at arm's length, use the year the seller bought it and the price they paid. Otherwise use your own purchase year and price. You can use the cash cost even if the animal is now worth less. For a lower value or if you are unsure, check the charts in Guide T4002 or RC4060.`);
  const ask = (value: Fields) => {
    const checked = checkInput(entries(value));
    if (checked.status !== 'supported' || !checked.input.farming || checked.input.farming.agriPrograms) throw new Error('Expected a farm');
    return farmingConditionsQuestion(checked.input.farming, checked.input.t4aSlips);
  };
  const start = `Are these statements true for your farm? Answer no if any is false or you are unsure.
- I ran one farm in Saskatchewan for profit as its only owner. I can show how I intended to make a profit. My farm year ended on December 31, 2025.
- `;
  const cash = 'I counted income when received and costs when paid. I checked any prepaid costs and post-dated cheques. I put any 2024 amount from 9942 on 9937 and any 2024 amount from 9941 on 9938.';
  const accrual = 'I counted income when earned and expenses when incurred, even if paid later. I checked any prepaid costs. I worked out the cost of goods sold separately, including changes in stock, using Guide T4002.';
  const common = `
- I used one method for farm income tax throughout. If I farmed last year, I used the same method then. I included all taxable farm income once, even small payments with no AGR-1 slip.
- Apart from crop shares for rent, I included the market value of any products I normally sell that I gave away or traded. If I rented land to another farmer, I reported rent separately as rental income, even if paid in crops.
- If I paid rent with a share of my crop, I included its market value in both income and rent or left it out of both.
- I checked the reporting year for any deferred grain tickets. I reported all my 2025 livestock sales and payments for destroyed animals in 2025, even if I sold because of drought or flooding. I had none put off from an earlier year.
- I left out any loans on unsold crops. I excluded any sales taxes from income. If I received a rebate, grant or assistance for line 9570, I reduced the related expense or asset cost first. I put any remainder on 9570.`;
  expect(ask(farm('1.00', { method: 'accrual' }))).toBe(start + accrual + common);
  expect(ask(farm('1.00', { expenses: { 9820: z }, homeOffice: home }))).toBe(start + cash + common);
  expect(ask(all)).toBe(start + cash + common + `
- I used 9470 only for livestock and animal products with no separate line, including any beekeeping income.
- I used 9542 only for government crop loss insurance.
- I used 9540 for other taxable program payments such as disaster aid or compensation for destroying livestock. I left out any dairy subsidies and government crop insurance from that line.
- Any custom work or machine rentals on 9601 were a side activity of this farm. I did not run a separate business for them.
- I used 9604 only for private insurance covering goods for sale, items already expensed or damage to depreciable property. For damage to depreciable property, I spent the full payment on repairs within a reasonable time. I received no payment to replace depreciable property.
- I included only taxable farm patronage dividends on 9605. I checked any tax-deferred shares and left out dividends on personal purchases.
- Other income on 9600 is farm income with no separate line. I checked any timber, mineral or surface payments for capital amounts.
- I valued any stock using Guide T4002, including any horses or designated cattle.
- I claimed only reasonable costs to earn farm income, once each. I removed any GST/HST I claimed back. I left out capital purchases and improvements. Outside the home section I entered only the farm share.
- I kept any farm machinery costs separate from road vehicle costs. I used the vehicle section for any road vehicle claim and the home section for any farmhouse claim.
- I bought any feed, supplements, straw or bedding I claimed. I left out anything I grew myself.
- On 9795 I claimed only repairs and maintenance for farm buildings or fences. I left out my own labour.
- I checked eligible land work and amounts paid under Guide T4002. I excluded rented-out land, paved roads and capital equipment such as well pumps.
- I kept private insurance out of the crop and program premiums on 9797.
- I entered only insurance program overpayments I had to repay. I checked box 17 if I received an AGR-1 slip.
- I used 9804 for deductible farm premiums outside the machinery, crop program and vehicle lines. I checked the limits on any life insurance used as loan security.
- I claimed only farm interest and bank charges. I checked the limit for any vacant land. I excluded loan principal and interest on personal borrowing, vehicles or money borrowed to pay overdue income taxes.
- I used 9808 for small office items, leaving out furniture and equipment.
- I claimed outside professional services for the farm. I left out fees for capital purchases and for tax, CPP or EI objections and appeals.
- I excluded any land drainage loan payments from property taxes.
- Rent was for land, buildings or pasture used on this farm.
- I excluded my own pay and unpaid work. Any wages for my children or spouse or common-law partner were reasonable for necessary work, paid, documented and reported on a T4. I excluded board and lodging for my spouse or common-law partner and dependent children.
- Each tool on 9820 cost less than $500.00. I did not also claim depreciation on it.
- I used 9790 only for other eligible costs with no separate line. I applied the limits in Guide T4002 first.
- Either my home workspace is my main place of business, or I use it only to earn business income and regularly meet clients, customers or patients there on an ongoing basis.
- I entered home costs before personal use. I calculated the personal part on a reasonable basis such as floor area.
- For shared rooms I allowed only the business hours out of each day. I adjusted for any part weeks or years.
- I left mortgage principal out of mortgage interest.
- Other home costs, such as rent, relate to the workspace.
- I brought forward only unused eligible home costs from this business for 2024.`);
});

const car = { businessKm: '1', totalKm: '2', fuel: '50.00', insurance: z, licence: z, maintenance: z, electricity: z,
  other: z, interest: null, parking: '1.00', supplementaryInsurance: z, cca: null, lease: null, meetsConditions: true };
const vehicle = { ...car, interest: { amount: '350.01', vehicle: 'passengerAfter2023', days: 30 },
  cca: { class: '10', passenger: true, openingUcc: '1000.00', costBeforeTax: z, cost: z, days: 365, claim: null } };
const equipment = { days: 365, classes: [{ class: '8', openingUcc: '1000.00', additions: z, claim: null }], meetsConditions: true };
const business = { kind: 'business', sales: '5000.00', otherIncome: z, goodsSold: null, meetsConditions: true, homeOffice: null,
  expenses: { advertising: z, meals: z, badDebts: z, insurance: z, interestAndBankCharges: z, taxesLicencesMemberships: z,
    office: z, supplies: z, professionalFees: z, management: z, rent: z, repairs: z, salaries: z, propertyTaxes: z,
    travel: z, utilities: z, fuel: z, delivery: z, other: z } };

test('T2042 pp. 3, 5, 7–8. Shared equipment and vehicle charts use the farm form', () => {
  // B18 = 350/30 × 30. A13 = (350 + 50)/2, plus 1 parking = 201.
  // Class 8 = 20% of 1000. Class 10 = 30% of 1000, half personal. Net = 5000 - 201 - 350.
  const costs = { businessVehicle: vehicle, businessCca: equipment };
  const a = estimate(farm('5000.00'), costs);
  expect([a.amount('Chart B 18'), a.amount('Chart A 16'), a.amount('9819'), a.amount('4B'), a.amount('21', 'T2042', 'Area A, Class 8'),
    a.amount('21', 'T2042', 'Area A, Class 10'), a.amount('ii', 'T2042', 'Area A'), a.amount('9936'), a.amount('9898'), a.t1('14100')])
    .toEqual([35000, 20100, 20100, 20100, 20000, 30000, 50000, 35000, 55100, 444900]);
  expect(a.result.lines.some(r => r.ref.form === 'T2125')).toBe(false);
  expect(farmLines(a).filter(r => ['Chart A 1', 'Chart A 2', 'Chart A 3', 'Chart B 17', '9819', '9936', '9898'].includes(r.ref.line))).toEqual([
    { ref: { form: 'T2042', line: 'Chart A 1' }, label: 'Kilometres you drove in the tax year to earn farming income',
      value: { kind: 'count', count: 1 }, working: 'Business kilometres', basis: [{ kind: 'input', name: 'businessVehicle.businessKm' }] },
    { ref: { form: 'T2042', line: 'Chart A 2' }, label: 'Total kilometres you drove in the tax year',
      value: { kind: 'count', count: 2 }, working: 'Total kilometres', basis: [{ kind: 'input', name: 'businessVehicle.totalKm' }] },
    row('Chart A 3', 'Fuel and oil', 5000, 'Entered on Form T2042', '@businessVehicle.fuel'),
    row('Chart B 17', 'Total interest payable (accrual method) or paid (cash method) in the fiscal period',
      35001, 'Entered on Form T2042', '@businessVehicle.interest.amount'),
    { ref: { form: 'T2042', line: '9819' }, label: 'Motor vehicle expenses (not including CCA) (amount 16 of Chart A)',
      value: { kind: 'money', amount: 20100 }, working: 'Chart A amount 16',
      basis: [{ kind: 'line', ref: { form: 'T2042', line: 'Chart A 16' } }, { kind: 'input', name: 'businessVehicle.meetsConditions' }] },
    { ref: { form: 'T2042', line: '9936' }, label: 'Capital cost allowance (CCA)', value: { kind: 'money', amount: 35000 },
      working: 'Area A amount ii minus $150.00 of personal use. Business share is 1/2 of vehicle column 21, rounded to cents',
      basis: [{ kind: 'line', ref: { form: 'T2042', part: 'Area A', line: 'ii' } },
        { kind: 'line', ref: { form: 'T2042', part: 'Area A, Class 10', line: '21' } },
        ...['businessKm', 'totalKm', 'meetsConditions'].map(k => ({ kind: 'input', name: 'businessVehicle.' + k }))] },
    row('9898', 'Total farm expenses', 55100, '$201.00 + $350.00' + blank, '4B 9936'),
  ]);
  expect(a.note('FARM_OMISSIONS')?.message).toBe('Check for costs you left out, including vehicle costs and depreciation on tractors, combines, buildings or quota. Eligible claims may reduce tax or CPP. Check the Saskatchewan farm and small business capital gains tax credit and the final return of fuel charge proceeds to farmers credit on line 47556. This estimate leaves both out. A fuel charge credit you claim also counts as income.');
  const parsed = checkInput(entries(farm('5000.00'), costs));
  if (parsed.status !== 'supported' || !parsed.input.businessCca || !parsed.input.businessVehicle) throw new Error('Expected both claims');
  const { businessCca, businessVehicle } = parsed.input;
  const ccaText = businessCcaConditionsQuestion(businessCca, 'T2042');
  expect(ccaText.split('\n')).toContain('- I checked the class for each farm purchase. I used the farm depreciation section for any tractors, combines, Class 6 farm buildings, fences, dugouts or classes with sales that I entered. I left out quota.');
  expect(ccaText.split('\n')).toContain('- Each opening balance comes from column 19 of Area A on my 2024 Form T2042. I still owned equipment in that class when my 2025 business year ended.');
  const carText = businessVehicleConditionsQuestion(businessVehicle, 'T2042');
  expect(carText.split('\n')).toContain('- I kept the class and whole-vehicle balance from Area A, column 19 of my 2024 Form T2042. This balance covers only this vehicle. If that form shows no balance for it, leave out this claim.');
  expect(carText.split('\n')).toContain('- I excluded personal trips and commuting. If I lived off the farm, I left out trips between home and the farm. Trips to get farm supplies or parts or to deliver grain count.');
  expect(carText.split('\n')).toContain('- I used only farm trips for business kilometres. I left farm machinery out of this chart and did not count any vehicle costs again on lines 9760 or 9764.');
  expect(businessVehicleConditionsQuestion({ ...businessVehicle, cca: null }, 'T2042').split('\n')[0])
    .toBe('Can you confirm these statements? Answer no if any is false or you are unsure. Check Guide T4002, line 9819.');
  expect(ccaText + carText).not.toContain('T2125');
});

test('Chart C is on T2042, and Area B includes only equipment purchases', () => {
  // 30-day lease limit = 1,100 × 1.11. Chart C 27 = 42,180 × 850 / (60,000 × .85) = 703.
  // Chart A = (703 + 50)/2 + 1 = 377.50. Class 8 CCA = 500 × 1.5 × 20% = 150.
  const businessVehicle = { ...car, lease: { charges: '850.00', deductedBefore: z, daysLeased: 30, listPrice: '60000.00', year: 2025 } };
  const businessCca = { ...equipment, classes: [{ class: '8', additions: '500.00', openingUcc: z, claim: null }] };
  const a = estimate(farm('5000.00'), { businessVehicle, businessCca });
  expect([a.amount('25', 'T2042', 'Chart C'), a.amount('28', 'T2042', 'Chart C'), a.amount('9819'),
    a.amount('9925', 'T2042', 'Area B'), a.amount('9936'), a.t1('14100')]).toEqual([122100, 70300, 37750, 50000, 15000, 447250]);
  expect(farmLines(a).find(r => r.ref.line === '9936')).toEqual({
    ref: { form: 'T2042', line: '9936' }, label: 'Capital cost allowance (CCA)', value: { kind: 'money', amount: 15000 },
    working: 'Area A amount ii. Personal use and business-use-of-home CCA are already excluded',
    basis: [{ kind: 'line', ref: { form: 'T2042', part: 'Area A', line: 'ii' } }, { kind: 'input', name: 'businessCca.meetsConditions' }],
  });
  for (const [line, label, field, kind, amount] of [
    ['20', 'Total lease charges incurred in your current fiscal period for the vehicle', 'charges', 'money', 85000],
    ['21', 'Total lease payments deducted before your current fiscal period for the vehicle', 'deductedBefore', 'money', 0],
    ['22', 'Total number of days the vehicle was leased in your current and previous fiscal periods', 'daysLeased', 'count', 30],
    ['23', "Manufacturer's list price", 'listPrice', 'money', 6000000],
  ] as const) {
    expect(farmLines(a).find(r => r.ref.part === 'Chart C' && r.ref.line === line)).toEqual({
      ref: { form: 'T2042', part: 'Chart C', line }, label, value: kind === 'money' ? { kind, amount } : { kind, count: amount },
      working: kind === 'money' ? 'Entered on Form T2042' : 'Cumulative days leased',
      basis: [{ kind: 'input', name: 'businessVehicle.lease.' + field }],
    });
  }
  expect(JSON.stringify(farmLines(a))).not.toContain('T2125');
});

test.each(['5000.00', '3000.00'])('T4002 p. 13, late slip with %s reported earlier and a different current business', t4aReportedEarlier => {
  const t4aSlips = [{ hasOtherBoxes: false, box048: '5000.00' }];
  const lateBusiness = { ...business, sales: z, t4aReportedEarlier };
  const lateFarm = farm(z, { method: 'accrual', t4aReportedEarlier });
  const stop = { code: 'MULTIPLE_BUSINESSES', field: 'farming', cra: 'Forms T2042 and T2125',
    message: 'BrightTax cannot combine a farm and another business, even if one only has fees or commissions from an earlier year. When you prepare your return, leave out any amount you already reported and include all other income from both.' };
  expect(run(farm('90000.00'), { selfEmployment: lateBusiness, t4aSlips })).toEqual({ status: 'unsupported', reasons: [stop] });
  // A partially reported farm slip also leaves fees unaccounted for on 9601.
  const reasons = t4aReportedEarlier === '5000.00' ? [stop] : [stop, { code: 'T4A_048_SALES' }];
  expect(run(lateFarm, { selfEmployment: business, t4aSlips })).toMatchObject({ status: 'unsupported', reasons });
});

test('one active statement only, no duplicate vehicle costs or empty second business', () => {
  expect(run(farm('1.00'), { selfEmployment: business })).toMatchObject({ status: 'unsupported', reasons: [{ code: 'MULTIPLE_BUSINESSES',
    message: 'BrightTax cannot combine a farm and another business. Include both when you prepare your return.' }] });
  const selfEmployment = { ...business, sales: z, meetsConditions: false };
  const empty = farm(z, { meetsConditions: false });
  const costs = { businessVehicle: car };
  expect(run(empty, { selfEmployment: business, ...costs })).toEqual(run(null, { selfEmployment: business, ...costs }));
  expect(run(farm('100.00'), { selfEmployment, ...costs })).toEqual(run(farm('100.00'), costs));
  expect(run(empty, { selfEmployment, ...costs }).status).toBe('invalid');
  expect(run(farm(), costs)).toMatchObject({ status: 'invalid', problems: [{ field: 'farming.inventory' }] });
  const a = run(farm('199.99', { inventory: stock() }), { businessCca: equipment });
  expect(a).toMatchObject({ status: 'unsupported', reasons: [{ code: 'FARM_LOSS', message: expect.stringContaining('smaller depreciation claim') }] });
  for (const extra of [{ businessCca: { ...equipment, meetsConditions: false } }, { businessVehicle: { ...vehicle, meetsConditions: false } }]) {
    expect(run(farm('5000.00'), extra)).toMatchObject({ status: 'unsupported', reasons: [{ cra: expect.stringContaining('T2042') }] });
  }
  expect(run(farm(max, { expenses: { 9811: max } }), { businessCca: equipment })).toMatchObject({
    status: 'invalid', problems: [{ field: 'farming.expenses' }],
  });
});

test('AgriStability stops before a second business or unallocated T4A fees', () => {
  const a = run({ agriPrograms: true }, { selfEmployment: business, t4aSlips: [{ hasOtherBoxes: false, box048: '6000.00' }] });
  expect(a).toMatchObject({ status: 'unsupported', reasons: [{ code: 'FARM_PROGRAMS' }] });
  expect(a).not.toHaveProperty('result');
});

test('T4002 line 9942 allows a purchased horse at cash cost even above market', () => {
  // $100 paid for a horse, no sales. MIA is min(100 loss, 100 cost) = 100.
  // The most on 9941 is max(0, FMV - 100). No negative optional amount is required.
  const claim = (market: string, optional = z) => farm(z, { expenses: { 9712: '100.00' },
    inventory: stock('100.00', market, optional) });
  for (const market of [z, '60.00', '99.99', '100.00']) {
    const a = estimate(claim(market));
    expect([a.amount('9899'), a.amount('9942'), a.amount('4C'), a.t1('14100')]).toEqual([-10000, 10000, 0, 0]);
    expect(run(claim(market, '0.01'))).toMatchObject({ status: 'invalid', problems: [{ field: 'farming.inventory.optional' }] });
  }
  expect(estimate(claim('100.01', '0.01')).t1('14100')).toBe(1);
  // A smaller loss caps 9942. FMV 60 minus MIA 40 leaves $20 for 9941.
  const smaller = estimate({ ...claim('60.00', '20.00'), income: { 9471: '60.00' } });
  expect([smaller.amount('9942'), smaller.amount('9941'), smaller.t1('14100')]).toEqual([4000, 2000, 2000]);
});

test('a cash loss only suggests more inventory when there is room on 9941', () => {
  // $10 paid, purchased stock $4 and total stock $5. MIA $4, optional room $1.
  const f = farm(z, { expenses: { 9711: '10.00' } });
  const why = 'A farm loss remains after inventory adjustments. How much you can deduct depends on whether farming was your main source of income. Check Chapter 5 of Guide T4002 or ask the CRA before claiming the loss. https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-8.html';
  const more = ' With the cash method, you can also choose to add inventory to income, up to its market value. You deduct that amount next year.';
  for (const [optional, hint] of [['0.99', more], ['1.00', '']] as const) {
    expect(run({ ...f, inventory: stock('4.00', '5.00', optional) })).toMatchObject({
      status: 'unsupported', reasons: [{ code: 'FARM_LOSS', message: why + hint }],
    });
  }
  expect(run({ ...f, method: 'accrual' })).toMatchObject({ status: 'unsupported', reasons: [{ code: 'FARM_LOSS', message: why }] });
});

test('T4A box 048 totals must fit either incidental farm work on 9601 or T2125 sales', () => {
  // $600 plus $399.99, $400 or $400.01 compared to $1,000 on 9601 or 8000.
  const f = farm(z, { income: { 9371: '500.00', 9601: '1000.00' } });
  const sole = { ...business, sales: '1000.00' };
  const fees = (box048: string) => ({ t4aSlips: [{ box048: '600.00', hasOtherBoxes: false }, { box048, hasOtherBoxes: false }] });
  for (const amount of ['399.99', '400.00', '400.01']) {
    const slips = fees(amount);
    expect(run(null, slips)).toMatchObject({ status: 'unsupported', reasons: [{ code: 'T4A_048_SALES', cra: 'T4A box 048 and T2125 line 8000' }] });
    if (amount === '400.01') {
      const a = run(f, slips);
      expect(a).toMatchObject({ status: 'unsupported', reasons: [{ code: 'T4A_048_SALES', cra: 'T4A box 048 and T2042 line 9601',
        message: 'Check your T4A slips and farm work on line 9601 before GST/HST. BrightTax cannot combine a farm with a separate business. Check all fees received in 2025.' }] });
      expect(a).not.toHaveProperty('result');
      expect(run(null, { ...slips, selfEmployment: sole })).toMatchObject({ status: 'unsupported', reasons: [{ code: 'T4A_048_SALES' }] });
    } else {
      // Only the statement adds income. The fee slips do not add a second copy.
      expect(estimate(f, slips).t1('15000')).toBe(150000);
      expect(estimate(null, { ...slips, selfEmployment: sole }).t1('15000')).toBe(100000);
    }
  }
  expect(run(farm('5000.00'), fees(z))).toMatchObject({ status: 'unsupported', reasons: [{ cra: 'T4A box 048 and T2042 line 9601' }] });
  expect(run(f, { t4aSlips: [{ box020: '0.01', hasOtherBoxes: false }] })).toMatchObject({
    status: 'unsupported', reasons: [{ code: 'T4A_020_SALES' }],
  });
  const checked = checkInput(entries(f, fees('400.00')));
  if (checked.status !== 'supported' || !checked.input.farming || checked.input.farming.agriPrograms) throw new Error('Expected a farm');
  const { farming, t4aSlips } = checked.input;
  const question = farmingConditionsQuestion(farming, []);
  expect(farmingConditionsQuestion(farming, t4aSlips)).toBe(question + '\n- I included the full amount of every T4A box 048 on 9601 before GST/HST.');
  expect(farmingConditionsQuestion(farming, [{ box048: null }, { box048: ZERO }])).toBe(question);
});

test('T4002 p. 13, only a late slip with no current farm has the short confirmation', () => {
  const late = farm(z, { method: 'accrual', t4aReportedEarlier: '20000.00' });
  const fees = { t4aSlips: [{ box048: '20000.00', hasOtherBoxes: false }] };
  const ask = (f: Fields, changes: Fields = {}) => {
    const checked = checkInput(entries(f, { ...fees, ...changes }));
    if (checked.status !== 'supported') throw new Error(JSON.stringify(checked));
    return lateT4aConditionsQuestion(checked.input);
  };
  expect(ask(late)).toBe(`Are these statements true? Answer no if any is false or you are unsure.
- I had no activity on this farm in 2025.
- I reported the full amount of my T4A box 048 fees in an earlier year.
- I checked the amount I reported earlier against my previous returns.`);
  for (const lossType of [null, 'unsure', 'personal']) {
    expect(run({ ...late, lossType, meetsConditions: false }, fees)).toMatchObject({ status: 'unsupported', reasons: [{ code: 'FARM_CONDITIONS' }] });
  }
  expect(ask(late, { businessVehicle: car })).toBeNull();
  expect(ask(late, { businessCca: equipment })).toBeNull();
  expect(ask(late, { farmCca: { ...equipment, classes: [{ class: '8', openingUcc: '10.00', additions: z, claim: z,
    dispositions: [], hasPropertyAtYearEnd: true }] } })).toBeNull();
  const current = { ...late, income: { 9371: '90000.00' } };
  expect(ask(current)).toBeNull();
  const a = estimate(current, fees);
  expect(a.result).toEqual(estimate(farm('90000.00', { method: 'accrual' })).result);
  expect(a.t1('14100')).toBe(9000000);
  expect(a.note('T4A_REPORTED_EARLIER')).toEqual({ field: 't4aSlips', code: 'T4A_REPORTED_EARLIER', cra: 'T4002 page 13',
    message: 'Write a letter for the CRA showing the amount and the year you reported it. Identify the T4A slip for each amount. You can include the letter with a paper return. If you file electronically, keep it in case the CRA asks.' });
});

test('T2042 line 9601 covers only the balance of the box 048 slips', () => {
  const fees = { t4aSlips: [{ box048: '3999.99', hasOtherBoxes: false }, { box048: '2000.01', hasOtherBoxes: false }] };
  const f = farm(z, { method: 'accrual', income: { 9601: '4500.00' } });
  const before = estimate(f);
  // $6,000 less $1,500 reported earlier leaves $4,500. Unpaid work can make this year's fees higher.
  for (const t4aReportedEarlier of ['1500.00', '1500.01', '5999.99', '6000.00']) {
    const a = estimate({ ...f, t4aReportedEarlier }, fees);
    expect(a.result).toEqual(before.result);
    expect(a.amount('9601')).toBe(450000);
  }
  for (const t4aReportedEarlier of [undefined, null, z, '1499.99']) {
    expect(run({ ...f, t4aReportedEarlier }, fees)).toMatchObject({ status: 'unsupported', reasons: [{ code: 'T4A_048_SALES',
      message: 'Check your T4A slips and farm work on line 9601 before GST/HST. BrightTax cannot combine a farm with a separate business. If you count income when earned, include all fees earned in 2025, even if unpaid. Enter any part of the slips you reported in an earlier year separately. Do not count it again.' }] });
  }
  const checked = checkInput(entries({ ...f, t4aReportedEarlier: '1500.00' }, fees));
  if (checked.status !== 'supported' || !checked.input.farming || checked.input.farming.agriPrograms) throw new Error('Expected a farm');
  const { farming, t4aSlips } = checked.input;
  const base = checkInput(entries(f));
  if (base.status !== 'supported' || !base.input.farming || base.input.farming.agriPrograms) throw new Error('Expected a farm');
  expect(farmingConditionsQuestion(farming, t4aSlips)).toBe(farmingConditionsQuestion(base.input.farming, []) +
    '\n- My T4A box 048 fees were for this farm. On line 9601 before GST/HST, I included all fees earned in 2025, even if unpaid. I left out any fees I reported in an earlier year.' +
    '\n- I checked the amount I reported earlier against my previous returns.');
  const field = 'farming.t4aReportedEarlier';
  const invalid = (message: string) => ({ status: 'invalid', problems: [{ field, message }] });
  expect(run({ ...f, t4aReportedEarlier: '6000.01' }, fees)).toEqual(invalid('The amount reported earlier cannot exceed the total of box 048 on your T4A slips.'));
  expect(run({ ...f, t4aReportedEarlier: '0.01' })).toEqual(invalid('Enter the T4A slip showing box 048 before entering fees reported earlier.'));
  expect(run({ ...f, method: 'cash', t4aReportedEarlier: '1500.00' }, fees)).toEqual(invalid('Leave the amount reported earlier blank if you count income when received.'));
  for (const method of ['cash', 'accrual']) {
    expect(run({ ...f, method, agriPrograms: true, t4aReportedEarlier: '0.01' }, fees)).toEqual(
      invalid('For T1163, leave this amount blank. Confirm the year you earned the fees in the farm statements.'));
    const entry = { ...f, method };
    for (const t4aReportedEarlier of [null, z]) expect(run({ ...entry, t4aReportedEarlier })).toEqual(run(entry));
  }
});

test('T4A box 030 already on 9605 leaves box 022 on 43700', () => {
  // The $200 co-op dividend is in farm income once. With no other income, the $15 withheld is refunded.
  const f = farm(z, { income: { 9605: '200.00' } });
  const slip = { box022: '15.00', hasOtherBoxes: false };
  const a = estimate(f, { t4aSlips: [slip] });
  expect([a.t1('14099'), a.t1('14100'), a.t1('15000'), a.t1('43700')]).toEqual([20000, 20000, 20000, 1500]);
  expect(a.outcome).toEqual({ kind: 'refund', amount: 1500 });
  // Unreported 030, or another unsupported amount such as 129, still needs a yes.
  for (const entry of [null, f]) expect(run(entry, { t4aSlips: [{ ...slip, hasOtherBoxes: true }] }))
    .toMatchObject({ status: 'unsupported', reasons: [{ code: 'T4A_OTHER_BOXES' }] });
});

test('northern farmer uses T929 before T2222 and the filed net income for the 20% limit', () => {
  // $4,500 farm profit + $500 interest - $69.50 CPP = $4,930.50 before supports.
  // T929 row 11 = $4,500 + $375. Claim $1,000, leaving $3,930.50.
  // T2222: min(365 × $11, 20% × $3,930.50) = $786.10. Taxable $3,144.40.
  const changes = {
    northernResidents: { qualifies: true, daysA: 365, daysB: 0, additionalDaysA: 0, additionalDaysB: 0, travellers: [], board: null },
    disabilitySupports: { paid: '1000.00', reimbursed: z, schoolWeeks: 1, meetsConditions: true, otherEarnedIncome: false },
    otherInterest: { noSlip: '500.00', creditedNotReceived: z, onTaxRefund: z },
  };
  const a = estimate(farm('5000.00', { expenses: { 9811: '500.00' } }), changes);
  expect([a.amount('4', 'T929'), a.amount('5', 'T929'), a.amount('11', 'T929'), a.t1('21500'), a.t1('23600')])
    .toEqual([450000, 493050, 487500, 100000, 393050]);
  expect([a.amount('11', 'T2222'), a.amount('12', 'T2222'), a.amount('13', 'T2222'), a.t1('25500'), a.t1('26000')])
    .toEqual([401500, 78610, 78610, 78610, 314440]);
  const draft = createDraft(2025);
  draft.lines.push(...a.result.lines);
  expect(checkMinimumTax(draft, rates, false).part1).toMatchObject({ 1: 314440, 8: 0, 55: 100000, 57: 6950, 62: 78610 });
  // D1 p. 9: $4,500 working income clears $4,390. No phaseout. 25% of 21500 less $119 CPP.
  expect([a.t1('45200'), a.t1('42100')]).toEqual([25000, 11900]);
  expect(a.outcome).toEqual({ kind: 'refund', amount: 13100 });
  // An unclassified loss after stock is refused before the T929 pre-pass or T2222 can use it.
  expect(run(farm('499.99', { expenses: { 9811: '500.00' }, inventory: stock() }), changes))
    .toMatchObject({ status: 'unsupported', reasons: [{ code: 'FARM_LOSS' }] });
});

test('farm profit and federal supplements keep the T929 row 5 calculation separate from the filed return', () => {
  // #189. Age over 70, no CPP. $87,000 farm + $6,000 OAS + $1,000 supplement = $94,000.
  // Without supports, subtract 15% of $546. Filed 23400 is $93,000, so 25000 stays $1,000.
  const a = estimate(farm('87000.00'), {
    birthYear: 1950, t4aOas: { box18: '6000.00', box20: null, box21: '1000.00', box22: null },
    disabilitySupports: { paid: '1000.00', reimbursed: z, schoolWeeks: 1, meetsConditions: true, otherEarnedIncome: false },
  });
  expect([a.amount('4', 'T929'), a.amount('5', 'T929'), a.t1('23400'), a.t1('23500'), a.t1('25000'), a.t1('26000')])
    .toEqual([8700000, 9391810, 9300000, 0, 100000, 9200000]);
});

test('T1A checks use farm profit against rental losses but still need a loss classification', () => {
  // Rent $100 less $600 = -$500. Exactly $500 farm profit covers it, $499.99 falls short.
  const rent = (grossRents: string) => ({ rentalIncome: { grossRents, otherIncome: z, personalPortion: z, meetsConditions: true,
    expenses: { advertising: z, insurance: z, interestAndBankCharges: z, office: z, professionalFees: z, management: z,
      repairs: '600.00', salaries: z, propertyTaxes: z, travel: z, utilities: z, other: z } } });
  expect(estimate(farm('500.00'), rent('100.00')).t1('15000')).toBe(0);
  expect(run(farm('499.99'), rent('100.00'))).toMatchObject({ status: 'unsupported', reasons: [{ code: 'RENTAL_LOSS_CARRY' }] });
  // $500 rental profit cannot change the chief-source question for a one-cent loss at 4C.
  expect(run(farm('499.99', { expenses: { 9811: '500.00' }, inventory: stock() }), rent('1100.00')))
    .toMatchObject({ status: 'unsupported', reasons: [{ code: 'FARM_LOSS' }] });
});
