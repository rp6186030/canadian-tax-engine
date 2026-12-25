// T2125 E (25), Area A and Chart C. Sources and examples in docs/vehicle-cca-lease-2025.md.
import { farmDollars } from './farm-dollars';
import { EntryError } from '../entry-error';
import type { Lease, VehicleCca } from '../input/sections/vehicleCcaLease';
import { add, cents, maxCents, minCents, multiplyDivide, subtract, type Cents } from '../money';
import { applyRate } from '../rate';
import type { RateFile } from '../rate-file';
import { UnsupportedError } from '../unsupported-error';
import { federalRates, show, worksheet, type Rates, type Worksheet } from './worksheet';

export const vehicleInput = (key: string) => ({ input: 'businessVehicle.' + key });

// Class 54 and some prior-year lease ratios can exceed one. Check before narrowing to cents.
export function vehicleProduct(value: Cents, factor: Cents, divisor: Cents, field: string, form: string) {
  const product = BigInt(value) * BigInt(factor);
  if ((product + BigInt(divisor) / 2n) / BigInt(divisor) > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new EntryError(field, 'A vehicle amount on Form ' + form + ' is too large. Check the costs.');
  }
  return multiplyDivide(value, factor, divisor);
}

// All prescribed bases are whole dollars. Each tax is exact to cents on these amounts.
function taxed(rates: Rates, id: string) {
  const base = rates.amount(id);
  const gst = rates.rate('vehicleGst');
  const pst = rates.rate('vehiclePst');
  return { beforeTax: base.amount, amount: add(base.amount, applyRate(base.amount, gst.rate), applyRate(base.amount, pst.rate)),
    sources: [base, gst, pst] };
}

export function vehicleAddition(sheet: Worksheet, rates: Rates, car: VehicleCca, label: string) {
  const sources = ['class', 'passenger', 'costBeforeTax', 'cost'].map(key => vehicleInput('cca.' + key));
  const cap = car.class === '10.1' ? taxed(rates, 'vehicleLimit2025')
    : car.passenger && car.class === '54' ? taxed(rates, 'vehicleLimit54') : null;
  // A personal trade-in can reduce both taxes. Only zero tax contradicts
  // the confirmation without knowing the trade-in allowance (RC4022 and PST-18).
  if (cap && car.costBeforeTax > cap.beforeTax && car.cost === car.costBeforeTax) {
    throw new UnsupportedError({
      code: 'VEHICLE_CCA_TAXES', field: 'businessVehicle.cca.cost', cra: 'Guide T4002, Chapter 4, Classes 10.1 and 54',
      message: 'The full cost includes no sales tax. Add the GST and Saskatchewan PST you paid. If either tax did not apply, leave out vehicle depreciation.',
    });
  }
  const amount = cap ? minCents(car.cost, cap.amount) : car.cost;
  return sheet.money('3', label, sheet.form === 'T1175' ? farmDollars(amount, 'businessVehicle.cca.cost') : amount,
    cap ? `Whole vehicle from Area B, column 5. Lesser of cost and ${show(cap.amount)} including GST and PST`
      : 'Whole vehicle from Area B, column 5. No cost limit for this class and type',
    [...sources, ...(cap?.sources ?? []), vehicleInput('meetsConditions')]);
}

export function chartC(form: Worksheet, file: RateFile, lease: Lease) {
  const sheet = worksheet(file.year, form.form, 'Chart C', form.lines);
  const rates = federalRates(file, file.year);
  const input = (key: string) => vehicleInput('lease.' + key);
  const band = lease.year < 2022 ? 'Before2022' : String(lease.year);
  const price = taxed(rates, 'leaseList' + band);
  const monthly = taxed(rates, 'leaseMonthly' + band);
  const capital = taxed(rates, 'vehicleLimit' + band);
  const fraction = rates.rate('leasePriceRate');
  const days = file.values['leaseDays'];
  if (days?.kind !== 'multiplier' || days.multiplier.denominator !== 1) throw new Error('Expected whole lease days.');
  const divisor = days.multiplier.numerator;
  const charges = sheet.money('20', 'Total lease charges incurred in your current fiscal period for the vehicle',
    lease.charges, 'Entered on Form ' + form.form, [input('charges')]);
  const prior = sheet.money('21', 'Total lease payments deducted before your current fiscal period for the vehicle',
    lease.deductedBefore, 'Entered on Form ' + form.form, [input('deductedBefore')]);
  const count = sheet.count('22', 'Total number of days the vehicle was leased in your current and previous fiscal periods',
    lease.daysLeased, 'Cumulative days leased', [input('daysLeased')]);
  const list = sheet.money('23', "Manufacturer's list price", lease.listPrice, 'Entered on Form ' + form.form, [input('listPrice')]);
  const denominator = sheet.money('24', 'Line 24', applyRate(maxCents(list.amount, price.amount), fraction.rate),
    `Greater of amount 23 and ${show(price.amount)} including GST and PST, times ${fraction.rate.text}, rounded to cents`,
    [list, input('year'), ...price.sources, fraction]);
  const maximum = sheet.money('25', 'Line 25', multiplyDivide(monthly.amount, cents(lease.daysLeased), divisor),
    `${show(monthly.amount)} including GST and PST times amount 22 divided by ${divisor}, rounded to cents`,
    [input('year'), ...monthly.sources, count, { rateId: 'leaseDays', jurisdiction: 'federal' }]);
  if (prior.amount > maximum.amount) {
    throw new EntryError('businessVehicle.lease.deductedBefore', 'Earlier deductions exceed the cumulative lease limit. Check the lease year, days and previous deductions.');
  }
  const remaining = sheet.money('26', 'Line 26', subtract(maximum.amount, prior.amount),
    'Amount 25 minus amount 21', [maximum, prior]);
  const allowed = sheet.money('27', 'Line 27', vehicleProduct(charges.amount, capital.amount, denominator.amount, 'businessVehicle.lease.charges', form.form),
    `${show(capital.amount)} including GST and PST times amount 20 divided by amount 24, rounded to cents`,
    [input('year'), ...capital.sources, charges, denominator]);
  const eligible = sheet.money('28', 'Eligible leasing cost', minCents(remaining.amount, allowed.amount),
    'Lesser of amounts 26 and 27', [remaining, allowed]);
  return form.money('Chart A 8', 'Leasing (use Chart C below)', eligible.amount, 'Chart C amount 28', [eligible]);
}
