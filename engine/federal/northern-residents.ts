// T2222 E (25), pages 7–8. Checked 2026-12-25. See docs/northern-residents-2025.md.
import federal from '../../data/2025/federal.json';
import type { AddedLine } from '../added-lines';
import { EntryError } from '../entry-error';
import type { SupportedTaxInput } from '../input/types';
import { activeTrip, type NorthernClaim } from '../input/sections/northernResidents';
import { cents, floorAtZero, minCents, subtract, ZERO } from '../money';
import { applyRate } from '../rate';
import { addLines, federalRates, show, worksheet, type LineAmount, type Rates, type Worksheet } from './worksheet';

const entry = (key: string) => ({ input: 'northernResidents.' + key });
const limit = BigInt(Number.MAX_SAFE_INTEGER);
const check = (amount: bigint) => {
  if (amount > limit) throw new EntryError('northernResidents', 'These amounts make the deduction total too large. Check your trips, days and other deductions.');
  return cents(Number(amount));
};
const sum = (rows: LineAmount[]) => check(rows.reduce((n, row) => n + BigInt(row.amount), 0n));

function slipSources(input: SupportedTaxInput, board: boolean) {
  const t4 = board ? ['box31'] as const : ['box32', 'box33'] as const;
  const t4a = board ? ['box124'] as const : ['box028', 'box116'] as const;
  return [
    ...input.t4Slips.flatMap((slip, i) => t4.flatMap(box => slip[box] ? [{ input: `t4Slips[${i}].${box}` }] : [])),
    ...input.t4aSlips.flatMap((slip, i) => t4a.flatMap(box => slip[box] ? [{ input: `t4aSlips[${i}].${box}` }] : [])),
  ];
}

function residency(form: Worksheet, rates: Rates, claim: NorthernClaim, input: SupportedTaxInput, net: LineAmount) {
  const slips = slipSources(input, true);
  const km = federal.values.northernSiteKm.multiplier;
  const population = Number(federal.values.northernPopulation.multiplier).toLocaleString('en-CA');
  function zone(z: 'A' | 'B', first: number, subtotal: string, reduction: string) {
    const daily = rates.amount('northernDay' + z);
    function days(extra: boolean) {
      const key = extra ? `additionalDays${z}` as const : `days${z}` as const;
      const count = claim[key];
      return form.money(String(first + Number(extra)), extra ? 'Additional residency amount' : 'Basic residency amount',
        check(BigInt(count) * BigInt(daily.amount)), `${count} × ${show(daily.amount)}`,
        [entry(key), daily, entry('qualifies'), ...(extra && count ? [entry('additionalEligible')] : [])]);
    }
    const gross = addLines(form, subtotal, `Line ${first} plus line ${first + 1}`, [days(false), days(true)]);
    const key = `zone${z}` as const;
    const board = form.money(reduction,
      `If you worked at a special work site, enter the amount from box 31 of your T4 slip or box 124 of your T4A slip that represents the non-taxable benefits for board and lodging at the special work site. The special work site must be located within ${km} kilometres from the nearest point on the boundary of any population centre that has a population of at least ${population} individuals.`,
      claim.board?.[key] ?? ZERO, `Zone ${z} share of board and lodging subject to the reduction`,
      [entry(claim.board ? 'board.' + key : 'board'), ...slips]);
    return form.money(String(first + 4), `Line ${first + 2} minus line ${first + 3} (if negative, enter "0")`,
      floorAtZero(subtract(gross.amount, board.amount)), `${show(gross.amount)} minus ${show(board.amount)}, not below zero`, [gross, board]);
  }
  const r11 = addLines(form, '11', 'Line 5 plus line 10', [zone('A', 1, '67490', '67507'), zone('B', 6, '67520', '67529')]);
  const rate = rates.rate('northernIncomeLimit');
  const r12 = form.money('12', 'Enter your net income from line 23600 of your return.', applyRate(net.amount, rate.rate),
    `${show(net.amount)} × ${rate.rate.text}`, [net, rate]);
  return form.money('13', 'Residency deduction', minCents(r11.amount, r12.amount),
    `Lesser of ${show(r11.amount)} and ${show(r12.amount)}`, [r11, r12]);
}

function travel(form: Worksheet, rates: Rates, claim: NorthernClaim, input: SupportedTaxInput) {
  const part = (name: string) => worksheet(input.taxYear, 'T2222', name, form.lines);
  const zones: Record<'A' | 'B', LineAmount[]> = { A: [], B: [] };
  const slips = slipSources(input, false);
  const standard = rates.amount('northernStandard');
  for (const [i, traveller] of claim.travellers.entries()) {
    const person = `travellers[${i}]`;
    const id = `Individual ${i + 1}`;
    const a = part('Chart A - ' + id);
    const benefit = traveller.method === 'benefit';
    const own = benefit ? ZERO : check(traveller.trips.reduce((n, trip) => n + BigInt(trip.amount), 0n));
    const b1 = a.money('B1', 'Amount 1:', own, benefit ? 'Taxable travel benefits chosen' : 'Standard amount allocated on this return',
      [entry(person + '.person'), entry(person + '.method'), ...(benefit ? [] : traveller.trips.map((_, j) => entry(`${person}.trips[${j}].amount`)))]);
    const b2 = a.money('B2', 'Amount 2:', traveller.othersStandard, 'Standard amount allocated by other claimants', [entry(person + '.othersStandard')]);
    const c = a.money('C', 'Enter the total of all amounts in row B.', check(BigInt(own) + BigInt(b2.amount)),
      `${show(own)} + ${show(b2.amount)}, maximum ${show(standard.amount)}`, [b1, b2, standard, entry(person + '.othersUsedBenefit')]);
    if (c.amount > standard.amount) throw new EntryError('northernResidents.' + person, 'The shared standard amount exceeds the annual limit.');
    for (const [j, trip] of traveller.trips.entries()) {
      const b = part(`Chart B - ${id} - Trip ${j + 1}`);
      const field = (key: string) => entry(`${person}.trips[${j}].${key}`);
      const col3 = b.money('3', `Enter either the taxable travel benefit or the portion of the individual's ${show(standard.amount).replace(/\.00$/, '')} standard amount for the trip.`,
        trip.amount, benefit ? 'Taxable travel benefit for this trip' : 'Standard amount allocated to this trip',
        [field('amount'), c, ...(benefit && activeTrip(trip) ? [entry('benefitsEligible'), ...slips] : [])]);
      const col4 = b.money('4', 'Enter the amount of travel expenses for each trip taken.', trip.expenses, 'Travel expenses for this trip', [field('expenses')]);
      const col5 = b.money('5', 'Enter the cost of the lowest return airfare.', trip.airfare, 'Lowest return airfare for this trip', [field('airfare')]);
      zones[trip.zone].push(b.money(trip.zone, trip.zone === 'A' ? 'Zone A (Prescribed northern zones)' : 'Zone B (Prescribed intermediate zones)',
        minCents(col3.amount, col4.amount, col5.amount), `Lowest of ${show(col3.amount)}, ${show(col4.amount)} and ${show(col5.amount)}`,
        [col3, col4, col5, field('zone'), field('medical'), entry('qualifies'), entry(person + '.othersNonMedicalTrips'),
          ...(activeTrip(trip) ? [entry('travelEligible'), ...(trip.medical ? [entry('noMedicalOverlap')] : [])] : [])]));
    }
  }
  const chart = part('Chart B');
  const total = (z: 'A' | 'B') => chart.money(z, 'Total', sum(zones[z]), `Total for Zone ${z} before any reduction`,
    zones[z].length ? zones[z] : [entry('travellers')]);
  const a = total('A');
  const b = total('B');
  const r14 = form.money('67540', 'Amount A of Chart B', a.amount, 'Chart B total A', [a]);
  const base = form.money('67560', 'Amount B of Chart B', b.amount, 'Chart B total B', [b]);
  const half = rates.rate('northernTravelB');
  const r15 = form.money('15', 'Amount B of Chart B', applyRate(base.amount, half.rate),
    `${show(base.amount)} × ${half.rate.text}`, [base, half]);
  check(BigInt(r14.amount) + BigInt(r15.amount));
  return addLines(form, '16', 'Travel deduction', [r14, r15]);
}

export const northernDeduction: AddedLine = (input, files) => draft => {
  const claim = input.northernResidents;
  if (!claim?.qualifies) return null;
  const rates = federalRates(files.federal, draft.taxYear);
  const form = worksheet(draft.taxYear, 'T2222', undefined, draft.lines);
  const r13 = residency(form, rates, claim, input, draft.get('T1', '23600'));
  const r16 = travel(form, rates, claim, input);
  const r17 = form.money('17', 'Residency deduction', r13.amount, 'Line 13', [r13]);
  const r18 = form.money('18', 'Travel deduction', r16.amount, 'Line 16', [r16]);
  // Before either the form total or T1 line 25700 narrows to safe cents.
  const prior = ['24400', '24900', '25000', '25200', '25300', '25400'].reduce((n, line) => n + BigInt(draft.find('T1', line)?.amount ?? ZERO), 0n);
  check(prior + BigInt(r17.amount) + BigInt(r18.amount));
  const r19 = addLines(form, '19', 'Northern residents deductions', [r17, r18]);
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('25500',
    'Northern residents deductions (complete Form T2222)', r19.amount, 'Form T2222, line 19', [r19]);
};
