// T2042, T2125 and T776 E (25), Area A. No dispositions, immediate expensing or pre-2025 purchases in column 3.
import { EntryError } from '../entry-error';
import type { VehicleCca } from '../input/sections/vehicleCcaLease';
import { vehicleAddition, vehicleProduct } from './vehicle-cca-lease';
import { cents, minCents, multiplyDivide, type Cents } from '../money';
import { applyRate, type Rate } from '../rate';
import type { RateFile } from '../rate-file';
import { federalRates, type LineAmount, type Worksheet } from './worksheet';

export function whole(file: RateFile, rateId: string) {
  const value = file.values[rateId];
  if (value?.kind !== 'multiplier' || value.multiplier.denominator !== 1) {
    throw new Error(rateId + ' must be a whole number.');
  }
  return { rateId, jurisdiction: 'federal' as const, amount: value.multiplier.numerator };
}

export function ccaTotal(parts: readonly LineAmount[], field: string): Cents {
  const amount = parts.reduce((sum, part) => sum + BigInt(part.amount), 0n);
  if (amount > BigInt(Number.MAX_SAFE_INTEGER)) {
    if (field.startsWith('rentalIncome.')) {
      throw new EntryError(field, 'A total on Form T776 is too large. Check the rental property amounts.');
    }
    if (parts[0]?.ref.form === 'T2042') throw new EntryError(field, 'A total on Form T2042 is too large. Check vehicle and equipment costs.');
    if (field.startsWith('businessVehicle.')) {
      throw new EntryError(field, 'A total on Form T2125 is too large. Check vehicle and equipment costs.');
    }
    throw new EntryError(field, 'A total on Form T2125 is too large. Check the equipment amounts.');
  }
  return cents(Number(amount));
}

// Column 16 is zero. Endnote 8 applies to all the additions here, even used equipment that qualifies.
function column17(sheet: Worksheet, file: RateFile, factorId: string, riip: LineAmount) {
  const label = 'UCC adjustment for current-year additions of RIIPs and ZEVs acquired after 2024';
  if (factorId === 'businessCcaFactor50' || factorId === 'businessCcaFactor54') {
    const top = whole(file, factorId + 'Numerator');
    const bottom = whole(file, factorId + 'Denominator');
    const amount = factorId === 'businessCcaFactor54'
      ? vehicleProduct(riip.amount, top.amount, bottom.amount, 'businessVehicle.cca.cost', sheet.form)
      : multiplyDivide(riip.amount, top.amount, bottom.amount);
    return sheet.money('17', label, amount,
      `Column 12 times ${top.amount}/${bottom.amount}, rounded to cents`, [riip, top, bottom]);
  }
  const factor = federalRates(file, file.year).rate(factorId);
  return sheet.money('17', label, applyRate(riip.amount, factor.rate),
    `Column 12 times ${factor.rate.text}, rounded to cents`, [riip, factor]);
}

export function ccaBase(sheet: Worksheet, file: RateFile, row: VehicleCca | { openingUcc: Cents; additions: Cents },
  field: string, conditions: { input: string }, costWorking: string, factorId: string) {
  const source = (key: string) => ({ input: field + '.' + key });
  const parts: LineAmount[] = [];
  if (row.openingUcc) parts.push(sheet.money('2', 'Undepreciated capital cost (UCC) at the start of the year',
    row.openingUcc, 'Adjusted closing balance from 2024', [source('class'), source('openingUcc')]));
  const label = 'Cost of additions in the year (see Areas B and C below)';
  const car = 'passenger' in row;
  const cost = car ? (row.cost ? vehicleAddition(sheet, federalRates(file, file.year), row, label) : null)
    : row.additions ? sheet.money('3', label, row.additions, costWorking, [source('class'), source('additions')]) : null;
  if (cost) parts.push(cost);
  const balance = sheet.money('7', 'UCC after additions and dispositions', ccaTotal(parts, field),
    'Opening balance plus purchases. No dispositions', parts);
  let riip: LineAmount | undefined;
  if (cost) {
    const remaining = sheet.money('10', 'Cost of remaining additions after immediate expensing', cost.amount,
      'Column 3. No immediate expensing', [cost]);
    riip = sheet.money('12', 'Cost of remaining additions from column 10 that are RIIPs or ZEVs acquired after 2024',
      remaining.amount, car && row.class === '54' ? 'Zero-emission vehicle acquired after 2024' : 'All additions qualify as RIIPs',
      [remaining, conditions]);
  }
  const ucc = sheet.money('13', 'Remaining UCC after immediate expensing', balance.amount,
    'Column 7. No immediate expensing', [balance]);
  const adjusted = riip ? [ucc, column17(sheet, file, factorId, riip)] : [ucc];
  const base = sheet.money('19', 'Base amount for CCA', ccaTotal(adjusted, field),
    riip ? 'Column 13 plus column 17. No half-year reduction' : 'Column 13. No additions', adjusted);
  return { balance, base, cost };
}

// Keep the percentage and any short-year fraction together until the last cent.
export function ccaMaximum(base: LineAmount, balance: LineAmount, rate: Rate, days = 1, year = 1) {
  const numerator = cents(Number(rate.numerator * BigInt(days)));
  const denominator = cents(Number(rate.denominator * BigInt(year)));
  return minCents(balance.amount, multiplyDivide(base.amount, numerator, denominator));
}
