// T777 and T2200 E (25), T4044 chapters 1, 3, 8 and 9 and CRA line 22900.
// Checked 2026-12-23. See docs/employment-expenses-2025.md.
import federal from '../../../data/2025/federal.json';
import { ZERO, type Cents } from '../../money';
import { parseRate, type Rate } from '../../rate';
import { join, type Obj, type Reader } from '../reader';
import { reasonAt, type Section } from '../section';

export const EMPLOYMENT_EXPENSES_QUESTION =
  'Can you confirm each statement that applies to your expenses? If you cannot confirm one or are unsure, answer no and check with the CRA.';

export const EXPENSE_METHOD_QUESTION = [
  'Which method are you using for your employment expenses?',
  '- Use the salaried method for a salaried job. You can also use it for a commission job if you meet the salaried conditions.',
  '- The commission method allows more types of costs but limits your deduction to commissions. Compare both if your costs are higher.',
  '- Use only one method. If unsure, check Guide T4044 before claiming.',
].join('\n');

const contractCosts = ['advertising', 'meals', 'entertainment', 'lodging', 'parking', 'officeSupplies', 'otherExpenses', 'vehicle', 'homeOffice'] as const;
const driving = [
  'I had to pay my own vehicle costs. I did not turn down reimbursement or a reasonable allowance.',
  'I received no tax-free vehicle allowance, or I can show my work costs exceeded it and I voluntarily included it in income.',
];

// One meetsConditions answer covers the groups whose entry keys have costs.
export const EMPLOYMENT_EXPENSE_GROUPS = [
  { title: 'Everyone', keys: ['legalFees', 'accountingFees', ...contractCosts], statements: [
    'These are employee expenses paid in 2025 to earn employment income. I included sales taxes, kept records and receipts, and claimed each cost once.',
    'Only if you own shares in the employer — I can show I incurred these costs as an employee and had to pay them for my job.',
    'Only if you own shares in the employer — I can show comparable costs for similar work here or at a similar business. Those employees do not own shares and are unrelated to shareholders.',
  ] },
  { title: 'Contract and T2200', keys: contractCosts, statements: [
    'For costs other than legal and accounting fees, my employment contract, written or understood, required me to pay. I kept a completed and signed Form T2200 from each employer concerned.',
    'I paid my own costs except where payment for me is allowed below. Apart from vehicle repayments and allowances entered separately, I excluded costs my employer repaid or will repay and included allowances in income.',
  ] },
  { title: 'Legal or accounting fees', keys: ['legalFees', 'accountingFees'], statements: [
    'If I included legal fees, I paid them to collect salary, wages or other reportable employment income, or to establish my right to collect it. I subtracted any awards or reimbursements for the fees.',
    'If I included accounting fees, I confirmed they qualify under Guide T4044. I entered each fee once. I kept accounting fees separate from legal fees for the commission method.',
  ] },
  { title: 'Advertising and promotion', keys: ['advertising'], statements: [
    'I included only promotion for this job, such as business cards, promotional gifts and ads. I put client meals and entertainment in the entertainment entry.',
  ] },
  { title: 'Travel meals', keys: ['meals'], statements: [
    `My employer required me to be away for at least ${federal.values.employeeMealHours.multiplier} consecutive hours outside the municipality and any metropolitan area where I normally report for work.`,
    'I received no tax-free travel allowance for these costs. I left out meals included in a ticket price.',
    'I entered the smaller of what I paid and a reasonable amount, before the reduction for meals.',
  ] },
  { title: 'Client entertainment', keys: ['entertainment'], statements: [
    'I paid to entertain clients for this job. I counted meals only once.',
    'I entered the smaller of what I paid and a reasonable amount, before the reduction for entertainment.',
  ] },
  { title: 'Work travel', keys: ['meals', 'lodging', 'parking', 'vehicle'], statements: [
    'I normally had to work away from my employer’s premises or in different places. I excluded commuting.',
  ] },
  { title: 'Lodging', keys: ['lodging'], statements: [
    'I paid for lodging on work trips and received no tax-free travel allowance for it.',
  ] },
  { title: 'Vehicle', keys: ['vehicle'], statements: [
    ...driving,
    'I kept a trip log and recorded total and work kilometres for 2025.',
    'I entered full, reasonable costs for fuel or electricity, maintenance and repairs, insurance, licence and registration, and other eligible running costs. I excluded the vehicle purchase.',
    'I entered all vehicle rebates, allowances and reimbursements outside income in vehicle reimbursements. I did not subtract them from my costs first.',
  ] },
  { title: 'Parking', keys: ['parking'], statements: [
    ...driving,
    'I entered work parking separately. I excluded parking at my employer’s office and traffic fines.',
  ] },
  { title: 'Office supplies', keys: ['officeSupplies'], statements: [
    'I had to provide supplies such as postage, stationery or ink. I used them directly and only for work. I excluded clothing and equipment.',
    'If someone paid for supplies for me, the payment was included in my income.',
  ] },
  { title: 'Other expenses', keys: ['otherExpenses'], statements: [
    'If I included calls or a cell plan, I claimed only work long-distance calls and a reasonable work share of a reasonably priced basic cell plan. I can prove the work minutes or data and their cost.',
    'If I included phone expenses, I excluded basic landline charges, cell connection and licence fees, and equipment purchases, leases and interest.',
    'If I included outside office rent, I had to rent the office for work. Any rent paid for me was included in my income.',
    'If I included paid help, I had to pay an assistant or substitute who was my employee. I included only their salary and my share of CPP or QPP, EI and PPIP. Any salary paid for me was included in my income.',
    'Only for the commission method — If I included annual licence fees, I needed the licence to do my work. If I included bonding or liability insurance premiums or medical underwriting fees, I paid them for this job.',
    'Only for the commission method — If I included training, it kept up or improved skills or qualifications I use in this job, and the cost was reasonable. I excluded personal courses and any course counting toward a degree, diploma, professional qualification or similar certificate. I also excluded any other course that gave me a new skill or qualification. A course required each year to keep my licence is allowed.',
    'If I included work fares such as air, train or bus tickets, I normally had to work away from my employer’s premises or in different places. I excluded commuting and received no tax-free travel allowance for these fares.',
  ] },
  { title: 'Home office eligibility', keys: ['homeOffice'], statements: [
    'My employer required me to work at home, in writing or verbally, or I chose to under a formal telework arrangement with my employer. My costs relate directly to my work.',
    `I worked at home more than ${federal.values.homeOfficeWorkThreshold.rate} of my working time for at least four consecutive weeks, or I used the space only for employment and regularly and continually met people there in person for work.`,
  ] },
  { title: 'Home office amounts', keys: ['homeOffice'], statements: [
    'For the qualifying periods I included electricity, heat, water and reasonable monthly home Internet access. I counted only utilities from condo fees.',
    'For maintenance I counted only eligible costs such as cleaning or minor repairs. I excluded work on unrelated rooms. Any rent is for the home I live in.',
    'I included property taxes and home insurance only for the commission method. I excluded mortgage payments and interest, improvements, furniture, electronics, Internet setup and modem or router rental.',
    'I divided my share of the work area by the total finished area, including halls, bathrooms and kitchen. For a work-only room I used that percentage.',
    'For common space I also multiplied by weekly work hours divided by 168. The T777 example uses 40 ÷ 168 × 12% to give 2.9%.',
    'I entered a percentage from 0 to 100 with up to two decimals. It applies to all my home costs. Answer no for upkeep of the work space alone or if any cost needs a different share.',
    'I entered only this job’s income from lines 10100 and 10400, including related tips and occasional earnings. I entered its deductions from lines 20700 and 21200. All my T777 line 15 costs relate to this job. BrightTax adds them itself.',
  ] },
] as const;

const commissionConditions = {
  title: 'Commission method',
  statements: [
    'I sold goods or negotiated contracts for one employer. My commissions depended on the volume of sales or contracts.',
    'All box 42 amounts I entered and all my claimed expenses relate to this job.',
    'My contract required me to pay my own expenses. I normally had to work away from my employer’s place of business.',
    'I kept a completed and signed T2200 from my employer.',
    'I received no tax-free travel allowance. If I included a vehicle allowance in income voluntarily, I can show my work costs exceeded it.',
    'If I claimed accounting fees, I paid a reasonable amount for help preparing and filing my return.',
  ],
};

export function employmentExpenseGroups(claim: EmploymentExpenses | null) {
  if (!claim) return [];
  const commission = claim.method === 'commission';
  const groups = EMPLOYMENT_EXPENSE_GROUPS.filter(group => group.keys.some(key => claim[key]));
  return commission ? [commissionConditions, ...groups] : groups;
}

const direct = ['legalFees', 'lodging', 'parking', 'officeSupplies', 'otherExpenses'] as const;
const extra = ['advertising', 'accountingFees', 'meals', 'entertainment'] as const;
const homeExtra = ['insurance', 'propertyTaxes'] as const;
const car = ['fuel', 'maintenance', 'insurance', 'licence', 'other', 'reimbursements'] as const;
const home = ['utilities', 'maintenance', 'other', 'relatedIncome', 'relatedDeductions'] as const;
type Amounts<K extends readonly string[]> = Record<K[number], Cents>;
type Vehicle = Amounts<typeof car> & { workKm: number; totalKm: number };
type Home = Amounts<typeof home> & Amounts<typeof homeExtra> & { employmentUsePercent: Rate };
export type EmploymentExpenses = Amounts<typeof direct> & Amounts<typeof extra> & {
  method: 'salary' | 'commission';
  vehicle: Vehicle | null; homeOffice: Home | null; meetsConditions: boolean;
};

function optional<K extends readonly string[]>(reader: Reader, obj: Obj, path: string, keys: K) {
  return Object.fromEntries(keys.map(key => [key, reader.optionalMoney(obj, key, path) ?? ZERO])) as Amounts<K>;
}

function amounts<K extends readonly string[]>(reader: Reader, obj: Obj, path: string, keys: K) {
  const values: Record<string, Cents> = {};
  for (const key of keys) {
    const value = reader.requiredMoney(obj, key, path);
    if (value !== undefined) values[key] = value;
  }
  return Object.keys(values).length === keys.length ? values as Amounts<K> : undefined;
}

function vehicleCosts(reader: Reader, raw: unknown, path: string): Vehicle | null | undefined {
  if (raw === null) return null;
  const obj = reader.object(raw, path, [...car, 'workKm', 'totalKm']);
  if (!obj) return undefined;
  const km = (key: string) => {
    const value = reader.get(obj, key);
    if (typeof value === 'string' && /^\d+$/.test(value) && Number.isSafeInteger(Number(value))) return Number(value);
    return reader.fail(join(path, key), 'Enter whole kilometres as text. Negative or very large distances are not accepted.');
  };
  const workKm = km('workKm');
  const totalKm = km('totalKm');
  const values = amounts(reader, obj, path, car);
  if (!values || workKm === undefined || totalKm === undefined) return undefined;
  if (workKm > totalKm) return reader.fail(join(path, 'workKm'), 'Work kilometres cannot exceed total kilometres.');
  if (car.every(key => !values[key])) return null;
  if (!totalKm) return reader.fail(join(path, 'totalKm'), 'Enter total kilometres above zero for vehicle expenses.');
  return { ...values, workKm, totalKm };
}

function homeCosts(reader: Reader, raw: unknown, path: string): Home | null | undefined {
  if (raw === null) return null;
  const obj = reader.object(raw, path, [...home, ...homeExtra, 'employmentUsePercent']);
  if (!obj) return undefined;
  const values = amounts(reader, obj, path, home);
  const percent = reader.get(obj, 'employmentUsePercent');
  if (typeof percent !== 'string' || !/^0*(?:\d{1,2}(?:\.\d{1,2})?|100(?:\.00?)?)$/.test(percent)) {
    return reader.fail(join(path, 'employmentUsePercent'), 'Enter a percentage from 0 to 100 as text with up to two decimals and no percent sign.');
  }
  if (!values) return undefined;
  const costs = optional(reader, obj, path, homeExtra);
  if (!values.utilities && !values.maintenance && !values.other && !costs.insurance && !costs.propertyTaxes) return null;
  return { ...values, ...costs, employmentUsePercent: parseRate(percent.replace(/^0+(?=\d)/, '') + '%') };
}

export const employmentExpenses: Section<EmploymentExpenses | null> = {
  none: null,
  read(reader, raw, path) {
    if (raw === null) return null;
    const obj = reader.object(raw, path, [...direct, ...extra, 'method', 'vehicle', 'homeOffice', 'meetsConditions']);
    if (!obj) return undefined;
    const method = Object.hasOwn(obj, 'method') ? reader.choice(obj, 'method', path, ['salary', 'commission'] as const) : 'salary';
    const costs = optional(reader, obj, path, extra);
    const values = amounts(reader, obj, path, direct);
    const vehicle = vehicleCosts(reader, reader.get(obj, 'vehicle'), join(path, 'vehicle'));
    const homeOffice = homeCosts(reader, reader.get(obj, 'homeOffice'), join(path, 'homeOffice'));
    const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
    if (!values || !method || vehicle === undefined || homeOffice === undefined || meetsConditions === undefined) return undefined;
    if (!vehicle && !homeOffice && direct.every(key => !values[key]) && extra.every(key => !costs[key])) return null;
    if (method === 'salary' && (costs.advertising || costs.entertainment || homeOffice?.insurance || homeOffice?.propertyTaxes)) {
      return reader.fail(path + '.method', 'Advertising, client entertainment, home insurance and property taxes require the commission method. Check the method and the expenses.');
    }
    return { ...values, ...costs, method, vehicle, homeOffice, meetsConditions };
  },
  reasons: (claim, path) => claim && !claim.meetsConditions ? [reasonAt(join(path, 'meetsConditions'), {
    code: 'EMPLOYMENT_EXPENSE_CONDITIONS', cra: 'T1 line 22900, Guide T4044',
    message: 'BrightTax needs confirmation of the conditions shown for your expenses. If unsure, check with the CRA.',
  })] : [],
  feeds: () => [],
  warnings: () => [],
};
