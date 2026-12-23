// Expected results come from docs/line-map-2025-sk.md, DECISIONS.md, Schedules 7 and 8 and RC4120.
// Lists are written out by hand on purpose: importing the engine's tables would test nothing.
import { describe, expect, test } from 'vitest';
import { checkInput } from '../../../engine/input/check-input';
import { QUESTIONS } from '../../../engine/input/scope';
import { NO_ENTRIES } from '../../../engine/input/sections/index';
import type { InputCheck, SupportedTaxInput } from '../../../engine/input/types';

type Loose = Record<string, unknown>;

// One name on each line, so that items built side by side rarely touch the same line.
const QUESTION_NAMES = [
  // Income
  'selfEmployment',
  'employmentIncomeNotOnT4',
  'oldAgeSecurity',
  'cppBenefits',
  'pensionIncome',
  'pensionSplitting',
  'universalChildCareBenefit',
  'employmentInsuranceBenefits',
  'dividends', // narrowed to unsupported dividends; T5 and no-slip Canadian dividends have their own sections
  'dividendType',
  'familyDividendTransfers',
  'relatedBusinessDividends',
  'sharedDividends',
  'minorT5Dividends',
  'otherInvestmentIncome',
  'interestFromPrivateDebtor',
  'familyTransferInterest',
  'limitedPartnership',
  'rdspIncome',
  'rentalIncome',
  'capitalGains',
  'supportReceived',
  'rrspWithdrawals',
  'scholarships',
  'otherIncome',
  'workersCompensation',
  'socialAssistance',
  'indianActExemptIncome',
  // Deductions
  'hbpOrLlpActivity',
  'rrspTransfer',
  'employerPrpp',
  'fhsaActivity',
  'duesOutsideT4',
  'pensionContributionsNotInBox20',
  'childCare',
  'disabilitySupports',
  'businessInvestmentLoss',
  'movingExpenses',
  'supportPaid',
  'carryingCharges',
  'explorationExpenses',
  'employmentExpenses',
  'clergyResidence',
  'securityOptions',
  'lossesOfOtherYears',
  'capitalGainsDeduction',
  'northernResidents',
  'otherDeductions',
  // Federal credits, taxes and payments
  'homeBuyers',
  'homeAccessibility',
  'multigenerationalHome',
  'adoption',
  'disabilityAmount',
  'studentLoanInterest',
  'tuitionAmounts',
  'tuitionTransferredToYou',
  'medicalExpenses',
  'donations',
  'splitIncome',
  'splitIncomeReserve',
  'minimumTax',
  'foreignIncomeTax',
  'investmentTaxCredit',
  'labourSponsoredFunds',
  'advancedCwbPayments',
  'excessRrspContributions',
  'specialTaxes',
  'canadaWorkersBenefit',
  'partXii2Credit',
  'gstHstRebate',
  'journalismLabour',
  'farmersFuelCharge',
  'otherFederalCredits',
  // Saskatchewan
  'skHomeRenovation',
  'skMineralExploration',
  'skGraduateRetention',
  'skFertility',
  'saskatchewanCredits',
  // Situation
  'foreignPropertyReporting',
  'cppDisabilityPension',
  'cpt30ElectionOrRevocation',
  'cpt20Election',
  'diedIn2025',
];

function slip(changes: Loose = {}): Loose {
  return {
    box10: 'SK', box14: '50000.00', box16: '2766.75', box16A: null, box18: '820.00', box20: null,
    box22: '7000.00', box24: '50000.00', box26: '50000.00',
    box28: { cppQpp: false, ei: false, ppip: false },
    box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false,
    ...changes,
  };
}

function rrsp(changes: Loose = {}): Loose {
  return {
    unusedContributions: '100.00', contributionsMar4ToDec31of2025: '2000.00',
    contributionsJan1ToMar2of2026: '300.00', deductionLimit: '10000.00', amountToDeduct: null,
    ...changes,
  };
}

function answers(changes: Loose = {}): Loose {
  return { ...Object.fromEntries(QUESTION_NAMES.map(name => [name, false])), ...changes };
}

function entry(changes: Loose = {}): Loose {
  return {
    taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
    residentOfSaskatchewanAllYear: true, ...NO_ENTRIES, t4Slips: [slip()], questions: answers(),
    ...changes,
  };
}

const oneSlip = (changes: Loose): Loose => entry({ t4Slips: [slip(changes)] });

function problems(raw: unknown): readonly { field: string; message: string }[] {
  const result = checkInput(raw);
  if (result.status !== 'invalid') throw new Error(`expected invalid, got ${result.status}`);
  return result.problems;
}
const problemFields = (raw: unknown): string[] => problems(raw).map(problem => problem.field);

function reasons(raw: unknown): [string, string][] {
  const result = checkInput(raw);
  if (result.status !== 'unsupported') throw new Error(`expected unsupported, got ${JSON.stringify(result)}`);
  for (const reason of result.reasons) {
    expect(reason.message).not.toBe('');
    expect(reason.cra).not.toBe('');
  }
  return result.reasons.map(reason => [reason.code, reason.field]);
}

function supported(raw: unknown): { input: SupportedTaxInput; warnings: [string, string][] } {
  const result = checkInput(raw);
  if (result.status !== 'supported') throw new Error(`expected supported, got ${JSON.stringify(result)}`);
  return { input: result.input, warnings: result.warnings.map(w => [w.code, w.field]) };
}

describe('supported entries', () => {
  test('parses money to whole cents with no warnings', () => {
    const { input, warnings } = supported(entry());
    expect(warnings).toEqual([]);
    expect(input.t4Slips[0]).toMatchObject({ box10: 'SK', box14: 5_000_000, box16: 276_675, box16A: 0 });
  });

  test('keeps several slips in order, including another province', () => {
    const { input } = supported(entry({ t4Slips: [slip(), slip({ box10: 'AB', box14: '1.00' }), slip({ box14: '2.00' })] }));
    expect(input.t4Slips.map(item => item.box14)).toEqual([5_000_000, 100, 200]);
  });

  test('keeps blank apart from zero in boxes 24 and 26, with no fallback or cap', () => {
    const { input } = supported(entry({ t4Slips: [
      slip({ box24: null, box26: null }),
      slip({ box24: '0.00', box26: '0.00' }),
      slip({ box26: '999999.00' }),
    ] }));
    expect(input.t4Slips.map(item => [item.box24, item.box26])).toEqual([
      [null, null], [0, 0], [5_000_000, 99_999_900],
    ]);
  });

  test('accepts informational boxes, the dental code and zero out-of-scope boxes', () => {
    const { input } = supported(oneSlip({ box30: '10.00', box40: '5.00', box45: '3', box42: '0.00', box17: null, box56: '1.00' }));
    expect(input.t4Slips[0]).toMatchObject({ box30: 1000, box40: 500, box45: '3', box42: 0, box17: 0 });
  });

  // CRA T4 slip page: security options benefits are reported in box 14 and code 38 or 90.
  test.each(['box38', 'box90'])('%s is already inside box 14', box => {
    const { input, warnings } = supported(oneSlip({ [box]: '500.00' }));
    expect(input.t4Slips[0]?.box14).toBe(5_000_000);
    expect(warnings).toEqual([]);
  });

  test('accepts unusual but possible slips', () => {
    supported(oneSlip({ box16: '99999.00', box22: '60000.00', box26: '90000.00' }));
  });

  test('keeps RRSP amounts, with null meaning the maximum and zero meaning none', () => {
    expect(supported(entry({ rrsp: rrsp() })).input.rrsp).toEqual({
      unusedContributions: 10_000, contributionsMar4ToDec31of2025: 200_000,
      contributionsJan1ToMar2of2026: 30_000, deductionLimit: 1_000_000, amountToDeduct: null,
    });
    expect(supported(entry({ rrsp: rrsp({ amountToDeduct: '0.00' }) })).input.rrsp?.amountToDeduct).toBe(0);
  });
});

describe('required fields', () => {
  test.each([
    'taxYear', 'birthYear', 'birthMonth', 'maritalStatus', 'hasDependants',
    'residentOfSaskatchewanAllYear', 't4Slips', 'rrsp', 't5Slips', 'otherInterest', 'questions',
  ])('%s', key => {
    const raw = entry();
    delete raw[key];
    expect(problemFields(raw)).toEqual([key]);
  });

  test.each([
    'box10', 'box14', 'box16', 'box16A', 'box18', 'box20', 'box22', 'box24', 'box26', 'box28',
    'box44', 'box52', 'box55', 'hasOtherBoxesOrCodes',
  ])('slip %s', key => {
    const raw = slip();
    delete raw[key];
    expect(problemFields(entry({ t4Slips: [raw] }))).toEqual([`t4Slips[0].${key}`]);
  });

  test.each(['cppQpp', 'ei', 'ppip'])('box28.%s', key => {
    const box28: Loose = { cppQpp: false, ei: false, ppip: false };
    delete box28[key];
    expect(problemFields(oneSlip({ box28 }))).toEqual([`t4Slips[0].box28.${key}`]);
  });

  test.each([
    'unusedContributions', 'contributionsMar4ToDec31of2025', 'contributionsJan1ToMar2of2026', 'deductionLimit',
  ])('rrsp.%s, absent or blank', key => {
    const raw = rrsp();
    delete raw[key];
    expect(problemFields(entry({ rrsp: raw }))).toEqual([`rrsp.${key}`]);
    expect(problemFields(entry({ rrsp: rrsp({ [key]: null }) }))).toEqual([`rrsp.${key}`]);
  });

  test.each(QUESTION_NAMES)('questions.%s, so silence never means no', name => {
    const raw = answers();
    delete raw[name];
    expect(problemFields(entry({ questions: raw }))).toEqual([`questions.${name}`]);
  });

  test('a missing required amount is not told to be left blank', () => {
    const noBox14 = slip();
    delete noBox14['box14'];
    const noUnused = rrsp();
    delete noUnused['unusedContributions'];
    const found = problems(entry({ t4Slips: [noBox14], rrsp: noUnused }));
    expect(found).toHaveLength(2);
    for (const problem of found) {
      expect(problem.message).toContain('0.00');
      expect(problem.message).not.toMatch(/blank|null/i);
    }
  });

  test('box 14 cannot be blank and at least one slip is needed', () => {
    expect(problemFields(oneSlip({ box14: null }))).toEqual(['t4Slips[0].box14']);
    expect(problemFields(entry({ t4Slips: [] }))).toEqual(['t4Slips']);
  });
});

describe('invalid values', () => {
  test.each(['-1.00', '-0.00'])('negative amount %s', value => {
    expect(problemFields(entry({ t4Slips: [slip(), slip({ box16: value })] }))).toEqual(['t4Slips[1].box16']);
  });

  test.each(['', '1', '1.5', '1.234', '1,000.00', '$1.00', ' 1.00', '1e3', 'abc', '99999999999999999999.00'])(
    'malformed amount %j', value => {
      expect(problemFields(oneSlip({ box24: value }))).toEqual(['t4Slips[0].box24']);
    },
  );

  test.each([
    ['taxYear', '2025'], ['taxYear', '2024'], ['taxYear', 2025.5], ['taxYear', 25], ['taxYear', -2025],
    ['taxYear', 10000], ['taxYear', NaN], ['taxYear', null], ['birthYear', 2026], ['birthYear', 90],
    ['birthYear', 1990.5], ['birthMonth', 0], ['birthMonth', 13], ['birthMonth', '6'],
    ['maritalStatus', 'unknown'], ['hasDependants', 'no'], ['residentOfSaskatchewanAllYear', 1],
    ['t4Slips', {}], ['rrsp', 'none'], ['questions', []],
  ])('%s = %j', (key, value) => {
    expect(problemFields(entry({ [key]: value }))).toEqual([key]);
  });

  test.each([
    [{ box10: 'XX' }, 't4Slips[0].box10'], [{ box14: 50000 }, 't4Slips[0].box14'],
    [{ box45: '6' }, 't4Slips[0].box45'], [{ box28: true }, 't4Slips[0].box28'],
    [{ hasOtherBoxesOrCodes: null }, 't4Slips[0].hasOtherBoxesOrCodes'],
    [{ box12: '1.00' }, 't4Slips[0].box12'], [{ box42: -5 }, 't4Slips[0].box42'],
  ])('slip %j', (changes, field) => {
    expect(problemFields(oneSlip(changes))).toEqual([field]);
  });

  test.each([null, undefined, 5, 'text', []])('a whole entry of %j', raw => {
    expect(problemFields(raw)).toEqual(['input']);
  });

  test('a hole filled through the prototype is still a hole', () => {
    const prototype = Object.create(Array.prototype) as Record<string, unknown>;
    prototype['0'] = slip();
    const slips: unknown[] = new Array(1);
    Object.setPrototypeOf(slips, prototype);
    expect(problemFields(entry({ t4Slips: slips }))).toEqual(['t4Slips[0]']);
  });

  test('a hole in the slip list', () => {
    const slips = [slip()];
    slips.length = 2;
    expect(problemFields(entry({ t4Slips: slips }))).toEqual(['t4Slips[1]']);
  });

  // Schedule 7: line 17 is at most line 11 (10,000.00) and lines 1 + 2 + 3 (2,400.00).
  test('the RRSP amount to deduct cannot exceed line 17', () => {
    supported(entry({ rrsp: rrsp({ amountToDeduct: '2400.00' }) }));
    expect(problemFields(entry({ rrsp: rrsp({ amountToDeduct: '2400.01' }) }))).toEqual(['rrsp.amountToDeduct']);
    supported(entry({ rrsp: rrsp({ deductionLimit: '500.00', amountToDeduct: '500.00' }) }));
    expect(problemFields(entry({ rrsp: rrsp({ deductionLimit: '500.00', amountToDeduct: '500.01' }) })))
      .toEqual(['rrsp.amountToDeduct']);
  });

  test('huge RRSP amounts do not throw', () => {
    const huge = '90071992547409.91';
    supported(entry({ rrsp: rrsp({
      unusedContributions: huge, contributionsMar4ToDec31of2025: huge,
      contributionsJan1ToMar2of2026: huge, deductionLimit: huge, amountToDeduct: huge,
    }) }));
  });

  test('reports all problems together', () => {
    const raw = entry({
      birthMonth: 13, extra: 1,
      t4Slips: [slip({ box16: '-1.00' }), slip({ box14: 'x', box10: 'XX' })],
      rrsp: rrsp({ unusedContributions: '-1.00' }),
      questions: answers({ otherIncome: 'maybe', selfEmployment: true }),
    });
    expect(problemFields(raw).sort()).toEqual([
      'birthMonth', 'input', 'questions.otherIncome', 'rrsp.unusedContributions',
      't4Slips[0].box16', 't4Slips[1].box10', 't4Slips[1].box14',
    ]);
  });
});

describe('privacy', () => {
  const secret = '123456789'; // invented

  test.each([
    entry({ [secret]: 1 }), entry({ sin: secret }), entry({ name: secret }), oneSlip({ [secret]: secret }),
    oneSlip({ employerAccount: secret }), oneSlip({ [`box${secret}`]: secret }),
    oneSlip({ box28: { cppQpp: false, ei: false, ppip: false, [secret]: true } }),
    entry({ rrsp: rrsp({ [secret]: secret }) }), entry({ questions: answers({ [secret]: false }) }),
  ])('rejects an unknown field without repeating it (%#)', raw => {
    const result = checkInput(raw);
    expect(result.status).toBe('invalid');
    expect(JSON.stringify(result)).not.toContain(secret);
  });

  test('never repeats a typed value', () => {
    const raw = entry({
      taxYear: secret, birthYear: secret, birthMonth: secret, maritalStatus: secret, hasDependants: secret,
      residentOfSaskatchewanAllYear: secret,
      t4Slips: [slip({ box10: secret, box14: secret, box24: secret, box28: secret, box45: secret, hasOtherBoxesOrCodes: secret })],
      rrsp: rrsp({ deductionLimit: secret, amountToDeduct: secret }),
      questions: answers({ otherIncome: secret }),
    });
    expect(problems(raw).length).toBeGreaterThan(10);
    expect(JSON.stringify(checkInput(raw))).not.toContain(secret);
  });
});

describe('unsupported entries', () => {
  test.each([
    [{ residentOfSaskatchewanAllYear: false }, 'NOT_SASKATCHEWAN_ALL_YEAR', 'residentOfSaskatchewanAllYear'],
    [{ maritalStatus: 'married' }, 'NOT_SINGLE', 'maritalStatus'],
    [{ maritalStatus: 'commonLaw' }, 'NOT_SINGLE', 'maritalStatus'],
    [{ maritalStatus: 'widowed' }, 'NOT_SINGLE', 'maritalStatus'],
    [{ maritalStatus: 'divorced' }, 'NOT_SINGLE', 'maritalStatus'],
    [{ maritalStatus: 'separated' }, 'NOT_SINGLE', 'maritalStatus'],
    [{ hasDependants: true }, 'DEPENDANTS', 'hasDependants'],
    [{ birthYear: 1960 }, 'AGE_65_OR_OLDER', 'birthYear'],
  ])('%j', (changes, code, field) => {
    expect(reasons(entry(changes))).toEqual([[code, field]]);
  });

  test.each([
    ['selfEmployment', 'SELF_EMPLOYMENT'], ['employmentIncomeNotOnT4', 'EMPLOYMENT_INCOME_NOT_ON_T4'],
    ['otherIncome', 'OTHER_INCOME'], ['indianActExemptIncome', 'INDIAN_ACT_EXEMPT_INCOME'],
    ['foreignPropertyReporting', 'FOREIGN_PROPERTY'], ['homeBuyers', 'HOME_BUYERS'],
    ['otherDeductions', 'OTHER_DEDUCTIONS'], ['otherFederalCredits', 'OTHER_FEDERAL_CREDITS'],
    ['saskatchewanCredits', 'SASKATCHEWAN_CREDITS'], ['cppDisabilityPension', 'CPP_QPP_DISABILITY'],
    ['cpt30ElectionOrRevocation', 'CPT30_ELECTION'], ['cpt20Election', 'CPT20_ELECTION'],
    ['diedIn2025', 'DEATH_IN_YEAR'], ['hbpOrLlpActivity', 'HBP_OR_LLP'], ['rrspTransfer', 'RRSP_TRANSFER'],
    ['employerPrpp', 'EMPLOYER_PRPP'], ['duesOutsideT4', 'DUES_OUTSIDE_T4'],
    // CRA FHSA reporting page and line 41500 page: reportable even when nothing is claimed.
    ['fhsaActivity', 'FHSA_ACTIVITY'], ['advancedCwbPayments', 'ADVANCED_CWB_PAYMENTS'],
  ])('yes to %s', (name, code) => {
    expect(reasons(entry({ questions: answers({ [name]: true }) }))).toEqual([[code, `questions.${name}`]]);
  });

  // Map 5.3, plus RC4120 codes 94 and 95.
  test.each([
    ['17', 'QUEBEC_QPP'], ['17A', 'QUEBEC_QPP'], ['39', 'SECURITY_OPTIONS'], ['41', 'SECURITY_OPTIONS'],
    ['91', 'SECURITY_OPTIONS'], ['92', 'SECURITY_OPTIONS'], ['42', 'COMMISSIONS'],
    ['43', 'FORCES_POLICE_DEDUCTION'], ['46', 'DONATIONS'], ['66', 'RETIRING_ALLOWANCE'],
    ['67', 'RETIRING_ALLOWANCE'], ['69', 'INDIAN_ACT_EXEMPT_INCOME'], ['71', 'INDIAN_ACT_EXEMPT_INCOME'],
    ['88', 'INDIAN_ACT_EXEMPT_INCOME'], ['94', 'INDIAN_ACT_EXEMPT_INCOME'], ['95', 'INDIAN_ACT_EXEMPT_INCOME'],
    ['74', 'PAST_SERVICE_PENSION'], ['75', 'PAST_SERVICE_PENSION'], ['77', 'WORKERS_COMPENSATION_REPAID'],
    ['78', 'SELF_EMPLOYMENT_SLIP_INCOME'], ['79', 'SELF_EMPLOYMENT_SLIP_INCOME'],
    ['80', 'SELF_EMPLOYMENT_SLIP_INCOME'], ['81', 'SELF_EMPLOYMENT_SLIP_INCOME'],
    ['82', 'SELF_EMPLOYMENT_SLIP_INCOME'], ['83', 'SELF_EMPLOYMENT_SLIP_INCOME'],
    ['85', 'MEDICAL_PREMIUMS'], ['87', 'EMERGENCY_VOLUNTEER'], ['55', 'QUEBEC_PPIP'],
  ])('a non-zero box %s', (box, code) => {
    expect(reasons(oneSlip({ [`box${box}`]: '0.01' }))).toEqual([[code, `t4Slips[0].box${box}`]]);
    supported(oneSlip({ [`box${box}`]: '0.00' }));
  });

  test.each([
    ['QC', 'QUEBEC_EMPLOYMENT'], ['US', 'EMPLOYMENT_OUTSIDE_CANADA'], ['ZZ', 'EMPLOYMENT_OUTSIDE_CANADA'],
  ])('box 10 %s', (box10, code) => {
    expect(reasons(oneSlip({ box10 }))).toEqual([[code, 't4Slips[0].box10']]);
  });

  test('a slip with another box or code', () => {
    expect(reasons(oneSlip({ hasOtherBoxesOrCodes: true })))
      .toEqual([['T4_OTHER_BOX', 't4Slips[0].hasOtherBoxesOrCodes']]);
  });

  test('a negative RRSP limit, even with an amount chosen (map stage 3)', () => {
    const raw = entry({ rrsp: rrsp({ deductionLimit: '-50.00', amountToDeduct: '10.00' }) });
    expect(reasons(raw)).toEqual([['NEGATIVE_RRSP_LIMIT', 'rrsp.deductionLimit']]);
  });

  test('lists every reason, and still carries the parsed entry', () => {
    const raw = entry({ hasDependants: true, birthYear: 1950, t4Slips: [slip(), slip({ box10: 'QC', box17: '5.00' })] });
    expect(reasons(raw)).toEqual([
      ['DEPENDANTS', 'hasDependants'], ['AGE_65_OR_OLDER', 'birthYear'],
      ['QUEBEC_EMPLOYMENT', 't4Slips[1].box10'], ['QUEBEC_QPP', 't4Slips[1].box17'],
    ]);
    const result = checkInput(raw);
    if (result.status !== 'unsupported') throw new Error('expected unsupported');
    expect(result.unsupportedInput).toMatchObject({ birthYear: 1950, birthMonth: 6 });
    expect(result.unsupportedInput.t4Slips[1]?.box17).toBe(500);
  });

  test('an invalid entry is reported as invalid, not unsupported', () => {
    expect(checkInput(entry({ hasDependants: true, birthMonth: 0 })).status).toBe('invalid');
  });
});

// 5000-S11 line 9 and 5008-S11 line 1 bring unused amounts in whether or not the person wants them.
describe('tuition is a question of fact', () => {
  const claimsNothing = { otherDeductions: false, otherFederalCredits: false, saskatchewanCredits: false };

  test('yes is unsupported even with every claim question answered no', () => {
    const raw = entry({ questions: answers({ ...claimsNothing, tuitionAmounts: true }) });
    expect(reasons(raw)).toEqual([['TUITION', 'questions.tuitionAmounts']]);
  });

  test.each([
    ['current 2025 tuition', /tuition fees for your own studies paid for 2025/],
    ['a federal carryforward', /unused federal or Saskatchewan amounts on your 2024 notice of assessment/],
    ['a Saskatchewan carryforward', /unused federal or Saskatchewan amounts/],
    ['someone who claims nothing', /even if you do not want to claim/],
  ])('the question asks about %s', (_case, wording) => {
    expect(QUESTIONS.tuitionAmounts.ask).toMatch(wording);
  });

  // T1 line 32400 is a separate amount that the tuition question does not cover.
  test('tuition transferred from a child or grandchild is still asked about', () => {
    expect(QUESTIONS.tuitionTransferredToYou.ask).toBe('Did a child or grandchild transfer a tuition amount to you?');
  });
});

// PLAN.md covers 2025 only: a project limit, so a real other year is unsupported, not invalid.
describe('another tax year', () => {
  test.each([2024, 2026])('%i is unsupported for the year alone', taxYear => {
    const raw = entry({ taxYear, birthYear: 1950, maritalStatus: 'married', t4Slips: [slip({ box10: 'QC' })] });
    expect(reasons(raw)).toEqual([['TAX_YEAR_NOT_COVERED', 'taxYear']]);
    const result = checkInput(raw);
    if (result.status !== 'unsupported') throw new Error('expected unsupported');
    expect(result.unsupportedInput.taxYear).toBe(taxYear);
  });

  test('2025 birth-year and RRSP limits are not applied to it', () => {
    const raw = entry({ taxYear: 2026, birthYear: 2026, rrsp: rrsp({ amountToDeduct: '999999.00' }) });
    expect(reasons(raw)).toEqual([['TAX_YEAR_NOT_COVERED', 'taxYear']]);
  });

  test('a badly formed entry for another year is still invalid', () => {
    expect(problemFields(entry({ taxYear: 2024, birthMonth: 13, birthYear: 90 }))).toEqual(['birthYear', 'birthMonth']);
  });

  test('the supported branch guarantees 2025 in its type', () => {
    const year: 2025 = supported(entry()).input.taxYear;
    expect(year).toBe(2025);
  });
});

describe('ages, from year and month of birth', () => {
  test('65 at the end of 2025 starts with 1960', () => {
    expect(reasons(entry({ birthYear: 1960, birthMonth: 12 }))).toEqual([['AGE_65_OR_OLDER', 'birthYear']]);
    supported(entry({ birthYear: 1961, birthMonth: 1 }));
  });

  // Schedule 8 Part 2 (f) and (g) need the month, so it must survive for the calculation.
  test.each([[1954, 12], [1955, 1], [1955, 12], [1956, 1]])('around 70: born %i-%i', (birthYear, birthMonth) => {
    const result = checkInput(entry({ birthYear, birthMonth }));
    if (result.status !== 'unsupported') throw new Error('expected unsupported');
    expect(result.unsupportedInput).toMatchObject({ birthYear, birthMonth });
  });

  test('under 18 all year with box 16 or 16A (DECISIONS.md)', () => {
    const young = { birthYear: 2008, birthMonth: 1 };
    expect(reasons(entry(young))).toEqual([['UNDER_18_WITH_CPP', 't4Slips[0].box16']]);
    expect(reasons(entry({ ...young, t4Slips: [slip({ box16: null, box16A: '1.00' })] })))
      .toEqual([['UNDER_18_WITH_CPP', 't4Slips[0].box16A']]);
    supported(entry({ ...young, t4Slips: [slip({ box16: '0.00' })] }));
  });

  test('turning 18 in 2025 is not under 18 all year', () => {
    supported(entry({ birthYear: 2007, birthMonth: 1 }));
    // Schedule 8 condition (a): born November leaves one CPP month (December).
    supported(entry({ birthYear: 2007, birthMonth: 11 }));
  });

  // Born December: zero CPP months, which no decision covers yet.
  test('turning 18 in December 2025 with box 16 or 16A waits on a project decision', () => {
    const born = { birthYear: 2007, birthMonth: 12 };
    expect(reasons(entry(born))).toEqual([['TURNED_18_IN_DECEMBER_WITH_CPP', 't4Slips[0].box16']]);
    expect(reasons(entry({ ...born, t4Slips: [slip({ box16: null, box16A: '1.00' })] })))
      .toEqual([['TURNED_18_IN_DECEMBER_WITH_CPP', 't4Slips[0].box16A']]);
    supported(entry({ ...born, t4Slips: [slip({ box16: null, box16A: null })] }));
    supported(entry({ ...born, t4Slips: [slip({ box16: '0.00', box16A: '0.00' })] }));
  });
});

describe('warnings', () => {
  const exempt = (cppQpp: boolean, ei: boolean): Loose => ({ cppQpp, ei, ppip: false });

  test.each([
    [{ box28: exempt(true, false), box26: null }, [['CPP_EXEMPT_BOX26_BLANK', 't4Slips[0].box26']]],
    [{ box28: exempt(false, true), box24: null }, [['EI_EXEMPT_BOX24_BLANK', 't4Slips[0].box24']]],
    [{ box28: exempt(true, true), box24: '0.00', box26: '0.00' }, []],
    [{ box28: exempt(true, false), box24: null }, []],
    [{ box28: exempt(false, true), box26: null }, []],
    [{ box32: '1.00' }, [['NORTHERN_RESIDENTS_CHECK', 't4Slips[0].box32']]],
    [{ box33: '1.00' }, [['NORTHERN_RESIDENTS_CHECK', 't4Slips[0].box33']]],
    [{ box32: '0.00' }, []],
  ])('%j', (changes, expected) => {
    expect(supported(oneSlip(changes)).warnings).toEqual(expected);
  });

  test('never tells the person to type zero (map 5.1)', () => {
    const result = checkInput(oneSlip({ box28: exempt(true, true), box24: null, box26: null }));
    if (result.status !== 'supported') throw new Error('expected supported');
    expect(result.warnings).toHaveLength(2);
    for (const warning of result.warnings) expect(warning.message).not.toMatch(/\b0\b|zero/i);
  });
});

describe('safety of the result', () => {
  function expectFrozen(value: unknown): void {
    if (typeof value !== 'object' || value === null) return;
    expect(Object.isFrozen(value)).toBe(true);
    Object.values(value).forEach(expectFrozen);
  }

  test.each([
    entry({ rrsp: rrsp() }), entry({ hasDependants: true, rrsp: rrsp() }), entry({ birthMonth: 0 }),
    oneSlip({ box28: { cppQpp: true, ei: false, ppip: false }, box26: null }),
  ])('is deeply frozen (%#)', raw => {
    expectFrozen(checkInput(raw));
  });

  test('leaves the caller\'s object unchanged and unfrozen', () => {
    const raw = entry({ rrsp: rrsp({ amountToDeduct: '1.00' }) });
    const before = structuredClone(raw);
    checkInput(raw);
    expect(raw).toEqual(before);
    for (const value of [raw, raw['t4Slips'], (raw['t4Slips'] as unknown[])[0], raw['rrsp'], raw['questions']]) {
      expect(Object.isFrozen(value)).toBe(false);
    }
  });

  test('an unsupported entry cannot be used as a supported one by accident', () => {
    const result: InputCheck = checkInput(entry());
    if (result.status !== 'invalid') {
      // @ts-expect-error `input` only exists once the status is 'supported'.
      void result.input;
    }
    expect(result.status).toBe('supported');
  });
});
