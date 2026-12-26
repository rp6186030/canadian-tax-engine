// T4A, 5000-R, Schedule 6, Schedule 11, SK428 and T691 (25). CRA Folio S1-F2-C3, 3.90–3.101.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { AWARD_CONDITIONS, OTHER_BOXES } from '../../engine/input/sections/t4a';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

type Fields = Record<string, unknown>;
const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const run = (changes: Fields, rates = files) => calculateReturn({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions, ...changes,
}, rates);
function estimate(changes: Fields) {
  const answer = run(changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  return answer;
}
const slip = (fields: Fields = {}) => ({ hasOtherBoxes: false, ...fields });
const split = (fields: Fields = {}) => ({
  fullTimeExempt: '0.00', partTimeAwards: '0.00', partTimeCosts: '0.00', meetsConditions: true, ...fields,
});
const cwb = { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true };
const tuition = {
  canadianFees: '1000.00', foreignFees: '0.00', unusedFederal: '0.00', unusedSaskatchewan: '0.00',
  trainingCreditLimit: '250.00', trainingCreditClaimed: '250.00', transferredOut: '0.00',
  monthsPartTime: 2, monthsFullTime: 0, disabilityOrImpairment: false, livedInSaskatchewanAtEndOf2024: true,
};
const t1 = (line: string) => ({ form: 'T1' as const, line });
const input = (name: string) => ({ kind: 'input', name });
const rate = { kind: 'rate', year: 2025, jurisdiction: 'federal', id: 'scholarshipBasicExemption' };
const label = "Taxable scholarships, fellowships, bursaries and artists' project grants";
const money = (amount: number) => ({ kind: 'money', amount });

test('two slips, mixed awards and no T4, including every source', () => {
  // 8,000 - 2,000 full-time - min(4,000, 1,500) - 500 once = 4,000.
  // Schedule 6 row 5 excludes 042 and 130. (4,000 - 3,000) x 27% = 270.
  // Income 5,200 is below both basic amounts. Refund = 270 + 125 + 25.
  const { result, outcome } = estimate({
    t4aSlips: [slip({ box022: '125.00', box042: '1000.00', box105: '6000.00' }),
      slip({ box022: '25.00', box130: '200.00', box105: '2000.00' })],
    scholarships: split({ fullTimeExempt: '2000.00', partTimeAwards: '4000.00', partTimeCosts: '1500.00' }),
    canadaWorkersBenefit: cwb,
  });
  expect(result.lines).toEqual(expect.arrayContaining([
    { ref: t1('13000'), label: 'Other income (specify):', value: money(120000), working: 'Sum of slips: $1,000.00 + $200.00',
      basis: [input('t4aSlips[0].box042'), input('t4aSlips[1].box130')] },
    { ref: t1('43700'), label: 'Total income tax deducted (amounts from all Canadian slips)', value: money(15000),
      working: 'Sum of slips: $125.00 + $25.00', basis: [input('t4aSlips[0].box022'), input('t4aSlips[1].box022')] },
    { ref: t1('13010'), label, value: money(400000),
      working: 'T4A box 105 total $8,000.00 minus full-time exemption $2,000.00 minus the lesser of part-time awards $4,000.00 and costs $1,500.00 minus one basic exemption of $500.00',
      basis: [input('t4aSlips[0].box105'), input('t4aSlips[1].box105'), input('scholarships.fullTimeExempt'),
        input('scholarships.partTimeAwards'), input('scholarships.partTimeCosts'), input('scholarships.meetsConditions'), rate] },
    { ref: { form: 'Schedule 6', line: '2' }, label: "Taxable scholarships, fellowships, bursaries, and artists' project grants from line 13010 of the return",
      value: money(400000), working: 'T1, line 13010', basis: [{ kind: 'line', ref: t1('13010') }] },
  ]));
  expect(moneyAt(result, t1('15000'))).toBe(520000);
  expect(moneyAt(result, t1('45300'))).toBe(27000);
  expect(outcome).toEqual({ kind: 'refund', amount: 42000 });
});

test('without a split only the basic exemption applies once across slips', () => {
  // 300 + 200.01 - 500 = 0.01.
  const { result } = estimate({ t4aSlips: [slip({ box105: '300.00' }), slip({ box105: '200.01' })] });
  expect(result.lines).toContainEqual({ ref: t1('13010'), label, value: money(1),
    working: 'T4A box 105 total $500.01 minus full-time exemption $0.00 minus the lesser of part-time awards $0.00 and costs $0.00 minus one basic exemption of $500.00',
    basis: [input('t4aSlips[0].box105'), input('t4aSlips[1].box105'), input('scholarships'), rate] });
});

test.each([
  ['499.99', null], ['500.00', null], ['500.01', split({ fullTimeExempt: '0.01' })],
  ['2000.00', split({ fullTimeExempt: '2000.00' })],
  ['2000.00', split({ partTimeAwards: '2000.00', partTimeCosts: '1500.00' })],
] as const)('fully exempt %s leaves T1 and Schedule 6 blank', (box105, scholarships) => {
  // After the program exemptions at most $500 remains.
  const { result } = estimate({ t4aSlips: [slip({ box105 })], scholarships, canadaWorkersBenefit: cwb });
  expect(result.lines.map(row => row.ref)).not.toContainEqual(t1('13010'));
  expect(result.lines.map(row => row.ref)).not.toContainEqual({ form: 'Schedule 6', line: '2' });
});
test.each([['999.99', 2], ['1000.00', 1], ['1000.01', 1]] as const)('part-time costs %s cannot shelter another award', (partTimeCosts, cents) => {
  // 1500.01 - min(cost, 1000) - 500 leaves one or two cents.
  const { result } = estimate({ t4aSlips: [slip({ box105: '1500.01' })], scholarships: split({ partTimeAwards: '1000.00', partTimeCosts }) });
  expect(moneyAt(result, t1('13010'))).toBe(cents);
});
test('blank and zero slip amounts and an unused split', () => {
  const blank = estimate({ t4aSlips: [slip(), slip({ box105: null, box022: null, box130: null, box042: null })] });
  expect(blank).toEqual(estimate({}));
  const { result } = estimate({ t4aSlips: [slip({ box105: '0.00', box042: '0.00', box130: '0.00', box022: '0.00' })],
    scholarships: split({ meetsConditions: false }) });
  expect(moneyAt(result, t1('13000'))).toBe(0);
  expect(moneyAt(result, t1('43700'))).toBe(0);
  expect(result.lines.map(row => row.ref)).not.toContainEqual(t1('13010'));
});

test('tuition and training credit with a part-time award', () => {
  // Box 105 less 1000 costs and 500 basic = 20,000. Schedule 11: min(500,250) claimed, leaving 750.
  // Federal 2900 - round((16129+750)*14.5%) = 452.54. SK 2100 - round(19491*10.5%) = 53.44.
  // Balance = 452.54 + 53.44 - 250.
  const { result, outcome } = estimate({ tuition, t4aSlips: [slip({ box105: '21500.00' })],
    scholarships: split({ partTimeAwards: '21500.00', partTimeCosts: '1000.00' }) });
  expect(moneyAt(result, t1('32300'))).toBe(75000);
  expect(moneyAt(result, t1('45350'))).toBe(25000);
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: 25598 });
});

test('5000-D1 line 30000 reaches its minimum at 253,414', () => {
  // 253,000 + (914 - 500) = 253,414. Page 3 directs entry of 14,538.
  const { result } = estimate({ t4aSlips: [slip({ box042: '253000.00', box105: '914.00' })] });
  expect(moneyAt(result, t1('30000'))).toBe(1453800);
});

test('T691 refuses minimum tax even with withholding', () => {
  // 600,000 + 4,500 - 500 - 500,000 dues = 104,000. Add back half the dues.
  // (354,000 - 177,882) x 20.5% less half the BPA credit exceeds ordinary tax
  // of 8,319.38 + (104,000 - 57,375) x 20.5% less the full credit.
  expect(run({ t4aSlips: [slip({ box042: '600000.00', box105: '4500.00', box022: '50000.00' })],
    otherDues: { amount: '500000.00', meetsConditions: true } }))
    .toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'MINIMUM_TAX_OWED' })] });
});

const awards = [slip({ box105: '1000.00' })];
const partTime = split({ partTimeAwards: '1000.00' });
const maximum = '90071992547409.91';
const secret = 'private-entry';
test.each<[string, Fields]>([
  ['t4aSlips', { t4aSlips: undefined }], ['t4aSlips', { t4aSlips: null }],
  ['t4aSlips[0]', { t4aSlips: Array(1) }], ['t4aSlips[0]', { t4aSlips: [slip({ [secret]: secret })] }],
  ['t4aSlips[0].hasOtherBoxes', { t4aSlips: [{}] }],
  ['t4aSlips[0].box040', { t4aSlips: [slip({ box040: secret })] }],
  ['t4aSlips[0].box012', { t4aSlips: [slip({ box012: secret })] }],
  ['t4aSlips[0].box022', { t4aSlips: [slip({ box022: '-0.01' })] }],
  ['t4aSlips[0].box042', { t4aSlips: [slip({ box042: secret })] }],
  ['t4aSlips[0].box105', { t4aSlips: [slip({ box105: 120 })] }],
  ['t4aSlips[0].box130', { t4aSlips: [slip({ box130: '12.345' })] }],
  ['scholarships', { scholarships: undefined }],
  ['scholarships.fullTimeExempt', { scholarships: split({ fullTimeExempt: null }) }],
  ['scholarships.partTimeAwards', { scholarships: split({ partTimeAwards: secret }) }],
  ['scholarships.partTimeCosts', { scholarships: split({ partTimeCosts: '-1.00' }) }],
  ['scholarships.meetsConditions', { scholarships: split({ meetsConditions: secret }) }],
  ['scholarships', { scholarships: partTime }],
  ['scholarships', { t4aSlips: awards, scholarships: split({ ...partTime, fullTimeExempt: '0.01' }) }],
  ['scholarships', { t4aSlips: [slip({ box105: maximum })], scholarships: split({ fullTimeExempt: maximum, partTimeAwards: '0.01' }) }],
  // MAX_SAFE_INTEGER cents plus one cent overflows box 105, 13000, 15000 or 43700 respectively.
  ['t4aSlips[1].box105', { t4aSlips: [slip({ box105: maximum }), slip({ box105: '0.01' })] }],
  ['t4aSlips[0].box130', { t4aSlips: [slip({ box042: maximum, box130: '0.01' })] }],
  ['t4aSlips', { t4aSlips: [slip({ box042: maximum, box105: '500.01' })] }],
  ['t4aSlips[1].box022', { t4aSlips: [slip({ box022: maximum }), slip({ box022: '0.01' })] }],
  ['t4aSlips[0].box042', { t4aSlips: [slip({ box042: maximum })],
    otherInterest: { creditedNotReceived: '0.00', onTaxRefund: '0.00', noSlip: '0.01' } }],
])('invalid %s gives a field error without echoing the entry', (field, changes) => {
  const answer = run(changes);
  expect(answer).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field })] });
  expect(JSON.stringify(answer)).not.toContain(secret);
  expect(JSON.stringify(answer)).not.toContain(maximum);
});

test('an exempt award does not cause a false income overflow', () => {
  // The entire maximum is exempt. Only one cent of other income remains.
  const { result } = estimate({ t4aSlips: [slip({ box105: maximum, box042: '0.01' })], scholarships: split({ fullTimeExempt: maximum }) });
  expect(moneyAt(result, t1('15000'))).toBe(1);
});

test.each<[string, Fields]>([
  ['T4A_OTHER_BOXES', { t4aSlips: [slip({ hasOtherBoxes: true })] }],
  ['SCHOLARSHIPS', { t4aSlips: awards, questions: { ...questions, scholarships: true } }],
  ['OTHER_INCOME', { questions: { ...questions, otherIncome: true } }],
  ['AWARD_CONDITIONS', { t4aSlips: awards, scholarships: split({ meetsConditions: false }) }],
  ['PART_TIME_DISABILITY', { t4aSlips: awards, scholarships: partTime, disabilityAmount: { meetsConditions: true } }],
  ['PART_TIME_DISABILITY', { t4aSlips: awards, scholarships: partTime, tuition: { ...tuition, disabilityOrImpairment: true } }],
  ['PART_TIME_DISABILITY', { t4aSlips: awards, scholarships: partTime, canadaWorkersBenefit: { ...cwb, claimDisabilitySupplement: true } }],
  ['CWB_STUDY_CONFLICT', { t4aSlips: awards, canadaWorkersBenefit: cwb, tuition: { ...tuition, monthsFullTime: 8 } }],
])('%s gives no estimate', (code, changes) => {
  expect(run(changes)).toEqual({ status: 'unsupported', reasons: expect.arrayContaining([expect.objectContaining({ code })]) });
});

test('page 2 exceptions, unsupported awards and the program conditions in full', () => {
  expect(OTHER_BOXES).toBe(`Does this T4A show any other amount? Answer yes if you are unsure.
- Enter only boxes 016, 018, 020, 022, 024, 028, 042, 048, 105, 116, 124, 130 and 131.
- Ignore box 030 if all of it is a farm patronage dividend you already included on line 9605.
- Ignore boxes 108, 158, 180 and 190. Box 018 already includes them.
- Ignore boxes 111 and 115. Box 024 already includes them.
- Leave out box 135 here. Enter any eligible health plan premiums you paid in the medical expenses section. Count each expense only once.
- For past-service contributions in box 032, answer yes only if you want to deduct them on your 2025 return.
- Answer yes for amounts in boxes 102, 109, 110, 128, 133 or 194, even if another box includes them.
- Ignore boxes 014, 036, 037 and 210. Boxes 116 and 124 help with northern residents deductions. Do not add them to income.
- Skip boxes 012, 013, 015 and 061. Never enter a SIN or account number.`);
  expect(AWARD_CONDITIONS).toBe(`Answer yes only if all statements that apply to you are true. Answer no if you are unsure.
If you have a T2202, check box 24 for part-time months and box 25 for full-time months.
- Each box 105 amount is a scholarship, fellowship or bursary.
- None was for employment or business. None was a research grant, an arts project grant or a prize.
- If I entered award amounts for a program, I included only support for my enrolment in a qualifying program.
- If I entered award amounts for a program, I checked the award terms, the program length and the period of support.
- If I entered a full-time amount, I was a full-time qualifying student in that program in 2024, 2025 or 2026.
- If I entered a part-time amount, I was a part-time qualifying student in that program in 2024, 2025 or 2026.
- I did not claim a scholarship exemption for a postdoctoral fellowship.
- If I entered part-time costs, I counted only tuition paid to the designated school and materials essential to the program.
- If I entered costs for materials, those materials normally last only for the program.
- If I entered part-time costs, I did not use them for an exemption in an earlier year.`);
  expect(QUESTIONS.scholarships.ask).toBe(`Did you receive any of these awards? Answer yes if you are unsure.
- A scholarship, fellowship or bursary missing from T4A box 105.
- A prize, research grant, artist’s project grant or box 105 award for employment or business.
- A postdoctoral fellowship in box 105. BrightTax would apply a scholarship exemption to it.
- An award for attending elementary or secondary school. Do not count an award from your high school for college or university.
- A part-time award if you qualified for the disability tax credit or could not enrol full time because of an impairment.`);
  expect(QUESTIONS.scholarships.message).toBe('BrightTax cannot handle these awards yet. An award for attending elementary or secondary school may not be taxable. The part-time cost limit may not apply if you qualify for the disability tax credit or an impairment prevents full-time study.');
  expect(QUESTIONS.otherIncome.ask).toBe(`Did you have any other income that you have not entered here? Answer yes if you are unsure.
- Include RESP accumulated income payments (T4A box 040) and death benefits.
- Leave out support entered under support payments, retiring allowances entered in T4 boxes 66 and 67 and other income entered in T4A box 028 or T3 box 26.
- Leave out AgriInvest Fund 2 withdrawals entered separately. Include any AGR-1 amount in box 15.
- Include any other income or slip that these questions do not cover.`);
});

test('T4A tax adds to T4 and T4E withholding, and row 5 combines employment with taxable awards', () => {
  // 100 wages + (4,400 - 500) awards = 4,000 working income. CWB = 27% of 1,000.
  // All income below both personal amounts. Tax deducted 10 + 20 + 30 plus 270 = 330.
  const { result, outcome } = estimate({
    t4Slips: [{ box10: 'SK', box14: '100.00', box16: null, box16A: null, box18: null, box20: null, box22: '10.00',
      box24: '0.00', box26: '0.00', box28: { cppQpp: false, ei: false, ppip: false }, box44: null,
      box52: null, box55: null, hasOtherBoxesOrCodes: false }],
    t4aSlips: [slip({ box105: '4400.00', box022: '20.00' })],
    t4eSlips: [{ box7: '0%', box14: '500.00', box22: '30.00', hasStoppingBoxes: false }],
    canadaWorkersBenefit: cwb,
  });
  expect(moneyAt(result, t1('43700'))).toBe(6000);
  expect(moneyAt(result, { form: 'Schedule 6', line: '5' })).toBe(400000);
  expect(outcome).toEqual({ kind: 'refund', amount: 33000 });
});

test('a full-time exemption alone does not establish more than 13 weeks in 2025', () => {
  // An award can support enrolment in the preceding or following year. Schedule 6 page 1
  // still requires confirmation of the weeks rule. 5000 - 500 - 500 = 4000 working income.
  const claim = { t4aSlips: [slip({ box105: '5000.00' })], scholarships: split({ fullTimeExempt: '500.00' }) };
  expect(moneyAt(estimate({ ...claim, canadaWorkersBenefit: cwb }).result, t1('45300'))).toBe(27000);
  expect(run({ ...claim, canadaWorkersBenefit: { ...cwb, meetsConditions: false } }))
    .toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code: 'CWB_CONDITIONS_NOT_MET' })] });
});

const reminder = {
  code: 'SCHOLARSHIP_EXEMPTION', cra: 'T1 line 13010', field: 'scholarships',
  message: 'Only the basic $500.00 exemption was used for your box 105 awards. If an award supported your studies as a qualifying student in 2024, 2025 or 2026, more of it may be exempt. Enter any full-time and part-time award amounts.',
};
for (const scholarships of [null, split()]) {
  test.each([['199.99', false], ['200.00', false], ['200.01', true]] as const)(
    `basic exemption reminder with ${scholarships ? 'zero amounts' : 'no split'} and $300 plus %s`, (box105, above) => {
      // Folio 3.101: $300 plus the second slip leaves nothing taxable until the total exceeds $500.
      const { result, checklist } = estimate({ scholarships, t4aSlips: [slip({ box105: '300.00' }), slip({ box105 })] });
      expect(checklist.filter(item => item.code === reminder.code)).toEqual(above ? [reminder] : []);
      expect(moneyAt(result, t1('15000'))).toBe(above ? 1 : 0);
    });
}
test.each([split({ fullTimeExempt: '0.01' }), split({ partTimeAwards: '0.01' })])(
  'a program amount suppresses the reminder even with taxable awards', scholarships => {
    const { checklist, result } = estimate({ scholarships, t4aSlips: awards });
    expect(moneyAt(result, t1('13010'))).toBeGreaterThan(0);
    expect(checklist.map(item => item.code)).not.toContain(reminder.code);
  });
test('the reminder follows the supplied rate file', () => {
  // Synthetic rate to catch a hard-coded threshold or message.
  const changed = structuredClone(federal);
  changed.values.scholarshipBasicExemption.amount = '600.00';
  const rates = { ...files, federal: parseRateFile(changed) };
  for (const box105 of ['600.00', '600.01']) {
    const answer = run({ t4aSlips: [slip({ box105 })] }, rates);
    if (answer.status !== 'estimate') throw new Error('Expected estimate');
    expect(answer.checklist.filter(item => item.code === reminder.code)).toEqual(box105 === '600.00' ? []
      : [{ ...reminder, message: reminder.message.replace('$500.00', '$600.00') }]);
  }
});

const tips = { tips: '1500.00', occasionalEarnings: '0.00', meetsConditions: true };
test('tips and taxable awards both count towards the workers benefit without a T4', () => {
  // Schedule 6 rows 1 and 2: 1,500 + (3,000 - 500) = 4,000.
  // Row 20: 27% of (4,000 - 3,000) = 270. No tax or benefit reduction at this income.
  const { result, outcome } = estimate({ otherEmploymentIncome: tips, t4aSlips: [slip({ box105: '3000.00' })], canadaWorkersBenefit: cwb });
  expect(moneyAt(result, t1('15000'))).toBe(400000);
  expect(moneyAt(result, { form: 'Schedule 6', line: '1' })).toBe(150000);
  expect(moneyAt(result, { form: 'Schedule 6', line: '2' })).toBe(250000);
  expect(moneyAt(result, { form: 'Schedule 6', line: '5' })).toBe(400000);
  expect(moneyAt(result, t1('45300'))).toBe(27000);
  expect(outcome).toEqual({ kind: 'refund', amount: 27000 });
});
test('tips plus the taxable award exceed the safe total by one cent', () => {
  // Box 105 at MAX_SAFE_INTEGER cents less $500, plus $500.01 of tips.
  expect(run({ otherEmploymentIncome: { ...tips, tips: '500.01' }, t4aSlips: [slip({ box105: maximum })] }))
    .toEqual({ status: 'invalid', problems: [{ field: 't4aSlips', message: 'These amounts make a total too large to calculate safely. Check the entries.' }] });
});
