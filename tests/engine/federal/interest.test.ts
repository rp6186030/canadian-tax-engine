// Expected answers are worked by hand from 5000-D1 E (25) "Line 12100", 5000-R E (25) pages 3 to 8,
// 5008-C E (25) and Schedule 8, never from the engine. Box meanings: guide T4015 (2025).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import { checkInput } from '../../../engine/input/check-input';
import { QUESTIONS } from '../../../engine/input/scope';
import { NO_ENTRIES } from '../../../engine/input/sections/index';
import { parseRateFile } from '../../../engine/rate-file';
import { calculateReturn } from '../../../engine/return';
import { formatDollars } from '../../../engine/money';
import type { ResultLine } from '../../../engine/result';
import { rates as federal } from './helpers';

type Loose = Record<string, unknown>;
const saskatchewan = parseRateFile(JSON.parse(readFileSync(resolve(process.cwd(), 'data/2025/saskatchewan.json'), 'utf8')));

// An invented person. CPP is 5.95% and EI 1.64% of the pay, less the $3,500.00 CPP exemption.
const job = (box14: string, box16: string, box18: string, box22: string): Loose => ({
  box10: 'SK', box14, box16, box16A: null, box18, box20: null, box22, box24: null, box26: null,
  box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false,
});
const PAY_50K = job('50000.00', '2766.75', '820.00', '7000.00');
const PAY_60K = job('60000.00', '3361.75', '984.00', '9000.00');

const t5 = (changes: Loose = {}): Loose => ({ hasOtherBoxesOrCodes: false, ...changes });
const other = (changes: Loose = {}): Loose => ({ creditedNotReceived: '0.00', onTaxRefund: '0.00', noSlip: '0.00', ...changes });
const entries = (changes: Loose = {}, slip: Loose = PAY_50K): Loose => ({
  ...NO_ENTRIES,
  taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, t4Slips: [slip], rrsp: null, t5Slips: [], otherInterest: null,
  questions: Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false])), ...changes,
});

function estimate(changes: Loose = {}, slip: Loose = PAY_50K) {
  const answer = calculateReturn(entries(changes, slip), { federal, saskatchewan });
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
const find = (lines: readonly ResultLine[], form: string, line: string): ResultLine | undefined =>
  lines.find(row => row.ref.form === form && row.ref.line === line);
const amounts = (lines: readonly ResultLine[], form: string, wanted: readonly string[]): (string | undefined)[] =>
  wanted.map(line => {
    const value = find(lines, form, line)?.value;
    return value?.kind === 'money' ? formatDollars(value.amount) : undefined;
  });
const worksheetRows = (lines: readonly ResultLine[]): Record<string, string> => Object.fromEntries(lines
  .filter(row => row.ref.part === 'Line 12100 worksheet')
  .map(row => [row.ref.line, row.value.kind === 'money' ? formatDollars(row.value.amount) : '']));

describe('line 12100', () => {
  const full = {
    t5Slips: [t5({ box13: '5000.00', box14: '1500.00' }), t5({ box13: '1000.00', box30: '500.00' })],
    otherInterest: { creditedNotReceived: '1000.00', onTaxRefund: '200.00', noSlip: '800.00' },
  };

  // Row 2: 5000 + 1500 + 1000 + 500 = 8000. Row 9: 8000 + 1000 + 200 + 800 = 10000.
  test('adds every row of the worksheet and reaches the balance owing', () => {
    const { result, outcome } = estimate(full);
    expect(worksheetRows(result.lines)).toEqual({
      2: '$8,000.00', 4: '$1,000.00', 5: '$200.00', 7: '$800.00', 9: '$10,000.00', 11: '$10,000.00',
    });
    // 50000 + 10000 = 60000 total; less 465.00 enhanced CPP (1% of 46500) = 59535.
    expect(amounts(result.lines, 'T1', ['12100', '15000', '23600', '26000'])).toEqual(['$10,000.00', '$60,000.00', '$59,535.00', '$59,535.00']);
    // Federal: 8319.38 + 20.5% of 2160.00 = 8762.18, less 14.5% of 20721.75 (3004.65) = 5757.53.
    // Saskatchewan: 5613.62 + 12.5% of 6072.00 = 6372.62, less 10.5% of 22612.75 (2374.34) = 3998.28.
    // 5757.53 + 3998.28 - 7000.00 tax deducted = 2755.81 owing.
    expect(amounts(result.lines, 'T1', ['42000', '42800', '48500'])).toEqual(['$5,757.53', '$3,998.28', '$2,755.81']);
    expect(outcome).toEqual({ kind: 'balanceOwing', amount: 275_581 });
  });

  // Without interest: 14.5% of 49535.00 = 7182.58 - 3004.65, and 10.5% = 5201.18 - 2374.34.
  test('does not change CPP, EI or the Canada employment amount', () => {
    const without = estimate().result.lines;
    const withInterest = estimate(full).result.lines;
    expect(amounts(without, 'T1', ['48500'])).toEqual(['$4.77']);
    for (const line of ['22215', '30800', '31200', '31260']) {
      expect(amounts(withInterest, 'T1', [line])).toEqual(amounts(without, 'T1', [line]));
    }
  });

  // Net income 59435 + 120000 = 179435, so line 30000 is reduced: 1591 x 1553 / 75532 = 32.71,
  // and 16129.00 - 32.71 = 16096.29. Federal: 36495.57 + 29% of 1553.00 = 36945.94, less 14.5% of
  // 21348.04 (3095.47) = 33850.47. Saskatchewan: 18024.49 + 14.5% of 26685.00 = 21893.82, less
  // 2443.53 = 19450.29. 33850.47 + 19450.29 - 9000.00 = 44300.76.
  test('large interest reduces the basic personal amount', () => {
    const { result } = estimate({ otherInterest: other({ noSlip: '120000.00' }) }, PAY_60K);
    expect(amounts(result.lines, 'T1', ['26000', '30000', '42000', '42800', '48500']))
      .toEqual(['$179,435.00', '$16,096.29', '$33,850.47', '$19,450.29', '$44,300.76']);
  });

  test('labels, workings and sources', () => {
    const { result } = estimate(full);
    const row2 = find(result.lines, '5000-D1', '2')!;
    expect(row2.label).toBe('Boxes 13, 14, 15, and 30 of all T5 slips');
    expect(row2.working).toBe('Sum of slips: $5,000.00 + $1,500.00 + $1,000.00 + $500.00');
    expect(row2.basis).toEqual(['t5Slips[0].box13', 't5Slips[0].box14', 't5Slips[1].box13', 't5Slips[1].box30']
      .map(name => ({ kind: 'input', name })));
    expect(find(result.lines, '5000-D1', '7')!.basis).toEqual([{ kind: 'input', name: 'otherInterest.noSlip' }]);
    const total = find(result.lines, 'T1', '12100')!;
    expect(total.label).toBe('Interest and other investment income (use Federal Worksheet)');
    expect(total.basis).toEqual([{ kind: 'line', ref: { form: '5000-D1', part: 'Line 12100 worksheet', line: '11' } }]);
  });

  test.each<[string, Loose]>([
    ['nothing entered', {}],
    ['a slip with every box left out', { t5Slips: [t5()] }],
    ['a slip with every box null', { t5Slips: [t5({ box13: null, box14: null, box30: null, box27: null })] }],
  ])('stays blank with %s', (_name, changes) => {
    const { result } = estimate(changes);
    expect(worksheetRows(result.lines)).toEqual({});
    expect(find(result.lines, 'T1', '12100')).toBeUndefined();
  });

  test('an entered zero is written as zero', () => {
    const { result } = estimate({ t5Slips: [t5({ box13: '0.00' })] });
    expect(worksheetRows(result.lines)).toEqual({ 2: '$0.00', 9: '$0.00', 11: '$0.00' });
    expect(amounts(result.lines, 'T1', ['12100', '48500'])).toEqual(['$0.00', '$4.77']);
  });

  test('one cent from a slip alone', () => {
    const { result } = estimate({ t5Slips: [t5({ box14: '0.01' })] });
    expect(amounts(result.lines, 'T1', ['12100', '15000'])).toEqual(['$0.01', '$50,000.01']);
  });
});

describe('what gets no number', () => {
  const codes = (changes: Loose): string[] => {
    const answer = calculateReturn(entries(changes), { federal, saskatchewan });
    if (answer.status !== 'unsupported') throw new Error(answer.status);
    return answer.reasons.map(reason => `${reason.code} ${reason.field}`);
  };

  test.each([
    ['box17', 'T5_ROYALTIES'],
    ['box19', 'T5_ACCRUED_ANNUITY'],
  ])('T5 %s with an amount', (box, code) => {
    expect(codes({ t5Slips: [t5({ [box]: '0.01' })] })).toEqual([`${code} t5Slips[0].${box}`]);
    expect(estimate({ t5Slips: [t5({ [box]: '0.00' })] }).status).toBe('estimate');
  });

  test.each<[string, string, string]>([
    ['box21', 'C', 'T5_CANCELLED_SLIP'], ['box23', '3', 'T5_NOT_AN_INDIVIDUAL'],
    ['box23', '4', 'T5_NOT_AN_INDIVIDUAL'], ['box23', '5', 'T5_NOT_AN_INDIVIDUAL'], ['box27', 'USD', 'T5_FOREIGN_CURRENCY'],
  ])('T5 %s showing %s', (box, value, code) => {
    expect(codes({ t5Slips: [t5({ [box]: value })] })).toEqual([`${code} t5Slips[0].${box}`]);
  });

  test('a box that was not entered', () => {
    expect(codes({ t5Slips: [t5(), t5({ hasOtherBoxesOrCodes: true })] })).toEqual(['T5_OTHER_BOX t5Slips[1].hasOtherBoxesOrCodes']);
  });

  test.each([
    ['otherInvestmentIncome', 'OTHER_INVESTMENT_INCOME'], ['interestFromPrivateDebtor', 'INTEREST_SPLIT_INCOME'],
    ['familyTransferInterest', 'FAMILY_TRANSFER_INTEREST'],
  ])('question %s answered yes', (id, code) => {
    const questions = { ...entries()['questions'] as Loose, [id]: true };
    expect(codes({ questions })).toEqual([`${code} questions.${id}`]);
  });

  test('information boxes are accepted and say so', () => {
    const notes = (slip: Loose): string[] => {
      const answer = checkInput(entries({ t5Slips: [t5(slip)] }));
      if (answer.status !== 'supported') throw new Error(answer.status);
      return answer.warnings.map(warning => `${warning.code} ${warning.field}`);
    };
    expect(notes({ box21: 'O', box23: '1' })).toEqual([]);
    expect(notes({ box23: '2' })).toEqual([]);
    expect(notes({ box23: '2', box13: '1.00' })).toEqual(['JOINT_INTEREST_SHARE t5Slips[0].box13']);
    expect(notes({ box21: 'A' })).toEqual(['T5_AMENDED t5Slips[0].box21']);
  });

  test.each<[string, string[]]>([
    ['creditedNotReceived', ['otherInterest.creditedNotReceived']],
    ['noSlip', ['otherInterest.noSlip']],
    ['onTaxRefund', []],
  ])('asks for only your share of a joint account: %s', (row, fields) => {
    const shares = estimate({ otherInterest: other({ [row]: '1.00' }) }).checklist.filter(item => item.code === 'JOINT_INTEREST_SHARE');
    expect(shares.map(item => item.field)).toEqual(fields);
  });
});

// Answering yes only protects someone if the question asks the right thing.
describe('what the questions ask', () => {
  test('at 18 or older, a private business counts when a relative is in it or owns part of it', () => {
    const { ask } = QUESTIONS.interestFromPrivateDebtor;
    expect(ask).toContain('paid by a private company, a partnership or a trust');
    expect(ask).toContain('If you were 18 or older at the end of 2025, answer yes only if a relative of yours is involved in that business or owns part of it.');
  });

  test('asks about unentered income and amounts reported earlier, including foreign income', () => {
    expect(QUESTIONS.otherInvestmentIncome.ask).toContain('besides the T3 amounts, foreign interest, dividends, pensions, support payments and Schedule 3 amounts entered here.');
    expect(QUESTIONS.otherInvestmentIncome.ask).toContain("You already reported an amount you are entering on an earlier return. Ignore T4A fees or commissions you reported in an earlier year because you count income when you earn it, if you left them out of this year's income.");
    expect(QUESTIONS.otherInvestmentIncome.message).toBe("Check for unsupported slips, foreign income outside the entries covered here or income reported in an earlier year. BrightTax cannot include these amounts. Ignore T4A fees or commissions you reported in an earlier year because you count income when you earn it, if you left them out of this year's income.");
  });
});

describe('mistakes in the entries', () => {
  const fields = (raw: Loose): string[] => {
    const answer = checkInput(raw);
    if (answer.status !== 'invalid') throw new Error(answer.status);
    return answer.problems.map(problem => problem.field);
  };
  const without = (key: string): Loose => Object.fromEntries(Object.entries(entries()).filter(([name]) => name !== key));

  test.each<[string, Loose, string]>([
    ['t5Slips missing', without('t5Slips'), 't5Slips'],
    ['t5Slips null', entries({ t5Slips: null }), 't5Slips'],
    ['otherInterest missing', without('otherInterest'), 'otherInterest'],
    ['a slip that is not a group', entries({ t5Slips: [1] }), 't5Slips[0]'],
    ['a negative amount', entries({ t5Slips: [t5({ box13: '-1.00' })] }), 't5Slips[0].box13'],
    ['an amount as a number', entries({ t5Slips: [t5({ box14: 5 })] }), 't5Slips[0].box14'],
    ['an unknown box', entries({ t5Slips: [t5({ box20: '1.00' })] }), 't5Slips[0].box20'],
    ['a report code not on the slip', entries({ t5Slips: [t5({ box21: 'Z' })] }), 't5Slips[0].box21'],
    ['a recipient type not on the slip', entries({ t5Slips: [t5({ box23: '9' })] }), 't5Slips[0].box23'],
    ['an empty currency', entries({ t5Slips: [t5({ box27: '' })] }), 't5Slips[0].box27'],
    ['no answer about other boxes', entries({ t5Slips: [{}] }), 't5Slips[0].hasOtherBoxesOrCodes'],
    ['a row left out', entries({ otherInterest: { creditedNotReceived: '0.00', onTaxRefund: '0.00' } }), 'otherInterest.noSlip'],
    ['a negative row', entries({ otherInterest: other({ onTaxRefund: '-1.00' }) }), 'otherInterest.onTaxRefund'],
  ])('%s', (_name, raw, field) => {
    expect(fields(raw)).toContain(field);
  });

  // Box 22 is a SIN, box 28 a transit number and box 29 an account number.
  test.each(['box22', 'box28', 'box29'])('refuses %s and never repeats what was typed', box => {
    for (const value of ['987654321', 987654321]) {
      const answer = calculateReturn(entries({ t5Slips: [t5({ [box]: value })] }), { federal, saskatchewan });
      expect(answer.status).toBe('invalid');
      expect(fields(entries({ t5Slips: [t5({ [box]: value })] }))).toEqual([`t5Slips[0].${box}`]);
      expect(JSON.stringify(answer)).not.toContain('987654321');
    }
  });
});
