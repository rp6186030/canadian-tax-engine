// T1032 E (25), pages 2–4. Only the filer’s side of the election. See docs/pension-split-2025.md.
import type { AddedLine } from '../added-lines';
import type { Draft } from '../draft';
import { EntryError } from '../entry-error';
import { eligibleT4a, T4A_PENSION_BOXES } from '../input/sections/pensions';
import type { SupportedTaxInput } from '../input/types';
import { add, cents, minCents, multiplyDivide, subtract, ZERO, type Cents } from '../money';
import { applyRate } from '../rate';
import { FED_LINES } from './fed-lines';
import { pensionSenior, pensionWorksheet } from './pensions';
import { addLines, federalRates, show, worksheet, type LineAmount, type Source } from './worksheet';

const form = (draft: Draft) => worksheet(draft.taxYear, 'T1032', undefined, draft.lines);
const t1 = (draft: Draft) => worksheet(draft.taxYear, 'T1', undefined, draft.lines);
const conditions = { input: 'pensionSplit.meetsConditions' };

function election(draft: Draft, amount: Cents, limit?: LineAmount) {
  const row = form(draft).money('22',
    "Enter the amount that you and your spouse or common-law partner decide to jointly elect to be your split-pension amount for the year. The split-pension amount cannot be more than the amount from line 21.",
    amount, limit ? `Joint election up to ${show(limit.amount)}` : 'From your completed joint Form T1032',
    [{ input: 'pensionSplit.splitAmount' }, { input: 'pensionSplit.role' }, conditions, ...(limit ? [limit] : [])]);
  return limit
    ? t1(draft).money('21000', 'Deduction for elected split-pension amount (complete Form T1032)', amount, 'Form T1032, line 22', [row])
    : t1(draft).money('11600', 'Elected split-pension amount (complete Form T1032)', amount, 'Form T1032, line 22', [row]);
}

export const splitIncome: AddedLine = ({ pensionSplit: split }) => draft =>
  split?.role === 'receiving' && split.splitAmount ? election(draft, split.splitAmount) : null;

export const splitDeduction: AddedLine = (input, { federal }) => draft => {
  const split = input.pensionSplit;
  if (split?.role !== 'transferring' || !split.splitAmount) return null;
  const w = form(draft);
  const eight = pensionWorksheet(input, federal, draft)!;
  const r1 = w.money('1', "Enter the amount of eligible pension income that was calculated on line 8 of the transferring spouse's or common-law partner's Federal Worksheet for line 31400.",
    eight.amount, 'Federal Worksheet for line 31400, line 8', [eight]);
  const r2 = w.money('2', "Enter the amount from box 128 of the transferring spouse's or common-law partner's T4A slip.",
    ZERO, 'No veterans benefits in T4A box 128', [conditions, { input: 't4aSlips' }]);
  const r3 = w.money('3', 'Line 1 minus line 2', subtract(r1.amount, r2.amount),
    `${show(r1.amount)} minus ${show(r2.amount)}`, [r1, r2]);
  const r8 = w.money('8', 'Enter whichever is less: line 4 or line 7.', ZERO,
    'No retirement compensation arrangement payments. Skip lines 4 to 7', [conditions, { input: 'questions.pensionIncome' }]);
  const r16 = w.money('16', 'Enter whichever is less: line 9 or line 15.', ZERO,
    'No veterans benefits. Skip lines 9 to 15', [r2]);
  const r17 = addLines(w, '17', 'Add lines 3, 8, and 16.', [r3, r8, r16]);
  const months = split.monthsTogether;
  const year = federal.values['pensionSplitYearMonths'];
  if (year?.kind !== 'multiplier' || year.multiplier.denominator !== 1) throw new Error('Expected whole months for T1032.');
  const full = year.multiplier.numerator;
  const period = [{ input: 'pensionSplit.monthsTogether' }, { rateId: 'pensionSplitYearMonths', jurisdiction: 'federal' }] as const;
  const r18 = months === full ? null : w.money('18', 'Number of months married or living common-law / Number of months in the tax year × Amount from line 17',
    multiplyDivide(r17.amount, cents(months), full), `${months} / ${full} × ${show(r17.amount)}`, [...period, r17]);
  const r19 = w.money('19', 'Enter the amount from line 18, if it applies. Otherwise, enter the amount from line 17.',
    (r18 ?? r17).amount, r18 ? 'Line 18' : 'Line 17 for the full year', r18 ? [r18] : [r17, ...period]);
  const rate = federalRates(federal, draft.taxYear).rate('pensionSplitMaximumRate');
  // The result has money and counts. Show the printed whole percentage as a count.
  const r20 = w.count('20', 'Maximum rate', Number(rate.rate.text.slice(0, -1)), `Printed rate of ${rate.rate.text}`, [rate]);
  const r21 = w.money('21', 'Maximum split-pension amount', applyRate(r19.amount, rate.rate),
    `${show(r19.amount)} × ${rate.rate.text}`, [r19, r20]);
  if (split.splitAmount > r21.amount) throw new EntryError('pensionSplit.splitAmount',
    `The most you can split on Form T1032, line 21, is ${show(r21.amount)}. Check the eligible pension income and months.`);
  return election(draft, split.splitAmount, r21);
};

export const pensionCredit: AddedLine = (input, { federal }) => draft => {
  const split = input.pensionSplit;
  const rates = federalRates(federal, draft.taxYear);
  const max = rates.amount('pensionIncomeMaximum');
  const w = form(draft);
  let base: LineAmount;
  if (split?.role === 'transferring' && split.splitAmount) {
    const r1 = draft.get('T1032', '1');
    const r22 = draft.get('T1032', '22');
    const r23 = w.money('23', 'Amount from line 1', r1.amount, 'Line 1', [r1]);
    const r30 = w.money('30', 'Line 24 minus line 29', r22.amount,
      'Line 8 is zero, so copy line 22 and skip lines 24 to 29', [draft.get('T1032', '8'), r22]);
    base = w.money('31', 'Line 23 minus line 30', subtract(r23.amount, r30.amount),
      `${show(r23.amount)} minus ${show(r30.amount)}`, [r23, r30]);
  } else {
    const eight = pensionWorksheet(input, federal, draft);
    if (!eight) return null;
    base = eight;
    if (split?.role === 'receiving' && split.splitAmount) {
      const r32 = w.money('32', "If there is an amount on line 11500 or line 12900 of the receiving spouse's or common-law partner's return, enter the amount from line 8 of their Federal Worksheet for line 31400. Otherwise, enter \"0\".",
        eight.amount, 'Federal Worksheet for line 31400, line 8', [eight]);
      // Without an RCA, line 30 equals line 22. Only note 1 can reduce line 33.
      const senior = pensionSenior(input, federal);
      if ((senior || r32.amount >= max.amount) && split.pensionAmountFromSplit !== split.splitAmount) {
        throw new EntryError('pensionSplit.pensionAmountFromSplit',
          'Line 33 must equal line 22 when you are 65 or older or line 32 reaches the pension income limit. Check Step 4 of Form T1032.');
      }
      // A reduction requires a recalculation with line 17 strictly below the
      // note 1 threshold. Even a full year cannot give a larger reduced amount.
      const threshold = rates.amount('pensionSplitNoteThreshold');
      const rate = rates.rate('pensionSplitMaximumRate');
      const largestReduced = applyRate(subtract(threshold.amount, cents(1)), rate.rate);
      if (split.pensionAmountFromSplit < split.splitAmount && split.pensionAmountFromSplit > largestReduced) {
        throw new EntryError('pensionSplit.pensionAmountFromSplit',
          `If line 33 is less than line 22, it cannot exceed ${show(largestReduced)}. Check note 1 in Step 4 of Form T1032.`);
      }
      const r33 = w.money('33', [
        'If all of the following conditions apply, calculate line 33 according to the instructions in note 1:',
        `• the amount on line 32 is less than ${show(max.amount).replace(/\.00$/, '')}`,
        '• the receiving spouse or common-law partner was under age 65 on December 31, 2025',
        '• the transferring spouse or common-law partner was age 65 or older and received any of the following amounts in the year:',
        'a) registered retirement income fund (RRIF), registered retirement savings plan (RRSP), or other annuity payments',
        'b) payments (other than life annuity payments) from a money purchase provision of a registered pension plan (RPP) or a specified pension plan (SPP)',
        'c) payments out of a pooled registered pension plan (PRPP)',
        'd) payments out of an advanced life deferred annuity',
        'e) eligible veterans benefits',
        'Otherwise, enter the amount from line 30',
      ].join(' '), split.pensionAmountFromSplit,
        'From your completed joint Form T1032, including note 1 if it applies',
        [{ input: 'pensionSplit.pensionAmountFromSplit' }, r32, draft.get('T1032', '22'), { input: 'birthYear' },
          { rateId: 'seniorLatestBirthDate', jurisdiction: 'federal' }, max, threshold, rate]);
      base = w.money('34', 'Line 32 plus line 33', add(r32.amount, r33.amount),
        `${show(r32.amount)} + ${show(r33.amount)}`, [r32, r33]);
    }
  }
  const from = split?.splitAmount ? `Form T1032 line ${base.ref.line}` : 'line 8';
  return t1(draft).money('31400', `Pension income amount (use Federal Worksheet) (maximum ${show(max.amount).replace(/\.00$/, '')})`,
    minCents(base.amount, max.amount), `Lesser of ${from} (${show(base.amount)}) and ${show(max.amount)}`,
    split?.splitAmount ? [base, max] : [base, max, { input: 'pensionSplit' }]);
};

// Step 5. Each slip gets its own fraction and one rounding before adding the cents.
function transferredTax(input: SupportedTaxInput, senior: boolean, draft: Draft) {
  const w = form(draft);
  const r17 = draft.get('T1032', '17');
  const r22 = draft.get('T1032', '22');
  const amounts: Cents[] = [];
  const workings: string[] = [];
  const sources: Source[] = [r17];
  function include(field: string, tax: Cents | null, eligible: Cents, total: Cents) {
    const share = multiplyDivide(tax ?? ZERO, eligible, total);
    amounts.push(share);
    workings.push(`${show(tax ?? ZERO)} × ${show(eligible)} / ${show(total)} = ${show(share)}`);
    sources.push({ input: field });
  }
  input.t4aSlips.forEach((s, i) => {
    const boxes = T4A_PENSION_BOXES.filter(box => s[box]);
    const eligible = add(...boxes.filter(box => eligibleT4a(s, box, senior)).map(box => s[box]!));
    if (!eligible) return;
    const path = `t4aSlips[${i}].`;
    const total = boxes.reduce((sum, box) => sum + BigInt(s[box]!), 0n);
    if (total > BigInt(Number.MAX_SAFE_INTEGER)) throw new EntryError(path + 'box022', 'The pension total on this slip is too large. Check the amounts.');
    include(path + 'box022', s.box022, eligible, cents(Number(total)));
    for (const box of boxes) sources.push({ input: path + box });
    if (s.box018) sources.push({ input: path + 'box018Plan' });
  });
  if (senior) {
    // T2205 page 2 leaves all withholding with the person on the slip.
    if (input.spousalPlan?.line21) {
      workings.push('No tax comes from your partner’s T2205 line 21');
      sources.push({ input: 'spousalPlan.line21' });
    }
    input.t4rifSlips.forEach((s, i) => {
      if (s.spousal && s.box24 && !s.box28) {
        workings.push('No tax deducted on this spousal RRIF slip');
        sources.push({ input: `t4rifSlips[${i}].box28` });
      } else if (s.box16) {
        include(`t4rifSlips[${i}].box28`, s.box28, s.box16, s.box16);
        sources.push({ input: `t4rifSlips[${i}].box16` });
      }
    });
    input.t4rspSlips.forEach((s, i) => {
      if (s.box16) {
        include(`t4rspSlips[${i}].box30`, s.box30, s.box16, s.box16);
        sources.push({ input: `t4rspSlips[${i}].box16` });
      }
    });
  }
  if (input.foreignPensions.some(p => p.amount)) {
    workings.push(input.foreignPensions.some(p => p.taxPaid) ? 'No Canadian tax deducted from foreign pensions' : 'No tax deducted from foreign pensions');
    sources.push({ input: 'foreignPensions' });
  }
  const r35 = w.money('35', "Enter the total tax deducted from the transferring spouse's or common-law partner's pension income entered on line 17.",
    add(...amounts), 'Round once per slip, then add. ' + workings.join('. '), sources);
  return w.money('36', 'Amount from line 35 × Amount from line 22 / Amount from line 17',
    multiplyDivide(r35.amount, r22.amount, r17.amount), `${show(r35.amount)} × ${show(r22.amount)} / ${show(r17.amount)}`, [r35, r22, r17]);
}

export const taxDeducted: AddedLine = (input, { federal }) => draft => {
  const split = input.pensionSplit;
  const entries = draft.fed('43700');
  const total = add(...entries.map(e => e.amount)); // Step 6 checks this sum before asking for 43700.
  const label = FED_LINES['43700'];
  const working = entries.length ? `Sum of slips: ${entries.map(e => show(e.amount)).join(' + ')}` : 'No tax deducted on your slips';
  const sources = entries.map(({ input }) => ({ input }));
  if (!split?.splitAmount) return entries.length ? t1(draft).money('43700', label, total, working, sources) : null;
  const w = form(draft);
  const giving = split.role === 'transferring';
  const r36 = giving ? transferredTax(input, pensionSenior(input, federal), draft)
    : w.money('36', 'Amount from line 35 × Amount from line 22 / Amount from line 17', split.taxDeducted,
      'From your completed joint Form T1032', [{ input: 'pensionSplit.taxDeducted' }, draft.get('T1032', '22')]);
  const own = w.money(giving ? '37' : '40',
    `Total tax deducted from all of the ${split.role} spouse's or common-law partner's slips. Enter the amount that you would have entered on line 43700 of your return if you did not choose to split your eligible pension income. If you were a resident of Quebec on December 31, 2025, do not include any of your Quebec provincial income tax deducted.`,
    total, working, sources.length ? sources : ['t4aOas', 't4aP', 't4rifSlips', 't4Slips', 't4aSlips', 't4rspSlips', 't4eSlips'].map(input => ({ input })));
  const change = w.money(giving ? '38' : '41', 'Amount from line 36', r36.amount, 'Line 36', [r36]);
  if (!giving && BigInt(total) + BigInt(change.amount) > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new EntryError('pensionSplit.taxDeducted', 'The total tax deducted is too large. Check your slips and Form T1032, line 36.');
  }
  const result = giving
    ? w.money('39', 'Line 37 minus line 38', subtract(total, change.amount), `${show(total)} minus ${show(change.amount)}`, [own, change])
    : w.money('42', 'Line 40 plus line 41', add(total, change.amount), `${show(total)} + ${show(change.amount)}`, [own, change]);
  return t1(draft).money('43700', label, result.amount, `Form T1032, line ${result.ref.line}`, [result]);
};
