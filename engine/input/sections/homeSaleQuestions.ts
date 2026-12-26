// Ask only the corresponding property and designation questions. Sources in docs/home-sale-2025.md.
import federal from '../../../data/2025/federal.json';

const v = federal.values;
const days = v.homeHoldingDays.multiplier;
const windowDays = v.propertyLossWindowDays.multiplier;
const age = v.residenceFamilyAge.multiplier;

function commonConditions(transfer: boolean) {
  return [
    'Can you confirm these points for this sale? Answer no if a point is false or you are unsure about a point or amount.',
    '- The property was in Canada. You owned it directly, alone or with others. You were a Canadian tax resident the whole time you owned it.',
    '- You sold your entire interest at fair market value in 2025. You did not buy it for quick resale or sell it as a business.',
    '- This was not farm property or property held through a trust or partnership.',
    transfer ? '- Apart from this one transfer, neither of you received any part of the home as a gift, an inheritance or a transfer from a partner.'
      : '- You did not inherit any part of the property or receive any part of it as a gift or a transfer from a current or former spouse or common-law partner.',
    '- You did not transfer any part of it to a current or former spouse or common-law partner. For a sale to other family, you confirmed the market value and that no special transfer rules apply.',
    '- While you owned it, there was no change between personal and income use. Neither you nor a co-owner claimed depreciation (CCA) on it.',
    '- There was no foreclosure or repossession. You are reporting the entire sale this year without a reserve or deferral.',
    transfer ? '- If either of you owned it on February 22, 1994, nobody made a capital gains election for it on Form T664 or T664(Seniors).'
      : '- If you owned the property on February 22, 1994, neither you nor your spouse or common-law partner made a capital gains election for it on Form T664 or T664(Seniors).',
  ].join('\n');
}

const family = [
  `- If the sale included land, all of it served the home and the entire lot was no more than ${v.residenceLandHectares.multiplier} hectare.`,
  '- Neither you nor anyone below designated a different home for the same year.',
  '- Count anyone who was your spouse or common-law partner all year, unless you lived apart all year under a court order or written separation agreement.',
  `- Count your children who were under ${age} all year and did not have a spouse or common-law partner at any time that year.`,
  '- If you met that same age and relationship test, count your parents. Also count brothers and sisters who met the test.',
];

export const HOME_SALE_QUESTIONS = {
  type: [
    'What did you sell in 2025? Enter each sale once.',
    '- Choose home for a house, condo, cottage or other home used mainly for personal enjoyment.',
    '- If you received all or part of a home from a current, former or deceased spouse or common-law partner, use the partner transfer questions for that home. Enter the sale only once.',
    '- Choose personal land for vacant land used mainly by you or your family for enjoyment.',
    '- Choose investment land for vacant land you held for growth in value, even if you sold it at a loss.',
    '- Enter farm land under farm land sales, even if you rented it out. Enter other property used only to earn rent under rental sales. For other sales, including an investment house you never rented, or if unsure, leave the sale out here and answer yes to the capital gains question about other property.',
  ].join('\n'),
  yearAcquired: 'In what year did you become the owner of the property? If you built a home on land you already owned, use the year you became the owner of the land. If you agreed to buy a home before it was built, use the year ownership passed to you, not the year you signed the agreement.',
  proceeds: 'What was the sale price before expenses? Enter only your share of every amount in Canadian dollars, even if you owned the property with someone else.',
  adjustedCostBase: 'What was your adjusted cost base? Usually this is the purchase price plus buying costs and capital improvements. Leave out maintenance and repairs.',
  outlaysAndExpenses: 'What did you spend to sell the property? Include selling commissions and legal fees. Leave out any selling costs you claim as moving expenses on line 21900, because you can count each cost only once. Enter 0.00 if you have none to enter.',
  meetsConditions: commonConditions(false),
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
    ...family,
  ].join('\n'),
};

export function saleConditions(type: 'home' | 'personalLand' | 'investmentLand') {
  return [HOME_SALE_QUESTIONS.meetsConditions, HOME_SALE_QUESTIONS[type]].join('\n');
}

export function designationConditions(years: readonly number[]) {
  const { designationConfirmed, earlierPartners } = HOME_SALE_QUESTIONS;
  return years.some(y => y < Number(v.residencePartnerYear.multiplier)) ? designationConfirmed + '\n' + earlierPartners : designationConfirmed;
}

// Use these prompts instead of the ordinary ownership questions for this home.
// Folio S1-F3-C2 2.69–2.72, S6-F4-C1 1.2–1.5 and T4037. See docs/home-from-spouse-2025.md.
export function homeTransferQuestions(kind: 'death' | 'living', years: readonly number[]) {
  const death = kind === 'death';
  const q = HOME_SALE_QUESTIONS;
  return {
    kind: 'Did you receive the home or a share of it when your partner died, or while they were alive? Include a former spouse or common-law partner who transferred it during their lifetime. If unsure, check the transfer records.',
    joint: 'Did you buy the home together and keep your share until the transfer? Answer no if your partner owned it alone until this transfer, even if the transfer gave you only part of it. If you already had a share that you did not buy together, or if you are unsure, answer no to the transfer conditions.',
    yearAcquired: 'What year did your partner buy it, alone or with you? Use the year ownership passed to them. For a home built on land they already owned, use the year they acquired the land.',
    yearTransferred: death ? 'What year did your partner die? If it was 2025, also answer yes to the change in marital status.'
      : 'What year did your partner transfer their share to you? If unsure, check the transfer records.',
    rolloverConfirmed: [
      'Can you confirm these transfer conditions? Answer no if unsure.',
      death ? `- The share passed directly to you because your spouse or common-law partner died, whether through a will, by law or because both names were on the title. It became yours unconditionally within ${v.homeRolloverMonths.multiplier} months of death or within an extension the CRA allowed.`
        : '- You received the share directly from a current or former spouse or common-law partner.',
      death ? '- Your partner’s tax cost passed to you as usual. The person who handled the estate did not opt out. If unsure, ask them. You do not need the cost amount if this is the only home you designate and you cover all years or all but one.'
        : '- Your partner’s tax cost carried over to you under the spousal rollover rule (subsection 73(1)). They did not opt out. Check their return or ask them if unsure.',
      '- You were a Canadian tax resident from the original purchase through the sale. Your partner was one from the purchase through the transfer.',
      '- The original purchase was on a day other than December 31.',
      '- If you already owned a share, you bought together and the same principal residence years apply to both shares.',
      '- Your partner held the home for personal use. During their ownership there was no change of use, structural change for earning income or depreciation claim. Any income use was minor.',
    ].join('\n'),
    meetsConditions: [commonConditions(true), q.home].join('\n'),
    held365Days: q.held365Days + ' Count from the original purchase if you bought together. Otherwise count from the death or transfer.',
    lifeEvents: q.lifeEvents,
    principalYears: [
      death ? 'Before the year of death, which years could your partner have designated this home as their principal residence? Include all those years, even if they never filed a designation.'
        : 'Before the transfer year, which years did your partner designate this home as their principal residence? Check their Form T2091(IND). Do not assume they designated every year they lived there.',
      '- Count years when your partner owned it and someone here lived there, even briefly: your partner, you as their spouse or common-law partner, another current or former spouse or common-law partner of theirs, or their child.',
      '- Leave out years when your partner designated another home. Also leave out years when you designated another home while you were their spouse or common-law partner all year, unless you lived apart all year under a court order or written separation agreement. Select none if no years qualify. If unsure, check the records before continuing.',
      ...death ? [] : ['- If your partner never completed that form, do not select none for that reason alone. For a transfer before 2016, they may not have had to file it. For a later transfer, ask the CRA whether they can still make a late designation. Check before continuing.'],
    ].join('\n'),
    designatedYears: [
      'From the year of death or transfer through 2025, which years do you designate this home as your principal residence?',
      '- Choose years when you, your current or former spouse or common-law partner, or your child lived there, even briefly.',
      death ? '- Include the year of death here if your partner could have designated it, even if you moved in later.'
        : '- Include the transfer year here if your partner designated it. Count that year only once.',
      '- Do not add the extra year yourself. Select none if no years apply. If unsure, check Guide T4037.',
    ].join('\n'),
    designationConfirmed: [
      'Can you confirm the years in both lists? Answer no if unsure.',
      '- Each year meets the rules above.',
      `- If the sale included land, all of it served the home and the entire lot was no more than ${v.residenceLandHectares.multiplier} hectare.`,
      '- From the year of death or transfer on, neither you nor your family designated a different home for the same year. If you bought this home together, this also applies to your earlier years.',
      '- For the years before the death or transfer, neither your partner nor their family designated a different home for the same year. You count as their family only for years when you were their spouse or common-law partner all year. If they owned this home alone, a home you designated before then does not matter.',
      '- For each person, family means anyone who was their spouse or common-law partner all year, unless they lived apart all year under a court order or written separation agreement.',
      `- It also includes their children who were under ${age} all year and did not have a spouse or common-law partner at any time that year.`,
      '- If the person met that same age and relationship test, count their parents. Also count brothers and sisters who met the test.',
      ...years.some(y => y < Number(v.residencePartnerYear.multiplier)) ? [q.earlierPartners] : [],
    ].join('\n'),
    proceeds: 'What was the sale price before expenses for everything you sold? Include the share you received and any share you already owned. If someone else still owned part of the home, enter only your share of this and every other amount. Enter all amounts in Canadian dollars.',
    outlaysAndExpenses: q.outlaysAndExpenses + ' Include the costs for both shares if you sold both.',
    adjustedCostBase: 'What was the adjusted cost base of any share you already owned, plus capital improvements you paid for after the transfer? Include your original buying costs. Leave out repairs and the share you received. Enter 0.00 if none.',
    carriedCost: 'What was your partner’s adjusted cost base for the share you received? Include their purchase cost, buying costs and capital improvements. Leave out repairs. Do not use the value at death or separation. If unsure, check their records.',
    ...!death && { gainIsMine: [
      'Have you confirmed that the entire remaining gain belongs on your return? Answer no if unsure.',
      '- If you were still married or common-law when you sold, your partner may have to report the gain on the share they transferred.',
      '- If you were separated but still married, you may need a joint signed election. Check Guide T4037 or ask the CRA before answering.',
      '- If you were already divorced or no longer common-law partners when you sold, or your partner had died, the gain usually stays with you.',
    ].join('\n') },
  };
}
