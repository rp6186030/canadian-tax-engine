// Expected answers are worked from 5000-S11 E (25), 5008-S11 E (25), 5000-R E (25),
// 5008-C E (25) and T691 E (25), not from engine output. All people and entries are invented.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { createDraft } from '../../engine/draft';
import { EntryError } from '../../engine/entry-error';
import { federalTuitionAmount } from '../../engine/federal/tuition';
import { worksheet } from '../../engine/federal/worksheet';
import { checkInput } from '../../engine/input/check-input';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections/index';
import { STUDENT_LOAN_INTEREST_QUESTION } from '../../engine/input/sections/studentLoanInterest';
import { TUITION_AMOUNT_QUESTIONS, TUITION_ENROLMENT_QUESTIONS, TUITION_QUESTION } from '../../engine/input/sections/tuition';
import { formatDollars, parseDollars as $ } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { lineKey, type FormId, type ResultLine } from '../../engine/result';
import { calculateReturn } from '../../engine/return';
import { saskatchewanTuitionAmount } from '../../engine/saskatchewan/tuition';

type Loose = Record<string, unknown>;
const rateFiles = {
  federal: parseRateFile(JSON.parse(readFileSync('data/2025/federal.json', 'utf8'))),
  saskatchewan: parseRateFile(JSON.parse(readFileSync('data/2025/saskatchewan.json', 'utf8'))),
};
const tuition = (changes: Loose = {}): Loose => ({
  canadianFees: '0.00', foreignFees: '0.00', unusedFederal: '0.00', unusedSaskatchewan: '0.00',
  trainingCreditLimit: '0.00', trainingCreditClaimed: '0.00', transferredOut: '0.00',
  monthsPartTime: 0, monthsFullTime: 0, disabilityOrImpairment: false, livedInSaskatchewanAtEndOf2024: true, ...changes,
});
const entries = (changes: Loose = {}, slip: Loose = {}): Loose => ({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, questions: Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false])),
  t4Slips: [{ box10: 'SK', box14: '60000.00', box16: null, box16A: null, box18: null, box20: null, box22: '9000.00',
    box24: '0.00', box26: '0.00', box28: { cppQpp: false, ei: false, ppip: false }, box44: null, box52: null,
    box55: null, hasOtherBoxesOrCodes: false, ...slip }], ...changes,
});
function estimate(changes: Loose = {}, slip: Loose = {}) {
  const answer = calculateReturn(entries(changes, slip), rateFiles);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
const find = (lines: readonly ResultLine[], form: FormId, line: string) =>
  lines.find(found => lineKey(found.ref) === lineKey({ form, line }));
const shown = (lines: readonly ResultLine[], form: FormId, line: string) => {
  const value = find(lines, form, line)?.value;
  return value?.kind === 'money' ? formatDollars(value.amount) : value?.count;
};
const rows = (lines: readonly ResultLine[], form: FormId) => Object.fromEntries(lines.filter(line => line.ref.form === form)
  .map(line => [line.ref.line, shown(lines, form, line.ref.line)]));

// Isolated schedule tests supply prior printed rows, so boundaries are independent of other tax math.
function schedule(claim: Loose, taxable = '20000.00', federalTax = '2900.00', federalCredits = '17600.00', skTax = '2100.00', skCredits = '19491.00') {
  const check = checkInput(entries({ tuition: tuition(claim) }));
  if (check.status !== 'supported') throw new Error('Invalid test setup');
  const draft = createDraft(2025);
  const t1 = worksheet(2025, 'T1', undefined, draft.lines);
  for (const [line, amount] of [['26000', taxable], ['76', federalTax], ['101', federalCredits]] as const) {
    t1.money(line, 'Test prior row', $(amount), 'Supplied printed row', [{ input: 'test' }]);
  }
  const sk = worksheet(2025, 'SK428', undefined, draft.lines);
  sk.money('8', 'Test prior row', $(skTax), 'Supplied printed row', [{ input: 'test' }]);
  sk.money('38', 'Test prior row', $(skCredits), 'Supplied printed row', [{ input: 'test' }]);
  federalTuitionAmount(check.input, rateFiles)(draft);
  saskatchewanTuitionAmount(check.input, rateFiles)(draft);
  return draft.lines;
}

describe('Schedule 11 and Schedule SK(S11)', () => {
  // 6,000 Canadian - 500 CTC = 5,500 current. + 1,000 unused = 6,500 available.
  // 20,000 - 17,600 = 2,400 required: 1,000 old first, then 1,400 current.
  // Transfer: min(5,500,5,000) - 1,400 = 3,600. Carry: 6,500 - 2,400 - 3,600 = 500.
  // SK: min(2,000,20,000 - 19,491) = 509; carry 2,000 - 509 = 1,491.
  test('every row, mandatory use order, transfer and both carryforwards', () => {
    const lines = schedule({ canadianFees: '6000.00', unusedFederal: '1000.00', unusedSaskatchewan: '2000.00',
      trainingCreditLimit: '1000.00', trainingCreditClaimed: '500.00', transferredOut: '3600.00',
      monthsPartTime: 2, monthsFullTime: 8, disabilityOrImpairment: true });
    expect(rows(lines, 'Schedule 11')).toEqual({
      1: '$6,000.00', 2: '$3,000.00', 3: '$1,000.00', 4: '$1,000.00', 5: '$500.00', 6: '$5,500.00', 7: '$0.00',
      8: '$5,500.00', 9: '$1,000.00', 10: '$6,500.00', 11: '$20,000.00', 12: '$17,600.00', 13: '$2,400.00',
      14: '$1,000.00', 15: '$1,400.00', 16: '$1,400.00', 17: '$2,400.00', 18: '$6,500.00', 19: '$2,400.00',
      20: '$4,100.00', 21: '$5,000.00', 22: '$1,400.00', 23: '$3,600.00', 24: '$3,600.00', 25: '$500.00',
      32005: 1, 32010: 2, 32020: 8,
    });
    expect(rows(lines, 'Schedule SK(S11)')).toEqual({ 1: '$2,000.00', 2: '$20,000.00', 3: '$19,491.00',
      4: '$509.00', 5: '$509.00', 6: '$2,000.00', 7: '$509.00', 8: '$1,491.00' });
    expect(shown(lines, 'T1', '32300')).toBe('$2,400.00');
    expect(shown(lines, 'SK428', '58560')).toBe('$509.00');
  });

  // Above the thresholds use the printed tax divided by the printed credit rate.
  // 8,319.38 / .145 = 57,375.03448 -> 57,375.03; 5,613.62 / .105 = 53,463.04762 -> 53,463.05.
  test.each([
    ['57374.99', '8319.37', '$57,374.99'], ['57375.00', '8319.38', '$57,375.00'], ['57375.01', '8319.38', '$57,375.03'],
  ])('federal line 11 at taxable income %s', (taxable, tax, expected) => {
    expect(shown(schedule({}, taxable, tax), 'Schedule 11', '11')).toBe(expected);
  });
  test.each([
    ['53462.99', '5613.61', '$53,462.99'], ['53463.00', '5613.62', '$53,463.00'], ['53463.01', '5613.62', '$53,463.05'],
  ])('Saskatchewan line 2 at taxable income %s', (taxable, tax, expected) => {
    expect(shown(schedule({}, taxable, '0.00', '0.00', tax), 'Schedule SK(S11)', '2')).toBe(expected);
  });

  // At 17,600 income the federal available room is zero; at 19,491 the SK room is zero.
  test.each(['17599.99', '17600.00', '17600.01'])('federal zero floor at %s', taxable => {
    const lines = schedule({ unusedFederal: '100.00' }, taxable);
    expect(shown(lines, 'Schedule 11', '14')).toBe(taxable === '17600.01' ? '$0.01' : '$0.00');
  });
  test.each(['19490.99', '19491.00', '19491.01'])('Saskatchewan zero floor at %s', taxable => {
    const lines = schedule({ unusedSaskatchewan: '100.00' }, taxable);
    expect(shown(lines, 'Schedule SK(S11)', '5')).toBe(taxable === '19491.01' ? '$0.01' : '$0.00');
  });

  // 2,400 room: old amounts 2,399.99 / 2,400 / 2,400.01 leave .01 / 0 / 0 for current fees.
  test.each([
    ['2399.99', '$2,399.99', '$0.01', '$0.00'], ['2400.00', '$2,400.00', '$0.00', '$0.00'],
    ['2400.01', '$2,400.00', '$0.00', '$0.01'],
  ])('old tuition %s is used before current tuition', (unusedFederal, old, current, oldLeft) => {
    const lines = schedule({ unusedFederal, canadianFees: '1000.00' });
    expect(shown(lines, 'Schedule 11', '14')).toBe(old);
    expect(shown(lines, 'Schedule 11', '16')).toBe(current);
    // At the upper boundary the extra cent of old tuition is carried forward as well as all current fees.
    if (oldLeft === '$0.01') expect(shown(lines, 'Schedule 11', '25')).toBe('$1,000.01');
  });

  // Foreign tuition joins line 8, but never the 50% calculation on line 2.
  test('foreign fees and unused amounts do not enlarge the training credit', () => {
    const lines = schedule({ canadianFees: '200.00', foreignFees: '9000.00', unusedFederal: '8000.00',
      trainingCreditLimit: '1000.00', trainingCreditClaimed: '100.00' });
    expect(shown(lines, 'Schedule 11', '4')).toBe('$100.00');
    expect(shown(lines, 'Schedule 11', '8')).toBe('$9,100.00');
    expect(shown(lines, 'Schedule 11', '14')).toBe('$2,400.00');
    expect(shown(lines, 'Schedule 11', '16')).toBe('$0.00');
    expect(shown(lines, 'Schedule 11', '25')).toBe('$14,700.00'); // 9,100 + 8,000 - 2,400
  });
});

describe('limits and blank entries', () => {
  test('null leaves all five claim lines and both schedules blank', () => {
    const { result } = estimate();
    for (const [form, line] of [['T1', '31900'], ['T1', '32300'], ['T1', '45350'], ['SK428', '58520'], ['SK428', '58560']] as const) {
      expect(find(result.lines, form, line)).toBeUndefined();
    }
    expect(rows(result.lines, 'Schedule 11')).toEqual({});
    expect(rows(result.lines, 'Schedule SK(S11)')).toEqual({});
  });
  test('an explicit zero schedule preserves enrolment; zero interest and CTC stay blank', () => {
    const { result } = estimate({ tuition: tuition(), studentLoanInterest: '0.00' });
    expect(shown(result.lines, 'Schedule 11', '25')).toBe('$0.00');
    expect(shown(result.lines, 'Schedule SK(S11)', '8')).toBe('$0.00');
    expect(shown(result.lines, 'Schedule 11', '32005')).toBe(0);
    for (const line of ['2', '3', '4', '5', '21', '22', '23', '24']) expect(find(result.lines, 'Schedule 11', line)).toBeUndefined();
    expect(find(result.lines, 'T1', '31900')).toBeUndefined();
    expect(find(result.lines, 'T1', '45350')).toBeUndefined();
  });
  test.each(['0.01', '99.99', '100.00'])('Canadian eligible total %s cannot contain a school over $100', canadianFees => {
    expect(calculateReturn(entries({ tuition: tuition({ canadianFees }) }), rateFiles)).toEqual({ status: 'invalid',
      problems: [{ field: 'tuition.canadianFees', message: 'Include only institutions with eligible fees greater than $100.00, or enter zero.' }] });
  });
  // 100.01 x 50% = 50.005, rounded half up to 50.01.
  test('first cent above the tuition threshold and half-cent training rounding', () => {
    const lines = schedule({ canadianFees: '100.01', trainingCreditLimit: '1000.00', trainingCreditClaimed: '50.01' });
    expect(shown(lines, 'Schedule 11', '2')).toBe('$50.01');
    expect(shown(lines, 'Schedule 11', '6')).toBe('$50.00');
  });
  // Each side of the 50% and notice limits; the computed maximum, never the entered claim, is returned.
  test.each([
    ['1000.00', '2000.00', '499.99', true, '$500.00'], ['1000.00', '2000.00', '500.00', true, '$500.00'],
    ['1000.00', '2000.00', '500.01', false, '$500.00'], ['2000.00', '500.00', '499.99', true, '$500.00'],
    ['2000.00', '500.00', '500.00', true, '$500.00'], ['2000.00', '500.00', '500.01', false, '$500.00'],
    ['0.00', '1000.00', '0.01', false, '$0.00'], ['1000.00', '0.00', '0.01', false, '$0.00'],
  ])('CTC fees %s, notice %s, claim %s', (canadianFees, trainingCreditLimit, trainingCreditClaimed, valid, maximum) => {
    const answer = calculateReturn(entries({ tuition: tuition({ canadianFees, trainingCreditLimit, trainingCreditClaimed }) }), rateFiles);
    if (valid) expect(answer.status).toBe('estimate');
    else expect(answer).toEqual({ status: 'invalid', problems: [{ field: 'tuition.trainingCreditClaimed', message: `The most Canada training credit you can claim is ${maximum}.` }] });
  });
  // At zero income no tuition is used: transfer=min(current,5,000), never unused prior amounts.
  test.each([
    ['4999.99', '4999.99', true, '$4,999.99'], ['5000.00', '5000.00', true, '$5,000.00'],
    ['5000.01', '5000.00', true, '$5,000.00'], ['5000.01', '5000.01', false, '$5,000.00'],
    ['1000.00', '1000.01', false, '$1,000.00'], ['0.00', '0.01', false, '$0.00'],
  ])('transfer fees %s, transfer %s', (canadianFees, transferredOut, valid, maximum) => {
    const answer = calculateReturn(entries({ tuition: tuition({ canadianFees, transferredOut, unusedFederal: '10000.00' }) }, { box14: '0.00' }), rateFiles);
    if (valid) expect(answer.status).toBe('estimate');
    else expect(answer).toEqual({ status: 'invalid', problems: [{ field: 'tuition.transferredOut', message: `The most federal tuition you can transfer is ${maximum}.` }] });
  });
  test('one cent over the transfer limit after required personal use is invalid', () => {
    expect(() => schedule({ canadianFees: '6000.00', unusedFederal: '1000.00', transferredOut: '3600.01' }))
      .toThrow('The most federal tuition you can transfer is $3,600.00.');
    // min(6,000,5,000) - (2,400-1,000) = 3,600.
  });
  test('current use above $5,000 floors the transfer maximum at zero', () => {
    expect(() => schedule({ canadianFees: '10000.00', transferredOut: '0.01' }, '30000.00'))
      .toThrow('The most federal tuition you can transfer is $0.00.');
  });
});

describe('wrong entries, privacy and blocked cases', () => {
  test('entry questions state the verified conditions and ask for mandatory carryforwards', () => {
    for (const words of ['own studies', 'even if you do not want', '2024 notice']) expect(TUITION_QUESTION).toContain(words);
    expect(TUITION_AMOUNT_QUESTIONS.canadianFees).toContain('more than $100');
    expect(TUITION_AMOUNT_QUESTIONS.foreignFees).toContain('TL11A, TL11C');
    expect(TUITION_AMOUNT_QUESTIONS.unusedFederal).toContain('must be used first');
    expect(TUITION_AMOUNT_QUESTIONS.unusedSaskatchewan).toContain('Current-year fees do not create');
    expect(TUITION_AMOUNT_QUESTIONS.trainingCreditLimit).toContain('for 2025');
    for (const words of ['file a return', 'lived in Canada throughout 2025', 'at least 26 and under 66',
      'positive 2025 Canada training credit limit', 'post-secondary', 'certified', 'examination fees', 'Foreign fees do not qualify']) {
      expect(TUITION_AMOUNT_QUESTIONS.trainingCreditClaimed).toContain(words);
    }
    for (const words of ['one designated parent or grandparent', 'transfer authorization', 'cannot transfer unused amounts from earlier years', '$5,000', 'must use yourself']) {
      expect(TUITION_AMOUNT_QUESTIONS.transferredOut).toContain(words);
    }
    expect(TUITION_ENROLMENT_QUESTIONS.monthsPartTime).toContain('box 24');
    expect(TUITION_ENROLMENT_QUESTIONS.monthsFullTime).toContain('box 25');
    expect(TUITION_ENROLMENT_QUESTIONS.disabilityOrImpairment).toContain('medical practitioner');
    expect(TUITION_ENROLMENT_QUESTIONS.livedInSaskatchewanAtEndOf2024).toContain('2016');
    for (const words of ['preceding five years', 'not claimed before', 'oldest unused interest first', 'legally responsible',
      'Canada Student Loans Act', 'Canada Student Financial Assistance Act', 'Apprentice Loans Act',
      'provincial or territorial law', 'private loans', 'combined, renegotiated or reconsolidated', 'court judgment']) {
      expect(STUDENT_LOAN_INTEREST_QUESTION).toContain(words);
    }
  });
  test.each(['tuition', 'studentLoanInterest'])('missing %s is not none', field => {
    const raw = entries(); delete raw[field];
    const answer = calculateReturn(raw, rateFiles);
    expect(answer).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field })] });
  });
  test.each(['canadianFees', 'foreignFees', 'unusedFederal', 'unusedSaskatchewan', 'trainingCreditLimit', 'trainingCreditClaimed', 'transferredOut'])('validates %s', field => {
    for (const value of [undefined, null, '-0.01', '1.5', '1,000.00', ' 1.00', 1, 'Private Marker']) {
      const answer = calculateReturn(entries({ tuition: tuition({ [field]: value }) }), rateFiles);
      expect(answer).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field: `tuition.${field}` })] });
      expect(JSON.stringify(answer)).not.toContain('Private Marker');
    }
  });
  test.each(['monthsPartTime', 'monthsFullTime'])('validates %s with both boundaries', field => {
    for (const value of [-1, 13, 1.5, '1', null, undefined]) {
      expect(calculateReturn(entries({ tuition: tuition({ [field]: value }) }), rateFiles))
        .toEqual({ status: 'invalid', problems: [expect.objectContaining({ field: `tuition.${field}` })] });
    }
    for (const value of [0, 12]) expect(estimate({ tuition: tuition({ [field]: value }) }).status).toBe('estimate');
  });
  test.each(['disabilityOrImpairment', 'livedInSaskatchewanAtEndOf2024'])('validates boolean %s', field => {
    for (const value of [undefined, null, 'yes', 1]) expect(calculateReturn(entries({ tuition: tuition({ [field]: value }) }), rateFiles))
      .toEqual({ status: 'invalid', problems: [expect.objectContaining({ field: `tuition.${field}` })] });
  });
  test.each([[], 'Private Marker', 1, { ...tuition(), 'Private Marker': 'Private Marker' }])('rejects malformed tuition without repeating personal text', value => {
    const answer = calculateReturn(entries({ tuition: value }), rateFiles);
    expect(answer.status).toBe('invalid'); expect(JSON.stringify(answer)).not.toContain('Private Marker');
  });
  test.each(['-1.00', '1.5', '1,000.00', 1, [], {}, 'Private Marker'])('rejects malformed interest without repeating it', value => {
    const answer = calculateReturn(entries({ studentLoanInterest: value }), rateFiles);
    expect(answer).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field: 'studentLoanInterest' })] });
    expect(JSON.stringify(answer)).not.toContain('Private Marker');
  });
  test('previous province remains blocked even with zero current unused amounts', () => {
    // Current federal/SK zeros do not establish the special 2016-based amount in the SK(S11) note.
    expect(calculateReturn(entries({ tuition: tuition({ livedInSaskatchewanAtEndOf2024: false }) }), rateFiles))
      .toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'TUITION_PREVIOUS_PROVINCE' })] });
  });
  test.each([25, 26, 64, 65, 66])('training credit eligibility age %i', age => {
    const answer = calculateReturn(entries({ birthYear: 2025 - age, tuition: tuition({ canadianFees: '1000.00', trainingCreditLimit: '1000.00', trainingCreditClaimed: '100.00' }) }), rateFiles);
    expect(answer.status).toBe(age >= 26 && age < 65 ? 'estimate' : 'unsupported');
    if (age === 25 || age === 66) expect(answer).toMatchObject({ reasons: expect.arrayContaining([expect.objectContaining({ code: 'TRAINING_CREDIT_AGE' })]) });
  });
  test('a younger student with no training claim may still claim tuition', () => {
    expect(estimate({ birthYear: 2000, tuition: tuition({ canadianFees: '1000.00' }) }).status).toBe('estimate');
  });
  test('transfers to you, scholarships and LLP remain blocked', () => {
    for (const key of ['tuitionTransferredToYou', 'scholarships', 'lifelongLearningPlan']) {
      // Resolve by the existing question text below: the engine owns its exact question ids.
      const question = key === 'tuitionTransferredToYou' ? key
        : Object.keys(QUESTIONS).find(name => key === 'scholarships'
          ? /scholarship/i.test(QUESTIONS[name as keyof typeof QUESTIONS].ask)
          : /Lifelong Learning Plan/.test(QUESTIONS[name as keyof typeof QUESTIONS].ask));
      expect(question).toBeDefined();
      const raw = entries({ tuition: tuition() });
      raw['questions'] = { ...raw['questions'] as Loose, [question!]: true };
      expect(calculateReturn(raw, rateFiles).status).toBe('unsupported');
    }
  });
  test('only EntryError is translated to invalid; internal errors still throw', () => {
    expect(new EntryError('tuition.transferredOut', 'Calculated limit')).toMatchObject({ field: 'tuition.transferredOut', message: 'Calculated limit' });
    const broken = { ...rateFiles, federal: { ...rateFiles.federal, values: { ...rateFiles.federal.values, tuitionTaxRate: undefined } } };
    // Deliberately corrupt a parsed rate file, mimicking an internal programming error.
    expect(() => calculateReturn(entries({ tuition: tuition() }), broken as unknown as typeof rateFiles)).toThrow('tuitionTaxRate must be present');
  });
});
