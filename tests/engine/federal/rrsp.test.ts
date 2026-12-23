// Expected answers are worked by hand from Schedule 7 (5000-S7 E (25)) pages 1 to 4. None were
// copied from the engine.
import { describe, expect, test } from 'vitest';
import { calculateRrsp } from '../../../engine/federal/rrsp';
import type { SupportedTaxInput } from '../../../engine/input/types';
import { formatDollars } from '../../../engine/money';
import { createResult, type ResultLine } from '../../../engine/result';
import { person, shown } from './helpers';

type Entry = { unused?: string; first?: string; second?: string; limit?: string; deduct?: string | null };

function supported(rrsp: Entry | null): SupportedTaxInput {
  const check = person([{ box14: '50000.00' }], {
    rrsp: rrsp === null ? null : {
      unusedContributions: rrsp.unused ?? '0.00',
      contributionsMar4ToDec31of2025: rrsp.first ?? '0.00',
      contributionsJan1ToMar2of2026: rrsp.second ?? '0.00',
      deductionLimit: rrsp.limit ?? '0.00',
      amountToDeduct: rrsp.deduct ?? null,
    },
  });
  if (check.status !== 'supported') throw new Error(JSON.stringify(check));
  return check.input;
}

function rrsp(entry: Entry | null) {
  const result = calculateRrsp(supported(entry));
  createResult(result.lines);
  const part = (name: string) => shown(result.lines.filter(line => line.ref.part === name));
  return {
    lines: result.lines,
    part,
    deduction: formatDollars(result.deduction.amount),
    carry: result.carryforward === null ? null : formatDollars(result.carryforward.amount),
  };
}

// Each line as [name, label, value, working, sources].
function dump(lines: readonly ResultLine[]) {
  const name = (ref: ResultLine['ref']) => [ref.form, ref.part, ref.line].filter(Boolean).join(' ');
  return lines.map(line => [
    name(line.ref), line.label,
    line.value.kind === 'money' ? formatDollars(line.value.amount) : line.value.count,
    line.working,
    line.basis.map(basis => basis.kind === 'line' ? name(basis.ref)
      : basis.kind === 'input' ? `input ${basis.name}` : `rate ${basis.year} ${basis.jurisdiction} ${basis.id}`),
  ]);
}

describe('Page 1: the schedule is not completed when everything is deducted', () => {
  test('no RRSP amounts entered', () => {
    expect(rrsp(null)).toMatchObject({ lines: [], deduction: '$0.00', carry: null });
  });

  test.each([
    ['all zero', {}, '$0.00'],
    ['under the limit', { first: '3000.00', second: '1000.00', limit: '10000.00' }, '$4,000.00'],
    ['exactly at the limit', { first: '3000.00', second: '1000.00', limit: '4000.00' }, '$4,000.00'],
    ['with unused from earlier years', { unused: '500.00', first: '1000.00', limit: '1500.00' }, '$1,500.00'],
    ['all chosen', { first: '2000.00', limit: '5000.00', deduct: '2000.00' }, '$2,000.00'],
  ] satisfies [string, Entry, string][])('%s', (_name, entry, deduction) => {
    expect(rrsp(entry)).toMatchObject({ lines: [], deduction, carry: null });
  });
});

describe('Parts A to D', () => {
  test('the deduction limit binds, with all three contribution lines in cents', () => {
    const result = rrsp({ unused: '100.11', first: '200.22', second: '300.33', limit: '250.00' });
    expect(result.part('Part A')).toEqual({ 1: '$100.11', 2: '$200.22', 3: '$300.33', 4: '$500.55', 5: '$600.66' });
    expect(result.part('Part B')).toEqual({ 6: '$600.66', 9: '$0.00', 10: '$600.66' });
    expect(result.part('Part C')).toEqual({
      11: '$250.00', 13: '$250.00', 14: '$600.66', 16: '$600.66', 17: '$250.00', 18: '$250.00', 19: '$250.00', 20: '$250.00',
    });
    expect(result.part('Part D')).toEqual({ 21: '$600.66', 22: '$250.00', 23: '$350.66' });
    expect(result).toMatchObject({ deduction: '$250.00', carry: '$350.66' });
  });

  test('limit one cent below the contributions leaves one cent to carry forward', () => {
    const result = rrsp({ first: '4000.00', limit: '3999.99' });
    expect(result).toMatchObject({ deduction: '$3,999.99', carry: '$0.01' });
  });

  test('zero limit: nothing deducted, everything carried forward', () => {
    const result = rrsp({ unused: '100.00', first: '900.00', limit: '0.00' });
    expect(result.part('Part C')).toMatchObject({ 17: '$0.00', 18: '$0.00', 20: '$0.00' });
    expect(result).toMatchObject({ deduction: '$0.00', carry: '$1,000.00' });
  });

  // Line 16 (contributions) is the lesser on line 17, and a smaller amount is chosen.
  test('a smaller deduction than the contributions allow', () => {
    const result = rrsp({ first: '5000.00', limit: '8000.00', deduct: '1500.00' });
    expect(result.part('Part C')).toMatchObject({ 13: '$8,000.00', 16: '$5,000.00', 17: '$5,000.00', 18: '$1,500.00', 20: '$1,500.00' });
    expect(result).toMatchObject({ deduction: '$1,500.00', carry: '$3,500.00' });
  });

  test('choosing exactly the limit', () => {
    expect(rrsp({ first: '5000.00', limit: '2000.00', deduct: '2000.00' }))
      .toMatchObject({ deduction: '$2,000.00', carry: '$3,000.00' });
  });

  test('choosing zero carries everything forward', () => {
    expect(rrsp({ second: '700.00', limit: '9000.00', deduct: '0.00' }))
      .toMatchObject({ deduction: '$0.00', carry: '$700.00' });
  });

  test('refuses a choice above line 17 that skipped the input check', () => {
    const input = supported({ first: '100.00', limit: '100.00' });
    const bad = { ...input, rrsp: { ...input.rrsp!, amountToDeduct: 10001 as never } };
    expect(() => calculateRrsp(bad)).toThrow(/^Cannot calculate: the RRSP deduction is outside what Schedule 7 allows\.$/);
  });
});

test('refuses a negative choice that skipped the input check', () => {
  const input = supported({ first: '100.00', limit: '100.00' });
  const bad = { ...input, rrsp: { ...input.rrsp!, amountToDeduct: -1 as never } };
  expect(() => calculateRrsp(bad)).toThrow(/^Cannot calculate: the RRSP deduction is outside what Schedule 7 allows\.$/);
});

const LABELS = {
  1: 'Enter your unused RRSP contributions previously reported and available to deduct for 2025 as shown on your latest notice of assessment or reassessment, or Form T1028 for 2025 (unused RRSP contributions also include your unused PRPP and SPP contributions).',
  2: "Enter contributions made to your RRSP, SPP or PRPP, or to your spouse's or common-law partner's RRSP or SPP from March 4, 2025, to December 31, 2025 (attach all receipts).",
  3: "Enter contributions made to your RRSP, SPP or PRPP, or to your spouse's or common-law partner's RRSP or SPP from January 1, 2026, to March 2, 2026 (attach all receipts).",
  4: 'Line 2 plus line 3',
  5: 'Total contributions',
  6: 'Total contributions from line 5 of the previous page',
  9: 'Total repayments under the HBP and the LLP',
  10: 'Contributions available to deduct',
  11: 'Enter your RRSP deduction limit for 2025 as shown on your latest notice of assessment or reassessment, or Form T1028 for 2025.',
  13: 'Line 11 minus line 12',
  14: 'Contributions available to deduct from line 10 above',
  16: 'Line 14 minus line 15',
  17: 'Enter whichever is less: amount from line 13 or line 16.',
  18: 'Enter your RRSP, PRPP, or SPP contributions you are deducting for 2025 (cannot be more than the amount on line 17).',
  19: 'Line 15 plus line 18',
  20: 'RRSP deduction',
  21: 'Enter your contributions available to deduct from line 10 of the previous page.',
  22: 'Enter your RRSP deduction from line 20 of the previous page.',
  23: 'Your unused contributions available to carry forward to a future year',
};
const ENTERED = 'Entered from your notice of assessment or Form T1028';
const RECEIPTS = 'Entered from your receipts';
const NO_HBP = 'No repayment: lines 7 and 8 (HBP and LLP) are not covered';
const NO_PRPP = 'Line 11. Line 12 (employer PRPP contributions) is not covered';
const NO_TRANSFER_16 = 'Line 14. Line 15 (transfers) is not covered';
const NO_TRANSFER_19 = 'Line 18. Line 15 (transfers) is not covered';

describe('Every line, its working and its sources', () => {
  // Line 13 (the limit) is the lesser on line 17, and the maximum is deducted.
  test('the limit binds', () => {
    const result = calculateRrsp(supported({ unused: '100.11', first: '200.22', second: '300.33', limit: '250.00' }));
    expect(dump(result.lines)).toEqual([
      ['S7 Part A 1', LABELS[1], '$100.11', ENTERED, ['input rrsp.unusedContributions']],
      ['S7 Part A 2', LABELS[2], '$200.22', RECEIPTS, ['input rrsp.contributionsMar4ToDec31of2025']],
      ['S7 Part A 3', LABELS[3], '$300.33', RECEIPTS, ['input rrsp.contributionsJan1ToMar2of2026']],
      ['S7 Part A 4', LABELS[4], '$500.55', '$200.22 plus $300.33', ['S7 Part A 2', 'S7 Part A 3']],
      ['S7 Part A 5', LABELS[5], '$600.66', '$100.11 plus $500.55', ['S7 Part A 1', 'S7 Part A 4']],
      ['S7 Part B 6', LABELS[6], '$600.66', 'Part A line 5', ['S7 Part A 5']],
      ['S7 Part B 9', LABELS[9], '$0.00', NO_HBP, ['input questions.hbpOrLlpActivity']],
      ['S7 Part B 10', LABELS[10], '$600.66', '$600.66 minus $0.00', ['S7 Part B 6', 'S7 Part B 9']],
      ['S7 Part C 11', LABELS[11], '$250.00', ENTERED, ['input rrsp.deductionLimit']],
      ['S7 Part C 13', LABELS[13], '$250.00', NO_PRPP, ['S7 Part C 11', 'input questions.employerPrpp']],
      ['S7 Part C 14', LABELS[14], '$600.66', 'Part B line 10', ['S7 Part B 10']],
      ['S7 Part C 16', LABELS[16], '$600.66', NO_TRANSFER_16, ['S7 Part C 14', 'input questions.rrspTransfer']],
      ['S7 Part C 17', LABELS[17], '$250.00', 'Lesser of $250.00 and $600.66', ['S7 Part C 13', 'S7 Part C 16']],
      ['S7 Part C 18', LABELS[18], '$250.00', 'The maximum on line 17, $250.00', ['S7 Part C 17']],
      ['S7 Part C 19', LABELS[19], '$250.00', NO_TRANSFER_19, ['S7 Part C 18']],
      ['S7 Part C 20', LABELS[20], '$250.00', 'Lesser of $600.66 and $250.00', ['S7 Part B 10', 'S7 Part C 19']],
      ['S7 Part D 21', LABELS[21], '$600.66', 'Part B line 10', ['S7 Part B 10']],
      ['S7 Part D 22', LABELS[22], '$250.00', 'Part C line 20', ['S7 Part C 20']],
      ['S7 Part D 23', LABELS[23], '$350.66', '$600.66 minus $250.00', ['S7 Part D 21', 'S7 Part D 22']],
    ]);
    expect(result.deduction).toEqual({
      amount: 25000, working: 'Schedule 7 Part C line 20', sources: [{ ref: { form: 'S7', part: 'Part C', line: '20' }, amount: 25000 }],
    });
    expect(result.carryforward).toEqual({ ref: { form: 'S7', part: 'Part D', line: '23' }, amount: 35066 });
  });

  // Line 16 (the contributions) is the lesser on line 17, and less than that is chosen.
  test('a chosen amount under the contributions', () => {
    const result = calculateRrsp(supported({ unused: '10.10', first: '5000.00', second: '20.02', limit: '8000.00', deduct: '1500.00' }));
    expect(dump(result.lines).map(([name, , value, working, sources]) => [name, value, working, sources])).toEqual([
      ['S7 Part A 1', '$10.10', ENTERED, ['input rrsp.unusedContributions']],
      ['S7 Part A 2', '$5,000.00', RECEIPTS, ['input rrsp.contributionsMar4ToDec31of2025']],
      ['S7 Part A 3', '$20.02', RECEIPTS, ['input rrsp.contributionsJan1ToMar2of2026']],
      ['S7 Part A 4', '$5,020.02', '$5,000.00 plus $20.02', ['S7 Part A 2', 'S7 Part A 3']],
      ['S7 Part A 5', '$5,030.12', '$10.10 plus $5,020.02', ['S7 Part A 1', 'S7 Part A 4']],
      ['S7 Part B 6', '$5,030.12', 'Part A line 5', ['S7 Part A 5']],
      ['S7 Part B 9', '$0.00', NO_HBP, ['input questions.hbpOrLlpActivity']],
      ['S7 Part B 10', '$5,030.12', '$5,030.12 minus $0.00', ['S7 Part B 6', 'S7 Part B 9']],
      ['S7 Part C 11', '$8,000.00', ENTERED, ['input rrsp.deductionLimit']],
      ['S7 Part C 13', '$8,000.00', NO_PRPP, ['S7 Part C 11', 'input questions.employerPrpp']],
      ['S7 Part C 14', '$5,030.12', 'Part B line 10', ['S7 Part B 10']],
      ['S7 Part C 16', '$5,030.12', NO_TRANSFER_16, ['S7 Part C 14', 'input questions.rrspTransfer']],
      ['S7 Part C 17', '$5,030.12', 'Lesser of $8,000.00 and $5,030.12', ['S7 Part C 13', 'S7 Part C 16']],
      ['S7 Part C 18', '$1,500.00', 'Your choice, at most $5,030.12', ['S7 Part C 17', 'input rrsp.amountToDeduct']],
      ['S7 Part C 19', '$1,500.00', NO_TRANSFER_19, ['S7 Part C 18']],
      ['S7 Part C 20', '$1,500.00', 'Lesser of $5,030.12 and $1,500.00', ['S7 Part B 10', 'S7 Part C 19']],
      ['S7 Part D 21', '$5,030.12', 'Part B line 10', ['S7 Part B 10']],
      ['S7 Part D 22', '$1,500.00', 'Part C line 20', ['S7 Part C 20']],
      ['S7 Part D 23', '$3,530.12', '$5,030.12 minus $1,500.00', ['S7 Part D 21', 'S7 Part D 22']],
    ]);
    expect(result.deduction.amount).toBe(150000);
  });

  // The limit is the lesser on line 17 and less than the limit is chosen.
  test('a chosen amount when the limit binds', () => {
    const result = calculateRrsp(supported({ first: '5000.00', limit: '2000.00', deduct: '1000.00' }));
    expect(dump(result.lines).find(entry => entry[0] === 'S7 Part C 18')).toEqual([
      'S7 Part C 18', LABELS[18], '$1,000.00', 'Your choice, at most $2,000.00', ['S7 Part C 17', 'input rrsp.amountToDeduct'],
    ]);
  });

  // Line 20 is the lesser of line 10 (1,100.00) and line 19 (500.00), more than this year's 100.00.
  test('unused contributions deducted beyond this year\'s own', () => {
    const result = rrsp({ unused: '1000.00', first: '100.00', limit: '500.00' });
    expect(result.part('Part C')).toMatchObject({ 19: '$500.00', 20: '$500.00' });
    expect(result).toMatchObject({ deduction: '$500.00', carry: '$600.00' });
  });

  test('everything deducted: working and sources for line 20800', () => {
    const result = calculateRrsp(supported({ unused: '500.05', first: '1000.10', second: '200.20', limit: '9000.00' }));
    expect(result).toEqual({
      lines: [],
      deduction: {
        amount: 170035,
        working: '$500.05 unused plus $1,000.10 plus $200.20, all deducted within the limit of $9,000.00, so Schedule 7 is not completed',
        sources: [
          { input: 'rrsp.unusedContributions' }, { input: 'rrsp.contributionsMar4ToDec31of2025' },
          { input: 'rrsp.contributionsJan1ToMar2of2026' }, { input: 'rrsp.deductionLimit' },
        ],
      },
      carryforward: null,
    });
  });

  test('nothing entered', () => {
    expect(calculateRrsp(supported(null))).toEqual({
      lines: [], deduction: { amount: 0, working: 'No RRSP amounts were entered', sources: [{ input: 'rrsp' }] }, carryforward: null,
    });
  });
});
