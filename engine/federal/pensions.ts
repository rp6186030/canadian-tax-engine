// 5000-G retirement income table, 5000-D1 p. 5 and SK428 p. 2 (25). See docs/pensions-2025.md.
import type { AddedLine } from '../added-lines';
import type { Draft } from '../draft';
import { eligibleT4a, T4A_PENSION_BOXES } from '../input/sections/pensions';
import type { SupportedTaxInput } from '../input/types';
import { add, minCents, subtract, ZERO } from '../money';
import type { RateFile } from '../rate-file';
import { foreignPayments, treatyDeduction } from './foreign-pension';
import { FED_LINES } from './fed-lines';
import { paymentSources, paymentSum, planPayments, spousalForm, writtenShare, type Payment } from './spousal-plan';
import { addLines, ratesFor, show, worksheet, type LineAmount } from './worksheet';

const ageSources = [{ input: 'birthYear' }, { rateId: 'seniorLatestBirthDate', jurisdiction: 'federal' }] as const;

export function pensionSenior(input: SupportedTaxInput, federal: RateFile) {
  ratesFor('federal', federal, input.taxYear);
  const date = federal.values['seniorLatestBirthDate'];
  if (date?.kind !== 'date') throw new Error('seniorLatestBirthDate must be a date.');
  return input.birthYear <= Number(date.date.slice(0, 4));
}

// Keep the same partition for Step 2, the worksheet and the overflow checks.
export function pensionAmounts(input: SupportedTaxInput, federal: RateFile, share?: LineAmount) {
  const senior = pensionSenior(input, federal);
  const eligible: Payment[] = [];
  const other: Payment[] = [];
  const byAge = senior ? eligible : other;
  input.t4aSlips.forEach((slip, i) => {
    const path = `t4aSlips[${i}]`;
    for (const box of T4A_PENSION_BOXES) {
      const amount = slip[box];
      if (!amount) continue;
      const group = eligibleT4a(slip, box, senior) ? eligible : other;
      group.push({ amount, input: path + '.' + box, ...(box === 'box018' ? { plan: path + '.box018Plan' } : {}) });
    }
  });
  input.t4rifSlips.forEach((slip, i) => {
    if (slip.box16 && !(share && slip.spousal)) byAge.push({ amount: slip.box16, input: `t4rifSlips[${i}].box16` });
    // Positive box 22 at 65 or older is refused before calculation.
    if (slip.box22) other.push({ amount: slip.box22, input: `t4rifSlips[${i}].box22` });
  });
  byAge.push(...planPayments(input, share, 'line21'));
  const annuities = input.t4rspSlips.flatMap((slip, i) => senior && slip.box16
    ? [{ amount: slip.box16, input: `t4rspSlips[${i}].box16` }] : []);
  return { eligible, other, annuities, senior };
}

export const pensionIncome = (line: '11500' | '13000'): AddedLine => (input, files) => draft => {
  const share = line === '11500' ? spousalForm(input, draft.lines).rrif : writtenShare(draft, '22');
  const { eligible, other } = pensionAmounts(input, files.federal, share);
  const pensions = line === '11500' ? eligible : other;
  const foreign = line === '11500' ? foreignPayments(input) : [];
  const entries = line === '11500' ? [...eligible, ...foreign] : [...draft.fed('13000'), ...other];
  if (!entries.length) return null;
  const sources = paymentSources(entries);
  for (const item of foreign) sources.push({ input: item.input.replace('.amount', '.meetsConditions') });
  if (pensions.length) {
    sources.push(...ageSources, { input: 'pensionFromSpouseDeath' });
    for (const payment of pensions) if (payment.plan) sources.push({ input: payment.plan });
  }
  const label = line === '11500' ? 'Other pensions and superannuation' : FED_LINES['13000'];
  return worksheet(input.taxYear, 'T1', undefined, draft.lines).money(line, label, add(...entries.map(e => e.amount)),
    paymentSum(entries, foreign.length ? 'Pension income before treaty deductions: ' : 'Sum of slips: '), sources);
};

export function pensionWorksheet(input: SupportedTaxInput, federal: RateFile, draft: Draft) {
  const pension = draft.find('T1', '11500');
  const { senior, annuities } = pensionAmounts(input, federal, writtenShare(draft, '22'));
  if (!pension && !annuities.length && !input.pensionSplit?.splitAmount) return null;
  const w = worksheet(input.taxYear, '5000-D1', 'Line 31400 worksheet', draft.lines);
  const one = w.money('1', 'Amount from line 11500 of your return', pension?.amount ?? ZERO,
    pension ? 'T1 line 11500' : 'Line 11500 is blank', pension ? [pension] : [{ input: 't4aSlips' }, { input: 't4rifSlips' }]);
  const exclusions = [{ input: 'questions.pensionIncome' }];
  const treaty = treatyDeduction(input, federal);
  const two = w.money('2', 'Foreign pension income included in the amount on line 11500 of your return and deducted on line 25600 of your return',
    treaty?.amount ?? ZERO, treaty?.working ?? 'No foreign pension income', treaty?.sources ?? exclusions);
  const three = w.money('3', 'Income from a U.S. individual retirement account (IRA) included in the amount on line 11500 of your return',
    ZERO, 'No U.S. IRA income', exclusions);
  const four = w.money('4', 'Amounts from a registered retirement income fund (RRIF) or a pooled registered pension plan (PRPP) included in the amount on line 11500 of your return and transferred to a registered retirement savings plan (RRSP), a RRIF, a PRPP, or an annuity',
    ZERO, 'No RRIF or PRPP transfers from line 11500', exclusions);
  const five = addLines(w, '5', 'Add lines 2 to 4.', [two, three, four]);
  const six = w.money('6', 'Line 1 minus line 5', subtract(one.amount, five.amount),
    `${show(one.amount)} minus ${show(five.amount)}`, [one, five]);
  const rrsp = draft.find('T1', '12900');
  const seven = w.money('7', 'Annuity payments from line 12900 of your return (box 16 of all your T4RSP slips) only if you were 65 years of age or older on December 31, 2025, or you received the payments because of the death of your spouse or common-law partner',
    add(...annuities.map(a => a.amount)), annuities.length ? `T4RSP box 16: ${annuities.map(a => show(a.amount)).join(' + ')}`
      : senior ? 'No T4RSP box 16 payments' : 'Under 65 and no payments because a spouse or common-law partner died',
    [...ageSources, { input: 'pensionFromSpouseDeath' }, ...(rrsp ? [rrsp] : []), ...(annuities.length ? annuities : [{ input: 't4rspSlips' }])]);
  return w.money('8', 'Line 6 plus line 7', add(six.amount, seven.amount),
    `${show(six.amount)} + ${show(seven.amount)}`, [six, seven]);
}

export const skPensionCredit: AddedLine = (input, files) => draft => {
  const federal = draft.find('T1', '31400');
  if (!federal) return null;
  const max = ratesFor('saskatchewan', files.saskatchewan, input.taxYear).amount('pensionIncomeMaximum');
  return worksheet(input.taxYear, 'SK428', undefined, draft.lines).money('58360',
    `Pension income amount (maximum ${show(max.amount).replace(/\.00$/, '')})`,
    minCents(federal.amount, max.amount), `Lesser of T1 line 31400 (${show(federal.amount)}) and ${show(max.amount)}`, [federal, max]);
};
