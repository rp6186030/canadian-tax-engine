// Expected answers are worked by hand from Form T2204 (T2204 E (25)), not from the engine.
import { describe, expect, test } from 'vitest';
import { calculateEi } from '../../../engine/federal/ei';
import { formatDollars } from '../../../engine/money';
import { createResult } from '../../../engine/result';
import { person, rates, shown, sources, workings } from './helpers';

function ei(...args: Parameters<typeof person>) {
  const result = calculateEi(person(...args), rates);
  if (result.premiumCredit === null) throw new Error("Expected T4 EI credit");
  createResult(result.lines);
  return {
    lines: shown(result.lines),
    credit: formatDollars(result.premiumCredit.amount),
    overpaid: result.overpayment === null ? null : formatDollars(result.overpayment.amount),
  };
}

describe('Form T2204', () => {
  test('one employer, $50,000, exact premiums', () => {
    const { lines, ...carried } = ei([{ box24: '50000.00', box18: '820.00' }]);
    expect(lines).toEqual({
      1: '$50,000.00', 2: '$0.00', 3: '$50,000.00', 4: '$820.00', 5: '$0.00', 6: '$820.00', 7: '$48,000.00', 8: '$0.00',
      9: '$820.00', 10: '$820.00', 12: '$820.00', 13: '$0.00', 14: '$0.00', 15: '$0.00', 16: '$820.00',
    });
    expect(carried).toEqual({ credit: '$820.00', overpaid: null });
  });

  test('two employers over the limit', () => {
    const slip = { box24: '60000.00', box18: '984.00' };
    const { lines, ...carried } = ei([slip, slip]);
    expect(lines).toMatchObject({
      1: '$120,000.00', 3: '$65,700.00', 7: '$63,700.00', 9: '$1,968.00', 10: '$1,077.48', 13: '$890.52', 15: '$890.52', 16: '$1,077.48',
    });
    expect(carried).toEqual({ credit: '$1,077.48', overpaid: '$890.52' });
  });

  test('premiums below the required amount: credit is what was paid', () => {
    const { lines, ...carried } = ei([{ box24: '50000.00', box18: '700.00' }]);
    // Line 9 minus line 12 is -$120.00; the form says to enter 0.
    expect(lines).toMatchObject({ 8: '$0.00', 9: '$700.00', 12: '$820.00', 13: '$0.00', 14: '$0.00', 15: '$0.00', 16: '$700.00' });
    expect(carried).toEqual({ credit: '$700.00', overpaid: null });
  });

  test('just over $2,000: line 8 is the larger overpayment', () => {
    const { lines, ...carried } = ei([{ box24: '2010.00', box18: '32.96' }]);
    expect(lines).toMatchObject({ 7: '$10.00', 8: '$22.96', 12: '$32.96', 13: '$0.00', 14: '$22.96', 15: '$22.96' });
    expect(carried).toEqual({ credit: '$10.00', overpaid: '$22.96' });
  });

  test('footnote 1: under $2,000 in total is zero; exactly $2,000 is not', () => {
    const low = ei([{ box24: '1000.00', box18: '16.40' }, { box24: '999.99', box18: '16.40' }]);
    expect(low.lines).toMatchObject({ 1: '$0.00', 10: '$0.00', 15: '$32.80' });
    expect(low).toMatchObject({ credit: '$0.00', overpaid: '$32.80' });
    const exact = ei([{ box24: '1000.00', box18: '16.40' }, { box24: '1000.00', box18: '16.40' }]);
    expect(exact.lines).toMatchObject({ 1: '$2,000.00', 7: '$0.00', 10: '$32.80', 13: '$0.00', 15: '$32.80' });
    expect(exact).toMatchObject({ credit: '$0.00', overpaid: '$32.80' });
  });

  test('an overpayment must be more than $1', () => {
    const one = ei([{ box24: '50000.00', box18: '821.00' }]);
    expect(one.lines[15]).toBe('$1.00');
    expect(one).toMatchObject({ credit: '$820.00', overpaid: null });
    expect(ei([{ box24: '50000.00', box18: '821.01' }])).toMatchObject({ credit: '$820.00', overpaid: '$1.01' });
  });

  test('a blank box 24 uses box 14; a printed zero does not', () => {
    expect(ei([{ box14: '42000.00', box24: null }]).lines[1]).toBe('$42,000.00');
    expect(ei([{ box14: '42000.00', box24: '0.00' }]).lines[1]).toBe('$0.00');
  });

  test('exempt all year: premiums taken off by mistake are overpaid', () => {
    expect(ei([{ box14: '30000.00', box24: '0.00', box18: '100.00' }])).toMatchObject({ credit: '$0.00', overpaid: '$100.00' });
  });

  test('the $65,700 limit', () => {
    expect(ei([{ box24: '65700.00', box18: '1077.48' }])).toMatchObject({ credit: '$1,077.48', overpaid: null });
    expect(ei([{ box24: '65699.00', box18: '1077.46' }]).lines[10]).toBe('$1,077.46');
  });

  test('works at 70, and refuses Quebec premiums', () => {
    expect(ei([{ box24: '50000.00', box18: '820.00' }], { birthYear: 1950 }).credit).toBe('$820.00');
    expect(() => ei([{ box55: '10.00' }])).toThrow('QUEBEC_PPIP');
    expect(() => ei([{ box18: 'x' }])).toThrow('invalid');
  });

  test('each line names what it really used', () => {
    const { lines } = calculateEi(person([
      { box24: '60000.00', box18: '984.00' }, { box14: '10000.00', box24: null, box18: '164.00' },
    ]), rates);
    const R = 'rate:2025:federal:';
    expect(sources(lines)).toEqual({
      1: `input:t4Slips[0].box24, input:t4Slips[1].box14, ${R}eiInsurableEarningsThreshold`,
      2: 'input:questions.selfEmployment', 3: `1, 2, ${R}eiMaxInsurableEarnings`,
      4: 'input:t4Slips[0].box18, input:t4Slips[1].box18', 5: 'input:questions.selfEmployment', 6: '4, 5',
      7: `3, ${R}eiInsurableEarningsThreshold`, 8: '6, 7', 9: '4', 10: `1, ${R}eiRate, ${R}eiMaxPremium`, 12: '10',
      13: '9, 12', 14: '8, 13', 15: `9, 14, ${R}eiOverpaymentThreshold`, 16: '7, 9, 12',
    });
    const none = 'No agreement for EI special benefits under Schedule 13';
    expect(workings(lines)).toEqual({
      1: 'Sum of slips: $60,000.00 + $10,000.00 (box 24 blank, box 14 used)', 2: none,
      3: '$70,000.00 plus $0.00, maximum $65,700.00', 4: 'Sum of slips: $984.00 + $164.00', 5: none, 6: '$1,148.00 plus $0.00',
      7: '$65,700.00 minus $2,000.00, not below zero', 8: '$1,148.00 minus $63,700.00, not below zero', 9: 'Line 4',
      10: '$70,000.00 times 1.64%, maximum $1,077.48', 12: 'Line 10', 13: '$1,148.00 minus $1,077.48, not below zero',
      14: 'Greater of $0.00 and $70.52',
      15: 'Lesser of $1,148.00 and $70.52. More than $1.00, so entered on T1 line 45000',
      16: 'Least of $63,700.00, $1,148.00 and $1,077.48',
    });
    const low = workings(calculateEi(person([{ box24: '1999.99', box18: '0.50' }]), rates).lines);
    expect(low[1]).toBe('Sum of slips: $1,999.99. Less than $2,000.00, so zero (footnote 1)');
    expect(low[15]).toBe('Lesser of $0.50 and $0.50. Not more than $1.00, so not entered on T1 line 45000');
  });
});
