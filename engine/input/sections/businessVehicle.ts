// T2125 E (25) p. 7 and Guide T4002 chapter 3, line 9281. See docs/business-vehicle-2025.md.
import federal from '../../../data/2025/federal.json';
import type { Cents } from '../../money';
import { join, type Reader } from '../reader';
import { reasonAt, type Section } from '../section';

const shared = ['fuel', 'insurance', 'licence', 'maintenance', 'electricity', 'other'] as const;
const amounts = [...shared, 'parking', 'supplementaryInsurance'] as const;
const vehicles = ['passengerAfter2023', 'passenger2001To2023', 'notPassenger'] as const;
type Interest = { readonly amount: Cents; readonly days: number; readonly vehicle: typeof vehicles[number] };
export type VehicleCost = typeof amounts[number];
export type BusinessVehicle = Readonly<Record<VehicleCost, Cents>> & {
  readonly businessKm: number;
  readonly totalKm: number;
  readonly interest: Interest | null;
  readonly meetsConditions: boolean;
};

function readInterest(reader: Reader, raw: unknown, path: string, otherYear: boolean) {
  if (raw === null) return null;
  const obj = reader.object(raw, path, ['amount', 'days', 'vehicle']);
  if (!obj) return undefined;
  const amount = reader.requiredMoney(obj, 'amount', path);
  const vehicle = reader.choice(obj, 'vehicle', path, vehicles);
  const max = otherYear ? Number.MAX_SAFE_INTEGER : Number(federal.values.businessVehicleYearDays.multiplier);
  const days = reader.integer(obj, 'days', amount ? 1 : 0, max,
    'Enter whole days in the fiscal period. Include at least one day if you entered interest.', path);
  if (amount === undefined || !vehicle || days === undefined) return undefined;
  return amount ? { amount, days, vehicle } : null;
}

export const businessVehicle: Section<BusinessVehicle | null> = {
  none: null,
  read(reader, raw, path, otherYear) {
    if (raw === null) return null;
    const obj = reader.object(raw, path, [...amounts, 'interest', 'businessKm', 'totalKm', 'meetsConditions']);
    if (!obj) return undefined;
    const values = {} as Record<VehicleCost, Cents>;
    for (const key of amounts) {
      const value = reader.requiredMoney(obj, key, path);
      if (value === undefined) return undefined;
      values[key] = value;
    }
    const km = (key: string) => {
      const value = reader.get(obj, key);
      if (typeof value === 'string' && /^\d+$/.test(value) && Number.isSafeInteger(Number(value))) return Number(value);
      return reader.fail(join(path, key), 'Enter whole kilometres as text. Negative or very large distances are not accepted.');
    };
    const businessKm = km('businessKm');
    const totalKm = km('totalKm');
    const interest = readInterest(reader, reader.get(obj, 'interest'), join(path, 'interest'), otherYear);
    const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
    if (businessKm === undefined || totalKm === undefined || interest === undefined || meetsConditions === undefined) return undefined;
    if (businessKm > totalKm) return reader.fail(join(path, 'businessKm'), 'Business kilometres cannot exceed total kilometres.');
    if (!interest && !amounts.some(k => values[k])) return null;
    if (!totalKm && (interest || shared.some(k => values[k]))) {
      return reader.fail(join(path, 'totalKm'), 'Enter total kilometres above zero to divide vehicle costs between business and other use.');
    }
    return { ...values, businessKm, totalKm, interest, meetsConditions };
  },
  reasons: (claim, path) => claim && !claim.meetsConditions ? [reasonAt(join(path, 'meetsConditions'), {
    code: 'BUSINESS_VEHICLE_CONDITIONS', cra: 'Form T2125, line 9281 and Guide T4002',
    message: 'Check the vehicle costs and records with the CRA or leave out the vehicle claim. BrightTax covers one vehicle and excludes lease costs.',
  })] : [],
  warnings: () => [],
  feeds: () => [],
};

export function businessVehicleConditionsQuestion(claim: Omit<BusinessVehicle, 'meetsConditions'>): string {
  const statements = [
    'I entered reasonable costs for just one vehicle used to earn business income. I kept records for this fiscal period.',
    'I excluded personal trips and commuting from business use, including driving to work for an employer. If my home is the base of my business, trips from home to its clients or work sites count as business trips.',
    'I counted each trip only once, even if I also used the vehicle for a job. I never deducted the same share of a cost twice.',
    "I removed any refunds, rebates, grants or other assistance for these costs. I did not subtract an employer's payments for job trips. If I claimed input tax credits on any of these costs, I entered those costs before GST/HST.",
    'I left out the purchase price, loan principal, improvements and capital cost allowance. I excluded any lease payments and costs bundled into them.',
  ];
  if (claim.interest || shared.some(k => claim[k])) statements.push(
    'My records show the business kilometres and total kilometres driven in this vehicle for the same period. The total includes personal and job trips in it, but no trips in other vehicles.',
    'I entered the full running costs before dividing them by use. BrightTax works out the business share.',
  );
  if (claim.electricity) statements.push('The electricity was for a zero-emission vehicle.');
  if (claim.other) statements.push('Other costs are eligible running expenses with no separate line on Chart A.');
  if (claim.interest) {
    statements.push(
      'I included only interest on money borrowed to buy this vehicle.',
      'I used the vehicle table and definitions in Guide T4002 to choose the type. A pickup, van or SUV can be either type. It depends on its seats, what it carried and how much I used it for business in the year I bought it.',
      `A vehicle bought to use more than ${federal.values.businessVehicleTaxiUseThreshold.rate} as a taxi is not a passenger vehicle. A zero-emission passenger vehicle counts as a passenger vehicle.`,
      'I used interest payable for the fiscal period with the accrual method or interest paid with the cash method.',
    );
    if (claim.interest.vehicle === 'notPassenger') statements.push('The vehicle is a motor vehicle other than a passenger vehicle.');
    else statements.push(
      claim.interest.vehicle === 'passengerAfter2023' ? 'I bought this passenger vehicle after 2023.' : 'I bought this passenger vehicle from 2001 through 2023.',
      'I counted the days in the period for which that interest was payable or paid under my method.',
      'If I share ownership, all owners together stay within the interest limit for one owner.',
    );
  }
  if (claim.parking) statements.push('I entered only business parking fees in full. I left out parking fines.');
  if (claim.supplementaryInsurance) statements.push('I entered the extra premium for business use in full and kept it out of regular insurance.');
  return ['Can you confirm these statements? Answer no if any is false or you are unsure. Check Guide T4002, line 9281.',
    ...statements.map(s => '- ' + s)].join('\n');
}
