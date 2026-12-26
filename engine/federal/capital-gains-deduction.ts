// T657 E (25), pp. 3–5, 25 and 27. Only direct 2025 sales, no reserve or T2048.
import type { AddedLine } from '../added-lines';
import type { Draft } from '../draft';
import { EntryError } from '../entry-error';
import { earlierGains } from '../input/sections/farmLandSales';
import type { SupportedTaxInput } from '../input/types';
import { minCents, ZERO, type Cents } from '../money';
import { UnsupportedError } from '../unsupported-error';
import { checked, copy, historyField, included, investmentLoss, less, sum, type History } from './investment-loss';
import { beforeLossClaims } from './security-options';
import { federalRates, show, worksheet, type LineAmount, type Rates, type Worksheet } from './worksheet';

const field = 'capitalGainsDeduction.claimed';
const conditions = { input: 'capitalGainsDeduction.meetsConditions' };
const part = (draft: Draft, name: string) => worksheet(draft.taxYear, 'T657', name, draft.lines);

function least(s: Worksheet, line: string, label: string, first: LineAmount, ...rest: LineAmount[]) {
  const rows = [first, ...rest];
  return s.money(line, label, minCents(first.amount, ...rest.map(r => r.amount)),
    'Least of ' + rows.map(r => show(r.amount)).join(', '), rows);
}

function annual(draft: Draft, rates: Rates, gain: LineAmount, total: LineAmount, trust: LineAmount | null,
  capital: LineAmount | null, other: LineAmount | null) {
  const s = part(draft, 'Step 1');
  const one = copy(s, '1', 'Total of lines 10700, 11000, and 12400 of Schedule 3 (if negative, show in brackets)', gain);
  const three = sum(s, '3', 'Add lines 1 and 2 (if negative, show in brackets).', one);
  const five = included(s, '5', 'Line 3 multiplied by the inclusion rate on line 4 (if negative, enter "0")', three, rates);
  const seven = less(s, '7', 'Total taxable capital gains or losses for 2025 for qualifying property', five, null, false);
  const eight = copy(s, '8', 'Total taxable capital gains (or net capital losses) from line 19900 of Schedule 3 (if negative, show in brackets)', total);
  const nine = trust && included(s, '9', 'Amount from line 17600 of Schedule 3 (if negative, enter "0")', trust, rates);
  const ten = less(s, '10', 'Line 8 minus line 9', eight, nine, false);
  const twelve = less(s, '12', 'Line 10 minus line 11', ten, null, false);
  const eligible = least(s, '13', 'Eligible taxable capital gains for 2025', seven, twelve);
  if (eligible.amount <= ZERO) return null;
  const fourteen = capital && copy(s, '14', 'Net capital losses of other years deducted in 2025 (line 25300 of your 2025 return)', capital);
  const fifteen = s.money('15', 'Net non-eligible taxable capital gains in 2025 (line 14 of Chart A of Form T936 for 2025)',
    other?.amount ?? ZERO, other ? 'T936 Chart A line 14' : 'No other taxable gain, so zero', other ? [other] : [seven, eight]);
  const sixteen = s.money('16', 'Adjusted net capital losses of other years: Line 14 minus line 15 (if negative, enter "0")',
    fourteen && fourteen.amount > fifteen.amount ? checked(BigInt(fourteen.amount) - BigInt(fifteen.amount)) : ZERO,
    `${show(fourteen?.amount ?? ZERO)} minus ${show(fifteen.amount)}, not below zero`, [fourteen ?? { input: 'netCapitalLosses' }, fifteen]);
  const loss = draft.find('T1', '21700');
  const seventeen = loss && copy(s, '17', 'Allowable business investment losses from line 21700 of your 2025 return.', loss);
  const nineteen = s.money('19', 'Line 17 minus line 18', seventeen?.amount ?? ZERO,
    seventeen ? 'Line 17. Line 18 is blank' : 'No allowable business investment loss', [seventeen ?? { input: 'businessInvestmentLoss' }]);
  const losses = sum(s, '20', 'Total losses for annual gains limit', sixteen, nineteen);
  return { eligible, losses, limit: less(s, '21', 'Annual gains limit for 2025', eligible, losses) };
}

const labels = [
  'Total taxable capital gains reported after 1984 and before 1992',
  '1992 and 1993 eligible taxable capital gains', '1994 eligible taxable capital gains',
  '1995 eligible taxable capital gains', '1996 to 1999 eligible taxable capital gains',
  '2000 eligible taxable capital gains', '2001 eligible taxable capital gains',
] as const;

function cumulative(draft: Draft, rates: Rates, h: History, year: NonNullable<ReturnType<typeof annual>>, cnil: LineAmount) {
  const s = part(draft, 'Step 2');
  const prior = labels.flatMap((label, i) => {
    const key = earlierGains[i]!;
    const amount = h?.[key];
    return amount == null ? [] : [s.money(String(i + 1), label, amount, 'Earlier gains from the returns and forms listed on this line', [historyField(key)])];
  });
  const old = h?.gains2002To2024;
  const eight = s.money('8', '2002 to 2025 eligible taxable capital gains', checked(BigInt(old ?? ZERO) + BigInt(year.eligible.amount)),
    old == null ? 'Step 1 line 13. Earlier gains left blank' : show(old) + ' + ' + show(year.eligible.amount),
    [h ? historyField('gains2002To2024') : historyField(), year.eligible]);
  const nine = sum(s, '9', 'Cumulative eligible taxable capital gains', ...prior, eight);
  const cap = rates.amount('capitalLoss1985Limit');
  const ten = h && s.money('10', `Allowable capital losses claimed in 1985 shown in brackets on line 127 of your 1985 return (maximum ${show(cap.amount).replace(/\.00$/, '')})`,
    h.loss1985, 'Loss from the 1985 return', [historyField('loss1985'), cap]);
  const eleven = h && s.money('11', 'Total amount from line 217 of your returns for 1985 to 2018 and line 21700 of your returns for 2019 to 2024',
    h.businessInvestmentLosses, 'Earlier allowable business investment losses', [historyField('businessInvestmentLosses')]);
  const thirteen = s.money('13', 'Total allowable business investment losses claimed after 1984 and before 2025: Line 11 minus line 12',
    eleven?.amount ?? ZERO, eleven ? 'Line 11. Line 12 is blank' : 'No earlier loss', [eleven ?? historyField(), conditions]);
  const fourteen = s.money('14', 'Total net capital losses of other years claimed after 1984 and before 2025: Total of amounts in column G in Chart 1',
    h?.netCapitalLosses ?? ZERO, h ? 'Chart 1 column G, calculated by year' : 'No earlier net capital loss claimed', [historyField(h ? 'netCapitalLosses' : undefined)]);
  const fifteen = copy(s, '15', 'Total losses used to calculate your annual gains limit for 2025: Amount from line 20 in Step 1', year.losses);
  const sixteen = copy(s, '16', 'Cumulative net investment loss to December 31, 2025: Amount from line C in Part 3 of Form T936 for 2025', cnil);
  const deductions = s.money('17', 'Total capital gains deductions claimed after 1984 and before 2025',
    h?.deductions ?? ZERO, h ? 'Deductions claimed from 2001 to 2024' : 'No earlier deduction', [historyField(h ? 'deductions' : undefined), conditions]);
  const eighteen = sum(s, '18', 'Add lines 10 and 13 to 17.', ten, thirteen, fourteen, fifteen, sixteen, deductions);
  return { deductions, limit: less(s, '19', 'Cumulative gains limit for 2025', nine, eighteen) };
}

function maximum(draft: Draft, rates: Rates, gain: LineAmount, annualLimit: LineAmount, step: ReturnType<typeof cumulative>) {
  const previous = part(draft, 'Chart 2');
  const claimed = step.deductions.amount ? copy(previous, '18', 'Total capital gains deduction claimed in 2001 to 2024', step.deductions) : null;
  const prior = claimed && previous.money('19', 'Capital gains deductions from previous years', claimed.amount,
    'Line 18. No deduction before 2001', [claimed, conditions]);
  const s = part(draft, 'Chart 2025 Part 2');
  const cap = rates.amount('capitalGainsDeductionLimit');
  const a = s.money('A', 'Maximum capital gains deduction for QFFP and/or QSBCS disposed of in 2025 or disposed of after June 24, 2024 and reported in 2025',
    cap.amount, 'Printed maximum for 2025', [cap]);
  const b = s.money('B', 'Enter the last amount that you calculated for "Total amount of capital gains included in 2025 income eligible for the capital gains deduction" from 2016 to 2025. If you did not complete charts for 2016 to 2025, enter "0".',
    ZERO, 'No earlier chart for a reserve or a slip', [gain, { input: 'questions.capitalGains' }]);
  const c = less(s, 'C', 'Amount A minus amount B', a, b, false);
  const d = s.money('D', 'Capital gains deductions from previous years from line 19 of Chart 2', prior?.amount ?? ZERO,
    prior ? 'Chart 2 line 19' : 'No earlier deduction', [prior ?? step.deductions]);
  const e = less(s, 'E', 'Capital gains deduction available for QFFP and/or QSBCS disposed of in 2025 and included in your 2025 income: amount C minus amount D (if negative, enter "0")', c, d);
  const g = copy(s, 'G', 'Amount from line 11000 of Schedule 3 (do not include capital gains reported in box 30 of a T3 slip relating to a disposition of QFFP unless the amount is included in box 55 and the footnote indicates that the disposition occurred after June 24, 2024, or capital gains reported in box 154 of a T5013 slip or in a letter to the partner and the QFFP were disposed of in Period 1 of 2024)', gain);
  const k = included(s, 'K', 'Add amounts F to J (if negative, enter "0")', g, rates);
  const m = less(s, 'M', 'Amount K minus amount L', k, null, false);
  const n = least(s, 'N', 'Enter whichever is less: amount E or amount M.', e, m);
  const o = copy(s, 'O', 'Enter amount B from above.', b);
  const p = sum(s, 'P', 'Total amount of capital gains included in 2025 income eligible for capital gains deduction', n, o);
  return least(s, 'Q', 'Enter whichever is less: line 21 of Step 1, line 19 of Step 2 or amount P above.', annualLimit, step.limit, p);
}

// T1A Part 2 B counts 25400 but excludes 25200 and 25500. Check before narrowing 25700.
function checkClaim(draft: Draft, amount: Cents) {
  const losses = BigInt(beforeLossClaims(draft)) + BigInt(draft.find('T1', '25300')?.amount ?? ZERO) + BigInt(amount);
  checked(losses + BigInt(draft.find('T1', '25200')?.amount ?? ZERO));
  const net = BigInt(draft.get('T1', '23400').amount) - BigInt(draft.get('T1', '23500').amount);
  if (net >= losses) return;
  const loss = ['12600', '13500', '13700', '13900', '14100'].some(id => (draft.find('T1', id)?.amount ?? ZERO) < ZERO);
  if (loss || draft.find('T1', '21700')?.amount) throw new UnsupportedError({
    code: 'FARM_LAND_LOSS_CARRY', field, cra: 'Form T1A Part 2, amounts B and G',
    message: 'Your capital gains deduction and other losses may leave a loss to carry to another year. Check Form T1A. Try a smaller deduction or zero if the loss came from this claim.',
  });
}

export const farmLandDeduction: AddedLine = (input: SupportedTaxInput, files) => draft => {
  const claim = input.capitalGainsDeduction;
  if (!claim?.meetsConditions || claim.history === 'unsure' || !input.farmLandSales.some(s => s.qualified === 'yes')) return null;
  const rates = federalRates(files.federal, draft.taxYear);
  const gain = draft.get('Schedule 3', '11000');
  const total = draft.get('Schedule 3', '19900');
  const trust = input.t3Slips.some(s => s.box21) ? draft.get('Schedule 3', '17600') : null;
  const capital = draft.find('T1', '25300');
  const { cnil, other } = investmentLoss(draft, input, rates, claim.history, gain, total, trust, capital);
  const year = annual(draft, rates, gain, total, trust, capital, other);
  const step = year && cumulative(draft, rates, claim.history, year, cnil);
  const limit = year && step?.limit.amount ? maximum(draft, rates, gain, year.limit, step) : null;
  const amount = claim.claimed ?? limit?.amount ?? ZERO;
  if (!amount) return null;
  if (!limit || amount > limit.amount) throw new EntryError(field,
    'Your claim exceeds the limit on Form T657. Choose the maximum or enter a smaller amount.');
  checkClaim(draft, amount);
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('25400', 'Capital gains deduction (complete Form T657)',
    amount, claim.claimed === null ? 'Maximum from T657 Chart 2025 Part 2, amount Q' : 'Your choice, limited to T657 Chart 2025 Part 2, amount Q',
    [limit, { input: field }, conditions]);
};
