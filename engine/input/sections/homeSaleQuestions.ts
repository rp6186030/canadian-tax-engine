// Ask only the corresponding property and designation questions. Sources in docs/home-sale-2025.md.
import federal from '../../../data/2025/federal.json';

const v = federal.values;
const days = v.homeHoldingDays.multiplier;
const windowDays = v.propertyLossWindowDays.multiplier;
const age = v.residenceFamilyAge.multiplier;

export const HOME_SALE_QUESTIONS = {
  type: [
    'What did you sell in 2025? Enter each sale once.',
    '- Choose home for a house, condo, cottage or other home used mainly for personal enjoyment.',
    '- Choose personal land for vacant land used mainly by you or your family for enjoyment.',
    '- Choose investment land for vacant land you held for growth in value, even if you sold it at a loss.',
    '- Enter a property used only to earn rent under rental sales. For other sales, including an investment house you never rented, or if unsure, leave the sale out here and answer yes to the capital gains question about other property.',
  ].join('\n'),
  yearAcquired: 'In what year did you become the owner of the property? If you built a home on land you already owned, use the year you became the owner of the land. If you agreed to buy a home before it was built, use the year ownership passed to you, not the year you signed the agreement.',
  proceeds: 'What was the sale price before expenses? Enter only your share of every amount in Canadian dollars, even if you owned the property with someone else.',
  adjustedCostBase: 'What was your adjusted cost base? Usually this is the purchase price plus buying costs and capital improvements. Leave out maintenance and repairs.',
  outlaysAndExpenses: 'What did you spend to sell the property? Include selling commissions and legal fees. Leave out any selling costs you claim as moving expenses on line 21900, because you can count each cost only once. Enter 0.00 if you have none to enter.',
  meetsConditions: [
    'Can you confirm these points for this sale? Answer no if a point is false or you are unsure about a point or amount.',
    '- The property was in Canada. You owned it directly, alone or with others. You were a Canadian tax resident the whole time you owned it.',
    '- You sold your entire interest at fair market value in 2025. You did not buy it for quick resale or sell it as a business.',
    '- This was not farm property or property held through a trust or partnership.',
    '- You did not inherit any part of the property or receive any part of it as a gift or a transfer from a current or former spouse or common-law partner.',
    '- You did not transfer any part of it to a current or former spouse or common-law partner. For a sale to other family, you confirmed the market value and that no special transfer rules apply.',
    '- While you owned it, there was no change between personal and income use. Neither you nor a co-owner claimed depreciation (CCA) on it.',
    '- There was no foreclosure or repossession. You are reporting the entire sale this year without a reserve or deferral.',
    '- If you owned the property on February 22, 1994, neither you nor your spouse or common-law partner made a capital gains election for it on Form T664 or T664(Seniors).',
  ].join('\n'),
  home: [
    'For a home or cottage, also confirm these points.',
    '- You or your family used it mainly as a home or vacation home. It was never mainly a rental or business property.',
    `- If you owned the land before 2024 and the home was built or placed on it later, you owned the finished home for at least ${days} consecutive days before the sale.`,
    '- If you earned income from it, that use was minor and you made no structural changes for it. With no CCA claim, this minor use does not count as a change of use or a sale of rental or business property.',
  ].join('\n'),
  personalLand: 'For personal land, confirm it was mainly for personal use and never rented or used for business. Include land sold with a home in the home sale only.',
  investmentLand: [
    'For investment land, confirm it was never rented or used for business or personal enjoyment.',
    '- If you sold at a loss, check both events below. If both happened, answer no to the sale conditions unless you confirmed an exception in Guide T4037.',
    `  1. You or an affiliated person bought or had the right to buy the same or identical property from ${windowDays} calendar days before through ${windowDays} calendar days after the sale.`,
    `  2. You or an affiliated person still owned it or had the right to buy it ${windowDays} days after the sale.`,
    '- Affiliated persons include your spouse or common-law partner and a company you control.',
  ].join('\n'),
  earlierPartners: 'For years before 1993, count only married spouses as partners. Count same-sex common-law partners from 2001, and for 1998 to 2000 if you made the election for those years.',
  held365Days: `Did you own the home for at least ${days} consecutive days before selling it? If unsure, check the dates before answering.`,
  lifeEvents: [
    'Was the sale because of, or in anticipation of, any of these events? Select every box that applies. Leave the list empty if none apply or you are unsure.',
    '1. The death of the owner or a related person.',
    '2. A related person joined your household or you joined theirs, including a birth or adoption.',
    `3. Your marriage or common-law relationship broke down and you lived apart from your partner for at least ${v.homeSeparationDays.multiplier} days before the sale.`,
    '4. Your safety or a related person’s safety was threatened.',
    '5. You or a related person had a serious disability or illness.',
    `6. You or your spouse or common-law partner made an eligible move, generally for work, business or full-time post-secondary studies. Your new home was at least ${v.homeRelocationKm.multiplier} kilometres closer to the new work location or school.`,
    '7. You or your spouse or common-law partner lost a job involuntarily.',
    '8. You became insolvent.',
    '9. Your property was destroyed or expropriated.',
    'An exception does not turn a business sale into a capital gain.',
  ].join('\n'),
  designatedYears: [
    'Which years do you choose to designate this home as your principal residence? Select none if you are not claiming the exemption.',
    '- For each year, you must have owned the home. You, your current or former spouse or common-law partner, or your child must have lived there, even briefly.',
    '- Choose only one home per year. Do not add the extra year yourself. If unsure, check Guide T4037 before choosing.',
  ].join('\n'),
  designationConfirmed: [
    'Can you confirm all of the following for the years you chose? Answer no if unsure.',
    '- You owned the home and met the rule about who lived there in each year you chose.',
    '- You acquired the property on a day other than December 31.',
    `- If the sale included land, all of it served the home and the entire lot was no more than ${v.residenceLandHectares.multiplier} hectare.`,
    '- Neither you nor anyone below designated a different home for the same year.',
    '- Count anyone who was your spouse or common-law partner all year, unless you lived apart all year under a court order or written separation agreement.',
    `- Count your children who were under ${age} all year and did not have a spouse or common-law partner at any time that year.`,
    '- If you met that same age and relationship test, count your parents. Also count brothers and sisters who met the test.',
  ].join('\n'),
};

export function saleConditions(type: 'home' | 'personalLand' | 'investmentLand') {
  return [HOME_SALE_QUESTIONS.meetsConditions, HOME_SALE_QUESTIONS[type]].join('\n');
}

export function designationConditions(years: readonly number[]) {
  const { designationConfirmed, earlierPartners } = HOME_SALE_QUESTIONS;
  return years.some(y => y < Number(v.residencePartnerYear.multiplier)) ? designationConfirmed + '\n' + earlierPartners : designationConfirmed;
}
