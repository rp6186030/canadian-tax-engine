// Expected answers are worked by hand from Schedule 7 (5000-S7 E (25)) pages 1 to 4. None were
// copied from the engine.
import { describe, expect, test } from 'vitest';
import { calculateRrsp } from '../../../engine/federal/rrsp';
import type { SupportedTaxInput } from '../../../engine/input/types';
import { formatDollars } from '../../../engine/money';
import { createResult } from '../../../engine/result';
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
    deduction: result.deduction === null ? null : formatDollars(result.deduction.amount),
    carry: result.carryforward === null ? null : formatDollars(result.carryforward.amount),
  };
}

describe('Page 1: the schedule is not completed when everything is deducted', () => {
  test('no RRSP amounts entered', () => {
    expect(rrsp(null)).toMatchObject({ lines: [], deduction: null, carry: null });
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
    expect(() => calculateRrsp(bad)).toThrow();
  });
});
