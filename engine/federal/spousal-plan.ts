// T2205 E (25), pages 1–2. See docs/spousal-plan-2025.md.
import type { Draft } from '../draft';
import { EntryError } from '../entry-error';
import { seniorBirthYear } from '../input/sections/seniors';
import { contributionKeys, hasContributions, priorUse } from '../input/sections/spousalPlan';
import { INCOME_BOXES } from '../input/sections/t4rsp';
import type { SupportedTaxInput } from '../input/types';
import { add, cents, minCents, subtract, ZERO, type Cents } from '../money';
import type { ResultLine } from '../result';
import { UnsupportedError } from '../unsupported-error';
import { show, worksheet, type LineAmount, type Source } from './worksheet';

type Shares = { rrsp?: LineAmount; rrif?: LineAmount };
const scope = { input: 'questions.spousalPlanIncome' };
const confirmed = { input: 'spousalPlan.meetsConditions' };
const path = 'spousalPlan.received.';
type Amount = { input: string; amount: Cents };

function total(entries: Amount[]) {
  let sum = 0n;
  for (const entry of entries) {
    sum += BigInt(entry.amount);
    if (sum > BigInt(Number.MAX_SAFE_INTEGER)) throw new EntryError(entry.input, 'The total on Form T2205 is too large. Check the entries.');
  }
  return cents(Number(sum));
}

// Run before the first possible destination (11500). The income check uses the
// same rows in a separate worksheet so the gross slip is never counted twice.
export function spousalForm(input: SupportedTaxInput, lines: ResultLine[] = []): Shares {
  const r = input.spousalPlan?.received;
  if (!r || !hasContributions(r)) return {};
  const w = worksheet(input.taxYear, 'T2205', undefined, lines);
  const shares: Shares = {};
  const contributions = contributionKeys.map(key => ({ input: path + key, amount: r[key] }));
  const contributed = total(contributions);
  const sum = (items: Amount[]) => items.map(item => show(item.amount)).join(' + ');
  type Box = 'box16' | 'box22' | 'box24';
  const box = (line: string, label: string, key: Box) => {
    const slip = key === 'box22' ? 't4rspSlips' : 't4rifSlips';
    const slips: readonly ({ spousal: boolean } & Partial<Record<Box, Cents | null>>)[] = input[slip];
    const items = slips.flatMap((s, i) => {
      const amount = s[key];
      const field = `${slip}[${i}]`;
      return s.spousal && amount ? [{ input: field + '.' + key, amount, flag: { input: field + '.spousal' } }] : [];
    });
    return w.money(line, label, total(items), `Spousal slips, box ${key.slice(3)}: ${sum(items)}`,
      [...items.flatMap(item => [item, item.flag]), scope, confirmed]);
  };
  const minus = (line: string, label: string, a: LineAmount, b?: LineAmount) =>
    w.money(line, label, subtract(a.amount, b?.amount ?? ZERO), `${show(a.amount)} minus ${show(b?.amount ?? ZERO)}`,
      b ? [a, b] : [a, { input: path + 'prior' }]);
  const lesser = (line: string, label: string, a: LineAmount, b: LineAmount) =>
    w.money(line, label, minCents(a.amount, b.amount), `Lesser of ${show(a.amount)} and ${show(b.amount)}`, [a, b]);
  const previous = (line: string, label: string) => {
    if (!r.prior) return undefined;
    const { used2023, used2024 } = priorUse(r.prior);
    return w.money(line, label, add(used2023, used2024),
      `Oldest first. After using 2021 and 2022 contributions for 2023: ${show(used2023)}. After using the remaining 2022 contributions for 2024: ${show(used2024)}. Add both amounts`,
      Object.keys(r.prior).map(key => ({ input: path + 'prior.' + key })));
  };
  const paid = "Enter the total amount that your spouse or common-law partner contributed to your RRSPs and SPP in the year you indicated above and the two preceding years.";
  const used = (line: string) => `Enter the part of the amount from line ${line} that your spouse or common-law partner contributed to your RRSPs and SPP in the two preceding years and included in their income for one of those two preceding years.`;
  let six: LineAmount | undefined, seven: LineAmount | undefined, ten: LineAmount | undefined;
  if (input.t4rspSlips.some(s => s.spousal && s.box22)) {
    const one = box('1', "Add the amounts from boxes 20, 22 and 26 of all your T4RSP slips and part of the amount from box 18 of your T4A slips that relate to SPP amount you received from spousal or common-law partner's RRSPs or SPP for the year you indicated above. Enter the total.", 'box22');
    const three = w.money('3', 'Line 1 plus line 2', one.amount, 'Line 1. No taxable FHSA transfer', [one, scope]);
    const five = w.money('5', 'Line 3 minus line 4', three.amount, 'Line 3. No direct transfer or qualifying annuity purchase', [three, scope]);
    six = w.money('6', paid, contributed, sum(contributions), contributions);
    seven = previous('7', used('6'));
    const eight = minus('8', 'Line 6 minus line 7', six, seven);
    const nine = w.money('9', 'Enter the amount from line 3.', three.amount, 'Line 3', [three]);
    ten = lesser('10', "Enter the amount from line 5 or line 8, whichever is less. If part of this amount relates to withdrawals from an RRSP (including transfers from an RRSP that are considered to be taxable withdrawals), your spouse or common-law partner must report it on line 12900 of their income tax and benefit return for the year you indicated above. If part of this amount relates to withdrawals from an SPP, your spouse or common-law partner must report it on line 11500 of their income tax and benefit return if they are 65 or older at the end of the year, or on line 13000 otherwise, for the year you indicated above.", five, eight);
    shares.rrsp = minus('11', 'Line 9 minus line 10. If part of this amount relates to withdrawals from an RRSP (including transfers from an RRSP that are considered to be taxable withdrawals), you must report it on line 12900 of your own income tax and benefit return for the year you indicated above. If part of this amount relates to withdrawals from an SPP, you must report it on line 11500 of your own income tax and benefit return if you are 65 or older at the end of the year, or on line 13000 otherwise, for the year you indicated above.', nine, ten);
  }
  if (input.t4rifSlips.some(s => s.spousal && s.box24)) {
    const thirteen = box('13', "Enter the total amounts from box 24 of the T4RIF slips you received from spousal or common-law partner's RRIFs in the year you indicated above.", 'box24');
    const fifteen = w.money('15', 'Line 13 minus line 14', thirteen.amount, 'Line 13. No direct transfer or qualifying annuity purchase', [thirteen, scope]);
    const sixteen = w.money('16', 'Line 12 plus line 15', fifteen.amount, 'Line 15. No deregistered RRIF', [fifteen, { input: 'questions.rrifExceptions' }]);
    const seventeen = w.money('17', paid + ' If you filled in Part 1 above, enter the amount from line 6.',
      contributed, six ? 'Line 6' : sum(contributions), six ? [six] : contributions);
    const label = used('17') + ' If you filled in Part 1 above, add the amounts from line 7 and line 10 and enter the result.';
    const eighteen = ten ? w.money('18', label, add(seven?.amount ?? ZERO, ten.amount),
      `${show(seven?.amount ?? ZERO)} + ${show(ten.amount)}`, [seven ?? { input: path + 'prior' }, ten]) : previous('18', label);
    const nineteen = minus('19', 'Line 17 minus line 18', seventeen, eighteen);
    const twenty = box('20', "Add the amounts from boxes 16 and 20 of all T4RIF slips you received from spousal or common-law partner's RRIFs in the year you indicated above and enter the total.", 'box16');
    const moved = lesser('21', 'Enter the amount from line 16 or line 19, whichever is less. If your spouse or common-law partner was 65 or older at the end of the year you indicated above, they must report this amount on line 11500 of their income tax and benefit return for that year. Otherwise, your spouse or common-law partner reports it on line 13000.', sixteen, nineteen);
    shares.rrif = minus('22', 'Line 20 minus line 21. If you were 65 or older at the end of the year you indicated above, report this amount on line 11500 of your own income tax and benefit return for that year. Otherwise, report it on line 13000.', twenty, moved);
    const split = input.pensionSplit;
    if (moved.amount && input.birthYear <= seniorBirthYear && split?.role === 'transferring' && split.splitAmount && input.t4rifSlips.some(s => s.spousal && s.box24 && s.box28)) {
      throw new UnsupportedError({ code: 'SPOUSAL_RRIF_SPLIT', field: 'pensionSplit', cra: 'Form T1032, line 35',
        message: 'Part of your RRIF income goes to your partner on Form T2205. Form T1032 does not say how to divide the tax deducted on that slip for pension splitting. Check with the CRA.' });
    }
  }
  return shares;
}

export function writtenShare(draft: Draft, line: '11' | '22') {
  return draft.lines.some(row => row.ref.form === 'T2205' && row.ref.line === line) ? draft.get('T2205', line) : undefined;
}

export type Payment = Amount & { row?: LineAmount; plan?: string; copied?: '10' | '21' };
export function planPayments(input: SupportedTaxInput, own: LineAmount | undefined, key: 'line10' | 'line21'): Payment[] {
  const items: Payment[] = [];
  if (own?.amount) items.push({ input: 'spousalPlan.received', row: own, amount: own.amount });
  const copied = input.spousalPlan?.[key];
  if (copied) items.push({ input: 'spousalPlan.' + key, amount: copied, copied: key === 'line10' ? '10' : '21' });
  return items;
}

export function paymentSources(items: Payment[]): Source[] {
  const sources: Source[] = items.map(item => item.row ?? { input: item.input });
  if (items.some(item => item.copied)) sources.push(confirmed, scope);
  return sources;
}

export function paymentSum(items: Payment[], prefix: string) {
  if (!items.some(item => item.row || item.copied)) return prefix + items.map(item => show(item.amount)).join(' + ');
  return items.map(item => {
    if (item.row) return `T2205 line ${item.row.ref.line} (${show(item.amount)})`;
    if (item.copied) return `Partner’s T2205 line ${item.copied} (${show(item.amount)})`;
    return show(item.amount);
  }).join(' + ');
}

export function rrspAmounts(input: SupportedTaxInput, share?: LineAmount): Payment[] {
  const boxes = input.t4rspSlips.flatMap((slip, i) => INCOME_BOXES.flatMap(box =>
    slip[box] && !(share && slip.spousal && box === 'box22') ? [{ amount: slip[box], input: `t4rspSlips[${i}].${box}` }] : []));
  return [...boxes, ...planPayments(input, share, 'line10')];
}
