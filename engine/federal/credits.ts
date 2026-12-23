// 5000-R pp. 5–6 and 5000-D1 pp. 3, 7, checked 2026-12-22.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf
import { add, subtract, minCents, floorAtZero, multiplyDivide } from '../money';
import { applyRate } from '../rate';
import type { RateFile } from '../rate-file';
import type { ResultLine } from '../result';
import { federalRates, worksheet, show, type LineAmount } from './worksheet';

export type CreditInputs = {
  taxYear: number; employmentIncome: LineAmount; netIncome: LineAmount;
  baseCpp: LineAmount; eiPremiums: LineAmount;
};

export type FederalCreditsResult = {
  readonly lines: readonly ResultLine[];
  readonly totalCredits: LineAmount;
  readonly basicPersonalAmount: LineAmount;
  readonly employmentAmount: LineAmount;
  readonly topUp: LineAmount;
};

export function calculateFederalCredits(from: CreditInputs, rateFile: RateFile): FederalCreditsResult {
  const rates = federalRates(rateFile, from.taxYear);
  const t = worksheet(from.taxYear, 'T1');
  const w = worksheet(from.taxYear, '5000-D1', 'Line 30000 worksheet', t.lines);
  const maximum = rates.amount('federalBasicPersonalAmountMax');
  const minimum = rates.amount('federalBasicPersonalAmountMin');
  const lower = rates.amount('federalBasicPersonalAmountThreshold');
  const upper = rates.amount('federalBasicPersonalAmountUpperThreshold');
  let basicPersonalAmount: LineAmount;
  if (from.netIncome.amount <= lower.amount || from.netIncome.amount >= upper.amount) {
    const selected = from.netIncome.amount <= lower.amount ? maximum : minimum;
    basicPersonalAmount = t.money('30000', 'Basic personal amount', selected.amount,
      `Net income ${show(from.netIncome.amount)}: ${from.netIncome.amount <= lower.amount ? 'at or below' : 'at or above'} ${show(from.netIncome.amount <= lower.amount ? lower.amount : upper.amount)}`,
      [from.netIncome, from.netIncome.amount <= lower.amount ? lower : upper, selected]);
  } else {
    const supplement = rates.amount('federalBasicPersonalAmountSupplement');
    const span = rates.amount('federalBasicPersonalAmountPhaseOutSpan');
    const a = w.money('1', 'Base amount', minimum.amount, show(minimum.amount), [minimum]);
    const b = w.money('2', 'Supplement amount', supplement.amount, show(supplement.amount), [supplement]);
    const c = w.money('3', 'Amount from line 23600 of your return', from.netIncome.amount, 'T1 line 23600', [from.netIncome]);
    const d = w.money('4', 'Income threshold', lower.amount, show(lower.amount), [lower]);
    const e = w.money('5', 'Line 3 minus line 4', subtract(c.amount, d.amount), `${show(c.amount)} minus ${show(d.amount)}`, [c, d]);
    const f = w.money('6', 'Divisor', span.amount, show(span.amount), [span]);
    const h = w.money('8', 'Supplement amount', supplement.amount, show(supplement.amount), [supplement]);
    const i = w.money('9', 'Line 7 multiplied by line 8', multiplyDivide(e.amount, h.amount, f.amount),
      `Exact line 7 fraction ${e.amount}/${f.amount} times ${show(h.amount)}; rounded once to cents here`, [e, f, h]);
    const j = w.money('10', 'Line 2 minus line 9 (if negative, enter "0")', floorAtZero(subtract(b.amount, i.amount)), `${show(b.amount)} minus ${show(i.amount)}, not below zero`, [b, i]);
    const k = w.money('11', 'Line 1 plus line 10', minCents(add(a.amount, j.amount), maximum.amount), `${show(a.amount)} plus ${show(j.amount)}, maximum ${show(maximum.amount)}`, [a, j, maximum]);
    basicPersonalAmount = t.money('30000', 'Basic personal amount', k.amount, 'Line 30000 worksheet line 11', [k]);
  }
  const carry = (line: string, label: string, source: LineAmount, note = '') => t.money(line, label, source.amount,
    `${source.ref.form}${source.ref.part === undefined ? '' : ` ${source.ref.part}`} line ${source.ref.line}: ${show(source.amount)}${note}`, [source]);
  const omitted = '; other rows in this total are out of scope';
  const l84 = carry('84', 'Add lines 77 to 83.', basicPersonalAmount, omitted);
  const l85 = carry('85', 'Enter the amount from line 84 of the previous page.', l84);
  const cpp = carry('30800', 'Base CPP or QPP contributions through employment income', from.baseCpp);
  const ei = carry('31200', 'Employment insurance premiums through employment', from.eiPremiums);
  const cap = rates.amount('canadaEmploymentAmountMax');
  const employmentAmount = t.money('31260', 'Canada employment amount', minCents(from.employmentIncome.amount, cap.amount),
    `Lesser of ${show(from.employmentIncome.amount)} and ${show(cap.amount)}; other employment income is out of scope`, [from.employmentIncome, cap]);
  const l96 = t.money('96', 'Add lines 86 to 95.', add(cpp.amount, ei.amount, employmentAmount.amount), `${show(cpp.amount)} plus ${show(ei.amount)} plus ${show(employmentAmount.amount)}${omitted}`, [cpp, ei, employmentAmount]);
  const l98 = t.money('98', 'Add lines 85, 96, and 97.', add(l85.amount, l96.amount), `${show(l85.amount)} plus ${show(l96.amount)}; pension income amount is out of scope`, [l85, l96]);
  const l101 = carry('101', 'Add lines 98 to 100.', l98, omitted);
  const l106 = carry('106', 'Add lines 101 to 105.', l101, omitted);
  const l33500 = carry('33500', 'Line 106 plus line 112', l106, '; medical expenses are out of scope');
  const rate = rates.rate('federalNonRefundableCreditRate');
  const l33800 = t.money('33800', 'Line 113 multiplied by the percentage from line 114', applyRate(l33500.amount, rate.rate), `${show(l33500.amount)} times ${rate.rate.text}`, [l33500, rate]);
  const top = worksheet(from.taxYear, '5000-D1', 'Line 34990 worksheet', t.lines);
  const l1 = top.money('1', 'Amount from line 33800 of your return', l33800.amount, 'T1 line 33800', [l33800]);
  const l3 = top.money('3', 'Line 1 plus line 2', l1.amount, `${show(l1.amount)}; Schedule 9 donations are out of scope`, [l1]);
  const threshold = rates.amount('topUpTaxCreditThreshold');
  const l4 = top.money('4', 'Threshold', threshold.amount, show(threshold.amount), [threshold]);
  const l5 = top.money('5', 'Line 3 minus line 4 (if negative, enter "0")', floorAtZero(subtract(l3.amount, l4.amount)), `${show(l3.amount)} minus ${show(l4.amount)}, not below zero`, [l3, l4]);
  const topRate = rates.rate('topUpTaxCreditRate');
  const l7 = top.money('7', 'Line 5 multiplied by the percentage from line 6', applyRate(l5.amount, topRate.rate), `${show(l5.amount)} times ${topRate.rate.text}`, [l5, topRate]);
  const topUp = carry('34990', 'Top-up tax credit', l7);
  const totalCredits = t.money('35000', 'Total federal non-refundable tax credits', add(l33800.amount, topUp.amount), `${show(l33800.amount)} plus ${show(topUp.amount)}; donations and gifts are out of scope`, [l33800, topUp]);
  return { lines: t.lines, totalCredits, basicPersonalAmount, employmentAmount, topUp };
}
