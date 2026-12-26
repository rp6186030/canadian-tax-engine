// Invented amounts worked from T1436 (2025), T1, Schedule 3, T1A, SK428 and T691 E (25).
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { BUSINESS_INVESTMENT_LOSS_QUESTIONS } from '../../engine/input/sections/businessInvestmentLoss';
import { parseDollars as dollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt, type FormId } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const base = { ...NO_ENTRIES, questions, taxYear: 2025, birthYear: 1990, birthMonth: 6, maritalStatus: 'single',
  hasDependants: false, residentOfSaskatchewanAllYear: true };
const z = '0.00';
const max = '90071992547409.91';
const claim = (grossLoss: string, priorDeductions = z, priorReductions = z, election = false) =>
  ({ grossLoss, priorDeductions, priorReductions, election, meetsConditions: true });
const t5 = (box18: string | null, box13 = z) => ({ t5Slips: [{ box18, box13, hasOtherBoxesOrCodes: false }] });
const run = (businessInvestmentLoss: unknown, changes = {}) => calculateReturn({ ...base, businessInvestmentLoss, ...changes }, files);
function estimate(loss: unknown, changes = {}) {
  const answer = run(loss, changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const { result } = answer;
  const amount = (line: string, form: FormId = 'T1') => moneyAt(result, { form, line });
  const chart = (line: string) => moneyAt(result, { form: 'T1436', part: 'Line 21700', line });
  const draft = createDraft(2025);
  draft.lines.push(...result.lines);
  const minimum = checkMinimumTax(draft, files.federal, false);
  const notes = answer.checklist.filter(item => item.field === 'businessInvestmentLoss');
  return { ...answer, amount, chart, minimum, notes };
}

test('T1436 pages 1–2, T4037 and Folio S4-F8-C1 paragraphs 1.11–1.23, 1.39–1.46 and 1.51–1.52', () => {
  expect(BUSINESS_INVESTMENT_LOSS_QUESTIONS).toEqual({
    grossLoss: [
      'What is your total business investment loss for 2025 on Form T1436, line 16?',
      '- This section is only for shares of a small Canadian private company or a debt it owed you, including money you paid under a guarantee. Leave it blank for anything else. If you sold public shares, funds, ordinary bonds or crypto-assets in 2025, use the capital gains section.',
      '- Use Canadian dollars.',
      '- For each share or debt, subtract the adjusted cost base and selling expenses from the proceeds. Use zero proceeds for a subsection 50(1) election.',
      '- Add the losses as positive amounts. Enter the full total before the reduction or inclusion rate. Do not enter these transactions again on Schedule 3.',
      '- If unsure, check Guide T4037, chapter 5, and answer no to the conditions question.',
    ].join('\n'),
    priorDeductions: [
      'What is on line 7 of the 2025 Form T1436 worksheet for line 21700?',
      '- Enter 0.00 if you never claimed a capital gains deduction. This is the deduction for the lifetime capital gains exemption. If you filed Form T664, check your 1994 return for a claim.',
      '- Otherwise, apply the factors on lines 1 to 6 before adding them. Simply adding your old deductions gives the wrong total.',
      '- If unsure, check your earlier returns and the worksheet with the CRA.',
      '- Form T1436 (PDF) https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1436/t1436-25e.pdf',
    ].join('\n'),
    priorReductions: [
      'What is on line 14 of the same worksheet?',
      '- Add the earlier business investment loss reductions on lines 8 to 13. Enter 0.00 if none.',
      '- If unsure, check your earlier Schedule 3 forms with the CRA.',
      '- Form T1436 (PDF) https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1436/t1436-25e.pdf',
    ].join('\n'),
    election: [
      'Are you making a subsection 50(1) election for any of these losses?',
      '- Answer yes if you will file a signed letter to treat a debt or share as sold for zero at year-end and bought back immediately afterwards for zero.',
      '- Answer no if you actually sold or transferred every investment. If unsure, answer no here and no to the conditions question.',
    ].join('\n'),
    meetsConditions: [
      'Does every loss meet all the points below that apply to it? Answer no if unsure.',
      '- You had a capital loss on shares of a small business corporation or a debt it owed you. Money you paid to honour a guarantee of its debts counts as a debt. Leave out registered accounts and denied losses, such as superficial losses.',
      '- The company met both tests when you disposed of the investment or at some point in the previous 12 months. For an election, any time in 2025 counts.',
      '  1. It was a Canadian-controlled private corporation.',
      '  2. At least 90% of its assets by fair market value were used mainly in an active business run primarily in Canada by it or a related corporation, or were shares or debts of connected small business corporations, or both.',
      '- For a debt owed by a Canadian-controlled private corporation that was still bankrupt when you disposed of the debt, it can instead have met both tests when it last went bankrupt. If it was insolvent, it can instead have met both tests when a winding-up order was made under the Winding-up and Restructuring Act. For an election, look at the end of 2025.',
      '- For a guarantee, it can instead have met both tests when it took on the debt and again at some point in the 12 months before an amount first became payable under the guarantee. This works only if you paid someone at arm’s length.',
      '- For a debt, you lent the money or gave the guarantee to earn income for yourself from a business or property, such as interest or dividends, and not just to help someone. If you own shares of the company, a loan or guarantee to give it capital generally counts, even at a low interest rate. Exempt income does not count. A debt you received for capital property sold at arm’s length also counts.',
      '- If you sold or transferred the investment, you did so in 2025 at arm’s length. You and the buyer were unrelated and each acted in your own interest.',
      '- If you did not sell or transfer it, you are making the election and answered yes to the election question. You still held the share or debt at year-end and did not receive it for selling personal-use property.',
      '- For an election on a debt, you can show the entire unpaid balance became uncollectible in 2025.',
      '- For an election on a share, one of these applies.',
      '  1. The company went bankrupt in 2025.',
      '  2. It was insolvent and a winding-up order was made in 2025 under the Winding-up and Restructuring Act.',
      '  3. At year-end the company was insolvent and the share was worth nothing. Neither the company nor any company it controlled was doing business. You reasonably expected it to be dissolved or wound up without starting business again.',
      '- For shares issued after 1995 that did not replace older shares, skip this point. For older shares, none was issued before 1972 or replaced one that was, unless you got it after 1971 from someone at arm’s length. Their cost was not increased under old subsection 85(4).',
    ].join('\n'),
  });
  expect(QUESTIONS).not.toHaveProperty('businessInvestmentLoss');
});

test('omission, null and zero gross leave all lines, notes and the outcome unchanged', () => {
  const { businessInvestmentLoss, ...omitted } = base;
  for (const changes of [{}, t5('60000.00')]) {
    const before = calculateReturn({ ...omitted, ...changes }, files);
    expect(before.status).toBe('estimate');
    for (const value of [businessInvestmentLoss, claim(z), { ...claim(z), meetsConditions: false },
      { ...claim(z, '9.00', '1.00', true), meetsConditions: false }]) expect(run(value, changes)).toEqual(before);
  }
});

test('all fields are required on a claim, private entries never appear in problems', () => {
  const secret = 'private-test-only';
  function invalid(value: unknown, field: string) {
    const answer = run(value);
    expect(answer).toEqual({ status: 'invalid', problems: expect.arrayContaining([expect.objectContaining({ field })]) });
    expect(JSON.stringify(answer)).not.toContain(secret);
  }
  for (const raw of [secret, [], { ...claim(z), [secret]: 1 }]) invalid(raw, 'businessInvestmentLoss');
  for (const key of Object.keys(claim(z))) {
    for (const value of [null, undefined, secret, 1, '', '-0.01', '1.001', '90071992547409.92']) {
      invalid({ ...claim('100.00'), [key]: value }, 'businessInvestmentLoss.' + key);
    }
  }
});

test('T1436 line 15 cannot be negative, even by one cent', () => {
  for (const loss of [claim(z, z, '0.01'), claim('1.00', z, '0.01'), claim('1.00', '1.00', '1.01')]) {
    expect(run(loss)).toEqual({ status: 'invalid', problems: [{ field: 'businessInvestmentLoss.priorReductions',
      message: 'Line 14 cannot exceed line 7 of Form T1436. Check both totals. Enter zero for both if you never claimed a capital gains deduction.' }] });
    expect(run(loss, { taxYear: 2024 }).status).toBe('unsupported');
  }
});

test('unconfirmed sales and elections stop even with a full reduction, as do unsupported gains', () => {
  for (const election of [true, false]) {
    expect(run({ ...claim('78.90', '78.90', z, election), meetsConditions: false })).toEqual({
      status: 'unsupported', reasons: [{ field: 'businessInvestmentLoss.meetsConditions',
        code: 'BUSINESS_INVESTMENT_LOSS_CONDITIONS', cra: 'Guide T4037, chapter 5',
        message: 'BrightTax can include only losses that meet the conditions. Take out any loss you know does not qualify. If you sold public shares, funds, ordinary bonds or crypto-assets, enter the sale in the capital gains section instead. If you are unsure about a loss, check it with the CRA. See Guide T4037 under Allowable business investment loss at https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html',
      }],
    });
  }
  for (const key of ['capitalGains', 'capitalGainsDeduction', 'lossesOfOtherYears']) {
    expect(run(claim('1.00'), { questions: { ...questions, [key]: true } })).toMatchObject({
      status: 'unsupported', reasons: [{ field: 'questions.' + key }],
    });
  }
});

const form = (line: string) => ({ form: 'T1436', part: 'Line 21700', line });
const schedule = (line: string) => ({ form: 'Schedule 3', line });
const t1 = (line: string) => ({ form: 'T1' as const, line });
const field = (key: string) => ({ kind: 'input', name: 'businessInvestmentLoss.' + key });
const from = (ref: object) => ({ kind: 'line', ref });
const rate = { kind: 'rate', year: 2025, jurisdiction: 'federal', id: 'businessInvestmentLossRate' };
const row = (ref: object, label: string, amount: string, working: string, ...basis: object[]) =>
  ({ ref, label, value: { kind: 'money', amount: dollars(amount) }, working, basis });
const note = (code: string, message: string) => ({ field: 'businessInvestmentLoss', cra: null, code, message });
const attach = note('BUSINESS_INVESTMENT_LOSS_NOTE',
  'Keep Form T1436 for your records. Attach a note to your return for each loss. Give the company name, number and class of shares or type of debt, any insolvency, bankruptcy or wind-up date, acquisition date, proceeds, adjusted cost base, selling expenses and loss amount.');
const letter = note('BUSINESS_INVESTMENT_LOSS_ELECTION',
  'Attach a signed letter asking for subsection 50(1) of the Income Tax Act to apply. For a worthless share in an insolvent company that stopped doing business, check whether it or a company it controls starts any business within 24 months after 2025. If you or someone you do not deal with at arm’s length owns the share then, the owner may have to report a capital gain that year.');
const deduction = note('BUSINESS_INVESTMENT_LOSS_DEDUCTION',
  'Your allowable business investment loss reduces the capital gains deduction you can claim for 2025 and later years. Keep a record of line 21700.');

test('partial reduction, every new row and source, election and balance or refund', () => {
  // Line 7 = 400 x 2, line 14 = 300. Line 17 = min(500, 2500). Line 20 = 2000 x 50%.
  // S3 (62500 - 500) x 50% = 31000, less ABIL 1000 gives 30000.
  // Federal 4350 - round(16129 x 14.5%) = 2011.29, SK 3150 - round(19491 x 10.5%) = 1103.44.
  // Without either change, 31250 x 25% - 2338.71 - 2046.56 = 3427.23.
  const loss = claim('2500.00', '800.00', '300.00', true);
  const gains = t5('62500.00');
  const { result, notes, amount, outcome } = estimate(loss, gains);
  expect(result.lines.filter(({ ref }) => ref.form === 'T1436' || ['17800', '19100', '21699', '21700'].includes(ref.line))).toEqual([
    row(form('7'), 'Total of all capital gains deductions claimed from 1985 to 2024', '800.00',
      'Total from lines 1 to 6 after applying their factors', field('priorDeductions')),
    row(form('14'), 'Add lines 8 to 13.', '300.00', 'Earlier reductions from Schedule 3', field('priorReductions')),
    row(form('15'), 'Total of all other business investment loss reductions for 1986 to 2024', '500.00',
      '$800.00 minus $300.00', from(form('7')), from(form('14'))),
    row(form('16'), 'Business investment loss in 2025', '2500.00', 'Full qualifying loss before the reduction',
      field('grossLoss'), field('meetsConditions'), field('election')),
    row(form('17'), 'Enter whichever is less: amount from line 15 or line 16.', '500.00',
      'Lesser of $500.00 and $2,500.00', from(form('15')), from(form('16'))),
    row(schedule('17800'), 'Capital loss from a reduction in your business investment loss', '500.00',
      'Form T1436, line 17', from(form('17'))),
    row(schedule('19100'), 'Total gains or losses before reserves: line 17 minus line 18', '62000.00',
      '$62,500.00 minus $500.00', from(schedule('17')), from(schedule('17800'))),
    row(form('18'), 'Business investment loss reduction', '2000.00', '$2,500.00 minus $500.00', from(form('16')), from(form('17'))),
    row(form('20'), 'Allowable business investment loss', '1000.00', '$2,000.00 times 50% from line 19', from(form('18')), rate),
    row(t1('21699'), 'Business investment loss (see Guide T4037) Gross', '2500.00', 'Form T1436, line 16', from(form('16'))),
    row(t1('21700'), 'Business investment loss (see Guide T4037) Allowable deduction', '1000.00', 'Form T1436, line 20', from(form('20'))),
  ]);
  expect(notes).toEqual([attach, letter, deduction]);
  for (const line of ['12700', '15000']) expect(amount(line)).toBe(dollars('31000.00'));
  expect(amount('23300')).toBe(dollars('1000.00'));
  for (const line of ['23400', '23600', '26000']) expect(amount(line)).toBe(dollars('30000.00'));
  expect(amount('42000')).toBe(dollars('2011.29'));
  expect(amount('42800')).toBe(dollars('1103.44'));
  expect(outcome).toEqual({ kind: 'balanceOwing', amount: dollars('3114.73') });
  expect(estimate(null, gains).outcome).toEqual({ kind: 'balanceOwing', amount: dollars('3427.23') });
  expect(estimate(loss, { ...gains, taxInstalments: '4000.00' }).outcome).toEqual({ kind: 'refund', amount: dollars('885.27') });
});

test('no prior deduction skips rows 1–14, no Schedule 3, half a cent rounds up', () => {
  const { result, amount, notes } = estimate(claim('0.01'), t5(null, '0.01'));
  expect(result.lines.filter(r => r.ref.form === 'T1436').map(r => r.ref.line)).toEqual(['15', '16', '17', '18', '20']);
  expect(result.lines.find(r => r.ref.form === 'T1436')).toEqual(
    row(form('15'), 'Total of all other business investment loss reductions for 1986 to 2024', z,
      'No earlier capital gains deduction, so zero', field('priorDeductions')));
  expect(result.lines.some(r => r.ref.form === 'Schedule 3')).toBe(false);
  expect(amount('21700')).toBe(1);
  expect(amount('23600')).toBe(0);
  expect(notes).toEqual([attach, deduction]);
});

// History 1.00 less 1.00 leaves zero. At 0.99, 1.00 and 1.01 remaining,
// min(remaining, 1.00) leaves one cent, zero and zero. Round each half once.
test.each([
  ['1.00', '1.00', z, '1.00', '0.50'],
  ['1.00', '0.01', '0.99', '0.01', '0.01'],
  ['1.00', z, '1.00', z, z],
  ['1.01', z, '1.00', z, z],
])('line 7 %s less line 14 %s, both sides of the gross limit', (seven, fourteen, reduction, remainder, allowed) => {
  const { amount, chart, result } = estimate(claim('1.00', seven, fourteen), t5(null, '1.00'));
  expect(chart('17')).toBe(dollars(reduction));
  expect(chart('18')).toBe(dollars(remainder));
  expect(chart('20')).toBe(dollars(allowed));
  expect(amount('21700')).toBe(dollars(allowed));
  if (reduction === z) expect(result.lines.some(r => r.ref.form === 'Schedule 3')).toBe(false);
  else expect(amount('17800', 'Schedule 3')).toBe(dollars(reduction));
});

test('full reduction alone writes Schedule 3 and a zero deduction without a T1A refusal', () => {
  // 0 - 1.01 = -1.01. S3 row 24 rounds -0.505 to -0.51. No T1 gain.
  const { amount, minimum, notes, checklist, result } = estimate(claim('1.01', '2.00'));
  expect(amount('21699')).toBe(101);
  expect(amount('21700')).toBe(0);
  expect(amount('17800', 'Schedule 3')).toBe(101);
  expect(amount('19700', 'Schedule 3')).toBe(-101);
  expect(amount('19900', 'Schedule 3')).toBe(-51);
  expect(result.lines.some(r => r.ref.line === '12700')).toBe(false);
  expect(notes).toEqual([attach]);
  expect(checklist.some(item => item.code === 'NET_CAPITAL_LOSS')).toBe(true);
  expect(minimum.part1).toMatchObject({ 1: 0, 15: -101, 20: -101, 21: 0, 22: 101, 23: 0, 27: 0 });
});

const carry = { status: 'unsupported', reasons: [{
  code: 'BUSINESS_INVESTMENT_LOSS_CARRY', field: 'businessInvestmentLoss.grossLoss', cra: 'Form T1A Part 2',
  message: 'Your allowable business investment loss and other deductions leave a loss to carry to another year. BrightTax cannot calculate the unused amount. Check Part 2 of Form T1A and Guide T4037.',
}] };
test('T1A Part 2 uses signed income, excludes 25200 and removes non-taxable payments', () => {
  // 2.01 x 50% = 1.01, exactly covered, short by 1 cent, or no income at all.
  const loss = claim('2.01');
  expect(estimate(loss, t5(null, '1.01')).amount('23600')).toBe(0);
  expect(run(loss, t5(null, '1.00'))).toEqual(carry);
  expect(run(loss)).toEqual(carry);
  const payments = { t5007Slips: [{ box10: '100.00', box11NeedsReview: false }] };
  // Payment enters A and B. C = 101.01, F = 101.00. A prior non-capital loss is in neither.
  expect(run(loss, { ...payments, ...t5(null, '1.00') })).toEqual(carry);
  expect(estimate(loss, { ...payments, ...t5(null, '1.01'),
    nonCapitalLosses: { claimed: '0.01', available: '0.01', meetsConditions: true },
  }).minimum.part1[1]).toBe(-1);
});

test('25300 is limited by the reduced gain, then T1A includes the actual claim in B', () => {
  // 10 - 2 = 8 on 19700, 4 on 12700, 1 ABIL. With no other income,
  // 3.00 in prior capital losses fits, 3.01 makes G positive, 4.01 exceeds 12700.
  const loss = claim('4.00', '2.00');
  const earlier = (claimed: string) => ({ ...t5('10.00'), netCapitalLosses: { available: '5.00', claimed, meetsConditions: true } });
  expect(estimate(loss, earlier('3.00')).amount('26000')).toBe(0);
  expect(run(loss, earlier('3.01'))).toEqual(carry);
  expect(run(loss, earlier('4.01'))).toMatchObject({ status: 'invalid', problems: [{ field: 'netCapitalLosses.claimed' }] });
  // An exact 4.00 claim fits with one dollar of interest. 67922 is zero.
  expect(estimate(loss, { ...earlier('4.00'), ...t5('10.00', '1.00') }).minimum.part1[42]).toBe(0);
});

test('T691 signed row 1 and rows 15–23 use each part once, down to a cent of minimum tax', () => {
  // 500 goes to 17800 and 1000 to 21700. For net gain G, taxable = round(G / 2) - 1000.
  // Regular = 20081.25 + 26% x (taxable - 114750) - 2338.71.
  // Minimum = 20.5% x (G - 1000 - 177882) - 1169.36. One extra cent changes only the minimum.
  const loss = claim('2500.00', '500.00');
  const { minimum } = estimate(loss, t5('340336.17'));
  expect(minimum.part1).toMatchObject({ 1: 16891809, 15: 33983617, 20: 33983617, 21: 16991809,
    22: 16991808, 23: 16991808, 27: 33883617, 78: 0, 80: 0, 82: 33883617, 98: 116936, 103: 3182624 });
  expect(minimum.part3[15]).toBe(3182624);
  expect(minimum.part5[11]).toBe(0);
  expect(run(null, t5('340336.18')).status).toBe('estimate');
  // Minimum 31,826.25 against regular 31,826.24.
  expect(run(loss, t5('340336.18'))).toEqual({ status: 'unsupported', reasons: [{
    code: 'MINIMUM_TAX_OWED', field: 'input', cra: 'Form T691; T1 line 41700',
    message: 'You owe alternative minimum tax (Form T691). BrightTax cannot calculate it yet, so no amount is shown.',
  }] });
});

test('the income guard subtracts only row 17 before the inclusion rate and never nets 21700 into income', () => {
  // 2.00 less 1.00 leaves 50 cents of income, even though 21700 will offset it later.
  const loss = claim('2.00', '1.00');
  const excess = run(loss, t5('2.00', '90071992547409.42'));
  expect(excess).toMatchObject({ status: 'invalid', problems: [{ field: 'capitalGains' }] });
  expect(JSON.stringify(excess)).not.toContain('90071992547409.42');
  expect(estimate(loss, t5('2.00', '90071992547409.41')).amount('15000')).toBe(dollars(max));
  // An extra cent of Schedule 3 loss exceeds safe negative cents at 19100.
  const capitalGains = { dispositions: [{ type: 'shares', proceeds: z, adjustedCostBase: max, outlaysAndExpenses: z }], meetsConditions: true };
  expect(run(claim('0.01', '0.01'), { capitalGains })).toMatchObject({
    status: 'invalid', problems: [{ field: 'businessInvestmentLoss.grossLoss' }],
  });
  // The 23300 total includes a cent of ABIL on top of a maximum-size expense.
  const investmentExpenses = { carryingCharges: max, interestExpenses: z, otherExpenses: z, meetsConditions: true };
  expect(run(claim('0.02'), { investmentExpenses })).toMatchObject({ status: 'invalid', problems: [{ field: 'input' }] });
});

test('T778 income comparison uses line 21700 once, leaving earned income intact', () => {
  // 15000 of 30000 less 1000 ABIL = 29000, below 29000.01. Row 6 = 30000 x 2/3.
  // One young child, 8000 limit. Deduct 500 in full. Without the ABIL, Part C allows zero.
  const changes = {
    otherEmploymentIncome: { tips: '30000.00', occasionalEarnings: z, meetsConditions: true },
    dependentChildren: [{ netIncome: z, claim: 'none' }],
    childCare: { childrenBorn2019OrLater: 1, childrenBorn2009To2018: 0, expenses: '500.00', meetsConditions: true,
      otherPerson: { netIncome: '29000.01', claimed: z, situation: { weeks: 0, partTimeMonths: 0 } } },
  };
  expect(estimate(null, changes).amount('21400')).toBe(0);
  const { amount, result } = estimate(claim('2000.00'), changes);
  expect(amount('6', 'T778')).toBe(2000000);
  expect(amount('21400')).toBe(50000);
  expect(amount('23600')).toBe(2850000);
  expect(result.lines.find(r => r.ref.form === 'T778' && r.ref.line === '8')?.basis).toContainEqual(from(form('20')));
});

test('Schedule 6 and the medical supplement use reduced net income, Schedule 8 stays the same', () => {
  // T4 + interest = 31,165 less 165 CPP and 1,000 ABIL. Working income stays 20,000.
  // CWB = 1633 - 15% x (30000 - 26855). Medical = 1000 - 3% x 30000.
  // 5000-D1 p9: 25% x 100, no reduction below 33,294. CPP on 16,500 at 4.95% + 1% = 981.75.
  const changes = {
    ...t5(null, '11165.00'),
    t4Slips: [{ box10: 'SK', box14: '20000.00', box16: '981.75', box16A: null, box18: null, box20: null,
      box22: null, box24: z, box26: '20000.00', box28: { cppQpp: false, ei: false, ppip: false },
      box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false }],
    canadaWorkersBenefit: { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true, advancedBasic: z, advancedDisability: z },
    medicalExpenses: { expenses: '1000.00', meetsConditions: true, wageLossPlanIncome: false, attendantOrFacilityCare: false },
  };
  const { result, amount } = estimate(claim('2000.00'), changes);
  expect(amount('22215')).toBe(16500);
  expect(amount('30800')).toBe(81675);
  expect(amount('5', 'Schedule 6')).toBe(2000000);
  expect(amount('15', 'Schedule 6')).toBe(3000000);
  expect(amount('45300')).toBe(116125);
  expect(amount('33200')).toBe(10000);
  expect(amount('45200')).toBe(2500);
  const before = estimate(null, changes);
  expect(result.lines.filter(r => r.ref.form === 'S8')).toEqual(before.result.lines.filter(r => r.ref.form === 'S8'));
});

test('T1A B includes lines 24400 and 24900, and the option checklist avoids a duplicate sale', () => {
  // 100 pay less 20 Forces and 10 options leaves 70 for 21700. 140.01 x 50% rounds to 70.01.
  const changes = { t4Slips: [{ box10: 'SK', box14: '100.00', box16: null, box16A: null, box18: null, box20: null,
    box22: null, box24: z, box26: z, box28: { cppQpp: false, ei: false, ppip: false },
    box38: '20.00', box39: '10.00', box43: '20.00', box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false }] };
  const answer = run(claim('140.00'), changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  expect(moneyAt(answer.result, t1('26000'))).toBe(0);
  expect(answer.checklist.find(item => item.code === 'OPTION_SECURITIES')?.message).toBe(
    'If you sold or exchanged option shares or units, enter the sale separately on Schedule 3. Leave out sales already included in your business investment loss. The cost is what you paid plus the full taxable benefit for the ones you sold, even if you claimed a deduction. If you sold only some, leave out the price and benefit of those you kept. Count the benefit only once, and check whether your broker’s cost already includes it. If you own others of the same kind, check the identical property rules in Guide T4037.');
  expect(run(claim('140.01'), changes)).toEqual(carry);
});

const farm = { agriPrograms: false, method: 'accrual', income: {}, expenses: {}, inventory: null,
  homeOffice: null, meetsConditions: true };

// T4002 chapter 5: deduct 9200 in full or 2500 + (9200 - 2500) / 2 = 5850.
// Only the latter leaves 3350 on T1A Part 4 P. Neither P nor the gross ABIL goes in Part 2 B.
// T1436 sends 500 to Schedule 3, leaving (1500 - 500) / 2 = 500 on 12700.
// Interest plus 500 less 14100's loss leaves exactly (2500 - 500) / 2 = 1000 for 21700.
test.each([
  ['main', '9700.00', -920000, 0],
  ['restricted', '6350.00', -585000, 335000],
] as const)('T1A Part 2 with an ABIL and a %s farm loss', (lossType, interest, allowed, remainder) => {
  const changes = { ...t5('1500.00', interest), farming: { ...farm, expenses: { 9811: '9200.00' }, lossType } };
  const { amount, result, minimum, checklist } = estimate(claim('2500.00', '500.00'), changes);
  expect(amount('14100')).toBe(allowed);
  expect(amount('12700')).toBe(50000);
  expect(amount('15000')).toBe(100000);
  expect(amount('21700')).toBe(100000);
  expect(amount('23600')).toBe(0);
  expect(minimum.part1).toMatchObject({ 1: 0, 15: 100000, 21: 50000, 23: 50000 });
  if (remainder) expect(moneyAt(result, { form: 'T1A', part: 'Part 4', line: 'P' })).toBe(remainder);
  else expect(result.lines.some(row => row.ref.form === 'T1A')).toBe(false);
  expect(checklist.some(item => item.code === 'RESTRICTED_FARM_LOSS')).toBe(Boolean(remainder));

  // Two cents more on row 16 add one cent to B, so G and K are one cent.
  expect(run(claim('2500.02', '500.00'), changes)).toEqual({ status: 'unsupported', reasons: [{
    code: 'FARM_LOSS_CARRY', field: 'farming', cra: 'Form T1A Parts 2 and 3',
    message: 'Your farm loss may leave a farm or non-capital loss to carry to another year. Check Parts 2 and 3 of Form T1A before estimating your tax.',
  }] });
});

test('earlier restricted losses use 14100 before the ABIL and stay outside T1A Part 2', () => {
  // 3000 farm profit less 2000 / 2 leaves 2000 on 23600. The limit for 25200
  // is still min(5000, 3000). T691 starts at -1000 and adds back half of 3000.
  const changes = (claimed: string) => ({ farming: { ...farm, income: { 9371: '3000.00' } },
    restrictedFarmLosses: { available: '5000.00', claimed, meetsConditions: true, rentalOrResource: false } });
  const loss = claim('2000.00');
  const { amount, minimum } = estimate(loss, changes('3000.00'));
  expect(amount('14100')).toBe(300000);
  expect(amount('21700')).toBe(100000);
  expect(amount('23600')).toBe(200000);
  expect(amount('25200')).toBe(300000);
  expect(amount('26000')).toBe(0);
  expect(minimum.part1).toMatchObject({ 1: -100000, 48: 300000, 50: 300000, 80: 150000 });
  expect(run(loss, changes('3000.01'))).toMatchObject({
    status: 'invalid', problems: [{ field: 'restrictedFarmLosses.claimed' }],
  });
});

test('T1A Part 2 includes the OAS repayment on line 23500', () => {
  // 8800 + 200000 / 2 - 15289.64 / 2 = 101155.18. D1 p2 takes 15% above
  // 93454 = 1155.18. Exactly 100000 remains for 25300. One more cent on
  // T1436 rounds the ABIL up a cent, leaving 23500 unchanged and G positive.
  const changes = { ...t5('200000.00'), birthYear: 1950,
    t4aOas: { box18: '8800.00', box20: null, box21: null, box22: null },
    netCapitalLosses: { available: '100000.00', claimed: '100000.00', meetsConditions: true } };
  const { amount } = estimate(claim('15289.64'), changes);
  expect(amount('23500')).toBe(115518);
  expect(amount('23600')).toBe(10000000);
  expect(amount('26000')).toBe(0);
  expect(run(claim('15289.65'), changes)).toEqual(carry);
});

test('an HBP shortfall still counts toward total income before the ABIL', () => {
  // Interest plus the cent on 12900 reaches the largest safe total. The
  // taxable half of the two-cent gain exceeds it before 21700 can apply.
  const rrspRepayments = { hbpRequired: '0.01', hbpDesignated: z, llpRequired: z, llpDesignated: z };
  expect(run(claim('0.02'), { ...t5('0.02', '90071992547409.90'), rrspRepayments })).toEqual({
    status: 'invalid', problems: [{ field: 'capitalGains',
      message: 'These amounts make a total too large to calculate safely. Check the entries.' }],
  });
});
