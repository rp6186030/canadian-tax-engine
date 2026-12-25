// T2222 E (25), pages 1–3, 7–8. See docs/northern-residents-2025.md.
import federal from '../../../data/2025/federal.json';
import { formatDollars, parseDollars, ZERO, type Cents } from '../../money';
import type { Obj, Reader } from '../reader';
import { reasonAt, type Section } from '../section';
import type { TaxInput, UnsupportedReason, Warning } from '../types';

export { NORTHERN_QUESTIONS } from './northernQuestions';

const rates = federal.values;
const days = Number(rates.northernYearDays.multiplier);
const tripsAllowed = Number(rates.northernOtherTrips.multiplier);
const standard = parseDollars(rates.northernStandard.amount);

type Trip = {
  zone: 'A' | 'B'; medical: boolean; amount: Cents; expenses: Cents; airfare: Cents;
};
type Traveller = {
  person: 'you' | 'partner' | 'child' | 'other'; method: 'standard' | 'benefit';
  othersStandard: Cents; othersUsedBenefit: boolean; othersNonMedicalTrips: number; trips: Trip[];
};
type Board = { zoneA: Cents; zoneB: Cents };
export type NorthernClaim = {
  qualifies: true; daysA: number; daysB: number; additionalDaysA: number; additionalDaysB: number;
  board: Board | null; travellers: Traveller[]; additionalEligible: boolean; travelEligible: boolean;
  benefitsEligible: boolean; noMedicalOverlap: boolean;
};
type Entry = NorthernClaim | { qualifies: false } | null;

function list<T>(reader: Reader, raw: unknown, path: string, keys: string[], read: (obj: Obj, field: string) => T): T[] {
  const result: T[] = [];
  if (!Array.isArray(raw)) {
    reader.fail(path, 'Enter a list. Use an empty list for none.');
    return result;
  }
  for (let i = 0; i < raw.length; i++) {
    const field = `${path}[${i}]`;
    const obj = reader.object(Object.hasOwn(raw, i) ? raw[i] : undefined, field, keys);
    if (obj) result.push(read(obj, field));
  }
  return result;
}

function readTravellers(reader: Reader, raw: unknown, path: string): Traveller[] {
  const seen = new Set<string>();
  return list<Traveller>(reader, raw, path,
    ['person', 'method', 'othersStandard', 'othersUsedBenefit', 'othersNonMedicalTrips', 'trips'], (obj, field) => {
      const person = reader.choice(obj, 'person', field, ['you', 'partner', 'child', 'other'] as const) ?? 'other';
      if ((person === 'you' || person === 'partner') && seen.has(person)) {
        reader.fail(field + '.person', 'Put all your own trips together and all your partner’s trips together.');
      }
      seen.add(person);
      const method = reader.choice(obj, 'method', field, ['standard', 'benefit'] as const) ?? 'standard';
      const othersStandard = reader.requiredMoney(obj, 'othersStandard', field) ?? ZERO;
      const othersUsedBenefit = reader.boolean(obj, 'othersUsedBenefit', field) ?? false;
      const othersNonMedicalTrips = reader.integer(obj, 'othersNonMedicalTrips', 0, Number.MAX_SAFE_INTEGER,
        'Enter a whole number of trips, zero or more.', field) ?? 0;
      const trips = list<Trip>(reader, reader.get(obj, 'trips'), field + '.trips',
        ['zone', 'medical', 'amount', 'expenses', 'airfare'], (trip, at) => ({
          zone: reader.choice(trip, 'zone', at, ['A', 'B'] as const) ?? 'A',
          medical: reader.boolean(trip, 'medical', at) ?? false,
          amount: reader.requiredMoney(trip, 'amount', at) ?? ZERO,
          expenses: reader.requiredMoney(trip, 'expenses', at) ?? ZERO,
          airfare: reader.requiredMoney(trip, 'airfare', at) ?? ZERO,
        }));
      return { person, method, othersStandard, othersUsedBenefit, othersNonMedicalTrips, trips };
    });
}

const keys = ['qualifies', 'daysA', 'daysB', 'additionalDaysA', 'additionalDaysB', 'board', 'travellers',
  'additionalEligible', 'travelEligible', 'benefitsEligible', 'noMedicalOverlap'];
export const activeTrip = (trip: Trip) => trip.amount > ZERO || trip.expenses > ZERO || trip.airfare > ZERO;

export const northernResidents: Section<Entry> = {
  none: null,
  read(reader, raw, path, otherYear) {
    if (raw === null) return null;
    const obj = reader.object(raw, path, keys);
    if (!obj) return undefined;
    if (!reader.boolean(obj, 'qualifies', path)) return { qualifies: false };
    const count = (key: string) => reader.integer(obj, key, 0, otherYear ? Number.MAX_SAFE_INTEGER : days,
      `Enter a whole number of days from 0 to ${days}.`, path) ?? 0;
    const daysA = count('daysA');
    const daysB = count('daysB');
    const additionalDaysA = count('additionalDaysA');
    const additionalDaysB = count('additionalDaysB');
    if (!otherYear && daysA + daysB > days) reader.fail(path + '.daysB', `Count each day once. Both zones together cannot exceed ${days} days.`);
    for (const [key, extra, basic] of [['additionalDaysA', additionalDaysA, daysA], ['additionalDaysB', additionalDaysB, daysB]] as const) {
      if (extra > basic) reader.fail(path + '.' + key, 'Additional days cannot exceed basic days for this zone.');
    }
    const rawBoard = reader.get(obj, 'board');
    const at = path + '.board';
    const b = rawBoard == null ? null : reader.object(rawBoard, at, ['zoneA', 'zoneB']);
    const board = b ? { zoneA: reader.requiredMoney(b, 'zoneA', at) ?? ZERO, zoneB: reader.requiredMoney(b, 'zoneB', at) ?? ZERO } : null;
    const travellers = readTravellers(reader, reader.get(obj, 'travellers'), path + '.travellers');
    const travel = travellers.some(t => t.trips.some(activeTrip));
    const answer = (key: string, needed: boolean) => needed || reader.get(obj, key) != null
      ? reader.boolean(obj, key, path) ?? false : false;
    const additionalEligible = answer('additionalEligible', !!(additionalDaysA || additionalDaysB));
    const travelEligible = answer('travelEligible', travel);
    const benefitsEligible = answer('benefitsEligible', travellers.some(t => t.method === 'benefit' && t.trips.some(activeTrip)));
    const noMedicalOverlap = answer('noMedicalOverlap', travellers.some(t => t.trips.some(trip => trip.medical && activeTrip(trip))));
    if (!daysA && !daysB && !travel && !board?.zoneA && !board?.zoneB) return null;
    return { qualifies: true, daysA, daysB, additionalDaysA, additionalDaysB, board, travellers,
      additionalEligible, travelEligible, benefitsEligible, noMedicalOverlap };
  },
  reasons(claim, path) {
    if (!claim?.qualifies) return [];
    const reasons: UnsupportedReason[] = [];
    const stop = (key: string, code: string, message: string) => reasons.push(reasonAt(path + '.' + key,
      { code, message, cra: 'Form T2222' }));
    if ((claim.additionalDaysA || claim.additionalDaysB) && !claim.additionalEligible) {
      stop('additionalEligible', 'NORTHERN_ADDITIONAL', 'Leave out additional days unless you maintained and lived in the dwelling and nobody else claims the basic amount there for those days.');
    }
    if (!claim.travelEligible && claim.travellers.some(t => t.trips.some(activeTrip))) {
      stop('travelEligible', 'NORTHERN_TRAVEL', 'Check the traveller, trip and cost rules on Form T2222 or remove the trips you cannot confirm.');
    }
    if (!claim.benefitsEligible && claim.travellers.some(t => t.method === 'benefit' && t.trips.some(activeTrip))) {
      stop('benefitsEligible', 'NORTHERN_BENEFITS', 'Check the taxable travel benefits with the payer. Leave out unconfirmed benefits or use the standard amount if eligible.');
    }
    if (!claim.noMedicalOverlap && claim.travellers.some(t => t.trips.some(trip => trip.medical && activeTrip(trip)))) {
      stop('noMedicalOverlap', 'NORTHERN_MEDICAL', 'No one can claim the same travel costs here and as medical expenses. Check both claims and count each cost only once.');
    }
    return reasons;
  },
  warnings(claim, field) {
    if (!claim) return [];
    if (!claim.qualifies) return [{ field, code: 'NORTHERN_LATER',
      message: 'This estimate leaves out the northern residents deductions. If you qualify after filing, you can ask the CRA to change your 2025 return.' }];
    const notes: Warning[] = [{ field, code: 'NORTHERN_CHECK',
      message: 'Check who can use the basic and additional days in your household. For each traveller, compare benefits with the standard amount. You may be able to claim more by dividing the standard amount differently between trips. Keep your Form T2222 records, including airfare evidence.' }];
    if (claim.travellers.some(t => t.method === 'standard' && !t.othersUsedBenefit && t.trips.some(trip => trip.amount < trip.expenses && trip.amount < trip.airfare)
        && t.trips.reduce((n, trip) => n + BigInt(trip.amount), BigInt(t.othersStandard)) < BigInt(standard))) {
      notes.push({ field, code: 'NORTHERN_UNUSED', message: 'A traveller has unused standard amount. Allocating more to a trip could increase your travel deduction. Check other claims first.' });
    }
    return notes;
  },
  feeds: () => [],
};

export function checkNorthern(reader: Reader, input: TaxInput) {
  const claim = input.northernResidents;
  if (!claim?.qualifies || input.taxYear !== 2025) return;
  const { board, daysA, daysB } = claim;
  const total = (t4: 'box31' | 'box32', t4a: 'box124' | 'box028') =>
    input.t4Slips.reduce((n, s) => n + BigInt(s[t4]), 0n) + input.t4aSlips.reduce((n, s) => n + BigInt(s[t4a] ?? ZERO), 0n);
  const max = BigInt(Number.MAX_SAFE_INTEGER);
  const lodging = total('box31', 'box124');
  if ((daysA || daysB) && lodging && !board) reader.fail('northernResidents.board',
    'Split the board and lodging reduction between zones. Enter 0.00 for a zone with no reduction.');
  if (board && BigInt(board.zoneA) + BigInt(board.zoneB) > max) reader.fail('northernResidents.board',
    'The board and lodging amounts are too large together. Check both zones.');
  else if (board && BigInt(board.zoneA) + BigInt(board.zoneB) > lodging) reader.fail('northernResidents.board',
    'The reduction cannot exceed T4 box 31 and T4A box 124 combined.');
  if (board && ((!daysA && board.zoneA) || (!daysB && board.zoneB))) reader.fail('northernResidents.board',
    'Enter a reduction only for a zone where you claim residency days.');
  let benefits = 0n;
  for (const [i, t] of claim.travellers.entries()) {
    const field = `northernResidents.travellers[${i}]`;
    const trips = t.trips.filter(activeTrip);
    if (!trips.length) {
      if (t.othersStandard || t.othersUsedBenefit || t.othersNonMedicalTrips) reader.fail(field + '.trips',
        'Include only travellers whose trips you are claiming. Enter their trips or remove the traveller.');
      continue;
    }
    const allocation = trips.reduce((n, trip) => n + BigInt(trip.amount), 0n);
    if (t.othersNonMedicalTrips + trips.filter(trip => !trip.medical).length > tripsAllowed) reader.fail(field + '.trips',
      `All claimants together can claim at most ${tripsAllowed} non-medical trips for this person.`);
    if (t.method === 'benefit') benefits += allocation;
    const shared = BigInt(t.othersStandard) + (t.method === 'standard' ? allocation : 0n);
    if (shared > BigInt(standard)) reader.fail(field + '.othersStandard',
      `All claimants together can allocate at most ${formatDollars(standard)} for this person.`);
    if (shared && (t.othersUsedBenefit || t.method === 'benefit')) reader.fail(field + '.method',
      'If anyone uses a travel benefit for this person, nobody can use this person’s standard amount for 2025.');
  }
  if (benefits > max) reader.fail('northernResidents.travellers', 'The travel benefits are too large together. Check the allocations.');
  else if (benefits > total('box32', 'box028')) reader.fail('northernResidents.travellers',
    'Travel benefits allocated to trips cannot exceed T4 box 32 and the travel part of T4A box 028 together.');
}
