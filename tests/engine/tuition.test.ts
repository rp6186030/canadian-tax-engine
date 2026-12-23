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
      32000: '$6,000.00', 2: '$3,000.00', 3: '$1,000.00', 4: '$1,000.00', 5: '$500.00', 6: '$5,500.00', 32001: '$0.00',
      8: '$5,500.00', 9: '$1,000.00', 10: '$6,500.00', 11: '$20,000.00', 12: '$17,600.00', 13: '$2,400.00',
      14: '$1,000.00', 15: '$1,400.00', 16: '$1,400.00', 17: '$2,400.00', 18: '$6,500.00', 19: '$2,400.00',
      20: '$4,100.00', 21: '$5,000.00', 22: '$1,400.00', 23: '$3,600.00', 32700: '$3,600.00', 25: '$500.00',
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

  // With no old tuition the current-year claim is min(current,2,400).
  test.each([
    ['2399.99', '$2,399.99', '$0.00'], ['2400.00', '$2,400.00', '$0.00'], ['2400.01', '$2,400.00', '$0.01'],
  ])('current tuition at the personal-use boundary %s', (foreignFees, expected, carry) => {
    const lines = schedule({ foreignFees });
    expect(shown(lines, 'Schedule 11', '16')).toBe(expected);
    expect(shown(lines, 'Schedule 11', '25')).toBe(carry);
  });
  // SK room = 20,000 - 19,491 = 509: claim the lesser of unused and room.
  test.each([
    ['508.99', '$508.99', '$0.00'], ['509.00', '$509.00', '$0.00'], ['509.01', '$509.00', '$0.01'],
  ])('Saskatchewan unused amount at the personal-use boundary %s', (unusedSaskatchewan, expected, carry) => {
    const lines = schedule({ unusedSaskatchewan });
    expect(shown(lines, 'Schedule SK(S11)', '5')).toBe(expected);
    expect(shown(lines, 'Schedule SK(S11)', '8')).toBe(carry);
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
    for (const code of ['32005', '32010', '32020']) expect(find(result.lines, 'Schedule 11', code)).toBeUndefined();
    for (const line of ['2', '3', '4', '5', '21', '22', '23', '32700']) expect(find(result.lines, 'Schedule 11', line)).toBeUndefined();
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
    expect(shown(schedule({ canadianFees: '6000.00', unusedFederal: '1000.00', transferredOut: '3599.99' }), 'Schedule 11', '25')).toBe('$1,000.01');
    expect(shown(schedule({ canadianFees: '6000.00', unusedFederal: '1000.00', transferredOut: '3600.00' }), 'Schedule 11', '25')).toBe('$1,000.00');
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

describe('final refund, balance and minimum tax', () => {
  const claims = { tuition: tuition({ canadianFees: '4000.00', unusedFederal: '2000.00', unusedSaskatchewan: '1000.00',
    trainingCreditLimit: '1000.00', trainingCreditClaimed: '500.00' }), studentLoanInterest: '310.00' };

  // T4 pay 60,000, no pensionable/insurable earnings. Federal tax 8,319.38 + 2,625 x 20.5% = 8,857.51.
  // SK tax 5,613.62 + 6,537 x 12.5% = 6,430.75. Basic credits: federal 17,600 x 14.5% = 2,552;
  // SK 19,491 x 10.5% = 2,046.56. Baseline payable = 6,305.51 + 4,384.19 = 10,689.70.
  // Tuition: 4,000 - 500 + 2,000 = 5,500; loan interest 310. Federal credits = 23,410 x 14.5% = 3,394.45.
  // SK credits = (19,491 + 1,000 + 310) x 10.5% = 2,184.11. Payable = 5,463.06 + 4,246.64 = 9,709.70.
  // 9,000 deducted + 500 refundable CTC => balance 209.70. With 11,000 deducted, refund = 1,790.30.
  test.each([['9000.00', 'balanceOwing', '209.70'], ['11000.00', 'refund', '1790.30']] as const)(
    'all five lines reach the %s withholding outcome', (box22, kind, amount) => {
      const baseline = estimate({}, { box22 });
      expect(shown(baseline.result.lines, 'T1', '43500')).toBe('$10,689.70');
      const { result, outcome } = estimate(claims, { box22 });
      expect(shown(result.lines, 'T1', '31900')).toBe('$310.00');
      expect(shown(result.lines, 'T1', '32300')).toBe('$5,500.00');
      expect(shown(result.lines, 'T1', '45350')).toBe('$500.00');
      expect(shown(result.lines, 'SK428', '58520')).toBe('$310.00');
      expect(shown(result.lines, 'SK428', '58560')).toBe('$1,000.00');
      expect(shown(result.lines, 'T1', '42000')).toBe('$5,463.06');
      expect(shown(result.lines, 'T1', '42800')).toBe('$4,246.64');
      expect(shown(result.lines, 'T1', '43500')).toBe('$9,709.70');
      expect(outcome).toEqual({ kind, amount: $(amount) });
    },
  );

  // Only 2,400 federal room at 20,000 income. Interest is after T1 row 101 and SK428 row 38.
  // It must not shrink the tuition used (2,400 federal; 509 SK), even though it creates excess credits.
  test('interest does not reduce the mandatory tuition use; excess credits are not refunded', () => {
    const { result, outcome } = estimate({ tuition: tuition({ canadianFees: '6000.00', unusedSaskatchewan: '2000.00' }), studentLoanInterest: '310.00' },
      { box14: '20000.00', box22: '500.00' });
    expect(shown(result.lines, 'T1', '32300')).toBe('$2,400.00');
    expect(shown(result.lines, 'SK428', '58560')).toBe('$509.00');
    expect(shown(result.lines, 'Schedule 11', '25')).toBe('$3,600.00');
    expect(shown(result.lines, 'Schedule SK(S11)', '8')).toBe('$1,491.00');
    expect(shown(result.lines, 'T1', '43500')).toBe('$0.00');
    expect(outcome).toEqual({ kind: 'refund', amount: $('500.00') });
  });

  // With zero income the non-refundable credits have no effect; only CTC is refundable.
  test('training credit is refunded when there is no tax', () => {
    const { result, outcome } = estimate({ tuition: tuition({ canadianFees: '1000.00', trainingCreditLimit: '500.00', trainingCreditClaimed: '500.00' }) },
      { box14: '0.00', box22: '0.00' });
    expect(shown(result.lines, 'T1', '43500')).toBe('$0.00');
    expect(shown(result.lines, 'Schedule 11', '25')).toBe('$500.00');
    expect(outcome).toEqual({ kind: 'refund', amount: $('500.00') });
  });

  // T1 credit sum 17,600 + 60,000 = 77,600: line 33800 = 11,252.
  // 5000-D1 E (25) p.7: top-up = (11,252 - 8,319.38) x 3.45% = 101.18; line 35000 = 11,353.18.
  test('tuition reaches the existing top-up worksheet', () => {
    const { result } = estimate({ tuition: tuition({ canadianFees: '60000.00' }) }, { box14: '150000.00' });
    expect(shown(result.lines, 'T1', '33800')).toBe('$11,252.00');
    expect(shown(result.lines, 'T1', '34990')).toBe('$101.18');
    expect(shown(result.lines, 'T1', '35000')).toBe('$11,353.18');
  });

  const refused = { status: 'unsupported', reasons: [{ code: 'MINIMUM_TAX_OWED', field: 'input', cra: 'Form T691; T1 line 41700',
    message: 'You owe alternative minimum tax (Form T691). BrightTax cannot calculate it yet, so no amount is shown.' }] };

  // Pay 600,000 minus dues 500,000 = 100,000; T691 add-back 250,000 => adjusted income 350,000.
  // Tuition 1,500 - CTC 500 = 1,000; interest 310. Line 33800 = 18,910 x 14.5% = 2,741.95.
  // T691 row 98 = 1,370.98; row 103 = (350,000 - 177,882) x 20.5% - 1,370.98 = 33,913.21.
  // Regular federal tax 17,057.51 - 2,741.95 = 14,315.56. Minimum tax owed => no result or outcome.
  test('a minimum-tax return with every new claim is still refused', () => {
    const answer = calculateReturn(entries({ tuition: tuition({ canadianFees: '1500.00', unusedSaskatchewan: '1000.00',
      trainingCreditLimit: '500.00', trainingCreditClaimed: '500.00' }), studentLoanInterest: '310.00' },
    { box14: '600000.00', box44: '500000.00' }), rateFiles);
    expect(answer).toEqual(refused);
  });

  // Pay 400,000, dues 250,000: taxable 150,000; T691 adjusted 275,000, gross minimum 19,909.19.
  // Without tuition: minimum 18,633.19 < regular 26,694.25, so supported.
  // With 120,000 tuition: line 33800 = 137,600 x 14.5% = 19,952; T691 row 98 = 9,976.
  // Minimum = 9,933.19. Top-up = (19,952 - 8,319.38) x 3.45% = 401.33.
  // Regular = 29,246.25 - 19,952 - 401.33 = 8,892.92, below minimum => refuse.
  test('tuition can itself turn a supported return into a minimum-tax refusal', () => {
    const slip = { box14: '400000.00', box44: '250000.00' };
    expect(estimate({}, slip).status).toBe('estimate');
    expect(calculateReturn(entries({ tuition: tuition({ canadianFees: '120000.00' }) }, slip), rateFiles)).toEqual(refused);
  });
});

describe('every printed label, working and source', () => {
  const metadata = (lines: readonly ResultLine[], form: FormId) => Object.fromEntries(lines.filter(line => line.ref.form === form).map(line => [
    line.ref.line, [line.label, line.working, line.basis.map(source => {
      if (source.kind === 'input') return source.name;
      if (source.kind === 'rate') return `${source.year}:${source.jurisdiction}:${source.id}`;
      return `${source.ref.form}:${source.ref.line}`;
    }).join(', ')],
  ]));
  const claim = { canadianFees: '6000.00', unusedFederal: '1000.00', unusedSaskatchewan: '2000.00',
    trainingCreditLimit: '1000.00', trainingCreditClaimed: '500.00', transferredOut: '3600.00',
    monthsPartTime: 2, monthsFullTime: 8, disabilityOrImpairment: true };

  test('all federal schedule rows when claiming training credit and making a transfer', () => {
    expect(metadata(schedule(claim), 'Schedule 11')).toEqual({
      32000: ['Eligible tuition fees paid to Canadian educational institutions for 2025 (fees for each institution must be more than $100)',
        'Schedule 11 row 1: eligible Canadian fees from your tuition certificates or official receipts', 'tuition.canadianFees, 2025:federal:tuitionCanadianFeesMinimum'],
      2: ['Line 2', '$6,000.00 times 50%', 'Schedule 11:32000, 2025:federal:tuitionTrainingCreditRate'],
      3: ['Your Canada training credit limit from your latest notice of assessment or reassessment', 'Your Canada training credit limit for 2025', 'tuition.trainingCreditLimit'],
      4: ['Enter whichever is less: amount from line 2 or line 3.', 'The lesser of $3,000.00 and $1,000.00', 'Schedule 11:2, Schedule 11:3'],
      5: ['Your Canada training credit', 'Your chosen claim, no more than Schedule 11 line 4', 'tuition.trainingCreditClaimed, Schedule 11:4'],
      6: ['Canadian tuition amount available for 2025:', '$6,000.00 minus $500.00', 'Schedule 11:32000, Schedule 11:5'],
      32001: ['Eligible tuition fees paid to foreign educational institutions for 2025', 'Schedule 11 row 7: eligible foreign fees from your tuition certificates or official receipts', 'tuition.foreignFees'],
      8: ['Line 6 plus line 7', '$5,500.00 plus $0.00', 'Schedule 11:6, Schedule 11:32001'],
      9: ['Unused federal tuition from your 2024 notice of assessment or reassessment', 'Your unused federal tuition, including any pre-2017 education and textbook amounts', 'tuition.unusedFederal'],
      10: ['Total tuition amount available for 2025:', '$5,500.00 plus $1,000.00', 'Schedule 11:8, Schedule 11:9'],
      11: ['Line 11', 'T1 line 26000 is $57,375.00 or less', 'T1:26000, 2025:federal:tuitionIncomeThreshold'],
      12: ['Enter the amount from line 101 of your return.', 'T1 line 101', 'T1:101'],
      13: ['Line 11 minus line 12 (if negative, enter "0")', '$20,000.00 minus $17,600.00, not below zero', 'Schedule 11:11, Schedule 11:12'],
      14: ['Unused tuition amount that you are claiming for 2025:', 'The lesser of $1,000.00 and $2,400.00; unused amounts must be used first', 'Schedule 11:9, Schedule 11:13'],
      15: ['Line 13 minus line 14', '$2,400.00 minus $1,000.00', 'Schedule 11:13, Schedule 11:14'],
      16: ['2025 tuition amount:', 'The lesser of $5,500.00 and $1,400.00', 'Schedule 11:8, Schedule 11:15'],
      17: ['Your federal tuition amount', '$1,000.00 plus $1,400.00', 'Schedule 11:14, Schedule 11:16'],
      18: ['Amount from line 10 of the previous page', 'Schedule 11 line 10', 'Schedule 11:10'],
      19: ['Amount from line 17 of the previous page', 'Schedule 11 line 17', 'Schedule 11:17'],
      20: ['Total unused federal tuition amount', '$6,500.00 minus $2,400.00', 'Schedule 11:18, Schedule 11:19'],
      21: ['Amount from line 8 of the previous page (maximum $5,000)', 'The lesser of $5,500.00 and $5,000.00', 'Schedule 11:8, 2025:federal:tuitionTransferMaximum'],
      22: ['Amount from line 16 of the previous page', 'Schedule 11 line 16', 'Schedule 11:16'],
      23: ['Unused federal tuition amount available to transfer', '$5,000.00 minus $1,400.00, not below zero', 'Schedule 11:21, Schedule 11:22'],
      32700: ['Federal tuition amount transferred', 'Schedule 11 row 24: your authorized transfer, no more than Schedule 11 line 23', 'tuition.transferredOut, Schedule 11:23'],
      25: ['Unused federal tuition amount available to carry forward to a future year', '$4,100.00 minus $3,600.00', 'Schedule 11:20, Schedule 11:32700'],
      32005: ['Tick this box if you were eligible for the disability tax credit in 2025 or had a mental or physical impairment in 2025 and a medical practitioner has certified that you cannot reasonably be expected to be enrolled as a full-time student because of the effects of your impairment.',
        'Box checked', 'tuition.disabilityOrImpairment'],
      32010: ['Number of months you were enrolled as a part-time student (box 24 of your Form T2202 and column B of your forms TL11A and TL11C) (maximum 12)',
        'Part-time months from your tuition and enrolment certificates', 'tuition.monthsPartTime'],
      32020: ['Number of months you were enrolled as a full-time student (box 25 of your Form T2202 and column C of your forms TL11A and TL11C) (maximum 12)',
        'Full-time months from your tuition and enrolment certificates', 'tuition.monthsFullTime'],
    });
  });

  test('all Saskatchewan schedule rows', () => {
    expect(metadata(schedule(claim), 'Schedule SK(S11)')).toEqual({
      1: ['Unused tuition and education amounts:', 'Unused Saskatchewan tuition and education from your 2024 notice of assessment or reassessment; you lived in Saskatchewan at the end of 2024',
        'tuition.unusedSaskatchewan, tuition.livedInSaskatchewanAtEndOf2024'],
      2: ['Line 2', 'T1 line 26000 is $53,463.00 or less', 'T1:26000, 2025:saskatchewan:tuitionIncomeThreshold'],
      3: ['Enter the amount from line 38 of your Form SK428.', 'SK428 line 38', 'SK428:38'],
      4: ['Line 2 minus line 3 (if negative, enter "0")', '$20,000.00 minus $19,491.00, not below zero', 'Schedule SK(S11):2, Schedule SK(S11):3'],
      5: ['Your unused Saskatchewan tuition and education amounts claimed for 2025', 'The lesser of $2,000.00 and $509.00', 'Schedule SK(S11):1, Schedule SK(S11):4'],
      6: ['Amount from line 1 above', 'Schedule SK(S11) line 1', 'Schedule SK(S11):1'],
      7: ['Amount from line 5 above', 'Schedule SK(S11) line 5', 'Schedule SK(S11):5'],
      8: ['Unused provincial tuition and education amounts available to carry forward to a future year', '$2,000.00 minus $509.00', 'Schedule SK(S11):6, Schedule SK(S11):7'],
    });
  });

  test('wording and sources for every alternative branch', () => {
    const lines = schedule({ canadianFees: '1000.00' }, '60000.00', '8857.51', '17600.00', '6430.75');
    const federal = metadata(lines, 'Schedule 11');
    expect(federal['6']).toEqual(['Canadian tuition amount available for 2025:', 'Line 1; no Canada training credit is claimed',
      'Schedule 11:32000, tuition.trainingCreditClaimed']);
    expect(federal['11']).toEqual(['Line 11', 'T1 line 76: $8,857.51 divided by 14.5%',
      'T1:26000, 2025:federal:tuitionIncomeThreshold, T1:76, 2025:federal:tuitionTaxRate']);
    expect(federal['25']).toEqual(['Unused federal tuition amount available to carry forward to a future year',
      'Line 20; no tuition is transferred', 'Schedule 11:20, tuition.transferredOut']);
    expect(federal['32005']).toBeUndefined();
    expect(metadata(lines, 'Schedule SK(S11)')['2']).toEqual(['Line 2', 'SK428 line 8: $6,430.75 divided by 10.5%',
      'T1:26000, 2025:saskatchewan:tuitionIncomeThreshold, SK428:8, 2025:saskatchewan:tuitionTaxRate']);
  });

  test('all five main-form lines carry full labels and their own sources', () => {
    const { result } = estimate({ tuition: tuition({ canadianFees: '1000.00', trainingCreditLimit: '100.00', trainingCreditClaimed: '100.00', unusedSaskatchewan: '100.00' }), studentLoanInterest: '310.00' });
    const federal = metadata(result.lines, 'T1');
    const sk = metadata(result.lines, 'SK428');
    expect(federal['31900']).toEqual(['Interest paid on your student loans (go to canada.ca/taxes-students)',
      'Eligible student loan interest you chose to claim', 'studentLoanInterest']);
    expect(federal['32300']).toEqual(['Your federal tuition amount (complete Schedule 11)', 'Schedule 11 line 17', 'Schedule 11:17']);
    expect(federal['45350']).toEqual(['Canada training credit (CTC) (complete Schedule 11)', 'Schedule 11 line 5', 'Schedule 11:5']);
    expect(sk['58520']).toEqual(['Interest paid on your student loans (amount from line 31900 of your return)', 'T1 line 31900', 'T1:31900']);
    expect(sk['58560']).toEqual(['Your unused tuition and education amounts (attach Schedule SK(S11))', 'Schedule SK(S11) line 5', 'Schedule SK(S11):5']);
  });
});

describe('review regressions and complete eligibility instructions', () => {
  // Interest alone: 310 x 14.5% = 44.95 federal, 310 x 10.5% = 32.55 SK.
  // Baseline payable 10,689.70 falls to 10,612.20; 9,000 withheld leaves 1,612.20 owing.
  test('student loan interest reaches both forms without a tuition entry', () => {
    const answer = estimate({ tuition: null, studentLoanInterest: '310.00' });
    expect(shown(answer.result.lines, 'T1', '31900')).toBe('$310.00');
    expect(shown(answer.result.lines, 'SK428', '58520')).toBe('$310.00');
    expect(answer.outcome).toEqual({ kind: 'balanceOwing', amount: $('1612.20') });
  });

  test.each(['0.00', '1000.00'])('an explicit prior-province mover is refused with unused SK %s', unusedSaskatchewan => {
    expect(calculateReturn(entries({ tuition: tuition({ unusedSaskatchewan, livedInSaskatchewanAtEndOf2024: false }) }), rateFiles))
      .toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'TUITION_PREVIOUS_PROVINCE' })] });
  });
  test.each([null, tuition(), tuition({ unusedSaskatchewan: '1000.00' })])('the always-required residence question refuses movers even with none', claim => {
    const raw = entries({ tuition: claim });
    raw['questions'] = { ...raw['questions'] as Loose, livedOutsideSaskatchewanAtEndOf2024: true };
    expect(calculateReturn(raw, rateFiles)).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({
      code: 'TUITION_PREVIOUS_PROVINCE', field: 'questions.livedOutsideSaskatchewanAtEndOf2024',
    })] });
  });
  test('residence cannot be omitted when tuition is none', () => {
    const raw = entries({ tuition: null });
    delete (raw['questions'] as Loose)['livedOutsideSaskatchewanAtEndOf2024'];
    expect(calculateReturn(raw, rateFiles)).toEqual({ status: 'invalid', problems: [{
      field: 'questions.livedOutsideSaskatchewanAtEndOf2024', message: 'Answer yes or no.',
    }] });
  });
  test('uncertain eligibility stops even if the student entered a receipt amount', () => {
    const raw = entries({ tuition: tuition({ canadianFees: '2000.00' }) });
    raw['questions'] = { ...raw['questions'] as Loose, tuitionEligibilityUncertain: true };
    expect(calculateReturn(raw, rateFiles)).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({
      code: 'TUITION_ELIGIBILITY_UNRESOLVED', field: 'questions.tuitionEligibilityUncertain',
    })] });
  });
  test('an Error with the same name as EntryError still propagates unchanged', () => {
    const error = new Error('Internal failure');
    error.name = 'EntryError';
    const broken = { ...rateFiles, federal: Object.defineProperty({ ...rateFiles.federal }, 'values', {
      get: () => { throw error; },
    }) };
    let caught: unknown;
    try { calculateReturn(entries(), broken); } catch (thrown) { caught = thrown; }
    expect(caught).toBe(error);
  });

  // The lifetime cap is 5,000. The actual notice limit must still restrict the claim.
  test.each(['4999.99', '5000.00'])('a notice limit at or below the lifetime ceiling %s is preserved', limit => {
    const answer = estimate({ tuition: tuition({ canadianFees: '10002.00', trainingCreditLimit: limit, trainingCreditClaimed: limit }) });
    expect(shown(answer.result.lines, 'Schedule 11', '3')).toBe(formatDollars($(limit)));
    expect(shown(answer.result.lines, 'T1', '45350')).toBe(formatDollars($(limit)));
  });
  test.each(['0.00', '5000.01', '5001.00'])('a notice over the ceiling is invalid even if the claim is %s', trainingCreditClaimed => {
    expect(calculateReturn(entries({ tuition: tuition({ canadianFees: '10002.00', trainingCreditLimit: '5001.00', trainingCreditClaimed }) }), rateFiles))
      .toEqual({ status: 'invalid', problems: [{ field: 'tuition.trainingCreditLimit',
        message: 'The Canada training credit limit cannot exceed the lifetime ceiling of $5,000.00. Check your notice of assessment.' }] });
  });
  test('one cent above the notice ceiling is rejected without echoing the entry', () => {
    const answer = calculateReturn(entries({ tuition: tuition({ trainingCreditLimit: '5000.01' }) }), rateFiles);
    expect(answer.status).toBe('invalid');
    expect(JSON.stringify(answer)).not.toContain('5000.01');
  });
  test('the ceiling is read from the supplied rate data rather than a code constant', () => {
    const raw = JSON.parse(readFileSync('data/2025/federal.json', 'utf8'));
    raw.values.trainingCreditLifetimeMaximum.amount = '4000.00'; // invented test ceiling
    const answer = calculateReturn(entries({ tuition: tuition({ trainingCreditLimit: '4000.01' }) }),
      { ...rateFiles, federal: parseRateFile(raw) });
    expect(answer).toEqual({ status: 'invalid', problems: [{ field: 'tuition.trainingCreditLimit',
      message: 'The Canada training credit limit cannot exceed the lifetime ceiling of $4,000.00. Check your notice of assessment.' }] });
  });

  test.each([
    [false, 0, 0, []], [true, 0, 0, ['32005']], [false, 1, 0, ['32010']],
    [false, 0, 12, ['32020']], [true, 12, 12, ['32005', '32010', '32020']],
  ] as const)('enrolment outputs only checked and positive boxes (%s, %s, %s)', (disabilityOrImpairment, monthsPartTime, monthsFullTime, expected) => {
    const { result } = estimate({ tuition: tuition({ disabilityOrImpairment, monthsPartTime, monthsFullTime }) });
    const codes = result.lines.filter(line => line.ref.form === 'Schedule 11' && ['32005', '32010', '32020'].includes(line.ref.line));
    expect(codes.map(line => line.ref.line)).toEqual(expected);
    for (const line of codes) expect(line.value).toEqual({ kind: 'count', count:
      line.ref.line === '32005' ? 1 : line.ref.line === '32010' ? monthsPartTime : monthsFullTime });
  });

  // Whole exclusions and instructions, not words that would still match after reversing the meaning.
  test('private, combined and court-judgment loans are excluded explicitly', () => {
    expect(STUDENT_LOAN_INTEREST_QUESTION).toContain('Do not include private loans, loans combined, renegotiated or reconsolidated with another loan, or interest paid because of a court judgment for failing to repay.');
  });
  test('Canadian per-institution threshold and receipt requirements are complete instructions', () => {
    expect(TUITION_AMOUNT_QUESTIONS.canadianFees.split('\n\n')[0]).toBe('What Canadian tuition and examination fees qualify for 2025? Count only institutions where your eligible fees were more than $100. Enter zero if none.');
    expect(TUITION_AMOUNT_QUESTIONS.canadianFees.split('\n\n')[3]).toBe('Use only the amount identified as eligible tuition or eligible examination fees on your T2202, official tax receipt or certification letter, for the part of the course or exam taken in 2025. Do not enter the total bill or add an expense already included in that eligible amount. Keep the supporting document. If the school refunded fees, use its amended certificate. A payment receipt alone is not enough unless it certifies the eligible amount and the course or exam.');
    expect(TUITION_AMOUNT_QUESTIONS.canadianFees.split('\n\n')[4]).toBe('Remove fees your employer paid or reimbursed unless that payment is included in your income. Remove fees covered by a tax-free education allowance from your parent\'s employer. Remove fees covered by assistance or a reimbursement you were entitled to under a federal or provincial program for entering or returning to work, unless included in your income. For tuition, also remove fees paid or reimbursable under a federal athlete-assistance program unless included in your income. A certificate does not override these exclusions. Report scholarships separately when asked.');
  });
  test('Canadian course and exam eligibility cannot lose their conditions', () => {
    expect(TUITION_AMOUNT_QUESTIONS.canadianFees.split('\n\n')[1]).toBe('Courses: you must have enrolled at a Canadian university, college or other institution offering post-secondary courses, or an occupational-skills school certified by the Minister of Employment and Social Development. The course must be at the post-secondary level, normally giving credit toward a degree, diploma or certificate and requiring high-school completion. For a non-post-secondary course, or a course at a certified occupational-skills school, you must have been at least 16 at the end of 2025 and taking it to gain enough skills to work in an occupation or improve skills you already use in that occupation. Personal-interest or recreational courses do not qualify. An introductory occupational course alone normally does not qualify unless you also take the further courses needed to work in that occupation.');
    expect(TUITION_AMOUNT_QUESTIONS.canadianFees.split('\n\n')[2]).toBe('Exams: include an exam taken in 2025 only if it is required for professional status recognized by federal or provincial law, or a trade licence or certification, that lets you practise in Canada. Pay the fee to an eligible educational institution, professional association, provincial ministry or similar body. Admission tests for starting a course of study do not qualify as professional exams. An exam-preparation course does not qualify as an exam fee; assess it separately under the course rules.');
  });
  test('foreign fees require documents, and the university and commuter routes stay distinct', () => {
    expect(TUITION_AMOUNT_QUESTIONS.foreignFees.split('\n\n')).toEqual([
      'What foreign tuition fees qualify for your studies in 2025? Enter only eligible fees supported by your TL11A, TL11C or other official tuition tax receipt and certification. Do not include foreign fees without supporting documents. Enter zero if none.',
      'University route: you must have attended full time at a recognized university outside Canada in a course leading to a bachelor-level or higher degree. The institution itself must be able to grant that level of degree. Each course normally must last at least three consecutive weeks. There is no $100 minimum for this route. Full-time scheduled, interactive online attendance can qualify if the university confirms it. Correspondence or self-paced study without that attendance does not qualify.',
      'The three-week rule can still be met if you left an otherwise qualifying course early after attending full time, a normally qualifying term fell slightly short because of a holiday, or a holiday interrupted the term. Other short-course exceptions need individual confirmation: answer yes to the unresolved-eligibility question if you need one and cannot confirm it.',
      'US commuter route: you must have lived in Canada near the US border throughout 2025 and regularly travelled physically to a qualifying US university, college or other institution for post-secondary courses. Count only schools where your eligible fees were more than $100. This route does not require full-time degree study or a three-week course. Internet-only attendance is not commuting. Use a TL11C or equivalent official certification for this route.',
      'Enter only the certified eligible tuition for the part of the course taken in 2025, after any school refund. Exclude employer-paid tuition not included in your income and tuition covered by a tax-free education allowance from your parent\'s employer. Do not add separate books, travel, parking, accommodation, meals, equipment or ancillary school charges. If the institution, attendance, course duration, funding or supporting documents do not establish eligibility, answer yes to the unresolved-eligibility question. Deemed-resident claims using TL11D need separate rules and are not covered by these instructions; answer yes to that question.',
    ]);
  });
  test('opening and training questions use the requested reader-facing wording', () => {
    expect(TUITION_QUESTION).toContain('Were tuition or occupational, trade or professional examination fees paid for your own studies or exams taken in 2025, or do you have unused tuition, education or textbook amounts from earlier years?');
    expect(TUITION_QUESTION).toContain('First answer the question about where you lived on December 31, 2024, even if you have nothing to enter.');
    expect(TUITION_AMOUNT_QUESTIONS.trainingCreditClaimed).toContain('Include the eligible fees in the Canadian tuition and examination fees amount.');
    expect(TUITION_AMOUNT_QUESTIONS.trainingCreditClaimed).not.toContain('canadianFees');
    expect(QUESTIONS.livedOutsideSaskatchewanAtEndOf2024.ask).toBe('On December 31, 2024, did you live outside Saskatchewan? Answer this before saying you have no tuition. Answer yes even if you have no current fees and no unused amounts on your 2024 notice: Saskatchewan may require a separate calculation using your 2016 federal amounts and later claims.');
  });
});
