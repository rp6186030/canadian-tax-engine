// Invented entries. T2222, T1, SK428, T1A and T691 E (25). See docs/northern-residents-2025.md.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax, T691_T1_LINES } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(k => [k, false]));
const base = { ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions };
const zero = '0.00';
const max = '90071992547409.91';
const empty = { qualifies: true, daysA: 0, daysB: 0, additionalDaysA: 0, additionalDaysB: 0, travellers: [], board: null };
const trip = { zone: 'A', medical: false, amount: '400.00', expenses: '450.00', airfare: '600.00' };
const traveller = { person: 'you', method: 'standard', othersStandard: zero, othersUsedBenefit: false,
  othersNonMedicalTrips: 0, trips: [trip] };
const travel = { ...empty, travellers: [traveller], travelEligible: true };
const paid = { ...traveller, method: 'benefit' };
const t4a = (box028: string, rest = {}) => ({ t4aSlips: [{ box028, hasOtherBoxes: false, ...rest }] });
const t4 = { box10: 'SK', box14: '50000.00', box16: '2766.75', box16A: null, box18: '820.00', box20: null,
  box22: '7000.00', box24: '50000.00', box26: '50000.00', box28: { cppQpp: false, ei: false, ppip: false },
  box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false };
const gain = (box18: string) => ({ t5Slips: [{ box18, hasOtherBoxesOrCodes: false }] });
const run = (northernResidents: unknown, extras = {}) => calculateReturn({ ...base, northernResidents, ...extras }, files);
function estimate(claim: unknown, extras = {}) {
  const answer = run(claim, extras);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const amount = (line: string, part?: string) => moneyAt(answer.result, { form: 'T2222', line, ...(part ? { part } : {}) });
  const t1 = (line: string) => moneyAt(answer.result, { form: 'T1', line });
  const draft = createDraft(2025);
  draft.lines.push(...answer.result.lines);
  return { ...answer, amount, t1, minimum: checkMinimumTax(draft, files.federal, 't4Slips' in extras) };
}

const input = (name: string) => ({ kind: 'input', name });
const entered = (name: string) => input('northernResidents.' + name);
const rate = (id: string) => ({ kind: 'rate', year: 2025, jurisdiction: 'federal', id });
const previous = (line: string, part?: string) => ({ kind: 'line', ref: { form: 'T2222', line, ...(part ? { part } : {}) } });
const row = (part: string | undefined, line: string, amount: number, label: string, working: string, ...basis: unknown[]) =>
  ({ ref: previous(line, part).ref, value: { kind: 'money', amount }, label, working, basis });
const blank = '. Any other line in this total is blank';
const boardLabel = 'If you worked at a special work site, enter the amount from box 31 of your T4 slip or box 124 of your T4A slip that represents the non-taxable benefits for board and lodging at the special work site. The special work site must be located within 30 kilometres from the nearest point on the boundary of any population centre that has a population of at least 40,000 individuals.';
const col3 = "Enter either the taxable travel benefit or the portion of the individual's $1,200 standard amount for the trip.";
const col4 = 'Enter the amount of travel expenses for each trip taken.';
const col5 = 'Enter the cost of the lowest return airfare.';

test('all T2222 rows, printed labels, workings and sources for both methods and zones', () => {
  // Page 7: (10 + 5) x 11 - 15 and (20 + 10) x 5.50 - 15 each give 150.
  // 20% x 31,000 = 6,200. Page 8: min(400,450,600) + half of min(500,300.01,600)
  // = 550.01 after rounding. Total 850.01. Box 116 is inside 028, 124 adds no income.
  const { result, t1 } = estimate({ ...travel, daysA: 10, additionalDaysA: 5, daysB: 20, additionalDaysB: 10,
    additionalEligible: true, board: { zoneA: '15.00', zoneB: '15.00' }, travellers: [
      { ...traveller, othersStandard: '800.00', othersNonMedicalTrips: 1 },
      { ...paid, person: 'child', trips: [{ ...trip, zone: 'B', medical: true, amount: '500.00', expenses: '300.01' }] },
    ], benefitsEligible: true, noMedicalOverlap: true }, t4a('31000.00', { box116: '500.00', box124: '30.00' }));
  const f = undefined;
  const q = entered('qualifies');
  const extra = entered('additionalEligible');
  const a1 = 'Chart A - Individual 1';
  const a2 = 'Chart A - Individual 2';
  const b1 = 'Chart B - Individual 1 - Trip 1';
  const b2 = 'Chart B - Individual 2 - Trip 1';
  const first = (key: string) => entered('travellers[0].' + key);
  const second = (key: string) => entered('travellers[1].' + key);
  const x = (key: string) => first('trips[0].' + key);
  const y = (key: string) => second('trips[0].' + key);
  const board = input('t4aSlips[0].box124');
  expect(result.lines.filter(r => r.ref.form === 'T2222')).toEqual([
    row(f, '1', 11000, 'Basic residency amount', '10 × $11.00', entered('daysA'), rate('northernDayA'), q),
    row(f, '2', 5500, 'Additional residency amount', '5 × $11.00', entered('additionalDaysA'), rate('northernDayA'), q, extra),
    row(f, '67490', 16500, 'Line 1 plus line 2', '$110.00 + $55.00' + blank, previous('1'), previous('2')),
    row(f, '67507', 1500, boardLabel, 'Zone A share of board and lodging subject to the reduction', entered('board.zoneA'), board),
    row(f, '5', 15000, 'Line 3 minus line 4 (if negative, enter "0")', '$165.00 minus $15.00, not below zero', previous('67490'), previous('67507')),
    row(f, '6', 11000, 'Basic residency amount', '20 × $5.50', entered('daysB'), rate('northernDayB'), q),
    row(f, '7', 5500, 'Additional residency amount', '10 × $5.50', entered('additionalDaysB'), rate('northernDayB'), q, extra),
    row(f, '67520', 16500, 'Line 6 plus line 7', '$110.00 + $55.00' + blank, previous('6'), previous('7')),
    row(f, '67529', 1500, boardLabel, 'Zone B share of board and lodging subject to the reduction', entered('board.zoneB'), board),
    row(f, '10', 15000, 'Line 8 minus line 9 (if negative, enter "0")', '$165.00 minus $15.00, not below zero', previous('67520'), previous('67529')),
    row(f, '11', 30000, 'Line 5 plus line 10', '$150.00 + $150.00' + blank, previous('5'), previous('10')),
    row(f, '12', 620000, 'Enter your net income from line 23600 of your return.', '$31,000.00 × 20%',
      { kind: 'line', ref: { form: 'T1', line: '23600' } }, rate('northernIncomeLimit')),
    row(f, '13', 30000, 'Residency deduction', 'Lesser of $300.00 and $6,200.00', previous('11'), previous('12')),
    row(a1, 'B1', 40000, 'Amount 1:', 'Standard amount allocated on this return', first('person'), first('method'), x('amount')),
    row(a1, 'B2', 80000, 'Amount 2:', 'Standard amount allocated by other claimants', first('othersStandard')),
    row(a1, 'C', 120000, 'Enter the total of all amounts in row B.', '$400.00 + $800.00, maximum $1,200.00',
      previous('B1', a1), previous('B2', a1), rate('northernStandard'), first('othersUsedBenefit')),
    row(b1, '3', 40000, col3, 'Standard amount allocated to this trip', x('amount'), previous('C', a1)),
    row(b1, '4', 45000, col4, 'Travel expenses for this trip', x('expenses')),
    row(b1, '5', 60000, col5, 'Lowest return airfare for this trip', x('airfare')),
    row(b1, 'A', 40000, 'Zone A (Prescribed northern zones)', 'Lowest of $400.00, $450.00 and $600.00',
      previous('3', b1), previous('4', b1), previous('5', b1), x('zone'), x('medical'), q, first('othersNonMedicalTrips'), entered('travelEligible')),
    row(a2, 'B1', 0, 'Amount 1:', 'Taxable travel benefits chosen', second('person'), second('method')),
    row(a2, 'B2', 0, 'Amount 2:', 'Standard amount allocated by other claimants', second('othersStandard')),
    row(a2, 'C', 0, 'Enter the total of all amounts in row B.', '$0.00 + $0.00, maximum $1,200.00',
      previous('B1', a2), previous('B2', a2), rate('northernStandard'), second('othersUsedBenefit')),
    row(b2, '3', 50000, col3, 'Taxable travel benefit for this trip', y('amount'), previous('C', a2), entered('benefitsEligible'),
      input('t4aSlips[0].box028'), input('t4aSlips[0].box116')),
    row(b2, '4', 30001, col4, 'Travel expenses for this trip', y('expenses')),
    row(b2, '5', 60000, col5, 'Lowest return airfare for this trip', y('airfare')),
    row(b2, 'B', 30001, 'Zone B (Prescribed intermediate zones)', 'Lowest of $500.00, $300.01 and $600.00',
      previous('3', b2), previous('4', b2), previous('5', b2), y('zone'), y('medical'), q, second('othersNonMedicalTrips'), entered('travelEligible'), entered('noMedicalOverlap')),
    row('Chart B', 'A', 40000, 'Total', 'Total for Zone A before any reduction', previous('A', b1)),
    row('Chart B', 'B', 30001, 'Total', 'Total for Zone B before any reduction', previous('B', b2)),
    row(f, '67540', 40000, 'Amount A of Chart B', 'Chart B total A', previous('A', 'Chart B')),
    row(f, '67560', 30001, 'Amount B of Chart B', 'Chart B total B', previous('B', 'Chart B')),
    row(f, '15', 15001, 'Amount B of Chart B', '$300.01 × 50%', previous('67560'), rate('northernTravelB')),
    row(f, '16', 55001, 'Travel deduction', '$400.00 + $150.01' + blank, previous('67540'), previous('15')),
    row(f, '17', 30000, 'Residency deduction', 'Line 13', previous('13')),
    row(f, '18', 55001, 'Travel deduction', 'Line 16', previous('16')),
    row(f, '19', 85001, 'Northern residents deductions', '$300.00 + $550.01' + blank, previous('17'), previous('18')),
  ]);
  expect(result.lines.find(r => r.ref.line === '25500')).toEqual({
    ref: { form: 'T1', line: '25500' }, value: { kind: 'money', amount: 85001 },
    label: 'Northern residents deductions (complete Form T2222)', working: 'Form T2222, line 19', basis: [previous('19')],
  });
  expect(['13000', '15000', '23600', '25700', '26000'].map(t1)).toEqual([3100000, 3100000, 3100000, 85001, 3014999]);
});

test('T1 row 66 lowers both taxes and changes the final balance or refund', () => {
  // Example 1 days at $11 twice = $6,424. At $36,424 net, 20% is $7,284.80.
  // Taxable $30,000. Federal 14.5% x 30,000 less 14.5% x 16,129 = 2,011.29.
  // SK 10.5% x 30,000 less 10.5% x 19,491 = 1,103.44. The claim saves 25% x 6,424.
  const claim = { ...empty, daysA: 292, additionalDaysA: 292, additionalEligible: true };
  const income = t4a('36424.00');
  const { t1, outcome, result } = estimate(claim, income);
  expect(['25500', '26000', '42000', '42800'].map(t1)).toEqual([642400, 3000000, 201129, 110344]);
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 311473 });
  expect(estimate(null, income).outcome).toEqual({ kind: 'balanceOwing', amount: 472073 });
  expect(estimate(claim, { ...income, taxInstalments: '4000.00' }).outcome).toEqual({ kind: 'refund', amount: 88527 });
  expect(result.lines).toContainEqual(row('Chart B', 'B', 0, 'Total', 'Total for Zone B before any reduction', entered('travellers')));
  // Example 2: exactly half for both basic and additional days in Zone B.
  expect(estimate({ ...empty, daysB: 292, additionalDaysB: 292, additionalEligible: true }, income).t1('25500')).toBe(321200);
});

test('T691 rows 1 and 62 make a one-cent difference at the minimum tax boundary', () => {
  // $1,000 in Chart B. Taxable = half of G rounded, less 1,000. Regular tax =
  // 20,081.25 + 26% x (168,234.77 - 114,750) - 2,338.71 = 31,648.58 for both.
  // Restore the other half of G at row 23 and 500 at row 80. Minimum =
  // 20.5% x (G - 500 - 177,882) - 1,169.36 = 31,648.58 or 31,648.59.
  const claim = { ...travel, travellers: [{ ...traveller, trips: [{ ...trip, amount: '1000.00', expenses: '1000.00', airfare: '1000.00' }] }] };
  expect(T691_T1_LINES['25500']).toBe('used');
  const { minimum } = estimate(claim, gain('338469.53'));
  expect(minimum.part1).toMatchObject({ 1: 16823477, 62: 100000, 63: 100000, 78: 100000, 80: 50000, 82: 33796953, 103: 3164858 });
  expect(minimum.part3[15]).toBe(3164858);
  expect(minimum.part5[11]).toBe(0);
  expect(run(null, gain('338469.54')).status).toBe('estimate');
  expect(run(claim, gain('338469.54'))).toEqual({ status: 'unsupported', reasons: [{
    field: 'input', code: 'MINIMUM_TAX_OWED', cra: 'Form T691; T1 line 41700',
    message: 'You owe alternative minimum tax (Form T691). BrightTax cannot calculate it yet, so no amount is shown.',
  }] });
});

// A positive trip takes its own minimum even if another trip could absorb more.
test('CRA example 4, per-person methods, two other trips each and a child', () => {
  // T2222 pages 4–5: 750 + 800 (benefit), 400 + 800 (standard), 900 (child).
  const journey = (amount: string, expenses: string, airfare: string) => ({ ...trip, amount, expenses, airfare });
  const claim = { ...travel, benefitsEligible: true, travellers: [
    { ...paid, trips: [journey('1500.00', '1300.00', '750.00'), journey('1500.00', '800.00', '900.00')] },
    { ...traveller, person: 'partner', trips: [journey('400.00', '400.00', '600.00'), journey('800.00', '850.00', '900.00')] },
    { ...traveller, person: 'child', trips: [journey('1200.00', '1500.00', '900.00')] },
  ] };
  const { amount, t1 } = estimate(claim, { t4Slips: [{ ...t4, box32: '4000.00' }] });
  expect([1, 2, 3].map(i => amount('C', `Chart A - Individual ${i}`))).toEqual([0, 120000, 120000]);
  expect(amount('A', 'Chart B - Individual 1 - Trip 2')).toBe(80000);
  expect(t1('25500')).toBe(365000);
  expect(t1('15000')).toBe(5000000);
});

test('unused standard amount, two non-medical trips and three medical trips. Halve the Zone B total once', () => {
  // Two 1¢ trips in B give 1¢, not 2¢. Medical trips in A give 3 x 1¢ more.
  const b = { ...trip, zone: 'B', amount: '0.01' };
  const medical = { ...b, zone: 'A', medical: true };
  const { t1, amount, checklist, minimum } = estimate({ ...travel, noMedicalOverlap: true,
    travellers: [{ ...traveller, trips: [b, b, medical, medical, medical] }] });
  expect([amount('13'), amount('67560'), amount('15'), t1('25500'), t1('26000')]).toEqual([0, 2, 1, 4, 0]);
  expect(minimum.part1).toMatchObject({ 1: -4, 62: 4, 80: 2 });
  expect(checklist).toContainEqual({ field: 'northernResidents', cra: null, code: 'NORTHERN_UNUSED',
    message: 'A traveller has unused standard amount. Allocating more to a trip could increase your travel deduction. Check other claims first.' });
});

test('T4 and T4A benefit and board amounts are pooled separately and never added twice', () => {
  // 100 + 300 is the benefit ceiling. 33/116 are included. 31 + 124 = 11.01:
  // Zone A floors at zero and Zone B keeps 5.50. No reduction if both sites are at least 30 km away.
  const income = { t4Slips: [{ ...t4, box31: '11.00', box32: '100.00', box33: '100.00' }],
    ...t4a('300.00', { box116: '300.00', box124: '0.01' }) };
  const claim = { ...travel, daysA: 1, daysB: 1, benefitsEligible: true, noMedicalOverlap: true,
    travellers: [{ ...paid, trips: [{ ...trip, medical: true }] }], board: { zoneA: '11.01', zoneB: zero } };
  const { t1, result, checklist } = estimate(claim, income);
  expect(['10100', '13000', '15000', '25500'].map(t1)).toEqual([5000000, 30000, 5030000, 40550]);
  expect(result.lines.find(r => r.ref.line === '67507')?.basis).toEqual([
    entered('board.zoneA'), input('t4Slips[0].box31'), input('t4aSlips[0].box124')]);
  expect(result.lines.find(r => r.ref.part === 'Chart B - Individual 1 - Trip 1' && r.ref.line === '3')?.basis.slice(-4))
    .toEqual(['t4Slips[0].box32', 't4Slips[0].box33', 't4aSlips[0].box028', 't4aSlips[0].box116'].map(input));
  expect(checklist.filter(n => n.code === 'NORTHERN_RESIDENTS_CHECK')).toEqual(['box32', 'box33'].map(box => ({
    code: 'NORTHERN_RESIDENTS_CHECK', cra: null, field: 't4Slips[0].' + box,
    message: 'Check the northern residents section for a travel deduction on line 25500. Box 32 already includes the medical travel amount in box 33.',
  })));
  expect(estimate({ ...claim, board: { zoneA: zero, zoneB: zero } }, income).t1('25500')).toBe(41650);
  expect(estimate({ ...claim, board: { zoneA: zero, zoneB: '5.51' } }, income).t1('25500')).toBe(41100);
  expect(estimate({ ...claim, board: null, daysA: 0, daysB: 0 }, income).t1('25500')).toBe(40000);
  invalid({ ...claim, travellers: [...claim.travellers, { ...paid, person: 'other', trips: [{ ...trip, amount: '0.01' }] }] }, 'travellers', income);
  invalid({ ...claim, board: { zoneA: '11.01', zoneB: '0.01' } }, 'board', income);
  invalid({ ...claim, board: null }, 'board', income);
  invalid({ ...claim, daysA: 0 }, 'board', income);
});

// 20% of 54.97, 54.98 and 55.03 rounds to 10.99, 11.00, 11.01.
// The residency claim stops at one day x 11, even if the 6 months span two years.
test.each([[zero, 0, 0], ['54.97', 1099, 1099], ['54.98', 1100, 1100], ['55.03', 1101, 1100]] as const)(
  'line 12 for %s of net income', (income, cap, deduction) => {
    const { amount, t1 } = estimate({ ...empty, daysA: 1, additionalEligible: false, travelEligible: false }, t4a(income));
    expect([amount('12'), amount('13'), t1('25500')]).toEqual([cap, deduction, deduction]);
  });

test('365 total days, 365 additional days, then one extra day', () => {
  // 364 x 22 + 1 x 11 = 8,019. 20% of 50,000 leaves that intact.
  const claim = { ...empty, daysA: 364, daysB: 1, additionalDaysA: 364, additionalDaysB: 1, additionalEligible: true };
  expect(estimate(claim, t4a('50000.00')).t1('25500')).toBe(801900);
  invalid({ ...claim, daysA: 365 }, 'daysB');
  invalid({ ...claim, additionalDaysA: 365 }, 'additionalDaysA');
  invalid({ ...claim, additionalDaysB: 2 }, 'additionalDaysB');
});

test('no claim and all-zero answers keep the estimate, pending qualification ignores unused entries', () => {
  const baseline = estimate(null);
  const none = { ...empty, board: { zoneA: zero, zoneB: zero }, additionalEligible: false, benefitsEligible: false,
    travelEligible: false, noMedicalOverlap: false, travellers: [{ ...paid,
      trips: [{ ...trip, medical: true, amount: zero, expenses: zero, airfare: zero }] }] };
  expect(run(none)).toEqual(run(null));
  expect(run(empty)).toEqual(run(null));
  const later = estimate({ qualifies: false, daysA: -2, travellers: 'ignored' });
  expect(later.result).toEqual(baseline.result);
  expect(later.outcome).toEqual(baseline.outcome);
  expect(later.checklist.filter(n => n.code !== 'NORTHERN_LATER')).toEqual(baseline.checklist);
  expect(later.checklist.filter(n => n.code === 'NORTHERN_LATER')).toEqual([{ field: 'northernResidents', cra: null, code: 'NORTHERN_LATER',
    message: 'This estimate leaves out the northern residents deductions. If you qualify after filing, you can ask the CRA to change your 2025 return.' }]);
  expect(run({ qualifies: false })).toEqual(run({ ...none, qualifies: false }));
  expect(estimate(null, t4a('1.00', { box116: '2.00', box124: '3.00' })).result).toEqual(estimate(null, t4a('1.00')).result);
});

function invalid(claim: unknown, key: string, changes = {}) {
  const answer = run(claim, changes);
  expect(answer.status).toBe('invalid');
  if (answer.status !== 'invalid') return;
  expect(answer.problems.map(problem => problem.field)).toContain(key ? 'northernResidents.' + key : 'northernResidents');
  expect(JSON.stringify(answer)).not.toContain('private-text');
  expect(answer).not.toHaveProperty('outcome');
}

test('wrong types, missing fields, unknown names, sparse traveller or trip and inapplicable answers', () => {
  invalid(undefined, '');
  invalid({}, 'qualifies');
  invalid({ ...empty, 'private-text': true }, '');
  invalid({ ...empty, daysA: 'private-text' }, 'daysA');
  invalid({ ...empty, daysB: 1.5 }, 'daysB');
  invalid({ ...empty, daysA: -1 }, 'daysA');
  invalid({ ...empty, additionalDaysA: 366 }, 'additionalDaysA');
  invalid({ ...empty, daysA: 1, additionalDaysA: 1 }, 'additionalEligible');
  invalid({ ...empty, board: { zoneA: '-1.00', zoneB: null } }, 'board.zoneA');
  invalid({ ...empty, travellers: null }, 'travellers');
  invalid({ ...travel, travellers: new Array(1) }, 'travellers[0]');
  const person = (changes: object) => ({ ...travel, travellers: [{ ...traveller, ...changes }] });
  invalid(person({ trips: new Array(1) }), 'travellers[0].trips[0]');
  for (const key of Object.keys(traveller)) invalid(person({ [key]: 'private-text' }), 'travellers[0].' + key);
  for (const key of Object.keys(trip)) invalid(person({ trips: [{ ...trip, [key]: 'private-text' }] }), 'travellers[0].trips[0].' + key);
  invalid({ ...travel, travelEligible: undefined }, 'travelEligible');
  invalid(person({ method: 'benefit' }), 'benefitsEligible');
  invalid(person({ trips: [{ ...trip, medical: true }] }), 'noMedicalOverlap');
  for (const key of ['box116', 'box124']) {
    const answer = run(null, t4a(zero, { [key]: 'private-text' }));
    expect(answer.status).toBe('invalid');
    expect(JSON.stringify(answer)).not.toContain('private-text');
  }
});

test('one method, one standard limit and two other trips per traveller across returns', () => {
  // 400 + 800.01 exceeds Chart A by one cent. Three non-medical trips exceed two even across zones.
  const person = (changes: object) => ({ ...travel, travellers: [{ ...traveller, ...changes }] });
  invalid(person({ othersStandard: '800.01' }), 'travellers[0].othersStandard');
  invalid(person({ trips: [{ ...trip, amount: '1200.01' }] }), 'travellers[0].othersStandard');
  invalid(person({ othersUsedBenefit: true }), 'travellers[0].method');
  invalid({ ...person({ method: 'benefit', othersStandard: '0.01' }), benefitsEligible: true }, 'travellers[0].method', t4a('400.00'));
  invalid(person({ othersNonMedicalTrips: 2 }), 'travellers[0].trips');
  invalid(person({ othersNonMedicalTrips: -1 }), 'travellers[0].othersNonMedicalTrips');
  invalid(person({ trips: [trip, trip, { ...trip, zone: 'B' }] }), 'travellers[0].trips');
  for (const person of ['you', 'partner', 'child', 'other']) {
    const item = { ...traveller, person };
    const claim = { ...travel, travellers: [item, item], noMedicalOverlap: false, benefitsEligible: false };
    if (person === 'you' || person === 'partner') invalid(claim, 'travellers[1].person');
    else expect(estimate(claim).t1('25500')).toBe(80000); // Two different people, 400 each.
  }
});

test.each([
  ['additionalEligible', 'NORTHERN_ADDITIONAL', 'Leave out additional days unless you maintained and lived in the dwelling and nobody else claims the basic amount there for those days.'],
  ['travelEligible', 'NORTHERN_TRAVEL', 'Check the traveller, trip and cost rules on Form T2222 or remove the trips you cannot confirm.'],
  ['benefitsEligible', 'NORTHERN_BENEFITS', 'Check the taxable travel benefits with the payer. Leave out unconfirmed benefits or use the standard amount if eligible.'],
  ['noMedicalOverlap', 'NORTHERN_MEDICAL', 'No one can claim the same travel costs here and as medical expenses. Check both claims and count each cost only once.'],
])('negative confirmation %s with a claim gives a reason only', (key, code, message) => {
  const claim = { ...travel, daysA: 1, additionalDaysA: 1, additionalEligible: true, noMedicalOverlap: true, benefitsEligible: true,
    travellers: [{ ...paid, trips: [{ ...trip, medical: true }] }], [key]: false };
  expect(run(claim, t4a('400.00'))).toEqual({ status: 'unsupported', reasons: [{
    code, field: 'northernResidents.' + key, message, cra: 'Form T2222',
  }] });
});

test('T1A Part 2 excludes 25500 even when the last dollar of a prior loss no longer helps', () => {
  // 200 of gains gives 100 of taxable gains. 100 on 25300 already uses it all. 11 extra on 25500
  // lowers no tax and is absent from T1A amounts B and E, so there is no new loss to carry over.
  const extras = { ...gain('200.00'), netCapitalLosses: { claimed: '100.00', available: '100.00', meetsConditions: true } };
  const { checklist } = estimate({ ...empty, daysA: 1 }, extras);
  expect(checklist).toContainEqual({ code: 'CAPITAL_LOSS_NORTHERN', field: 'netCapitalLosses.claimed', cra: 'T1 line 25300',
    message: 'With your northern residents deductions, part of your net capital loss claim gives no further reduction in taxable income. You could save that part for later.' });
  expect(checklist.some(note => note.code === 'CAPITAL_LOSS_EXCESS')).toBe(false);
});

test('unsafe totals fail at a field before narrowing to cents', () => {
  // MAX + one cent exceeds safe cents even when a later rate or floor would lower it.
  const big = { ...trip, amount: max, expenses: max, airfare: max };
  const cent = { ...trip, amount: '0.01' };
  const claim = { ...travel, travellers: [{ ...paid, trips: [big] }], benefitsEligible: true };
  const slips = { t4Slips: [{ ...t4, box32: max, box31: max }, { ...t4, box32: '0.01', box31: '0.01' }] };
  invalid({ ...claim, travellers: [{ ...paid, trips: [big, cent] }] }, 'travellers', slips); // combined allocations
  invalid({ ...empty, daysA: 1, daysB: 1, board: { zoneA: max, zoneB: '0.01' } }, 'board', slips);
  const extra = { ...traveller, person: 'child', trips: [cent] };
  invalid({ ...claim, travellers: [...claim.travellers, extra] }, '', slips); // Chart B, A total
  invalid({ ...claim, travellers: [...claim.travellers, { ...extra, trips: [{ ...cent, zone: 'B' }] }] }, '', slips); // row 16
  invalid({ ...claim, daysA: 1, board: { zoneA: zero, zoneB: zero } }, '', slips); // row 19
  invalid(travel, '', { nonCapitalLosses: { claimed: max, available: max, meetsConditions: true } }); // 25700
  invalid({ ...travel, travellers: [{ ...traveller, trips: [big, cent] }] }, 'travellers[0].othersStandard');
  const income = run(travel, { ...t4a(max), ...gain('0.02') });
  expect(income.status).toBe('invalid');
  expect(JSON.stringify(income)).not.toContain(max);
});

// T691 starts with a signed amount. All of 25500 also joins line 22100 at row 78.
test('T691 rejects unsafe signed income and add-backs before returning an estimate', () => {
  const fees = { investmentExpenses: { carryingCharges: max, interestExpenses: zero, otherExpenses: zero, meetsConditions: true } };
  // At zero income row 1 is below -MAX. At $500 row 1 fits but row 78 is MAX + 400.
  for (const changes of [fees, { ...fees, ...t4a('500.00') }]) {
    expect(run(travel, changes)).toEqual({ status: 'invalid', problems: [{ field: 'northernResidents',
      message: 'The claim and other amounts make the minimum tax calculation too large. Check the entries.' }] });
  }
});

test('a negative amount before the 23600 floor leaves row 12 zero and travel unchanged', () => {
  // 23400 = -$10, 23600 = 0. Residency is nil, but 25500 still includes $400.
  const fees = { investmentExpenses: { carryingCharges: '10.00', interestExpenses: zero, otherExpenses: zero, meetsConditions: true } };
  const { amount, t1, minimum, checklist } = estimate({ ...travel, daysB: 365 }, fees);
  expect([t1('23400'), t1('23600'), amount('12'), amount('13'), t1('25500'), minimum.part1[1]]).toEqual([-1000, 0, 0, 0, 40000, -41000]);
  expect(checklist).toContainEqual({ field: 'northernResidents', code: 'NORTHERN_CHECK', cra: null,
    message: 'Check who can use the basic and additional days in your household. For each traveller, compare benefits with the standard amount. You may be able to claim more by dividing the standard amount differently between trips. Keep your Form T2222 records, including airfare evidence.' });
});
