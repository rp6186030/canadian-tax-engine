// Invented payments. T5007 E (25) p. 2, CRA line 14500 and T1 pp. 3–5.
// All comparisons and form amounts below are in cents.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { parseRateFile } from '../../engine/rate-file';
import { getLine, moneyAt } from '../../engine/result';
import { calculateReturn, previewSocialAssistance } from '../../engine/return';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
type Fields = Record<string, unknown>;
const z = '0.00';
const questions = { ...Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false])), partnerSocialAssistance: true };
const partner = { claimPartnerAmount: false, meetsConditions: true };
const interest = (noSlip: string) => ({ noSlip, onTaxRefund: z, creditedNotReceived: z });
const slip = (box11: string) => ({ box11, box11NeedsReview: true });
const payment = (box11: string) => ({ box11, together: box11 });
const details = { own: [{ together: '300.00' }], partner: [payment('500.00')],
  detailsConfirmed: true, partnerComparison: '10000.00', finalAmountsConfirmed: true };
const entries = (changes: Fields = {}) => ({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1980, birthMonth: 3, maritalStatus: 'married',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions, t5007Slips: [slip('300.00')],
  partner: { ...partner, netIncome: '10500.00' }, socialAssistance: details, otherInterest: interest('10000.00'), ...changes,
});
const run = (changes: Fields) => calculateReturn(entries(changes), files);
const preview = (changes: Fields) => previewSocialAssistance(entries({ partner, ...changes }), files);
const t = (line: string) => ({ form: 'T1' as const, line });
const comparison = (line: string) => ({ ...t(line), part: 'Line 14500 comparison' });
function estimate(changes: Fields) {
  const answer = run(changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const amount = (line: string) => moneyAt(answer.result, t(line));
  return { ...answer, amount };
}
function blocked(changes: Fields, code: string) {
  expect(run(changes)).toMatchObject({ status: 'unsupported', reasons: expect.arrayContaining([expect.objectContaining({ code })]) });
}
function invalid(changes: Fields, field: string) {
  expect(run(changes)).toMatchObject({ status: 'invalid', problems: expect.arrayContaining([expect.objectContaining({ field })]) });
}

test.each([
  ['9999.99', 999999, 0, 80000, '10800.00'],
  ['10000.00', 1000000, 30000, 50000, '10500.00'],
  ['10000.01', 1000001, 80000, 0, '10000.00'],
] as const)('one cent on either side of a tie, own comparison %s', (income, net, own, other, final) => {
  const changes = { otherInterest: interest(income) };
  expect(preview(changes)).toEqual({ status: 'allocation', comparison: net, partnerComparison: 1000000,
    own14500: own, partner14500: other, own23600: net + own });
  const { result, amount } = estimate({ ...changes, partner: { ...partner, netIncome: final } });
  expect(moneyAt(result, comparison('23600'))).toBe(net);
  expect(moneyAt(result, comparison('Partner'))).toBe(1000000);
  expect(moneyAt(result, comparison('14500'))).toBe(own);
  for (const line of ['14500', '14700', '25000']) {
    if (own) expect(amount(line)).toBe(own);
    else expect(result.lines.some(row => row.ref.form === 'T1' && !row.ref.part && row.ref.line === line)).toBe(false);
  }
  expect(['15000', '23400', '23600', '26000'].map(amount)).toEqual([net + own, net + own, net + own, net]);
});

test('preview first, then confirmed ordinary income, even when the partner had no slip and reports nothing', () => {
  const data = { ...details, partner: [], partnerComparison: '9000.00', finalAmountsConfirmed: false };
  const first = { ...data, partnerComparison: null };
  expect(preview({ socialAssistance: first })).toEqual({ status: 'comparison', comparison: 1000000 });
  blocked({ socialAssistance: first }, 'T5007_COMPARISON');
  expect(preview({ socialAssistance: data })).toEqual({ status: 'allocation', comparison: 1000000,
    partnerComparison: 900000, own14500: 30000, partner14500: 0, own23600: 1030000 });
  blocked({ socialAssistance: data }, 'T5007_FINAL_INCOME');
  invalid({ socialAssistance: { ...data, finalAmountsConfirmed: true }, partner }, 'partner.netIncome');
  // Partner claims $2,000 child care. Schedule 5: 16,129 - 7,000. SK: 21,440 - 7,000.
  const { result, amount } = estimate({ socialAssistance: { ...data, finalAmountsConfirmed: true },
    partner: { ...partner, netIncome: '7000.00', claimPartnerAmount: true } });
  expect(amount('30300')).toBe(912900);
  expect(moneyAt(result, { form: 'SK428', line: '58120' })).toBe(1444000);
});

test.each([
  ['10000.01', 50000, 0], ['10000.00', 0, 50000], ['9999.99', 0, 50000],
] as const)('partner slip only, own income %s', (income, own14500, partner14500) => {
  const changes = { t5007Slips: [], otherInterest: interest(income), socialAssistance: { ...details, own: [] } };
  expect(preview(changes)).toMatchObject({ status: 'allocation', own14500, partner14500 });
  expect(moneyAt(estimate(changes).result, comparison('14500'))).toBe(own14500);
});

test.each([
  ['10000.01', 30000, 0], ['10000.00', 30000, 0], ['9999.99', 0, 30000],
] as const)('own slip only, own income %s', (income, own14500, partner14500) => {
  const changes = { otherInterest: interest(income), socialAssistance: { ...details, partner: [] } };
  expect(preview(changes)).toMatchObject({ status: 'allocation', own14500, partner14500 });
  expect(moneyAt(estimate(changes).result, comparison('14500'))).toBe(own14500);
});

test('only reportable payments while together move, including care for a relative, and box 10 never moves', () => {
  // Before marriage $110.11 and $44.44 stay put. Of $300 and $500, $50 and $100 are exempt.
  // Own workers’ compensation puts this person ahead by a cent. Include both shared parts.
  const changes = { maritalStatus: 'commonLaw', otherInterest: interest('9000.01'),
    t5007Slips: [{ box10: '1000.00', box11NeedsReview: false }, slip('300.00'), slip('10.00')],
    socialAssistance: { ...details, own: [{ together: '139.89', exempt: '50.00' }, { together: '10.00' }],
      partner: [{ box11: '500.00', exempt: '100.00', together: '355.56' }] } };
  expect(preview(changes)).toEqual({ status: 'allocation', comparison: 1000001, partnerComparison: 1000000,
    own14500: 61556, partner14500: 4444, own23600: 1061557 });
  const { amount, result } = estimate(changes);
  expect(['14400', '14500', '14700', '25000', '26000'].map(amount)).toEqual([100000,61556,161556,161556,900001]);
  expect(getLine(result, comparison('14500'))?.basis).toEqual(expect.arrayContaining([
    { kind: 'input', name: 't5007Slips[1].box11' }, { kind: 'input', name: 'socialAssistance.partner[0].exempt' },
    { kind: 'input', name: 'socialAssistance.own[1].together' },
  ]));
  expect(preview({ ...changes, otherInterest: interest('8999.99') })).toMatchObject({
    comparison: 999999, own14500: 11011, partner14500: 54989 });
});

test('no shared dollars, including exempt foster care or disabled adult care', () => {
  const changes = { questions: { ...questions, partnerSocialAssistance: false },
    socialAssistance: { ...details, own: [{ together: z, exempt: '200.00' }], partner: [], partnerComparison: null } };
  expect(estimate(changes).amount('14500')).toBe(10000);
  expect(estimate({ ...changes, partner: null, maritalStatus: 'single' }).amount('25000')).toBe(10000);
  expect(preview({ ...changes, socialAssistance: { ...changes.socialAssistance, own: [{ together: z, exempt: '300.00' }] } }))
    .toMatchObject({ comparison: null, own14500: 0, partner14500: 0 });
});

test('T778 uses allocated income and deducts child care only on the real return', () => {
  // T778 pp. 2–4. Equal comparisons leave the $300 here. $10,300 < $10,500.
  // $2,000 costs are below $8,000 and two thirds of $10,000.
  const { result, amount } = estimate({ otherInterest: null,
    otherEmploymentIncome: { tips: '10000.00', occasionalEarnings: z, meetsConditions: true },
    dependentChildren: [{ netIncome: z, claim: 'none' }],
    childCare: { expenses: '2000.00', childrenBorn2019OrLater: 1, childrenBorn2009To2018: 0, meetsConditions: true,
      otherPerson: { netIncome: '10500.00', claimed: z, situation: { weeks: 0, partTimeMonths: 0 } } } });
  expect(moneyAt(result, comparison('23600'))).toBe(1000000);
  expect(['14500','21400','23600','26000','31260'].map(amount)).toEqual([30000,200000,830000,800000,147100]);
});

test('T4E and 5000-D1 use the allocation, RDSP adjustment and EI before OAS', () => {
  // Comparison 84,000 + 8,000 + 5,000 + 1,000 - 500 - 1,000 = 96,500.
  // Real 23400 = 97,300. EI 30% of 5,000 = 1,500. OAS 15% of
  // (97,300 - 1,500 - 1,000 + 500 - 93,454) = 276.90.
  const changes = { birthYear: 1950, otherInterest: interest('84000.00'),
    socialAssistance: { ...details, partnerComparison: '96499.99' },
    t4eSlips: [{ box14: '5000.00', box15: '5000.00', box7: '30%', hasStoppingBoxes: false }],
    t4aSlips: [{ box131: '1000.00', hasOtherBoxes: false }], rdspRepayment: { amount: '500.00', meetsConditions: true },
    t4aOas: { box18: '8000.00', box20: '1000.00', box21: null, box22: null } };
  const { result, amount } = estimate(changes);
  expect(moneyAt(result, comparison('23600'))).toBe(9650000);
  expect(['14500','23400','23500','23600','42200'].map(amount)).toEqual([80000,9730000,177690,9552310,177690]);
  expect(preview(changes)).toMatchObject({ own23600: 9552310 });
});

test('gross support amounts stay out, and negative net before assistance ties zero', () => {
  const changes = { otherInterest: interest('100.00'), socialAssistance: { ...details, partnerComparison: z },
    supportPayments: { paid: { total: '350.00', childSupport: '50.00' },
      received: { total: '150.00', childSupport: '50.00', ownSupportDue: null }, meetsConditions: true } };
  // Step 3 is $100 + $100 - $300 before assistance. A tie keeps $300 on this return.
  expect(preview(changes)).toMatchObject({ comparison: 0, own14500: 30000, own23600: 20000 });
  expect(estimate(changes).amount('14500')).toBe(30000);
});

test('a student T929 change matters only if it changes the assignment', () => {
  // T929 rows 4–12. Without care: $10,000 earned + $200 excess, capped by one $375 week.
  // With $500 child care and no assistance left here, row 5 is $9,700. Deduction $10,000.
  // Holding that ordinary deduction gives $200 instead of zero for comparison.
  const changes = { otherInterest: interest('200.00'),
    otherEmploymentIncome: { tips: '10000.00', occasionalEarnings: z, meetsConditions: true },
    dependentChildren: [{ netIncome: z, claim: 'none' }],
    childCare: { expenses: '500.00', childrenBorn2019OrLater: 1, childrenBorn2009To2018: 0, meetsConditions: true, otherPerson: null },
    disabilitySupports: { paid: '12000.00', reimbursed: z, schoolWeeks: 1, meetsConditions: true, otherEarnedIncome: false } };
  const undecided = { ...changes, socialAssistance: { ...details, partnerComparison: '100.00' } };
  blocked(undecided, 'T5007_STUDENT_SUPPORTS');
  expect(preview(undecided)).toMatchObject({ status: 'unsupported', reasons: [{ code: 'T5007_STUDENT_SUPPORTS' }] });
  const { result, amount } = estimate(changes);
  expect(moneyAt(result, comparison('23600'))).toBe(0);
  expect(moneyAt(result, { form: 'T929', line: '5' })).toBe(970000);
  expect(amount('21500')).toBe(1000000);
});

test('old answers still stop without details and unconfirmed details cannot clear them', () => {
  blocked({ socialAssistance: undefined }, 'PARTNER_SOCIAL_ASSISTANCE');
  blocked({ socialAssistance: null }, 'T5007_BOX11_REVIEW');
  blocked({ socialAssistance: { ...details, detailsConfirmed: false } }, 'T5007_DETAILS');
  for (const maritalStatus of ['separated','divorced','widowed']) {
    blocked({ maritalStatus, statusChangedIn2025: true, partner: null }, 'PARTNER_STATUS_CHANGED');
  }
  blocked({ questions: { ...questions, partnerApart: true } }, 'PARTNER_APART');
});

test('reject inconsistent answers, missing or extra rows, unknown keys and amounts over box 11', () => {
  invalid({ questions: { ...questions, partnerSocialAssistance: false } }, 'questions.partnerSocialAssistance');
  invalid({ t5007Slips: [{ box11: '300.00', box11NeedsReview: false }] }, 't5007Slips[0].box11NeedsReview');
  invalid({ socialAssistance: { ...details, own: [] } }, 'socialAssistance.own');
  invalid({ socialAssistance: { ...details, own: [...details.own, ...details.own] } }, 'socialAssistance.own');
  invalid({ socialAssistance: { ...details, own: Array(1) } }, 'socialAssistance.own[0]');
  invalid({ socialAssistance: { ...details, own: [{ together: '300.00', exempt: '0.01' }] } }, 'socialAssistance.own[0].together');
  invalid({ socialAssistance: { ...details, partner: [{ ...payment('1.00'), together: '1.01' }] } }, 'socialAssistance.partner[0].together');
  invalid({ socialAssistance: { ...details, partner: [{ ...payment('1.00'), box10: '1.00' }] } }, 'socialAssistance.partner[0].box10');
  invalid({ socialAssistance: { ...details, partnerComparison: '-0.01' } }, 'socialAssistance.partnerComparison');
});

test('safe-cent checks use only the payments assigned to each person', () => {
  const max = '90071992547409.91';
  invalid({ socialAssistance: { ...details, partner: [payment(max)], partnerComparison: z } }, 'socialAssistance');
  invalid({ t5007Slips: [], socialAssistance: { ...details, own: [], partner: [payment(max)], partnerComparison: z } }, 'socialAssistance');
  const changes = { t5007Slips: [slip(max)], socialAssistance: {
    ...details, own: [{ together: max }], partner: [], partnerComparison: '10000.01' } };
  expect(estimate(changes).amount('15000')).toBe(1000000);
});

test('Schedule 6 and the medical supplement use final family income and keep assistance out of work', () => {
  // $30,000 tips plus both payments and $9,000 final partner net = $39,800.
  // Schedule 6 pp. 3–4 subtracts $5,000 secondary work. $2,813 - 15% of ($34,800 - $30,639).
  // D1 p. 9 takes 25% of ($4,000 - 3% of $30,800) less 5% of ($39,800 - $33,294).
  const { result, amount } = estimate({
    otherInterest: null, otherEmploymentIncome: { tips: '30000.00', occasionalEarnings: z, meetsConditions: true },
    partner: { ...partner, netIncome: '9000.00' },
    canadaWorkersBenefit: { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true,
      partner: { workingIncome: '5000.00', isEligibleSpouse: true, hasDisabilityTaxCredit: false, advancedBasic: z } },
    medicalExpenses: { expenses: '4000.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false },
  });
  expect(moneyAt(result, { form: 'Schedule 6', line: '5' })).toBe(3000000);
  expect(moneyAt(result, { form: 'Schedule 6', line: '15' })).toBe(3480000);
  expect(moneyAt(result, { form: '5000-D1', part: 'Line 45200 worksheet', line: '6' })).toBe(3980000);
  expect(['23600','45200','45300'].map(amount)).toEqual([3080000,44370,218885]);
});

test('T1032 line 22 changes both comparisons before assignment', () => {
  // $10,000 + $4,000 eligible pension - $2,000 elected. Receiver $11,000 + $2,000.
  const giver = { birthYear: 1950, t4aSlips: [{ box016: '4000.00', hasOtherBoxes: false }],
    pensionSplit: { role: 'transferring', splitAmount: '2000.00', monthsTogether: 12, meetsConditions: true },
    socialAssistance: { ...details, partnerComparison: '13000.00' }, partner: { ...partner, netIncome: '13800.00' } };
  const receiver = { birthYear: 1950, otherInterest: interest('11000.00'), t5007Slips: [slip('500.00')],
    pensionSplit: { role: 'receiving', splitAmount: '2000.00', taxDeducted: z, pensionAmountFromSplit: '2000.00', meetsConditions: true },
    socialAssistance: { ...details, own: [{ together: '500.00' }], partner: [payment('300.00')], partnerComparison: '12000.00' },
    partner: { ...partner, netIncome: '12000.00' } };
  expect(preview(giver)).toMatchObject({ comparison: 1200000, partner14500: 80000, own23600: 1200000 });
  expect(preview(receiver)).toMatchObject({ comparison: 1300000, own14500: 80000, own23600: 1380000 });
  expect(estimate(giver).amount('21000')).toBe(200000);
  const { amount } = estimate(receiver);
  expect(['11600','14500','23600','25000'].map(amount)).toEqual([200000,80000,1380000,80000]);
});

test('GIS stays with the recipient and the real D1 line 25000 threshold includes assigned payments', () => {
  // $84,154 + $8,000 OAS + $500 GIS + $800 assistance = $93,454 (D1 p. 3 row 9).
  const changes = { birthYear: 1950, otherInterest: interest('84154.00'),
    t4aOas: { box18: '8000.00', box20: null, box21: '500.00', box22: null } };
  const { amount, result } = estimate(changes);
  expect(moneyAt(result, comparison('23600'))).toBe(9265400);
  expect(['14500','14600','14700','25000'].map(amount)).toEqual([80000,50000,130000,130000]);
  blocked({ ...changes, otherInterest: interest('84154.01') }, 'SUPPLEMENT_DEDUCTION');
});

test('a note always shows both partner figures and what each must hold', () => {
  // $20,000 here is higher, so the partner reports nothing and their slip has $500.
  const note = (comparisonIncome: string, netIncome: string) => estimate({ otherInterest: interest('20000.00'),
    partner: { ...partner, netIncome }, socialAssistance: { ...details, partnerComparison: comparisonIncome } })
    .checklist.find(item => item.code === 'T5007_PARTNER_FIGURES')?.message;
  // Their ordinary line 23600 with the slip still in it, in both boxes. The amounts agree, so only the words can help.
  expect(note('10500.00', '10500.00')).toContain('must leave out all social assistance, including the $500.00 in box 11');
  expect(note('10500.00', '10500.00')).toContain('must not include any social assistance');
  expect(note('10000.00', '10000.00')).not.toContain('We expected');
  expect(note('10000.00', '9999.99')).toContain('We expected $10,000.00. The final figure can be lower');
  expect(note('10000.00', '10000.01')).toContain('We expected $10,000.00. The final figure can only be higher');
  // $80,000 tips + $10,000 EI. T929 rows 10–12 for 40 weeks: comparison $90,000 - $90,000 = 0.
  // Real row 5 is $90,000 - 30% of ($90,000 - $82,125) = $87,637.50, so 23600 is $2,362.50. This is a correct return.
  expect(preview({ otherInterest: null, t5007Slips: [], socialAssistance: { ...details, own: [] },
    otherEmploymentIncome: { tips: '80000.00', occasionalEarnings: z, meetsConditions: true },
    t4eSlips: [{ box14: '10000.00', box15: '10000.00', box7: '30%', hasStoppingBoxes: false }],
    disabilitySupports: { paid: '95000.00', reimbursed: z, schoolWeeks: 40, meetsConditions: true, otherEarnedIncome: false },
  })).toMatchObject({ comparison: 0, own14500: 0, own23600: 236250 });
});

const none = Object.fromEntries(['advertising', 'meals', 'badDebts', 'insurance', 'interestAndBankCharges', 'taxesLicencesMemberships', 'office', 'supplies', 'professionalFees', 'management', 'rent', 'repairs', 'salaries', 'propertyTaxes', 'travel', 'utilities', 'fuel', 'delivery', 'other'].map(key => [key, z]));
test('supports above net income and a loss before assistance both compare at zero', () => {
  // $1,000 tips - $600 support = $400. T929 row 12 is $1,000. The comparison is zero, a tie with zero.
  const zero = { ...details, partnerComparison: z };
  expect(preview({ otherInterest: null, otherEmploymentIncome: { tips: '1000.00', occasionalEarnings: z, meetsConditions: true },
    supportPayments: { paid: { total: '600.00', childSupport: z }, received: null, meetsConditions: true },
    disabilitySupports: { paid: '1000.00', reimbursed: z, schoolWeeks: 0, meetsConditions: true, otherEarnedIncome: false },
    socialAssistance: zero })).toMatchObject({ comparison: 0, own14500: 30000 });
  // A $200 business loss before $300 of assistance.
  expect(preview({ otherInterest: null, selfEmployment: { kind: 'business', sales: z, otherIncome: z,
    expenses: { ...none, supplies: '200.00' }, goodsSold: null, homeOffice: null, meetsConditions: true },
    socialAssistance: zero })).toMatchObject({ comparison: 0, own14500: 30000, own23600: 10000 });
});

test('the preview ignores partner entries it does not need', () => {
  expect(preview({ partner: { claimPartnerAmount: true, meetsConditions: false } })).toMatchObject({ status: 'allocation' });
});

test('exempt care needs the slip answer and can be the only payment while together', () => {
  const all = { ...details, own: [{ together: z, exempt: '300.00' }], partner: [], partnerComparison: null };
  invalid({ t5007Slips: [{ box11: '300.00', box11NeedsReview: false }], socialAssistance: all }, 't5007Slips[0].box11NeedsReview');
  expect(estimate({ socialAssistance: all }).result.lines.some(row => row.ref.form === 'T1' && !row.ref.part && row.ref.line === '14500')).toBe(false);
});

test('yes on a slip with no box 11 still needs review even if another slip has details', () => {
  const blank = { box10: '50.00', box11NeedsReview: true };
  blocked({ t5007Slips: [blank, slip('300.00')] }, 'T5007_BOX11_REVIEW');
});

test('only the completed return compares transfer entries with final partner net income', () => {
  const common = { ageAmount: z, pensionIncomeAmount: z, disabilityAmount: z, basicPersonalAmount: z, tuitionUsed: z };
  const partnerTransfers = { taxableIncome: '200.00',
    federal: { ...common, tuitionTransferred: z, line96: z },
    saskatchewan: { ...common, dependentChildren: z, seniorSupplementary: z, line31: z } };
  expect(preview({ partnerTransfers })).toMatchObject({ status: 'allocation', own14500: 30000 });
  invalid({ partnerTransfers, partner: { ...partner, netIncome: '199.99' } }, 'partnerTransfers.taxableIncome');
});

test('the note shows both entries and the assigned payment even when the figures reconcile', () => {
  const a = estimate({});
  expect(a.checklist).toContainEqual({
    code: 'T5007_PARTNER_FIGURES', field: 'socialAssistance.partnerComparison', cra: null,
    message: 'You entered $10,000.00 as your partner’s income for the comparison and $10,500.00 as their final line 23600. '
      + 'The comparison income must leave out all social assistance, including the $500.00 in box 11 of their own T5007 slips. '
      + 'The final line 23600 must include only the $500.00 of social assistance they report. '
      + 'A wrong figure can change who reports the payments and the credits on this return.',
  });
  const exempt = { ...details, own: [{ together: z, exempt: '300.00' }], partner: [], partnerComparison: null };
  expect(estimate({ socialAssistance: exempt }).checklist.map(item => item.code)).not.toContain('T5007_PARTNER_FIGURES');
});
