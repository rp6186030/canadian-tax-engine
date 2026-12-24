// 5000-S7 E (25) Parts B and E, T4RSP (25) page 2. See docs/rrsp-income-2025.md.
import type { Draft } from '../draft';
import { EntryError } from '../entry-error';
import { INCOME_BOXES } from '../input/sections/t4rsp';
import type { SupportedTaxInput } from '../input/types';
import { add, floorAtZero, subtract, ZERO } from '../money';
import type { RateFiles } from '../rate-file';
import { awardAmounts } from './scholarships';
import { federalRates, show, worksheet, type LineAmount } from './worksheet';

function partE(input: SupportedTaxInput, files: RateFiles, draft: Draft) {
  const sheet = worksheet(input.taxYear, 'S7', 'Part E', draft.lines);
  for (const [box, line, plan, id] of [
    ['box27', '24700', 'HBP', 'hbpWithdrawalLimit'],
    ['box25', '26300', 'LLP', 'llpAnnualWithdrawalLimit'],
  ] as const) {
    const amounts = input.t4rspSlips.flatMap((slip, i) => slip[box]
      ? [{ amount: slip[box], input: `t4rspSlips[${i}].${box}` }] : []);
    if (!amounts.length) continue;
    const limit = federalRates(files.federal, input.taxYear).amount(id);
    let total = ZERO;
    for (const { amount, input: field } of amounts) {
      if (amount > subtract(limit.amount, total)) {
        throw new EntryError(field, `The ${plan} withdrawals exceed the limit. The issuer should report the excess in box 22. Ask the issuer if you need a corrected T4RSP.`);
      }
      total = add(total, amount);
    }
    sheet.money(line, `${plan}: Amount from box ${box.slice(3)} from all of your 2025 T4RSP slips`, total,
      `Sum of slips: ${amounts.map(a => show(a.amount)).join(' + ')}`, amounts);
  }
}

export const hbpLlpIncome = (input: SupportedTaxInput, files: RateFiles) => (draft: Draft): LineAmount | null => {
  partE(input, files, draft);
  const boxes = input.t4rspSlips.flatMap((slip, i) => INCOME_BOXES.flatMap(box => slip[box]
    ? [{ amount: slip[box], input: `t4rspSlips[${i}].${box}` }] : []));
  const working: string[] = [];
  const sources = boxes.map(({ input }) => ({ input }));
  let amount = add(...boxes.map(box => box.amount));
  if (boxes.length) working.push(`T4RSP amounts: ${boxes.map(box => show(box.amount)).join(' + ')}`);
  const entry = input.rrspRepayments;
  if (entry) {
    const hbp = floorAtZero(subtract(entry.hbpRequired, entry.hbpDesignated));
    const llp = floorAtZero(subtract(entry.llpRequired, entry.llpDesignated));
    if (hbp || llp) {
      amount = add(amount, hbp, llp);
      working.push(`HBP: ${show(entry.hbpRequired)} minus ${show(entry.hbpDesignated)}, not below zero, is ${show(hbp)}. LLP: ${show(entry.llpRequired)} minus ${show(entry.llpDesignated)}, not below zero, is ${show(llp)}. Add the two shortfalls`);
      for (const key of ['hbpRequired', 'hbpDesignated', 'llpRequired', 'llpDesignated']) {
        sources.push({ input: `rrspRepayments.${key}` });
      }
    }
  }
  // The entry check cannot see Schedule 3 gains. Include later income before row 21 adds it.
  const previous = ['10100', '10400', '11300', '11400', '11500', '11600', '11700', '11900',
    '12000', '12100', '12200', '12500', '12600', '12700', '12800'];
  let total = previous.reduce((sum, line) => sum + BigInt(draft.find('T1', line)?.amount ?? ZERO), BigInt(amount));
  if (total > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new EntryError(boxes[0]?.input ?? 'rrspRepayments', 'RRSP income and other income make a total too large. Check the entries.');
  }
  if (draft.find('T1', '12700')) {
    const later = [...draft.fed('13000'), ...draft.fed('14400'), ...draft.fed('14500')];
    if (input.t4aSlips.some(s => s.box105)) total += BigInt(awardAmounts(input, files.federal).taxable);
    if (later.reduce((sum, item) => sum + BigInt(item.amount), total) > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new EntryError('capitalGains', 'Capital gains and other income make a total too large. Check the entries.');
    }
  }
  if (amount === ZERO) return null;
  return worksheet(input.taxYear, 'T1', undefined, draft.lines).money('12900',
    'Registered retirement savings plan (RRSP) income (from all T4RSP slips)', amount,
    working.join('. Add repayment shortfalls. '), sources);
};
