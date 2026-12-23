// Saskatchewan home renovation expenses (Schedule SK(S12), SK428 line 58340) and fertility
// treatment tax credit (Form SK479 line 61268, rows 9 and 10, T1 line 47900).
// Every expected amount is worked by hand from 5008-S12 E (25), 5008-C E (25) page 2,
// 5008-TC E (25) page 1 and 5000-R E (25) page 8.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import { createDraft } from '../../engine/draft';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections/index';
import { SK_FERTILITY_CONDITIONS_QUESTION } from '../../engine/input/sections/skFertility';
import {
  SK_HOME_RENOVATION_CONDITIONS_QUESTION, SK_HOME_RENOVATION_SENIOR_QUESTION,
} from '../../engine/input/sections/skHomeRenovation';
import type { SupportedTaxInput } from '../../engine/input/types';
import { formatDollars, parseDollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { lineKey, type FormId, type Result, type ResultLine } from '../../engine/result';
import { calculateReturn } from '../../engine/return';
import { skHomeRenovationExpenses } from '../../engine/saskatchewan/home-renovation';

type Loose = Record<string, unknown>;

const read = (path: string): unknown => JSON.parse(readFileSync(resolve(process.cwd(), path), 'utf8'));
const rateFiles = {
  federal: parseRateFile(read('data/2025/federal.json')),
  saskatchewan: parseRateFile(read('data/2025/saskatchewan.json')),
};

// An invented single Saskatchewan person born 1990-06 with one T4.
// Baseline ($60,000): federal line 42000 $5,641.47, SK428 line 82 $3,916.59, line 43500 $9,558.06,
// $9,000.00 deducted, so balance owing $558.06.
// Low income ($20,000): federal line 42000 $158.09, SK428 line 82 $0.00, $500.00 deducted,
// so refund $341.91.
const LOW = { box14: '20000.00', box16: '981.75', box18: '328.00', box22: '500.00' };
const entries = (claims: Loose = {}, slip: Loose = {}, changes: Loose = {}): Loose => ({
  ...NO_ENTRIES,
  taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true,
  questions: Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false])),
  t4Slips: [{
    box10: 'SK', box14: '60000.00', box16: '3361.75', box16A: null, box18: '984.00', box20: null, box22: '9000.00',
    box24: null, box26: null, box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null, box55: null,
    hasOtherBoxesOrCodes: false, ...slip,
  }],
  ...claims,
  ...changes,
});

const reno = (expenses: string, overrides: Loose = {}): Loose => ({
  skHomeRenovation: {
    expenses, claimedByOthers: '0.00', allFamilyMembers65OrOlder: false, meetsConditions: true, ...overrides,
  },
});
const fertility = (expenses: string, meetsConditions = true): Loose => ({
  skFertility: { expenses, meetsConditions },
});

function estimate(claims: Loose = {}, slip: Loose = {}, changes: Loose = {}) {
  const answer = calculateReturn(entries(claims, slip, changes), rateFiles);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
const find = (result: Result, form: FormId, line: string): ResultLine | undefined =>
  result.lines.find(found => lineKey(found.ref) === lineKey({ form, line }));
const money = (result: Result, form: FormId, line: string): string | null => {
  const found = find(result, form, line);
  return found === undefined || found.value.kind !== 'money' ? null : formatDollars(found.value.amount);
};
const outcome = (claims: Loose = {}, slip: Loose = {}): string => {
  const { outcome: found } = estimate(claims, slip);
  return found.kind === 'zero' ? 'zero' : `${found.kind} ${formatDollars(found.amount)}`;
};
const basisOf = (line: ResultLine): string => line.basis.map(source => {
  if (source.kind === 'rate') return `${source.jurisdiction}:${source.id}`;
  if (source.kind === 'input') return source.name;
  return `${source.ref.form} ${source.ref.line}`;
}).join(', ');

const NEW_LINES: readonly (readonly [FormId, string])[] = [
  ['Schedule SK(S12)', '1'], ['Schedule SK(S12)', '2'], ['Schedule SK(S12)', '3'],
  ['Schedule SK(S12)', '4'], ['Schedule SK(S12)', '5'], ['SK428', '58340'],
  ['SK479', '61268'], ['SK479', '9'], ['SK479', '10'], ['T1', '47900'],
];
const written = (result: Result): string[] =>
  NEW_LINES.filter(([form, line]) => find(result, form, line) !== undefined).map(([form, line]) => `${form} ${line}`);

// Runs skHomeRenovationExpenses directly through Draft so the 65+ footnote (1) path can be tested
// even though people 65 or older are still blocked in scope.ts.
function runHomeRenovationDirect(
  birthYear: number,
  skHomeRenovation: { expenses: string; claimedByOthers: string; allFamilyMembers65OrOlder: boolean },
) {
  const input = {
    taxYear: 2025,
    birthYear,
    birthMonth: 6,
    skHomeRenovation: {
      expenses: parseDollars(skHomeRenovation.expenses),
      claimedByOthers: parseDollars(skHomeRenovation.claimedByOthers),
      allFamilyMembers65OrOlder: skHomeRenovation.allFamilyMembers65OrOlder,
      meetsConditions: true,
    },
  } as unknown as SupportedTaxInput;
  const draft = createDraft(2025, [], { 'SK428 58340': skHomeRenovationExpenses(input, rateFiles) });
  const answer = draft.ask('SK428', '58340');
  draft.finish();
  return { answer, lines: draft.lines };
}

describe('Saskatchewan home renovation expenses (Schedule SK(S12) and SK428 line 58340)', () => {
  // Schedule SK(S12) rows 1 to 5:
  // row 1 = min(expenses, $5,000.00); row 2 = $1,000.00; row 3 = row 1 - row 2 (no floor);
  // row 4 = claimedByOthers; row 5 = max(0, row 3 - row 4); SK428 line 58340 = row 5.
  test.each([
    // Under the $1,000 base: row 3 is negative as printed, row 5 floors at zero.
    ['0.01', '0.00', '$0.01', '-$999.99', '$0.00', '$0.00'],
    ['500.00', '0.00', '$500.00', '-$500.00', '$0.00', '$0.00'],
    ['999.99', '0.00', '$999.99', '-$0.01', '$0.00', '$0.00'],
    // Exactly at the base amount: row 3 = $0.00, row 5 = $0.00.
    ['1000.00', '0.00', '$1,000.00', '$0.00', '$0.00', '$0.00'],
    // One cent above the base amount: row 3 = $0.01, row 5 = $0.01.
    ['1000.01', '0.00', '$1,000.01', '$0.01', '$0.00', '$0.01'],
    // Mid-range, alone and shared with other eligible family members.
    ['3500.00', '0.00', '$3,500.00', '$2,500.00', '$0.00', '$2,500.00'],
    ['3500.00', '1000.00', '$3,500.00', '$2,500.00', '$1,000.00', '$1,500.00'],
    ['3500.00', '2500.00', '$3,500.00', '$2,500.00', '$2,500.00', '$0.00'],
    // Other family members' claim exceeds line 3 (up to equal to total expenses): row 5 floors at zero.
    ['3500.00', '3000.00', '$3,500.00', '$2,500.00', '$3,000.00', '$0.00'],
    ['3500.00', '3500.00', '$3,500.00', '$2,500.00', '$3,500.00', '$0.00'],
    ['0.01', '0.01', '$0.01', '-$999.99', '$0.01', '$0.00'],
    // Standard maximum boundary ($5,000.00).
    ['4999.99', '0.00', '$4,999.99', '$3,999.99', '$0.00', '$3,999.99'],
    ['5000.00', '0.00', '$5,000.00', '$4,000.00', '$0.00', '$4,000.00'],
    ['5000.01', '0.00', '$5,000.00', '$4,000.00', '$0.00', '$4,000.00'],
    ['12000.00', '1250.00', '$5,000.00', '$4,000.00', '$1,250.00', '$2,750.00'],
  ])('expenses %s, claimedByOthers %s', (expenses, claimedByOthers, r1, r3, r4, r5) => {
    const { result } = estimate(reno(expenses, { claimedByOthers }));
    expect(money(result, 'Schedule SK(S12)', '1')).toBe(r1);
    expect(money(result, 'Schedule SK(S12)', '2')).toBe('$1,000.00');
    expect(money(result, 'Schedule SK(S12)', '3')).toBe(r3);
    expect(money(result, 'Schedule SK(S12)', '4')).toBe(r4);
    expect(money(result, 'Schedule SK(S12)', '5')).toBe(r5);
    expect(money(result, 'SK428', '58340')).toBe(r5);
  });

  // Footnote (1): under 65 at end of 2025 (born 1961 or later) cannot get the $6,000 maximum,
  // even if allFamilyMembers65OrOlder is true.
  test.each([1990, 1961])('person born %i (under 65) stays capped at $5,000 even if allFamilyMembers65OrOlder is true', birthYear => {
    const { result } = estimate(reno('6000.00', { allFamilyMembers65OrOlder: true }), {}, { birthYear });
    expect(money(result, 'Schedule SK(S12)', '1')).toBe('$5,000.00');
    expect(money(result, 'Schedule SK(S12)', '3')).toBe('$4,000.00');
    expect(money(result, 'Schedule SK(S12)', '5')).toBe('$4,000.00');
    expect(money(result, 'SK428', '58340')).toBe('$4,000.00');
  });

  // Footnote (1) senior path (born 1960 or earlier, 65+ at end of 2025): blocked in calculateReturn
  // by AGE_65_OR_OLDER, tested directly via skHomeRenovationExpenses.
  describe('footnote (1) senior maximum ($6,000) tested directly', () => {
    test('people 65 or older are still blocked in calculateReturn', () => {
      expect(calculateReturn(entries(reno('6000.00', { allFamilyMembers65OrOlder: true }), {}, { birthYear: 1960 }), rateFiles))
        .toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'AGE_65_OR_OLDER', field: 'birthYear' })] });
    });

    // Born 1960 (65 at end of 2025) and allFamilyMembers65OrOlder: true -> max $6,000.00.
    // Row 5 max is $6,000.00 - $1,000.00 = $5,000.00.
    test.each([
      [1960, true, '5000.00', '0.00', '$5,000.00', '$4,000.00', '$4,000.00'],
      [1960, true, '5000.01', '0.00', '$5,000.01', '$4,000.01', '$4,000.01'],
      [1960, true, '6000.00', '0.00', '$6,000.00', '$5,000.00', '$5,000.00'],
      [1960, true, '6000.01', '0.00', '$6,000.00', '$5,000.00', '$5,000.00'],
      [1955, true, '9000.00', '1500.00', '$6,000.00', '$5,000.00', '$3,500.00'],
      // Born 1960, but another eligible family member is under 65 -> capped at $5,000.00.
      [1960, false, '6000.00', '0.00', '$5,000.00', '$4,000.00', '$4,000.00'],
      // Born 1961 (64 at end of 2025) -> capped at $5,000.00 even if allFamilyMembers65OrOlder is true.
      [1961, true, '6000.00', '0.00', '$5,000.00', '$4,000.00', '$4,000.00'],
    ])('born %i, all65+: %s, expenses %s, claimedByOthers %s', (birthYear, all65, expenses, others, r1, r3, r5) => {
      const { answer, lines } = runHomeRenovationDirect(birthYear, {
        expenses, claimedByOthers: others, allFamilyMembers65OrOlder: all65,
      });
      const at = (form: FormId, line: string) => {
        const found = lines.find(row => lineKey(row.ref) === lineKey({ form, line }))!;
        return found.value.kind === 'money' ? formatDollars(found.value.amount) : null;
      };
      expect(at('Schedule SK(S12)', '1')).toBe(r1);
      expect(at('Schedule SK(S12)', '3')).toBe(r3);
      expect(at('Schedule SK(S12)', '5')).toBe(r5);
      expect(at('SK428', '58340')).toBe(r5);
      expect(answer?.amount).toBe(parseDollars(r5.replace(/[$,]/g, '')));
    });

    test('senior row 1 wording and rate source when capped and uncapped', () => {
      const capped = runHomeRenovationDirect(1960, {
        expenses: '7500.00', claimedByOthers: '0.00', allFamilyMembers65OrOlder: true,
      }).lines[0]!;
      expect(capped.working).toBe(
        'Your eligible expenses are limited to $6,000.00 (you and all eligible family members were 65 or older at the end of the year)',
      );
      expect(basisOf(capped)).toBe(
        'skHomeRenovation.expenses, skHomeRenovation.allFamilyMembers65OrOlder, birthYear, saskatchewan:homeRenovationSeniorExpensesMax',
      );

      const uncapped = runHomeRenovationDirect(1960, {
        expenses: '6000.00', claimedByOthers: '0.00', allFamilyMembers65OrOlder: true,
      }).lines[0]!;
      expect(uncapped.working).toBe('Your eligible expenses');
      expect(basisOf(uncapped)).toBe(
        'skHomeRenovation.expenses, skHomeRenovation.allFamilyMembers65OrOlder, birthYear, saskatchewan:homeRenovationSeniorExpensesMax',
      );
    });
  });

  // Effect on final refund / balance:
  // $60,000 income: $5,000 expenses -> SK428 58340 = $4,000.00 -> SK428 58800 = 19,491 + 2,796.75 + 984 + 4,000 = $27,271.75
  // -> SK428 58840 = 27,271.75 x 10.5% = 2,863.53375 -> $2,863.53 -> SK428 line 82 = 6,360.12 - 2,863.53 = $3,496.59
  // (tax saved = $420.00). Line 43500 = 5,641.47 + 3,496.59 = $9,138.06 -> owing drops from $558.06 to $138.06.
  test('lowers Saskatchewan tax by 10.5% of line 58340 and reduces balance owing', () => {
    const { result } = estimate(reno('5000.00'));
    expect(money(result, 'SK428', '58340')).toBe('$4,000.00');
    expect(money(result, 'SK428', '58800')).toBe('$27,271.75');
    expect(money(result, 'SK428', '58840')).toBe('$2,863.53');
    expect(money(result, 'SK428', '82')).toBe('$3,496.59');
    expect(money(result, 'T1', '42800')).toBe('$3,496.59');
    expect(money(result, 'T1', '43500')).toBe('$9,138.06');
    expect(outcome({})).toBe('balanceOwing $558.06');
    expect(outcome(reno('5000.00'))).toBe('balanceOwing $138.06');
  });

  // Non-refundable: at $20,000 income SK tax is already $0.00, so the refund stays $341.91.
  test('is non-refundable when Saskatchewan tax is already zero', () => {
    expect(outcome({}, LOW)).toBe('refund $341.91');
    const answer = estimate(reno('5000.00'), LOW);
    expect(money(answer.result, 'SK428', '58340')).toBe('$4,000.00');
    expect(money(answer.result, 'SK428', '82')).toBe('$0.00');
    expect(outcome(reno('5000.00'), LOW)).toBe('refund $341.91');
  });
});

describe('Saskatchewan fertility treatment tax credit (Form SK479 and T1 line 47900)', () => {
  // Form SK479 row 9: line 61268 x 50% (nearest cent, half up), maximum $10,000.00.
  // Row 10: line 8 (blank) plus line 9. Carried to T1 line 47900.
  test.each([
    ['0.01', '$0.01', '$0.01'], // 0.005 -> 0.01
    ['0.02', '$0.02', '$0.01'], // 0.010 -> 0.01
    ['0.03', '$0.03', '$0.02'], // 0.015 -> 0.02
    ['10000.00', '$10,000.00', '$5,000.00'],
    ['19999.98', '$19,999.98', '$9,999.99'],
    ['19999.99', '$19,999.99', '$10,000.00'], // 9,999.995 -> 10,000.00
    ['20000.00', '$20,000.00', '$10,000.00'],
    ['20000.01', '$20,000.01', '$10,000.00'], // 10,000.005 -> 10,000.01, capped at 10,000.00
    ['30000.00', '$30,000.00', '$10,000.00'], // 15,000.00, capped at 10,000.00
  ])('expenses %s', (given, l61268, credit) => {
    const { result } = estimate(fertility(given));
    expect(money(result, 'SK479', '61268')).toBe(l61268);
    expect(money(result, 'SK479', '9')).toBe(credit);
    expect(money(result, 'SK479', '10')).toBe(credit);
    expect(money(result, 'T1', '47900')).toBe(credit);
  });

  // Baseline owes $558.06:
  // $1,116.10 x 50% = $558.05 -> $0.01 owing; $1,116.11 x 50% = $558.055 -> $558.06 -> zero;
  // $1,116.12 x 50% = $558.06 -> zero; $1,116.13 x 50% = $558.065 -> $558.07 -> $0.01 refund;
  // $2,000.00 x 50% = $1,000.00 -> line 48200 $10,000.00 -> refund $441.94.
  test.each([
    ['1116.10', 'balanceOwing $0.01'],
    ['1116.11', 'zero'],
    ['1116.12', 'zero'],
    ['1116.13', 'refund $0.01'],
    ['2000.00', 'refund $441.94'],
  ])('effect on balance owing and refund at %s', (expenses, expected) => {
    expect(outcome(fertility(expenses))).toBe(expected);
  });

  // Refundable: at $20,000 income ($500.00 deducted, $341.91 refund), a $10,000.00 credit brings
  // total credits to $10,500.00 and refund to $10,341.91 (well beyond tax deducted).
  test('is refundable beyond tax deducted and tax owed', () => {
    const answer = estimate(fertility('20000.00'), LOW);
    expect(money(answer.result, 'T1', '47900')).toBe('$10,000.00');
    expect(money(answer.result, 'T1', '48200')).toBe('$10,500.00');
    expect(outcome(fertility('20000.00'), LOW)).toBe('refund $10,341.91');
  });

  // Both credits together on $60,000 baseline:
  // Home renovation $5,000 -> saves $420.00 (line 43500 = $9,138.06).
  // Fertility $4,000 -> $2,000.00 credit (line 48200 = $11,000.00).
  // 9,138.06 - 11,000.00 = -1,861.94 -> refund $1,861.94.
  test('works together with home renovation expenses on the same return', () => {
    const both = { ...reno('5000.00'), ...fertility('4000.00') };
    const { result } = estimate(both);
    expect(money(result, 'SK428', '58340')).toBe('$4,000.00');
    expect(money(result, 'T1', '43500')).toBe('$9,138.06');
    expect(money(result, 'T1', '47900')).toBe('$2,000.00');
    expect(money(result, 'T1', '48200')).toBe('$11,000.00');
    expect(outcome(both)).toBe('refund $1,861.94');
  });
});

describe('blank and zero entries', () => {
  test.each([
    ['none (null)', {}],
    ['zero amounts with meetsConditions true', { ...reno('0.00'), ...fertility('0.00') }],
    ['zero amounts with meetsConditions false', { ...reno('0.00', { meetsConditions: false }), ...fertility('0.00', false) }],
    ['home renovation zero expenses with claimedByOthers and meetsConditions false', reno('0.00', { claimedByOthers: '500.00', meetsConditions: false })],
    ['home renovation zero expenses with extreme claimedByOthers', reno('0.00', { claimedByOthers: '90071992547409.91' })],
  ])('%s leaves every new line blank and the return unchanged', (_name, claims) => {
    const { result } = estimate(claims);
    expect(written(result)).toEqual([]);
    expect(outcome(claims)).toBe('balanceOwing $558.06');
  });

  test('only home renovation writes only its own lines', () => {
    expect(written(estimate(reno('2000.00')).result)).toEqual([
      'Schedule SK(S12) 1', 'Schedule SK(S12) 2', 'Schedule SK(S12) 3',
      'Schedule SK(S12) 4', 'Schedule SK(S12) 5', 'SK428 58340',
    ]);
  });

  test('only fertility writes only its own lines', () => {
    expect(written(estimate(fertility('2000.00')).result)).toEqual([
      'SK479 61268', 'SK479 9', 'SK479 10', 'T1 47900',
    ]);
  });
});

describe('labels, workings and sources', () => {
  const shown = (result: Result, form: FormId, line: string) => {
    const found = find(result, form, line)!;
    return [found.label, found.working, basisOf(found)];
  };

  test('all lines when home renovation is uncapped and fertility is under maximum', () => {
    const { result } = estimate({
      ...reno('3500.00', { claimedByOthers: '500.00' }),
      ...fertility('10000.00'),
    });
    expect(shown(result, 'Schedule SK(S12)', '1')).toEqual([
      'Total eligible expenses',
      'Your eligible expenses',
      'skHomeRenovation.expenses, skHomeRenovation.allFamilyMembers65OrOlder, birthYear, saskatchewan:homeRenovationExpensesMax',
    ]);
    expect(shown(result, 'Schedule SK(S12)', '2')).toEqual([
      'Base amount',
      'Printed base amount',
      'saskatchewan:homeRenovationBaseAmount',
    ]);
    expect(shown(result, 'Schedule SK(S12)', '3')).toEqual([
      'Line 1 minus line 2',
      '$3,500.00 minus $1,000.00',
      'Schedule SK(S12) 1, Schedule SK(S12) 2',
    ]);
    expect(shown(result, 'Schedule SK(S12)', '4')).toEqual([
      'Amount of eligible expenses included in the amount on line 3 being claimed by other eligible family members',
      'Eligible expenses claimed by other eligible family members',
      'skHomeRenovation.claimedByOthers',
    ]);
    expect(shown(result, 'Schedule SK(S12)', '5')).toEqual([
      'Home renovation expenses',
      '$2,500.00 minus $500.00, not below zero',
      'Schedule SK(S12) 3, Schedule SK(S12) 4',
    ]);
    expect(shown(result, 'SK428', '58340')).toEqual([
      'Home renovation expenses (attach Schedule SK(S12))',
      'Schedule SK(S12), line 5',
      'Schedule SK(S12) 5',
    ]);
    expect(shown(result, 'SK479', '61268')).toEqual([
      'Eligible medical expenses for fertility treatments',
      'Your eligible fertility treatment expenses',
      'skFertility.expenses',
    ]);
    expect(shown(result, 'SK479', '9')).toEqual([
      'Fertility treatment tax credit',
      '$10,000.00 times 50%',
      'SK479 61268, saskatchewan:fertilityCreditRate, saskatchewan:fertilityCreditMax',
    ]);
    expect(shown(result, 'SK479', '10')).toEqual([
      'Line 8 plus line 9.',
      'Line 9. Any other line in this total is blank',
      'SK479 9',
    ]);
    expect(shown(result, 'T1', '47900')).toEqual([
      'Provincial or territorial credits (complete Form 479, if it applies)',
      'Form SK479, line 10',
      'SK479 10',
    ]);
  });

  test('capped wording branches for home renovation ($5,000) and fertility ($10,000)', () => {
    const { result } = estimate({ ...reno('7000.00'), ...fertility('25000.00') });
    expect(shown(result, 'Schedule SK(S12)', '1')).toEqual([
      'Total eligible expenses',
      'Your eligible expenses are limited to $5,000.00',
      'skHomeRenovation.expenses, skHomeRenovation.allFamilyMembers65OrOlder, birthYear, saskatchewan:homeRenovationExpensesMax',
    ]);
    expect(shown(result, 'SK479', '9')).toEqual([
      'Fertility treatment tax credit',
      '$25,000.00 times 50%, limited to $10,000.00',
      'SK479 61268, saskatchewan:fertilityCreditRate, saskatchewan:fertilityCreditMax',
    ]);
  });

  test('exact maximums ($5,000 home renovation and $20,000 / $19,999.99 fertility) are not described as limited', () => {
    const atExact = estimate({ ...reno('5000.00'), ...fertility('20000.00') }).result;
    expect(find(atExact, 'Schedule SK(S12)', '1')!.working).toBe('Your eligible expenses');
    expect(find(atExact, 'SK479', '9')!.working).toBe('$20,000.00 times 50%');

    const roundedToMax = estimate(fertility('19999.99')).result;
    expect(find(roundedToMax, 'SK479', '9')!.working).toBe('$19,999.99 times 50%');
  });

  test('negative row 3 wording when expenses are below the base amount', () => {
    const { result } = estimate(reno('400.00', { claimedByOthers: '100.00' }));
    expect(find(result, 'Schedule SK(S12)', '3')!.working).toBe('$400.00 minus $1,000.00');
    expect(find(result, 'Schedule SK(S12)', '5')!.working).toBe('-$600.00 minus $100.00, not below zero');
  });
});

describe('blocked cases and condition questions', () => {
  test('home renovation meetsConditions false with positive expenses gives a reason and no number', () => {
    for (const expenses of ['0.01', '3000.00']) {
      expect(calculateReturn(entries(reno(expenses, { meetsConditions: false })), rateFiles)).toEqual({
        status: 'unsupported',
        reasons: [expect.objectContaining({
          code: 'SK_HOME_RENOVATION_CONDITIONS_NOT_MET',
          field: 'skHomeRenovation.meetsConditions',
        })],
      });
    }
  });

  test('fertility meetsConditions false with positive expenses gives a reason and no number', () => {
    for (const expenses of ['0.01', '5000.00']) {
      expect(calculateReturn(entries(fertility(expenses, false)), rateFiles)).toEqual({
        status: 'unsupported',
        reasons: [expect.objectContaining({
          code: 'SK_FERTILITY_CONDITIONS_NOT_MET',
          field: 'skFertility.meetsConditions',
        })],
      });
    }
  });

  test('dependants (active families benefit), married, and non-SK residents remain blocked', () => {
    expect(calculateReturn(entries(fertility('5000.00'), {}, { hasDependants: true }), rateFiles)).toEqual({
      status: 'unsupported',
      reasons: [expect.objectContaining({ code: 'DEPENDANTS', field: 'hasDependants' })],
    });
    expect(calculateReturn(entries(reno('5000.00'), {}, { maritalStatus: 'married' }), rateFiles)).toEqual({
      status: 'unsupported',
      reasons: [expect.objectContaining({ code: 'NOT_SINGLE', field: 'maritalStatus' })],
    });
    expect(calculateReturn(entries(fertility('5000.00'), {}, { residentOfSaskatchewanAllYear: false }), rateFiles)).toEqual({
      status: 'unsupported',
      reasons: [expect.objectContaining({ code: 'NOT_SASKATCHEWAN_ALL_YEAR', field: 'residentOfSaskatchewanAllYear' })],
    });
  });

  // Form T691: neither SK428 line 58340 nor Form SK479 / T1 line 47900 changes any T691 row.
  // $600,000 pay with $500,000 union dues (CPP/EI exempt) owes minimum tax and is still refused.
  test('a return that owes minimum tax is still refused when these credits are claimed', () => {
    const answer = calculateReturn(entries(
      { ...reno('5000.00'), ...fertility('20000.00') },
      { box14: '600000.00', box16: null, box16A: null, box18: null, box22: null, box24: '0.00', box26: '0.00', box44: '500000.00' },
    ), rateFiles);
    expect(answer).toEqual({
      status: 'unsupported',
      reasons: [expect.objectContaining({ code: 'MINIMUM_TAX_OWED', field: 'input' })],
    });
  });

  // Whole-sentence checks so deleting, reversing or narrowing any condition, exclusion, provider
  // list or date fails the test.
  test('the home renovation conditions question lists every complete condition and exclusion', () => {
    expect(SK_HOME_RENOVATION_CONDITIONS_QUESTION).toBe([
      'Answer yes only if all of this is true for the expenses you entered.',
      'At the time of the renovations, you owned, alone or jointly with another person, an eligible dwelling (a house, cottage, condominium unit, or a housing unit or share in a co-operative housing corporation) that was your principal residence in Saskatchewan.',
      'You or an eligible family member paid or incurred the expenses between October 1, 2024 and December 31, 2025, and no third party paid them directly.',
      'The expenses were for improvements of an enduring nature that are integral to your principal residence or the land needed to use and enjoy it.',
      'For a condominium or co-operative housing corporation, the expenses are only for your unit or your share of common areas.',
      'If you earn business or rental income from part of the property, the expenses include only renovations to personal-use areas and the personal-use share of renovations to the property as a whole.',
      'None of the expenses are for annual, recurring or routine repairs, maintenance or services, furniture, appliances, hot tubs, audio or visual electronics, tools, carpet or house cleaning, maintenance contracts, or financing costs.',
      'Any goods or services provided by someone related to you came from a person registered for GST/HST.',
      'You did not go bankrupt in 2025.',
    ].join(' '));
  });

  test('the home renovation senior question defines eligible family members and child exclusions completely', () => {
    expect(SK_HOME_RENOVATION_SENIOR_QUESTION).toBe([
      'Were you and all eligible family members 65 years of age or older at the end of 2025?',
      'An eligible family member is you, your spouse or common-law partner, and any child of either of you who was under 18 at the end of 2025.',
      'Do not count a child who was married, in a common-law relationship or a parent at any time during the eligibility period (October 1, 2024 to December 31, 2025).',
    ].join(' '));
  });

  test('the fertility conditions question lists every complete condition, provider and exclusion', () => {
    expect(SK_FERTILITY_CONDITIONS_QUESTION).toBe([
      'Answer yes only if all of this is true for the expenses you entered.',
      'You were a resident of Saskatchewan at the end of 2025.',
      'You or your spouse or common-law partner paid the expenses for fertility treatments or surrogacy.',
      'You have never claimed the Saskatchewan fertility treatment tax credit before (only one lifetime claim per individual is allowed).',
      'You are not splitting this claim with a spouse or common-law partner.',
      'The expenses are eligible medical expenses that you or your spouse or common-law partner can claim on line 33099 of your return.',
      'All fees were paid to a health care professional, a donor bank, a public or licensed clinic, or a public or licensed hospital within Saskatchewan.',
      'All of the expenses were paid within one 12-month period ending in 2025.',
      'None of the expenses are eligible for reimbursement under a private insurance or similar health care plan.',
      'None of the expenses are for travel costs or for reversing a vasectomy or tubal ligation.',
      'You did not go bankrupt in 2025.',
    ].join(' '));
  });
});

describe('wrong entries and privacy', () => {
  const problems = (raw: unknown): string[] => {
    const answer = calculateReturn(raw, rateFiles);
    if (answer.status !== 'invalid') throw new Error(`expected invalid, got ${answer.status}`);
    return answer.problems.map(problem => problem.field);
  };

  test.each(['skHomeRenovation', 'skFertility'])('a missing %s entry is not the same as none', name => {
    const raw = entries({});
    delete raw[name];
    expect(problems(raw)).toEqual([name]);
  });

  test.each([
    ['home renovation is not a group', { skHomeRenovation: '1000.00' }, ['skHomeRenovation']],
    ['home renovation is a list', { skHomeRenovation: [] }, ['skHomeRenovation']],
    ['home renovation empty group', { skHomeRenovation: {} }, [
      'skHomeRenovation.expenses', 'skHomeRenovation.claimedByOthers',
      'skHomeRenovation.allFamilyMembers65OrOlder', 'skHomeRenovation.meetsConditions',
    ]],
    ['home renovation negative expenses', reno('-1.00'), ['skHomeRenovation.expenses']],
    ['home renovation blank expenses', reno('0.00', { expenses: null }), ['skHomeRenovation.expenses']],
    ['home renovation number expenses', reno('0.00', { expenses: 2000 }), ['skHomeRenovation.expenses']],
    ['home renovation negative claimedByOthers', reno('2000.00', { claimedByOthers: '-0.01' }), ['skHomeRenovation.claimedByOthers']],
    ['home renovation claimedByOthers one cent above expenses (3500.00)', reno('3500.00', { claimedByOthers: '3500.01' }), ['skHomeRenovation.claimedByOthers']],
    ['home renovation claimedByOthers one cent above expenses (0.01)', reno('0.01', { claimedByOthers: '0.02' }), ['skHomeRenovation.claimedByOthers']],
    ['home renovation extreme claimedByOthers above expenses', reno('0.01', { claimedByOthers: '90071992547409.91' }), ['skHomeRenovation.claimedByOthers']],
    ['home renovation blank claimedByOthers', reno('2000.00', { claimedByOthers: null }), ['skHomeRenovation.claimedByOthers']],
    ['home renovation non-boolean senior flag', reno('2000.00', { allFamilyMembers65OrOlder: 'no' }), ['skHomeRenovation.allFamilyMembers65OrOlder']],
    ['home renovation non-boolean meetsConditions', reno('2000.00', { meetsConditions: 1 }), ['skHomeRenovation.meetsConditions']],
    ['home renovation extra field', reno('2000.00', { address: 'x' }), ['skHomeRenovation']],
    ['fertility is not a group', { skFertility: '1000.00' }, ['skFertility']],
    ['fertility is a list', { skFertility: [] }, ['skFertility']],
    ['fertility empty group', { skFertility: {} }, ['skFertility.expenses', 'skFertility.meetsConditions']],
    ['fertility negative expenses', fertility('-1.00'), ['skFertility.expenses']],
    ['fertility blank expenses', { skFertility: { expenses: null, meetsConditions: true } }, ['skFertility.expenses']],
    ['fertility malformed expenses', fertility('1,000.00'), ['skFertility.expenses']],
    ['fertility number expenses', { skFertility: { expenses: 500, meetsConditions: true } }, ['skFertility.expenses']],
    ['fertility non-boolean meetsConditions', { skFertility: { expenses: '500.00', meetsConditions: 'yes' } }, ['skFertility.meetsConditions']],
    ['fertility extra field', { skFertility: { expenses: '500.00', meetsConditions: true, clinic: 'x' } }, ['skFertility']],
  ])('%s', (_name, claims, fields) => {
    expect(problems(entries(claims))).toEqual(fields);
  });

  test('claimedByOthers above expenses explains the error without repeating the typed amount', () => {
    const answer = calculateReturn(entries(reno('0.01', { claimedByOthers: '90071992547409.91' })), rateFiles);
    expect(answer).toEqual({
      status: 'invalid',
      problems: [{
        field: 'skHomeRenovation.claimedByOthers',
        message: expect.stringContaining('cannot be more than the total eligible expenses entered'),
      }],
    });
    expect(JSON.stringify(answer)).not.toContain('90071992547409.91');
  });

  // Made-up personal text in field names and typed values must never appear in any message.
  const marker = 'Zzyzx Invented Person 000 000 000';
  test.each([
    ['home renovation expenses', reno(marker)],
    ['home renovation claimedByOthers', reno('2000.00', { claimedByOthers: marker })],
    ['home renovation senior flag', reno('2000.00', { allFamilyMembers65OrOlder: marker })],
    ['home renovation unknown field', reno('2000.00', { [marker]: marker })],
    ['fertility expenses', fertility(marker)],
    ['fertility meetsConditions', { skFertility: { expenses: '500.00', meetsConditions: marker } }],
    ['fertility unknown field', { skFertility: { expenses: '500.00', meetsConditions: true, [marker]: marker } }],
  ])('personal text in %s is never repeated back', (_name, claims) => {
    const answer = calculateReturn(entries(claims), rateFiles);
    expect(answer.status).toBe('invalid');
    expect(JSON.stringify(answer)).not.toContain('Zzyzx');
  });
});
