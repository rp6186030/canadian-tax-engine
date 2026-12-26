// Guide T4002 Chapter 6, RC4060 pp. 95–96, T4037 and Forms T657 and T936 (25).
import federal from '../../../data/2025/federal.json';
import { formatDollars, parseDollars } from '../../money';

const v = federal.values;
const limit = formatDollars(parseDollars(v.capitalLoss1985Limit.amount)).replace(/\.00$/, '');
const cutoff = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(v.farmLandCutoff.date));
const months = v.farmLandMonths.multiplier;
const years = v.farmLandYears.multiplier;
const days = v.propertyLossWindowDays.multiplier;

export const farmLandQuestions = {
  structures: 'Did the sale include fences, dugouts, dikes, lagoons, silos, well equipment such as pumps and casing, or other structures? Count old ones even if you never claimed depreciation. If unsure, check with the CRA.',
  sales: 'Enter each parcel of farm land you sold in 2025 once. Use only your share in Canadian dollars. Leave the sale out of farm income, rent and other sales.',
  yearAcquired: 'When did you become an owner? Enter the year.',
  proceeds: 'What was your share of the full price before selling costs or mortgage payments? Leave out sales taxes charged to the buyer.',
  adjustedCostBase: 'What was your adjusted cost base? Include buying costs and capital improvements. Check any adjustments in Guide T4037. Leave out costs already deducted.',
  outlaysAndExpenses: 'What did you spend to sell this land? Include commissions and legal fees. Count each cost only once. Enter zero if none.',
  use: 'How did you hold the land when you sold it? Choose Farm for your own farm, Rental for land you rented out, or Other if neither applies. Report your farm income or rent separately, including rent paid in crops. If the use was mixed or unclear, choose Unsure.',
  qualified: [
    'Does this parcel qualify as farm property for the capital gains deduction? Choose Yes if you meet the test, No if you know you do not, or Unsure if you need to check. Renting it out does not settle the question.',
    'Who counts',
    '- Look for a Canadian farming business run by you, your spouse or common-law partner, a parent or child of yours, a personal trust beneficiary or their spouse, common-law partner, parent or child.',
    '- A family farm corporation in which one of these people owns shares or a family farm partnership in which one holds an interest can also count.',
    '- Children include adopted children, your partner’s children, grandchildren, great-grandchildren and your children’s spouses or common-law partners. Check Guide RC4060, page 96, for family relationships.',
    `- Someone who depends entirely on you for support can also count if they are in your custody and under your control now or were just before turning ${v.farmLandCustodyAge.multiplier}.`,
    `If you bought it or agreed to buy it before ${cutoff}`,
    '- Check the land or the land it replaced. Count farming in Canada by a person listed above, a family farm partnership or corporation, or a personal trust from which one of those individuals acquired the land.',
    '- Either of these tests is enough.',
    '  1. They used it for farming in 2025. If you rely on farming by a corporation outside the family, choose Unsure and check with the CRA.',
    `  2. They used it for farming for at least ${v.farmLandEarlierYears.multiplier} years while one of those people or a family farm partnership or corporation owned it.`,
    'The general test',
    `- Use this test for land you got on or after ${cutoff}, unless you agreed to buy it earlier. If you bought or agreed to buy it earlier and it meets only this test, choose Unsure and check with the CRA. Do the same if you got it earlier without buying it.`,
    `- Throughout the ${months} months before sale, ownership must have stayed with you, your spouse or common-law partner, your parents or children, a personal trust from which one of you acquired it or a family farm partnership in which one of you held an interest.`,
    '- You must also meet one of these two tests.',
    `  1. In at least ${years} years while one of the owners listed above owned it, the land or the land it replaced was used mainly in a Canadian farming business. One of those people took an active part in it on a regular, ongoing basis. In at least ${years} years while one of the owners listed above owned it, that person’s gross income from the business exceeded their income from all other sources combined for the year. The guide does not limit these years to the ${months} months before the sale.`,
    `  2. A family farm partnership or corporation used the land for at least ${months} months in a Canadian farming business. During that time you, your spouse or common-law partner, your parent or your child took an active part in it on a regular, ongoing basis.`,
    'If you rely on different people or years for the income and farming tests, or you are unsure which test applies or who counts, choose Unsure and check Guide T4002, Chapter 6 with the CRA.',
  ].join('\n'),
};

export function farmLandConditions(loss: boolean, { building = false, structure = false, split = false, specialAcquisition = true } = {}) {
  return [
    'Are these statements true for this sale? Answer no if any applicable statement is false or you are unsure.',
    '- I sold Canadian farm land I owned directly as capital property. I did not hold it mainly for personal use or for resale.',
    structure ? '- I entered only the land price and land costs here. I entered each structure and any building separately under farm depreciation. The sale included no home, quota, movable bins or other unreported property. No part was my principal residence.'
      : building ? '- I entered only the land price and land costs here. I entered every building sold with it under farm depreciation. The sale included no home, quota, fences, dugouts, dikes, lagoons, silos, well equipment, movable bins or other property. No part was my principal residence.'
      : '- The price was for land alone. It included no home, building, fences, dugouts, dikes, lagoons, silos, well equipment, bins, quota or other property. No part was my principal residence.',
    '- I was a Canadian tax resident the whole time I owned my share. There was no 1994 capital gains election on it.',
    '- I received the full price by the end of 2025. I have no reserve to claim or report.',
    (building || structure) && !specialAcquisition
      ? '- I did not sell this land to a current or former spouse or common-law partner. I did not get it from one during their lifetime.'
      : '- I did not sell this land to a current or former spouse or common-law partner. I did not get it from one, unless I inherited it when they died.',
    ...!(building || structure) || specialAcquisition ? [
      '- If I got the land as a gift or an inheritance, I checked the cost I entered against Guide T4037 or the CRA. For a gift, it is usually the market value on the day I got it. For an inheritance, it is usually the market value right before the person died. If the land was transferred without tax, it is the amount used for that transfer, which is often the earlier owner’s cost. If the land was transferred without tax and the earlier owner had it before 1972, the CRA confirmed the cost I entered.',
    ] : [],
    '- I sold the land for its market value. I did not give it away or transfer it under special farm rules.',
    '- There was no replacement property, expropriation, foreclosure, repossession or change of use that counts as a sale. I did not add restricted farm losses to the cost of the land.',
    ...split ? ['- The linked parcel is only the land needed to use the building. I entered any extra land as a separate farm land sale and split the price, cost and selling costs reasonably between them.'] : [],
    ...loss ? [
      '- I checked that no loss restriction applies, including for a sale to a relative or a connected business.',
      `- Check Guide T4037 if both points below apply. Affiliated people include your spouse or common-law partner and a company either of you controls.`,
      `  1. You or an affiliated person bought or had a right to buy the same or identical land from ${days} calendar days before through ${days} calendar days after the sale.`,
      `  2. You or an affiliated person still owned it or had that right ${days} calendar days after the sale.`,
    ] : [],
  ].join('\n');
}

export const deductionQuestions = {
  claimed: 'How much do you want to claim on line 25400? Leave the amount blank for the maximum. Enter a smaller amount or zero to claim less.',
  history: [
    'Before 2025, did you have any of the following? Choose No for none, Yes to enter them, or Unsure to check with the CRA.',
    '- Investment expenses since 1988, including interest or carrying charges on line 22100, net rental losses, limited or non-active partnership losses, exploration and development expenses or expenses on page 2 of Form T936.',
    '- A capital loss on line 127 in 1985.',
    '- A business investment loss, a net capital loss you claimed or a capital gains deduction since 1985.',
    'Earlier bank interest you earned, dividends, rental profits and gains do not count for this question.',
  ].join('\n'),
  amounts: 'Use your earlier returns. Enter zero for none. You can leave earlier investment income and gains blank if unknown. If unsure about an expense, deduction or loss, go back and choose Unsure.',
  investment: 'What are your earlier investment expenses and income on T936 lines 15 and 20? Use lines 16 and 19 of your 2024 T936. If you did not complete it, follow notes 1 and 2 on page 3. Do not enter just the difference. Leave out regular foreign pensions, even if taxable.',
  gains: 'What are the amounts on lines 1 to 8 of T657 Step 2? Leave 2025 out of line 8. Use the years and earlier form lines printed beside each amount. Leave out reserves for sales before 1985 on line 1.',
  loss1985: `What allowable capital loss was in brackets on line 127 of your 1985 return? Enter it as a positive amount, up to ${limit}.`,
  businessInvestmentLosses: 'What is the total on T657 Step 2 line 11? Add line 217 for 1985 to 2018 and line 21700 for 2019 to 2024.',
  netCapitalLosses: 'What is the total of column G of T657 Chart 1? Work out each year separately, even where the form groups years. Do not just add the amounts you claimed.',
  deductions: `What capital gains deductions did you claim from ${v.farmLandFirstDeductionYear.multiplier} to 2024? Add line 254 through 2018 and line 25400 since then. Do not double them.`,
  meetsConditions: [
    'Are these statements true? Answer no if unsure.',
    `- I claimed no capital gains deduction before ${v.farmLandFirstDeductionYear.multiplier}. I had no qualifying business transfer or cooperative conversion on Form T2048 for 2024 or 2025.`,
    '- I checked page 2 of T936. I have no other investment expenses to include beyond those already reported on lines 22100 and 12600 and any net capital losses claimed on line 25300.',
  ].join('\n'),
};
