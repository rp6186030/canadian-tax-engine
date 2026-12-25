// T2125 E (25) pp. 3, 5–6 and 8, checked 2026-12-24. See docs/business-cca-2025.md.
import { EntryError } from '../entry-error';
import type { BusinessCca } from '../input/sections/businessCca';
import type { BusinessVehicle } from '../input/sections/businessVehicle';
import type { VehicleCca } from '../input/sections/vehicleCcaLease';
import { vehicleInput } from './vehicle-cca-lease';
import { cents, multiplyDivide, subtract } from '../money';
import { ccaBase, ccaMaximum, ccaTotal, whole } from './cca';
import type { RateFile } from '../rate-file';
import { federalRates, show, worksheet, type LineAmount, type Worksheet } from './worksheet';

const input = (key: string) => ({ input: 'businessCca.' + key });

export function equipment9936(form: Worksheet, file: RateFile, cca: BusinessCca | null, vehicle?: BusinessVehicle | null) {
  const year = whole(file, 'businessCcaYearDays');
  const rates = federalRates(file, file.year);
  const purchases: LineAmount[] = [];
  const claims: LineAmount[] = [];
  const area = (part: string) => worksheet(file.year, form.form, part, form.lines);
  function record(row: BusinessCca['classes'][number] | VehicleCca, field: string, days: number) {
    const car = 'passenger' in row;
    const group = car ? vehicleInput : input;
    const source = (key: string) => ({ input: field + '.' + key });
    const sheet = area('Area A, Class ' + row.class);
    const factor = row.class === '10' || row.class === '10.1' ? 'Vehicle' : row.class;
    const { cost, balance, base } = ccaBase(sheet, file, row, field, group('meetsConditions'),
      'Business part from Area B, column 5', 'businessCcaFactor' + factor);
    if (cost) purchases.push(cost);
    const rate = rates.rate('businessCcaRate' + (car ? 'Vehicle' : row.class));
    const limit = ccaMaximum(base, balance, rate.rate, days, year.amount);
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
    area(part).money(line, label, ccaTotal(parts, car ? 'businessVehicle.cca' : 'businessCca.classes'), parts.map(p => show(p.amount)).join(' + '), parts);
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
