// The invented lines here test how lines join the return, not tax rules.
import { describe, expect, test } from 'vitest';
import { createDraft, type AddedLines, type LineCalculation } from '../../engine/draft';
import { worksheet } from '../../engine/federal/worksheet';
import { SUPPORTING_LINES } from '../../engine/supporting-lines';
import { cents } from '../../engine/money';

const write = (line: string, amount: number): LineCalculation => draft =>
  worksheet(2025, 'T1', undefined, draft.lines).money(line, 'Invented line', cents(amount), 'Invented', [{ input: 'test' }]);
const feed = (line: '43700' | '21200', amount: number, input: string) => ({ line, input, amount: cents(amount) });

describe('a draft return', () => {
  test('adds what several slips feed to one line, and names each entry', () => {
    const draft = createDraft(2025, [feed('43700', 1000, 'a[0].box22'), feed('21200', 5, 'a[0].box44'), feed('43700', 25, 'b[0].box022')]);
    expect(draft.ask('T1', '43700')?.amount).toBe(1025);
    expect(draft.lines).toEqual([{
      ref: { form: 'T1', line: '43700' }, label: 'Total income tax deducted (amounts from all Canadian slips)', value: { kind: 'money', amount: 1025 },
      working: 'Sum of slips: $10.00 + $0.25', basis: [{ kind: 'input', name: 'a[0].box22' }, { kind: 'input', name: 'b[0].box022' }],
    }]);
  });

  test('a line nobody entered stays blank', () => {
    const draft = createDraft(2025);
    expect(draft.ask('T1', '43700')).toBeNull();
    expect(draft.ask('SK428', '73')).toBeNull();
    expect(draft.lines).toEqual([]);
    draft.finish();
  });

  test('a calculation can read earlier lines, and only earlier ones', () => {
    const draft = createDraft(2025, [], {
      'T1 1': write('1', 700),
      'T1 2': current => write('2', current.get('T1', '1').amount * 2)(current),
      'T1 3': current => current.get('T1', '4'),
    });
    expect(draft.askEach('T1', ['1', '2']).map(line => line.amount)).toEqual([700, 1400]);
    expect(() => draft.ask('T1', '3')).toThrow('T1 line 4 is needed but has not been worked out');
  });

  test('parts of a form keep their own lines apart', () => {
    const draft = createDraft(2025);
    worksheet(2025, 'S7', 'Part A', draft.lines).money('1', 'Invented', cents(5), 'Invented', [{ input: 'test' }]);
    expect(draft.get('S7', '1', 'Part A').amount).toBe(5);
    expect(() => draft.get('S7', '1', 'Part B')).toThrow('has not been worked out');
    expect(() => draft.get('S7', '1')).toThrow('has not been worked out');
  });

  test('a count cannot be read as money', () => {
    const draft = createDraft(2025);
    worksheet(2025, 'S8', 'Part 2', draft.lines).count('A', 'Months', 12, 'Invented', [{ input: 'test' }]);
    expect(() => draft.get('S8', 'A', 'Part 2')).toThrow('is a count, not money');
  });
});

describe('a line that may be blank', () => {
  test('is blank only after its form has asked for it', () => {
    const draft = createDraft(2025);
    expect(() => draft.find('T1', '10400')).toThrow('T1 10400 was read before it was reached');
    draft.ask('T1', '10400');
    expect(draft.find('T1', '10400')).toBeNull();
  });

  test('cannot be read as zero by an earlier calculation', () => {
    const draft = createDraft(2025, [], {
      'T1 10400': current => write('10400', current.find('T1', '12100')?.amount ?? 0)(current),
      'T1 12100': write('12100', 10_000),
    });
    expect(() => draft.askEach('T1', ['10400', '12100'])).toThrow('T1 12100 was read before it was reached');
  });

  test('a calculation cannot read its own line as blank', () => {
    const draft = createDraft(2025, [], { 'T1 1': current => current.find('T1', '1') });
    expect(() => draft.ask('T1', '1')).toThrow('T1 1 was read before it was reached');
  });

  test('a supporting line is blank once the line it belongs to is settled', () => {
    const draft = createDraft(2025);
    expect(() => draft.find('T1', '40900')).toThrow('read before it was reached');
    draft.ask('T1', '41000');
    expect(draft.find('T1', '40900')).toBeNull();
  });
});

describe('a calculation keeps to its own lines', () => {
  const also = (line: string, then: LineCalculation): LineCalculation => draft => { write(line, 20_000)(draft); return then(draft); };

  test('it may write the printed lines that support it', () => {
    const draft = createDraft(2025, [], { 'T1 41000': also('40900', write('41000', 1)) });
    expect(draft.ask('T1', '41000')?.amount).toBe(1);
    expect(draft.find('T1', '40900')?.amount).toBe(20_000);
    draft.finish();
  });

  test.each<[string, LineCalculation, string]>([
    ['another claim that a later total adds', also('13000', write('12100', 10_000)), 'wrote T1 13000, which is not part of it'],
    ["another line's supporting line", also('40900', write('12100', 10_000)), 'wrote T1 40900, which is not part of it'],
  ])('it cannot write %s', (_name, calculate, message) => {
    expect(() => createDraft(2025, [], { 'T1 12100': calculate }).ask('T1', '12100')).toThrow(message);
  });

  test('it cannot write a supporting line and then be blank', () => {
    const draft = createDraft(2025, [], { 'T1 41000': also('40900', () => null) });
    expect(() => draft.ask('T1', '41000')).toThrow('T1 41000 is blank, but its calculation wrote T1 40900');
  });

  test('it cannot ask for lines', () => {
    const draft = createDraft(2025, [], { 'T1 1': current => current.ask('T1', '2') });
    expect(() => draft.ask('T1', '1')).toThrow('T1 1: a calculation cannot ask for T1 2');
  });

  test('a line written before it is asked for stops the return', () => {
    const draft = createDraft(2025);
    write('13000', 1)(draft);
    expect(() => draft.ask('T1', '13000')).toThrow('T1 13000 was written before its form asked for it');
  });

  test('a supporting line never supports itself or another supporting line', () => {
    for (const owner of Object.values(SUPPORTING_LINES)) expect(SUPPORTING_LINES[owner]).toBeUndefined();
  });
});

describe('nothing is dropped without notice', () => {
  test('an amount that no form asked for stops the return', () => {
    const draft = createDraft(2025, [feed('43700', 1000, 'a[0].box22'), feed('21200', 5, 'a[0].box44')]);
    draft.ask('T1', '43700');
    expect(() => draft.finish()).toThrow('T1 21200 (a[0].box44)');
  });

  test('a calculation that no form asked for stops the return', () => {
    const draft = createDraft(2025, [], { 'T1 33200': write('33200', 1), 'SK428 73': () => null });
    draft.ask('T1', '33200');
    expect(() => draft.finish()).toThrow('never used in the return: SK428 73');
  });

  test('a calculation that replaces a sum must use the amounts entered', () => {
    const ignoring = createDraft(2025, [feed('43700', 1000, 'a')], { 'T1 43700': write('43700', 1) });
    ignoring.ask('T1', '43700');
    expect(() => ignoring.finish()).toThrow('T1 43700 (a)');
    const using = createDraft(2025, [feed('43700', 1000, 'a')], {
      'T1 43700': draft => write('43700', draft.fed('43700')[0]!.amount + 1)(draft),
    });
    expect(using.ask('T1', '43700')?.amount).toBe(1001);
    using.finish();
  });

  test('reading an amount is not enough: its line must be written', () => {
    const blank = createDraft(2025, [feed('43700', 900_000, 'a')], { 'T1 43700': draft => { draft.fed('43700'); return null; } });
    blank.ask('T1', '43700');
    expect(() => blank.finish()).toThrow('T1 43700 (a)');
    const zero = createDraft(2025, [feed('43700', 0, 'a')], { 'T1 43700': draft => { draft.fed('43700'); return null; } });
    zero.ask('T1', '43700');
    zero.finish();
  });

  test('another line reading an amount does not count as using it', () => {
    const draft = createDraft(2025, [feed('43700', 1000, 'a')], {
      'T1 1': current => write('1', current.fed('43700')[0]!.amount)(current), 'T1 43700': write('43700', 1),
    });
    draft.askEach('T1', ['1', '43700']);
    expect(() => draft.finish()).toThrow('T1 43700 (a)');
  });

  test.each<[string, AddedLines]>([
    ['returns a line it did not write', { 'T1 1': () => ({ ref: { form: 'T1', line: '1' }, amount: cents(1) }) }],
    ['returns another line', { 'T1 1': draft => { write('1', 1)(draft); return write('2', 1)(draft); } }],
    ['returns another amount', { 'T1 1': draft => ({ ...write('1', 1)(draft)!, amount: cents(2) }) }],
    ['writes the line but says it is blank', { 'T1 1': draft => { write('1', 1)(draft); return null; } }],
  ])('stops when a calculation %s', (_name, added) => {
    expect(() => createDraft(2025, [], added).ask('T1', '1')).toThrow('must write this line down and return it');
  });

  test('a line cannot be asked for twice', () => {
    const draft = createDraft(2025);
    draft.ask('T1', '1');
    expect(() => draft.ask('T1', '1')).toThrow('T1 1 was asked for twice');
  });
});
