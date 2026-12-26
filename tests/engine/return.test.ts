import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections/index';
import { parseRateFile } from '../../engine/rate-file';
import { calculateReturn, ESTIMATE_NOTICE } from '../../engine/return';
import { getLine, lineKey, moneyAt, type LineRef } from '../../engine/result';
import { rates as federal, shown, sources, workings } from './federal/helpers';

type Loose = Record<string, unknown>;
const saskatchewan = parseRateFile(JSON.parse(readFileSync(fileURLToPath(new URL('../../data/2025/saskatchewan.json', import.meta.url)), 'utf8')));

// An invented person with one job. box22 changes only Step 6.
const slip = (changes: Loose = {}): Loose => ({
  box10: 'SK', box14: '60000.00', box16: '3361.75', box16A: null, box18: '984.00', box20: null, box22: '9000.00',
  box24: null, box26: null, box28: { cppQpp: false, ei: false, ppip: false },
  box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false, ...changes,
});
const entries = (slips: readonly Loose[], changes: Loose = {}): Loose => ({
  taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, ...NO_ENTRIES,
  questions: Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false])), t4Slips: slips, ...changes,
});
function estimate(slips: readonly Loose[], changes: Loose = {}) {
  const answer = calculateReturn(entries(slips, changes), { federal, saskatchewan });
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
const t1 = (answer: ReturnType<typeof estimate>) => answer.result.lines.filter(line => line.ref.form === 'T1');
const step6 = (answer: ReturnType<typeof estimate>) => { const all = t1(answer); return all.slice(all.findIndex(line => line.ref.line === '143')); };
const codes = (answer: ReturnType<typeof estimate>) => answer.checklist.map(item => item.code);

// Worked by hand from the 2025 forms for $60,000:
// S8 enhanced CPP: 3361.75 - 2796.75 = 565.00, so lines 23600 and 26000 = 59435.00
// Line 76: (59435 - 57375) x 20.5% + 8319.38 = 422.30 + 8319.38 = 8741.68
// Line 35000: (16129 + 2796.75 + 984 + 1471) x 14.5% = 21380.75 x 14.5% = 3100.21; line 42000 = 5641.47
// SK428: (59435 - 53463) x 12.5% + 5613.62 = 6360.12; (19491 + 2796.75 + 984) x 10.5% = 2443.53; line 82 = 3916.59
// Total payable: 5641.47 + 3916.59 = 9558.06
const BASE = { 143: '$5,641.47', 42800: '$3,916.59', 43500: '$9,558.06', 149: '$9,558.06' };

describe('T1 Step 6', () => {
  test('balance owing: every line, its working and its sources', () => {
    const answer = estimate([slip()]);
    const lines = step6(answer);
    expect(shown(t1(answer))).toMatchObject({ 10100: '$60,000.00', 22215: '$565.00', 23600: '$59,435.00', 26000: '$59,435.00', 35000: '$3,100.21', 42000: '$5,641.47' });
    expect(shown(lines)).toEqual({ ...BASE, 43700: '$9,000.00', 48200: '$9,000.00', 167: '$558.06', 48500: '$558.06' });
    expect(answer.outcome).toEqual({ kind: 'balanceOwing', amount: 55806 });
    expect(workings(lines)).toEqual({
      143: 'Line 42000', 42800: 'Form SK428, line 82',
      43500: '$5,641.47 + $3,916.59. Any other line in this total is blank', 149: 'Line 43500',
      43700: 'Sum of slips: $9,000.00', 48200: 'Line 43700. Any other line in this total is blank',
      167: '$9,558.06 minus $9,000.00', 48500: 'Line 167 is positive, so it is a balance owing',
    });
    expect(sources(lines)).toEqual({
      143: '42000', 42800: '82', 43500: '143, 42800', 149: '43500', 43700: 'input:t4Slips[0].box22',
      48200: '43700', 167: '149, 48200', 48500: '167',
    });
    expect(lines.find(line => line.ref.line === '42800')!.basis).toEqual([{ kind: 'line', ref: { form: 'SK428', line: '82' } }]);
    expect(Object.fromEntries(lines.map(line => [line.ref.line, line.label]))).toEqual({
      143: 'Amount from line 42000', 42800: 'Provincial or territorial tax', 43500: 'Total payable', 149: 'Enter the amount from line 148 of the previous page.',
      43700: 'Total income tax deducted (amounts from all Canadian slips)', 48200: 'Total credits', 167: 'Refund or balance owing', 48500: 'Balance owing',
    });
  });

  test('refund: line 167 is negative and line 48400 is positive', () => {
    const answer = estimate([slip({ box22: '10000.00' })]);
    const lines = step6(answer);
    expect(shown(lines)).toEqual({ ...BASE, 43700: '$10,000.00', 48200: '$10,000.00', 167: '-$441.94', 48400: '$441.94' });
    expect(answer.outcome).toEqual({ kind: 'refund', amount: 44194 });
    expect(workings(lines)[48400]).toBe('Line 167 is negative, so it is a refund');
    expect(sources(lines)[48400]).toBe('167');
    expect(lines.at(-1)!.label).toBe('Refund');
  });

  test.each([
    ['9558.05', { kind: 'balanceOwing', amount: 1 }],
    ['9558.06', { kind: 'zero' }],
    ['9558.07', { kind: 'refund', amount: 1 }],
  ])('one cent either side of zero: %s deducted', (box22, outcome) => {
    const answer = estimate([slip({ box22 })]);
    expect(answer.outcome).toEqual(outcome);
    const names = step6(answer).map(line => line.ref.line);
    expect(names.includes('48400')).toBe(outcome.kind === 'refund');
    expect(names.includes('48500')).toBe(outcome.kind === 'balanceOwing');
  });

  // CPP: 3400.00 - 3361.75 = 38.25. EI: 1000.00 - 984.00 = 16.00. Tax payable does not change.
  test('CPP and EI overpayments are added to the credits', () => {
    const answer = estimate([slip({ box16: '3400.00', box18: '1000.00' })]);
    const lines = step6(answer);
    expect(shown(lines)).toEqual({ ...BASE, 43700: '$9,000.00', 44800: '$38.25', 45000: '$16.00', 48200: '$9,054.25', 167: '$503.81', 48500: '$503.81' });
    expect(workings(lines)).toMatchObject({
      44800: 'Schedule 8, Part 3a, line 29', 45000: 'Form T2204, line 15',
      48200: '$9,000.00 + $38.25 + $16.00. Any other line in this total is blank',
    });
    expect(sources(lines)).toMatchObject({ 44800: 'Part 3a/29', 45000: '15', 48200: '43700, 44800, 45000' });
    expect(lines.find(line => line.ref.line === '44800')!.label).toBe('CPP or QPP overpayment');
    expect(lines.find(line => line.ref.line === '45000')!.label).toBe('Employment insurance (EI) overpayment');
    expect(lines.find(line => line.ref.line === '45000')!.basis).toEqual([{ kind: 'line', ref: { form: 'T2204', line: '15' } }]);
  });

  test('an EI overpayment of exactly $1.00 is not entered', () => {
    expect(shown(step6(estimate([slip({ box18: '985.00' })])))).toEqual({ ...BASE, 43700: '$9,000.00', 48200: '$9,000.00', 167: '$558.06', 48500: '$558.06' });
  });

  test('tax deducted is added from every slip', () => {
    const lines = step6(estimate([slip({ box22: '4000.10' }), slip({ box14: '0.00', box16: null, box18: null, box22: '25.25' })]));
    expect(shown(lines)[43700]).toBe('$4,025.35');
    expect(workings(lines)[43700]).toBe('Sum of slips: $4,000.10 + $25.25');
    expect(sources(lines)[43700]).toBe('input:t4Slips[0].box22, input:t4Slips[1].box22');
  });
});

describe('the whole return', () => {
  test('is always labelled an estimate, with each form in order and no line twice', () => {
    const answer = estimate([slip()]);
    expect(answer.notice).toBe(ESTIMATE_NOTICE);
    expect(ESTIMATE_NOTICE).toMatch(/estimate.*not certified by the CRA.*cannot file/);
    expect(answer.taxYear).toBe(2025);
    expect([...new Set(answer.result.lines.map(line => line.ref.form))]).toEqual(['S8', 'T2204', 'T1', '5000-D1', 'SK428']);
    expect(new Set(answer.result.lines.map(line => lineKey(line.ref))).size).toBe(answer.result.lines.length);
  });

  test('no tax and no slips amounts gives zero, not a refund', () => {
    const answer = estimate([slip({ box14: '0.00', box16: null, box18: null, box22: null })]);
    expect(answer.outcome).toEqual({ kind: 'zero' });
    expect(shown(step6(answer))).toMatchObject({ 43500: '$0.00', 48200: '$0.00', 167: '$0.00' });
  });

  test('entries that are wrong or not covered give reasons and no numbers', () => {
    const invalid = calculateReturn(entries([slip({ box14: 'abc' })]), { federal, saskatchewan });
    expect(invalid).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field: 't4Slips[0].box14' })] });
    const unsupported = calculateReturn(entries([slip()], { birthYear: 1960, hasDependants: true }), { federal, saskatchewan });
    expect(unsupported).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'DEPENDANTS' })] });
  });

  test('swapped rate files are refused', () => {
    expect(() => calculateReturn(entries([slip()]), { federal: saskatchewan, saskatchewan: federal })).toThrow('Expected the 2025 federal rate file');
  });
});

const rrsp = (changes: Loose = {}): Loose => ({
  unusedContributions: '0.00', contributionsMar4ToDec31of2025: '5000.00', contributionsJan1ToMar2of2026: '0.00',
  deductionLimit: '10000.00', amountToDeduct: null, ...changes,
});
const ALWAYS = ['ALL_T4_SLIPS', 'CANADA_WORKERS_BENEFIT', 'CREDITS_AFTER_FILING'];

// Each part must be given the right line from the part before it. Two lines can hold the same
// amount, so these check the source as well as the number.
describe('how the parts connect', () => {
  const T = (line: string): LineRef => ({ form: 'T1', line });
  const SK = (line: string): LineRef => ({ form: 'SK428', line });
  const S8 = (part: string, line: string): LineRef => ({ form: 'S8', part, line });
  const from = (ref: LineRef) => ({ kind: 'line', ref });

  // Schedule 8 uses Part 3a when too much CPP was deducted and Part 3b when not.
  test.each([
    ['nothing overpaid', {}, 'Part 3b', '36', '48'],
    ['CPP overpaid', { box16: '3400.00' }, 'Part 3a', '25', '28'],
  ])('every connecting line names the line it came from: %s', (_name, changes, part, base, enhancedLine) => {
    const { result } = estimate([slip(changes)]);
    const connections: [LineRef, LineRef, string][] = [
      [T('30800'), S8(part, base), `S8 ${part} line ${base}: $2,796.75`],
      [SK('58240'), S8(part, base), `T1 line 30800, carried from S8, ${part}, line ${base}`],
      [T('31200'), { form: 'T2204', line: '16' }, 'T2204 line 16: $984.00'],
      [SK('58300'), { form: 'T2204', line: '16' }, 'T1 line 31200, carried from T2204, line 16'],
      [T('70'), T('26000'), 'T1 line 26000'],
      [SK('1'), T('26000'), 'T1, line 26000'],
      [T('143'), T('42000'), 'Line 42000'],
      [T('42800'), SK('82'), 'Form SK428, line 82'],
    ];
    for (const [to, source, working] of connections) {
      expect(getLine(result, to).basis, to.line).toEqual([from(source)]);
      expect(getLine(result, to).working, to.line).toBe(working);
    }
    const enhanced = getLine(result, T('22215'));
    expect(enhanced.basis).toEqual([from(S8(part, enhancedLine)), { kind: 'rate', year: 2025, jurisdiction: 'federal', id: 'cppMaxEnhancedDeduction' }]);
    expect(enhanced.working).toBe('$565.00 from Schedule 8, maximum $1,074.00');
    expect(getLine(result, T('30000')).basis[0]).toEqual(from(T('23600')));
    expect(getLine(result, T('30000')).working).toBe('Net income $59,435.00: at or below $177,882.00');
    expect(getLine(result, T('31260')).basis).toEqual([from(T('10100')), { kind: 'rate', year: 2025, jurisdiction: 'federal', id: 'canadaEmploymentAmountMax' }]);
    expect(getLine(result, T('31260')).working).toBe('Lesser of $60,000.00 and $1,471.00');
  });

  // Net income is zero here, but the employment amount uses line 10100.
  test('the employment amount uses employment income, not net income', () => {
    const { result } = estimate([slip({ box14: '1000.00', box16: null, box18: null, box22: '10.00' })],
      { rrsp: rrsp({ contributionsMar4ToDec31of2025: '1000.01' }) });
    expect(moneyAt(result, T('23600'))).toBe(0);
    expect(moneyAt(result, T('31260'))).toBe(100000);
  });

  // Line 23600: 200000 - 1074 = 198926. 5000-D1: 198926 - 177882 = 21044; 21044/75532 x 1591 = 443.27;
  // 1591 - 443.27 = 1147.73; 14538 + 1147.73 = 15685.73. Gross income would give 15663.11.
  test('the reduced basic personal amount uses net income, not employment income', () => {
    const { result } = estimate([slip({ box14: '200000.00', box16: '4034.10', box16A: '396.00', box18: '1077.48', box22: '50000.00' })]);
    expect(moneyAt(result, T('22215'))).toBe(107400);
    expect(moneyAt(result, T('23600'))).toBe(19892600);
    expect(moneyAt(result, { form: '5000-D1', part: 'Line 30000 worksheet', line: '3' })).toBe(19892600);
    expect(getLine(result, { form: '5000-D1', part: 'Line 30000 worksheet', line: '3' }).basis).toEqual([from(T('23600'))]);
    expect(moneyAt(result, T('30000'))).toBe(1568573);
  });

  // 5000-R pages 7 and 8, top to bottom.
  test.each([
    ['balance owing', {}, ['143', '42800', '43500', '149', '43700', '48200', '167', '48500']],
    ['refund', { box22: '10000.00' }, ['143', '42800', '43500', '149', '43700', '48200', '167', '48400']],
    ['zero', { box22: '9558.06' }, ['143', '42800', '43500', '149', '43700', '48200', '167']],
    ['overpayments', { box16: '3400.00', box18: '1000.00' }, ['143', '42800', '43500', '149', '43700', '44800', '45000', '48200', '167', '48500']],
  ])('Step 6 lines are in form order: %s', (_name, changes, order) => {
    expect(step6(estimate([slip(changes)])).map(line => line.ref.line)).toEqual(order);
  });
});

describe('checklist', () => {
  test('full text when tax is owing and no RRSP is entered', () => {
    expect(estimate([slip()]).checklist).toEqual([
      { code: 'ALL_T4_SLIPS', cra: 'T1 line 10100', field: 't4Slips', message: 'Check that you entered a T4 from every employer you had in 2025.' },
      { code: 'NO_RRSP', cra: 'Schedule 7; T1 line 20800', field: 'rrsp', message: 'No RRSP is entered. Add it if you contributed from March 4, 2025, to March 2, 2026, or have unused contributions from earlier years.' },
      { code: 'CANADA_WORKERS_BENEFIT', cra: 'T1 line 45300; Schedule 6', field: null, message: 'The Canada workers benefit is not included. If you worked and your income was low, check Schedule 6, because you may get more money back than shown.' },
      { code: 'CREDITS_AFTER_FILING', cra: 'Canada Groceries and Essentials Benefit and Saskatchewan low-income tax credit', field: null, message: 'The Canada Groceries and Essentials Benefit (the former GST/HST credit) and the Saskatchewan low-income tax credit are left out. The CRA works out both after you file.' },
      { code: 'PAYMENT_DUE', cra: 'T1 line 48500', field: null, message: 'The due date for a 2025 balance owing is April 30, 2026.' },
    ]);
  });

  test('a refund with an RRSP fully deducted leaves only the reminders everyone gets', () => {
    expect(codes(estimate([slip({ box22: '10000.00' })], { rrsp: rrsp() }))).toEqual(ALWAYS);
  });

  test('names the slip with no tax deducted, but not a slip with no income', () => {
    const answer = estimate([slip({ box22: '10000.00' }), slip({ box14: '100.00', box16: null, box18: null, box22: null }), slip({ box14: '0.00', box16: null, box18: null, box22: null })], { rrsp: rrsp() });
    expect(answer.checklist.filter(item => item.code === 'NO_TAX_DEDUCTED')).toEqual([
      { code: 'NO_TAX_DEDUCTED', cra: 'T1 line 43700', field: 't4Slips[1].box22', message: 'No income tax is entered for this slip. Check box 22.' },
    ]);
  });

  test('RRSP contributions kept for a later year', () => {
    const answer = estimate([slip({ box22: '10000.00' })], { rrsp: rrsp({ amountToDeduct: '3000.00' }) });
    expect(answer.checklist).toContainEqual({ code: 'RRSP_CARRYFORWARD', cra: 'Schedule 7 line 23', field: null, message: '$2,000.00 of RRSP contributions is not deducted for 2025. Include Schedule 7 when you file, so it is on record for a later year.' });
    expect([...new Set(answer.result.lines.map(line => line.ref.form))]).toEqual(['S8', 'T2204', 'S7', 'T1', '5000-D1', 'SK428']);
  });

  test('deductions above income may be a loss; deductions equal to income are not', () => {
    const lowPay = { box14: '1000.00', box16: null, box18: null, box22: '10.00' };
    const loss = estimate([slip(lowPay)], { rrsp: rrsp({ contributionsMar4ToDec31of2025: '1000.01' }) });
    expect(loss.checklist).toContainEqual({ code: 'POSSIBLE_LOSS', cra: 'T1 line 23400; Form T1A', field: null, message: 'Your deductions are more than your income. You may have a non-capital loss, which is not calculated here.' });
    expect(codes(estimate([slip(lowPay)], { rrsp: rrsp({ contributionsMar4ToDec31of2025: '1000.00' }) }))).toEqual(ALWAYS);
  });

  test('entry warnings come first and keep their field', () => {
    const answer = estimate([slip({ box22: '10000.00', box28: { cppQpp: false, ei: true, ppip: false }, box18: null })], { rrsp: rrsp() });
    expect(answer.checklist[0]).toEqual({ code: 'EI_EXEMPT_BOX24_BLANK', field: 't4Slips[0].box24', cra: null, message: expect.stringContaining('box 24 is blank') });
  });
});
