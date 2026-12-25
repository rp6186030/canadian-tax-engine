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
    '- Temporary absences usually count as time there. Check page 5 of Form T2222 if you were away.',
    `- If your main home was outside the zones, you may still qualify for basic days at a special work site in a zone where you lived for at least ${months} months in a row.`,
    '- Answer no if you are unsure or have not yet qualified. Check with the CRA. You can still get an estimate without the claim.',
  ].join('\n'),
  days: [
    'How many basic days and additional days do you claim in each zone?',
    `- Count only qualifying days in 2025. Count each basic day once, up to ${v.northernYearDays.multiplier} across both zones.`,
    '- Enter zero for none. You can claim travel without claiming days. If unsure, check your dates before claiming.',
  ].join('\n'),
  additionalEligible: [
    'Do both statements apply to every additional day? Answer no if unsure.',
    '- I maintained and lived in a self-contained home in the zone and counted that day as a basic day.',
    '- Nobody else claims the basic amount for that home for that day.',
    'A home generally has a kitchen, bathroom, sleeping space and private access. An employer can pay all the costs. A bunkhouse, dormitory, hotel room or room in a boarding house does not count.',
  ].join('\n'),
  board: [
    'How much of the board and lodging in T4 box 31 and T4A box 124 reduces your claim in each zone?',
    `- Include only non-taxable benefits for special work sites less than ${km} km from the nearest point on the boundary of any population centre with at least ${population} people.`,
    `- Leave out sites ${km} km or more away. Enter 0.00 for a zone with no reduction. If unsure, check with your employer or the CRA before claiming days.`,
  ].join('\n'),
  person: [
    'Whose travel are you claiming? Make one entry per person, without names. Put all their trips together.',
    '- Choose yourself, your spouse or common-law partner, a child or another eligible person. Family members must have lived with you at the time of their trips.',
    `- A child must be yours or your partner’s and under ${v.northernChildAge.multiplier} at the time of travel.`,
    '- Choose another person for your parent or grandparent or your partner’s parent or grandparent who depended entirely on you, your partner or both for support.',
    '- Also use that choice for someone related to you who depended entirely on you, your partner or both because of a physical or mental infirmity.',
    '- If unsure, leave the person out and check with the CRA.',
  ].join('\n'),
  method: [
    'Which amount will you use for this person’s trips? Check with everyone claiming their travel. If unsure, leave the trips out for now.',
    `- The ${standard} standard amount is for all their 2025 trips together. Enter how much others allocated and whether anyone else used a taxable travel benefit for this person.`,
    '- If anyone uses a benefit for this person, nobody can use their standard amount that year.',
    `- How many non-medical trips for this person are others claiming? Everyone together can claim up to ${v.northernOtherTrips.multiplier} in 2025. Medical trips have no count limit.`,
  ].join('\n'),
  trip: [
    'For each trip, choose the zone where you lived when it began. Was the trip for medical reasons?',
    '- Enter the share of the standard amount or the taxable benefit for that trip in column 3.',
    '- In column 4 include travel assistance from your employer and expenses you paid. Count each cost once.',
    '- Include fares, vehicle costs, meals, hotels, motels, camping and incidentals such as taxis and tolls.',
    '- For meals and vehicle costs use actual costs with receipts or work out the simplified amounts first using 2025 CRA rates. Use the vehicle rate where the trip began.',
    '- In column 5 use the lowest return airfare from the airport closest to your home to its nearest designated city, even if you travelled elsewhere or did not fly.',
    '- Use the CRA tables or the regular commercial fare available on the departure date. Include sales and airport taxes. Exclude special discounts, cancellation insurance, meals and baggage charges.',
    '- For help see https://www.canada.ca/lowest-return-airfare and notes 2 and 3 on Form T2222. Leave out a trip until you can confirm the amounts.',
  ].join('\n'),
  attendant: [
    'Did the patient need an attendant? Include the attendant’s travel in the patient’s trip, including employer assistance.',
    '- If you or an eligible family member attended, add the attendant’s lowest return airfare in column 5. Include the attendant’s other travel costs in column 4 without airfare.',
    '- For any other attendant, include all their travel costs including airfare in column 4. Add nothing for them in column 5.',
    '- If unsure, check note 4 on Form T2222 before including the trip.',
  ].join('\n'),
  travelEligible: [
    'Can you confirm all these points for every trip? Answer no if unsure.',
    '- I or an eligible family member took the trip. It started in a prescribed zone in 2025 during my qualifying period.',
    '- Neither I nor an eligible family member received or was entitled to tax-free travel assistance, an allowance or reimbursement for the trip.',
    '- Nobody else is claiming the same trip for that traveller.',
    '- I checked the other claims for each traveller and used the travel cost, airfare and any attendant rules above.',
  ].join('\n'),
  benefitsEligible: [
    'Can you confirm these points for the benefits you use? Answer no if unsure.',
    '- I dealt at arm’s length with the employer. I had to include the travel benefit from employment in a prescribed zone in my 2025 income.',
    '- I used only travel benefits from T4 box 32 or the travel part of T4A box 028. These totals already include medical benefits in boxes 33 and 116 respectively.',
    '- I used medical benefits only for medical trips for me or an eligible family member for services unavailable where we lived.',
    '- I assigned each benefit to its trip. If a benefit was for no particular trip, I split it reasonably among the trips claimed.',
    '- I included only benefits taxable in the year the trip began, even for a trip ending the next year. I left out reimbursements taxable the following year.',
  ].join('\n'),
  noMedicalOverlap: 'Can you confirm that nobody, including you, is claiming these medical trip costs as medical expenses on a return? Answer no if unsure.',
};
