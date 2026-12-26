// T2125 E (25) pp. 3, 5–6 and 8, checked 2026-12-24. See docs/business-cca-2025.md.
import { farmDollars } from './farm-dollars';
import { EntryError } from '../entry-error';
import type { BusinessCca } from '../input/sections/businessCca';
import type { BusinessVehicle } from '../input/sections/businessVehicle';
import type { VehicleCca } from '../input/sections/vehicleCcaLease';
import { vehicleInput } from './vehicle-cca-lease';
import { cents, minCents, multiplyDivide, subtract, type Cents } from '../money';
import { ccaBase, ccaMaximum, ccaTotal, whole } from './cca';
import type { RateFile } from '../rate-file';
import type { EquipmentAreas } from './farm-cca';
import { federalRates, show, worksheet, type LineAmount, type Worksheet } from './worksheet';

const input = (key: string) => ({ input: 'businessCca.' + key });

export function claimCca(sheet: Worksheet, file: RateFile, base: LineAmount, balance: LineAmount, rateId: string,
  days: number, claim: Cents | null, field: string, daysSource: { input: string }, conditions: { input: string },
  extra: { input: string }[] = []) {
  const year = whole(file, 'businessCcaYearDays');
  const rate = federalRates(file, file.year).rate(rateId);
  const agri = sheet.form === 'T1175';
  const limit = agri ? minCents(balance.amount, farmDollars(base.amount, field,
    rate.rate.numerator * BigInt(days), rate.rate.denominator * BigInt(year.amount)))
    : ccaMaximum(base, balance, rate.rate, days, year.amount);
  if (agri && claim !== null) claim = farmDollars(claim, field + '.claim');
  if (claim !== null && claim > limit) {
    throw new EntryError(field + '.claim', 'The claim exceeds the maximum for this class. Choose a smaller amount or use the maximum.');
  }
  const choice = claim === null ? 'Maximum claimed' : 'Chosen claim';
  const claimed = sheet.money('21', 'CCA for the year', claim ?? limit,
    `${choice}. Limit is column 19 times ${rate.rate.text} times ${days}/${year.amount}, rounded once to ${agri ? 'whole dollars' : 'cents'}, up to column 7 (${show(limit)} maximum)`,
    [base, rate, daysSource, year, balance, { input: field + '.claim' }, conditions, ...extra]);
  sheet.money('22', 'UCC at the end of the year', subtract(balance.amount, claimed.amount),
    `${show(balance.amount)} minus ${show(claimed.amount)}`, [balance, claimed]);
  return claimed;
}

export function equipment9936(form: Worksheet, file: RateFile, cca: BusinessCca | null, vehicle?: BusinessVehicle | null, areas?: EquipmentAreas, statement = form) {
  const purchases: LineAmount[] = [...areas?.purchases ?? []];
  const claims: LineAmount[] = [...areas?.claims ?? []];
  const farm = areas && form.form !== 'T2125';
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
    const claimed = claimCca(sheet, file, base, balance, 'businessCcaRate' + (car ? 'Vehicle' : row.class),
      days, row.claim, field, car ? source('days') : input('days'), group('meetsConditions'));
    claims.push(claimed);
    return claimed;
  }
  // A T2125 with sales already worked out the equipment classes before line 8230.
  if (cca && (!areas || farm)) {
    for (const [i, row] of cca.classes.entries()) {
      if (row.openingUcc || row.additions) record(row, `businessCca.classes[${i}]`, cca.days);
    }
  }
  const car = vehicle?.cca;
  const claimed = car ? record(car, 'businessVehicle.cca', car.days) : null;
  const sum = (part: string, line: string, label: string, parts: LineAmount[]) =>
    area(part).money(line, label, ccaTotal(parts, farm ? 'farmCca.classes' : car ? 'businessVehicle.cca' : 'businessCca.classes'), parts.map(p => show(p.amount)).join(' + '), parts);
  if (purchases.length) sum('Area B', '9925', 'Total equipment additions in the year: Total of column 5', purchases);
  const ii = sum('Area A', 'ii', 'Total CCA claim for the year: Total of column 21', claims);
  const agri = form.form === 'T1175';
  const label = agri ? 'Capital cost allowance (complete Form T1175)' : 'Capital cost allowance (CCA)';
  if (claimed && vehicle) {
    const share = agri ? farmDollars(claimed.amount, 'businessVehicle.cca', BigInt(vehicle.businessKm), BigInt(vehicle.totalKm))
      : multiplyDivide(claimed.amount, cents(vehicle.businessKm), cents(vehicle.totalKm));
    const personal = subtract(claimed.amount, share);
    return statement.money('9936', label, subtract(ii.amount, personal),
      `Area A amount ii minus ${show(personal)} of personal use. Business share is ${vehicle.businessKm}/${vehicle.totalKm} of vehicle column 21, rounded to ${agri ? 'whole dollars' : 'cents'}`,
      [ii, claimed, vehicleInput('businessKm'), vehicleInput('totalKm'), vehicleInput('meetsConditions')]);
  }
  return statement.money('9936', label, ii.amount,
    'Area A amount ii. Personal use and business-use-of-home CCA are already excluded', [ii, ...cca ? [input('meetsConditions')] : [], ...farm ? [{ input: 'farmCca.meetsConditions' }] : []]);
}
