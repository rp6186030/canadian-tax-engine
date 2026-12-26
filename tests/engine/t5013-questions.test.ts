// #254 entry contract. Compare complete sentences and the list a person sees.
import { expect, test } from 'vitest';
import { checkInput } from '../../engine/input/check-input';
import { QUESTIONS } from '../../engine/input/scope';
import { T5013_QUESTIONS, t5013ConditionsQuestion } from '../../engine/input/sections/t5013Questions';
import { base, estimate, one, run, slip, z, type Fields } from './t5013-helpers';

test('T5013-INST identification and reporting, CRA line 25100 and T691 notes 2, 3 and 6', () => {
  expect(QUESTIONS.limitedPartnership.ask).toBe('Did you leave out a T5013 or any partnership amount you must report for 2025? Do you want to deduct a limited partnership loss from an earlier year on line 25100? Answer yes if either applies or you are unsure. Leave out losses you are keeping for later.');
  expect(T5013_QUESTIONS).toEqual({
    hasOtherBoxesOrCodes: 'Does this T5013 show a tax shelter number after TS, another amount, code or special instruction you have not entered, or anything you cannot identify? Answer yes if unsure. Ignore names, addresses, dates, boxes 001, 005 and 006, and the printed letters TS on their own. Never enter an identification number. Answer yes if a business amount in box 104, 116 or 118 has a province or territory code beside it other than SK, or if any amount has a country code. Do not count the country code beside box 135 or 171. A province or territory code beside rent, investment income, a capital gain or carrying charges is fine, so do not answer yes because of it. If the same box number appears with different province or territory codes, enter the total once.',
    box002: 'Copy the partner code from box 002. If it is missing or you are unsure, check with the issuer before continuing.',
    amounts: 'Copy the amounts on this slip, including zeros. Use a minus sign for losses in brackets. Leave empty boxes blank. Do not multiply by box 005.',
    box147: 'Does box 147 describe ordinary Canadian investment income? Choose Other for film, rental, resource or other income needing a minimum tax adjustment. Choose Unsure if you cannot tell.',
    box211Type: 'What does box 211 cover? Choose interest on borrowed money, investment counsel fees, financing costs, other or mixed costs, or unsure. Ask the issuer if the slip does not say.',
    incomeForBox215: 'How much of the partnership’s income can you use against box 215 under note 6 on page 1 of Form T691? Enter zero if none. Choose Unsure if the issuer or the CRA cannot confirm it.',
    rentalCapitalGain: 'How much of box 151 came from rental or leasing property? Enter the gain or loss before the taxable half is worked out. Enter zero for none. Choose Unsure if you cannot tell.',
  });
});

const always = [
  'Can you confirm each point that applies to your T5013 slips? Answer no if unsure.',
  '- I used the latest valid slips for periods ending in 2025. I entered my share once in Canadian dollars, including any amounts reinvested. I marked any joint investments.',
  '- I held the units as an investment outside registered plans. I was not actively involved in running the partnership. The slip shows no tax shelter number, and as far as I know the partnership does not hold a tax shelter.',
  '- These amounts are mine to report. None came from a related business or a rental in which a relative regularly took part or owned a share.',
  '- The adjusted cost of my units stayed at or above zero at each period end. I included any return of capital from box 113 when checking the cost.',
];
const similar = '- I was not otherwise involved in a business or profession like the partnership’s.';
const business = '- The partnership did business only in Saskatchewan. I included this income when answering the CPP questions.';
const rental = '- The rentals were in Canada. I have no separate partner expenses to claim or GST/HST rebate to report for them. I entered these rents only on the slip.';
const limit = '- The partnership has already limited my losses and charges to what I can use this year. I copied the boxes as printed. I checked any limit that changed because I bought the units from another holder.';
const expenses = '- The charges were for Canadian income. None were already deducted in another box. I left them out of my separate investment expenses.';
const charges = '- These charges are interest or financing costs that count for minimum tax under note 2 on page 1 of Form T691.';
const gain = '- I entered box 151 only on this slip. It contains only ordinary Canadian gains or losses.';
const foreign = '- I entered foreign interest and dividends before tax, by country. I am not claiming expenses for them.';
const tax = '- I entered only tax charged by the source country on this income. Nobody can recover that tax from the country. I left out any tax above a treaty limit. I separated taxed and untaxed income and each investment taxed above 15%. For any sale in a country that charged this tax, I checked that any gain was exempt there under a treaty.';

test('line 12200, T4068, T776, T2209 and T691 conditions appear only for the relevant entries', () => {
  const check = (entries: Fields[], ...points: string[]) => {
    const answer = checkInput({ ...base, t5013Slips: entries.map(slip) });
    if (answer.status !== 'supported') throw new Error(JSON.stringify(answer));
    expect(t5013ConditionsQuestion(answer.input.t5013Slips).split('\n')).toEqual([...always, ...points]);
  };
  const penny = '0.01';
  check([{ box128: penny }, { box002: '1', box116: z, box110: z, box151: z, box215: z }]);
  check([{ box002: '1', box116: penny }], similar, business);
  check([{ box118: penny }], business);
  check([{ box104: '-0.01' }], business, limit);
  for (const key of ['box107', 'box117', 'box220']) check([{ [key]: penny }], rental);
  check([{ box107: '-0.01' }], rental, limit);
  check([{ box002: '1', box110: '-0.01' }], similar, rental);
  check([{ box108: penny }], limit);
  check([{ box210: penny, box211: penny }], limit, expenses);
  for (const key of ['box212', 'box215']) check([{ box210: penny, [key]: penny }], limit, expenses, charges);
  check([{ box151: '-0.01' }], gain);
  const entry = { country: 'USA', box135: '10.00' };
  check([{ foreign: [entry] }], foreign);
  check([{ foreign: [{ ...entry, box171: penny }] }], foreign, tax);
  check([{ box104: penny, box107: penny, box210: penny, box215: penny }, { box002: '1', box116: penny, box151: penny,
    foreign: [{ ...entry, box171: penny }] }], similar, business, rental, limit, expenses, charges, gain, foreign, tax);
});

test('one reason for an uncovered slip, and explicit reminders for amounts left off the return', () => {
  const denied = run({ ...one({ hasOtherBoxesOrCodes: true, joint: true, box128: '987654321.00' }), t5013Conditions: null });
  expect(denied).toEqual({ status: 'unsupported', reasons: [{ field: 't5013Slips[0].hasOtherBoxesOrCodes', code: 'T5013_OTHER_BOX',
    cra: 'T5013 slip and T5013-INST', message: 'BrightTax cannot cover every T5013 yet. Check for farming, fishing, professional, commission or other income, resource expenses, gifts, investment tax credits, special gains, tax shelters, foreign rent or business income, or another box or code. This does not mean the rest of your return is wrong.' }] });
  const a = estimate(one({ box108: '987654321.00', box109: '-987654321.00', box113: '987654321.00' }));
  expect(a.checklist.filter(n => n.code.startsWith('T5013')).map(n => n.message)).toEqual([
    'Keep the loss in box 108 for a later year. You cannot deduct it in 2025. You can carry it forward indefinitely and may be able to use it when your at-risk amount allows.',
    'This estimate leaves out line 25100. Box 109 may reduce your tax if you have a positive at-risk amount in box 105. For a paper claim, attach a breakdown by year showing the losses and what you already claimed.',
    'Reduce the adjusted cost of your partnership units by box 113 once. Keep the adjusted cost for later. A negative cost can mean a gain to report this year.',
    'Keep your T5013 slips and attach a copy to a paper return. If you had investment income or expenses, complete and keep Form T936 even if you are not claiming a capital gains deduction.',
  ]);
});
