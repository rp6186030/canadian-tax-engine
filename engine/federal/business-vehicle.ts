// T2125 E (25) pp. 3 and 7, checked 2026-12-24. See docs/business-vehicle-2025.md.
import { farmDollars } from './farm-dollars';
import { EntryError } from '../entry-error';
import type { BusinessVehicle, VehicleCost } from '../input/sections/businessVehicle';
import { cents, minCents, multiplyDivide, ZERO } from '../money';
import type { RateFile } from '../rate-file';
import { chartC } from './vehicle-cca-lease';
import { addLines, federalRates, show, type LineAmount, type Worksheet } from './worksheet';

const input = (key: string) => ({ input: 'businessVehicle.' + key });

function interest(form: Worksheet, file: RateFile, loan: NonNullable<BusinessVehicle['interest']>) {
  const label = 'Interest (use Chart B below)';
  const type = input('interest.vehicle');
  if (loan.vehicle === 'notPassenger') {
    return form.money('Chart A 4', label, loan.amount, 'Chart B does not limit interest on this motor vehicle',
      [input('interest.amount'), type]);
  }

  const paid = form.money('Chart B 17', 'Total interest payable (accrual method) or paid (cash method) in the fiscal period',
    loan.amount, 'Entered on Form ' + form.form, [input('interest.amount')]);
  const limit = federalRates(file, file.year).amount(loan.vehicle === 'passengerAfter2023'
    ? 'businessVehicleInterestAfter2023' : 'businessVehicleInterest2001To2023');
  const divisor = file.values['businessVehicleInterestDays'];
  if (divisor?.kind !== 'multiplier' || divisor.multiplier.denominator !== 1) {
    throw new Error('businessVehicleInterestDays must be a whole number of days.');
  }
  const days = divisor.multiplier.numerator;
  const maximum = form.money('Chart B 18', 'Line 18', multiplyDivide(limit.amount, cents(loan.days), days),
    `(${show(limit.amount)} ÷ ${days}) × ${loan.days} ${loan.days === 1 ? 'day' : 'days'}, rounded once to cents`,
    [type, limit, { rateId: 'businessVehicleInterestDays', jurisdiction: 'federal' }, input('interest.days')]);
  const allowed = form.money('Chart B 19', 'Available interest expense', minCents(paid.amount, maximum.amount),
    `Lesser of ${show(paid.amount)} and ${show(maximum.amount)}`, [paid, maximum]);
  return form.money('Chart A 4', label, allowed.amount, 'Chart B amount 19', [allowed]);
}

function vehicleChart(form: Worksheet, file: RateFile, claim: BusinessVehicle) {
  const { businessKm, totalKm } = claim;
  const agri = form.form === 'T1163';
  const farm = form.form === 'T2042' || agri;
  const business = form.count('Chart A 1', farm ? 'Kilometres you drove in the tax year to earn farming income' : 'Kilometres you drove in the fiscal period that was part of earning business income',
    businessKm, 'Business kilometres', [input('businessKm')]);
  const total = form.count('Chart A 2', farm ? 'Total kilometres you drove in the tax year' : 'Total kilometres you drove in the fiscal period',
    totalKm, 'Total kilometres', [input('totalKm')]);
  const cost = (line: string, label: string, key: VehicleCost) =>
    form.money('Chart A ' + line, label, claim[key], 'Entered on Form ' + form.form, [input(key)]);
  const sum = (line: string, label: string, parts: LineAmount[]) => {
    if (parts.reduce((n, p) => n + BigInt(p.amount), 0n) > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new EntryError('businessVehicle', 'A total on Chart A is too large. Check the vehicle costs.');
    }
    return addLines(form, 'Chart A ' + line, label, parts);
  };
  // All other eligible running expenses fit on row 10, leaving 11 blank.
  const financing: LineAmount[] = [];
  function include(line: LineAmount) {
    if (!agri) return [line];
    financing.push(line);
    return [];
  }
  const costs = sum('12', 'Total motor vehicle expenses', [
    cost('3', 'Fuel and oil', 'fuel'),
    ...(claim.interest ? include(interest(form, file, claim.interest)) : []),
    cost('5', 'Insurance', 'insurance'),
    cost('6', 'Licence and registration', 'licence'),
    cost('7', 'Maintenance and repairs', 'maintenance'),
    ...(claim.lease ? include(chartC(form, file, claim.lease)) : []),
    cost('9', 'Electricity for zero-emission vehicles', 'electricity'),
    cost('10', 'Other expenses (specify):', 'other'),
  ]);
  // Zero total kilometres is valid only when there is nothing to apportion.
  const share = form.money('Chart A 13', 'Business use part',
    totalKm ? multiplyDivide(costs.amount, cents(businessKm), cents(totalKm)) : ZERO,
    totalKm ? `${businessKm}/${totalKm} times ${show(costs.amount)}, rounded once to cents` : 'No shared costs to divide',
    [business, total, costs]);
  const allowed = sum('16', 'Allowable motor vehicle expenses', [
    share, cost('14', 'Business parking fees', 'parking'), cost('15', 'Supplementary business insurance', 'supplementaryInsurance'),
  ]);
  return { business, total, allowed, financing: financing[0] };
}

export function agriVehicle(form: Worksheet, file: RateFile, claim: BusinessVehicle) {
  const { business, total, allowed, financing } = vehicleChart(form, file, claim);
  const conditions = input('meetsConditions');
  const costs = form.money('9819', 'Motor vehicle expenses', farmDollars(allowed.amount, 'businessVehicle'),
    'Chart A amount 16 rounded to whole dollars. Interest and leasing go on line 9829', [allowed, conditions]);
  const loan = financing && form.money('9829', 'Motor vehicle interest and leasing costs',
    farmDollars(financing.amount, 'businessVehicle', BigInt(claim.businessKm), BigInt(claim.totalKm)),
    `${claim.businessKm}/${claim.totalKm} times ${show(financing.amount)}, rounded to whole dollars`,
    [business, total, financing, conditions]);
  return { costs, loan };
}

export function motorVehicleExpenses(form: Worksheet, file: RateFile, claim: BusinessVehicle) {
  const { allowed } = vehicleChart(form, file, claim);
  const farm = form.form === 'T2042';
  return form.money(farm ? '9819' : '9281', 'Motor vehicle expenses (not including CCA) (amount 16 of Chart A)',
    allowed.amount, 'Chart A amount 16', [allowed, input('meetsConditions')]);
}
