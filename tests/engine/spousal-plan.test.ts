// Invented examples from T2205, T4RSP, T4RIF, 5000-D1, T1032, T1 and SK428 (25).
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { SPOUSAL_PLAN_QUESTIONS } from '../../engine/input/sections/spousalPlan';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt } from '../../engine/result';
import { calculateReturn } from '../../engine/return';

type Fields = Record<string, unknown>;
const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(sk) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
const zero = '0.00';
const partner = { netIncome: '8000.00', claimPartnerAmount: false, meetsConditions: false };
const run = (changes: Fields) => calculateReturn({
  ...NO_ENTRIES, taxYear: 2025, birthYear: 1960, birthMonth: 12, maritalStatus: 'married', partner,
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions, ...changes,
}, files);
function estimate(changes: Fields) {
  const result = run(changes);
  if (result.status !== 'estimate') throw new Error(JSON.stringify(result));
  return result;
}
const rsp = (box22: string | null, extra: Fields = {}) => ({ spousal: true, hasOtherAmounts: false, meetsConditions: true, box22, ...extra });
const rif = (box16: string | null, box24: string | null, extra: Fields = {}) =>
  ({ spousal: true, box16, box22: null, box24, box28: null, ...extra });
const plan = (received: Fields | null, extra: Fields = {}) => ({ received, line10: zero, line21: zero, meetsConditions: true, ...extra });
const paid = (contributions2025: string, extra: Fields = {}) => ({ contributions2023: zero, contributions2024: zero, contributions2025, prior: null, ...extra });
const prior = { available2021: '1000.00', available2022: '3000.00', attributed2023: '2000.00', attributed2024: '5000.00' };
const received = paid('2000.00', { contributions2023: '8000.00', contributions2024: '1000.00', prior });
const both = {
  spousalPlan: plan(received, { line10: '200.00', line21: '250.00' }),
  t4rspSlips: [rsp('3000.00', { box16: '50.00', box25: '200.00', box27: '300.00', box30: '700.00' }),
    rsp('1000.00'), rsp('100.00', { spousal: false })],
  t4rifSlips: [rif('6500.00', '5000.00', { box28: '400.00' }), rif('500.00', null), rif('100.00', '50.00', { spousal: false })],
};
const t1 = (line: string) => ({ form: 'T1' as const, line });
const form = (line: string) => ({ form: 'T2205' as const, line });
const credit = { form: '5000-D1' as const, part: 'Line 31400 worksheet', line: '8' };
const source = (name: string) => ({ kind: 'input', name });
const row = (line: string) => ({ kind: 'line', ref: form(line) });
const confirmed = source('spousalPlan.meetsConditions');
const scope = source('questions.spousalPlanIncome');
const age = [source('birthYear'), { kind: 'rate', jurisdiction: 'federal', year: 2025, id: 'seniorLatestBirthDate' }, source('pensionFromSpouseDeath')];

test('both roles, more than one plan, minimum and ordinary slips, Schedule 7 and all withholding', () => {
  // In 2023 use 1,000 from each older year. In 2024 use the remaining 2,000 from
  // 2022 and 3,000 from 2023. Of 11,000 less 3,000, use 4,000 for RRSPs first,
  // then 4,000 of the 5,000 RRIF excess. Keep 7,000 - 4,000, plus ordinary and
  // copied amounts. Below the basic credits, refund 700 + 400.
  const { result, outcome } = estimate(both);
  expect(moneyAt(result, t1('12900'))).toBe(35000);
  expect(moneyAt(result, t1('11500'))).toBe(335000);
  expect(moneyAt(result, t1('15000'))).toBe(370000);
  expect(moneyAt(result, credit)).toBe(340000);
  expect(moneyAt(result, t1('31400'))).toBe(200000);
  expect(moneyAt(result, { form: 'SK428', line: '58360' })).toBe(100000);
  expect(moneyAt(result, { form: 'S7', part: 'Part E', line: '24700' })).toBe(30000);
  expect(moneyAt(result, { form: 'S7', part: 'Part E', line: '26300' })).toBe(20000);
  expect(moneyAt(result, t1('43700'))).toBe(110000);
  expect(outcome).toEqual({ kind: 'refund', amount: 110000 });
  expect(result.lines).toContainEqual({ ref: t1('11500'), label: 'Other pensions and superannuation',
    value: { kind: 'money', amount: 335000 }, working: '$100.00 + T2205 line 22 ($3,000.00) + Partner’s T2205 line 21 ($250.00)',
    basis: [source('t4rifSlips[2].box16'), row('22'), source('spousalPlan.line21'), confirmed, scope, ...age] });
  expect(result.lines).toContainEqual({ ref: t1('12900'), label: 'Registered retirement savings plan (RRSP) income (from all T4RSP slips)',
    value: { kind: 'money', amount: 35000 }, working: '$50.00 + $100.00 + Partner’s T2205 line 10 ($200.00)',
    basis: [source('t4rspSlips[0].box16'), source('t4rspSlips[2].box22'), source('spousalPlan.line10'), confirmed, scope] });
});

test('T2205 page 2 example uses only the 2023 part of the previous withdrawal on line 7', () => {
  // 2024 used 3,000 from 2022, then 2,000 from 2023. 8,000 - 2,000 > 4,000.
  const history = { ...prior, available2021: zero, attributed2023: zero };
  const { result } = estimate({ t4rspSlips: [rsp('4000.00')], spousalPlan: plan(paid(zero, { contributions2023: '8000.00', prior: history })) });
  expect(result.lines.filter(l => l.ref.form === 'T2205').map(l => [l.ref.line, l.value])).toEqual(
    [['1', 400000], ['3', 400000], ['5', 400000], ['6', 800000], ['7', 200000], ['8', 600000], ['9', 400000], ['10', 400000], ['11', 0]]
      .map(([line, amount]) => [line, { kind: 'money', amount }]));
  expect(result.lines.some(l => l.ref.line === '12900')).toBe(false);
  expect(moneyAt(result, t1('15000'))).toBe(0);
});

test('T691 refuses even one cent of minimum tax with a shared RRSP and RRIF', () => {
  // Before 65: $600 employer pension, $400 RRSP fully attributed and $400 RRIF
  // retained. Add half the gain rounded up. T1 20,081.25 + 26% above 114,750
  // less 14.5% of (16,129 + 600). T691 20.5% of (full gain + 1,000 - 177,882)
  // less half of 2,425.71. At .85 both give 32,374.51, at .86 T691 adds a cent.
  const sample = (box18: string) => ({ birthYear: 1961, t4aSlips: [{ box016: '600.00', hasOtherBoxes: false }],
    t4rspSlips: [rsp('400.00')], t4rifSlips: [rif('400.00', '200.00', { box28: '40.00' })],
    spousalPlan: plan(paid('400.00')), t5Slips: [{ box18, hasOtherBoxesOrCodes: false }] });
  const draft = createDraft(2025);
  draft.lines.push(...estimate(sample('340722.85')).result.lines);
  const check = checkMinimumTax(draft, files.federal, false);
  expect(check.part1).toMatchObject({ 1: 17136143, 98: 121286, 103: 3237451 });
  expect(check.part2).toMatchObject({ 1: 3480022, 2: 242571 });
  expect(check.part3[15]).toBe(3237451);
  expect(check.part5[11]).toBe(0);
  expect(run(sample('340722.86'))).toEqual({ status: 'unsupported', reasons: [{
    code: 'MINIMUM_TAX_OWED', field: 'input', cra: 'Form T691; T1 line 41700',
    message: 'You owe alternative minimum tax (Form T691). BrightTax cannot calculate it yet, so no amount is shown.',
  }] });
});

const paidLabel = "Enter the total amount that your spouse or common-law partner contributed to your RRSPs and SPP in the year you indicated above and the two preceding years.";
const priorLabel = (id: number) => `Enter the part of the amount from line ${id} that your spouse or common-law partner contributed to your RRSPs and SPP in the two preceding years and included in their income for one of those two preceding years.`;
const label17 = paidLabel + ' If you filled in Part 1 above, enter the amount from line 6.';
const label18 = priorLabel(17) + ' If you filled in Part 1 above, add the amounts from line 7 and line 10 and enter the result.';
const earlier = ['available2021', 'available2022', 'attributed2023', 'attributed2024'].map(key => source('spousalPlan.received.prior.' + key));
const amounts = ['2023', '2024', '2025'].map(year => source('spousalPlan.received.contributions' + year));
const noPrior = source('spousalPlan.received.prior');
const calculation = 'Oldest first. After using 2021 and 2022 contributions for 2023: $0.00. After using the remaining 2022 contributions for 2024: $3,000.00. Add both amounts';
const printed = (id: string, amount: number, label: string, working: string, ...basis: object[]) =>
  ({ ref: form(id), label, value: { kind: 'money', amount }, working, basis });
const rows = (fields: Fields) => estimate(fields).result.lines.filter(l => l.ref.form === 'T2205');

test('printed T2205 labels, amounts, workings, sources and omissions for the two-part example', () => {
  // Page 1: no lines 2, 4, 12 or 14. Page 2: only 3,000 of earlier income uses
  // contributions still within the window, then line 18 uses 3,000 + 4,000.
  expect(rows(both)).toEqual([
    printed('1', 400000, "Add the amounts from boxes 20, 22 and 26 of all your T4RSP slips and part of the amount from box 18 of your T4A slips that relate to SPP amount you received from spousal or common-law partner's RRSPs or SPP for the year you indicated above. Enter the total.",
      'Spousal slips, box 22: $3,000.00 + $1,000.00', source('t4rspSlips[0].box22'), source('t4rspSlips[0].spousal'),
      source('t4rspSlips[1].box22'), source('t4rspSlips[1].spousal'), scope, confirmed),
    printed('3', 400000, 'Line 1 plus line 2', 'Line 1. No taxable FHSA transfer', row('1'), scope),
    printed('5', 400000, 'Line 3 minus line 4', 'Line 3. No direct transfer or qualifying annuity purchase', row('3'), scope),
    printed('6', 1100000, paidLabel, '$8,000.00 + $1,000.00 + $2,000.00', ...amounts),
    printed('7', 300000, priorLabel(6), calculation, ...earlier),
    printed('8', 800000, 'Line 6 minus line 7', '$11,000.00 minus $3,000.00', row('6'), row('7')),
    printed('9', 400000, 'Enter the amount from line 3.', 'Line 3', row('3')),
    printed('10', 400000, 'Enter the amount from line 5 or line 8, whichever is less. If part of this amount relates to withdrawals from an RRSP (including transfers from an RRSP that are considered to be taxable withdrawals), your spouse or common-law partner must report it on line 12900 of their income tax and benefit return for the year you indicated above. If part of this amount relates to withdrawals from an SPP, your spouse or common-law partner must report it on line 11500 of their income tax and benefit return if they are 65 or older at the end of the year, or on line 13000 otherwise, for the year you indicated above.',
      'Lesser of $4,000.00 and $8,000.00', row('5'), row('8')),
    printed('11', 0, 'Line 9 minus line 10. If part of this amount relates to withdrawals from an RRSP (including transfers from an RRSP that are considered to be taxable withdrawals), you must report it on line 12900 of your own income tax and benefit return for the year you indicated above. If part of this amount relates to withdrawals from an SPP, you must report it on line 11500 of your own income tax and benefit return if you are 65 or older at the end of the year, or on line 13000 otherwise, for the year you indicated above.',
      '$4,000.00 minus $4,000.00', row('9'), row('10')),
    printed('13', 500000, "Enter the total amounts from box 24 of the T4RIF slips you received from spousal or common-law partner's RRIFs in the year you indicated above.",
      'Spousal slips, box 24: $5,000.00', source('t4rifSlips[0].box24'), source('t4rifSlips[0].spousal'), scope, confirmed),
    printed('15', 500000, 'Line 13 minus line 14', 'Line 13. No direct transfer or qualifying annuity purchase', row('13'), scope),
    printed('16', 500000, 'Line 12 plus line 15', 'Line 15. No deregistered RRIF', row('15'), source('questions.rrifExceptions')),
    printed('17', 1100000, label17, 'Line 6', row('6')),
    printed('18', 700000, label18, '$3,000.00 + $4,000.00', row('7'), row('10')),
    printed('19', 400000, 'Line 17 minus line 18', '$11,000.00 minus $7,000.00', row('17'), row('18')),
    printed('20', 700000, "Add the amounts from boxes 16 and 20 of all T4RIF slips you received from spousal or common-law partner's RRIFs in the year you indicated above and enter the total.",
      'Spousal slips, box 16: $6,500.00 + $500.00', source('t4rifSlips[0].box16'), source('t4rifSlips[0].spousal'),
      source('t4rifSlips[1].box16'), source('t4rifSlips[1].spousal'), scope, confirmed),
    printed('21', 400000, 'Enter the amount from line 16 or line 19, whichever is less. If your spouse or common-law partner was 65 or older at the end of the year you indicated above, they must report this amount on line 11500 of their income tax and benefit return for that year. Otherwise, your spouse or common-law partner reports it on line 13000.',
      'Lesser of $5,000.00 and $4,000.00', row('16'), row('19')),
    printed('22', 300000, 'Line 20 minus line 21. If you were 65 or older at the end of the year you indicated above, report this amount on line 11500 of your own income tax and benefit return for that year. Otherwise, report it on line 13000.',
      '$7,000.00 minus $4,000.00', row('20'), row('21')),
  ]);
});

test('Part 2 alone takes the three years and prior use directly, or leaves 18 blank', () => {
  const t4rifSlips = [rif('9000.00', '8000.00')];
  const withPrior = rows({ t4rifSlips, spousalPlan: plan(received) });
  expect(withPrior.map(r => r.ref.line)).toEqual(['13', '15', '16', '17', '18', '19', '20', '21', '22']);
  expect(withPrior[3]).toEqual(printed('17', 1100000, label17, '$8,000.00 + $1,000.00 + $2,000.00', ...amounts));
  expect(withPrior[4]).toEqual(printed('18', 300000, label18, calculation, ...earlier));
  const noHistory = { t4rifSlips, spousalPlan: plan(paid('4000.00')) };
  const alone = rows(noHistory);
  expect(alone.map(r => r.ref.line)).toEqual(['13', '15', '16', '17', '19', '20', '21', '22']);
  expect(alone[4]).toEqual(printed('19', 400000, 'Line 17 minus line 18', '$4,000.00 minus $0.00', row('17'), noPrior));
  const mixed = rows({ ...noHistory, t4rspSlips: [rsp('500.00')] });
  expect(mixed.some(l => l.ref.line === '7')).toBe(false);
  expect(mixed).toContainEqual(printed('8', 400000, 'Line 6 minus line 7', '$4,000.00 minus $0.00', row('6'), noPrior));
  expect(mixed).toContainEqual(printed('18', 50000, label18, '$0.00 + $500.00', noPrior, row('10')));
});

test('age 64, both copied shares and both retained shares, no pension credit', () => {
  // 500 - 200 = 300. No contribution left for RRIF. Add 25 and 50 from the partner.
  const { result } = estimate({ birthYear: 1961, maritalStatus: 'commonLaw', t4rspSlips: [rsp('500.00')],
    t4rifSlips: [rif('100.00', '80.00')], spousalPlan: plan(paid('200.00'), { line10: '25.00', line21: '50.00' }) });
  expect(result.lines).toContainEqual({ ref: t1('12900'), label: 'Registered retirement savings plan (RRSP) income (from all T4RSP slips)',
    value: { kind: 'money', amount: 32500 }, working: 'T2205 line 11 ($300.00) + Partner’s T2205 line 10 ($25.00)',
    basis: [row('11'), source('spousalPlan.line10'), confirmed, scope] });
  expect(result.lines).toContainEqual({ ref: t1('13000'), label: 'Other income (specify):',
    value: { kind: 'money', amount: 15000 }, working: 'T2205 line 22 ($100.00) + Partner’s T2205 line 21 ($50.00)',
    basis: [row('22'), source('spousalPlan.line21'), confirmed, scope, ...age] });
  expect(result.lines.filter(l => ['11500', '31400', '58360'].includes(l.ref.line))).toEqual([]);
  expect(moneyAt(result, t1('23600'))).toBe(47500);
});

test.each([
  ['0.01', 1, 9999, 0, 30000], ['99.99', 9999, 1, 0, 30000],
  ['100.00', 10000, 0, 0, 30000], ['100.01', 10000, 0, 1, 29999],
  ['299.99', 10000, 0, 19999, 10001], ['300.00', 10000, 0, 20000, 10000], ['300.01', 10000, 0, 20000, 10000],
] as const)('the first $100 goes to the RRSP, next $200 to the RRIF, never the $100 minimum (%s)', (amount, ten, eleven, moved, own) => {
  const { result } = estimate({ spousalPlan: plan(paid(amount)), t4rspSlips: [rsp('100.00')], t4rifSlips: [rif('300.00', '200.00')] });
  expect(['10', '11', '21', '22'].map(id => moneyAt(result, form(id)))).toEqual([ten, eleven, moved, own]);
  expect(moneyAt(result, t1('15000'))).toBe(eleven + own);
  expect(moneyAt(result, t1('31400'))).toBe(own);
});

test.each([
  // 2021 and 2022 have $1 and $2. An unused 2021 balance expires after 2023.
  ['0.50', '2.01', 1], ['1.00', '2.00', 0], ['1.01', '2.00', 1],
  ['3.00', '0.01', 1], ['3.01', '0.01', 2], ['4.00', '1.00', 200],
] as const)('earlier years %s and %s use eligible balances only', (attributed2023, attributed2024, used) => {
  const history = { available2021: '1.00', available2022: '2.00', attributed2023, attributed2024 };
  const entry = paid(zero, { contributions2023: '1.00', contributions2024: '1.00', prior: history });
  const { result } = estimate({ t4rifSlips: [rif('2.00', '2.00')], spousalPlan: plan(entry) });
  expect(moneyAt(result, form('18'))).toBe(used);
  expect(moneyAt(result, form('21'))).toBe(200 - used);
  expect(moneyAt(result, form('22'))).toBe(used);
  expect(result.lines.some(l => l.ref.line === '11500')).toBe(used > 0);
});

test.each(['separated', 'divorced', 'widowed', 'single'])('no current partner (%s) uses the whole slips without T2205', maritalStatus => {
  const fields = { maritalStatus, partner: null };
  const slips = (spousal: boolean) => ({ t4rspSlips: [rsp('45.00', { spousal })], t4rifSlips: [rif('55.00', '25.00', { spousal })] });
  expect(estimate({ ...fields, ...slips(true) })).toEqual(estimate({ ...fields, ...slips(false) }));
});

test('a withdrawal from a plan funded only by a former partner stays with the slip holder', () => {
  // Only the former partner paid into this plan. The current partner paid
  // $5,000 into a different plan in 2024. No withdrawal there means no T2205.
  const former = rsp('6000.00', { spousal: false });
  const { result } = estimate({ t4rspSlips: [former] });
  expect(moneyAt(result, t1('12900'))).toBe(600000);
  expect(result.lines.some(l => l.ref.form === 'T2205')).toBe(false);

  // With a $100 withdrawal from the other plan, only that $100 reaches
  // T2205 line 1. Line 10 takes the lesser of $100 and $5,000.
  const bothPlans = estimate({ t4rspSlips: [former, rsp('100.00')],
    spousalPlan: plan(paid(zero, { contributions2024: '5000.00' })) });
  expect(moneyAt(bothPlans.result, form('1'))).toBe(10000);
  expect(moneyAt(bothPlans.result, form('10'))).toBe(10000);
  expect(moneyAt(bothPlans.result, t1('12900'))).toBe(600000);
});

test('blank and zero forms, zero contributions, minimum, regular annuity and registered plan withdrawals', () => {
  const empty = plan(paid(zero), { meetsConditions: false });
  expect(estimate({ spousalPlan: empty, t4rspSlips: [rsp(zero, { meetsConditions: false })], t4rifSlips: [rif(null, null)] })).toEqual(estimate({}));
  const slips = { t4rspSlips: [rsp('350.00')], t4rifSlips: [rif('100.00', '50.00')] };
  const unchanged = estimate({ ...slips, spousalPlan: empty });
  expect(moneyAt(unchanged.result, t1('15000'))).toBe(45000);
  expect(unchanged.result.lines.some(l => l.ref.form === 'T2205')).toBe(false);
  expect(unchanged.checklist.some(l => l.code.startsWith('SPOUSAL_PLAN'))).toBe(false);
  // Annuity 200 + minimum 100. Boxes 25 and 27 go only to Schedule 7.
  const exempt = estimate({ t4rspSlips: [rsp(null, { box16: '200.00', box25: '10.00', box27: '20.00' })],
    t4rifSlips: [rif('100.00', zero)] });
  expect(moneyAt(exempt.result, t1('15000'))).toBe(30000);
  expect(moneyAt(exempt.result, credit)).toBe(30000);
  expect(exempt.result.lines.some(l => l.ref.form === 'T2205')).toBe(false);
  expect(moneyAt(estimate({ t4rspSlips: [rsp(null, { spousal: false, box26: '15.00' })] }).result, t1('12900'))).toBe(1500);
});

test('both returns, the slip holder keeps all withholding and the contributor receives none', () => {
  // $55,000 - $30,000 = $25,000. T1 p5–6: 14.5% of each income less
  // $2,338.71. SK428: 10.5% of each less $2,046.56. Round credits separately.
  const holder = estimate({ birthYear: 1961, partner: { ...partner, netIncome: '30000.00' },
    t4rspSlips: [rsp('55000.00', { box30: '5000.00' })], spousalPlan: plan(paid('30000.00')) });
  expect(moneyAt(holder.result, t1('23600'))).toBe(2500000);
  expect(holder.outcome).toEqual({ kind: 'refund', amount: 313527 });
  const contributor = estimate({ birthYear: 1961, partner: { ...partner, netIncome: '25000.00' },
    spousalPlan: plan(null, { line10: '30000.00' }) });
  expect(moneyAt(contributor.result, t1('23600'))).toBe(3000000);
  expect(contributor.result.lines.some(l => l.ref.form === 'T2205' || l.ref.line === '43700')).toBe(false);
  expect(contributor.outcome).toEqual({ kind: 'balanceOwing', amount: 311473 });
  expect(contributor.result.lines.find(l => l.ref.line === '20800')?.working).toBe('No RRSP contributions were entered');
  expect(contributor.checklist.find(l => l.code === 'NO_RRSP')?.message).toBe('No RRSP contributions are entered. Add any contributions from March 4, 2025, to March 2, 2026, or unused contributions from earlier years.');
  for (const answer of [holder, contributor]) {
    expect(answer.checklist.filter(l => l.code.startsWith('SPOUSAL_PLAN'))).toEqual([
      { code: 'SPOUSAL_PLAN_INCOME_CHECK', field: 'partner.netIncome', cra: null,
        message: 'On each return, use the other person’s line 23600 after Form T2205 and any pension split. Check any credits you transfer using those updated returns.' },
      { code: 'SPOUSAL_PLAN_COPY', field: 'spousalPlan', cra: null,
        message: 'Both of you must keep a copy of Form T2205 if filing electronically. Attach a copy to each paper return.' +
          (answer === holder ? ' Your partner must report line 10 on line 12900, and line 21 on line 11500 if they were 65 or older at year-end or on line 13000 otherwise.' : '') },
      { code: 'SPOUSAL_PLAN_REFUND', field: 'spousalPlan', cra: null,
        message: 'If the contributor reports money they paid in and never deducted, check Form T746 for a possible deduction on line 23200. This estimate leaves it out.' },
    ]);
  }
});

test('Schedule 5 and Schedule 6 use net incomes after T2205 and leave the RRIF out of working income', () => {
  // $10,000 RRIF, $2,000 goes to this contributor. Schedule 5: 16,129 - 8,000.
  // SK428: 21,440 - 8,000. S6 row 15: 25,000 work + 2,000 + 8,000.
  // Basic CWB = 2,813 less 15% of (35,000 - 30,639) = 2,158.85.
  const { result } = estimate({ birthYear: 1961, partner: { ...partner, claimPartnerAmount: true, meetsConditions: true },
    spousalPlan: plan(null, { line21: '2000.00' }),
    otherEmploymentIncome: { tips: '25000.00', occasionalEarnings: zero, meetsConditions: true },
    canadaWorkersBenefit: { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true,
      partner: { isEligibleSpouse: true, workingIncome: zero, hasDisabilityTaxCredit: false, advancedBasic: zero } } });
  expect(moneyAt(result, t1('30300'))).toBe(812900);
  expect(moneyAt(result, { form: 'SK428', line: '58120' })).toBe(1344000);
  expect(moneyAt(result, { form: 'Schedule 6', line: '6' })).toBe(2500000);
  expect(moneyAt(result, { form: 'Schedule 6', line: '15' })).toBe(3500000);
  expect(moneyAt(result, t1('45300'))).toBe(215885);
});

test.each([['84454.03', 0], ['84454.04', 1]] as const)('D1 p2 OAS recovery with copied line 21 of %s', (line21, cents) => {
  // $9,000 + line 21 exceeds $93,454 by 3 or 4 cents. 15% rounds to 0 or 1 cent.
  const { result } = estimate({ birthYear: 1953, spousalPlan: plan(null, { line21 }),
    t4aOas: { box18: '9000.00', box20: null, box21: null, box22: null } });
  expect(moneyAt(result, t1('23500'))).toBe(cents);
  expect(moneyAt(result, t1('23600'))).toBe(9345403);
});

const giving = { role: 'transferring', monthsTogether: 12, splitAmount: '500.00', meetsConditions: true };
test('at 64 a pension split leaves all tax withheld on a shared RRIF with the slip holder', () => {
  // T2205 moves the lesser of $8,000 and $3,000. The remaining $9,000
  // goes on 13000. Only the $30,000 pension reaches T1032 line 17.
  // Line 36 transfers $3,000 × $5,000 / $30,000 = $500 of tax.
  // T1 line 43700 keeps $3,000 + $800 − $500 = $3,300.
  const { result } = estimate({ birthYear: 1961, pensionSplit: { ...giving, splitAmount: '5000.00' },
    t4aSlips: [{ box016: '30000.00', box022: '3000.00', hasOtherBoxes: false }],
    t4rifSlips: [rif('12000.00', '8000.00', { box28: '800.00' })],
    spousalPlan: plan(paid(zero, { contributions2024: '3000.00' })) });
  expect(moneyAt(result, form('21'))).toBe(300000);
  expect(moneyAt(result, form('22'))).toBe(900000);
  expect(moneyAt(result, t1('13000'))).toBe(900000);
  expect(moneyAt(result, t1('11500'))).toBe(3000000);
  expect(['17', '35', '36'].map(line => moneyAt(result, { form: 'T1032', line }))).toEqual([3000000, 300000, 50000]);
  expect(moneyAt(result, t1('43700'))).toBe(330000);
});

test('T1032 starts with the retained or copied share and includes only the tax on eligible slips', () => {
  // Eligible $1,000 each time. T1032 gives half. Receiving another $200
  // instead adds it to the holder’s pension and adds $20 to their withholding.
  const slips = { t4rifSlips: [rif('1400.00', '400.00')], spousalPlan: plan(paid('400.00')) };
  for (const entry of [slips, { spousalPlan: plan(null, { line21: '1000.00' }) }]) {
    const { result } = estimate({ ...entry, pensionSplit: giving });
    expect(['1', '17', '21', '35', '36'].map(line => moneyAt(result, { form: 'T1032', line }))).toEqual([100000, 100000, 50000, 0, 0]);
    expect(result.lines).toContainEqual({ ref: { form: 'T1032', line: '35' }, value: { kind: 'money', amount: 0 },
      label: "Enter the total tax deducted from the transferring spouse's or common-law partner's pension income entered on line 17.",
      working: entry === slips ? 'Round once per slip, then add. No tax deducted on this spousal RRIF slip'
        : 'Round once per slip, then add. No tax comes from your partner’s T2205 line 21',
      basis: [{ kind: 'line', ref: { form: 'T1032', line: '17' } }, source(entry === slips ? 't4rifSlips[0].box28' : 'spousalPlan.line21')] });
    expect(moneyAt(result, t1('31400'))).toBe(50000);
    expect(moneyAt(result, t1('23600'))).toBe(50000);
  }
  const withheld = { ...slips, t4rifSlips: [rif('1400.00', '400.00', { box28: '40.00' })] };
  expect(run({ ...withheld, pensionSplit: giving })).toEqual({ status: 'unsupported', reasons: [{
    code: 'SPOUSAL_RRIF_SPLIT', field: 'pensionSplit', cra: 'Form T1032, line 35',
    message: 'Part of your RRIF income goes to your partner on Form T2205. Form T1032 does not say how to divide the tax deducted on that slip for pension splitting. Check with the CRA.',
  }] });
  const { result } = estimate({ ...withheld, pensionSplit: { role: 'receiving', splitAmount: '200.00',
    pensionAmountFromSplit: '200.00', taxDeducted: '20.00', meetsConditions: true } });
  expect(moneyAt(result, t1('31400'))).toBe(120000);
  expect(moneyAt(result, t1('43700'))).toBe(6000);
  // A minimum-only slip has no income moved. Line 35 takes all $40 from it.
  const separate = estimate({ ...slips, t4rifSlips: [...slips.t4rifSlips, rif('100.00', null, { box28: '40.00' })], pensionSplit: giving });
  expect(moneyAt(separate.result, { form: 'T1032', line: '35' })).toBe(4000);
  expect(estimate({ ...withheld, pensionSplit: { ...giving, splitAmount: zero, meetsConditions: false } })).toEqual(estimate(withheld));
});

const secret = 'private-amount';
const max = '90071992547409.91';
const active = { t4rspSlips: [rsp('876.54')], spousalPlan: plan(received) };
const badHistory = (changes: Fields) => plan(paid(zero, { prior: { ...prior, ...changes } }));
test.each<[string, Fields]>([
  ['spousalPlan', { spousalPlan: undefined }], ['spousalPlan', { spousalPlan: [] }],
  ['spousalPlan', { spousalPlan: plan(null, { [secret]: secret }) }],
  ['spousalPlan.meetsConditions', { spousalPlan: plan(null, { meetsConditions: secret }) }],
  ['spousalPlan.received', { ...active, spousalPlan: null }],
  ['spousalPlan.received', { t4rifSlips: [rif('1.00', '0.01')], spousalPlan: plan(null) }],
  ['spousalPlan.received', { spousalPlan: plan(received) }],
  ['spousalPlan.received', { ...active, maritalStatus: 'single', partner: null }],
  ['spousalPlan', { maritalStatus: 'divorced', partner: null, spousalPlan: plan(null, { line21: '1.00' }) }],
  ['spousalPlan.received', { spousalPlan: plan(null, { received: secret }) }],
  ['spousalPlan.received.prior', { ...active, spousalPlan: plan(paid(zero, { prior: undefined })) }],
  ['spousalPlan.received.prior', { ...active, spousalPlan: badHistory({ [secret]: secret }) }],
  // 2023 cannot use 2024 contributions. 2024 cannot use any 2021 or 2025 balance.
  ['spousalPlan.received.prior.attributed2023', { ...active, spousalPlan: plan(paid(zero, { contributions2024: '1.00',
    prior: { ...prior, attributed2023: '4000.01', attributed2024: zero } })) }],
  ['spousalPlan.received.prior.attributed2024', { ...active, spousalPlan: plan(paid('1.00', {
    prior: { ...prior, attributed2023: zero, attributed2024: '3000.01' } })) }],
  ['spousalPlan.received.prior.attributed2024', { ...active, spousalPlan: badHistory({ attributed2024: '2000.01' }) }],
  ['t4rifSlips[0].box24', { t4rifSlips: [rif('1.00', '1.01')] }],
  ['t4rifSlips[0].box24', { t4rifSlips: [rif(null, '0.01')] }],
  ['t4rifSlips[0].box24', { t4rifSlips: [{ spousal: true, box16: '1.00', box22: null, box28: null }] }],
  ['t4rifSlips[0].box24', { t4rifSlips: [rif('1.00', '-0.01')] }],
  ['t4rifSlips[0].spousal', { t4rifSlips: [rif(null, null, { spousal: secret })] }],
  ['t4rspSlips[0].spousal', { t4rspSlips: [rsp(null, { spousal: secret })] }],
  ['t4rspSlips[0].box36', { t4rspSlips: [rsp(null, { box36: secret })] }],
  ['t4rifSlips[0].box32', { t4rifSlips: [rif(null, null, { box32: secret })] }],
  // Exactly one cent beyond safe cents at rows 1, 6, 13, 20 and T1 totals.
  ['spousalPlan.received.contributions2025', { ...active, spousalPlan: plan(paid('0.01', { contributions2023: max })) }],
  ['t4rspSlips[1].box22', { ...active, t4rspSlips: [rsp(max), rsp('0.01')] }],
  ['t4rifSlips[1].box24', { ...active, t4rifSlips: [rif(max, max), rif('0.01', '0.01')] }],
  ['t4rifSlips[1].box16', { ...active, t4rifSlips: [rif(max, '0.01'), rif('0.01', null)] }],
  ['spousalPlan.line10', { t4rspSlips: [rsp(max, { spousal: false })], spousalPlan: plan(null, { line10: '0.01' }) }],
  ['spousalPlan.line21', { t4rifSlips: [rif(max, null)], spousalPlan: plan(null, { line21: '0.01' }) }],
  ['spousalPlan.line10', { spousalPlan: plan(null, { line21: max, line10: '0.01' }) }],
])('invalid %s gives a field error and no typed data', (field, fields) => {
  const answer = run(fields);
  expect(answer).toEqual({ status: 'invalid', problems: expect.arrayContaining([expect.objectContaining({ field })]) });
  for (const value of [secret, '876.54', max]) expect(JSON.stringify(answer)).not.toContain(value);
});

test.each([undefined, null, '0.001', 100, '-0.01', secret])('every required money field rejects %s', value => {
  function invalid(spousalPlan: Fields, field: string) {
    const answer = run({ ...active, spousalPlan });
    expect(answer).toEqual({ status: 'invalid', problems: [expect.objectContaining({ field: 'spousalPlan.' + field })] });
    expect(JSON.stringify(answer)).not.toContain(secret);
  }
  for (const key of ['line10', 'line21']) invalid(plan(received, { [key]: value }), key);
  for (const key of ['contributions2023', 'contributions2024', 'contributions2025']) {
    invalid(plan({ ...received, [key]: value }), 'received.' + key);
  }
  for (const key of ['available2021', 'available2022', 'attributed2023', 'attributed2024']) {
    invalid(badHistory({ [key]: value }), 'received.prior.' + key);
  }
});

test.each<[string, Fields]>([
  ['SPOUSAL_PLAN_CONDITIONS', { ...active, spousalPlan: plan(received, { meetsConditions: false }) }],
  ['SPOUSAL_PLAN_CONDITIONS', { spousalPlan: plan(null, { line21: '876.54', meetsConditions: false }) }],
  ['SPOUSAL_RRSP_DEREGISTERED', { t4rspSlips: [rsp(null, { box26: '876.54' })] }],
  ['T4RSP_OTHER_AMOUNTS', { t4rspSlips: [rsp(null, { hasOtherAmounts: true })] }],
  ['PARTNER_STATUS_CHANGED', { statusChangedIn2025: true, partner: null, maritalStatus: 'widowed', t4rspSlips: [rsp('876.54')] }],
  ['SPOUSAL_PLAN_INCOME', { ...active, questions: { ...questions, spousalPlanIncome: true } }],
  ['PARTNER_NON_RESIDENT', { ...active, questions: { ...questions, partnerNonResident: true } }],
  ['RRIF_EXCEPTIONS', { ...both, questions: { ...questions, rrifExceptions: true } }],
])('%s stops without any estimate or private amount', (code, fields) => {
  const answer = run(fields);
  expect(answer).toEqual({ status: 'unsupported', reasons: [expect.objectContaining({ code })] });
  expect(JSON.stringify(answer)).not.toContain('876.54');
});

test('a fully attributed slip is excluded before checking the income total', () => {
  // Only the copied cent belongs in income. Old balances need no combined sum.
  const result = estimate({ t4rspSlips: [rsp(max)], spousalPlan: plan(paid(max, {
    prior: { available2021: max, available2022: max, attributed2023: max, attributed2024: max },
  }), { line10: '0.01' }) }).result;
  expect(moneyAt(result, form('7'))).toBe(0);
  expect(moneyAt(result, t1('15000'))).toBe(1);
});

test('questions follow the slip flags, calendar years and both roles on T2205 pages 1 and 2', () => {
  expect(SPOUSAL_PLAN_QUESTIONS).toEqual({
    spousal: `Is this a spousal or common-law partner plan? Check each slip, even if you no longer have a partner.
- If you have a current partner, answer yes only if they paid into this plan or money was moved here from a plan they paid into. If only a former partner paid in, answer no even if the boxes below say yes.
- Otherwise, on a T4RSP, answer yes if box 24 says yes or box 36 is filled in.
- Otherwise, on a T4RIF, answer yes if box 26 says yes or box 32 is filled in.
- Never enter a SIN or account number. If unsure, check with the issuer before continuing.`,
    box24: 'For a spousal T4RIF, enter box 24 or leave it blank if empty. It shows the amount above the minimum. Enter all of box 16 as printed. It already includes box 24. If unsure, ask the issuer.',
    received: `If you have no current spouse or common-law partner, skip these contribution questions.
Do you have an amount above zero in box 22 of a spousal T4RSP or box 24 of a spousal T4RIF?
- If no, skip this step. Regular RRSP annuity payments, HBP and LLP withdrawals and the RRIF minimum do not count here.
- If yes, enter what your current partner paid into all your RRSPs for each calendar year from 2023 to 2025.
- Include contributions made after the withdrawal. Use the year paid, even if the deduction was for another year.
- Leave out your own contributions and those of a former partner.
- Enter 0.00 for each year with none. If unsure, check the receipts with your partner.`,
    prior: `If all three contributions are zero, skip this step. Otherwise, did your current partner report any of your withdrawals as their income for 2023 or 2024? If no, skip this step.
- How much of their 2021 and 2022 contributions to your plans was left at the start of 2023? Enter each year separately. Subtract amounts already counted as their income, oldest contributions first.
- How much of your withdrawals did they report for 2023 and for 2024? Include both RRSP and RRIF amounts. Enter each year separately.
- If you lost an earlier Form T2205, your partner’s 2023 and 2024 returns include the amounts they reported.
- Enter 0.00 for zero. If unsure, check the earlier Forms T2205 and receipts with your partner before continuing.`,
    copied: `Did your current partner take money out of a spousal plan in 2025? Check even if you got no slip. Skip this step if you have no current partner.
- If you paid into any of their RRSPs in 2023, 2024 or 2025, check whether they need Form T2205. Regular RRSP annuity payments and the RRIF minimum alone do not need it.
- Copy lines 10 and 21 from their 2025 Form T2205. Enter 0.00 for a blank line or if there is no form. If unsure, check the form together first.
- Enter only your own slips. Leave their tax deducted on their return. You can also have withdrawals of your own.`,
    meetsConditions: `Can you confirm both points for each Form T2205 you need? Answer no if unsure. Skip this check if neither of you needs the form.
- We checked who paid into each plan and when. For any earlier withdrawals, we used the oldest eligible contributions first.
- I used my partner’s net income from line 23600 after both of us reported our shares and after any pension split.`,
  });
});

test.each([
  ['999.99', 99999, 99999], ['1000.00', 100000, 100000], ['1000.01', 100001, 100000],
  ['1999.99', 199999, 100000], ['2000.00', 200000, 100000], ['2000.01', 200000, 100000],
] as const)('copied RRIF of %s uses both credit caps at 65', (line21, federal, provincial) => {
  // D1 p5 line 8 includes only 11500 here. SK428 row 33 caps the result again.
  const { result } = estimate({ spousalPlan: plan(null, { line10: '100.00', line21 }) });
  expect(moneyAt(result, t1('31400'))).toBe(federal);
  expect(moneyAt(result, { form: 'SK428', line: '58360' })).toBe(provincial);
});

test('no RRIF share moves if the RRSP used all contributions, so tax on the RRIF can be split', () => {
  // $1,400 RRIF with $40 withheld and no attribution. Maximum split $700.
  const entry = { t4rspSlips: [rsp('400.00')], spousalPlan: plan(paid('400.00')),
    t4rifSlips: [rif('1400.00', '400.00', { box28: '40.00' })] };
  const { result } = estimate({ ...entry, pensionSplit: { ...giving, splitAmount: '700.00' } });
  expect(moneyAt(result, t1('43700'))).toBe(2000);
  expect(run({ ...entry, pensionSplit: { ...giving, splitAmount: '700.01' } })).toMatchObject({
    status: 'invalid', problems: [{ field: 'pensionSplit.splitAmount' }],
  });
});
