// T2042, T2125 and T776 E (25), Area A. No immediate expensing or pre-2025 purchases in column 3.
import { farmDollars } from './farm-dollars';
import { EntryError } from '../entry-error';
import type { VehicleCca } from '../input/sections/vehicleCcaLease';
import { vehicleAddition, vehicleProduct } from './vehicle-cca-lease';
import { cents, floorAtZero, minCents, multiplyDivide, subtract, ZERO, type Cents } from '../money';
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
    const form = parts[0]?.ref.form;
    if (form === 'T2042' || form === 'T1175') throw new EntryError(field, 'A total on Form ' + form + ' is too large. '
      + (parts[0]?.ref.part?.startsWith('Calculation A') ? 'Check the farm amounts.' : 'Check vehicle and equipment costs.'));
    if (field.startsWith('businessVehicle.')) {
      throw new EntryError(field, 'A total on Form T2125 is too large. Check vehicle and equipment costs.');
    }
    throw new EntryError(field, 'A total on Form T2125 is too large. Check the equipment amounts.');
  }
  return cents(Number(amount));
}

// T2042, T2125 and T776 endnote 8 applies to eligible new and used purchases.
function column17(sheet: Worksheet, file: RateFile, factorId: string, riip: LineAmount, proceeds?: LineAmount) {
  const net = proceeds ? floorAtZero(subtract(riip.amount, proceeds.amount)) : riip.amount;
  const how = proceeds ? 'Column 12 minus column 16, not below zero,' : 'Column 12';
  const sources = proceeds ? [riip, proceeds] : [riip];
  const label = 'UCC adjustment for current-year additions of RIIPs and ZEVs acquired after 2024';
  const agri = sheet.form === 'T1175';
  const unit = agri ? 'whole dollars' : 'cents';
  if (factorId === 'businessCcaFactor50' || factorId === 'businessCcaFactor54') {
    const top = whole(file, factorId + 'Numerator');
    const bottom = whole(file, factorId + 'Denominator');
    const amount = agri ? farmDollars(net, factorId === 'businessCcaFactor54' ? 'businessVehicle.cca.cost' : 'farming',
      BigInt(top.amount), BigInt(bottom.amount)) : factorId === 'businessCcaFactor54'
      ? vehicleProduct(riip.amount, top.amount, bottom.amount, 'businessVehicle.cca.cost', sheet.form)
      : multiplyDivide(net, top.amount, bottom.amount);
    return sheet.money('17', label, amount,
      `${how} times ${top.amount}/${bottom.amount}, rounded to ${unit}`, [...sources, top, bottom]);
  }
  const factor = federalRates(file, file.year).rate(factorId);
  return sheet.money('17', label, agri
    ? farmDollars(net, 'farming', factor.rate.numerator, factor.rate.denominator) : applyRate(net, factor.rate),
    `${how} times ${factor.rate.text}, rounded to ${unit}`, [...sources, factor]);
}

export function ccaOpening(sheet: Worksheet, file: RateFile, row: VehicleCca | { openingUcc: Cents; additions: Cents },
  field: string, costWorking: string, showZeroOpening = false) {
  const source = (key: string) => ({ input: field + '.' + key });
  const parts: LineAmount[] = [];
  const printed = (value: Cents, key: string) => sheet.form === 'T1175' ? farmDollars(value, field + '.' + key) : value;
  if (row.openingUcc || showZeroOpening) parts.push(sheet.money('2', 'Undepreciated capital cost (UCC) at the start of the year',
    printed(row.openingUcc, 'openingUcc'), 'Adjusted closing balance from 2024', [source('class'), source('openingUcc')]));
  const label = 'Cost of additions in the year (see Areas B and C below)';
  const car = 'passenger' in row;
  const cost = car ? (row.cost ? vehicleAddition(sheet, federalRates(file, file.year), row, label) : null)
    : row.additions ? sheet.money('3', label, printed(row.additions, 'additions'), costWorking, [source('class'), source('additions')]) : null;
  if (cost) parts.push(cost);
  return { parts, cost };
}

export function ccaBase(sheet: Worksheet, file: RateFile, row: VehicleCca | { openingUcc: Cents; additions: Cents },
  field: string, conditions: { input: string }, costWorking: string, factorId: string) {
  const { parts, cost } = ccaOpening(sheet, file, row, field, costWorking);
  const balance = sheet.money('7', 'UCC after additions and dispositions', ccaTotal(parts, field),
    'Opening balance plus purchases. No dispositions', parts);
  const base = ccaAdjusted(sheet, file, balance, cost, field, conditions, factorId);
  return { balance, base, cost };
}

// T4036 and T4002, column 5. Apply the ceiling separately before pooling.
export function dispositionAmount(capitalCost: Cents, proceeds: Cents, sellingExpenses: Cents) {
  return minCents(capitalCost, subtract(proceeds, sellingExpenses));
}

// Schedule 3 Part 3, line 5. Depreciable property cannot give a capital loss.
export function depreciableGain(capitalCost: Cents, proceeds: Cents, sellingExpenses: Cents) {
  return floorAtZero(subtract(floorAtZero(subtract(proceeds, sellingExpenses)), capitalCost));
}

export function dispositionBalance(sheet: Worksheet, parts: LineAmount[], field: string, sale: LineAmount | null,
  hasPropertyAtYearEnd: boolean, claim: Cents | null) {
  const balance = sheet.money('7', 'UCC after additions and dispositions', subtract(ccaTotal(parts, field), sale?.amount ?? ZERO),
    sale ? 'Opening balance plus purchases minus proceeds' : 'Opening balance plus purchases. No dispositions',
    sale ? [...parts, sale] : parts);
  const negative = balance.amount < ZERO;
  const terminal = !hasPropertyAtYearEnd && balance.amount > ZERO;
  if (claim && (negative || terminal)) throw new EntryError(field + '.claim',
    'You cannot claim depreciation in a class with recapture or a terminal loss. Choose zero.');
  return { balance, negative, terminal };
}

// Pass null for a farm with no sale in this class. Omit for the original no-sale worksheets.
export function ccaAdjusted(sheet: Worksheet, file: RateFile, balance: LineAmount, cost: LineAmount | null, field: string,
  conditions: { input: string }, factorId: string, sale?: LineAmount | null) {
  let remaining: LineAmount | undefined;
  let riip: LineAmount | undefined;
  if (cost) {
    remaining = sheet.money('10', 'Cost of remaining additions after immediate expensing', cost.amount,
      'Column 3. No immediate expensing', [cost]);
    riip = sheet.money('12', 'Cost of remaining additions from column 10 that are RIIPs or ZEVs acquired after 2024',
      remaining.amount, factorId === 'businessCcaFactor54' ? 'Zero-emission vehicle acquired after 2024' : 'All additions qualify as RIIPs',
      [remaining, conditions]);
  }
  const ucc = sheet.money('13', 'Remaining UCC after immediate expensing', balance.amount,
    'Column 7. No immediate expensing', [balance]);
  const adjusted = [ucc];
  let reduction: LineAmount | undefined;
  if (riip && remaining) {
    let proceeds: LineAmount | undefined;
    if (sale) {
      // Column 11 is blank. Subtract 10 - 12 first to avoid overflowing an intermediate sum.
      const available = floorAtZero(subtract(sale.amount, subtract(remaining.amount, riip.amount)));
      const line14 = sheet.money('14', sheet.form === 'T776'
        ? 'Proceeds of dispositions available to reduce additions of AIIPs, RIIPs, and ZEVs'
        : 'Proceeds of dispositions available to reduce additions of AIIPs, RIIPs and ZEVs',
        available, 'Column 5 minus column 10 plus column 12, not below zero. Column 11 is blank', [sale, remaining, riip]);
      proceeds = sheet.money('16', 'Proceeds of dispositions available to reduce additions of RIIPs and ZEVs acquired after 2024',
        line14.amount, 'Column 14 minus blank column 11, not below zero', [line14]);
    }
    adjusted.push(column17(sheet, file, factorId, riip, proceeds));
    if (sale !== undefined) {
      const half = federalRates(file, file.year).rate(sheet.form === 'T776' ? 'rentalCcaHalfYear'
        : sheet.form === 'T2125' ? 'businessCcaHalfYear' : 'farmCcaHalfYear');
      const net = floorAtZero(subtract(subtract(remaining.amount, riip.amount), sale?.amount ?? ZERO));
      reduction = sheet.money('18', 'Adjustment for current-year additions subject to the half-year rule', applyRate(net, half.rate),
        `Column 10 minus columns 11, 12 and 5, not below zero, then multiply by ${half.rate.text}. All additions qualify as RIIPs`,
        [remaining, riip, ...(sale ? [sale] : []), half]);
    }
  }
  const working = sale === undefined ? 'Column 13 plus column 17. No half-year reduction' : 'Column 13 plus column 17 minus column 18';
  return sheet.money('19', 'Base amount for CCA', subtract(ccaTotal(adjusted, field), reduction?.amount ?? ZERO),
    riip ? working : 'Column 13. No additions', reduction ? [...adjusted, reduction] : adjusted);
}

// Keep the percentage and any short-year fraction together until the last cent.
export function ccaMaximum(base: LineAmount, balance: LineAmount, rate: Rate, days = 1, year = 1) {
  const numerator = cents(Number(rate.numerator * BigInt(days)));
  const denominator = cents(Number(rate.denominator * BigInt(year)));
  return minCents(balance.amount, multiplyDivide(base.amount, numerator, denominator));
}
