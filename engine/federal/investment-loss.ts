// T936 E (25), pages 1–4. Shared arithmetic with T657. See docs/farm-land-2025.md.
import { dispositionResult } from '../input/sections/capitalGains';
import { farmSales } from './farm-building';
import type { Draft } from '../draft';
import { EntryError } from '../entry-error';
import type { SupportedTaxInput } from '../input/types';
import { cents, floorAtZero, minCents, subtract, ZERO } from '../money';
import { applyRate } from '../rate';
import { addLines, show, worksheet, type LineAmount, type Rates, type Worksheet } from './worksheet';

export type History = Exclude<NonNullable<SupportedTaxInput['capitalGainsDeduction']>['history'], 'unsure'>;
export const historyField = (key?: string) => ({ input: 'capitalGainsDeduction.history' + (key ? '.' + key : '') });
export function checked(value: bigint) {
  if (!Number.isSafeInteger(Number(value))) throw new EntryError('capitalGainsDeduction',
    'A total for the capital gains deduction is too large. Check your sales, earlier amounts and deductions.');
  return cents(Number(value));
}

export function sum(s: Worksheet, line: string, label: string, ...rows: (LineAmount | null)[]) {
  const present = rows.filter(row => row !== null);
  checked(present.reduce((n, row) => n + BigInt(row.amount), 0n));
  return addLines(s, line, label, present);
}

export function copy(s: Worksheet, line: string, label: string, row: LineAmount) {
  const { form, part } = row.ref;
  return s.money(line, label, row.amount, (part ? form + ' ' + part : form) + ' line ' + row.ref.line, [row]);
}

export function less(s: Worksheet, line: string, label: string, a: LineAmount, b: LineAmount | null, floor = true) {
  const diff = BigInt(a.amount) - BigInt(b?.amount ?? ZERO);
  return s.money(line, label, floor && diff < 0n ? ZERO : checked(diff),
    `${show(a.amount)} minus ${b ? show(b.amount) : 'zero (blank)'}${floor ? ', not below zero' : ''}`, b ? [a, b] : [a]);
}

export function included(s: Worksheet, line: string, label: string, row: LineAmount, rates: Rates) {
  const rate = rates.rate('capitalGainsInclusionRate');
  return s.money(line, label, applyRate(floorAtZero(row.amount), rate.rate),
    `${show(row.amount)}, not below zero, times ${rate.rate.text}`, [row, rate]);
}

// Chart A separates non-eligible gains (14, for the annual limit) from
// additional investment income (20, after removing taxable trust gains).
function chartA(draft: Draft, input: SupportedTaxInput, rates: Rates, gain: LineAmount, total: LineAmount, trust: LineAmount | null) {
  const other = ['13200', '13800', '15300', '15301', '15800', '17400', '17600', '17800'];
  // Two sales can cancel on the same Schedule 3 row.
  const changed = (s: { proceeds: number; adjustedCostBase: number; outlaysAndExpenses: number }) =>
    BigInt(s.proceeds) !== BigInt(s.adjustedCostBase) + BigInt(s.outlaysAndExpenses);
  const activity = draft.lines.some(({ ref, value }) =>
    ref.form === 'Schedule 3' && other.includes(ref.line) && value.kind === 'money' && value.amount);
  if (!activity && !farmSales(input).properties.some(s => s.qualified === 'no' && s.gain)
    && !input.capitalGains?.dispositions.some(d => dispositionResult(d) !== 0n)
    && !input.t4psSlips?.some(s => s.box34)
    && !input.homeSales.some(s => s.type === 'investmentLand' && changed(s))) return null;
  const s = worksheet(draft.taxYear, 'T936', 'Chart A', draft.lines);
  const one = copy(s, '1', 'Enter the amount from line 19900 of Schedule 3, Capital Gains or Losses (if negative, show the amount in brackets). If the amount is "0", do not complete lines 2 to 17, and enter "0" on line 20.', total);
  const zero = (row: LineAmount) => s.money('20', 'Additional investment income', ZERO, 'Line ' + row.ref.line + ' is zero', [row]);
  if (!one.amount) return { other: null, income: zero(one) };
  const three = less(s, '3', 'Line 1 minus line 2', one, null, false);
  const five = copy(s, '5', 'Amount from line 11000 of Schedule 3', gain);
  const seven = sum(s, '7', 'Add lines 4 to 6 (if negative, show in brackets).', five);
  const nine = sum(s, '9', 'Line 7 plus line 8 (if negative, show in brackets)', seven);
  const eleven = included(s, '11', 'Line 9 multiplied by the percentage on line 10 (if negative, enter "0")', nine, rates);
  const thirteen = less(s, '13', 'Line 11 minus line 12', eleven, null, false);
  const fourteen = less(s, '14', 'Line 3 minus line 13 (if negative, enter "0")', three, thirteen);
  if (!fourteen.amount) return { other: fourteen, income: zero(fourteen) };
  const label = 'Line 17 multiplied by the percentage on line 18';
  let nineteen: LineAmount;
  if (trust) {
    const fifteen = copy(s, '68140', 'Enter the amount from box 21 of all 2025 T3 slips.', trust);
    const sixteen = s.money('16', 'Enter the amount from box 30 of all 2025 T3 slips.', ZERO,
      'No qualified gains on T3 slips', [{ input: 't3Slips' }]);
    const seventeen = less(s, '68150', 'Line 15 minus line 16', fifteen, sixteen, false);
    nineteen = included(s, '19', label, seventeen, rates);
  } else nineteen = s.money('19', label, ZERO, 'No T3 gain in line 14', [fourteen, { input: 't3Slips' }]);
  return { other: fourteen, income: less(s, '20', 'Additional investment income', fourteen, nineteen) };
}

export function investmentLoss(draft: Draft, input: SupportedTaxInput, rates: Rates, history: History, gain: LineAmount, total: LineAmount,
  trust: LineAmount | null, capitalLoss: LineAmount | null) {
  const chart = chartA(draft, input, rates, gain, total, trust);
  const part = (n: number) => worksheet(draft.taxYear, 'T936', 'Part ' + n, draft.lines);
  const p = part(1);
  const charges = draft.find('T1', '22100');
  const rent = draft.find('T1', '12600');
  const one = charges?.amount ? copy(p, '1', 'Carrying charges and interest expenses (line 22100)', charges) : null;
  const two = rent && rent.amount < ZERO ? p.money('2', 'Net rental losses (line 12600)', subtract(ZERO, rent.amount),
    'Loss on line 12600 shown as a positive amount', [rent]) : null;
  const partnership = draft.find('T1', '12200');
  const three = partnership && partnership.amount < ZERO ? p.money('3',
    'Limited or non-active partnership losses (line 12200) other than allowable capital losses', subtract(ZERO, partnership.amount),
    'Loss on line 12200 shown as a positive amount', [partnership]) : null;
  const seven = p.money('7', 'Additional investment expenses: if you did not complete Chart A on page 4 of this form, enter "0". Otherwise, enter whichever is less: line 20 in Chart A or line 25300 of your return.',
    minCents(chart?.income.amount ?? ZERO, capitalLoss?.amount ?? ZERO),
    chart ? 'Lesser of Chart A line 20 and line 25300, counting a blank as zero' : 'No Chart A, so zero',
    chart ? [chart.income, capitalLoss ?? { input: 'netCapitalLosses' }] : [total, gain]);
  const a = sum(p, 'A', 'Total investment expenses claimed in 2025', one, two, three, seven);

  const q = part(2);
  const dividends = draft.find('T1', '12000');
  const interest = draft.find('T1', '12100');
  const eight = dividends?.amount || interest?.amount ? sum(q, '8', 'Investment income (lines 12000 and 12100)', dividends, interest) : null;
  const nine = rent && rent.amount > ZERO ? copy(q, '9', 'Net rental income, including recaptured capital cost allowance (line 12600)', rent) : null;
  const ten = partnership && partnership.amount > ZERO ? copy(q, '10',
    'Net income from limited or non-active partnership (line 12200) other than taxable capital gains', partnership) : null;
  // Follow the order of the property income list on T936 page 2.
  const property = draft.fed('13000').filter(f => f.amount);
  const income = [...property.filter(f => f.input.startsWith('t3Slips[') && f.input.endsWith('.box26')),
    ...property.filter(f => f.input === 'agriInvest.fund2')];
  const eleven = income.length ? q.money('68100', 'Any other property income reported in 2025 (see the list "Other property income" on the next page) including annuity payments taxable under paragraph 56(1)(d) minus the capital portion deducted under paragraph 60(a)',
    checked(income.reduce((n, f) => n + BigInt(f.amount), 0n)), income.map(f => show(f.amount)).join(' + '), income) : null;
  const thirteen = q.money('13', 'Additional investment income: if you did not complete Chart A on page 4 of this form, enter "0". Otherwise, enter the amount from line 20 in Chart A.',
    chart?.income.amount ?? ZERO, chart ? 'Chart A line 20' : 'No Chart A, so zero', chart ? [chart.income] : [total, gain]);
  const b = sum(q, 'B', 'Total investment income reported in 2025', eight, nine, ten, eleven, thirteen);

  const r = part(3);
  const fourteen = copy(r, '14', 'Total investment expenses claimed in 2025 (line A of Part 1)', a);
  const fifteen = history && r.money('15', 'Total investment expenses claimed in previous years after 1987: Amount from line 16 in Part 3 of Form T936 for 2024 (if you did not complete Form T936 for 2024, see note (1))',
    history.investmentExpenses, 'Earlier expenses from the 2024 form or note (1)', [historyField('investmentExpenses')]);
  const sixteen = sum(r, '16', 'Line 14 plus line 15', fourteen, fifteen);
  const eighteen = less(r, '18', 'Cumulative investment expenses (line 16 minus line 17)', sixteen, null, false);
  const nineteen = copy(r, '19', 'Total investment income reported in 2025 (line B of Part 2)', b);
  const twenty = history?.investmentIncome == null ? null : r.money('20', 'Total investment income reported in previous years after 1987: Amount from line 19 of Part 3 of Form T936 for 2024. (if you did not complete Form T936 for 2024, see note (2))',
    history.investmentIncome, 'Earlier income from the 2024 form or note (2)', [historyField('investmentIncome')]);
  const twentyOne = sum(r, '21', 'Cumulative investment income (total of lines 19 and 20)', nineteen, twenty);
  return { cnil: less(r, 'C', 'CNIL to December 31, 2025', eighteen, twentyOne), other: chart?.other ?? null };
}
