// Form T2125 E (25), Area A and Chart C. See docs/vehicle-cca-lease-2025.md.
import federal from '../../../data/2025/federal.json';
import { formatDollars, parseDollars, type Cents } from '../../money';
import { parseRate } from '../../rate';
import { join, type Reader } from '../reader';
import { previousOwnership } from './purchaseQuestions';

const values = federal.values;
const yearDays = Number(values.businessCcaYearDays.multiplier);
const passengerLimit = parseDollars(values.vehicleLimit2025.amount);
const electricLimit = parseDollars(values.vehicleLimit54.amount);
const numbers = ['10', '10.1', '54'] as const;
export type VehicleCca = {
  readonly class: typeof numbers[number];
  readonly passenger: boolean;
  readonly openingUcc: Cents;
  readonly cost: Cents;
  readonly costBeforeTax: Cents;
  readonly days: number;
  readonly claim: Cents | null;
};
export type Lease = {
  readonly charges: Cents;
  readonly deductedBefore: Cents;
  readonly daysLeased: number;
  readonly listPrice: Cents;
  readonly year: number;
};

export function readVehicleCca(reader: Reader, raw: unknown, path: string, otherYear: boolean): VehicleCca | null | undefined {
  if (raw === null) return null;
  const obj = reader.object(raw, path, ['class', 'passenger', 'openingUcc', 'cost', 'costBeforeTax', 'days', 'claim']);
  if (!obj) return undefined;
  const number = reader.choice(obj, 'class', path, numbers);
  const passenger = reader.boolean(obj, 'passenger', path);
  const openingUcc = reader.requiredMoney(obj, 'openingUcc', path);
  const cost = reader.requiredMoney(obj, 'cost', path);
  const costBeforeTax = reader.requiredMoney(obj, 'costBeforeTax', path);
  const claim = reader.money(obj, 'claim', path);
  const days = reader.integer(obj, 'days', openingUcc || cost ? 1 : 0, otherYear ? Number.MAX_SAFE_INTEGER : yearDays,
    `Enter whole days in your fiscal period, from 1 to ${yearDays} for a 2025 claim.`, path);
  if (!number || passenger === undefined || openingUcc === undefined || cost === undefined ||
      costBeforeTax === undefined || days === undefined || claim === undefined) return undefined;
  if (costBeforeTax > cost || (cost && !costBeforeTax)) {
    return reader.fail(join(path, 'costBeforeTax'), 'Enter both purchase costs. The price before tax cannot exceed the total cost.');
  }
  if (openingUcc && cost) return reader.fail(join(path, 'cost'), 'Use either an opening balance or a purchase for this vehicle.');
  if (!openingUcc && !cost) return claim
    ? reader.fail(join(path, 'claim'), 'There is no balance or purchase to claim against.') : null;
  if (!otherYear && number !== '54') {
    if (number === '10.1' && (!passenger || (cost && costBeforeTax <= passengerLimit))) {
      return reader.fail(join(path, 'class'), `Class 10.1 is for passenger vehicles only. In 2025 the price must exceed ${formatDollars(passengerLimit)} before tax.`);
    }
    if (number === '10' && passenger && costBeforeTax > passengerLimit) {
      return reader.fail(join(path, 'class'), 'Use Class 10.1 for a passenger vehicle over the limit, or Class 54 if it qualifies.');
    }
  }
  return { class: number, passenger, openingUcc, cost, costBeforeTax, days, claim };
}

export function readLease(reader: Reader, raw: unknown, path: string, otherYear: boolean): Lease | null | undefined {
  if (raw === null) return null;
  const obj = reader.object(raw, path, ['charges', 'deductedBefore', 'daysLeased', 'listPrice', 'year']);
  if (!obj) return undefined;
  const charges = reader.requiredMoney(obj, 'charges', path);
  const deductedBefore = reader.requiredMoney(obj, 'deductedBefore', path);
  const listPrice = reader.requiredMoney(obj, 'listPrice', path);
  const year = reader.integer(obj, 'year', charges ? 1 : 0, otherYear ? Number.MAX_SAFE_INTEGER : federal.year,
    'Enter the year you entered into the lease, no later than 2025.', path);
  const daysLeased = reader.integer(obj, 'daysLeased', charges ? 1 : 0, Number.MAX_SAFE_INTEGER,
    'Enter the total whole days leased, including earlier years. Count at least one day for a claim.', path);
  if (charges === undefined || deductedBefore === undefined || listPrice === undefined ||
      year === undefined || daysLeased === undefined) return undefined;
  if (!charges) return null;
  if (!listPrice) return reader.fail(join(path, 'listPrice'), 'Enter the manufacturer’s list price for this passenger vehicle.');
  if (!otherYear) {
    const start = Date.parse(String(year).padStart(4, '0') + '-01-01');
    if (daysLeased > (Date.UTC(federal.year + 1, 0, 1) - start) / 86400000) {
      return reader.fail(join(path, 'daysLeased'), 'The days leased exceed the days available since the year the lease began.');
    }
    if (year === federal.year && deductedBefore) {
      return reader.fail(join(path, 'deductedBefore'), 'A lease entered into in 2025 cannot have earlier deductions.');
    }
  }
  return { charges, deductedBefore, listPrice, daysLeased, year };
}

export function deferPurchaseCredit(cca: VehicleCca, businessKm: number, totalKm: number) {
  const rate = parseRate(values.vehiclePassengerUse.rate);
  return cca.passenger && BigInt(businessKm) * rate.denominator < BigInt(totalKm) * rate.numerator;
}

export function vehicleStatements(cca: VehicleCca | null, lease: Lease | null, businessKm: number, totalKm: number, form: 'T2125' | 'T2042' | 'T1163') {
  const use = values.vehiclePassengerUse.rate;
  const statements = [
    'I left vehicle depreciation and lease costs out of any job claim on Form T777, even if I also drove this vehicle for work.',
  ];
  if (lease || cca?.passenger) statements.push(
    'My vehicle is a passenger vehicle in the Guide T4002 table for the year I bought or leased it. Most cars are. For a pickup, van or SUV, I checked its seats and how much I used it to carry goods, equipment or passengers for business.',
  );
  else statements.push(
    'I checked the vehicle definitions in Guide T4002 for the year I bought or leased it. Most cars and station wagons are passenger vehicles.',
    `A pickup or van with up to three seats including the driver is outside that group if I used it more than ${values.vehicleGoodsUse.rate} to carry goods or equipment to earn income.`,
    `A pickup, van or SUV is also outside that group if I used it ${use} or more to carry goods, equipment or passengers to earn income. I checked any special rules that apply, including for pickups at remote or special work sites.`,
  );
  if (lease) {
    statements.push(
      'I leased a passenger vehicle for my business. An electric passenger car counts too. I did not lease it out to anyone else.',
      'I used the year I signed the lease and the manufacturer’s list price. I counted all days leased through the end of this business year, including earlier years.',
      'I entered this period’s full lease charges, including GST, Saskatchewan PST and any insurance or maintenance in the lease. I kept those items out of running costs.',
      'I have no repayment coming from the lease and did not claim back GST/HST on it.',
      `If any deposit was refundable, all my deposits together came to ${formatDollars(parseDollars(values.leaseDeposit.amount))} or less. I can confirm this if I had no refundable deposit.`,
      'If I share the lease, our combined claims stay within the limit for one person.',
    );
    if (lease.year < federal.year) statements.push('I entered all lease payments I deducted in earlier periods, or zero if I deducted none.');
  }
  if (!cca) return statements;
  statements.push(
    'I still owned the vehicle at the end of my business year. I used it in my business and did not rent it out.',
    'I entered amounts for the whole vehicle. BrightTax works out the business share by kilometres. If I share ownership, our combined claims stay within the limit for one owner.',
    cca.days === yearDays ? 'My business ran from January 1 to December 31, 2025.'
      : 'My business started or stopped in 2025. I counted every day it ran, including the first and last, regardless of when I bought the vehicle.',
  );
  if (!cca.passenger) statements.push('My vehicle is outside the passenger vehicle group.');
  if (cca.openingUcc) {
    statements.push(
      `I kept the class and whole-vehicle balance from Area A, column 19 of my 2024 Form ${form === 'T1163' ? 'T2042 or T1175' : form}. This balance covers only this vehicle. If that form shows no balance for it, leave out this claim.`,
      'I subtracted any investment tax credit for it claimed or refunded in 2024 or carried back from 2024. I can confirm this if I had none.',
    );
    if (cca.passenger) statements.push(`If I used it less than ${use} for business in 2024, I also subtracted any GST/HST credit I received on the purchase in 2024.`);
    return statements;
  }
  const overLimit = cca.class === '10.1' || (cca.class === '54' && cca.passenger && cca.costBeforeTax > electricLimit);
  statements.push(
    'I bought the vehicle new or used in 2025 to use in my business, even if I also use it personally. It was ready to use before my business year ended. If I first had it only for personal use, I can leave out this claim.',
    'I entered the full price before tax and before any trade-in. For the full cost, I added the sales taxes I paid to that price.',
    "I bought the vehicle in an ordinary sale at arm's length. The seller and I were unrelated for tax purposes and each acted independently. No transfer postponed tax. " + previousOwnership('it'),
    'I received no government incentive, grant or rebate on the purchase price. GST/HST credits are covered separately.',
    `It is not a taxi, a daily rental vehicle or a freight truck rated over ${values.vehicleFreightRating.multiplier} kg.`,
    deferPurchaseCredit(cca, businessKm, totalKm)
      ? `My business use was below ${use}. I did not subtract any GST/HST credit from the purchase cost for 2025.`
      : overLimit ? 'I did not claim back GST/HST on this purchase.'
        : 'I took any GST/HST I claimed back on this purchase off the full cost.',
  );
  const electric = `fully electric, hydrogen powered or a plug-in hybrid with a battery of at least ${values.vehicleBattery.multiplier} kWh`;
  if (cca.class === '54') statements.push(`Class 54: My vehicle is ${electric}. I did not choose to give up Class 54 treatment.`);
  else {
    statements.push(`My vehicle is not ${electric}.`);
    if (cca.passenger) statements.push(`Class ${cca.class}: The price before tax was ${cca.class === '10' ? 'at most' : 'more than'} ${formatDollars(passengerLimit)}.`);
  }
  if (overLimit) statements.push('I paid both GST and Saskatchewan PST. It does not matter if a trade-in lowered them. If either tax did not apply, I can leave out this claim.');
  return statements;
}
