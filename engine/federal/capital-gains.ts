// Schedule 3 E (25), pages 3–4 and T1 E (25), page 3. Checked 2026-12-23.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf
import { deniedLoss, dispositionResult } from '../input/sections/capitalGains';
import { partnershipBoxes } from '../input/sections/t5013';
import type { Draft } from '../draft';
import { EntryError } from '../entry-error';
import type { SupportedTaxInput } from '../input/types';
import { cents, ZERO, type Cents } from '../money';
import { applyRate } from '../rate';
import type { RateFiles } from '../rate-file';
import { farmSales } from './farm-building';
import { equipmentSales } from './equipment-sale';
import { rentalPrices } from './rental-sale';
import { homeSaleRows } from './home-sale';
import { businessInvestmentReduction } from './business-investment-loss';
import { addLines, federalRates, show, worksheet, type LineAmount } from './worksheet';

// Only narrow a completed amount. Opposite signs can cancel within a printed total.
function checked(value: bigint, field: string): Cents {
  if (!Number.isSafeInteger(Number(value))) {
    throw new EntryError(field, 'The capital gains or losses make a total too large to calculate safely. Check the entries.');
  }
  return cents(Number(value));
}

const groups = [
  ['shares', '13199', '13200'],
  ['bonds', '15199', '15300'],
  ['crypto', '15200', '15301'],
] as const;

export const taxableCapitalGains = (input: SupportedTaxInput, files: RateFiles) => (draft: Draft): LineAmount | null => {
  const entries = input.capitalGains?.meetsConditions ? input.capitalGains.dispositions : [];
  const boxes = input.t5Slips.flatMap(({ box18 }, i) => box18 === null ? [] : [{ input: `t5Slips[${i}].box18`, amount: box18 }]);
  const partnerships = partnershipBoxes(input, 'box151');
  const profitSharing = (input.t4psSlips ?? []).map(({ box34 }, i) => ({ input: `t4psSlips[${i}].box34`, amount: box34 }));
  const slipField = profitSharing.length ? 't4psSlips' : partnerships.length ? 't5013Slips' : 't5Slips';
  const names = [boxes.length && 'T5 box 18', partnerships.length && 'T5013 box 151', profitSharing.length && 'T4PS box 34']
    .filter(Boolean).join(' and ');
  boxes.push(...partnerships, ...profitSharing);
  const negative = input.negativeT5008;
  const trusts = input.t3Slips.flatMap(({ box21 }, i) => box21 === null ? [] : [{ input: `t3Slips[${i}].box21`, amount: box21 }]);
  const reduction = businessInvestmentReduction(draft, input.businessInvestmentLoss);
  const equipment = equipmentSales(input);
  const rentals = rentalPrices(input.rentalIncome?.cca, files.federal);
  if (!negative && !input.farmLandSales.length && !equipment.parts.length && !rentals.length && !input.homeSales.length && !entries.length && !boxes.length && !trusts.length && !reduction?.amount) return null;
  const field = input.farmLandSales.length ? 'farmLandSales' : equipment.parts.length ? equipment.field : rentals.length ? 'rentalIncome.cca.classes' : input.homeSales.length ? 'homeSales' : entries.length ? 'capitalGains.dispositions' : negative ? 'negativeT5008.box21' : trusts.length ? 't3Slips' : slipField;
  const sheet = worksheet(input.taxYear, 'Schedule 3', undefined, draft.lines);
  const totals = homeSaleRows(input.homeSales, files.federal, sheet, rentals, equipment, farmSales(input, draft.lines).properties);
  if (negative) {
    // T5008 (25), page 2 gives two independent amounts. No other share
    // disposition can use these lines in the sole-slip case.
    const reported = federalRates(files.federal, input.taxYear).amount('negativeT5008Proceeds');
    const sources = [{ input: 'negativeT5008.box21' }, { input: 'negativeT5008.soleSlipConfirmed' },
      { input: 'negativeT5008.capitalConditionsConfirmed' }];
    sheet.money('13199', 'Total proceeds of disposition', reported.amount,
      `The sole T5008 has a negative box 21. Enter ${show(reported.amount)} as instructed on the slip.`, [...sources, reported]);
    totals.push(sheet.money('13200', 'Total gain or loss', negative.box21,
      'Copy the negative amount from T5008 box 21 without adjusting it for line 13199 or box 20.', sources));
  }
  for (const [type, proceedsLine, gainLine] of groups) {
    const sales = entries.flatMap((d, i) => {
      if (d.type !== type) return [];
      const path = `capitalGains.dispositions[${i}]`;
      const gain = checked(dispositionResult(d), path);
      const costs = [{ input: path + '.adjustedCostBase' }, { input: path + '.outlaysAndExpenses' }];
      const calculation = `${show(d.proceeds)} minus ${show(d.adjustedCostBase)} minus ${show(d.outlaysAndExpenses)}`;
      let denial: LineAmount | null = null;
      if (deniedLoss(d)) {
        const amount = checked(BigInt(d.adjustedCostBase) + BigInt(d.outlaysAndExpenses) - BigInt(d.proceeds), path);
        const advice = d.superficialLoss === 'fullSelf'
          ? 'You can usually add this loss once to the cost of the replacement you bought outside a plan. Keep the calculation and use the revised average cost when you sell, this year or later.'
          : 'Guide T4037 does not settle the replacement cost for this buyer. Check with the CRA before adjusting any cost.';
        denial = worksheet(input.taxYear, 'Schedule 3', 'BrightTax superficial losses', draft.lines)
          .money(String(i + 1), 'Loss denied on sale ' + (i + 1), amount,
            `${calculation} = ${show(checked(-BigInt(amount), path))}. The whole loss is superficial. ${advice}`,
            [{ input: path + '.proceeds' }, ...costs, { input: path + '.superficialLoss' }, { input: path + '.replacementConfirmed' }]);
      }
      return [{ ...d, path, gain, costs, calculation, denial }];
    });
    if (!sales.length) continue;
    const proceeds = sheet.money(proceedsLine, 'Total proceeds of disposition',
      checked(sales.reduce((sum, d) => sum + BigInt(d.proceeds), 0n), field),
      sales.map(d => show(d.proceeds)).join(' + '),
      sales.flatMap(d => [{ input: d.path + '.type' }, { input: d.path + '.proceeds' }]));
    totals.push(sheet.money(gainLine, 'Total gain or loss',
      checked(sales.reduce((sum, d) => sum + BigInt(d.gain), 0n), field),
      sales.map(d => `${d.calculation}${d.denial ? ' plus denied loss ' + show(d.denial.amount) : ''} = ${show(d.gain)}`).join('. '),
      [proceeds, ...sales.flatMap(d => d.denial ? [...d.costs, d.denial] : d.costs)]));
  }
  // Part 3 adds rows 2, 4, 5, 6, 7 and 9 in printed order.
  totals.sort((a, b) => Number(a.ref.line) - Number(b.ref.line));
  const totalLabel = 'Total gains or losses of qualified properties and other properties';
  checked(totals.reduce((sum, d) => sum + BigInt(d.amount), 0n), field);
  const row11 = totals.length ? addLines(sheet, '11', totalLabel, totals)
    : input.homeSales.length ? sheet.money('11', totalLabel, ZERO, 'The principal residence designation covers the entire gain',
      [{ ref: { form: 'Schedule 3', line: '17900' } }])
    : sheet.money('11', totalLabel, ZERO, 'No dispositions entered, so zero', [{ input: 'capitalGains' }]);

  // Rows 13, 20 and 25 stay blank. The scope questions refuse those cases.
  const row12 = sheet.money('12', 'Amount from line 11 of the previous page', row11.amount, 'Line 11', [row11]);
  const row14 = sheet.money('14', 'Line 12 minus line 13', row12.amount, 'Line 12. Line 13 is blank', [row12]);
  const parts = [row14];
  if (boxes.length) {
    const amount = checked(boxes.reduce((sum, b) => sum + BigInt(b.amount), 0n), slipField);
    checked(BigInt(row14.amount) + BigInt(amount), slipField);
    parts.push(sheet.money('17400', 'Capital gains or losses from your T5, T5013, and T4PS slips', amount,
      `${names} amounts: ${boxes.map(b => show(b.amount)).join(' + ')}`, boxes));
  }
  if (trusts.length) {
    const amount = checked(trusts.reduce((sum, b) => sum + BigInt(b.amount), 0n), 't3Slips');
    checked(parts.reduce((sum, row) => sum + BigInt(row.amount), BigInt(amount)), 't3Slips');
    parts.push(sheet.money('17600', 'Capital gains or losses from your T3 slips', amount,
      `T3 box 21 amounts: ${trusts.map(b => show(b.amount)).join(' + ')}`, trusts));
  }
  const row17 = addLines(sheet, '17', 'Add lines 14 to 16.', parts);
  const row18 = reduction?.amount ? sheet.money('17800', 'Capital loss from a reduction in your business investment loss',
    reduction.amount, 'Form T1436, line 17', [reduction]) : null;
  const row19 = sheet.money('19100', 'Total gains or losses before reserves: line 17 minus line 18',
    row18 ? checked(BigInt(row17.amount) - BigInt(row18.amount), 'businessInvestmentLoss.grossLoss') : row17.amount,
    row18 ? `${show(row17.amount)} minus ${show(row18.amount)}` : 'Line 17. Line 18 is blank',
    row18 ? [row17, row18] : [row17]);
  const row21 = sheet.money('19700', 'Total capital gains or losses', row19.amount, 'Line 19. Line 20 is blank', [row19]);

  const row22 = sheet.money('22', 'Amount from line 21 above', row21.amount, 'Line 19700', [row21]);
  const rate = federalRates(files.federal, input.taxYear).rate('capitalGainsInclusionRate');
  const row24 = sheet.money('24', 'Line 22 multiplied by the percentage from line 23', applyRate(row22.amount, rate.rate),
    `${show(row22.amount)} times ${rate.rate.text}`, [row22, rate]);
  const note = row24.amount < ZERO
    ? ' Your net capital loss is not deducted in 2025. You can carry it forward indefinitely against future taxable capital gains. To apply it against taxable capital gains in 2022, 2023 or 2024, complete Form T1A.'
    : row24.amount === ZERO ? ' There is no taxable gain or net capital loss for 2025.' : '';
  const row26 = sheet.money('19900', 'Total taxable capital gains or net capital losses for 2025', row24.amount,
    'Line 24. Line 25 is blank.' + note, [row24]);
  if (row26.amount <= ZERO) return null;

  // Guard T1 row 21 before it adds this amount. Later income checks include line 12700.
  const earlier = ['10100', '10400', '11300', '11400', '11500', '11600', '11700', '11900', '12000', '12100', '12200', '12500', '12600'];
  checked(earlier.reduce((sum, line) => sum + BigInt(draft.find('T1', line)?.amount ?? ZERO), BigInt(row26.amount)), field);
  return worksheet(input.taxYear, 'T1', undefined, draft.lines).money('12700', 'Taxable capital gains (complete Schedule 3)',
    row26.amount, 'Schedule 3, line 19900', [row26]);
};
