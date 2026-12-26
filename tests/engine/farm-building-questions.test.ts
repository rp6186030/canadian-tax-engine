import { expect, test } from 'vitest';
import { checkInput } from '../../engine/input/check-input';
import { buildingPrompts, farmBuildingQuestions, linkedLandConditions, type Acquisition } from '../../engine/input/sections/farmBuildingQuestions';
import { farmCcaConditionsQuestion } from '../../engine/input/sections/farmCca';
import { farmLandConditions } from '../../engine/input/sections/farmLandQuestions';
import { base, claim, estimate, interest, run, z } from './farm-land-helpers';
import { building, entries, land, row } from './farm-building-helpers';

function questions(classes: object[], acquisition: Acquisition = 'ordinary', days = 365, parcels: object[] = [land]) {
  const values = entries(classes, parcels);
  const checked = checkInput({ ...base, ...values, farmCca: { ...values.farmCca, days }, capitalGainsDeduction: claim });
  if (checked.status !== 'supported' || !checked.input.farmCca) throw new Error(JSON.stringify(checked));
  return { conditions: farmCcaConditionsQuestion(checked.input.farmCca, acquisition),
    sales: linkedLandConditions(checked.input, acquisition !== 'ordinary') };
}

test('T4037 sale split, RC4060 pp.84–85, 95–96 and 107, T4002 Chapters 4 and 6', () => {
  expect(farmBuildingQuestions).toEqual({
    sales: 'Enter the land once under farm land sales. Enter each building separately under farm depreciation. Split the full price and the selling costs between the land and each building. Use their market values at sale for shared amounts. Keep the records you used. If unsure, check with the CRA before answering.',
    landSale: 'Which parcel did you sell this building with? The first farm land sale is 1.',
    parcelHelp: 'If the building price is below both its cost and its share of the class balance, check which land it needs even if the whole parcel shows no gain. If you sell a quarter with a shop and need only the yard to use it, link just the yard and enter the rest separately (see Folio S3-F4-C1, paragraph 1.93, https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-3-property-investments-savings-plans/series-3-property-investments-savings-plans-folio-4-capital-cost-allowance/income-tax-folio-s3-f4-c1-general-discussion-capital-cost-allowance.html).',
    yearAcquired: 'In what year did you acquire this building? If you built it and are unsure which year to use, check with the CRA.',
    capitalCost: 'What was the building’s capital cost before depreciation? Include its share of buying costs and improvements. Leave out land and your own labour.',
    proceeds: 'What was your share of the full building price before selling costs or mortgage payments? Leave out sales taxes charged to the buyer.',
    sellingExpenses: 'What did you spend to sell this building? Include its share of commissions and legal fees and any repairs made only to sell it. Count each cost once. Enter zero if none.',
    hasPropertyAtYearEnd: 'Did you still own anything in this class at year-end? Count fully depreciated items, including fences in Class 6. If unsure, check your records before answering.',
    classCapitalCost: 'What was your share of the total capital cost of this class just before the sale? Use only your share of each item’s cost before depreciation. Include everything you sold, improvements and anything you kept. Leave out land. If you inherited or were given any of these items, confirm the capital cost and depreciation balance that apply to you with the CRA or your tax preparer.',
    help: 'Leave land out of the opening balance even if you never claimed depreciation. Class 1 covers most buildings bought after 1987 unless another class applies. For Class 3, check the dates and improvement limits in Guide T4002. Wood or galvanized steel grain storage buildings are Class 6. Other grain storage buildings are Class 1. If unsure whether a bin counts as a building or real estate, answer no and check with the CRA.',
    specialAcquisition: "Did you inherit any of this land or anything in these classes, receive any of it as a gift, or get any of it from a relative, a connected business or anyone else you did not deal with at arm's length? Count items you sold and items you kept. Answer yes if unsure.",
    inheritedThisYear: 'Did you inherit any of these buildings in 2025 and sell it in 2025 with nothing left in its class?',
    qualified: `Does this building qualify as farm property for the capital gains deduction? Check it separately from the land. Choose Yes if it meets the test, No if you know it does not, or Unsure if you need to check.
Who counts
- Look for a Canadian farming business run by you, your spouse or common-law partner, a parent or child of yours, a personal trust beneficiary or their spouse, common-law partner, parent or child.
- A family farm corporation in which one of these people owns shares or a family farm partnership in which one holds an interest can also count.
- Children include adopted children, your partner’s children, grandchildren, great-grandchildren and your children’s spouses or common-law partners. Check Guide RC4060, page 96, for family relationships.
- Someone who depends entirely on you for support can also count if they are in your custody and under your control now or were just before turning 19.
If you bought it or agreed to buy it before June 18, 1987
- Check the building or the building it replaced. Count farming in Canada by a person listed above, a family farm partnership or corporation, or a personal trust from which one of those individuals acquired the building.
- Either of these tests is enough.
  1. They used it for farming in 2025. If you rely on farming by a corporation outside the family, choose Unsure and check with the CRA.
  2. They used it for farming for at least 5 years while one of those people or a family farm partnership or corporation owned it.
The general test
- Use this test for a building you got on or after June 18, 1987, unless you agreed to buy it earlier. If you bought or agreed to buy it earlier and it meets only this test, choose Unsure and check with the CRA. Do the same if you got it earlier without buying it.
- Throughout the 24 months before sale, ownership must have stayed with you, your spouse or common-law partner, your parents or children, a personal trust from which one of you acquired it or a family farm partnership in which one of you held an interest.
- You must also meet one of these two tests.
  1. In at least 2 years while one of the owners listed above owned it, the building or the building it replaced was used mainly in a Canadian farming business. One of those people took an active part in it on a regular, ongoing basis. In at least 2 years while one of the owners listed above owned it, that person’s gross income from the business exceeded their income from all other sources combined for the year. The guide does not limit these years to the 24 months before the sale.
  2. A family farm partnership or corporation used the building for at least 24 months in a Canadian farming business. During that time you, your spouse or common-law partner, your parent or your child took an active part in it on a regular, ongoing basis.
If you rely on different people or years for the income and farming tests, or you are unsure which test applies or who counts, choose Unsure and check Guide T4002, Chapter 6 with the CRA.`,
  });
});

test('only ask for a parcel choice or class cost when needed', () => {
  const checked = checkInput({ ...base, ...entries(), capitalGainsDeduction: claim });
  if (checked.status !== 'supported') throw new Error('Expected a farm');
  const pool = checked.input.farmCca?.classes[0];
  if (!pool || !('classCapitalCost' in pool)) throw new Error('Expected a building');
  const { classCapitalCost, landSale, inheritedThisYear, ...common } = farmBuildingQuestions;
  expect(buildingPrompts([2], pool)).toEqual({ preselectedParcel: 2, questions: common, acquisition: 'special', specialAcquisition: true });
  expect(buildingPrompts([2], pool, { specialAcquisition: true }).questions).toEqual({ ...common, inheritedThisYear });
  expect(buildingPrompts([1, 2], { ...pool, hasPropertyAtYearEnd: true }).questions).toEqual({ ...common, classCapitalCost, landSale });
  // The timing change does not remove the cost question when the price covers UCC but is below cost.
  const atBalance = pool.dispositions.map(s => ({ ...s, proceeds: pool.openingUcc }));
  expect(buildingPrompts([1], { ...pool, dispositions: atBalance, hasPropertyAtYearEnd: true }).questions)
    .toEqual({ ...common, classCapitalCost });
  const atCost = pool.dispositions.map(s => ({ ...s, proceeds: s.capitalCost }));
  expect(buildingPrompts([1], { ...pool, dispositions: atCost, hasPropertyAtYearEnd: true }).questions).toEqual(common);
});

const ordinary = `Are these statements true for the farm classes you entered? Answer no if any is false or you are unsure.
- I included every item in each class I entered. These items were only for my farm business. I did not claim them anywhere else. I did not choose a separate class for any item.
- My farm ran from January 1 to December 31, 2025.
- Any opening balance above zero comes from Area A, column 19 of my 2024 Form T2042 or T1175 or from the CRA, unless I never claimed depreciation on the class. In that case it is the total cost of everything I owned in it at the start of 2025, after subtracting recovered sales taxes, rebates and grants. I never deducted that cost as an expense, I used everything in the class only for the farm since I bought it, and I got rid of nothing in the class before 2025. I entered zero only if that form shows zero, the class was fully depreciated or I owned nothing in it before 2025.
- I subtracted any investment tax credit for these items claimed or refunded in 2024 or carried back from 2024.
- I owned nothing else at year-end in any class I marked as empty. I counted fully depreciated items.
- I sold each building with the land it stands on and any adjoining land needed to use it. I owned them directly and sold my entire share at market value.
- Each building was Canadian real estate used only for my farm. None included a home or changed use. I was a Canadian tax resident throughout my ownership.
- I checked the class in Guide T4002, Chapter 4. Each building belongs to one ordinary class, 1, 3 or 6. I included no movable bins, fences, dugouts or other non-building items in the building sales.
- I left land out of the opening balance and additions. I used the same cost before depreciation for Schedule 3 and the depreciation calculation.
- I received the full price by the end of 2025. I split the price at market value and counted each selling cost once. I kept the sale, selling costs, recapture and terminal loss out of my other income and expense entries.
- I did not sell to a current or former spouse or common-law partner, a trust for either of us or a business either of us controls. I did not get a building from a partner during their lifetime.
- This sale did not involve a gift to the buyer, insurance payment, expropriation, foreclosure, repossession, replacement property, reserve or tax deferral. There was no 1994 capital gains election on a building. No special transfer, attribution or loss restriction applies to this sale.`;
const linked = `Are these statements true for this sale? Answer no if any applicable statement is false or you are unsure.
- I sold Canadian farm land I owned directly as capital property. I did not hold it mainly for personal use or for resale.
- I entered only the land price and land costs here. I entered every building sold with it under farm depreciation. The sale included no home, quota, fences, dugouts, dikes, lagoons, silos, well equipment, movable bins or other property. No part was my principal residence.
- I was a Canadian tax resident the whole time I owned my share. There was no 1994 capital gains election on it.
- I received the full price by the end of 2025. I have no reserve to claim or report.
- I did not sell this land to a current or former spouse or common-law partner. I did not get it from one during their lifetime.
- I sold the land for its market value. I did not give it away or transfer it under special farm rules.
- There was no replacement property, expropriation, foreclosure, repossession or change of use that counts as a sale. I did not add restricted farm losses to the cost of the land.`;
const split = linked + '\n- The linked parcel is only the land needed to use the building. I entered any extra land as a separate farm land sale and split the price, cost and selling costs reasonably between them.';
const connected = '- No one connected to me sold any of the land needed to use the building in 2025.';
const limited = "- Class 6. I checked whether the depreciation cost of any item in this class was limited because I got it from a relative, a connected business or anyone else I did not deal with at arm's length, or because I changed how I used it. I checked items I sold and items I kept. None of those limits applies.";
const prior = '- In the 3 years before this sale, neither I nor anyone connected to me had a gain on a transfer of this land to me or someone connected to me. Count changes of use. Check Guide T4002, Calculation A, line 5 if unsure.';

test('ordinary sale at UCC omits Calculation A and asks only the applicable questions', () => {
  const ordinarySale = row({ proceeds: '90000.00' });
  expect(questions([ordinarySale])).toEqual({ conditions: ordinary, sales: [linked] });
  expect(questions([ordinarySale], 'ordinary', 100).conditions).toBe(ordinary.replace(
    'My farm ran from January 1 to December 31, 2025.', 'My farm started or stopped in 2025. I counted every day it ran, including the first and last.'));
  expect(questions([row()]).conditions).toBe(ordinary + '\n' + prior + '\n' + connected);
  expect(questions([row()]).sales).toEqual([split]);
  expect(questions([row()], 'ordinary', 365, [{ ...land, proceeds: land.adjustedCostBase }]).sales).toEqual([split]);
  // Market proceeds cover the fees. After Calculation A the $1 fee produces a land loss.
  expect(questions([row()], 'ordinary', 365, [{ ...land, outlaysAndExpenses: '1.00' }, land]).sales)
    .toEqual([split + '\n' + farmLandConditions(true).split('\n').slice(-4).join('\n'), farmLandConditions(false)]);
});

test('the farm land loss check uses the price after Calculation A and selling costs', () => {
  // Lines 13 and 16 move $3,000 from the $25,000 land price to bring $87,000 up to $90,000.
  // The $22,000 left covers the $20,000 land cost and exactly $2,000 of selling costs.
  const sale = row({ proceeds: '87000.00' });
  for (const outlaysAndExpenses of ['1999.99', '2000.00', '2000.01']) {
    const { sales } = questions([sale], 'ordinary', 365, [{ ...land, outlaysAndExpenses }]);
    expect(sales).toEqual([farmLandConditions(outlaysAndExpenses === '2000.01',
      { building: true, specialAcquisition: false, split: true })]);
  }
});

test('show both cost checks by default, and hide them only after an explicit no', () => {
  const checked = checkInput({ ...base, ...entries(), capitalGainsDeduction: claim });
  if (checked.status !== 'supported' || !checked.input.farmCca) throw new Error('Expected a farm');
  const pool = checked.input.farmCca.classes[0];
  if (!pool || !('classCapitalCost' in pool)) throw new Error('Expected a building');
  const special = questions([row()], 'special');
  expect(farmCcaConditionsQuestion(checked.input.farmCca)).toBe(special.conditions);
  expect(linkedLandConditions(checked.input)).toEqual(special.sales);
  expect(farmLandConditions(false, { building: true, split: true })).toBe(special.sales[0]);
  for (const [answer, follow, acquisition] of [
    [false, undefined, 'ordinary'], [false, true, 'ordinary'], [true, false, 'special'], [true, true, 'inheritedThisYear'],
  ] as const) {
    const prompts = buildingPrompts([1], pool, { specialAcquisition: answer, ...follow === undefined ? {} : { inheritedThisYear: follow } });
    expect(prompts.acquisition).toBe(acquisition);
    expect(prompts.specialAcquisition).toBe(answer);
    expect('inheritedThisYear' in prompts.questions).toBe(answer);
    expect(linkedLandConditions(checked.input, prompts.specialAcquisition)).toEqual(answer ? special.sales : [split]);
    expect(farmCcaConditionsQuestion(checked.input.farmCca, prompts.acquisition))
      .toBe(answer ? special.conditions : ordinary + '\n' + prior + '\n' + connected);
  }
});

test('only a price below both cost and the whole pre-sale balance can make timing matter', () => {
  // Two $40,000 buildings. $9,000 opening + $1,000 additions = $10,000.
  // A price of $10,000 covers even the entire balance. $9,999.99 might not.
  const bin = { ...building, capitalCost: '40000.00', sellingExpenses: z };
  const ask = (proceeds: string) => questions([row({}, { openingUcc: '9000.00', additions: '1000.00',
    dispositions: [{ ...bin, proceeds }, { ...bin, proceeds: '20000.00', landSale: 2 }] })], 'ordinary', 365, [land, land]).conditions;
  const atBalance = ask('10000.00');
  expect(atBalance).not.toContain('I made all additions');
  expect(atBalance).not.toContain('I sold them at the same time');
  expect(ask('15000.00')).toBe(atBalance);
  expect(ask('9999.99')).toBe(atBalance + '\n- Class 6. I made all additions to this class before the sale. If I sold several buildings in this class, I sold them at the same time.');
});

test('special costs, inherited additions in a closed pool, and timing when relevant', () => {
  const special = "- If I inherited anything in these classes, received it as a gift or got it from a relative, a connected business or anyone else I did not deal with at arm's length, I confirmed its capital cost, depreciation balance and any special cost calculation with the CRA or my tax preparer. I checked items I sold and items I kept.";
  const inherited = '- If I inherited a building in 2025 and sold it in 2025 with nothing left in its class, the purchase conditions above do not apply to it. I included its confirmed cost in additions. Its cost and starting depreciation balance were equal and no tax was deferred on the transfer.';
  const older = questions([row()], 'special');
  expect(older.conditions).toBe(ordinary.replace('- I received', special + '\n- I received') + '\n' + prior + '\n' + connected);
  expect(older.sales).toEqual([farmLandConditions(false).replace(/- The price was for land alone\..+/, '- I entered only the land price and land costs here. I entered every building sold with it under farm depreciation. The sale included no home, quota, fences, dugouts, dikes, lagoons, silos, well equipment, movable bins or other property. No part was my principal residence.') + '\n- The linked parcel is only the land needed to use the building. I entered any extra land as a separate farm land sale and split the price, cost and selling costs reasonably between them.']);
  const current = questions([row({ yearAcquired: 2025 }, { openingUcc: z, additions: '100000.00' })], 'inheritedThisYear');
  expect(current.conditions.split('\n')).toEqual(expect.arrayContaining([special, inherited, '- Class 6. I made all additions to this class before the sale.', prior, connected]));
  const both = { dispositions: [building, { ...building, landSale: 2 }], openingUcc: '180000.00' };
  const timing = (additions: string) => questions([row({}, { ...both, additions })], 'ordinary', 365, [land, land]).conditions.split('\n');
  expect(timing(z)).toContain('- Class 6. If I sold several buildings in this class, I sold them at the same time.');
  expect(timing('100.00')).toContain('- Class 6. I made all additions to this class before the sale. If I sold several buildings in this class, I sold them at the same time.');
});

test('equipment confirmations apply to equipment only', () => {
  const machine = { ...row(), class: '8', dispositions: [{ capitalCost: '100000.00', proceeds: '80000.00', sellingExpenses: z }] };
  const ask = questions([row(), machine]).conditions;
  expect(ask.split('\n- For equipment sales only\n')[1]).toBe(`- I entered every item I sold, traded in or scrapped in these classes, even if I got nothing. I used its capital cost before depreciation.
- For each item I sold, traded in or scrapped, the year I acquired it was 1972 or later. I use the same cost before depreciation to work out any gain on Schedule 3.
- I sold or transferred nothing to my spouse or common-law partner, to a trust for either of us, or to a corporation, partnership or trust that either of us controls. If I sold to another relative, a connected business or anyone else I did not deal with at arm's length, I charged at least what the item was worth on the open market.
- For each sale I entered the full price before fees or loan payments, including any amount due after 2025. I left out any GST/HST or PST I charged the buyer. I counted selling costs only once.
- For any trade-in, I used the dealer allowance for the old item and the full cost of the new one. The allowance was about what the old item was worth.
- None of these sales included land, a building, quota or goodwill.
- None of these disposals involved a gift, insurance payment, foreclosure or repossession.
- I used no special rules for transferring or replacing property. I am not putting off any gain or recapture, including through a reserve for unpaid amounts.
- I left the prices, selling costs, gains, recapture and terminal losses out of my other income and expense entries.`);
});

test('Folio 1.88 uses the lesser of cost and the pool share, even if the entered land has no gain', () => {
  // $100,000 building, $80,000 UCC, $20,000 price. Including the whole land gain
  // adds $40,000. Half the land adds only $20,000. A connected sale needs review.
  const shop = row({ proceeds: '20000.00', sellingExpenses: z }, { openingUcc: '80000.00' });
  for (const [price, cost, deemed, loss] of [
    ['60000.00', '20000.00', 6000000, 2000000], ['30000.00', '10000.00', 4000000, 4000000],
  ] as const) {
    const parcels = [{ ...land, proceeds: price, adjustedCostBase: cost }];
    expect(questions([shop], 'ordinary', 365, parcels).conditions).toBe(ordinary + '\n' + prior + '\n' + connected);
    const a = estimate({ ...entries([shop], parcels), ...interest('60000.00') });
    expect(a.amount('13', 'T2042', 'Calculation A, Class 6')).toBe(deemed);
    expect(a.amount('9790', 'T2042')).toBe(loss);
  }
  for (const [openingUcc, prices] of [
    ['80000.00', ['79999.99', '80000.00', '80000.01']],
    ['110000.00', ['99999.99', '100000.00', '100000.01']],
  ] as const) {
    for (const [i, proceeds] of prices.entries()) {
      const result = questions([row({ proceeds }, { openingUcc })], 'special', 365, [{ ...land, proceeds: land.adjustedCostBase }]);
      expect(result.conditions.includes(connected)).toBe(i === 0);
      expect(result.conditions).not.toContain(limited);
      expect(result.sales[0]?.includes('The linked parcel')).toBe(i === 0);
    }
  }
});

test('Folio 1.90 checks a possible limited cost before using the recorded share', () => {
  // $50,000 × $60,000 / $100,000 = $30,000, below the $32,000 price.
  // $50,000 × $80,000 / $120,000 = $33,333.33, so $1,333.33 could move.
  const pool = { openingUcc: '50000.00', hasPropertyAtYearEnd: true, classCapitalCost: '100000.00' };
  const shop = { ...building, capitalCost: '60000.00', proceeds: '32000.00', sellingExpenses: z };
  const one = row(shop, pool);
  expect(questions([one], 'special').conditions.split('\n').at(-1)).toBe(limited);
  // A retained item still triggers the class cost check after an ordinary purchase.
  expect(questions([one], 'ordinary').conditions).toBe(ordinary.replace(/- I owned nothing else.*\n/, '') + '\n' + limited);
  expect(questions([row({}, { openingUcc: pool.openingUcc })], 'ordinary').conditions).not.toContain(limited);
  // A $60,000 bin sold for $25,000 with a kept shed entered at a limited $40,000:
  // share $30,000, so $5,000 moves. At the shed's $80,000 value the share is
  // $50,000 × $60,000 / $140,000 = $21,428.57 and nothing moves.
  const kept = row({ ...shop, proceeds: '25000.00' }, pool);
  const parcel = [{ ...land, proceeds: '60000.00', adjustedCostBase: '20000.00' }];
  expect(questions([kept], 'ordinary', 365, parcel).conditions).toContain(limited);
  expect(estimate({ ...entries([kept], parcel), ...interest('60000.00') }).amount('13', 'T2042', 'Calculation A, Class 6')).toBe(3000000);
  const other = { ...building, capitalCost: '40000.00', proceeds: '41000.00' };
  const both = row({}, { openingUcc: pool.openingUcc, dispositions: [shop, other] });
  expect(questions([both], 'special').conditions).toContain(limited);
  expect(questions([both], 'ordinary').conditions).not.toContain(limited);
  // The connected land check uses the allocated $30,000. The class question
  // uses the whole balance ($50,000) or the cost ($60,000) if that is lower.
  for (const [openingUcc, prices] of [
    ['50000.00', ['29999.99', '30000.00', '30000.01', '49999.99', '50000.00', '50000.01']],
    ['80000.00', ['47999.99', '48000.00', '48000.01', '59999.99', '60000.00', '60000.01']],
  ] as const) {
    for (const [i, proceeds] of prices.entries()) {
      const changes = proceeds < shop.capitalCost ? { ...pool, openingUcc } : { openingUcc, hasPropertyAtYearEnd: true };
      const { conditions } = questions([row({ ...shop, proceeds }, changes)], 'special');
      expect(conditions.includes(connected)).toBe(i === 0);
      expect(conditions.includes(limited)).toBe(i < 4);
    }
  }
});

test('a no or missing answer to the farm confirmation stops both connected-sale examples', () => {
  for (const sale of [
    row({ proceeds: '20000.00', sellingExpenses: z }, { openingUcc: '80000.00' }),
    row({ capitalCost: '60000.00', proceeds: '32000.00', sellingExpenses: z },
      { openingUcc: '50000.00', hasPropertyAtYearEnd: true, classCapitalCost: '100000.00' }),
  ]) {
    const value = entries([sale], [{ ...land, proceeds: '30000.00', adjustedCostBase: '10000.00' }]);
    const { classes, days } = value.farmCca;
    const field = 'farmCca.meetsConditions';
    expect(run({ ...value, farmCca: { classes, days } })).toMatchObject({ status: 'invalid', problems: [{ field }] });
    expect(run({ ...value, farmCca: { classes, days, meetsConditions: false } })).toMatchObject({
      status: 'unsupported', reasons: [{ field, code: 'FARM_BUILDING_CONDITIONS',
        message: 'Check the price split, ownership, class and sale conditions with the CRA before estimating tax.' }],
    });
  }
});

test('Folio 1.93 asks about the yard even when extra land hides the entire gain', () => {
  // Combined $40,000 on $40,000 hides a $5,000 gain on the yard. With separate
  // parcels, the shop takes that gain and the extra land keeps its $5,000 loss.
  const whole = { ...land, proceeds: '40000.00', adjustedCostBase: '40000.00' };
  const extra = { ...land, proceeds: '15000.00' };
  expect(questions([row()], 'ordinary', 365, [whole]).sales).toEqual([split]);
  expect(questions([row()], 'ordinary', 365, [land, extra]).sales).toEqual([split, farmLandConditions(true)]);
  for (const [parcels, moved] of [[[whole], 0], [[land, extra], 500000]] as const) {
    const a = estimate(entries([row()], [...parcels]));
    expect(a.amount('13', 'T2042', 'Calculation A, Class 6')).toBe(8000000 + moved);
    expect(a.amount('9924', 'T2042', 'Area F')).toBe(4000000 - moved);
    expect(a.amount('9790', 'T2042')).toBe(1100000 - moved);
    expect(a.amount('10999', 'Schedule 3')).toBe(12000000);
    expect(a.amount('11000', 'Schedule 3')).toBe(0 - moved);
    expect(run(entries([row()], parcels.map((p, i) => ({ ...p, meetsConditions: i !== 0 }))))).toMatchObject({
      status: 'unsupported', reasons: [{ field: 'farmLandSales[0].meetsConditions', code: 'FARM_LAND_CONDITIONS',
        message: expect.stringContaining('Link that land to the building and enter any extra land as a second farm land sale.') }],
    });
  }
});
