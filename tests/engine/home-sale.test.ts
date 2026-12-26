// Invented shares in Canadian dollars. Schedule 3 and T2091(IND) E (25).
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { createDraft } from '../../engine/draft';
import { checkMinimumTax } from '../../engine/federal/minimum-tax';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { parseDollars as dollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';
import { calculateReturn } from '../../engine/return';

const files = { federal: parseRateFile(federal), saskatchewan: parseRateFile(saskatchewan) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false]));
const base = { ...NO_ENTRIES, taxYear: 2025, birthYear: 1970, birthMonth: 6, maritalStatus: 'single',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions };
const run = (homeSales: unknown, changes = {}) => calculateReturn({ ...base, homeSales, ...changes }, files);
function estimate(sales: unknown[], changes = {}) {
  const answer = run(sales, changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const rows = answer.result.lines;
  const row = (line: string, form = 'Schedule 3', part?: string) =>
    rows.find(r => r.ref.form === form && r.ref.line === line && r.ref.part === part);
  return { ...answer, rows, row };
}
const z = '0.00';
const costs = { adjustedCostBase: '100000.00', outlaysAndExpenses: '5000.00' };
const full = { type: 'home', yearAcquired: 2021, proceeds: '255000.00', meetsConditions: true,
  designatedYears: [2021, 2022, 2023, 2024, 2025], designationConfirmed: true };
const partial = { ...full, ...costs, designatedYears: [2021, 2024] };
const land = { type: 'investmentLand', yearAcquired: 2001, proceeds: '90000.00', ...costs, meetsConditions: true };
const personal = { ...land, type: 'personalLand' };
const money = (s: string) => ({ kind: 'money', amount: dollars(s) });
const count = (n: number) => ({ kind: 'count', count: n });
const input = (key: string, index = 0) => ({ kind: 'input', name: `homeSales[${index}].${key}` });
const rate = (id: string) => ({ kind: 'rate', jurisdiction: 'federal', year: 2025, id });
const s3 = (line: string) => ({ form: 'Schedule 3', line });
const t = (line: string) => ({ form: 'T2091(IND)', part: 'Property 1', line });
const ref = (line: string) => ({ kind: 'line', ref: t(line) });
const from = (line: string) => ({ kind: 'line', ref: s3(line) });
const row = (ref: object, label: string, n: string | number, working: string, ...basis: unknown[]) =>
  ({ ref, label, value: typeof n === 'string' ? money(n) : count(n), working, basis });
const held = 'Did you dispose of a housing unit, or a right to acquire a housing unit, located in Canada (including a rental property) that was not considered inventory and was owned for less than 365 consecutive days before the disposition?';
const designate = 'Tick the box that applies to your designation of the property described on Form T2091(IND) or Form T1255:';
const section1 = (n: number) => [
  row(t('9955'), 'Year of acquisition', 2021, 'Year you acquired the property', input('yearAcquired')),
  row(t('9954'), 'Proceeds of disposition', '255000.00', 'Your share of the sale price', input('proceeds')),
  row(t('1'), 'After 1981', n, 'Count the years you designated after 1981', input('designatedYears'), input('designationConfirmed')),
  row(t('9956'), 'Total number of years designated (line 1 plus line 2)', n, 'Line 1. Line 2 is blank', ref('1')),
];

test.each([4, 5])('box 1 with %i of five years needs only Section 1 and reports no gain', n => {
  // Four years plus one covers all five. A fifth year cannot increase the exemption.
  const sale = { ...full, designatedYears: full.designatedYears.slice(0, n) };
  const a = estimate([sale]);
  expect(run([{ ...sale, ...costs }])).toEqual(run([sale]));
  expect(a.rows.filter(r => r.ref.form === 'T2091(IND)')).toEqual(section1(n));
  expect(a.row('17905')).toEqual(row(s3('17905'), held, 0, 'No. Each home was held for at least 365 consecutive days',
    input('type'), input('yearAcquired')));
  expect(a.row('17900')).toEqual(row(s3('17900'), designate, 1, 'One home for all years or all but one',
    input('yearAcquired'), input('designatedYears')));
  expect(a.row('11')).toEqual(row(s3('11'), 'Total gains or losses of qualified properties and other properties',
    z, 'The principal residence designation covers the entire gain', from('17900')));
  for (const line of ['17906', '13599', '13800', '15800']) expect(a.row(line)).toBeUndefined();
  for (const line of ['12', '14', '17', '19100', '19700', '22', '24', '19900']) expect(a.row(line)?.value).toEqual(money(z));
  expect(a.row('12700', 'T1')).toBeUndefined();
  expect(a.outcome).toEqual({ kind: 'zero' });
  expect(a.checklist.filter(i => i.field === 'homeSales')).toEqual([
    { field: 'homeSales', cra: null, code: 'REPORT_RESIDENCE',
      message: 'Report the sale on Schedule 3 even if the entire gain is exempt. Complete a separate Form T2091(IND) for each home you designate. Keep it if you file online. Sign it and attach it if you file on paper. If you missed or misstated a designation, ask the CRA about correcting it promptly. A late designation may carry a penalty.' },
    ...n === 4 ? [{ field: 'homeSales', cra: null, code: 'CHECK_RESIDENCE_YEARS',
      message: 'Check your choice of years before filing. Designating more eligible years may reduce a gain, but your family cannot use those years for another home. The extra year may already cover the whole gain.' }] : [],
  ]);
});

test('box 2, every printed calculation and source, with refund and balance', () => {
  // T2091: $150,000 gain x (2 + 1)/5 = $90,000 exempt. S3 $60,000 x 50% = $30,000.
  // T1 pp5–6: 4350 - round(16129 x .145) = 2011.29. SK428: 3150 - round(19491 x .105)
  // = 1103.44. T1 Step 6: 3114.73 owing or 4000 - 3114.73 = 885.27 refund.
  const a = estimate([partial]);
  expect(a.row('17900')).toEqual(row(s3('17900'), designate, 2, 'One home for fewer years', input('yearAcquired'), input('designatedYears')));
  expect(a.rows.filter(r => r.ref.form === 'T2091(IND)')).toEqual([
    ...section1(2),
    row(t('4'), 'Number of tax years for which the property is designated as a principal residence (from line 3 of page 2)', 2, 'Line 9956', ref('9956')),
    row(t('5'), 'After 1981', 5, '2025 minus 2021 plus 1', ref('9955')),
    row(t('7'), 'Total number of years owned (line 5 plus line 6)', 5, 'Line 5. Line 6 is blank', ref('5')),
    row(t('8'), 'Proceeds of disposition or deemed disposition', '255000.00', 'Line 9954', ref('9954')),
    row(t('9'), 'Outlays and expenses made or incurred related to the disposition', '5000.00', 'Your share of the selling costs', input('outlaysAndExpenses')),
    row(t('10'), 'Adjusted cost base at the time of disposition', '100000.00', 'Your share of the adjusted cost base', input('adjustedCostBase')),
    row(t('14'), 'Proceeds of disposition or deemed disposition (line 8)', '255000.00', 'Line 8', ref('8')),
    row(t('15'), 'Adjusted cost base at the time of disposition (line 10)', '100000.00', 'Line 10', ref('10')),
    row(t('16'), 'Outlays and expenses made or incurred (line 9)', '5000.00', 'Line 9', ref('9')),
    row(t('17'), 'Line 15 plus line 16', '105000.00', '$100,000.00 + $5,000.00', ref('15'), ref('16')),
    row(t('18'), 'Capital gain before principal residence exemption', '150000.00', '$255,000.00 minus $105,000.00. A personal loss counts as zero', ref('14'), ref('17')),
    row(t('19'), 'Amount from line 18', '150000.00', 'Line 18', ref('18')),
    row(t('20'), 'Line 4 plus 1 (see note on page 4)', 3, '2 plus 1', ref('4'), rate('residenceExtraYear')),
    row(t('21'), 'Multiply line 19 by line 20.', '450000.00', '$150,000.00 times 3', ref('19'), ref('20')),
    row(t('22'), 'Total number of years from line 7', 5, 'Line 7', ref('7')),
    row(t('23'), 'Divide line 21 by line 22.', '90000.00', '$450,000.00 divided by 5', ref('21'), ref('22')),
    row(t('24'), 'Net capital gain', '60000.00', '$150,000.00 minus $90,000.00, with a minimum of zero', ref('18'), ref('23')),
    row(t('54'), 'Total capital gain', '60000.00', 'Line 24. Part 2 does not apply', ref('24')),
  ]);
  expect(a.row('15800')).toEqual(row(s3('15800'), 'Total gain only', '60000.00', 'T2091(IND) Property 1 line 54: $60,000.00', ref('54')));
  for (const id of ['12700', '15000', '23400', '23600', '26000']) expect(a.row(id, 'T1')?.value).toEqual(money('30000.00'));
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: dollars('3114.73') });
  expect(estimate([partial], { taxInstalments: '4000.00' }).outcome).toEqual({ kind: 'refund', amount: dollars('885.27') });
});

test('a one-cent AMT obligation stops the return and an exact tie does not', () => {
  // T1: round(20081.25 + 26% x (170284.77 - 114750)) - 2338.71 = 32181.58.
  // T691: round(20.5% x (340569.53 - 177882)) - 1169.36 = 32181.58.
  // Another cent raises the minimum to 32181.59 without changing the taxable half.
  const sale = { ...personal, type: 'home', designatedYears: [], proceeds: '445569.53' };
  const draft = createDraft(2025);
  draft.lines.push(...estimate([sale]).rows);
  const check = checkMinimumTax(draft, files.federal, false);
  expect(check.part1).toMatchObject({ 1: 17028477, 15: 34056953, 20: 34056953, 21: 17028477, 22: 17028476,
    23: 17028476, 27: 34056953, 44: 34056953, 81: 34056953, 82: 34056953, 103: 3218158 });
  expect(check.part3[15]).toBe(3218158);
  expect(check.part5[11]).toBe(0);
  expect(run([{ ...sale, proceeds: '445569.54' }])).toEqual({ status: 'unsupported', reasons: [{
    code: 'MINIMUM_TAX_OWED', field: 'input', cra: 'Form T691; T1 line 41700',
    message: 'You owe alternative minimum tax (Form T691). BrightTax cannot calculate it yet, so no amount is shown.',
  }] });
});

test('a home gain changes Schedule 6 adjusted income but leaves working income alone', () => {
  // 50,000 x (1 - 3/5) x 50% adds 10,000. S6 rows 16–28: min(17,000 x 27%, 1633)
  // less (30,000 - 26,855) x 15% = 1,161.25 instead of 1,633.
  const job = {
    t4Slips: [{ box10: 'SK', box14: '20000.00', box16: null, box16A: null, box18: null, box20: null,
      box22: null, box24: z, box26: z, box28: { cppQpp: false, ei: false, ppip: false },
      box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false }],
    canadaWorkersBenefit: { claimBasic: true, claimDisabilitySupplement: false, meetsConditions: true,
      advancedBasic: z, advancedDisability: z },
  };
  expect(estimate([full], job).row('45300', 'T1')?.value).toEqual(money('1633.00'));
  const a = estimate([{ ...partial, proceeds: '155000.00' }], job);
  expect(a.row('5', 'Schedule 6')?.value).toEqual(money('20000.00'));
  expect(a.row('15', 'Schedule 6')?.value).toEqual(money('30000.00'));
  expect(a.row('45300', 'T1')?.value).toEqual(money('1161.25'));
});

test('investment land is signed, personal losses are nil, and 25300 only lowers taxable income', () => {
  // Line 5: -15,000 + 5,000. Line 9: 0 + 60,000. S3 sends 25,000 to 12700.
  // Deduct 2,000 unused net losses at 25300, leaving 23,000.
  const a = estimate([land, { ...land, proceeds: '110000.00' }, personal, partial], {
    netCapitalLosses: { available: '2000.00', claimed: '2000.00', meetsConditions: true },
  });
  expect(a.row('13599')).toEqual(row(s3('13599'), 'Total proceeds of disposition', '200000.00', '$90,000.00 + $110,000.00',
    input('type'), input('yearAcquired'), input('proceeds'), input('type', 1), input('yearAcquired', 1), input('proceeds', 1)));
  expect(a.row('13800')).toEqual(row(s3('13800'), 'Total gain or loss', '-10000.00',
    '$90,000.00 minus $100,000.00 minus $5,000.00 = -$15,000.00. $110,000.00 minus $100,000.00 minus $5,000.00 = $5,000.00',
    from('13599'), input('adjustedCostBase'), input('outlaysAndExpenses'), input('adjustedCostBase', 1), input('outlaysAndExpenses', 1)));
  expect(a.row('15800')).toEqual(row(s3('15800'), 'Total gain only', '60000.00',
    '$90,000.00 minus $100,000.00 minus $5,000.00 = $0.00 after the $1,000.00 minimum for proceeds and cost and excluding losses. T2091(IND) Property 4 line 54: $60,000.00',
    input('type', 2), input('yearAcquired', 2), input('proceeds', 2), input('adjustedCostBase', 2), input('outlaysAndExpenses', 2),
    { kind: 'line', ref: { ...t('54'), part: 'Property 4' } }, rate('personalUsePropertyFloor')));
  expect(a.row('23600', 'T1')?.value).toEqual(money('25000.00'));
  expect(a.row('26000', 'T1')?.value).toEqual(money('23000.00'));
  const loss = estimate([land]);
  expect(loss.row('19900')?.value).toEqual(money('-7500.00'));
  expect(loss.row('12700', 'T1')).toBeUndefined();
  expect(loss.checklist.some(i => i.code === 'NET_CAPITAL_LOSS')).toBe(true);
});
