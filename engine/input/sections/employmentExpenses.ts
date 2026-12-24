// T777 and T2200 E (25), T4044 chapters 1, 3, 8 and 9 and CRA line 22900.
// Checked 2026-12-23. See docs/employment-expenses-2025.md.
import federal from '../../../data/2025/federal.json';
import type { Cents } from '../../money';
import { parseRate, type Rate } from '../../rate';
import { join, type Obj, type Reader } from '../reader';
import { reasonAt, type Section } from '../section';

export const EMPLOYMENT_EXPENSES_QUESTION = [
  'Can you confirm every statement that applies to your claim? If unsure, answer no and check with the CRA.',
  '- These are salaried employee expenses paid in 2025 to earn employment income. I included sales taxes and kept my records and receipts. I claimed each cost once.',
  '- I paid legal fees to collect salary, wages or other amounts reportable as employment income, or to establish my right to collect them. I subtracted any awards or reimbursements for the fees.',
  '- I included accounting fees here only if I confirmed they qualify under Guide T4044. These fees and legal fees do not need Form T2200.',
  '- For costs other than these fees, my employment contract required me to pay. I kept a completed and signed Form T2200 from each employer concerned.',
  '- I paid my own costs except where payment for me is allowed below. I excluded any part my employer repaid or will repay. Any allowance for costs I claim is in my income.',
  '- If I am a shareholder, I can show I incurred these costs as an employee and had to pay them for my job.',
  '- As a shareholder, I can show similar costs for comparable work here or at a similar business by employees who are neither shareholders nor related to one.',
  '- For lodging, other travel fares, vehicle costs or parking, I normally had to work away from my employer’s premises or in different places.',
  '- Lodging is for work travel. I put work fares such as air, train or bus tickets in other expenses. I received no tax-free travel allowance for these costs.',
  '- For vehicle costs or parking, I had to pay my own vehicle costs. I did not turn down reimbursement or a reasonable allowance.',
  '- I received no tax-free vehicle allowance, or I can show my work costs exceeded it and voluntarily included it in income.',
  '- I kept a trip log and recorded total and work kilometres for 2025. I excluded commuting from all work travel.',
  '- I entered the full reasonable costs of fuel or electricity, maintenance and repairs, insurance, licence and registration, and other eligible running costs. I excluded the vehicle purchase.',
  '- In vehicle reimbursements I entered all vehicle rebates, allowances and reimbursements outside income. I did not subtract them twice.',
  '- I entered work parking separately. I excluded parking at my employer’s office and traffic fines.',
  '- I had to provide my office supplies. I used them directly and only for work, such as postage, stationery or ink. I excluded clothing and equipment.',
  '- In other expenses I included work long-distance calls and the work share of a reasonably priced basic cell plan. I split the plan reasonably and can prove the work minutes or data and their cost.',
  '- I excluded basic landline charges, cell connection and licence fees, and equipment purchases, leases and interest.',
  '- I included required outside office rent in other expenses. Any assistant or substitute I had to pay was my employee. I included only their salary and my share of CPP or QPP, EI and PPIP for that help.',
  '- For supplies, outside office rent or help paid for me, the payment was included in my income.',
  '- For home expenses my employer required me to work at home. Our agreement could be written or verbal. The costs relate directly to my work.',
  `- I worked at home more than ${federal.values.homeOfficeWorkThreshold.rate} of my working time for at least four consecutive weeks, or I used the space only for employment and regularly and continually met people there in person for work.`,
  '- For the qualifying period I entered electricity, heat, water and reasonable monthly home Internet access. I counted only utilities from condo fees.',
  '- I included eligible maintenance such as cleaning or minor repairs. I excluded work on unrelated rooms. Home office other expenses include rent for the home I live in.',
  '- I excluded mortgage payments and interest, property taxes, home insurance, improvements, furniture, electronics, Internet setup and modem or router rental.',
  '- I divided my share of the work area by the total finished area, including halls, bathrooms and kitchen. For a work-only room I used that percentage.',
  '- For common space I also multiplied by weekly work hours divided by 168. The T777 example uses 40 ÷ 168 × 12% to give 2.9%.',
  '- I entered a percentage from 0 to 100 with up to two decimals. It applies to all my home costs. If maintenance or another cost needs a different share, I must answer no.',
  '- I entered only this job’s income from line 10100 and its deductions from lines 20700 and 21200. All my T777 line 15 costs relate to this job. BrightTax adds them itself.',
].join('\n');

const direct = ['legalFees', 'lodging', 'parking', 'officeSupplies', 'otherExpenses'] as const;
const car = ['fuel', 'maintenance', 'insurance', 'licence', 'other', 'reimbursements'] as const;
const home = ['utilities', 'maintenance', 'other', 'relatedIncome', 'relatedDeductions'] as const;
type Amounts<K extends readonly string[]> = Record<K[number], Cents>;
type Vehicle = Amounts<typeof car> & { workKm: number; totalKm: number };
type Home = Amounts<typeof home> & { employmentUsePercent: Rate };
export type EmploymentExpenses = Amounts<typeof direct> & {
  vehicle: Vehicle | null; homeOffice: Home | null; meetsConditions: boolean;
};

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
  const obj = reader.object(raw, path, [...home, 'employmentUsePercent']);
  if (!obj) return undefined;
  const values = amounts(reader, obj, path, home);
  const percent = reader.get(obj, 'employmentUsePercent');
  if (typeof percent !== 'string' || !/^0*(?:\d{1,2}(?:\.\d{1,2})?|100(?:\.00?)?)$/.test(percent)) {
    return reader.fail(join(path, 'employmentUsePercent'), 'Enter a percentage from 0 to 100 as text with up to two decimals and no percent sign.');
  }
  if (!values) return undefined;
  if (home.every(key => !values[key])) return null;
  return { ...values, employmentUsePercent: parseRate(percent.replace(/^0+(?=\d)/, '') + '%') };
}

export const employmentExpenses: Section<EmploymentExpenses | null> = {
  none: null,
  read(reader, raw, path) {
    if (raw === null) return null;
    const obj = reader.object(raw, path, [...direct, 'vehicle', 'homeOffice', 'meetsConditions']);
    if (!obj) return undefined;
    const values = amounts(reader, obj, path, direct);
    const vehicle = vehicleCosts(reader, reader.get(obj, 'vehicle'), join(path, 'vehicle'));
    const homeOffice = homeCosts(reader, reader.get(obj, 'homeOffice'), join(path, 'homeOffice'));
    const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
    if (!values || vehicle === undefined || homeOffice === undefined || meetsConditions === undefined) return undefined;
    if (!vehicle && !homeOffice && direct.every(key => !values[key])) return null;
    return { ...values, vehicle, homeOffice, meetsConditions };
  },
  reasons: (claim, path) => claim && !claim.meetsConditions ? [reasonAt(join(path, 'meetsConditions'), {
    code: 'EMPLOYMENT_EXPENSE_CONDITIONS', cra: 'T1 line 22900, Guide T4044',
    message: 'Check the employment expense conditions with the CRA. BrightTax needs confirmation for each expense and a single applicable share for home costs.',
  })] : [],
  feeds: () => [],
  warnings: () => [],
};
