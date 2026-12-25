// T2222 E (25), pages 1–6. Show the help with the field it explains.
import federal from '../../../data/2025/federal.json';
import { formatDollars, parseDollars } from '../../money';

const v = federal.values;
const months = v.northernMonths.multiplier;
const km = v.northernSiteKm.multiplier;
const population = Number(v.northernPopulation.multiplier).toLocaleString('en-CA');
const standard = formatDollars(parseDollars(v.northernStandard.amount));

export const NORTHERN_QUESTIONS = {
  qualifies: [
    `Have you already lived in one or more prescribed zones for at least ${months} months in a row, including time in 2025?`,
    '- Check your location at https://www.canada.ca/taxes-northern-residents under “Places located in prescribed zones”. Choose Zone A for northern or Zone B for intermediate.',
    '- You must have lived there on a permanent basis. The period can begin or end in 2025. A direct move between prescribed zones does not break it.',
    '- If your main home was in a zone, temporary absences usually count as time there. Check page 5 of Form T2222 if you were away.',
    `- If your main home was outside the zones, you may still qualify for basic days at a special work site in a zone where you lived for at least ${months} months in a row. If you went home between shifts, ask the CRA whether you qualify and which days count. Until you know, answer no.`,
    '- Answer no if you are unsure or have not yet qualified. Check with the CRA. You can still get an estimate without the claim.',
  ].join('\n'),
  days: [
    'How many basic days and additional days do you claim in each zone?',
    `- Basic days are the days in 2025 that you lived in the zone as part of your qualifying period. Count each day once, up to ${v.northernYearDays.multiplier} across both zones.`,
    '- Additional days are basic days when you also maintained and lived in a self-contained home there, such as a house, apartment or mobile home, and nobody else claims basic days for that home. A bunkhouse or hotel room does not count. If this is true for all your basic days, enter the same number for both.',
    '- For days when your main home was outside the zones and you lived at a special work site, enter zero additional days.',
    '- People who share a home can each claim basic days. If more than one of you does, nobody can claim additional days there for the same dates. In a couple, one of you can claim both if the other claims no basic days.',
    '- Enter zero for none. You can claim travel without claiming days.',
  ].join('\n'),
  additionalEligible: [
    'Do all three statements apply to every additional day? Answer no if unsure.',
    '- I maintained and lived in a self-contained home in the zone and counted that day as a basic day.',
    '- My main home was in the zone on that day.',
    '- Nobody else claims the basic amount for that home for that day.',
    'A home generally has a kitchen, bathroom, sleeping space and private access. An employer can pay all the costs. A bunkhouse, dormitory, hotel room or room in a boarding house does not count.',
  ].join('\n'),
  board: [
    'How much of the board and lodging in T4 box 31 and T4A box 124 reduces your claim in each zone?',
    '- This reduction applies only while your main home was outside the zones and you lived at a special work site in one. Enter 0.00 for time when your main home was in a zone.',
    `- Include only non-taxable benefits for special work sites less than ${km} km from the nearest point on the boundary of any population centre with at least ${population} people.`,
    `- Leave out sites ${km} km or more away. Enter 0.00 for a zone with no reduction. If unsure, check with your employer or the CRA before claiming days.`,
  ].join('\n'),
  person: [
    'Whose travel are you claiming? Make one entry per person, without names. Put all their trips together.',
    '- Leave this empty if nobody took a trip. A travel benefit on its own does not give you a claim.',
    '- Choose yourself, your spouse or common-law partner, a child or another eligible person. Family members must have lived with you at the time of their trips.',
    `- Choose child for your child or your partner’s child if they were under ${v.northernChildAge.multiplier} at the time of travel.`,
    '- For a parent or grandparent of yours or your partner’s, choose another person only if they depended entirely on you, your partner or both for support.',
    '- Also use that choice for someone related to you who depended entirely on you, your partner or both because of a physical or mental infirmity.',
    '- If unsure, leave the person out and check with the CRA.',
  ].join('\n'),
  method: [
    'Will you use the standard amount or taxable travel benefits for this person’s trips? Check with everyone claiming their travel. If unsure, leave the trips out for now.',
    `- The ${standard} standard amount covers all their 2025 trips together. Enter how much of it others allocated. Enter 0.00 for none. Did anyone else use a taxable travel benefit for this person?`,
    '- If anyone uses a benefit for this person, nobody can use their standard amount that year.',
    `- How many non-medical trips for this person are others claiming? Everyone together can claim up to ${v.northernOtherTrips.multiplier} in 2025. Medical trips have no count limit.`,
  ].join('\n'),
  trip: [
    'For each trip, choose the zone where you lived when it began. Was the trip for medical reasons?',
    `- Enter the share of the standard amount or the taxable benefit for that trip in column 3. Check who else is claiming travel before you allocate it. For one trip you can enter the whole ${standard} if nobody else uses it.`,
    '- In column 4 include the value of travel assistance from your employer and expenses you paid. Include costs your employer paid directly.',
    '- Include air, train and bus fares, vehicle costs, meals, hotels, motels, camping and incidentals such as taxis and tolls.',
    "- Enter a person's own costs, such as their meals or ticket, under that person. Do not split shared costs, such as fuel or a hotel room, between travellers. Enter each one once, under the person who paid or their spouse or common-law partner. If a patient needed an attendant, follow the attendant instructions instead.",
    '- For meals and vehicle costs use actual costs with receipts or work out the simplified amounts first using 2025 CRA rates at https://www.canada.ca/taxes-travel-costs. Keep a record of kilometres driven. Use the rate for the province or territory where the trip began.',
    '- In column 5 use the lowest return airfare from the airport closest to your home to its nearest designated city, even if you travelled elsewhere or did not fly.',
    '- Use the CRA tables or the regular commercial fare available on the departure date. Include sales and airport taxes. Exclude special discounts, cancellation insurance, meals and baggage charges.',
    '- For help see https://www.canada.ca/lowest-return-airfare and notes 2 and 3 on Form T2222. Leave out a trip until you can confirm the amounts.',
  ].join('\n'),
  attendant: [
    'If the patient needed an attendant, count the attendant’s travel and any employer assistance as part of the patient’s trip.',
    '- If you or an eligible family member attended, add the attendant’s lowest return airfare in column 5. Include the attendant’s other travel costs in column 4 without airfare.',
    '- For any other attendant, include all their travel costs including airfare in column 4. Add nothing for them in column 5.',
    '- If unsure, check note 4 on Form T2222 before including the trip.',
  ].join('\n'),
  travelEligible: [
    'Can you confirm all these points for every trip? Answer no if unsure.',
    '- Either I or an eligible family member took the trip. The trip began in a prescribed zone in 2025 during my qualifying period.',
    '- Neither I nor any eligible family member received or was entitled to tax-free help for the trip. This includes tax-free allowances and reimbursements.',
    '- Nobody else is claiming the same trip for that traveller.',
    '- I checked for other claims for each traveller. I followed the travel cost and airfare rules and, if needed, the attendant rules.',
  ].join('\n'),
  benefitsEligible: [
    'Can you confirm these points for the benefits you use? Answer no if unsure.',
    '- I was an employee and dealt at arm’s length with my employer. I had to include the travel benefit from employment in a prescribed zone in my 2025 income.',
    '- I used only T4 box 32 or the travel part of T4A box 028. T4 box 32 includes medical travel in box 33. T4A box 028 includes medical travel in box 116.',
    '- If I used a medical travel benefit, I used it only for a medical trip for me or an eligible family member to get services unavailable where we lived.',
    '- I assigned each benefit to its trip. If a benefit was for no particular trip, I split it reasonably among the trips claimed.',
    '- If a trip ended in 2026, I used only benefits included in 2025 income. I left out any reimbursement I received in 2026 for a trip that ended in 2025.',
  ].join('\n'),
  noMedicalOverlap: 'Can you confirm that nobody, including you, is claiming these medical trip costs as medical expenses on a return? Answer no if unsure.',
};
