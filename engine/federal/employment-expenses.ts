// T777 E (25) pages 1–3 and 5000-R E (25) page 4. Checked 2026-12-23.
// See docs/employment-expenses-2025.md for scope and source links.
import type { AddedLine } from '../added-lines';
import type { Draft } from '../draft';
import { EntryError } from '../entry-error';
import type { EmploymentExpenses } from '../input/sections/employmentExpenses';
import type { RateFile } from '../rate-file';
import { add, cents, ZERO, type Cents, floorAtZero, minCents, multiplyDivide, subtract } from '../money';
import { applyRate } from '../rate';
import { UnsupportedError } from '../unsupported-error';
import { FED_LINES } from './fed-lines';
import { addLines, federalRates, show, worksheet, type LineAmount, type Worksheet } from './worksheet';

const input = (key: string) => ({ input: 'employmentExpenses.' + key });
const total = (parts: readonly { amount: Cents }[]) => parts.reduce((n, p) => n + BigInt(p.amount), 0n);
function sum(form: Worksheet, line: string, label: string, parts: LineAmount[]) {
  if (total(parts) > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new EntryError('employmentExpenses', 'The expenses total more than this calculator can handle. Check the amounts.');
  }
  return addLines(form, line, label, parts);
}

function vehicleExpenses(form: Worksheet, vehicle: NonNullable<EmploymentExpenses['vehicle']>) {
  const { workKm, totalKm, reimbursements } = vehicle;
  const r18 = form.count('18', 'Enter the number of kilometres you drove in the tax year to earn employment income.',
    workKm, 'Work kilometres', [input('vehicle.workKm')]);
  const r19 = form.count('19', 'Enter the total number of kilometres you drove in the tax year.',
    totalKm, 'Total kilometres', [input('vehicle.totalKm')]);
  const cost = (line: string, label: string, key: 'fuel' | 'maintenance' | 'insurance' | 'licence' | 'other') =>
    form.money(line, label, vehicle[key], 'Amount entered', [input('vehicle.' + key)]);
  const r29 = sum(form, '29', 'Add lines 21 to 28.', [
    cost('21', 'Fuel (such as gasoline, propane, and oil) and electricity', 'fuel'),
    cost('22', 'Maintenance and repairs', 'maintenance'),
    cost('23', 'Insurance', 'insurance'),
    cost('24', 'Licence and registration', 'licence'),
    cost('28', 'Other expenses (specify):', 'other'),
  ]);
  // Like 5000-D1 line 30000 worksheet row 7, show the fraction in the product.
  const r30 = form.money('30', 'Employment-use portion', multiplyDivide(r29.amount, cents(workKm), cents(totalKm)),
    `Line 20 (Line 18 divided by line 19) is ${workKm}/${totalKm}. Multiply by ${show(r29.amount)} and round once to cents`, [r18, r19, r29]);
  const r31 = form.money('31', 'Enter the total of all rebates, motor vehicle allowances, and reimbursements for motor vehicle expenses you received that are not included in income (do not include any repayments you used to calculate your leasing costs on line 27 of the previous page).',
    reimbursements, 'Amount entered', [input('vehicle.reimbursements')]);
  if (r31.amount > r30.amount) throw new UnsupportedError({
    code: 'NEGATIVE_VEHICLE_EXPENSES', field: input('vehicle.reimbursements').input, cra: 'T777 line 32',
    message: 'Vehicle rebates, allowances and reimbursements exceed the work share of costs. Check the amounts with the CRA.',
  });
  const r32 = form.money('32', 'Allowable motor vehicle expenses', subtract(r30.amount, r31.amount),
    `${show(r30.amount)} minus ${show(r31.amount)}`, [r30, r31]);
  return form.money('3', 'Allowable motor vehicle expenses (see chart for line 3 below)', r32.amount, 'Line 32', [r32]);
}

function homeExpenses(form: Worksheet, home: NonNullable<EmploymentExpenses['homeOffice']>, r15: LineAmount, draft: Draft, commission: boolean) {
  const { relatedIncome, relatedDeductions, employmentUsePercent } = home;
  const pay = [draft.find('T1', '10100'), draft.find('T1', '10400')].filter(line => line !== null);
  const deductions = [draft.find('T1', '20700'), draft.find('T1', '21200')].filter(line => line !== null);
  if (BigInt(relatedIncome) > total(pay)) {
    throw new EntryError(input('homeOffice.relatedIncome').input, 'Income for this job cannot exceed lines 10100 and 10400 combined.');
  }
  if (BigInt(relatedDeductions) > total(deductions)) {
    throw new EntryError(input('homeOffice.relatedDeductions').input, 'Deductions for this job cannot exceed lines 20700 and 21200 combined.');
  }
  if (BigInt(relatedDeductions) + BigInt(r15.amount) > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new EntryError(input('homeOffice.relatedDeductions').input, 'The total on T777 line 52 is too large. Check the deductions and expenses.');
  }
  const cost = (line: string, label: string, key: 'utilities' | 'maintenance' | 'insurance' | 'propertyTaxes' | 'other') =>
    form.money(line, label, home[key], 'Amount entered', [input('homeOffice.' + key)]);
  const r47 = sum(form, '47', 'Add lines 42 to 46.', [
    cost('42', 'Electricity, heat, water, home Internet access fees', 'utilities'),
    cost('43', 'Maintenance (cleaning supplies, light bulbs, etc.)', 'maintenance'),
    ...(commission ? [
      cost('44', 'Home insurance (commission employees only)', 'insurance'),
      cost('45', 'Property taxes (commission employees only)', 'propertyTaxes'),
    ] : []),
    cost('46', 'Other expenses (rent, etc.) (specify):', 'other'),
  ]);
  const r48 = form.money('48', 'Total employment-use amount (see example below)', applyRate(r47.amount, employmentUsePercent),
    `${show(r47.amount)} times ${employmentUsePercent.text}`, [r47, input('homeOffice.employmentUsePercent')]);
  const r50 = form.money('50', 'Line 48 plus line 49', r48.amount, 'Line 48. No amount carried forward', [r48]);
  const r51 = form.money('51', 'Enter your employment income.', relatedIncome, 'Income for this job from lines 10100 and 10400',
    [input('homeOffice.relatedIncome'), ...pay]);
  const r52 = form.money('52', 'Enter any amounts from line 15 of page 1 and lines 20700 and 21200 of your return that relate to your employment income.',
    add(r15.amount, relatedDeductions), `${show(r15.amount)} plus ${show(relatedDeductions)} from lines 20700 and 21200 for this job`,
    [r15, input('homeOffice.relatedDeductions'), ...deductions]);
  const r53 = form.money('53', 'Line 51 minus line 52 (if negative, enter "0")', floorAtZero(subtract(r51.amount, r52.amount)),
    `${show(r51.amount)} minus ${show(r52.amount)}, not below zero`, [r51, r52]);
  const r54 = form.money('54', 'Work-space-in-the-home expenses', minCents(r50.amount, r53.amount),
    `Lesser of ${show(r50.amount)} and ${show(r53.amount)}`, [r50, r53]);
  form.money('55', 'Work-space-in-the-home expenses available to use in future years', floorAtZero(subtract(r50.amount, r53.amount)),
    `${show(r50.amount)} minus ${show(r53.amount)}, not below zero`, [r50, r53]);
  return form.money('16', 'Work-space-in-the-home expenses (see chart for line 16 on page 3)', r54.amount, 'Line 54', [r54]);
}

// T1-M needs the amount before T1 reaches 22900. Write T777 once, at the first use.
export function employmentExpenseTotal(claim: EmploymentExpenses, draft: Draft, file: RateFile) {
  const form = worksheet(draft.taxYear, 'T777', undefined, draft.lines);
  const cost = (line: string, label: string, key: 'legalFees' | 'advertising' | 'lodging' | 'parking' | 'officeSupplies' | 'otherExpenses') =>
    form.money(line, label, claim[key], 'Amount entered', [input(key)]);
  const commission = claim.method === 'commission';
  const { legalFees, accountingFees, meals, entertainment } = claim;
  if (BigInt(legalFees) + BigInt(accountingFees) > BigInt(Number.MAX_SAFE_INTEGER)
    || BigInt(meals) + BigInt(entertainment) > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new EntryError('employmentExpenses', 'The fees or meal and entertainment costs are too large together. Check the amounts.');
  }
  const fees = accountingFees ? form.money('1', 'Accounting and legal fees', add(legalFees, accountingFees),
    `${show(accountingFees)} plus ${show(legalFees)}`, [input('accountingFees'), input('legalFees')])
    : cost('1', 'Accounting and legal fees', 'legalFees');
  const first = [fees];
  if (commission) first.push(cost('2', 'Advertising and promotion', 'advertising'));
  if (claim.vehicle) first.push(vehicleExpenses(form, claim.vehicle));
  if (meals || entertainment) {
    const rate = federalRates(file, draft.taxYear).rate('employeeMealsRate');
    first.push(form.money('4', 'Food, beverages, and entertainment expenses', applyRate(add(meals, entertainment), rate.rate),
      `(${show(meals)} + ${show(entertainment)}) times ${rate.rate.text}`, [input('meals'), input('entertainment'), rate]));
  }
  const r15 = sum(form, '15', 'Add lines 1 to 14.', [
    ...first,
    cost('5', 'Lodging', 'lodging'),
    cost('6', 'Parking', 'parking'),
    cost('7', 'Office supplies (postage, stationery, ink cartridge, etc.)', 'officeSupplies'),
    cost('8', 'Other expenses (employment use of a cell phone, long distance calls for employment purposes, etc.) (specify):', 'otherExpenses'),
  ]);
  const r16 = claim.homeOffice ? [homeExpenses(form, claim.homeOffice, r15, draft, commission)] : [];
  return sum(form, '17', 'Total expenses', [r15, ...r16]);
}

export function employmentCosts(draft: Draft, r17: LineAmount | null, claim: EmploymentExpenses | null) {
  const repayments = draft.fed('22900');
  const commission = claim?.method === 'commission';
  const limit = commission ? draft.find('T1', '10120') : null;
  if (commission && !limit) throw new UnsupportedError({
    code: 'COMMISSION_INCOME_MISSING', field: 'employmentExpenses.method', cra: 'T4044 Chapter 2',
    message: 'Check box 42 on the T4 for this job. BrightTax needs the commissions for the job to apply the commission limit.',
  });
  const raw = r17?.amount ?? ZERO;
  if (limit && raw > limit.amount && claim?.legalFees) throw new UnsupportedError({
    code: 'COMMISSION_LEGAL_FEES', field: 'employmentExpenses.legalFees', cra: 'T4044 Chapter 2',
    message: 'Your costs including legal fees exceed your commissions. Check with the CRA whether the fees count toward the limit before claiming them.',
  });
  const amount = limit ? minCents(raw, limit.amount) : raw;
  if (BigInt(amount) + total(repayments) > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new EntryError('t4Slips', 'Box 77 amounts and employment expenses are too large together. Check the entries.');
  }
  return { amount: add(amount, ...repayments.map(p => p.amount)), repayments, limit };
}

export const employmentDeduction: AddedLine = ({ employmentExpenses: claim, movingExpenses }, files) => draft => {
  const r17 = claim ? movingExpenses ? draft.get('T777', '17') : employmentExpenseTotal(claim, draft, files.federal) : null;
  const { amount, repayments, limit } = employmentCosts(draft, r17, claim);
  if (!r17 && !repayments.length) return null;
  const terms = r17 && limit ? [`Lesser of T777 line 17 (${show(r17.amount)}) and line 10120 (${show(limit.amount)})`]
    : r17 ? ['Form T777 line 17'] : [];
  const sources = [...(r17 ? [r17] : []), ...(limit ? [limit, input('method')] : [])];
  if (repayments.length) terms.push('T4 box 77: ' + repayments.map(p => show(p.amount)).join(' + '));
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('22900', FED_LINES['22900'],
    amount, terms.join(' plus '), [...sources, ...repayments.map(p => ({ input: p.input }))]);
};
