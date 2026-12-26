// T4002 Chapters 4 and 6, RC4060 pp.84–85, 95–96 and T4037, Selling a building.
import federal from '../../../data/2025/federal.json';
import { farmSales } from '../../federal/farm-building';
import type { TaxInput } from '../types';
import { classCostStatement, connectedLandSale, earlierLandGains } from './buildingSaleQuestions';
import { belowClassBalance, salesPerParcel, costAmount, isBuilding, isLinked, needsPool, type BuildingClass } from './farmBuildings';
import { farmLandConditions, farmLandQuestions } from './farmLandQuestions';

const test = farmLandQuestions.qualified.slice(farmLandQuestions.qualified.indexOf('Who counts'));
export const farmBuildingQuestions = {
  sales: 'Enter the land once under farm land sales. Enter each building separately under farm depreciation. Split the full price and the selling costs between the land and each building. Use their market values at sale for shared amounts. Keep the records you used. If unsure, check with the CRA before answering.',
  landSale: 'Which parcel did you sell this building with? The first farm land sale is 1.',
  parcelHelp: 'If the building price is below both its cost and its share of the class balance, check which land it needs even if the whole parcel shows no gain. If you sell a quarter with a shop and need only the yard to use it, link just the yard and enter the rest separately (see Folio S3-F4-C1, paragraph 1.93, https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-3-property-investments-savings-plans/series-3-property-investments-savings-plans-folio-4-capital-cost-allowance/income-tax-folio-s3-f4-c1-general-discussion-capital-cost-allowance.html).',
  yearAcquired: 'In what year did you acquire this building? If you built it and are unsure which year to use, check with the CRA.',
  capitalCost: 'What was the building’s capital cost before depreciation? Include its share of buying costs and improvements. Leave out land and your own labour.',
  proceeds: 'What was your share of the full building price before selling costs or mortgage payments? Leave out sales taxes charged to the buyer.',
  sellingExpenses: 'What did you spend to sell this building? Include its share of commissions and legal fees and any repairs made only to sell it. Count each cost once. Enter zero if none.',
  hasPropertyAtYearEnd: 'Did you still own anything in this class at year-end? Count fully depreciated items, including fences in Class 6. If unsure, check your records before answering.',
  classCapitalCost: 'What was your share of the total capital cost of this class just before the sale? Use only your share of each item’s cost before depreciation. Include everything you sold, improvements and anything you kept. Leave out land. If you inherited or were given any of these items, confirm the capital cost and depreciation balance that apply to you with the CRA or your tax preparer.',
  specialAcquisition: "Did you inherit any of this land or anything in these classes, receive any of it as a gift, or get any of it from a relative, a connected business or anyone else you did not deal with at arm's length? Count items you sold and items you kept. Answer yes if unsure.",
  inheritedThisYear: 'Did you inherit any of these buildings in 2025 and sell it in 2025 with nothing left in its class?',
  qualified: 'Does this building qualify as farm property for the capital gains deduction? Check it separately from the land. Choose Yes if it meets the test, No if you know it does not, or Unsure if you need to check.\n' + test.replace('for land you got', 'for a building you got').replaceAll(/\bland\b/g, 'building'),
  help: `Leave land out of the opening balance even if you never claimed depreciation. Class 1 covers most buildings bought after ${federal.values.farmClass1AfterYear.multiplier} unless another class applies. For Class 3, check the dates and improvement limits in Guide T4002. Wood or galvanized steel grain storage buildings are Class 6. Other grain storage buildings are Class 1. If unsure whether a bin counts as a building or real estate, answer no and check with the CRA.`,
};

// Ask farmLandQuestions.structures first, including on a sale with no building.
// Only a Yes opens these fields. A confirmed building uses the building questions.
export const farmStructureQuestions = {
  sales: 'Enter each structure separately under farm depreciation. This covers only structures used for your own farm. If you rented the land out, check with the CRA how to report them. Use the capital cost and share of the price and selling costs for each one. If you inherited it or got it as a gift, your capital cost may not be what the earlier owner paid. If a figure is missing, check with the CRA. Do not guess or enter zero for an unknown amount.',
  structure: 'What did you sell? Class 6 covers fences, dugouts, dikes, lagoons, irrigation ponds and water towers. Class 8 covers silos and well equipment. Grain bins are not on this list. If a bin counts as a building, use the building questions instead. It is Class 6 if it is wood or galvanized steel, or Class 1 if not. Check a movable bin with the CRA. Choose Silo only if you confirmed it is not a building. Choose Building for a confirmed Class 8 building, including a building used to store silage. If unsure, check with the CRA before continuing.',
  landSale: 'Which parcel did you sell this structure with? The first farm land sale is 1.',
  yearAcquired: 'In what year did you acquire this structure? If you built it and are unsure which year to use, check with the CRA.',
  capitalCost: 'What was its capital cost before depreciation? Include its share of buying costs and improvements. Leave out land and your own labour. If you deducted the cost as an expense or are unsure, stop and check with the CRA.',
  proceeds: 'What was your share of its price before selling costs or mortgage payments? Leave out sales taxes charged to the buyer.',
  sellingExpenses: 'What did you spend to sell it? Include its share of commissions and legal fees and any repairs made only to sell it. Count each cost once. Enter zero if none.',
  wellEquipment: 'Include only the casing, cribwork and the system that distributes the water, including the pump and pipes, if they are fixed to the land. Leave out drilling or digging costs you deducted. Guide T4002, Chapter 3 lets you deduct most of them in the year of the work. If you deducted the cost of the casing, cribwork, pump or pipes, or never deducted the drilling or digging, check with the CRA. If part of the price was for the drilled well itself, check with the CRA.',
  help: 'Use market values when splitting the original purchase and the sale. If you left the structure out of a class where you claimed depreciation, ask the CRA for a corrected opening balance. Do not subtract depreciation you never claimed.',
  hasPropertyAtYearEnd: farmBuildingQuestions.hasPropertyAtYearEnd,
  specialAcquisition: farmBuildingQuestions.specialAcquisition,
  inheritedThisYear: 'Did you inherit any of these structures in 2025 and sell it in 2025 with nothing left in its class?',
  qualified: 'Does this structure qualify as farm property for the capital gains deduction? Check it separately from the land. Choose Yes only if it is fixed real estate and meets the test, No if it fails the test, or Unsure if you need to check.\n' + test.replace('for land you got', 'for a structure you got').replaceAll(/\bland\b/g, 'structure'),
};

// Pass original, one-based farm parcel numbers, including any gaps from unused rows.
export function buildingPrompts(parcels: readonly number[],
  row: Pick<BuildingClass, 'hasPropertyAtYearEnd' | 'openingUcc' | 'additions' | 'dispositions'>,
  answers: { specialAcquisition?: boolean; inheritedThisYear?: boolean; structure?: boolean; wellEquipment?: boolean } = {}) {
  const { classCapitalCost, ...building } = farmBuildingQuestions;
  const { wellEquipment, ...structure } = farmStructureQuestions;
  const { landSale, inheritedThisYear, ...common } = answers.structure ? structure : building;
  const specialAcquisition = answers.specialAcquisition !== false;
  const followUp = answers.specialAcquisition === true;
  const acquisition: Acquisition = !specialAcquisition ? 'ordinary'
    : followUp && answers.inheritedThisYear ? 'inheritedThisYear' : 'special';
  return {
    acquisition, specialAcquisition,
    preselectedParcel: parcels.length === 1 ? parcels[0] : undefined,
    questions: { ...common, ...answers.structure && answers.wellEquipment ? { wellEquipment } : {},
      ...followUp ? { inheritedThisYear } : {}, ...parcels.length === 1 ? {} : { landSale },
      ...row.hasPropertyAtYearEnd && needsPool(row) ? { classCapitalCost } : {} },
  };
}

// Selling expenses can turn the adjusted land price into a loss.
export function linkedLandConditions(input: TaxInput, specialAcquisition = true) {
  const { land } = farmSales(input);
  const links = salesPerParcel(input.farmCca);
  return land.map(s => {
    const link = links.get(s.path);
    return farmLandConditions(s.gain < 0, {
      building: !!link?.buildings, structure: !!link?.structure, specialAcquisition, split: !!link?.split,
    });
  });
}

// Display choices only. Keep the existing single confirmation for farm depreciation.
export type Acquisition = 'ordinary' | 'special' | 'inheritedThisYear';
export function buildingStatements(rows: BuildingClass[], acquisition: Acquisition) {
  const sameYear = rows.some(c => !c.hasPropertyAtYearEnd && c.dispositions.some(s => isLinked(s) && s.yearAcquired === federal.year));
  const buildings = rows.some(c => c.dispositions.some(isBuilding));
  const structures = rows.some(c => c.dispositions.some(s => isLinked(s) && s.structure));
  const item = structures ? buildings ? 'a building or structure' : 'a structure' : 'a building';
  const statements = [
    ...buildings ? [
      'I sold each building with the land it stands on and any adjoining land needed to use it. I owned them directly and sold my entire share at market value.',
      'Each building was Canadian real estate used only for my farm. None included a home or changed use. I was a Canadian tax resident throughout my ownership.',
      structures ? 'I checked each building class in Guide T4002, Chapter 4. I counted a silo as a building only if I confirmed that it was one.'
        : 'I checked the class in Guide T4002, Chapter 4. Each building belongs to one ordinary class, 1, 3 or 6. I included no movable bins, fences, dugouts or other non-building items in the building sales.',
    ] : [],
    ...structures ? [
      'I sold each structure with my farm land at market value. I owned it directly and sold my entire share. I was a Canadian tax resident throughout my ownership. There was no change of use.',
      'I checked each class and whether each structure was a building. I entered only fixed structures here and kept movable equipment separate.',
      'I know the capital cost of each structure, and I never deducted it as an expense. Repairs are separate. If I left a structure out of a class where I claimed depreciation, I used a corrected class balance from the CRA.',
    ] : [],
    'I left land out of the opening balance and additions. I used the same cost before depreciation for Schedule 3 and the depreciation calculation.',
    ...acquisition === 'ordinary' ? [] : [
      "If I inherited anything in these classes, received it as a gift or got it from a relative, a connected business or anyone else I did not deal with at arm's length, I confirmed its capital cost, depreciation balance and any special cost calculation with the CRA or my tax preparer. I checked items I sold and items I kept.",
    ],
    ...sameYear && acquisition === 'inheritedThisYear' ? [
      'If I inherited ' + item + ' in 2025 and sold it in 2025 with nothing left in its class, the purchase conditions above do not apply to it. I included its confirmed cost in additions. Its cost and starting depreciation balance were equal and no tax was deferred on the transfer.',
    ] : [],
    'I received the full price by the end of 2025. I split the price at market value and counted each selling cost once. I kept the sale, selling costs, recapture and terminal loss out of my other income and expense entries.',
    'I did not sell to a current or former spouse or common-law partner, a trust for either of us or a business either of us controls. I did not get ' + item + ' from a partner during their lifetime.',
    'This sale did not involve a gift to the buyer, insurance payment, expropriation, foreclosure, repossession, replacement property, reserve or tax deferral. There was no 1994 capital gains election on ' + item + '. No special transfer, attribution or loss restriction applies to this sale.',
  ];
  for (const row of rows) {
    const matters = row.dispositions.some(s => isBuilding(s) && belowClassBalance(row, s));
    if (matters && (row.hasPropertyAtYearEnd || acquisition !== 'ordinary' && row.dispositions.length > 1)) statements.push(
      classCostStatement(row.class));
    if (!matters || (!row.additions && row.dispositions.length === 1)) continue;
    const timing = [
      ...row.additions ? ['I made all additions to this class before the sale.'] : [],
      ...row.dispositions.length > 1 ? [row.dispositions.every(isBuilding)
        ? 'If I sold several buildings in this class, I sold them at the same time.'
        : 'I sold all items I disposed of in this class at the same time.'] : [],
    ];
    statements.push('Class ' + row.class + '. ' + timing.join(' '));
  }
  if (rows.some(c => c.dispositions.some(s => costAmount(c, s) !== null))) statements.push(
    earlierLandGains('T4002'), connectedLandSale);
  return statements;
}
