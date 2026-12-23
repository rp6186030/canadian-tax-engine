// Form SK428 (5008-C E (25)), Parts A, B and C: Saskatchewan tax.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf
// Rows that are only for items outside this version are left out. The printed percentage rows
// (5 and 52) are shown in the working of the rows that multiply by them.
import { add, floorAtZero, subtract } from '../money';
import { applyRate } from '../rate';
import type { RateFile } from '../rate-file';
import type { LineRef, ResultLine } from '../result';
import { ratesFor, show, worksheet, type LineAmount } from '../federal/worksheet';

export type SaskatchewanTaxResult = {
  readonly lines: readonly ResultLine[];
  readonly saskatchewanTax: LineAmount; // SK428 line 82, for T1 line 42800
};

// Names the other form, because SK428 has rows with the same numbers.
const nameOf = ({ form, part, line }: LineRef): string => `${form}${part === undefined ? '' : `, ${part}`}, line ${line}`;

export function calculateSaskatchewanTax(
  from: { taxYear: number; taxableIncome: LineAmount; baseCpp: LineAmount; eiPremiums: LineAmount },
  rateFile: RateFile,
): SaskatchewanTaxResult {
  const rates = ratesFor('saskatchewan', rateFile, from.taxYear);
  const form = worksheet(from.taxYear, 'SK428');
  const carry = (line: string, label: string, source: LineAmount): LineAmount =>
    form.money(line, label, source.amount, `Line ${source.ref.line}`, [source]);

  // --- Part A: tax on taxable income, in the one column that applies ---
  const l1 = form.money('1', 'Taxable income from line 26000 of your return', from.taxableIncome.amount,
    nameOf(from.taxableIncome.ref), [from.taxableIncome]);
  const column = rates.bracketFor('taxBrackets', l1.amount);
  const { over, upTo, rate, constant } = column.bracket;
  let heading = `Line 1 is more than ${show(over)}`;
  if (upTo !== null) heading = over === 0 ? `Line 1 is ${show(upTo)} or less` : `${heading} but not more than ${show(upTo)}`;
  const l2 = carry('2', 'Amount from line 1', l1);
  const l3 = form.money('3', 'Amount subtracted from line 2', over, `Printed in the column: ${heading}`, [column]);
  const l4 = form.money('4', 'Line 2 minus line 3 (cannot be negative)', floorAtZero(subtract(l2.amount, l3.amount)),
    `${show(l2.amount)} minus ${show(l3.amount)}, not below zero`, [l2, l3]);
  const l6 = form.money('6', 'Line 4 multiplied by the percentage from line 5', applyRate(l4.amount, rate),
    `${show(l4.amount)} times ${rate.text}`, [l4, column]);
  const l7 = form.money('7', 'Amount added to line 6', constant, `Printed in the column: ${heading}`, [column]);
  const l8 = form.money('8', 'Saskatchewan tax on taxable income', add(l6.amount, l7.amount),
    `${show(l6.amount)} plus ${show(l7.amount)}`, [l6, l7]);

  // --- Part B: non-refundable tax credits ---
  const bpa = rates.amount('basicPersonalAmount');
  const l58040 = form.money('58040', 'Basic personal amount', bpa.amount, `Claim ${show(bpa.amount)}`, [bpa]);
  const l20 = form.money('20', 'Add lines 9, 10, 13, and 16 to 19.', l58040.amount,
    'Line 58040 (row 9). Rows 10, 13 and 16 to 19 are not covered', [l58040]);
  const l21 = carry('21', 'Amount from line 20 of the previous page', l20);
  const l58240 = form.money('58240', 'CPP or QPP contributions: amount from line 30800 of your return', from.baseCpp.amount,
    `T1 line 30800, carried from ${nameOf(from.baseCpp.ref)}`, [from.baseCpp]);
  const l58300 = form.money('58300', 'Employment insurance premiums: amount from line 31200 of your return', from.eiPremiums.amount,
    `T1 line 31200, carried from ${nameOf(from.eiPremiums.ref)}`, [from.eiPremiums]);
  const l31 = form.money('31', 'Add lines 22 to 30.', add(l58240.amount, l58300.amount),
    `${show(l58240.amount)} plus ${show(l58300.amount)}. Rows 23 and 25 to 30 are not covered`, [l58240, l58300]);
  const l32 = form.money('32', 'Line 21 plus line 31', add(l21.amount, l31.amount),
    `${show(l21.amount)} plus ${show(l31.amount)}`, [l21, l31]);
  const l35 = form.money('35', 'Add lines 32 to 34.', l32.amount, 'Line 32. Rows 33 and 34 are not covered', [l32]);
  const l38 = form.money('38', 'Add lines 35 to 37.', l35.amount, 'Line 35. Rows 36 and 37 are not covered', [l35]);
  const l42 = form.money('42', 'Add lines 38 to 41.', l38.amount, 'Line 38. Rows 39 to 41 are not covered', [l38]);
  const l58800 = form.money('58800', 'Line 42 plus line 50', l42.amount,
    'Line 42. Medical expenses (rows 43 to 50) are not covered', [l42]);
  const creditRate = rates.rate('nonRefundableTaxCreditRate');
  const l58840 = form.money('58840', 'Line 51 multiplied by the percentage from line 52', applyRate(l58800.amount, creditRate.rate),
    `${show(l58800.amount)} times ${creditRate.rate.text}`, [l58800, creditRate]);
  const l61500 = form.money('61500', 'Saskatchewan non-refundable tax credits', l58840.amount,
    'Line 58840 (row 53). Donations and gifts (rows 54 to 56) are not covered', [l58840]);

  // --- Part C: Saskatchewan tax ---
  const l58 = carry('58', 'Saskatchewan tax on taxable income from line 8', l8);
  const l60 = form.money('60', 'Line 58 minus line 59', l58.amount, 'Line 58. Row 59 is not covered', [l58]);
  const l62 = form.money('62', 'Line 60 plus line 61', l60.amount, 'Line 60. Row 61 is not covered', [l60]);
  const l63 = form.money('63', 'Saskatchewan non-refundable tax credits from line 57', l61500.amount,
    'Line 61500 (row 57)', [l61500]);
  const l66 = form.money('66', 'Add lines 63 to 65.', l63.amount, 'Line 63. Rows 64 and 65 are not covered', [l63]);
  const l67 = form.money('67', 'Line 62 minus line 66 (if negative, enter "0")', floorAtZero(subtract(l62.amount, l66.amount)),
    `${show(l62.amount)} minus ${show(l66.amount)}, not below zero`, [l62, l66]);
  const l69 = form.money('69', 'Line 67 plus line 68', l67.amount, 'Line 67. Row 68 is not covered', [l67]);
  const l71 = form.money('71', 'Line 69 minus line 70 (if negative, enter "0")', l69.amount, 'Line 69. Row 70 is not covered', [l69]);
  const l74 = form.money('74', 'Line 71 minus line 73 (if negative, enter "0")', l71.amount,
    'Line 71. Political contributions (rows 72 and 73) are not covered', [l71]);
  const l78 = form.money('78', 'Line 74 minus line 77 (if negative, enter "0")', l74.amount,
    'Line 74. Rows 75 to 77 are not covered', [l74]);
  const l80 = form.money('80', 'Line 78 minus line 79 (if negative, enter "0")', l78.amount, 'Line 78. Row 79 is not covered', [l78]);
  const l82 = form.money('82', 'Saskatchewan tax', l80.amount, 'Line 80. Row 81 is not covered', [l80]);

  return { lines: form.lines, saskatchewanTax: l82 };
}
