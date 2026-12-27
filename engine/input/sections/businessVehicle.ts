// T2125 E (25) p. 7 and Guide T4002 chapter 3, line 9281. See docs/business-vehicle-2025.md.
import federal from '../../../data/2025/federal.json';
import { ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import { reasonAt, type Section } from '../section';
import { deferPurchaseCredit, readLease, readVehicleCca, vehicleStatements, type VehicleCca, type Lease } from './vehicleCcaLease';

const shared = ['fuel', 'insurance', 'licence', 'maintenance', 'electricity', 'other'] as const;
const amounts = [...shared, 'parking', 'supplementaryInsurance'] as const;
const vehicles = ['passengerAfter2023', 'passenger2001To2023', 'notPassenger'] as const;
type Interest = { readonly amount: Cents } & (
  | { readonly vehicle: 'notPassenger'; readonly days?: number }
  | { readonly vehicle: Exclude<typeof vehicles[number], 'notPassenger'>; readonly days: number }
);
export type VehicleCost = typeof amounts[number];
export type BusinessVehicle = Readonly<Record<VehicleCost, Cents>> & {
  readonly businessKm: number;
  readonly totalKm: number;
  readonly interest: Interest | null;
  readonly cca: VehicleCca | null;
  readonly lease: Lease | null;
  readonly meetsConditions: boolean;
};

function readInterest(reader: Reader, raw: unknown, path: string, otherYear: boolean): Interest | null | undefined {
  if (raw === null) return null;
  const obj = reader.object(raw, path, ['amount', 'days', 'vehicle']);
  if (!obj) return undefined;
  const amount = reader.requiredMoney(obj, 'amount', path);
  const vehicle = reader.choice(obj, 'vehicle', path, vehicles);
  // T4002 p54. Only passenger vehicles use Chart B. Keep validating days in older files.
  if (vehicle === 'notPassenger' && reader.get(obj, 'days') == null) {
    return amount === undefined ? undefined : amount ? { amount, vehicle } : null;
  }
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
    const obj = reader.object(raw, path, [...amounts, 'cca', 'lease', 'interest', 'businessKm', 'totalKm', 'meetsConditions']);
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
    // Older entries lack both keys. A partial pair is a missing answer.
    const legacy = !Object.hasOwn(obj, 'cca') && !Object.hasOwn(obj, 'lease');
    const cca = legacy ? null : readVehicleCca(reader, reader.get(obj, 'cca'), join(path, 'cca'), otherYear);
    const lease = legacy ? null : readLease(reader, reader.get(obj, 'lease'), join(path, 'lease'), otherYear);
    if (cca === undefined || lease === undefined) return undefined;
    const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
    if (businessKm === undefined || totalKm === undefined || interest === undefined || meetsConditions === undefined) return undefined;
    if (businessKm > totalKm) return reader.fail(join(path, 'businessKm'), 'Business kilometres cannot exceed total kilometres.');
    if (lease && (cca || interest)) {
      return reader.fail(join(path, 'lease'), 'You cannot claim loan interest or depreciation on a leased vehicle.');
    }
    if (cca && interest && !otherYear) {
      if (cca.passenger !== (interest.vehicle !== 'notPassenger') || (cca.cost && interest.vehicle === 'passenger2001To2023')) {
        return reader.fail(join(path, 'interest.vehicle'), 'Check that the vehicle type and purchase year agree with the depreciation claim.');
      }
      if (interest.vehicle !== 'notPassenger' && interest.days > cca.days) return reader.fail(join(path, 'interest.days'), 'Interest days cannot exceed the business year.');
    }
    if (!interest && !lease && !amounts.some(k => values[k]) && (!cca || (!meetsConditions && cca.claim === ZERO))) return null;
    if (!totalKm && (cca || lease || interest || shared.some(k => values[k]))) {
      return reader.fail(join(path, 'totalKm'), 'Enter total kilometres above zero to divide vehicle costs between business and other use.');
    }
    return { ...values, businessKm, totalKm, interest, cca, lease, meetsConditions };
  },
  reasons: (claim, path) => claim && !claim.meetsConditions ? [reasonAt(join(path, 'meetsConditions'), {
    code: 'BUSINESS_VEHICLE_CONDITIONS', cra: 'Form T2125, lines 9281 and 9936 and Guide T4002',
    message: 'Check the costs and records for one vehicle with the CRA. You can leave out depreciation or lease costs and still claim separate running costs.',
  })] : [],
  warnings: (entry, field) => entry?.cca ? [{ field: join(field, 'cca'), code: 'VEHICLE_CCA_BALANCE',
    message: 'Keep the whole balance in column 22 for next year. A higher claim up to the maximum may reduce tax or CPP now and leave less for later.'
      + (deferPurchaseCredit(entry.cca, entry.businessKm, entry.totalKm)
        ? ' Subtract any GST/HST credit received on the vehicle purchase in 2025 from the opening balance for 2026.' : ''),
  }] : [],
  feeds: () => [],
};

export function businessVehicleConditionsQuestion(claim: Omit<BusinessVehicle, 'meetsConditions'>, form: 'T2125' | 'T2042' | 'T1163' = 'T2125'): string {
  const statements = [
    'I entered reasonable costs for just one vehicle used to earn business income. I kept records for this fiscal period.',
    form !== 'T2125'
      ? 'I excluded personal trips and commuting. If I lived off the farm, I left out trips between home and the farm. Trips to get farm supplies or parts or to deliver grain count.'
      : 'I excluded personal trips and commuting from business use, including driving to work for an employer. If my home is the base of my business, trips from home to its clients or work sites count as business trips.',
    'I counted each trip only once, even if I also used the vehicle for a job. I never deducted the same share of a cost twice.',
  ];
  if (form !== 'T2125') statements.push('I used only farm trips for business kilometres. I left farm machinery out of this chart and did not count any vehicle costs again on lines 9760 or 9764.');
  if (claim.interest || amounts.some(k => claim[k])) statements.push(
    claim.cca || claim.lease
      ? "For running costs, I took off refunds, rebates, grants and other assistance. I left out GST/HST I claimed back. I did not subtract an employer's payments for job trips."
      : "I removed any refunds, rebates, grants or other assistance for these costs. I did not subtract an employer's payments for job trips. If I claimed input tax credits on any of these costs, I entered those costs before GST/HST.",
    claim.cca || claim.lease
      ? 'I kept purchases, loan principal, improvements, depreciation, lease payments and costs bundled into them out of running costs.'
      : 'I left out the purchase price, loan principal, improvements and capital cost allowance. I excluded any lease payments and costs bundled into them.',
  );
  const running = claim.interest || shared.some(k => claim[k]);
  if (running || claim.cca || claim.lease) statements.push(
    'My records show the business kilometres and total kilometres driven in this vehicle for the same period. The total includes personal and job trips in it, but no trips in other vehicles.',
  );
  if (running) statements.push('I entered the full running costs before dividing them by use. BrightTax works out the business share.');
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
  if (claim.cca || claim.lease) statements.push(...vehicleStatements(claim.cca, claim.lease, claim.businessKm, claim.totalKm, form));
  return [form === 'T1163'
    ? 'Can you confirm these statements? Answer no if any is false or you are unsure. Check Guide RC4060, lines 9819 and 9829 and chapter 4.'
    : claim.cca || claim.lease
    ? 'Can you confirm these statements? Answer no if any is false or you are unsure. Check Guide T4002, chapters 3 and 4. You can leave out the lease or depreciation claim and keep separate running costs.'
    : `Can you confirm these statements? Answer no if any is false or you are unsure. Check Guide T4002, line ${form !== 'T2125' ? '9819' : '9281'}.`,
    ...statements.map(s => '- ' + s)].join('\n');
}
