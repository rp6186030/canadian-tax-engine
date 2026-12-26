import { expect, test } from 'vitest';
import { designationConditions, HOME_SALE_QUESTIONS as q, homeTransferQuestions, saleConditions } from '../../engine/input/sections/homeSaleQuestions';

test('T4037 definitions, chapter 2 lines 5 and 9, folio 2.29 and T2091 Section 1 note 1', () => {
  expect(q.type).toBe(`What did you sell in 2025? Enter each sale once.
- Choose home for a house, condo, cottage or other home used mainly for personal enjoyment.
- If you received all or part of a home from a current, former or deceased spouse or common-law partner, use the partner transfer questions for that home. Enter the sale only once.
- Choose personal land for vacant land used mainly by you or your family for enjoyment.
- Choose investment land for vacant land you held for growth in value, even if you sold it at a loss.
- Enter farm land under farm land sales, even if you rented it out. Enter other property used only to earn rent under rental sales. For other sales, including an investment house you never rented, or if unsure, leave the sale out here and answer yes to the capital gains question about other property.`);
  expect(q.yearAcquired).toBe('In what year did you become the owner of the property? If you built a home on land you already owned, use the year you became the owner of the land. If you agreed to buy a home before it was built, use the year ownership passed to you, not the year you signed the agreement.');
  expect(q.proceeds).toBe('What was the sale price before expenses? Enter only your share of every amount in Canadian dollars, even if you owned the property with someone else.');
  expect(q.adjustedCostBase).toBe('What was your adjusted cost base? Usually this is the purchase price plus buying costs and capital improvements. Leave out maintenance and repairs.');
  expect(q.outlaysAndExpenses).toBe('What did you spend to sell the property? Include selling commissions and legal fees. Leave out any selling costs you claim as moving expenses on line 21900, because you can count each cost only once. Enter 0.00 if you have none to enter.');
});

test('common limits, T4037 chapter 6 incidental use and chapter 5 superficial loss only where relevant', () => {
  const common = `Can you confirm these points for this sale? Answer no if a point is false or you are unsure about a point or amount.
- The property was in Canada. You owned it directly, alone or with others. You were a Canadian tax resident the whole time you owned it.
- You sold your entire interest at fair market value in 2025. You did not buy it for quick resale or sell it as a business.
- This was not farm property or property held through a trust or partnership.
- You did not inherit any part of the property or receive any part of it as a gift or a transfer from a current or former spouse or common-law partner.
- You did not transfer any part of it to a current or former spouse or common-law partner. For a sale to other family, you confirmed the market value and that no special transfer rules apply.
- While you owned it, there was no change between personal and income use. Neither you nor a co-owner claimed depreciation (CCA) on it.
- There was no foreclosure or repossession. You are reporting the entire sale this year without a reserve or deferral.
- If you owned the property on February 22, 1994, neither you nor your spouse or common-law partner made a capital gains election for it on Form T664 or T664(Seniors).
`;
  expect(saleConditions('home')).toBe(common + `For a home or cottage, also confirm these points.
- You or your family used it mainly as a home or vacation home. It was never mainly a rental or business property.
- If you owned the land before 2024 and the home was built or placed on it later, you owned the finished home for at least 365 consecutive days before the sale.
- If you earned income from it, that use was minor and you made no structural changes for it. With no CCA claim, this minor use does not count as a change of use or a sale of rental or business property.`);
  expect(saleConditions('personalLand')).toBe(common + 'For personal land, confirm it was mainly for personal use and never rented or used for business. Include land sold with a home in the home sale only.');
  expect(saleConditions('investmentLand')).toBe(common + `For investment land, confirm it was never rented or used for business or personal enjoyment.
- If you sold at a loss, check both events below. If both happened, answer no to the sale conditions unless you confirmed an exception in Guide T4037.
  1. You or an affiliated person bought or had the right to buy the same or identical property from 30 calendar days before through 30 calendar days after the sale.
  2. You or an affiliated person still owned it or had the right to buy it 30 days after the sale.
- Affiliated persons include your spouse or common-law partner and a company you control.`);
});

test('Schedule 3 pages 1–2, including all nine boxes and sales in anticipation of a life event', () => {
  expect(q.held365Days).toBe('Did you own the home for at least 365 consecutive days before selling it? If unsure, check the dates before answering.');
  expect(q.lifeEvents).toBe(`Was the sale because of, or in anticipation of, any of these events? Select every box that applies. Leave the list empty if none apply or you are unsure.
1. The death of the owner or a related person.
2. A related person joined your household or you joined theirs, including a birth or adoption.
3. Your marriage or common-law relationship broke down and you lived apart from your partner for at least 90 days before the sale.
4. Your safety or a related person’s safety was threatened.
5. You or a related person had a serious disability or illness.
6. You or your spouse or common-law partner made an eligible move, generally for work, business or full-time post-secondary studies. Your new home was at least 40 kilometres closer to the new work location or school.
7. You or your spouse or common-law partner lost a job involuntarily.
8. You became insolvent.
9. Your property was destroyed or expropriated.
An exception does not turn a business sale into a capital gain.`);
});

test('T2091 pp1–2 and T4037 chapter 6 separate occupancy from the family restriction', () => {
  expect(q.designatedYears).toBe(`Which years do you choose to designate this home as your principal residence? Select none if you are not claiming the exemption.
- For each year, you must have owned the home. You, your current or former spouse or common-law partner, or your child must have lived there, even briefly.
- Choose only one home per year. Do not add the extra year yourself. If unsure, check Guide T4037 before choosing.`);
  const current = `Can you confirm all of the following for the years you chose? Answer no if unsure.
- You owned the home and met the rule about who lived there in each year you chose.
- You acquired the property on a day other than December 31.
- If the sale included land, all of it served the home and the entire lot was no more than 0.5 hectare.
- Neither you nor anyone below designated a different home for the same year.
- Count anyone who was your spouse or common-law partner all year, unless you lived apart all year under a court order or written separation agreement.
- Count your children who were under 18 all year and did not have a spouse or common-law partner at any time that year.
- If you met that same age and relationship test, count your parents. Also count brothers and sisters who met the test.`;
  expect(designationConditions([2001, 2025])).toBe(current);
  expect(designationConditions([2001, 2000])).toBe(current + '\nFor years before 1993, count only married spouses as partners. Count same-sex common-law partners from 2001, and for 1998 to 2000 if you made the election for those years.');
});

test('folio 2.69–2.72 and S6-F4-C1 1.2–1.5 use different proof for death and a living transfer', () => {
  const death = homeTransferQuestions('death', [2001, 2025]);
  const living = homeTransferQuestions('living', [2000, 2025]);
  const shared = `
- You were a Canadian tax resident from the original purchase through the sale. Your partner was one from the purchase through the transfer.
- The original purchase was on a day other than December 31.
- If you already owned a share, you bought together and the same principal residence years apply to both shares.
- Your partner held the home for personal use. During their ownership there was no change of use, structural change for earning income or depreciation claim. Any income use was minor.`;
  const earlier = `
- Count years when your partner owned it and someone here lived there, even briefly: your partner, you as their spouse or common-law partner, another current or former spouse or common-law partner of theirs, or their child.
- Leave out years when your partner designated another home. Also leave out years when you designated another home while you were their spouse or common-law partner all year, unless you lived apart all year under a court order or written separation agreement. Select none if no years qualify. If unsure, check the records before continuing.`;
  const later = `From the year of death or transfer through 2025, which years do you designate this home as your principal residence?
- Choose years when you, your current or former spouse or common-law partner, or your child lived there, even briefly.
`;
  const extra = '\n- Do not add the extra year yourself. Select none if no years apply. If unsure, check Guide T4037.';
  const family = `Can you confirm the years in both lists? Answer no if unsure.
- Each year meets the rules above.
- If the sale included land, all of it served the home and the entire lot was no more than 0.5 hectare.
- From the year of death or transfer on, neither you nor your family designated a different home for the same year. If you bought this home together, this also applies to your earlier years.
- For the years before the death or transfer, neither your partner nor their family designated a different home for the same year. You count as their family only for years when you were their spouse or common-law partner all year. If they owned this home alone, a home you designated before then does not matter.
- For each person, family means anyone who was their spouse or common-law partner all year, unless they lived apart all year under a court order or written separation agreement.
- It also includes their children who were under 18 all year and did not have a spouse or common-law partner at any time that year.
- If the person met that same age and relationship test, count their parents. Also count brothers and sisters who met the test.`;
  expect(death.yearTransferred).toBe('What year did your partner die? If it was 2025, also answer yes to the change in marital status.');
  expect(death.rolloverConfirmed).toBe(`Can you confirm these transfer conditions? Answer no if unsure.
- The share passed directly to you because your spouse or common-law partner died, whether through a will, by law or because both names were on the title. It became yours unconditionally within 36 months of death or within an extension the CRA allowed.
- Your partner’s tax cost passed to you as usual. The person who handled the estate did not opt out. If unsure, ask them. You do not need the cost amount if this is the only home you designate and you cover all years or all but one.` + shared);
  expect(death.principalYears).toBe('Before the year of death, which years could your partner have designated this home as their principal residence? Include all those years, even if they never filed a designation.' + earlier);
  expect(death.designatedYears).toBe(later + '- Include the year of death here if your partner could have designated it, even if you moved in later.' + extra);
  expect(death.designationConfirmed).toBe(family);
  expect(death).not.toHaveProperty('gainIsMine');
  expect(living.yearTransferred).toBe('What year did your partner transfer their share to you? If unsure, check the transfer records.');
  expect(living.rolloverConfirmed).toBe(`Can you confirm these transfer conditions? Answer no if unsure.
- You received the share directly from a current or former spouse or common-law partner.
- Your partner’s tax cost carried over to you under the spousal rollover rule (subsection 73(1)). They did not opt out. Check their return or ask them if unsure.` + shared);
  expect(living.principalYears).toBe('Before the transfer year, which years did your partner designate this home as their principal residence? Check their Form T2091(IND). Do not assume they designated every year they lived there.' + earlier +
    '\n- If your partner never completed that form, do not select none for that reason alone. For a transfer before 2016, they may not have had to file it. For a later transfer, ask the CRA whether they can still make a late designation. Check before continuing.');
  expect(living.designatedYears).toBe(later + '- Include the transfer year here if your partner designated it. Count that year only once.' + extra);
  expect(living.designationConfirmed).toBe(family + '\nFor years before 1993, count only married spouses as partners. Count same-sex common-law partners from 2001, and for 1998 to 2000 if you made the election for those years.');
  expect(living.gainIsMine).toBe(`Have you confirmed that the entire remaining gain belongs on your return? Answer no if unsure.
- If you were still married or common-law when you sold, your partner may have to report the gain on the share they transferred.
- If you were separated but still married, you may need a joint signed election. Check Guide T4037 or ask the CRA before answering.
- If you were already divorced or no longer common-law partners when you sold, or your partner had died, the gain usually stays with you.`);
});

test.each(['death', 'living'] as const)('T2091 9955, 9954, 9, 10 and Schedule 3 holding period for %s', kind => {
  const p = homeTransferQuestions(kind, []);
  expect(p.kind).toBe('Did you receive the home or a share of it when your partner died, or while they were alive? Include a former spouse or common-law partner who transferred it during their lifetime. If unsure, check the transfer records.');
  expect(p.joint).toBe('Did you buy the home together and keep your share until the transfer? Answer no if your partner owned it alone until this transfer, even if the transfer gave you only part of it. If you already had a share that you did not buy together, or if you are unsure, answer no to the transfer conditions.');
  expect(p.yearAcquired).toBe('What year did your partner buy it, alone or with you? Use the year ownership passed to them. For a home built on land they already owned, use the year they acquired the land.');
  expect(p.meetsConditions).toBe(`Can you confirm these points for this sale? Answer no if a point is false or you are unsure about a point or amount.
- The property was in Canada. You owned it directly, alone or with others. You were a Canadian tax resident the whole time you owned it.
- You sold your entire interest at fair market value in 2025. You did not buy it for quick resale or sell it as a business.
- This was not farm property or property held through a trust or partnership.
- Apart from this one transfer, neither of you received any part of the home as a gift, an inheritance or a transfer from a partner.
- You did not transfer any part of it to a current or former spouse or common-law partner. For a sale to other family, you confirmed the market value and that no special transfer rules apply.
- While you owned it, there was no change between personal and income use. Neither you nor a co-owner claimed depreciation (CCA) on it.
- There was no foreclosure or repossession. You are reporting the entire sale this year without a reserve or deferral.
- If either of you owned it on February 22, 1994, nobody made a capital gains election for it on Form T664 or T664(Seniors).
` + q.home);
  expect(p.held365Days).toBe('Did you own the home for at least 365 consecutive days before selling it? If unsure, check the dates before answering. Count from the original purchase if you bought together. Otherwise count from the death or transfer.');
  expect(p.lifeEvents).toBe(q.lifeEvents);
  expect(p.proceeds).toBe('What was the sale price before expenses for everything you sold? Include the share you received and any share you already owned. If someone else still owned part of the home, enter only your share of this and every other amount. Enter all amounts in Canadian dollars.');
  expect(p.outlaysAndExpenses).toBe(q.outlaysAndExpenses + ' Include the costs for both shares if you sold both.');
  expect(p.adjustedCostBase).toBe('What was the adjusted cost base of any share you already owned, plus capital improvements you paid for after the transfer? Include your original buying costs. Leave out repairs and the share you received. Enter 0.00 if none.');
  expect(p.carriedCost).toBe('What was your partner’s adjusted cost base for the share you received? Include their purchase cost, buying costs and capital improvements. Leave out repairs. Do not use the value at death or separation. If unsure, check their records.');
});
