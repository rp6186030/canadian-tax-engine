// 5000-R pp. 5–7, checked 2026-12-22.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf
import { add, subtract, floorAtZero } from '../money';
import { applyRate } from '../rate';
import type { RateFile } from '../rate-file';
import type { ResultLine } from '../result';
import { federalRates, worksheet, show, type LineAmount } from './worksheet';
import { calculateFederalCredits, type CreditInputs } from './credits';

export type FederalTaxResult = {
  readonly lines: readonly ResultLine[];
  readonly totalCredits: LineAmount;
  readonly basicFederalTax: LineAmount;
  readonly netFederalTax: LineAmount;
  readonly taxOnTaxableIncome: LineAmount;
};

export function calculateFederalTax(from: CreditInputs & { taxableIncome: LineAmount }, rateFile: RateFile): FederalTaxResult {
  const rates = federalRates(rateFile, from.taxYear);
  const t = worksheet(from.taxYear, 'T1');
  const selected = rates.bracketFor('federalTaxBrackets', from.taxableIncome.amount);
  const b = selected.bracket;
  const l70 = t.money('70', 'Amount from line 26000', from.taxableIncome.amount, 'T1 line 26000', [from.taxableIncome]);
  const l71 = t.money('71', 'Income threshold', b.over, `Selected bracket threshold ${show(b.over)}`, [from.taxableIncome, selected]);
  const l72 = t.money('72', 'Line 70 minus line 71 (cannot be negative)', floorAtZero(subtract(l70.amount, l71.amount)), `${show(l70.amount)} minus ${show(l71.amount)}, not below zero`, [l70, l71]);
  const l74 = t.money('74', 'Line 72 multiplied by the percentage from line 73', applyRate(l72.amount, b.rate), `${show(l72.amount)} times ${b.rate.text}`, [l72, selected]);
  const l75 = t.money('75', 'Tax on income up to the threshold', b.constant, `Printed bracket constant ${show(b.constant)}`, [from.taxableIncome, selected]);
  const taxOnTaxableIncome = t.money('76', 'Federal tax on taxable income', add(l74.amount, l75.amount), `${show(l74.amount)} plus ${show(l75.amount)}`, [l74, l75]);
  const credits = calculateFederalCredits(from, rateFile);
  t.lines.push(...credits.lines);
  const carry = (line: string, label: string, source: LineAmount, note = '') => t.money(line, label, source.amount,
    `${source.ref.form} line ${source.ref.line}: ${show(source.amount)}${note}`, [source]);
  const omitted = '; other items in this calculation are out of scope';
  const l119 = carry('119', 'Enter the amount from line 76.', taxOnTaxableIncome);
  const l40400 = carry('40400', 'Line 119 plus line 120', l119, omitted);
  const l122 = carry('122', 'Amount from line 35000', credits.totalCredits);
  const l125 = carry('125', 'Add lines 122 to 124.', l122, omitted);
  const basicFederalTax = t.money('42900', 'Basic federal tax', floorAtZero(subtract(l40400.amount, l125.amount)), `${show(l40400.amount)} minus ${show(l125.amount)}, not below zero`, [l40400, l125]);
  const l128 = carry('128', 'Line 126 plus line 127', basicFederalTax, omitted);
  const l130 = carry('130', 'Line 128 minus line 129', l128, omitted);
  const l132 = carry('132', 'Line 130 plus line 131', l130, omitted);
  const l40600 = carry('40600', 'Federal tax', l132, omitted);
  const l41700 = carry('41700', 'Line 134 minus line 138 (if negative, enter "0")', l40600, omitted);
  const netFederalTax = carry('42000', 'Net federal tax', l41700, omitted);
  return { lines: t.lines, totalCredits: credits.totalCredits, basicFederalTax, netFederalTax, taxOnTaxableIncome };
}
