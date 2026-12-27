// T691 E (25) pages 6–9, Parts 3–7. Only for a positive Part 5 line 11.
// All foreign taxes here are non-business taxes. See docs/minimum-tax-2025.md.
import type { Draft } from '../draft';
import type { SupportedTaxInput } from '../input/types';
import { add, maxCents, minCents, multiplyDivide, ZERO } from '../money';
import type { RateFile } from '../rate-file';
import { UnsupportedError } from '../unsupported-error';
import type { MinimumTaxCheck } from './minimum-tax';
import { copy, line, minus, part, plus } from './minimum-tax-lines';
import { federalRates, show, type LineAmount } from './worksheet';

export function additionalTax(draft: Draft, file: RateFile, check: MinimumTaxCheck, credits: LineAmount | null, input: SupportedTaxInput) {
  const basic = line(draft, 2, 7);
  const minimum = line(draft, 1, 103);
  if (basic.amount < ZERO) throw new UnsupportedError({
    code: 'MINIMUM_TAX_NEGATIVE_BASIC', field: 'input', cra: 'Form T691 Part 2 line 7 and T1 line 42900',
    message: 'Your basic federal tax is negative on Form T691 but zero on the return. Ask the CRA which amount to use for Saskatchewan tax and your minimum tax carryover.',
  });
  if (minimum.amount < basic.amount) throw new UnsupportedError({
    code: 'MINIMUM_TAX_NEGATIVE_SK', field: 'input', cra: 'SK428 line 68',
    message: 'The calculation for additional Saskatchewan tax gives a negative amount. Check line 68 of Form SK428 with the CRA.',
  });
  const regular = part(draft, 3);
  const one = copy(regular, 1, 'Amount from line 7 of Part 2', basic);
  const noSurtax = 'No federal surtax applies to this Saskatchewan return';
  const jurisdiction = [{ input: 'residentOfSaskatchewanAllYear' }, { input: 'questions.minimumTaxExceptions' }];
  const four = regular.money('4', 'If you have an amount on line 3, enter that amount. If not, and you are a non-resident or deemed resident, enter the amount from line 2. Otherwise, enter "0".', ZERO, noSurtax, jurisdiction);
  const six = plus(regular, 6, 'Add lines 1, 4, and 5.', one, four);
  const ftc = draft.find('T1', '40500');
  const seven = ftc && copy(regular, 7, 'Federal foreign tax credit from Form T2209', ftc);
  const nine = plus(regular, 9, 'Line 7 plus line 8', seven);
  const ten = minus(regular, 10, 'Federal tax payable', six, nine);
  const political = draft.find('T1', '41000');
  const eleven = political && copy(regular, 11, 'Federal political contribution tax credit from line 41000 of your return', political);
  const fourteen = plus(regular, 14, 'Add lines 11 to 13.', eleven);
  const fifteen = minus(regular, 15, 'Regular net federal tax payable', ten, fourteen);

  const paid = draft.lines.flatMap(({ ref }) => ref.form === 'T2209' && ref.line === '43100'
    ? [draft.get('T2209', '43100', ref.part)] : []);
  const total = add(...paid.map(row => row.amount));
  let special = null, weighted = null;
  if (seven) {
    const sum = add(...paid.map(x => draft.get('T2209', '3', x.ref.part).amount));
    if (paid.length > 1 && check.part4[11] !== sum) throw new UnsupportedError({
      field: 'foreignIncome', code: 'MINIMUM_TAX_FOREIGN_SPLIT', cra: 'Form T2036 note 1',
      message: 'Your special foreign tax credit needs a separate amount for each country. Ask the CRA how to split it for Saskatchewan on Form T2036.',
    });
    const foreign = part(draft, 4);
    const rates = federalRates(file, draft.taxYear);
    const partnershipTax = input.t5013Slips.some(s => s.foreign.some(f => f.box171));
    const pensionTax = input.foreignPensions.some(p => p.eligibleTax);
    const income = foreign.money('2', 'Foreign non-business income (on which non-business income tax was paid to a foreign country (12))',
      check.part4[2]!, 'Income on which foreign tax was paid, before the T2209 income ceiling',
      [{ input: 'foreignIncome' }, { input: 't3Slips' }, { input: 't5Slips' }, ...(partnershipTax ? [{ input: 't5013Slips' }] : []),
        ...(pensionTax ? [{ input: 'foreignPensions' }] : [])]);
    const gain = check.part4[3] ? foreign.money('3', 'Non-taxable part of foreign capital gains included in adjusted taxable income (cannot be more than line 23 of Part 1)',
      check.part4[3], 'Eligible foreign gains from T3 slips, limited to Part 1 line 23', [{ input: 't3Slips' }, line(draft, 1, 23)]) : null;
    const full = plus(foreign, 4, 'Total foreign income: add lines 1 to 3 (if negative, enter "0")', income, gain);
    const rate = rates.rate('minimumTaxForeignIncomeRate');
    const limit = foreign.money('6', 'Foreign income limit for special foreign tax credit: line 4 multiplied by the percentage on line 5 (if negative, enter "0").',
      check.part4[6]!, show(full.amount) + ' times ' + rate.rate.text, [full, rate]);
    const share = rates.rate('minimumTaxForeignTaxRate');
    const taxes = foreign.money('7', 'Total non-business income tax paid to a foreign country (12)', check.part4[7]!,
      show(total) + ' times ' + share.rate.text, [...paid, share]);
    weighted = plus(foreign, 9, 'Foreign taxes paid for special foreign tax credit: line 7 plus line 8 (if negative, enter "0")', taxes);
    const lesser = foreign.money('10', 'Enter whichever is less: amount from line 6 or line 9.', minCents(limit.amount, weighted.amount),
      `Lesser of ${show(limit.amount)} and ${show(weighted.amount)}`, [limit, weighted]);
    special = foreign.money('11', 'Special foreign tax credit', maxCents(seven.amount, lesser.amount),
      `Greater of ${show(seven.amount)} and ${show(lesser.amount)}`, [seven, lesser]);
  }

  const obligation = part(draft, 5);
  const gross = copy(obligation, 1, 'Minimum amount from line 103 of Part 1', minimum);
  const credit = special && copy(obligation, 2, 'Special foreign tax credit from line 11 of Part 4', special);
  const net = minus(obligation, 3, 'Net minimum tax payable', gross, credit);
  const ordinary = copy(obligation, 4, 'Regular net federal tax payable from line 15 of Part 3', fifteen);
  const lessSurtax = minus(obligation, 6, 'Line 4 minus line 5 (if negative, enter "0")', ordinary, null);
  const excess = minus(obligation, 7, 'Line 3 minus line 6 (if negative, enter "0")', net, lessSurtax);
  const unused = obligation.money('10', 'Line 8 minus line 9 (if negative, enter "0")', ZERO, 'No investment tax credit', [{ input: 'questions.investmentTaxCredit' }]);
  const owed = minus(obligation, 11, 'Line 7 minus line 10 (if negative, enter "0")', excess, unused);
  if (owed.amount !== check.part5[11]) throw new Error('T691 Part 5 does not match the minimum tax check.');

  const tax = part(draft, 6);
  const base = copy(tax, 1, 'Basic federal tax from line 7 of Part 2', basic);
  const before = minus(tax, 3, 'Line 1 minus line 2 (if negative, enter "0")', base, null);
  const alternative = copy(tax, 4, 'Minimum amount from line 103 of Part 1', minimum);
  const higher = tax.money('5', 'Enter whichever is more: amount from line 3 or line 4.', maxCents(before.amount, alternative.amount),
    `Greater of ${show(before.amount)} and ${show(alternative.amount)}`, [before, alternative]);
  plus(tax, 7, 'Line 5 plus line 6 (14)', higher);
  const payable = copy(tax, 8, 'Net minimum tax payable from line 3 of Part 5', net);
  const surtax = tax.money('11', 'If you have an amount on line 10, enter that amount. If not, and you are a non-resident or deemed resident, enter the amount from line 9. Otherwise, enter "0".', ZERO, noSurtax, jurisdiction);
  const amount = plus(tax, 12, 'Line 8 plus line 11', payable, surtax);
  tax.money('14', 'Enter whichever is more: amount from line 12 or line 13. Enter this amount on line 41700 of your return.',
    amount.amount, 'Line 12. No tax on split income', [amount, { input: 'questions.splitIncome' }]);

  const extra = part(draft, 7);
  const first = copy(extra, 1, 'Minimum amount from line 103 of Part 1', minimum);
  const second = copy(extra, 2, 'Basic federal tax from line 7 of Part 2', basic);
  const recapture = plus(extra, 4, 'Line 2 plus line 3', second);
  const sixth = credits && copy(extra, 6, 'Amount from line 41600 of your return', credits);
  const reductions = plus(extra, 7, 'Line 5 plus line 6', sixth);
  const left = minus(extra, 8, 'Line 4 minus line 7', recapture, reductions, false);
  const ninth = special && copy(extra, 9, 'Special foreign tax credit from line 11 of Part 4', special);
  const tenth = seven && copy(extra, 10, 'Federal foreign tax credit from line 7 of Part 3', seven);
  const difference = ninth ? minus(extra, 11, 'Line 9 minus line 10 (if negative, enter "0")', ninth, tenth)
    : extra.money('11', 'Line 9 minus line 10 (if negative, enter "0")', ZERO, 'No foreign tax credit', [nine]);
  const shareLabel = 'Line 11 × Foreign taxes* paid for special foreign tax credit (line 9 of Part 4) / Foreign taxes* paid (non-business income tax paid to a foreign country (15) plus business income tax paid to a foreign country (16))';
  const portion = weighted && total ? extra.money('12', shareLabel, multiplyDivide(difference.amount, weighted.amount, total),
    `${show(difference.amount)} times ${show(weighted.amount)} divided by ${show(total)}`, [difference, weighted, ...paid])
    : extra.money('12', shareLabel, ZERO, 'No eligible foreign tax paid', [difference]);
  const offset = plus(extra, 13, 'Line 8 plus line 12', left, portion);
  return minus(extra, 14, 'Additional taxes paid for minimum tax carryover', first, offset);
}
