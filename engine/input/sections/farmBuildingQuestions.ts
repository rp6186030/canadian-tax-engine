// T4002 Chapters 4 and 6, RC4060 pp.84–85, 95–96 and T4037, Selling a building.
import federal from '../../../data/2025/federal.json';
import { farmSales } from '../../federal/farm-building';
import type { TaxInput } from '../types';
import { earlierLandGains } from './buildingSaleQuestions';
import { buildingsPerParcel, costAmount, needsPool, type BuildingClass } from './farmBuildings';
import { farmLandConditions, farmLandQuestions } from './farmLandQuestions';

const test = farmLandQuestions.qualified.slice(farmLandQuestions.qualified.indexOf('Who counts'));
export const farmBuildingQuestions = {
  sales: 'Enter the land once under farm land sales. Enter each building separately under farm depreciation. Split the full price and the selling costs between the land and each building. Use their market values at sale for shared amounts. Keep the records you used. If unsure, check with the CRA before answering.',
  landSale: 'Which parcel did you sell this building with? The first farm land sale is 1.',
  parcelHelp: 'You only need to do this if part of the land price moves to the building. If you sell a quarter with a shop and need only the yard to use it, link just the yard and enter the rest separately (see Folio S3-F4-C1, paragraph 1.93, https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-3-property-investments-savings-plans/series-3-property-investments-savings-plans-folio-4-capital-cost-allowance/income-tax-folio-s3-f4-c1-general-discussion-capital-cost-allowance.html).',
  yearAcquired: 'In what year did you acquire this building? If you built it and are unsure which year to use, check with the CRA.',
  capitalCost: 'What was the building’s capital cost before depreciation? Include its share of buying costs and improvements. Leave out land and your own labour.',
  proceeds: 'What was your share of the full building price before selling costs or mortgage payments? Leave out sales taxes charged to the buyer.',
  sellingExpenses: 'What did you spend to sell this building? Include its share of commissions and legal fees and any repairs made only to sell it. Count each cost once. Enter zero if none.',
  hasPropertyAtYearEnd: 'Did you still own anything in this class at year-end? Count fully depreciated items, including fences in Class 6. If unsure, check your records before answering.',
  classCapitalCost: 'What was the total capital cost of everything in this class just before the sale? Include the buildings sold, improvements and anything you kept. Leave out land. Use costs before depreciation.',
  specialAcquisition: 'Did you inherit any of this land or these buildings, receive any of it as a gift, or get any of it from a relative or connected business? Answer yes if unsure.',
  inheritedThisYear: 'Did you inherit any of these buildings in 2025 and sell it in 2025 with nothing left in its class?',
  qualified: 'Does this building qualify as farm property for the capital gains deduction? Check it separately from the land. Choose Yes if it meets the test, No if you know it does not, or Unsure if you need to check.\n' + test.replace('for land you got', 'for a building you got').replaceAll(/\bland\b/g, 'building'),
  help: `Leave land out of the opening balance even if you never claimed depreciation. Class 1 covers most buildings bought after ${federal.values.farmClass1AfterYear.multiplier} unless another class applies. For Class 3, check the dates and improvement limits in Guide T4002. Wood or galvanized steel grain storage buildings are Class 6. Other grain storage buildings are Class 1. If unsure whether a bin counts as a building or real estate, answer no and check with the CRA.`,
};

// Pass original, one-based farm parcel numbers, including any gaps from unused rows.
export function buildingPrompts(parcels: readonly number[],
  row: Pick<BuildingClass, 'hasPropertyAtYearEnd' | 'openingUcc' | 'additions' | 'dispositions'>,
  answers: { specialAcquisition?: boolean; inheritedThisYear?: boolean } = {}) {
  const { landSale, classCapitalCost, inheritedThisYear, ...common } = farmBuildingQuestions;
  const specialAcquisition = answers.specialAcquisition !== false;
  const followUp = answers.specialAcquisition === true;
  const acquisition: Acquisition = !specialAcquisition ? 'ordinary'
    : followUp && answers.inheritedThisYear ? 'inheritedThisYear' : 'special';
  return {
    acquisition, specialAcquisition,
    preselectedParcel: parcels.length === 1 ? parcels[0] : undefined,
    questions: { ...common, ...followUp ? { inheritedThisYear } : {}, ...parcels.length === 1 ? {} : { landSale },
      ...row.hasPropertyAtYearEnd && needsPool(row) ? { classCapitalCost } : {} },
  };
}

// Selling expenses can turn the adjusted land price into a loss.
export function linkedLandConditions(input: TaxInput, specialAcquisition = true) {
  const { land } = farmSales(input);
  const links = buildingsPerParcel(input.farmCca);
  return land.map((s, i) => farmLandConditions(s.gain < 0, {
    building: links.has(s.path), specialAcquisition, split: s.proceeds < input.farmLandSales[i]!.proceeds,
  }));
}

// Display choices only. Keep the existing single confirmation for farm depreciation.
export type Acquisition = 'ordinary' | 'special' | 'inheritedThisYear';
export function buildingStatements(rows: BuildingClass[], acquisition: Acquisition) {
  const sameYear = rows.some(c => !c.hasPropertyAtYearEnd && c.dispositions.some(s => s.yearAcquired === federal.year));
  const statements = [
    'I sold each building with the land it stands on and any adjoining land needed to use it. I owned them directly and sold my entire share at market value.',
    'Each building was Canadian real estate used only for my farm. None included a home or changed use. I was a Canadian tax resident throughout my ownership.',
    'I checked the class in Guide T4002, Chapter 4. Each building belongs to one ordinary class, 1, 3 or 6. I included no movable bins, fences, dugouts or other non-building items in the building sales.',
    'I left land out of the opening balance and additions. I used the same cost before depreciation for Schedule 3 and the depreciation calculation.',
    ...acquisition === 'ordinary' ? [] : [
      'If I inherited a building, received it as a gift or got it from a relative or connected business, I confirmed its capital cost, depreciation balance and any special cost calculation with the CRA or my tax preparer.',
    ],
    ...sameYear && acquisition === 'inheritedThisYear' ? [
      'If I inherited a building in 2025 and sold it in 2025 with nothing left in its class, the purchase conditions above do not apply to it. I included its confirmed cost in additions. Its cost and starting depreciation balance were equal and no tax was deferred on the transfer.',
    ] : [],
    'I received the full price by the end of 2025. I split the price at market value and counted each selling cost once. I kept the sale, selling costs, recapture and terminal loss out of my other income and expense entries.',
    'I did not sell to a current or former spouse or common-law partner, a trust for either of us or a business either of us controls. I did not get a building from a partner during their lifetime.',
    'This sale did not involve a gift to the buyer, insurance payment, expropriation, foreclosure, repossession, replacement property, reserve or tax deferral. There was no 1994 capital gains election on a building. No special transfer, attribution or loss restriction applies to this sale.',
  ];
  for (const row of rows) {
    const balance = BigInt(row.openingUcc) + BigInt(row.additions);
    const matters = row.dispositions.some(s => s.proceeds < s.capitalCost && BigInt(s.proceeds) < balance);
    if (acquisition !== 'ordinary' && matters && (row.hasPropertyAtYearEnd || row.dispositions.length > 1)) statements.push(
      'Class ' + row.class + '. No building in this class had its cost for depreciation limited because I got it from a relative or connected business or changed how I used it.');
    if (!matters || (!row.additions && row.dispositions.length === 1)) continue;
    const timing = [
      ...row.additions ? ['I made all additions to this class before the sale.'] : [],
      ...row.dispositions.length > 1 ? ['If I sold several buildings in this class, I sold them at the same time.'] : [],
    ];
    statements.push('Class ' + row.class + '. ' + timing.join(' '));
  }
  if (rows.some(c => c.dispositions.some(s => costAmount(c, s) !== null))) statements.push(
    earlierLandGains('T4002'),
    'No one connected to me sold any of the land needed to use the building in 2025.');
  return statements;
}
