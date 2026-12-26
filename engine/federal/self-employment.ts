// T2125 E (25), pages 2–4, and T1A E (25), Part 2. Checked 2026-12-24, docs/self-employment-2025.md.
import { partnershipBoxes } from '../input/sections/t5013';
import { slipRow } from './dividends';
import type { LineCalculation } from '../draft';
import { EntryError } from '../entry-error';
import { costKeys, goodsKeys, homeKeys, type Business } from '../input/sections/selfEmployment';
import type { SupportedTaxInput } from '../input/types';
import { cents, floorAtZero, minCents, subtract, ZERO, type Cents } from '../money';
import { applyRate } from '../rate';
import type { RateFile, RateFiles } from '../rate-file';
import { UnsupportedError } from '../unsupported-error';
import { equipment9936 } from './business-cca';
import { equipmentAdjustment, equipmentAreas } from './farm-cca';
import { motorVehicleExpenses } from './business-vehicle';
import { addLines, federalRates, show, worksheet, type LineAmount, type Worksheet } from './worksheet';

const kinds = {
  business: ['13499', '13500', 'Business income'],
  professional: ['13699', '13700', 'Professional income'],
  commission: ['13899', '13900', 'Commission income'],
} as const;

const goods = {
  openingInventory: ['8300', 'Opening inventory (include raw materials, goods in process, and finished goods)'],
  purchases: ['8320', 'Purchases during the year (net of returns, allowances, and discounts)'],
  directWages: ['8340', 'Direct wage costs'], subcontracts: ['8360', 'Subcontracts'],
  otherCosts: ['8450', 'Other costs'],
  closingInventory: ['8500', 'Closing inventory (include raw materials, goods in process, and finished goods)'],
} as const;
const expenses = {
  advertising: ['8521', 'Advertising'], meals: ['8523', 'Meals and entertainment'], badDebts: ['8590', 'Bad debts'],
  insurance: ['8690', 'Insurance'], interestAndBankCharges: ['8710', 'Interest and bank charges'],
  taxesLicencesMemberships: ['8760', 'Business taxes, licences, and memberships'],
  office: ['8810', 'Office expenses'], supplies: ['8811', 'Office stationery and supplies'],
  professionalFees: ['8860', 'Professional fees (includes legal and accounting fees)'],
  management: ['8871', 'Management and administration fees'], rent: ['8910', 'Rent'],
  repairs: ['8960', 'Repairs and maintenance'], salaries: ['9060', "Salaries, wages, and benefits (including employer's contributions)"],
  propertyTaxes: ['9180', 'Property taxes'], travel: ['9200', 'Travel expenses'], utilities: ['9220', 'Utilities'],
  fuel: ['9224', 'Fuel costs (except for motor vehicles)'], delivery: ['9275', 'Delivery, freight, and express'],
  other: ['9270', 'Other expenses (specify):'],
} as const;
const home = {
  heat: ['7A', 'Heat'], electricity: ['7B', 'Electricity'], insurance: ['7C', 'Insurance'], maintenance: ['7D', 'Maintenance'],
  mortgageInterest: ['7E', 'Mortgage interest'], propertyTaxes: ['7F', 'Property taxes'], other: ['7G', 'Other expenses (specify):'],
  personalPart: ['7I', 'Personal-use part of the business-use-of-home expenses'], carriedForward: ['7L', 'Amount carried forward from previous year'],
} as const;

export function businessRows(form: Worksheet) {
  const farming = form.form === 'T2042' || form.form === 'T1163' || form.form === 'T1175';
  const section = farming ? 'farming' : 'selfEmployment';
  function checked(value: bigint, field: string): Cents {
    if (value > BigInt(Number.MAX_SAFE_INTEGER) || value < BigInt(Number.MIN_SAFE_INTEGER)) {
      throw new EntryError(section + '.' + field, 'A total on Form ' + form.form + ' is too large. Check the business amounts.');
    }
    return cents(Number(value));
  }

  const input = (key: string) => ({ input: section + '.' + key });
  const entered = ([line, label]: readonly [string, string], amount: Cents, key: string) =>
    form.money(line, label, amount, 'Entered on Form ' + form.form, [input(key)]);
  const total = (line: string, label: string, parts: LineAmount[], field: string) => {
    if (!parts.length) return form.money(line, label, ZERO, farming ? 'No amounts entered for this total' : 'No costs entered for this total', [input(field)]);
    checked(parts.reduce((n, p) => n + BigInt(p.amount), 0n), field);
    return addLines(form, line, label, parts);
  };
  const minus = (line: string, label: string, a: LineAmount, b: LineAmount, field: string) =>
    form.money(line, label, checked(BigInt(a.amount) - BigInt(b.amount), field),
      `${show(a.amount)} minus ${show(b.amount)}`, [a, b]);
  const copy = (line: string, label: string, source: LineAmount, why: string) =>
    form.money(line, label, source.amount, why, [source]);

  function netIncome(adjusted: LineAmount, office: Business['homeOffice']) {
    const from = adjusted.ref.line;
    let claim: LineAmount | null = null;
    if (office) {
      const current = homeKeys.slice(0, -2).flatMap(k => office[k] ? [entered(home[k], office[k], 'homeOffice.' + k)] : []);
      const h = total('7H', 'Subtotal', current, 'homeOffice');
      const personal = entered(home.personalPart, office.personalPart, 'homeOffice.personalPart');
      const j = minus('7J', 'Subtotal', h, personal, 'homeOffice');
      const prior = entered(home.carriedForward, office.carriedForward, 'homeOffice.carriedForward');
      const m = total('7M', 'Subtotal', [j, prior], 'homeOffice');
      const n = form.money('7N', `Net income (loss) after adjustments (amount ${from}) (if negative, enter "0")`,
        floorAtZero(adjusted.amount), `Amount ${from}, not below zero`, [adjusted]);
      form.money('7O', 'Business-use-of-home expenses available to carry forward', floorAtZero(subtract(m.amount, n.amount)),
        `${show(m.amount)} minus ${show(n.amount)}, not below zero`, [m, n]);
      const allowed = form.money('7P', 'Allowable claim', minCents(m.amount, n.amount),
        `Lesser of ${show(m.amount)} and ${show(n.amount)}`, [m, n]);
      claim = copy('9945', 'Business-use-of-home expenses (amount 7P)', allowed, 'Amount 7P');
    }
    const label = 'Your net income (loss)';
    return claim ? minus('9946', label, adjusted, claim, 'homeOffice') : copy('9946', label, adjusted, `Amount ${from}. Line 9945 is blank`);
  }
  return { input, entered, total, minus, copy, netIncome };
}

// Also used by the combined income range check. Check every printed subtotal before narrowing.
export function businessForm(entry: Business, file: RateFile, vehicle: SupportedTaxInput['businessVehicle'],
  cca: SupportedTaxInput['businessCca'], form: Worksheet = worksheet(file.year, 'T2125')) {
  const { input, entered, total, minus, copy, netIncome } = businessRows(form);
  const sales = entered(['8000', 'Adjusted gross sales (amount 3G) or adjusted professional fees (amount 3N)'], entry.sales, 'sales');
  const income = [sales];
  const areas = cca?.classes.some(c => c.dispositions.length) ? equipmentAreas(form, file, cca) : undefined;
  if (entry.otherIncome || areas?.recapture.length) {
    const row = ['8230', 'Other income (specify):'] as const;
    const other = areas?.recapture.length
      ? equipmentAdjustment(form, row, entry.otherIncome, input('otherIncome'), areas.recapture)
      : entered(row, entry.otherIncome, 'otherIncome');
    income.push(copy('3O', 'Subtotal', other, 'Line 8230. Line 8290 is blank'));
  }
  const gross = total('8299', 'Gross business or professional income', income, 'sales');
  let profit = gross;
  const stock = entry.goodsSold;
  if (stock) {
    const start = copy('3P', 'Gross business income (line 8299 of Part 3C)', gross, 'Line 8299');
    const costs = goodsKeys.slice(0, -1).flatMap(k => stock[k] ? [entered(goods[k], stock[k], 'goodsSold.' + k)] : []);
    const subtotal = total('3V', 'Subtotal', costs, 'goodsSold');
    const closing = entered(goods.closingInventory, stock.closingInventory, 'goodsSold.closingInventory');
    const sold = minus('8518', 'Cost of goods sold', subtotal, closing, 'goodsSold');
    profit = minus('8519', 'Gross profit (or loss)', start, sold, 'goodsSold');
  }

  const before = copy('4A', 'Gross business or professional income (line 8299 of Part 3C) or Gross profit (line 8519 of Part 3D)',
    profit, 'Line ' + profit.ref.line);
  // Part 4 puts 9281 and 9936 after delivery and before other expenses (9270).
  const costs = costKeys.filter(key => key !== 'other').flatMap(key => {
    const amount = entry.expenses[key];
    if (!amount) return [];
    if (key !== 'meals') return [entered(expenses[key], amount, 'expenses.' + key)];
    const limit = federalRates(file, file.year).rate('businessMealsRate');
    return [form.money(...expenses.meals, applyRate(amount, limit.rate), `${show(amount)} times ${limit.rate.text}`,
      [input('expenses.meals'), limit, input('meetsConditions')])];
  });
  if (vehicle) costs.push(motorVehicleExpenses(form, file, vehicle));
  if (cca || vehicle?.cca) costs.push(equipment9936(form, file, cca, vehicle, areas));
  if (areas?.terminal.length) costs.push(equipmentAdjustment(form, expenses.other, entry.expenses.other, input('expenses.other'), areas.terminal));
  else if (entry.expenses.other) costs.push(entered(expenses.other, entry.expenses.other, 'expenses.other'));
  const deductions = total('9368', 'Total expenses', costs, 'expenses');
  const net = minus('9369', 'Net income (loss) before adjustments', before, deductions, 'expenses');
  const share = form.money('5A', 'Your share of line 9369 or the amount from your T5013 slip, Statement of Partnership Income',
    net.amount, 'Sole owner. Use all of line 9369', [net, input('meetsConditions')]);
  const sum = copy('5C', 'Total', share, 'Amount 5A. Amount 5B and line 9974 are blank');
  const adjusted = copy('5D', 'Net income (loss) after adjustments', sum, 'Amount 5C. Line 9943 is blank');
  const result = netIncome(adjusted, entry.homeOffice);
  return { gross, result };
}

// T5013-INST boxes 104 and 116 enter row 21, never row 27.
export const partnershipNet = (input: SupportedTaxInput): LineCalculation => draft =>
  slipRow(worksheet(draft.taxYear, 'T1', undefined, draft.lines), '12200',
    'Net partnership income (limited or non-active partners only)', input.t5013Slips, 't5013Slips', ['box104', 'box116']);

export function businessGross(t1: Worksheet, input: SupportedTaxInput, gross?: LineAmount) {
  const boxes = partnershipBoxes(input, 'box118');
  if (!boxes.length && !gross) return;
  const parts = [...(gross ? [gross] : []), ...boxes];
  const total = parts.reduce((sum, p) => sum + BigInt(p.amount), 0n);
  if (total > BigInt(Number.MAX_SAFE_INTEGER)) throw new EntryError('t5013Slips', 'Check gross business income. The total is too large.');
  t1.money('13499', 'Business income Gross', cents(Number(total)),
    boxes.length ? parts.map(p => show(p.amount)).join(' + ') : 'Form T2125, line 8299', parts);
}

export const businessNet = (kind: Business['kind']) => (input: SupportedTaxInput, files: RateFiles): LineCalculation => draft => {
  const entry = input.selfEmployment;
  if (entry?.kind !== kind) return null;
  const { gross, result } = businessForm(entry, files.federal, input.businessVehicle, input.businessCca,
    worksheet(draft.taxYear, 'T2125', undefined, draft.lines));
  const t1 = worksheet(draft.taxYear, 'T1', undefined, draft.lines);
  const [grossLine, netLine, label] = kinds[kind];
  if (kind === 'business') businessGross(t1, input, gross);
  else t1.money(grossLine, label + ' Gross', gross.amount, 'Form T2125, line 8299', [gross]);
  return t1.money(netLine, label + ' Net', result.amount, 'Form T2125, line 9946', [result]);
};

// T1A Part 2, C > 0 for a business loss. G = L > 0 iff D minus E minus C is negative.
export function checkBusinessLoss(net: Cents, income: Cents, repayment = ZERO, payments = ZERO, claimNote = '', field = 'selfEmployment') {
  if (net < ZERO && BigInt(income) < BigInt(repayment) + BigInt(payments)) {
    throw new UnsupportedError({ code: 'BUSINESS_LOSS_CARRY', field, cra: 'Form T1A Part 2',
      message: 'The business loss leaves total income below zero or may create a non-capital loss. Check Form T1A before estimating your tax.' + claimNote });
  }
}
