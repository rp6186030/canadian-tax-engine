import { expect, test } from 'vitest';
import { checkInput } from '../../engine/input/check-input';
import { buildingPrompts, farmStructureQuestions, linkedLandConditions, type Acquisition } from '../../engine/input/sections/farmBuildingQuestions';
import { farmCcaConditionsQuestion } from '../../engine/input/sections/farmCca';
import { farmLandConditions, farmLandQuestions } from '../../engine/input/sections/farmLandQuestions';
import { base, claim, estimate, z } from './farm-land-helpers';
import { building, entries, land, row } from './farm-building-helpers';

const fence = { ...building, structure: 'fence' };
const silo = { ...building, structure: 'silo', qualified: 'no' };
function ask(classes: object[], acquisition: Acquisition = 'ordinary', parcels: object[] = [land]) {
  const checked = checkInput({ ...base, ...entries(classes, parcels), capitalGainsDeduction: claim });
  if (checked.status !== 'supported' || !checked.input.farmCca) throw new Error(JSON.stringify(checked));
  const pool = checked.input.farmCca.classes[0];
  if (!pool || !('classCapitalCost' in pool)) throw new Error('Expected linked sales');
  return { pool, conditions: farmCcaConditionsQuestion(checked.input.farmCca, acquisition),
    sales: linkedLandConditions(checked.input, acquisition !== 'ordinary') };
}

test('the old fence question applies even to a separate parcel with no buildings', () => {
  expect(farmLandQuestions.structures).toBe('Did the sale include fences, dugouts, dikes, lagoons, silos, well equipment such as pumps and casing, or other structures? Count old ones even if you never claimed depreciation. If unsure, check with the CRA.');
  const { pool, sales, conditions } = ask([row(fence)]);
  // RC4060 pp.45, 95–96 and 107–108, T4002 Chapters 3, 4 and 6.
  const { inheritedThisYear, landSale, wellEquipment, ...common } = farmStructureQuestions;
  expect(common).toEqual({
    sales: 'Enter each structure separately under farm depreciation. This covers only structures used for your own farm. If you rented the land out, check with the CRA how to report them. Use the capital cost and share of the price and selling costs for each one. If you inherited it or got it as a gift, your capital cost may not be what the earlier owner paid. If a figure is missing, check with the CRA. Do not guess or enter zero for an unknown amount.',
    structure: 'What did you sell? Class 6 covers fences, dugouts, dikes, lagoons, irrigation ponds and water towers. Class 8 covers silos and well equipment. Grain bins are not on this list. If a bin counts as a building, use the building questions instead. It is Class 6 if it is wood or galvanized steel, or Class 1 if not. Check a movable bin with the CRA. Choose Silo only if you confirmed it is not a building. Choose Building for a confirmed Class 8 building, including a building used to store silage. If unsure, check with the CRA before continuing.',
    yearAcquired: 'In what year did you acquire this structure? If you built it and are unsure which year to use, check with the CRA.',
    capitalCost: 'What was its capital cost before depreciation? Include its share of buying costs and improvements. Leave out land and your own labour. If you deducted the cost as an expense or are unsure, stop and check with the CRA.',
    proceeds: 'What was your share of its price before selling costs or mortgage payments? Leave out sales taxes charged to the buyer.',
    sellingExpenses: 'What did you spend to sell it? Include its share of commissions and legal fees and any repairs made only to sell it. Count each cost once. Enter zero if none.',
    help: 'Use market values when splitting the original purchase and the sale. If you left the structure out of a class where you claimed depreciation, ask the CRA for a corrected opening balance. Do not subtract depreciation you never claimed.',
    hasPropertyAtYearEnd: 'Did you still own anything in this class at year-end? Count fully depreciated items, including fences in Class 6. If unsure, check your records before answering.',
    specialAcquisition: "Did you inherit any of this land or anything in these classes, receive any of it as a gift, or get any of it from a relative, a connected business or anyone else you did not deal with at arm's length? Count items you sold and items you kept. Answer yes if unsure.",
    qualified: 'Does this structure qualify as farm property for the capital gains deduction? Check it separately from the land. Choose Yes only if it is fixed real estate and meets the test, No if it fails the test, or Unsure if you need to check.\n'
      + farmLandQuestions.qualified.split('\n').slice(1).join('\n').replace('for land you got', 'for a structure you got').replaceAll(/\bland\b/g, 'structure'),
  });
  expect(landSale).toBe('Which parcel did you sell this structure with? The first farm land sale is 1.');
  expect(inheritedThisYear).toBe('Did you inherit any of these structures in 2025 and sell it in 2025 with nothing left in its class?');
  expect(wellEquipment).toBe('Include only the casing, cribwork and the system that distributes the water, including the pump and pipes, if they are fixed to the land. Leave out drilling or digging costs you deducted. Guide T4002, Chapter 3 lets you deduct most of them in the year of the work. If you deducted the cost of the casing, cribwork, pump or pipes, or never deducted the drilling or digging, check with the CRA. If part of the price was for the drilled well itself, check with the CRA.');
  expect(buildingPrompts([1], pool, { structure: true, specialAcquisition: false })).toEqual({
    acquisition: 'ordinary', specialAcquisition: false, preselectedParcel: 1, questions: common,
  });
  expect(buildingPrompts([1, 2], pool, { structure: true, specialAcquisition: true }).questions)
    .toEqual({ ...common, landSale, inheritedThisYear });
  expect(buildingPrompts([1], pool, { structure: true, wellEquipment: true }).questions)
    .toEqual({ ...common, wellEquipment });
  expect(sales[0]?.split('\n')[2]).toBe('- I entered only the land price and land costs here. I entered each structure and any building separately under farm depreciation. The sale included no home, quota, movable bins or other unreported property. No part was my principal residence.');
  expect(conditions.split('\n').slice(-7)).toEqual([
    '- I sold each structure with my farm land at market value. I owned it directly and sold my entire share. I was a Canadian tax resident throughout my ownership. There was no change of use.',
    '- I checked each class and whether each structure was a building. I entered only fixed structures here and kept movable equipment separate.',
    '- I know the capital cost of each structure, and I never deducted it as an expense. Repairs are separate. If I left a structure out of a class where I claimed depreciation, I used a corrected class balance from the CRA.',
    '- I left land out of the opening balance and additions. I used the same cost before depreciation for Schedule 3 and the depreciation calculation.',
    '- I received the full price by the end of 2025. I split the price at market value and counted each selling cost once. I kept the sale, selling costs, recapture and terminal loss out of my other income and expense entries.',
    '- I did not sell to a current or former spouse or common-law partner, a trust for either of us or a business either of us controls. I did not get a structure from a partner during their lifetime.',
    '- This sale did not involve a gift to the buyer, insurance payment, expropriation, foreclosure, repossession, replacement property, reserve or tax deferral. There was no 1994 capital gains election on a structure. No special transfer, attribution or loss restriction applies to this sale.',
  ]);
  expect(conditions).not.toMatch(/Calculation A|I sold each building|timing|inherited|equipment sales|limited/);
  const extra = ask([row()], 'ordinary', [land, land]).sales;
  expect(extra[0]).toContain('The linked parcel is only the land needed');
  expect(extra[1]).toBe(farmLandConditions(false));
  expect(extra[1]).toContain('fences, dugouts, dikes, lagoons, silos');
  expect(ask([row({}, { dispositions: [building, { ...fence, landSale: 2 }], openingUcc: '180000.00' })],
    'ordinary', [land, land]).sales[1]).toBe(sales[0]);
});

test('special costs, an inherited fence, class timing and connected land in mixed classes', () => {
  const current = ask([row({ ...fence, yearAcquired: 2025 }, { openingUcc: z, additions: '100000.00' })], 'inheritedThisYear');
  expect(current.conditions.split('\n')).toContain("- If I inherited anything in these classes, received it as a gift or got it from a relative, a connected business or anyone else I did not deal with at arm's length, I confirmed its capital cost, depreciation balance and any special cost calculation with the CRA or my tax preparer. I checked items I sold and items I kept.");
  expect(current.conditions.split('\n')).toContain('- If I inherited a structure in 2025 and sold it in 2025 with nothing left in its class, the purchase conditions above do not apply to it. I included its confirmed cost in additions. Its cost and starting depreciation balance were equal and no tax was deferred on the transfer.');
  expect(current.conditions).not.toContain('Class 6.');
  // At $180,000 × 1/2 = $90,000 no price moves. One cent below, only the shop can move.
  const mixed = (proceeds: string, left = false) => row({}, { openingUcc: '180000.00', hasPropertyAtYearEnd: left,
    ...left ? { classCapitalCost: '300000.00' } : {}, dispositions: [{ ...building, proceeds }, fence] });
  const connected = '- No one connected to me sold any of the land needed to use the building in 2025.';
  const limited = "- Class 6. I checked whether the depreciation cost of any item in this class was limited because I got it from a relative, a connected business or anyone else I did not deal with at arm's length, or because I changed how I used it. I checked items I sold and items I kept. None of those limits applies.";
  expect(ask([mixed('90000.00')]).conditions).not.toContain(connected);
  const below = ask([mixed('89999.99')]).conditions;
  expect(below).toContain(connected);
  expect(below).not.toContain(limited);
  expect(below.split('\n')).toContain('- Class 6. I sold all items I disposed of in this class at the same time.');
  expect(below.split('\n')).toContain('- I checked each building class in Guide T4002, Chapter 4. I counted a silo as a building only if I confirmed that it was one.');
  expect(ask([mixed('89999.99')], 'special').conditions).toContain(limited);
  expect(ask([mixed('89999.99', true)]).conditions).toContain(limited);
  const machine = { capitalCost: '5000.00', proceeds: '4000.00', sellingExpenses: z };
  // A Class 8 building sharing a pool with a machine also asks about that machine.
  const { pool } = ask([row({}, { class: '8', dispositions: [machine, { ...building, structure: 'building' }] })]);
  const prompts = buildingPrompts([1], pool).questions;
  expect(prompts.specialAcquisition).toBe(farmStructureQuestions.specialAcquisition);
  expect(prompts).toHaveProperty('parcelHelp');
  const equipment = ask([row({}, { class: '8', dispositions: [silo, machine] })]).conditions;
  expect(equipment.split('\n')).toContain('- For equipment sales only');
  expect(equipment.split('\n')).toContain('- I left land, buildings and structures out of the equipment prices. The sale included no quota or goodwill.');
  expect(equipment).not.toContain('None of these sales included land');
});

test('fixed structure placement and potential unused relief appear only when relevant', () => {
  const notes = (classes: object[]) => estimate(entries(classes)).checklist.filter(n => n.code.startsWith('FARM_STRUCTURE'));
  expect(notes([row()])).toEqual([]);
  const records = { field: 'farmCca', cra: null, code: 'FARM_STRUCTURE_RECORDS',
    message: 'Keep the class records, market values and cost split. List each structure separately on Schedule 3. The CRA guides do not say where to list fixed structures that are not buildings. This estimate uses Area E, line 9928. Check the placement with the CRA. Moving the same amount to Area D, line 9926, would leave Area A column 5 and your tax unchanged.' };
  expect(notes([row(fence)])).toEqual([records]);
  const sale = row({ ...silo, yearAcquired: 2025 }, { class: '8', additions: '100000.00', openingUcc: z });
  expect(notes([sale])).toEqual([records, { field: 'farmCca', cra: null, code: 'FARM_STRUCTURE_QUALIFICATION',
    message: 'You treated a structure as unqualified. Check whether it is real estate and meets the farm tests separately from the land. If it qualifies, you may be able to deduct part of a gain.' },
  { field: 'farmCca', cra: null, code: 'FARM_STRUCTURE_ADDITIONS',
    message: 'Class 8 additions are in Area B, line 9925. If you bought or built a structure in 2025, check with the CRA whether to list it in Area C, line 9927. Count it only once in Area A column 3.' }]);
});

test('Class 8 well equipment excludes the drilling cost already deducted', () => {
  // T4002 ch.3 and RC4060 p.45. $5,000 of drilling was deducted. Only the
  // $3,000 casing, pump and pipes sold for $3,200 belong here. Gain $200.
  const equipment = row({ structure: 'wellEquipment', qualified: 'no', capitalCost: '3000.00',
    proceeds: '3200.00', sellingExpenses: z }, { class: '8', openingUcc: '3000.00' });
  const { pool, sales } = ask([equipment]);
  expect(buildingPrompts([1], pool, { structure: true, wellEquipment: true }).questions)
    .toHaveProperty('wellEquipment', farmStructureQuestions.wellEquipment);
  expect(sales[0]).not.toContain('The linked parcel');
  const a = estimate(entries([equipment]));
  expect(a.amount('9928', 'T2042', 'Area E')).toBe(300000);
  expect(a.amount('13800', 'Schedule 3')).toBe(20000);
  expect(a.amount('14100')).toBe(0);
});

test('a galvanized steel grain bin confirmed as a building uses the building questions', () => {
  // Class 6 bin. $40,000 UCC less $25,000 price takes $15,000 of a $40,000
  // land gain. Treating it as a non-building silo would miss Calculation A.
  const bin = row({ capitalCost: '60000.00', proceeds: '25000.00', sellingExpenses: z }, { openingUcc: '40000.00' });
  const yard = { ...land, proceeds: '60000.00' };
  const { pool, sales } = ask([bin], 'ordinary', [yard]);
  expect(buildingPrompts([1], pool).questions).not.toHaveProperty('structure');
  expect(sales[0]).toContain('The linked parcel');
  const a = estimate(entries([bin], [yard]));
  expect(a.amount('13', 'T2042', 'Calculation A, Class 6')).toBe(4000000);
  expect(a.amount('11000', 'Schedule 3')).toBe(2500000);
  expect(a.lines('T2042')).not.toContain('9790');
});

test('use the confirmed inherited cost and include a shed kept from a parent in the balance check', () => {
  // A fence with confirmed cost $9,000 sold for $8,000 leaves $1,000. The
  // earlier owner's $4,000 purchase price would produce a false $4,000 gain.
  const inherited = row({ ...fence, capitalCost: '9000.00', proceeds: '8000.00', sellingExpenses: z, qualified: 'no' },
    { openingUcc: '9000.00' });
  const a = estimate(entries([inherited]));
  expect(a.amount('9790', 'T2042')).toBe(100000);
  expect(a.amount('13800', 'Schedule 3')).toBe(0);
  // A kept shed's confirmed $8,000 balance plus a $5,000 fence less its $2,000
  // sale leaves $11,000. At 10% the maximum is $1,100.
  const kept = row({ ...fence, capitalCost: '5000.00', proceeds: '2000.00', sellingExpenses: z },
    { openingUcc: '13000.00', hasPropertyAtYearEnd: true });
  const { pool, conditions } = ask([kept], 'special');
  const prompts = buildingPrompts([1], pool, { structure: true, specialAcquisition: true, inheritedThisYear: false });
  expect(prompts.acquisition).toBe('special');
  expect(prompts.questions.specialAcquisition).toBe("Did you inherit any of this land or anything in these classes, receive any of it as a gift, or get any of it from a relative, a connected business or anyone else you did not deal with at arm's length? Count items you sold and items you kept. Answer yes if unsure.");
  expect(conditions.split('\n')).toContain("- If I inherited anything in these classes, received it as a gift or got it from a relative, a connected business or anyone else I did not deal with at arm's length, I confirmed its capital cost, depreciation balance and any special cost calculation with the CRA or my tax preparer. I checked items I sold and items I kept.");
  expect(estimate(entries([kept])).amount('21', 'T2042', 'Area A, Class 6')).toBe(110000);
});
