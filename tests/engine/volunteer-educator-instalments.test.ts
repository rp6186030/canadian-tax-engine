// Volunteer amounts, educator school supplies and tax instalments. Every expected amount is worked
// by hand from 5000-R E (25) pages 6 and 8, 5008-C E (25) page 2 and the pages named in data/.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import { EDUCATOR_CONDITIONS_QUESTION } from '../../engine/input/sections/educatorSupplies';
import { NO_ENTRIES } from '../../engine/input/sections/index';
import { INSTALMENTS_QUESTION } from '../../engine/input/sections/taxInstalments';
import { VOLUNTEER_EXEMPT_PAY_QUESTION, VOLUNTEER_HOURS_QUESTIONS } from '../../engine/input/sections/volunteer';
import { QUESTIONS } from '../../engine/input/scope';
import { formatDollars, parseDollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { lineKey, type FormId, type Result, type ResultLine } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

type Loose = Record<string, unknown>;

const read = (path: string): unknown => JSON.parse(readFileSync(resolve(process.cwd(), path), 'utf8'));
const rateFiles = { federal: parseRateFile(read('data/2025/federal.json')), saskatchewan: parseRateFile(read('data/2025/saskatchewan.json')) };

// An invented person with one T4. With no claim, $60,000 of pay gives: line 42000 $5,641.47, SK428
// line 82 $3,916.59, line 43500 $9,558.06, and $9,000.00 deducted, so $558.06 owing.
// The $20,000 person gives: line 42000 $158.09, SK428 line 82 $0.00, $500.00 deducted, refund $341.91.
const LOW = { box14: '20000.00', box16: '981.75', box18: '328.00', box22: '500.00' };
const entries = (claims: Loose, slip: Loose = {}): Loose => ({
  ...NO_ENTRIES,
  taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false, residentOfSaskatchewanAllYear: true,
  questions: Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false])),
  t4Slips: [{
    box10: 'SK', box14: '60000.00', box16: '3361.75', box16A: null, box18: '984.00', box20: null, box22: '9000.00',
    box24: null, box26: null, box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null, box55: null,
    hasOtherBoxesOrCodes: false, ...slip,
  }],
  ...claims,
});
const volunteer = (claim: string, changes: Loose = {}): Loose =>
  ({ volunteer: { claim, had200EligibleHours: true, receivedExemptPay: false, ...changes } });
const supplies = (expenses: string, meetsConditions = true): Loose => ({ educatorSupplies: { expenses, meetsConditions } });
const instalments = (paid: unknown): Loose => ({ taxInstalments: paid });

function estimate(claims: Loose, slip: Loose = {}) {
  const answer = calculateReturn(entries(claims, slip), rateFiles);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
const find = (result: Result, form: FormId, line: string): ResultLine | undefined =>
  result.lines.find(found => lineKey(found.ref) === lineKey({ form, line }));
const money = (result: Result, form: FormId, line: string): string | null => {
  const found = find(result, form, line);
  return found === undefined || found.value.kind !== 'money' ? null : formatDollars(found.value.amount);
};
const outcome = (claims: Loose, slip: Loose = {}): string => {
  const { outcome: found } = estimate(claims, slip);
  return found.kind === 'zero' ? 'zero' : `${found.kind} ${formatDollars(found.amount)}`;
};

const NEW_LINES: readonly (readonly [FormId, string])[] = [
  ['T1', '31220'], ['T1', '31240'], ['T1', '46800'], ['T1', '46900'], ['T1', '47600'],
  ['SK428', '58315'], ['SK428', '58316'], ['SK428', '58317'],
];
const written = (result: Result): string[] =>
  NEW_LINES.filter(([form, line]) => find(result, form, line) !== undefined).map(([form, line]) => `${form} ${line}`);

describe('volunteer amounts', () => {
  test.each([
    ['firefighter', ['T1 31220', 'SK428 58315']],
    ['searchAndRescue', ['T1 31240', 'SK428 58316']],
    ['medicalFirstResponder', ['SK428 58317']],
  ])('%s claims only its own lines', (claim, lines) => {
    expect(written(estimate(volunteer(claim)).result)).toEqual(lines);
  });

  // Federal: (16,129 + 2,796.75 + 984 + 6,000 + 1,471) = 27,380.75 x 14.5% = 3,970.21, so line 42000
  // is 8,741.68 - 3,970.21 = 4,771.47. Saskatchewan: (19,491 + 2,796.75 + 3,000 + 984) = 26,271.75
  // x 10.5% = 2,758.53, so line 82 is 6,360.12 - 2,758.53 = 3,601.59.
  // 4,771.47 + 3,601.59 - 9,000.00 = a refund of 626.94.
  test.each([['firefighter', '31220', '58315'], ['searchAndRescue', '31240', '58316']])(
    '%s turns a balance owing into a refund', (claim, federal, saskatchewan) => {
      const { result } = estimate(volunteer(claim));
      expect(money(result, 'T1', federal)).toBe('$6,000.00');
      expect(money(result, 'SK428', saskatchewan)).toBe('$3,000.00');
      expect(money(result, 'T1', '33500')).toBe('$27,380.75');
      expect(money(result, 'T1', '42000')).toBe('$4,771.47');
      expect(money(result, 'SK428', '82')).toBe('$3,601.59');
      expect(outcome(volunteer(claim))).toBe('refund $626.94');
    });

  // Only Saskatchewan changes: 5,641.47 + 3,601.59 - 9,000.00 = 243.06 owing.
  test('a medical first responder has no federal amount', () => {
    const { result } = estimate(volunteer('medicalFirstResponder'));
    expect(money(result, 'SK428', '58317')).toBe('$3,000.00');
    expect(money(result, 'T1', '42000')).toBe('$5,641.47');
    expect(outcome({})).toBe('balanceOwing $558.06');
    expect(outcome(volunteer('medicalFirstResponder'))).toBe('balanceOwing $243.06');
  });

  // The amounts are not refundable: the refund rises only to the $500.00 deducted.
  test('at low income only the tax deducted comes back', () => {
    expect(outcome({}, LOW)).toBe('refund $341.91');
    expect(outcome(volunteer('firefighter'), LOW)).toBe('refund $500.00');
  });

  test.each([
    ['under 200 hours or a condition not met', { had200EligibleHours: false }, 'VOLUNTEER_CONDITIONS_NOT_MET', 'volunteer.had200EligibleHours'],
    ['exempt pay', { receivedExemptPay: true }, 'VOLUNTEER_EXEMPT_PAY', 'volunteer.receivedExemptPay'],
  ])('%s gives a reason and no number, for every claim', (_name, changes, code, field) => {
    for (const claim of ['firefighter', 'searchAndRescue', 'medicalFirstResponder']) {
      expect(calculateReturn(entries(volunteer(claim, changes)), rateFiles))
        .toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code, field })] });
    }
  });

  test('T4 box 87 conflicts with an answer of no to exempt pay', () => {
    const answer = calculateReturn(entries(volunteer('firefighter'), { box87: '500.00' }), rateFiles);
    expect(answer).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field: 'volunteer.receivedExemptPay' })] });
  });

  test('the questions list the conditions of each claim', () => {
    const { firefighter, searchAndRescue, medicalFirstResponder } = VOLUNTEER_HOURS_QUESTIONS;
    expect(firefighter).toContain('you were a volunteer firefighter.');
    expect(firefighter).not.toContain('you were a search and rescue volunteer');
    expect(searchAndRescue).toContain('you were a search and rescue volunteer.');
    expect(searchAndRescue).not.toContain('you were a volunteer firefighter');
    expect(searchAndRescue).toContain('add firefighting hours and search and rescue hours together');
    expect(firefighter).toContain('at least 200 hours');
    expect(firefighter).toContain('add firefighting hours and search and rescue hours together');
    expect(firefighter).toContain('also employed you');
    expect(medicalFirstResponder).toContain('at least 200 hours of eligible volunteer emergency medical first responder service');
    expect(medicalFirstResponder).toContain('provincial health authority');
    expect(medicalFirstResponder).toContain('cannot claim the volunteer firefighters');
    expect(VOLUNTEER_EXEMPT_PAY_QUESTION).toBe(`Do any of your T4 entries have an amount in box 87? Answer no if you volunteered without pay or moved all of it to box 14. If unsure, check with your employer.
- Copy box 87 as printed unless the T4 help says to move it. If the total for one employer exceeds $1,000.00, check with that employer. If a slip shows only exempt pay, enter 0.00 in box 14.
- To keep the exemption, leave the federal volunteer credit blank. This includes volunteers with too few hours.
- If you claim the firefighter or search and rescue amount, all box 87 pay becomes taxable. Saskatchewan follows your federal choice.
- The Saskatchewan emergency medical first responder amount can go with the exemption.`);
    const conditions = (role: string) => `Can you confirm all of these statements? Answer no if unsure.
- In 2025 you were ${role}.
- You did at least 200 hours of eligible volunteer firefighting or search and rescue work in 2025. You may add firefighting hours and search and rescue hours together.
- Count emergency calls and time on call, meetings held by the fire department or search and rescue organization, and required training for that work.
- Leave out hours for an organization that also employed you for the same or similar duties.
- If you counted search and rescue hours, check that your organization qualifies. Ask the organization if unsure.
- An eligible search and rescue organization belongs to the Search and Rescue Volunteer Association of Canada, the Civil Air Search and Rescue Association or the Canadian Coast Guard Auxiliary. Recognition as a search and rescue organization by a provincial, municipal or public authority also qualifies.`;
    expect(firefighter).toBe(conditions('a volunteer firefighter'));
    expect(searchAndRescue).toBe(conditions('a search and rescue volunteer'));
    expect(medicalFirstResponder).toBe(`Can you confirm all of these statements? Answer no if unsure.
- You cannot claim the volunteer firefighters’ amount or the search and rescue volunteers’ amount.
- In 2025 you did at least 200 hours of eligible volunteer emergency medical first responder service for the provincial health authority.
- Count medical first responder and related emergency calls, time on call, meetings held by that authority and required training for that service.`);
  });
});

describe('educator school supplies', () => {
  // 25% of line 46800, to the nearest cent with half a cent up, on at most $1,000.
  test.each([
    ['0.01', '$0.01', '$0.00'], // 0.0025
    ['0.02', '$0.02', '$0.01'], // 0.005
    ['400.00', '$400.00', '$100.00'],
    ['999.99', '$999.99', '$250.00'], // 249.9975
    ['1000.00', '$1,000.00', '$250.00'],
    ['1000.01', '$1,000.00', '$250.00'],
    ['25000.00', '$1,000.00', '$250.00'],
  ])('expenses of %s', (given, claimed, credit) => {
    const { result } = estimate(supplies(given));
    expect(money(result, 'T1', '46800')).toBe(claimed);
    expect(money(result, 'T1', '46900')).toBe(credit);
  });

  // Refundable: 341.91 + 250.00 = 591.91 refunded although only $500.00 was deducted.
  test('adds to the refund even beyond the tax deducted', () => {
    expect(outcome(supplies('1000.00'), LOW)).toBe('refund $591.91');
    expect(outcome(supplies('1000.00'))).toBe('balanceOwing $308.06');
    expect(money(estimate(supplies('1000.00')).result, 'T1', '48200')).toBe('$9,250.00');
  });

  test('conditions not met gives a reason and no number', () => {
    for (const expenses of ['500.00', '0.00']) {
      expect(calculateReturn(entries(supplies(expenses, false)), rateFiles)).toEqual({
        status: 'unsupported',
        reasons: [expect.objectContaining({ code: 'EDUCATOR_CONDITIONS_NOT_MET', field: 'educatorSupplies.meetsConditions' })],
      });
    }
  });

  test('the question lists the conditions', () => {
    for (const phrase of ['early childhood educator', 'teaching certificate', 'in 2025', 'consumed or used directly',
      'computers to use outside', 'repaid', 'deducted the cost', 'or tax credit', 'bankrupt']) {
      expect(EDUCATOR_CONDITIONS_QUESTION).toContain(phrase);
    }
  });
});

describe('tax instalments', () => {
  // 558.06 owing with none: 558.05 leaves 0.01, 558.06 leaves nothing, 1,200.00 refunds 641.94.
  test.each([
    ['0.01', 'balanceOwing $558.05'],
    ['558.05', 'balanceOwing $0.01'],
    ['558.06', 'zero'],
    ['1200.00', 'refund $641.94'],
  ])('%s paid', (paid, expected) => {
    expect(money(estimate(instalments(paid)).result, 'T1', '47600')).toBe(formatDollars(parseDollars(paid)));
    expect(outcome(instalments(paid))).toBe(expected);
  });

  test('the question says what to count', () => {
    expect(INSTALMENTS_QUESTION).toContain('for your 2025 tax');
    expect(INSTALMENTS_QUESTION).toContain('line 43700');
  });

  // Refundable: 341.91 + 1,200.00 = 1,541.91.
  test('comes back even when no tax is owed', () => {
    expect(outcome(instalments('1200.00'), LOW)).toBe('refund $1,541.91');
  });
});

describe('blank and zero', () => {
  test.each([
    ['none', {}],
    ['zero amounts', { ...supplies('0.00'), ...instalments('0.00') }],
  ])('%s leaves every new line blank and the return unchanged', (_name, claims) => {
    const { result } = estimate(claims);
    expect(written(result)).toEqual([]);
    expect(outcome(claims)).toBe('balanceOwing $558.06');
  });
});

describe('labels, workings and sources', () => {
  const basis = (line: ResultLine): string => line.basis.map(source => {
    if (source.kind === 'rate') return `${source.jurisdiction}:${source.id}`;
    if (source.kind === 'input') return source.name;
    return `${source.ref.form} ${source.ref.line}`;
  }).join(', ');
  const shown = (result: Result, form: FormId, line: string) => {
    const found = find(result, form, line)!;
    return [found.label, found.working, basis(found)];
  };

  test('the search and rescue lines', () => {
    const { result } = estimate(volunteer('searchAndRescue'));
    expect(shown(result, 'T1', '31240')).toEqual([
      'Search and rescue volunteers\' amount (SRVA)', 'Claim $6,000.00', 'volunteer.claim, federal:volunteerAmount',
    ]);
    expect(shown(result, 'SK428', '58316')).toEqual([
      'Search and rescue volunteers\' amount', 'Line 31240 of your return is claimed, so enter $3,000.00', 'T1 31240, saskatchewan:volunteerAmount',
    ]);
  });

  test.each(['999.99', '1000.00'])('school supplies of %s are not described as limited', expenses => {
    expect(shown(estimate(supplies(expenses)).result, 'T1', '46800')).toEqual([
      'Supplies expenses', 'Your eligible expenses', 'educatorSupplies.expenses, federal:educatorSupplyExpensesMax',
    ]);
  });

  test('each new line', () => {
    const all = { ...volunteer('firefighter'), ...supplies('1500.00'), ...instalments('100.00') };
    const { result } = estimate(all);
    expect(shown(result, 'T1', '31220')).toEqual(['Volunteer firefighters\' amount (VFA)', 'Claim $6,000.00', 'volunteer.claim, federal:volunteerAmount']);
    expect(shown(result, 'SK428', '58315')).toEqual([
      'Volunteer firefighters\' amount', 'Line 31220 of your return is claimed, so enter $3,000.00', 'T1 31220, saskatchewan:volunteerAmount',
    ]);
    expect(shown(result, 'T1', '46800')).toEqual([
      'Supplies expenses', 'Your eligible expenses are limited to $1,000.00', 'educatorSupplies.expenses, federal:educatorSupplyExpensesMax',
    ]);
    expect(shown(result, 'T1', '46900')).toEqual([
      'Eligible educator school supply tax credit', '$1,000.00 times 25%', 'T1 46800, federal:educatorSupplyCreditRate',
    ]);
    expect(shown(result, 'T1', '47600')).toEqual(['Tax paid by instalments', 'Total instalments you paid for 2025', 'taxInstalments']);
  });

  test('the other claims', () => {
    const rescue = estimate(volunteer('searchAndRescue')).result;
    expect(shown(rescue, 'T1', '31240')[0]).toBe('Search and rescue volunteers\' amount (SRVA)');
    expect(shown(rescue, 'SK428', '58316')[0]).toBe('Search and rescue volunteers\' amount');
    expect(shown(estimate(volunteer('medicalFirstResponder')).result, 'SK428', '58317')).toEqual([
      'Volunteer emergency medical first responders\' amount', 'Claim $3,000.00', 'volunteer.claim, saskatchewan:volunteerAmount',
    ]);
  });
});

describe('wrong entries', () => {
  const problems = (claims: Loose): string[] => {
    const answer = calculateReturn(entries(claims), rateFiles);
    if (answer.status !== 'invalid') throw new Error(`expected invalid, got ${answer.status}`);
    return answer.problems.map(problem => problem.field);
  };

  test.each(['volunteer', 'educatorSupplies', 'taxInstalments'])('a missing %s entry is not the same as none', name => {
    const raw = entries({});
    delete raw[name];
    const answer = calculateReturn(raw, rateFiles);
    expect(answer).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field: name })] });
  });

  test.each([
    ['volunteer is not a group', { volunteer: 'firefighter' }, ['volunteer']],
    ['an unknown claim', volunteer('lifeguard'), ['volunteer.claim']],
    ['hours as text', volunteer('firefighter', { had200EligibleHours: 'yes' }), ['volunteer.had200EligibleHours']],
    ['exempt pay blank', volunteer('firefighter', { receivedExemptPay: null }), ['volunteer.receivedExemptPay']],
    ['an empty group', { volunteer: {} }, ['volunteer.claim', 'volunteer.had200EligibleHours', 'volunteer.receivedExemptPay']],
    ['supplies negative', supplies('-1.00'), ['educatorSupplies.expenses']],
    ['supplies blank', { educatorSupplies: { expenses: null, meetsConditions: true } }, ['educatorSupplies.expenses']],
    ['supplies unanswered', { educatorSupplies: { expenses: '1.00' } }, ['educatorSupplies.meetsConditions']],
    ['instalments negative', instalments('-1.00'), ['taxInstalments']],
    ['instalments as a number', instalments(1200), ['taxInstalments']],
    ['instalments with a comma', instalments('1,200.00'), ['taxInstalments']],
    ['instalments as a group', instalments({ paid: '1.00' }), ['taxInstalments']],
  ])('%s', (_name, claims, fields) => expect(problems(claims)).toEqual(fields));

  // Made-up personal text, in a field name and in a value. It must never come back.
  const marker = 'Zzyzx Invented Person 000 000 000';
  test.each([
    ['volunteer claim', volunteer(marker)],
    ['volunteer field', { volunteer: { claim: 'firefighter', had200EligibleHours: true, receivedExemptPay: false, [marker]: marker } }],
    ['supplies', supplies(marker)],
    ['instalments', instalments(marker)],
  ])('personal text in the %s is not repeated back', (_name, claims) => {
    const answer = calculateReturn(entries(claims), rateFiles);
    expect(answer.status).toBe('invalid');
    expect(JSON.stringify(answer)).not.toContain('Zzyzx');
  });
});
