import { expect, test } from 'vitest';
import { Reader } from '../../engine/input/reader';
import { QUESTIONS } from '../../engine/input/scope';
import {
  EMPLOYMENT_EXPENSES_QUESTION, EXPENSE_METHOD_QUESTION, employmentExpenseGroups, employmentExpenses,
} from '../../engine/input/sections/employmentExpenses';

const zero = '0.00';
const vehicle = { workKm: '1', totalKm: '2', fuel: zero, maintenance: zero, insurance: zero,
  licence: zero, other: zero, reimbursements: zero };
const homeOffice = { utilities: zero, maintenance: zero, other: zero, relatedIncome: '500.00',
  relatedDeductions: zero, employmentUsePercent: '10' };
function shown(costs: Record<string, unknown>) {
  const reader = new Reader();
  const claim = employmentExpenses.read(reader, {
    legalFees: zero, lodging: zero, parking: zero, officeSupplies: zero, otherExpenses: zero,
    vehicle, homeOffice, meetsConditions: false, ...costs,
  }, 'employmentExpenses', false);
  expect(reader.problems).toEqual([]);
  if (claim === undefined) throw new Error('Invalid test entry');
  return employmentExpenseGroups(claim).map(({ title, statements }) => [title, ...statements]);
}

// T4044 chapter 1, T2200 C1 and D. A requirement to pay can be implied.
const everyone = ['Everyone',
  'These are employee expenses paid in 2025 to earn employment income. I included sales taxes, kept records and receipts, and claimed each cost once.',
  'Only if you own shares in the employer — I can show I incurred these costs as an employee and had to pay them for my job.',
  'Only if you own shares in the employer — I can show comparable costs for similar work here or at a similar business. Those employees do not own shares and are unrelated to shareholders.',
];
const contract = ['Contract and T2200',
  'For costs other than legal and accounting fees, my employment contract, written or understood, required me to pay. I kept a completed and signed Form T2200 from each employer concerned.',
  'I paid my own costs except where payment for me is allowed below. Apart from vehicle repayments and allowances entered separately, I excluded costs my employer repaid or will repay and included allowances in income.',
];
const travel = ['Work travel',
  'I normally had to work away from my employer’s premises or in different places. I excluded commuting.',
];
const driver = [
  'I had to pay my own vehicle costs. I did not turn down reimbursement or a reasonable allowance.',
  'I received no tax-free vehicle allowance, or I can show my work costs exceeded it and I voluntarily included it in income.',
];

test('one confirmation for the visible groups, none for zero costs even with income and distances', () => {
  expect(EMPLOYMENT_EXPENSES_QUESTION).toBe('Can you confirm each statement that applies to your expenses? If you cannot confirm one or are unsure, answer no and check with the CRA.');
  expect(shown({})).toEqual([]);
  expect(employmentExpenseGroups(null)).toEqual([]);
});

test('legal fees alone have no T2200 requirement under CRA line 22900', () => {
  expect(shown({ legalFees: '0.01' })).toEqual([everyone, ['Legal or accounting fees',
    'If I included legal fees, I paid them to collect salary, wages or other reportable employment income, or to establish my right to collect it. I subtracted any awards or reimbursements for the fees.',
    'If I included accounting fees, I confirmed they qualify under Guide T4044. I entered each fee once. I kept accounting fees separate from legal fees for the commission method.',
  ]]);
});

test('vehicle alone includes T4044 chapters 3 and 9 and separates T777 row 31', () => {
  expect(shown({ vehicle: { ...vehicle, fuel: '2.00', reimbursements: '0.01' } })).toEqual([
    everyone, contract, travel, ['Vehicle', ...driver,
      'I kept a trip log and recorded total and work kilometres for 2025.',
      'I entered full, reasonable costs for fuel or electricity, maintenance and repairs, insurance, licence and registration, and other eligible running costs. I excluded the vehicle purchase.',
      'I entered all vehicle rebates, allowances and reimbursements outside income in vehicle reimbursements. I did not subtract them from my costs first.',
    ],
  ]);
});

test('home alone includes formal telework, T2200 C4, T4044 chapters 3 and 8 and T777 rows 48–52', () => {
  expect(shown({ homeOffice: { ...homeOffice, other: '0.01' } })).toEqual([
    everyone, contract, ['Home office eligibility',
      'My employer required me to work at home, in writing or verbally, or I chose to under a formal telework arrangement with my employer. My costs relate directly to my work.',
      'I worked at home more than 50% of my working time for at least four consecutive weeks, or I used the space only for employment and regularly and continually met people there in person for work.',
    ],
    ['Home office amounts',
      'For the qualifying periods I included electricity, heat, water and reasonable monthly home Internet access. I counted only utilities from condo fees.',
      'For maintenance I counted only eligible costs such as cleaning or minor repairs. I excluded work on unrelated rooms. Any rent is for the home I live in.',
      'I included property taxes and home insurance only for the commission method. I excluded mortgage payments and interest, improvements, furniture, electronics, Internet setup and modem or router rental.',
      'I divided my share of the work area by the total finished area, including halls, bathrooms and kitchen. For a work-only room I used that percentage.',
      'For common space I also multiplied by weekly work hours divided by 168. The T777 example uses 40 ÷ 168 × 12% to give 2.9%.',
      'I entered a percentage from 0 to 100 with up to two decimals. It applies to all my home costs. Answer no for upkeep of the work space alone or if any cost needs a different share.',
      'I entered only this job’s income from lines 10100 and 10400, including related tips and occasional earnings. I entered its deductions from lines 20700 and 21200. All my T777 line 15 costs relate to this job. BrightTax adds them itself.',
    ],
  ]);
});

test('T4044 chapter 3 puts parking outside the vehicle chart and fares outside lodging', () => {
  const parking = ['Parking', ...driver, 'I entered work parking separately. I excluded parking at my employer’s office and traffic fines.'];
  const lodging = ['Lodging', 'I paid for lodging on work trips and received no tax-free travel allowance for it.'];
  expect(shown({ parking: '0.01' })).toEqual([everyone, contract, travel, parking]);
  expect(shown({ lodging: '0.01' })).toEqual([everyone, contract, travel, lodging]);
  expect(shown({ parking: '0.01', lodging: '0.01' })).toEqual([everyone, contract, travel, lodging, parking]);
});

test('T4044 chapter 3 and T2200 C3 and C5 distinguish supplies from other expenses', () => {
  expect(shown({ officeSupplies: '0.01' })).toEqual([everyone, contract, ['Office supplies',
    'I had to provide supplies such as postage, stationery or ink. I used them directly and only for work. I excluded clothing and equipment.',
    'If someone paid for supplies for me, the payment was included in my income.',
  ]]);
  expect(shown({ otherExpenses: '0.01' })).toEqual([everyone, contract, ['Other expenses',
    'If I included calls or a cell plan, I claimed only work long-distance calls and a reasonable work share of a reasonably priced basic cell plan. I can prove the work minutes or data and their cost.',
    'If I included phone expenses, I excluded basic landline charges, cell connection and licence fees, and equipment purchases, leases and interest.',
    'If I included outside office rent, I had to rent the office for work. Any rent paid for me was included in my income.',
    'If I included paid help, I had to pay an assistant or substitute who was my employee. I included only their salary and my share of CPP or QPP, EI and PPIP. Any salary paid for me was included in my income.',
    'Only for the commission method — If I included annual licence fees, I needed the licence to do my work. If I included bonding or liability insurance premiums or medical underwriting fees, I paid them for this job.',
    'Only for the commission method — If I included training, it kept up or improved skills or qualifications I use in this job, and the cost was reasonable. I excluded personal courses and any course counting toward a degree, diploma, professional qualification or similar certificate. I also excluded any other course that gave me a new skill or qualification. A course required each year to keep my licence is allowed.',
    'If I included work fares such as air, train or bus tickets, I normally had to work away from my employer’s premises or in different places. I excluded commuting and received no tax-free travel allowance for these fares.',
  ]]);
});

test('T777 omissions and T691 rows 72–75 remain covered even without a claim entry', () => {
  expect(QUESTIONS.employmentExpenses.ask.split('\n')).toEqual([
    'Does your employment expense claim involve any of these? Answer yes if unsure.',
    '- Expenses for more than one commission job, or a mix of the commission and salaried methods.',
    '- Transport expenses on Form TL2 or a claim for leased equipment.',
    '- Capital cost allowance, vehicle interest or leasing, or more than one vehicle.',
    '- Tradesperson’s tools, apprentice mechanic’s tools or the labour mobility deduction.',
    '- Musical instruments or artists’ employment expenses.',
    '- More than one home office, upkeep of the work space alone or unused home office expenses from an earlier year.',
    '- Workers’ compensation repaid to your employer that is missing from T4 box 77.',
    '- Salary or wage repayments, disability top-up repayments, employee profit-sharing plan amounts or forfeited deferred pay.',
    '- Other costs outside the employment expense questions. Leave out amounts you are not claiming.',
  ]);
  expect(QUESTIONS.employmentExpenses.message).toBe('BrightTax cannot cover these employment expenses. Check the claim with the CRA before using an estimate.');
  expect(QUESTIONS.gstHstRebate.ask).toBe(`Does your GST/HST rebate claim include any of these? Answer yes if unsure. Answer no if you have no claim.
- A claim as a partner in a partnership.
- A claim for an earlier year.
- Capital cost allowance on a vehicle, musical instrument or aircraft (GST370 Chart 2, lines 2 and 6 of Part B).
- Property or services brought into a province with HST for which you paid some or all of the provincial part separately (Chart 3).
- An expense for which you received an unreasonable allowance that your employer must report in Part C.`);
  expect(QUESTIONS.gstHstRebate.message).toBe('BrightTax cannot estimate a partner or earlier-year rebate, capital cost allowance, separately paid provincial HST or an unreasonable allowance requiring Part C. Check Form GST370 with the CRA.');
});

test('T4044 chapters 2 and 3 distinguish travel meals from client entertainment', () => {
  expect(EXPENSE_METHOD_QUESTION.split('\n')).toEqual([
    'Which method are you using for your employment expenses?',
    '- Use the salaried method for a salaried job. You can also use it for a commission job if you meet the salaried conditions.',
    '- The commission method allows more types of costs but limits your deduction to commissions. Compare both if your costs are higher.',
    '- Use only one method. If unsure, check Guide T4044 before claiming.',
  ]);
  const meal = ['Travel meals',
    'My employer required me to be away for at least 12 consecutive hours outside the municipality and any metropolitan area where I normally report for work.',
    'I received no tax-free travel allowance for these costs. I left out meals included in a ticket price.',
    'I entered the smaller of what I paid and a reasonable amount, before the reduction for meals.',
  ];
  expect(shown({ meals: '1.00' })).toEqual([everyone, contract, meal, travel]);
  expect(shown({ method: 'commission', advertising: '1.00', meals: '1.00', entertainment: '1.00' })).toEqual([
    ['Commission method',
      'I sold goods or negotiated contracts for one employer. My commissions depended on the volume of sales or contracts.',
      'All box 42 amounts I entered and all my claimed expenses relate to this job.',
      'My contract required me to pay my own expenses. I normally had to work away from my employer’s place of business.',
      'I kept a completed and signed T2200 from my employer.',
      'I received no tax-free travel allowance. If I included a vehicle allowance in income voluntarily, I can show my work costs exceeded it.',
      'If I claimed accounting fees, I paid a reasonable amount for help preparing and filing my return.',
    ], everyone, contract,
    ['Advertising and promotion',
      'I included only promotion for this job, such as business cards, promotional gifts and ads. I put client meals and entertainment in the entertainment entry.',
    ], meal,
    ['Client entertainment',
      'I paid to entertain clients for this job. I counted meals only once.',
      'I entered the smaller of what I paid and a reasonable amount, before the reduction for entertainment.',
    ], travel,
  ]);
});
