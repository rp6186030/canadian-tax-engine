// T1206 E (25), pages 1 and 4–5. Invented amounts in cents.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { otherPersonSplitIncomeReason } from '../../engine/federal/other-person-split-income';
import { checkInput } from '../../engine/input/check-input';
import { cents } from '../../engine/money';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { parseRateFile } from '../../engine/rate-file';
import { calculateReturn } from '../../engine/return';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false]));
const z = '0.00';
const entries = (input: object, otherPersonSplitIncome: unknown) => ({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, questions: { ...questions, otherPersonSplitIncome }, ...input,
});
const run = (input: object, answer: unknown) => calculateReturn(entries(input, answer), files);
const net = 'The CRA uses this person’s adjusted net income from line 6 of Form T1206 for this claim. BrightTax cannot estimate this claim using line 23600 alone.';
const transfer = 'Form T1206 adjusts the taxable income used for a transfer. BrightTax cannot estimate the transfer using line 26000 alone.';
const blocked = (message: string) => ({ status: 'unsupported', reasons: [{
  field: 'questions.otherPersonSplitIncome', code: 'OTHER_PERSON_SPLIT_INCOME',
  cra: 'Form T1206 pages 4 and 5, Charts A, B and C', message,
}] });

test('one question identifies the people and the income to check for each chart', () => {
  expect(QUESTIONS).not.toHaveProperty('partnerTransferSplitIncome');
  expect(QUESTIONS.otherPersonSplitIncome.ask.split('\n')).toEqual([
    'Is either statement below true for a claim you are making for 2025? Answer no if neither applies or you have none of these claims.',
    '- For each person, skip claims that are zero using the income you entered. Answer yes if unsure about any remaining claim.',
    '- Form T1206 covers tax on split income. Examples include taxable dividends or shareholder benefits on unlisted shares of a private company. Certain interest, taxable capital gains or profits can also count.',
    '- Income from a partnership or trust can count if it comes from a related business or certain rentals. Leave out rent from property the person owns directly, interest on bank or credit union deposits and pension splitting.',
    '1. The person deducted split income from Form T1206 on line 23200 of their return.',
    '  - For the partner amount (30300 or 58120), check your partner.',
    '  - For an eligible dependant (30400 or 58160), check that child or adult.',
    '  - For a caregiver or infirm dependant amount (30425, 30450, 58200 or 58400), check the person you claim it for.',
    '  - For the refundable medical expense supplement (45200), check only your partner. For the Canada workers benefit (45300), check only your eligible spouse or common-law partner on Schedule 6.',
    '2. The person transferring an amount to you completed or needed to complete Form T1206.',
    '  - For a disability transfer (31800 or 58480), check the child or adult transferring it. For a partner transfer (32600 or 58640), check your partner.',
  ]);
  for (const answer of [undefined, null, '', 'PrivateMarker', 0]) {
    const result = run({}, answer);
    expect(result).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field: 'questions.otherPersonSplitIncome' })] });
    expect(JSON.stringify(result)).not.toContain('PrivateMarker');
  }
});

function check(input: object, amounts: Record<string, number | null>, message?: string) {
  const answer = run(input, false);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  for (const [line, amount] of Object.entries(amounts)) {
    const form = line.startsWith('58') ? 'SK428' : 'T1';
    const row = answer.result.lines.find(r => r.ref.form === form && r.ref.line === line);
    expect(row?.value ?? null, line).toEqual(amount === null ? null : { kind: 'money', amount });
  }
  expect(run(input, true)).toEqual(message ? blocked(message) : answer);
}

const couple = (netIncome: string, claimPartnerAmount = false, caregiver = false) => ({
  maritalStatus: 'married', partner: { netIncome, claimPartnerAmount, caregiver, meetsConditions: claimPartnerAmount },
});
const child = (netIncome: string) => ({ eligibleDependantConditions: true, dependentChildren: [{ netIncome, claim: 'eligibleDependant' }] });
const adult = (netIncome: string, changes: object) => ({ otherDependants: [{
  tuitionTransferred: z, medicalExpenses: z, line109: z, care: {
    netIncome, federalCaregiver: false, saskatchewanAmount: 'none', transfer: null, meetsConditions: true, ...changes,
  },
}] });
const eligibleDependant = { caregiver: true, meetsConditions: true };

test('the adjusted 30425 claim must be known before saying minimum tax is owed', () => {
  // #156, mixed-check infirm_adult_boundaries(), adult with only 30425 and minimum tax delta +1.
  // Schedule 5 p4: 28,798 - 22,000 = 6,798. T691 Part 5: 75,806.40 - 75,806.39 = 0.01.
  // T1206 Chart A and line 6: adding back 7,000 would eliminate 30425. Then
  // 76,299.26 - 76,792.10 floors at zero, so the missing adjustment can change the answer.
  const input = {
    ...adult('22000.00', { eligibleDependant }), otherDependantsConditions: true,
    t4Slips: [{ box10: 'SK', box14: '730000.00', box16: '4034.10', box16A: '396.00', box18: '1077.48',
      box20: z, box22: z, box24: '730000.00', box26: '730000.00', box28: { cppQpp: false, ei: false, ppip: false },
      box44: z, box46: z, box52: null, box55: null, box66: '0.71', box67: '0.29', hasOtherBoxesOrCodes: false }],
    otherEmploymentIncome: { tips: '0.03', occasionalEarnings: z, meetsConditions: true },
    t4eSlips: [{ box7: '30%', hasStoppingBoxes: false, box14: '2.00', box15: '2.00', box22: z, box37: z }],
    t5007Slips: [{ box10: '0.73', box11: '0.27', box11NeedsReview: false }],
    otherInterest: { creditedNotReceived: z, onTaxRefund: z, noSlip: z },
    medicalExpenses: { expenses: '8400.10', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false },
    canadaWorkersBenefit: { advancedBasic: '140.13', advancedDisability: z, meetsConditions: true,
      claimBasic: true, claimDisabilitySupplement: false },
    donations: { charities: '200.00', governments: z, foreignUniversities: z, unitedNationsAndForeignCharities: z,
      ecologicalAndCultural: z, ecologicalFeb2014To2015: z },
    t4rspSlips: [{ box16: z, box22: '9.01', box25: z, box26: z, box27: '60000.00', box28: z, box30: '0.90',
      hasOtherAmounts: false, meetsConditions: true }],
    t4aSlips: [
      { box105: z, box042: z, box130: z, box022: z, box028: '0.99', hasOtherBoxes: false },
      { box105: '1200.13', box042: z, box130: '1000.00', box022: z, box028: z, hasOtherBoxes: false },
    ],
    movingExpenses: { transportationAndStorage: '8900.13', travel: z, travelAccommodation: z, travelMeals: z,
      temporaryAccommodation: z, temporaryMeals: z, leaseCancellation: z, incidentalCosts: z, vacantHomeCosts: z,
      realEstateCommission: z, sellingLegalFees: z, advertising: z, otherSellingCosts: z, buyingLegalFees: z,
      transferTaxes: z, reimbursementNotInIncome: z, newWorkIncome: '730000.00', newWorkDeductions: z,
      oldHomeToNewWorkKm: '52.7', newHomeToNewWorkKm: '12.7', soldOldHomeBecauseOfMove: false, meetsConditions: true },
    capitalGains: { meetsConditions: true, dispositions: [
      { type: 'shares', proceeds: '54132.24', adjustedCostBase: '1200.01', outlaysAndExpenses: '3.21' },
    ] },
    employmentExpenses: { legalFees: '13000.39', lodging: z, parking: z, officeSupplies: z, otherExpenses: '414538.51',
      vehicle: null, homeOffice: null, meetsConditions: true },
  };
  expect(run(input, false)).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'MINIMUM_TAX_OWED' })] });
  expect(run(input, true)).toEqual(blocked(net));
  check({ ...input, ...adult('29000.00', { eligibleDependant }) }, { 30425: null });
});

test('the adjusted claim comes before a possible minimum tax on a rental or prior loss', () => {
  // Mixed-check seed 777201 found the rental warning ahead of Form T1206. The person's line 6 can clear
  // 30425 (28,798 - 22,000 = 6,798) and with it the difference on T691 Part 5 row 11.
  const care = { ...adult('22000.00', { eligibleDependant }), otherDependantsConditions: true };
  const rent = { ...care,
    t4Slips: [{ box10: 'SK', box14: '640000.00', box16: '4034.10', box16A: '396.00', box18: '1077.48',
      box20: z, box22: z, box24: '640000.00', box26: '640000.00', box28: { cppQpp: false, ei: false, ppip: false },
      box44: z, box46: z, box52: null, box55: null, box66: null, box67: null, hasOtherBoxesOrCodes: false }],
    employmentExpenses: { legalFees: z, lodging: z, parking: z, officeSupplies: z, otherExpenses: '392472.68',
      vehicle: null, homeOffice: null, meetsConditions: true },
    rentalIncome: { grossRents: '100.00', personalPortion: z, otherIncome: z, meetsConditions: true,
      expenses: { advertising: z, insurance: z, interestAndBankCharges: '100.10', office: z, professionalFees: z, management: z,
        repairs: z, salaries: z, propertyTaxes: z, travel: z, utilities: z, other: z } } };
  // From the $400,000 T691 example in non-capital-losses.test.ts, with a claim large enough for row 41 to matter.
  const loss = { ...care, otherInterest: { creditedNotReceived: z, onTaxRefund: z, noSlip: '400000.00' },
    nonCapitalLosses: { claimed: '250000.00', available: '250000.00', meetsConditions: true, rentalOrResource: true } };
  for (const [input, code] of [[rent, 'RENTAL_MINIMUM_TAX'], [loss, 'NON_CAPITAL_LOSS_MINIMUM_TAX']] as const) {
    expect(run(input, false)).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code })] });
    expect(run(input, true)).toEqual(blocked(net));
  }
});

test('Chart A covers ordinary partner and child claims even when only Saskatchewan pays', () => {
  // Schedule 5 subtracts income from 16129. SK428 subtracts it from 21440.
  for (const [entry, first, second] of [
    [(income: string) => couple(income, true), '30300', '58120'], [child, '30400', '58160'],
  ] as const) {
    check(entry('12000.00'), { [first]: 412900, [second]: 944000 }, net);
    check(entry('21439.99'), { [first]: 0, [second]: 1 }, net);
    check(entry('21440.00'), { [first]: 0, [second]: 0 });
  }
});

test('Chart A covers both routes to 30425 even when neither ordinary claim pays', () => {
  // Schedule 5: 16129 + 2687 - 12000 = 6816. 8601 - 6816 = 1785.
  // Adding back a 20000 deduction takes income to 32000, above all three limits.
  for (const [entry, first, second] of [
    [(income: string) => couple(income, true, true), '30300', '58120'],
    [(income: string) => adult(income, { eligibleDependant }), '30400', '58160'],
  ] as const) {
    check(entry('12000.00'), { [first]: 681600, [second]: 944000, 30425: 178500 }, net);
    // 28798 less income gives a cent, then zero (worksheet blank).
    check(entry('28797.99'), { [first]: 0, [second]: 0, 30425: 1 }, net);
    check(entry('28798.00'), { [first]: 0, [second]: 0, 30425: null });
  }
});

// Schedule 5 page 5 and Worksheet SK428 page 1 each subtract income from the printed base.
test.each([
  ['30450', { federalCaregiver: true }, '28797.99', '28798.00'],
  ['58200', { saskatchewanAmount: 'infirmDependant' }, '21923.99', '21924.00'],
  ['58400', { saskatchewanAmount: 'caregiver' }, '33093.99', '33094.00'],
] as const)('Chart A checks the last cent on %s', (line, choice, below, limit) => {
  check(adult(below, choice), { [line]: 1 }, net);
  check(adult(limit, choice), { [line]: 0 });
});

const pay = { otherEmploymentIncome: { tips: '10000.00', occasionalEarnings: z, meetsConditions: true } };
test('45200 uses only the partner in column 2, even if medical expenses are for someone else', () => {
  const medical = { ...pay, medicalExpenses: { expenses: '7000.00', meetsConditions: true,
    wageLossPlanIncome: false, attendantOrFacilityCare: false } };
  // D1 page 9: 25% of 6700 capped at 1504. Reduce by 5% of family income above 33294.
  // At 63373.90 the reduction rounds up from 1503.995.
  check({ ...medical, ...couple('53373.89') }, { 45200: 1 }, net);
  check({ ...medical, ...couple('53373.90') }, { 45200: 0 });
  check(medical, { 45200: 150400 });
  // D1 page 7 row 2 uses the dependant’s own row 109. 1000 - 360 = 640.
  check({ otherDependantsConditions: true, otherDependants: [{ tuitionTransferred: z, medicalExpenses: '1000.00',
    line109: '360.00' }] }, { 33199: 64000 });
});

test('45300 checks only an eligible partner in column 2', () => {
  const benefit = (isEligibleSpouse: boolean) => ({ ...pay, canadaWorkersBenefit: {
    claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true,
    partner: { isEligibleSpouse, workingIncome: '5000.00', hasDisabilityTaxCredit: false, advancedBasic: z },
  } });
  // Schedule 6: 27% of (15000 - 3000), capped at 2813. Family net of 75000 eliminates it.
  check({ ...couple('5000.00'), ...benefit(true) }, { 45300: 281300 }, net);
  check({ ...couple('70000.00'), ...benefit(true) }, { 45300: 0 });
  // Without column 2, 27% of (10000 - 3000) is capped at the single maximum.
  check({ ...couple('5000.00'), ...benefit(false) }, { 45300: 163300 });
});

test('Chart B checks transfers from both lists, including the last provincial cent', () => {
  const disability = (taxableIncome: string) => ({ taxableIncome, line98: '16129.00', saskatchewanRow35: '19491.00' });
  const fromAdult = (income: string) => adult(income, { transfer: disability(income) });
  // D1 and 5008-D: 16129 + 10138 and 19491 + 13986 less taxable income, capped at the disability amounts.
  check(fromAdult('26266.99'), { 31800: 1, 58480: 721001 }, transfer);
  check(fromAdult('33476.99'), { 31800: 0, 58480: 1 }, transfer);
  check(fromAdult('33477.00'), { 31800: 0, 58480: 0 });
  // Under 18, no care costs: add supplements of 5914 and 13986.
  const fromChild = (income: string) => ({ dependentChildren: [{ netIncome: income, claim: 'none', disability: {
    caregiverAmount: false, meetsConditions: true, transfer: { ...disability(income), careExpenses: z },
  } }] });
  check(fromChild('12000.00'), { 31800: 1605200, 58480: 2797200 }, transfer);
  check(fromChild('47463.00'), { 31800: 0, 58480: 0 });
  check(adult('12000.00', { eligibleDependant, transfer: disability('12000.00') }),
    { 30400: 681600, 31800: 1013800 }, net + ' ' + transfer);
});

test('Chart B checks unused partner transfers on both schedules, even when only one pays', () => {
  const common = { ageAmount: z, disabilityAmount: z, tuitionUsed: z };
  const transfers = (taxableIncome: string, pensionIncomeAmount = '1000.00') => ({
    ...couple(taxableIncome), partnerTransfers: { taxableIncome,
      federal: { ...common, tuitionTransferred: z, line96: z, basicPersonalAmount: '16129.00', pensionIncomeAmount: '2000.00' },
      saskatchewan: { ...common, dependentChildren: z, seniorSupplementary: z, line31: z, basicPersonalAmount: '19491.00', pensionIncomeAmount },
    },
  });
  // S2 and SK(S2): unused amounts reach zero at 16129 + 2000 and 19491 + 1000.
  check(transfers('18128.99', z), { 32600: 1, 58640: 0 }, transfer);
  check(transfers('20490.99'), { 32600: 0, 58640: 1 }, transfer);
  check(transfers('20491.00'), { 32600: 0, 58640: 0 });
});

test('no affected claim, even with a partner or a Saskatchewan child amount', () => {
  check({}, {});
  check(couple(z), { 30300: null, 58120: null });
  check({ dependentChildren: [{ netIncome: z, claim: 'childAmount' }] }, { 58210: 770400 });
});

// Some credits always occur together, so a missing federal check could hide behind
// a positive SK amount. Exercise each chart entry by itself at zero and one cent.
test.each([
  '30300', '58120', '30400', '58160', '30425', '30450', '58200', '58400', '45200', '45300',
  '31800', '58480', '32600', '58640',
])('T1206 checks %s independently of its companion lines', line => {
  const checked = checkInput(entries({ ...couple(z), ...pay, canadaWorkersBenefit: {
    claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true,
    partner: { isEligibleSpouse: true, workingIncome: z, hasDisabilityTaxCredit: false, advancedBasic: z },
  } }, true));
  if (checked.status !== 'supported') throw new Error(JSON.stringify(checked));
  const form = line.startsWith('58') ? 'SK428' : 'T1';
  const reason = (amount: number) => otherPersonSplitIncomeReason(checked.input, {
    ...createDraft(2025),
    find: (f, l) => f === form && l === line ? { ref: { form: f, line: l }, amount: cents(amount) } : null,
  });
  expect(reason(0)).toBeUndefined();
  expect(reason(1)?.message).toBe(['31800', '58480', '32600', '58640'].includes(line) ? transfer : net);
});
