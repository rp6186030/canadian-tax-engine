// 5000-R pp. 5–7, checked 2026-12-22.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf
import type { SupportedTaxInput } from '../input/types';
import { minimum41700 } from './minimum-tax-return';
import { createDraft, type Draft } from '../draft';
import { add, subtract, floorAtZero } from '../money';
import { applyRate } from '../rate';
import type { RateFile } from '../rate-file';
import type { ResultLine } from '../result';
import { addLines, federalRates, worksheet, show, type LineAmount } from './worksheet';
import { calculateFederalCredits, type CreditInputs } from './credits';

export type FederalTaxResult = {
  readonly lines: readonly ResultLine[];
  readonly totalCredits: LineAmount;
  readonly basicFederalTax: LineAmount;
  readonly netFederalTax: LineAmount;
  readonly taxOnTaxableIncome: LineAmount;
};

export function calculateFederalTax(
  from: CreditInputs & { taxableIncome: LineAmount }, rateFile: RateFile, draft: Draft = createDraft(from.taxYear), input?: SupportedTaxInput,
): FederalTaxResult {
  const rates = federalRates(rateFile, from.taxYear);
  const t = worksheet(from.taxYear, 'T1', undefined, draft.lines);
  const selected = rates.bracketFor('federalTaxBrackets', from.taxableIncome.amount);
  const b = selected.bracket;
  const l70 = t.money('70', 'Amount from line 26000', from.taxableIncome.amount, 'T1 line 26000', [from.taxableIncome]);
  const l71 = t.money('71', 'Income threshold', b.over, `Selected bracket threshold ${show(b.over)}`, [from.taxableIncome, selected]);
  const l72 = t.money('72', 'Line 70 minus line 71 (cannot be negative)', floorAtZero(subtract(l70.amount, l71.amount)), `${show(l70.amount)} minus ${show(l71.amount)}, not below zero`, [l70, l71]);
  const l74 = t.money('74', 'Line 72 multiplied by the percentage from line 73', applyRate(l72.amount, b.rate), `${show(l72.amount)} times ${b.rate.text}`, [l72, selected]);
  const l75 = t.money('75', 'Tax on income up to the threshold', b.constant, `Printed bracket constant ${show(b.constant)}`, [from.taxableIncome, selected]);
  const taxOnTaxableIncome = t.money('76', 'Federal tax on taxable income', add(l74.amount, l75.amount), `${show(l74.amount)} plus ${show(l75.amount)}`, [l74, l75]);
  const credits = calculateFederalCredits(from, rateFile, draft);
  const carry = (line: string, label: string, source: LineAmount, note = '') => t.money(line, label, source.amount,
    `${source.ref.form} line ${source.ref.line}: ${show(source.amount)}${note}`, [source]);
  // A printed "minus" row. Without a claim the line above is carried down.
  const less = (line: string, label: string, above: LineAmount, claim: LineAmount | null, floor: boolean, blank: string): LineAmount => {
    if (claim === null) return carry(line, label, above, `. ${blank}`);
    const left = subtract(above.amount, claim.amount);
    return t.money(line, label, floor ? floorAtZero(left) : left,
      `${show(above.amount)} minus ${show(claim.amount)}${floor ? ', not below zero' : ''}`, [above, claim]);
  };
  const l119 = carry('119', 'Enter the amount from line 76.', taxOnTaxableIncome);
  // Not asked for, because each one changes other lines too: 40424 (split income), 127 (income earned
  // outside Canada), 131 (investment tax credit recapture), 133 (logging) and minimum tax on 41700.
  const l40400 = carry('40400', 'Line 119 plus line 120', l119, '. Line 120 is blank');
  const l122 = carry('122', 'Amount from line 35000', credits.totalCredits);
  // Part 8 needs line 41600 before a claim can be made on 40427. These
  // credits do not depend on basic federal tax. Keep the ordinary order otherwise.
  const credits41600 = () => {
    const claims = draft.askEach('T1', ['41000', '41200', '41400']);
    return claims.length === 0 ? null : addLines(t, '41600', 'Add lines 135 to 137.', claims);
  };
  const early = input?.minimumTaxCarryover?.claimed ? credits41600() : undefined;
  const l125 = addLines(t, '125', 'Add lines 122 to 124.', [l122, ...draft.askEach('T1', ['40425', '40427'])]);
  const basicFederalTax = t.money('42900', 'Basic federal tax', floorAtZero(subtract(l40400.amount, l125.amount)), `${show(l40400.amount)} minus ${show(l125.amount)}, not below zero`, [l40400, l125]);
  const l128 = carry('128', 'Line 126 plus line 127', basicFederalTax, '. Line 127 is blank');
  const l130 = less('130', 'Line 128 minus line 129', l128, draft.ask('T1', '40500'), false, 'Line 129 is blank');
  const l132 = carry('132', 'Line 130 plus line 131', l130, '. Line 131 is blank');
  const l40600 = t.money('40600', 'Federal tax', floorAtZero(l132.amount), `T1 line 132: ${show(l132.amount)}, not below zero. Line 133 is blank`, [l132]);
  const l41600 = early === undefined ? credits41600() : early;
  const minimum = input && minimum41700(draft, input, rateFile, l41600);
  const l41700 = minimum ? t.money('41700', 'Line 134 minus line 138 (if negative, enter "0")',
    minimum.amount, 'Form T691 Part 6 line 14 replaces the regular calculation', [minimum]) : less('41700', 'Line 134 minus line 138 (if negative, enter "0")', l40600, l41600, true, 'Line 138 is blank');
  const netFederalTax = addLines(t, '42000', 'Net federal tax', [l41700, ...draft.askEach('T1', ['41500', '41800'])]);
  return { lines: t.lines, totalCredits: credits.totalCredits, basicFederalTax, netFederalTax, taxOnTaxableIncome };
}
