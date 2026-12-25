// T2125 E (25) pp. 3, 5–6 and 8, checked 2026-12-24. See docs/business-cca-2025.md.
import { EntryError } from '../entry-error';
import type { BusinessCca } from '../input/sections/businessCca';
import type { BusinessVehicle } from '../input/sections/businessVehicle';
import type { VehicleCca } from '../input/sections/vehicleCcaLease';
import { vehicleAddition, vehicleInput, vehicleProduct } from './vehicle-cca-lease';
import { cents, minCents, multiplyDivide, subtract, type Cents } from '../money';
import { applyRate } from '../rate';
import type { RateFile } from '../rate-file';
import { federalRates, show, worksheet, type LineAmount, type Worksheet } from './worksheet';

const input = (key: string) => ({ input: 'businessCca.' + key });
function whole(file: RateFile, rateId: string) {
  const value = file.values[rateId];
  if (value?.kind !== 'multiplier' || value.multiplier.denominator !== 1) {
    throw new Error(rateId + ' must be a whole number.');
  }
  return { rateId, jurisdiction: 'federal' as const, amount: value.multiplier.numerator };
}

function total(parts: readonly LineAmount[], field: string): Cents {
  const amount = parts.reduce((sum, part) => sum + BigInt(part.amount), 0n);
  if (amount > BigInt(Number.MAX_SAFE_INTEGER)) {
    if (field.startsWith('businessVehicle.')) throw new EntryError(field, 'A total on Form T2125 is too large. Check vehicle and equipment costs.');
    throw new EntryError(field, 'A total on Form T2125 is too large. Check the equipment amounts.');
  }
  return cents(Number(amount));
}

// Column 16 is zero. Endnote 8 applies to all the additions here, even used equipment that qualifies.
function column17(sheet: Worksheet, file: RateFile, number: string, riip: LineAmount) {
  const label = 'UCC adjustment for current-year additions of RIIPs and ZEVs acquired after 2024';
  if (number === '50' || number === '54') {
    const top = whole(file, 'businessCcaFactor' + number + 'Numerator');
    const bottom = whole(file, 'businessCcaFactor' + number + 'Denominator');
    const amount = number === '54' ? vehicleProduct(riip.amount, top.amount, bottom.amount, 'businessVehicle.cca.cost')
      : multiplyDivide(riip.amount, top.amount, bottom.amount);
    return sheet.money('17', label, amount,
      `Column 12 times ${top.amount}/${bottom.amount}, rounded to cents`, [riip, top, bottom]);
  }
  const factor = federalRates(file, file.year).rate('businessCcaFactor' + (number === '10' || number === '10.1' ? 'Vehicle' : number));
  return sheet.money('17', label, applyRate(riip.amount, factor.rate),
    `Column 12 times ${factor.rate.text}, rounded to cents`, [riip, factor]);
}

export function equipment9936(form: Worksheet, file: RateFile, cca: BusinessCca | null, vehicle?: BusinessVehicle | null) {
  const year = whole(file, 'businessCcaYearDays');
  const rates = federalRates(file, file.year);
  const purchases: LineAmount[] = [];
  const claims: LineAmount[] = [];
  const area = (part: string) => worksheet(file.year, 'T2125', part, form.lines);
  function record(row: BusinessCca['classes'][number] | VehicleCca, field: string, days: number) {
    const car = 'passenger' in row;
    const group = car ? vehicleInput : input;
    const source = (key: string) => ({ input: field + '.' + key });
    const sheet = area('Area A, Class ' + row.class);
    const parts: LineAmount[] = [];
    if (row.openingUcc) parts.push(sheet.money('2', 'Undepreciated capital cost (UCC) at the start of the year',
      row.openingUcc, 'Adjusted closing balance from 2024', [source('class'), source('openingUcc')]));
    const label = 'Cost of additions in the year (see Areas B and C below)';
    const cost = car ? (row.cost ? vehicleAddition(sheet, rates, row, label) : null)
      : row.additions ? sheet.money('3', label, row.additions, 'Business part from Area B, column 5', [source('class'), source('additions')]) : null;
    if (cost) {
      purchases.push(cost);
      parts.push(cost);
    }
    const balance = sheet.money('7', 'UCC after additions and dispositions', total(parts, field),
      'Opening balance plus purchases. No dispositions', parts);
    let riip: LineAmount | undefined;
    if (cost) {
      const remaining = sheet.money('10', 'Cost of remaining additions after immediate expensing', cost.amount,
        'Column 3. No immediate expensing', [cost]);
      riip = sheet.money('12', 'Cost of remaining additions from column 10 that are RIIPs or ZEVs acquired after 2024',
        remaining.amount, row.class === '54' ? 'Zero-emission vehicle acquired after 2024' : 'All additions qualify as RIIPs',
        [remaining, group('meetsConditions')]);
    }
    const ucc = sheet.money('13', 'Remaining UCC after immediate expensing', balance.amount,
      'Column 7. No immediate expensing', [balance]);
    const adjusted = riip ? [ucc, column17(sheet, file, row.class, riip)] : [ucc];
    const base = sheet.money('19', 'Base amount for CCA', total(adjusted, field),
      riip ? 'Column 13 plus column 17. No half-year reduction' : 'Column 13. No additions', adjusted);
    const rate = rates.rate('businessCcaRate' + (car ? 'Vehicle' : row.class));
    // Keep the percentage and short-year fraction together until the last cent.
    const numerator = cents(Number(rate.rate.numerator * BigInt(days)));
    const denominator = cents(Number(rate.rate.denominator * BigInt(year.amount)));
    const limit = minCents(balance.amount, multiplyDivide(base.amount, numerator, denominator));
    if (row.claim !== null && row.claim > limit) {
      throw new EntryError(field + '.claim', 'The claim exceeds the maximum for this class. Choose a smaller amount or use the maximum.');
    }
    const choice = row.claim === null ? 'Maximum claimed' : 'Chosen claim';
    const claimed = sheet.money('21', 'CCA for the year', row.claim ?? limit,
      `${choice}. Limit is column 19 times ${rate.rate.text} times ${days}/${year.amount}, rounded once to cents, up to column 7 (${show(limit)} maximum)`,
      [base, rate, car ? source('days') : input('days'), year, balance, source('claim'), group('meetsConditions')]);
    claims.push(claimed);
    sheet.money('22', 'UCC at the end of the year', subtract(balance.amount, claimed.amount),
      `${show(balance.amount)} minus ${show(claimed.amount)}`, [balance, claimed]);
    return claimed;
  }
  for (const [i, row] of cca?.classes.entries() ?? []) {
    if (cca && (row.openingUcc || row.additions)) record(row, `businessCca.classes[${i}]`, cca.days);
  }
  const car = vehicle?.cca;
  const claimed = car ? record(car, 'businessVehicle.cca', car.days) : null;
  const sum = (part: string, line: string, label: string, parts: LineAmount[]) =>
    area(part).money(line, label, total(parts, car ? 'businessVehicle.cca' : 'businessCca.classes'), parts.map(p => show(p.amount)).join(' + '), parts);
  if (purchases.length) sum('Area B', '9925', 'Total equipment additions in the year: Total of column 5', purchases);
  const ii = sum('Area A', 'ii', 'Total CCA claim for the year: Total of column 21', claims);
  if (claimed && vehicle) {
    const share = multiplyDivide(claimed.amount, cents(vehicle.businessKm), cents(vehicle.totalKm));
    const personal = subtract(claimed.amount, share);
    return form.money('9936', 'Capital cost allowance (CCA)', subtract(ii.amount, personal),
      `Area A amount ii minus ${show(personal)} of personal use. Business share is ${vehicle.businessKm}/${vehicle.totalKm} of vehicle column 21, rounded to cents`,
      [ii, claimed, vehicleInput('businessKm'), vehicleInput('totalKm'), vehicleInput('meetsConditions')]);
  }
  return form.money('9936', 'Capital cost allowance (CCA)', ii.amount,
    'Area A amount ii. Personal use and business-use-of-home CCA are already excluded', [ii, input('meetsConditions')]);
}
