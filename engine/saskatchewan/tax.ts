// Form SK428 (5008-C E (25)), Parts A, B and C: Saskatchewan tax.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf
// Blank rows are left out. Rows this file does not work out are asked for (see draft.ts). The printed percentage rows
// (5 and 52) are shown in the working of the rows that multiply by them.
import { createDraft, type Draft } from '../draft';
import { add, floorAtZero, subtract } from '../money';
import { applyRate } from '../rate';
import type { RateFile } from '../rate-file';
import type { LineRef, ResultLine } from '../result';
import { addLines, ratesFor, show, worksheet, type LineAmount } from '../federal/worksheet';
import { employmentLine, employmentTotal } from '../federal/employment';

export type SaskatchewanTaxResult = {
  readonly lines: readonly ResultLine[];
  readonly saskatchewanTax: LineAmount; // SK428 line 82, for T1 line 42800
};

// Names the other form, because SK428 has rows with the same numbers.
const nameOf = ({ form, part, line }: LineRef): string => `${form}${part === undefined ? '' : `, ${part}`}, line ${line}`;

export function calculateSaskatchewanTax(
  from: { taxYear: number; taxableIncome: LineAmount; baseCpp: LineAmount | null; eiPremiums: LineAmount | null; hasEmployment?: boolean },
  rateFile: RateFile,
  draft: Draft = createDraft(from.taxYear),
): SaskatchewanTaxResult {
  const rates = ratesFor('saskatchewan', rateFile, from.taxYear);
  const employed = from.hasEmployment ?? true;
  const form = worksheet(from.taxYear, 'SK428', undefined, draft.lines);
  const carry = (line: string, label: string, source: LineAmount): LineAmount =>
    form.money(line, label, source.amount, `Line ${source.ref.line}`, [source]);

  const ask = (...lines: string[]): readonly LineAmount[] => draft.askEach('SK428', lines);
  // A printed "minus" row. Without a claim the line above is carried down.
  const less = (line: string, label: string, above: LineAmount, claim: LineAmount | null, floor: boolean, blank: string): LineAmount => {
    if (claim === null) return form.money(line, label, above.amount, `Line ${above.ref.line}. ${blank}`, [above]);
    const left = subtract(above.amount, claim.amount);
    return form.money(line, label, floor ? floorAtZero(left) : left,
      `${show(above.amount)} minus ${show(claim.amount)}${floor ? ', not below zero' : ''}`, [above, claim]);
  };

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
  const l20 = addLines(form, '20', 'Add lines 9, 10, 13, and 16 to 19.', [l58040, ...ask('58080', '58120', '58160', '58200', '58210', '58220')]);
  const l21 = carry('21', 'Amount from line 20 of the previous page', l20);
  const l58240 = employmentLine(employed, from.baseCpp, '30800', source =>
    form.money('58240', 'CPP or QPP contributions: amount from line 30800 of your return', source.amount,
      `T1 line 30800, carried from ${nameOf(source.ref)}`, [source]));
  const afterCpp = ask('58280');
  const l58300 = employmentLine(employed, from.eiPremiums, '31200', source =>
    form.money('58300', 'Employment insurance premiums: amount from line 31200 of your return', source.amount,
      `T1 line 31200, carried from ${nameOf(source.ref)}`, [source]));
  const l31 = employmentTotal(employed, form, '31', 'Add lines 22 to 30.',
    [l58240, ...afterCpp, l58300, ...ask('58305', '58315', '58316', '58317', '58340', '58357')]);
  const l32 = form.money('32', 'Line 21 plus line 31', add(l21.amount, l31.amount),
    `${show(l21.amount)} plus ${show(l31.amount)}`, [l21, l31]);
  const l35 = addLines(form, '35', 'Add lines 32 to 34.', [l32, ...ask('58360', '58400')]);
  const l38 = addLines(form, '38', 'Add lines 35 to 37.', [l35, ...ask('58440', '58480')]);
  const l42 = addLines(form, '42', 'Add lines 38 to 41.', [l38, ...ask('58520', '58560', '58640')]);
  const l58800 = addLines(form, '58800', 'Line 42 plus line 50', [l42, ...ask('58769')]);
  const creditRate = rates.rate('nonRefundableTaxCreditRate');
  const l58840 = form.money('58840', 'Line 51 multiplied by the percentage from line 52', applyRate(l58800.amount, creditRate.rate),
    `${show(l58800.amount)} times ${creditRate.rate.text}`, [l58800, creditRate]);
  const l61500 = addLines(form, '61500', 'Saskatchewan non-refundable tax credits', [l58840, ...ask('58969')]);

  // --- Part C: Saskatchewan tax ---
  const l58 = carry('58', 'Saskatchewan tax on taxable income from line 8', l8);
  const l60 = less('60', 'Line 58 minus line 59', l58, draft.ask('SK428', '61499'), false, 'Line 59 is blank');
  const l62 = addLines(form, '62', 'Line 60 plus line 61', [l60, ...ask('61510')]);
  const l63 = form.money('63', 'Saskatchewan non-refundable tax credits from line 57', l61500.amount,
    'Line 61500 (row 57)', [l61500]);
  const l66 = addLines(form, '66', 'Add lines 63 to 65.', [l63, ...ask('61520', '61540')]);
  const l67 = form.money('67', 'Line 62 minus line 66 (if negative, enter "0")', floorAtZero(subtract(l62.amount, l66.amount)),
    `${show(l62.amount)} minus ${show(l66.amount)}, not below zero`, [l62, l66]);
  const l69 = addLines(form, '69', 'Line 67 plus line 68', [l67, ...ask('68')]);
  const l71 = less('71', 'Line 69 minus line 70 (if negative, enter "0")', l69, draft.ask('SK428', '70'), true, 'Line 70 is blank');
  const l74 = less('74', 'Line 71 minus line 73 (if negative, enter "0")', l71, draft.ask('SK428', '73'), true, 'Line 73 is blank');
  const l78 = less('78', 'Line 74 minus line 77 (if negative, enter "0")', l74, draft.ask('SK428', '63557'), true, 'Line 77 is blank');
  const l80 = less('80', 'Line 78 minus line 79 (if negative, enter "0")', l78, draft.ask('SK428', '79'), true, 'Line 79 is blank');
  const l82 = less('82', 'Saskatchewan tax', l80, draft.ask('SK428', '63640'), true, 'Line 81 is blank');

  return { lines: form.lines, saskatchewanTax: l82 };
}
