// Schedule 3, T936, T657 and T1237 E (25), Step 1. See docs/farm-land-2025.md.
import type { Draft } from '../draft';
import { isBuilding, isLinked } from '../input/sections/farmBuildings';
import { earlierGains } from '../input/sections/farmLandSales';
import type { SupportedTaxInput, Warning } from '../input/types';
import { floorAtZero, minCents, subtract, ZERO } from '../money';
import { applyRate } from '../rate';
import type { RateFiles } from '../rate-file';
import { federalRates, ratesFor, show } from './worksheet';

export function farmLandNotes(input: SupportedTaxInput, draft: Draft, files: RateFiles): Warning[] {
  const sales = input.farmLandSales;
  if (!sales.length) return [];
  const notes: Warning[] = [];
  const note = (code: string, message: string, field = 'capitalGainsDeduction') => notes.push({ code, message, field });
  const linked = input.farmCca?.classes.flatMap(c => 'classCapitalCost' in c ? c.dispositions.filter(isLinked) : []) ?? [];
  const buildings = linked.filter(isBuilding);
  const structures = linked.filter(s => s.structure && !isBuilding(s));
  if (structures.length) note('FARM_STRUCTURE_RECORDS',
    'Keep the class records, market values and cost split. List each structure separately on Schedule 3. The CRA guides do not say where to list fixed structures that are not buildings. This estimate uses Area E, line 9928. Check the placement with the CRA. Moving the same amount to Area D, line 9926, would leave Area A column 5 and your tax unchanged.', 'farmCca');
  if (structures.some(s => s.qualified === 'no')) note('FARM_STRUCTURE_QUALIFICATION',
    'You treated a structure as unqualified. Check whether it is real estate and meets the farm tests separately from the land. If it qualifies, you may be able to deduct part of a gain.', 'farmCca');
  if (input.farmCca?.classes.some(c => c.class === '8' && c.additions && c.dispositions.some(s => 'structure' in s))) {
    note('FARM_STRUCTURE_ADDITIONS',
      'Class 8 additions are in Area B, line 9925. If you bought or built a structure in 2025, check with the CRA whether to list it in Area C, line 9927. Count it only once in Area A column 3.', 'farmCca');
  }
  if (buildings.length) note('FARM_BUILDING_RECORDS',
    'List each building separately on Schedule 3. Keep the acquisition year, class records, market values and price and cost split. If you replace a building, ask the CRA about deferring a gain or recapture. Check any mortgage penalty separately.', 'farmCca');
  if (input.farmCca?.classes.some(c => c.class === '1' && c.additions && c.hasPropertyAtYearEnd)) note('FARM_BUILDING_ELECTION',
    'This estimate uses ordinary Class 1. For a new building you kept, check Guide T4002, Chapter 4. Electing a separate class in the year you acquired it may allow more depreciation.', 'farmCca');
  if (buildings.some(s => s.qualified === 'no')) note('FARM_BUILDING_QUALIFICATION',
    'You treated a building as unqualified. Check its ownership and farm use separately from the land. If it qualifies, you may be able to deduct part of a gain.', 'farmCca');
  note('FARM_LAND_RECORDS', 'List each parcel separately on Schedule 3. Keep the legal description, province, year you became an owner and proof of your share of the price and costs. If you have unused restricted farm losses, check Guide T4002 before filing. They may reduce the gain.', 'farmLandSales');
  if (sales.some(s => s.use !== 'other' && s.yearAcquired === input.taxYear)) note('FARM_LAND_PURCHASE',
    'Check land purchases for line 9923 of your farm or rental statement. Your purchase cost can differ from the adjusted cost base at sale.', 'farmLandSales');
  if (!input.rentalIncome && sales.some(s => s.use === 'rental')) note('FARM_LAND_RENTAL',
    'Include the proceeds for rented land on line 9924 of Form T776. With no other rental entries, BrightTax has left out that statement.', 'farmLandSales');
  const taxable = draft.find('T1', '12700')?.amount ?? ZERO;
  if (taxable) note('FARM_LAND_NET_INCOME', 'The full taxable gain counts in net income even if you deduct it on line 25400. It can change benefits, credits and your Old Age Security repayment.', 'farmLandSales');
  if (!draft.lines.some(l => l.ref.form === 'Schedule 3' && l.ref.line === '11000')) return notes;

  const rates = federalRates(files.federal, draft.taxYear);
  const gain = applyRate(floorAtZero(draft.get('Schedule 3', '11000').amount), rates.rate('capitalGainsInclusionRate').rate);
  const losses = draft.find('T1', '25300')?.amount ?? ZERO;
  const used = draft.find('T1', '25400')?.amount ?? ZERO;
  if (minCents(gain, subtract(taxable, losses)) > used) {
    const threshold = ratesFor('saskatchewan', files.saskatchewan, draft.taxYear).amount('farmCreditIncomeThreshold').amount;
    note('FARM_LAND_CREDIT', 'A taxable farm gain remains. If line 26000 is more than ' + show(threshold)
      + ', check Form T1237 for a Saskatchewan credit. This estimate leaves out line 61499 of Form SK428.');
  }
  note('FARM_LAND_FORMS', 'Complete Form T657 for a deduction. Check Form T936 even without a claim if you had investment income or expenses. Check line 11 and page 2 for other property income, including certain annuity payments. It may increase your limit. Keep regular foreign pensions off Form T936, even if taxable. Keep a copy and attach the required forms to a paper return.');
  if (input.investmentExpenses?.otherExpenses) note('FARM_LAND_REFUND_INTEREST',
    'If your other expenses on line 22100 include refund interest you paid back, move that part from line 1 to line 6 of T936. The total stays the same.', 'investmentExpenses.otherExpenses');
  const claim = input.capitalGainsDeduction;
  if (!claim?.meetsConditions || claim.history === 'unsure') {
    if (gain && taxable) note('FARM_LAND_SKIPPED', 'You claimed no deduction. Check your earlier amounts and claim conditions with the CRA. You may be able to deduct part of this gain.');
    return notes;
  }
  const h = claim.history;
  const row = (part: string, line: string) => {
    const value = draft.lines.find(r => r.ref.form === 'T657' && r.ref.part === part && r.ref.line === line)?.value;
    return value?.kind === 'money' ? value.amount : ZERO;
  };
  const missingGains = earlierGains.some(k => h?.[k] == null);
  if (h?.investmentIncome == null || missingGains) {
    note('FARM_LAND_HISTORY_BLANK', 'The CRA asks for earlier totals on Forms T936 and T657. This estimate counts missing earlier investment income and gains as zero. Complete those totals before filing.');
    const room = subtract(rates.amount('capitalGainsDeductionLimit').amount, h?.deductions ?? ZERO);
    const canRaiseLimit = missingGains || row('Step 2', '16') > ZERO;
    if (canRaiseLimit && row('Step 2', '19') < minCents(row('Step 1', '21'), gain, room)) note('FARM_LAND_HISTORY_ROOM',
      'Earlier investment income or eligible gains may raise your deduction. Choose Yes for earlier amounts, enter the missing totals and check the limit again.');
  }
  if (used < row('Chart 2025 Part 2', 'Q')) note('FARM_LAND_ROOM',
    'You chose less than the maximum on Form T657. You can claim more on line 25400 or keep room for a later year.');
  if (losses && gain) note('FARM_LAND_LOSSES', 'A claim on line 25300 can reduce your capital gains deduction. Compare the result with a smaller loss claim.');
  if (used && draft.get('T1', '25700').amount > draft.get('T1', '23600').amount) note('FARM_LAND_EXCESS',
    'Your deductions exceed your net income. A smaller claim may leave the same taxable income and save room. Check Part 2 of Form T1A for any loss you can carry over.');
  else if (used && !draft.get('T1', '41700').amount && !draft.get('T1', '42800').amount) note('FARM_LAND_ZERO_TAX',
    'Your federal and Saskatchewan income tax is zero. Try a smaller deduction to see if you can keep more room for another year.');
  return notes;
}
