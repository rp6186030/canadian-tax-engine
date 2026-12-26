// Ask only the corresponding property and designation questions. Sources in docs/home-sale-2025.md.
import federal from '../../../data/2025/federal.json';

const v = federal.values;
const days = v.homeHoldingDays.multiplier;
const age = v.residenceFamilyAge.multiplier;

export const HOME_SALE_QUESTIONS = {
  type: [
    'What did you sell in 2025? Enter each sale once.',
    '- Choose home for a house, condo, cottage or other home used mainly for personal enjoyment.',
    '- Choose personal land for vacant land used mainly by you or your family for enjoyment.',
    '- Choose investment land for vacant land held as a capital investment, even if you sold it at a loss.',
    '- For other sales or if unsure, answer yes to the question about other dispositions. Include a house held only as an investment.',
  ].join('\n'),
  yearAcquired: 'In what year did you acquire the property? If you built a home on land you already owned, use the year you acquired the land.',
  proceeds: 'What was the sale price before expenses? Enter only your share of every amount in Canadian dollars, even if you owned the property with someone else.',
  adjustedCostBase: 'What was your adjusted cost base? Usually this is the purchase price plus buying costs and capital improvements. Leave out maintenance and repairs.',
  outlaysAndExpenses: 'What did you spend to sell the property? Include selling commissions and legal fees. Enter 0.00 if you had no selling costs.',
  meetsConditions: [
    'Do all these statements apply to this sale? Answer no if unsure about any of them or the amounts.',
    '- You owned the Canadian property directly, alone or with others. You were a Canadian tax resident the whole time you owned it.',
    '- You sold your entire interest at fair market value in 2025. You did not buy for resale at a profit as a business or sell as part of a business.',
    '- This was not a farm, a trust or partnership holding, a gift, an inheritance or a transfer between spouses or common-law partners. If you sold to family, you confirmed the market value and that no special transfer rules apply.',
    '- There was no change of use, depreciation claim (CCA), foreclosure, repossession, reserve or deferral.',
    '- Neither you nor your spouse or common-law partner made a 1994 capital gains election for it on Form T664 or T664(Seniors).',
  ].join('\n'),
  home: [
    'For a home or cottage, also check the following. Answer no to the sale conditions if unsure.',
    '- You or your family used it mainly as a home or vacation home. It was never mainly a rental or business property.',
    '- If you earned income from it, that use was minor and you made no structural changes for it. You claimed no CCA on the property.',
  ].join('\n'),
  personalLand: 'For personal land, confirm it was mainly for personal use, never for rent or business, and was not part of a home you are designating. Answer no to the sale conditions if unsure.',
  investmentLand: [
    'For investment land, confirm it was never rental, business or personal-use property. Answer no to the sale conditions if unsure.',
    '- If you sold at a loss, check for a superficial loss. Did you or an affiliated person, such as your spouse or a company you control, buy or have the right to buy the same or identical property from 30 days before through 30 days after the sale?',
    '- If so, did you or an affiliated person still own it or have the right to buy it 30 days after the sale? If both happened, answer no unless you confirmed an exception in Guide T4037.',
  ].join('\n'),
  held365Days: `Did you own the home for at least ${days} consecutive days before selling it? If unsure, check the dates before answering.`,
  lifeEvents: [
    'Was the sale because of, or in anticipation of, any of these events? Select every box that applies. Leave the list empty if none apply or you are unsure.',
    '1. The sale was related to the death or expected death of the owner or a related person.',
    '2. A related person joined your household or you joined theirs, including a birth or adoption.',
    `3. Your marriage or common-law relationship broke down and you lived apart from your partner for at least ${v.homeSeparationDays.multiplier} days before the sale.`,
    '4. Your safety or a related person’s safety was threatened.',
    '5. You or a related person had a serious disability or illness.',
    `6. You or your spouse or common-law partner made an eligible move for work, business or full-time post-secondary studies. Your new home was at least ${v.homeRelocationKm.multiplier} kilometres closer to the new work location or school.`,
    '7. You or your spouse or common-law partner lost a job involuntarily.',
    '8. You became insolvent.',
    '9. Your property was destroyed or expropriated.',
    'An exception does not turn a business sale into a capital gain.',
  ].join('\n'),
  designatedYears: [
    'Which years do you choose to designate this home as your principal residence? Select none if you are not claiming the exemption.',
    '- Count only years you owned it and you, your current or former spouse or common-law partner, or your child lived there, even briefly.',
    '- Choose only one home per year. Do not add the extra year yourself. If unsure, check Guide T4037 before choosing.',
  ].join('\n'),
  designationConfirmed: [
    'Can you confirm all of the following for the years you chose? Answer no if unsure.',
    `- You met the ownership and occupancy rules. You did not acquire the property on December 31. If the sale included land, all of it served the home and the entire lot was no more than ${v.residenceLandHectares.multiplier} hectare.`,
    '- Neither you nor anyone below designated a different home for the same year.',
    '- Count your spouse or common-law partner throughout the year, unless you lived apart all year under a court order or written separation agreement.',
    '- Before 1993, count only married spouses. Count same-sex common-law partners from 2001, and for 1998 to 2000 if you made the election for those years.',
    `- Count children who were under ${age} and neither married nor in a common-law relationship throughout the year.`,
    `- If you were under ${age} and neither married nor in a common-law relationship throughout the year, also count your parents and siblings. Count only siblings who met that same age and relationship test.`,
  ].join('\n'),
};
