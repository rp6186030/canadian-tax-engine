import { expect, test } from 'vitest';
import { QUESTIONS } from '../../engine/input/scope';
import { EMPLOYMENT_EXPENSES_QUESTION } from '../../engine/input/sections/employmentExpenses';

test('the full 2025 salaried employee confirmation, including exceptions and uncertainty', () => {
  expect(EMPLOYMENT_EXPENSES_QUESTION.split('\n')).toEqual([
    'Can you confirm every statement that applies to your claim? If unsure, answer no and check with the CRA.',
    // T4044 chapters 1 and 3, CRA line 22900 under Accounting and legal fees, T2200 C1 and D.
    '- These are salaried employee expenses paid in 2025 to earn employment income. I included sales taxes and kept my records and receipts. I claimed each cost once.',
    '- I paid legal fees to collect salary, wages or other amounts reportable as employment income, or to establish my right to collect them. I subtracted any awards or reimbursements for the fees.',
    '- I included accounting fees here only if I confirmed they qualify under Guide T4044. These fees and legal fees do not need Form T2200.',
    '- For costs other than these fees, my employment contract required me to pay. I kept a completed and signed Form T2200 from each employer concerned.',
    '- I paid my own costs except where payment for me is allowed below. I excluded any part my employer repaid or will repay. Any allowance for costs I claim is in my income.',
    '- If I am a shareholder, I can show I incurred these costs as an employee and had to pay them for my job.',
    '- As a shareholder, I can show similar costs for comparable work here or at a similar business by employees who are neither shareholders nor related to one.',
    // T4044 chapters 3 and 9, T777 rows 3, 5, 6, 8 and 18–32.
    '- For lodging, other travel fares, vehicle costs or parking, I normally had to work away from my employer’s premises or in different places.',
    '- Lodging is for work travel. I put work fares such as air, train or bus tickets in other expenses. I received no tax-free travel allowance for these costs.',
    '- For vehicle costs or parking, I had to pay my own vehicle costs. I did not turn down reimbursement or a reasonable allowance.',
    '- I received no tax-free vehicle allowance, or I can show my work costs exceeded it and voluntarily included it in income.',
    '- I kept a trip log and recorded total and work kilometres for 2025. I excluded commuting from all work travel.',
    '- I entered the full reasonable costs of fuel or electricity, maintenance and repairs, insurance, licence and registration, and other eligible running costs. I excluded the vehicle purchase.',
    '- In vehicle reimbursements I entered all vehicle rebates, allowances and reimbursements outside income. I did not subtract them twice.',
    '- I entered work parking separately. I excluded parking at my employer’s office and traffic fines.',
    // T4044 chapter 3, Supplies and Other expenses. T2200 C3 and C5.
    '- I had to provide my office supplies. I used them directly and only for work, such as postage, stationery or ink. I excluded clothing and equipment.',
    '- In other expenses I included work long-distance calls and the work share of a reasonably priced basic cell plan. I split the plan reasonably and can prove the work minutes or data and their cost.',
    '- I excluded basic landline charges, cell connection and licence fees, and equipment purchases, leases and interest.',
    '- I included required outside office rent in other expenses. Any assistant or substitute I had to pay was my employee. I included only their salary and my share of CPP or QPP, EI and PPIP for that help.',
    '- For supplies, outside office rent or help paid for me, the payment was included in my income.',
    // T2200 C4, T4044 chapters 3 and 8, T777 page 3 example and rows 51–52.
    '- For home expenses my employer required me to work at home. Our agreement could be written or verbal. The costs relate directly to my work.',
    '- I worked at home more than 50% of my working time for at least four consecutive weeks, or I used the space only for employment and regularly and continually met people there in person for work.',
    '- For the qualifying period I entered electricity, heat, water and reasonable monthly home Internet access. I counted only utilities from condo fees.',
    '- I included eligible maintenance such as cleaning or minor repairs. I excluded work on unrelated rooms. Home office other expenses include rent for the home I live in.',
    '- I excluded mortgage payments and interest, property taxes, home insurance, improvements, furniture, electronics, Internet setup and modem or router rental.',
    '- I divided my share of the work area by the total finished area, including halls, bathrooms and kitchen. For a work-only room I used that percentage.',
    '- For common space I also multiplied by weekly work hours divided by 168. The T777 example uses 40 ÷ 168 × 12% to give 2.9%.',
    '- I entered a percentage from 0 to 100 with up to two decimals. It applies to all my home costs. If maintenance or another cost needs a different share, I must answer no.',
    '- I entered only this job’s income from line 10100 and its deductions from lines 20700 and 21200. All my T777 line 15 costs relate to this job. BrightTax adds them itself.',
  ]);
});

test('T777 omissions and T691 rows 70 and 72–75 remain covered even without a claim entry', () => {
  expect(QUESTIONS.employmentExpenses.ask.split('\n')).toEqual([
    'Does your employment expense claim involve any of these? Answer yes if unsure.',
    '- Commission employees or transport employees using Form TL2.',
    '- Advertising or promotion, meals, beverages or entertainment.',
    '- Capital cost allowance, vehicle interest or leasing, or more than one vehicle.',
    '- Tradesperson’s tools, apprentice mechanic’s tools or the labour mobility deduction.',
    '- Musical instruments or artists’ employment expenses.',
    '- More than one home office or unused home office expenses from an earlier year.',
    '- Workers’ compensation repaid to your employer (T4 box 77).',
    '- Salary or wage repayments, disability top-up repayments, employee profit-sharing plan amounts or forfeited deferred pay.',
    '- Any other employment expense outside the salaried employee question.',
  ]);
  expect(QUESTIONS.employmentExpenses.message).toBe('BrightTax cannot cover these employment expenses. Check the claim with the CRA before using an estimate.');
  expect(QUESTIONS.gstHstRebate.ask).toBe('Do you want to claim the employee and partner GST/HST rebate on line 45700 (Form GST370)? BrightTax cannot calculate it yet. Answer yes if unsure.');
  expect(QUESTIONS.gstHstRebate.message).toBe('The employee and partner GST/HST rebate is not covered yet.');
});
