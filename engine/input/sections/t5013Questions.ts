// T5013-INST (Rev. 25), T4068 and T691 notes 1–6 and 11. See docs/t5013-slips-2025.md.
import federal from '../../../data/2025/federal.json';
import { hasAmounts, type T5013Slip } from './t5013';

export const T5013_QUESTIONS = {
  hasOtherBoxesOrCodes: 'Does this T5013 show a tax shelter number after TS, another amount, code or special instruction you have not entered, or anything you cannot identify? Answer yes if unsure. Ignore names, addresses, dates, boxes 001, 005 and 006, and the printed letters TS on their own. Never enter an identification number. Answer yes if a business amount in box 104, 116 or 118 has a province or territory code beside it other than SK, or if any amount has a country code. Do not count the country code beside box 135 or 171. A province or territory code beside rent, investment income, a capital gain or carrying charges is fine, so do not answer yes because of it. If the same box number appears with different province or territory codes, enter the total once.',
  box002: 'Copy the partner code from box 002. If it is missing or you are unsure, check with the issuer before continuing.',
  amounts: 'Copy the amounts on this slip, including zeros. Use a minus sign for losses in brackets. Leave empty boxes blank. Do not multiply by box 005.',
  box147: 'Does box 147 describe ordinary Canadian investment income? Choose Other for film, rental, resource or other income needing a minimum tax adjustment. Choose Unsure if you cannot tell.',
  box211Type: 'What does box 211 cover? Choose interest on borrowed money, investment counsel fees, financing costs, other or mixed costs, or unsure. Ask the issuer if the slip does not say.',
  incomeForBox215: 'How much of the partnership’s income can you use against box 215 under note 6 on page 1 of Form T691? Enter zero if none. Choose Unsure if the issuer or the CRA cannot confirm it.',
  rentalCapitalGain: 'How much of box 151 came from rental or leasing property? Enter the gain or loss before the taxable half is worked out. Enter zero for none. Choose Unsure if you cannot tell.',
} as const;

export function t5013ConditionsQuestion(slips: readonly T5013Slip[]) {
  const active = slips.filter(hasAmounts);
  const points = [
    'Can you confirm each point that applies to your T5013 slips? Answer no if unsure.',
    '- I used the latest valid slips for periods ending in 2025. I entered my share once in Canadian dollars, including any amounts reinvested. I marked any joint investments.',
    '- I held the units as an investment outside registered plans. I was not actively involved in running the partnership. The slip shows no tax shelter number, and as far as I know the partnership does not hold a tax shelter.',
    '- These amounts are mine to report. None came from a related business or a rental in which a relative regularly took part or owned a share.',
    '- The adjusted cost of my units stayed at or above zero at each period end. I included any return of capital from box 113 when checking the cost.',
  ];
  if (active.some(s => s.box002 === '1')) points.push(
    '- I was not otherwise involved in a business or profession like the partnership’s.');
  if (active.some(s => s.box104 || s.box116 || s.box118)) points.push(
    '- The partnership did business only in Saskatchewan. I included this income when answering the CPP questions.');
  if (active.some(s => s.box107 || s.box110 || s.box117 || s.box220)) points.push(
    '- The rentals were in Canada. I have no separate partner expenses to claim or GST/HST rebate to report for them. I entered these rents only on the slip.');
  if (active.some(s => (s.box104 ?? 0) < 0 || (s.box107 ?? 0) < 0 || s.box108 || s.box210)) points.push(
    '- The partnership has already limited my losses and charges to what I can use this year. I copied the boxes as printed. I checked any limit that changed because I bought the units from another holder.');
  if (active.some(s => s.box210)) points.push(
    '- The charges were for Canadian income. None were already deducted in another box. I left them out of my separate investment expenses.');
  if (active.some(s => s.box212 || s.box215)) points.push(
    '- These charges are interest or financing costs that count for minimum tax under note 2 on page 1 of Form T691.');
  if (active.some(s => s.box151)) points.push(
    '- I entered box 151 only on this slip. It contains only ordinary Canadian gains or losses.');
  if (active.some(s => s.foreign.some(f => f.box135))) points.push(
    '- I entered foreign interest and dividends before tax, by country. I am not claiming expenses for them.');
  if (active.some(s => s.foreign.some(f => f.box171))) points.push(
    `- I entered only tax charged by the source country on this income. Nobody can recover that tax from the country. I left out any tax above a treaty limit. I separated taxed and untaxed income and each investment taxed above ${federal.values.foreignPropertyTaxRate.rate}. For any sale in a country that charged this tax, I checked that any gain was exempt there under a treaty.`);
  return points.join('\n');
}
