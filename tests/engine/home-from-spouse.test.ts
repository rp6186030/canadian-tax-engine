// T2091(IND), Schedule 3, T1, SK428 and T691 E (25). Folio S1-F3-C2, 2.69–2.72.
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
const base = { ...NO_ENTRIES, taxYear: 2025, birthYear: 1970, birthMonth: 6, maritalStatus: 'widowed',
  hasDependants: false, residentOfSaskatchewanAllYear: true,
  questions: Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false])) };
const run = (homeSales: unknown[], changes = {}) => calculateReturn({ ...base, homeSales, ...changes }, files);
function estimate(sales: unknown[], changes = {}) {
  const answer = run(sales, changes);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const rows = answer.result.lines;
  const row = (line: string, form = 'Schedule 3', part?: string) =>
    rows.find(r => r.ref.form === form && r.ref.line === line && r.ref.part === part);
  return { ...answer, rows, row };
}
const z = '0.00';
const death = { kind: 'death', joint: true, yearTransferred: 2024, principalYears: [2020, 2021, 2022, 2023], rolloverConfirmed: true };
const full = { type: 'home', yearAcquired: 2020, proceeds: '230000.00', meetsConditions: true,
  designatedYears: [2024, 2025], designationConfirmed: true, spouseTransfer: death };
const share = { ...death, principalYears: [2021], adjustedCostBase: '45000.00' };
const sale = { ...full, spouseTransfer: share, adjustedCostBase: '55000.00', outlaysAndExpenses: '10000.00', designatedYears: [2024] };
const living = { ...share, kind: 'living', joint: false, yearTransferred: 2023 };
const money = (s: string) => ({ kind: 'money', amount: dollars(s) });
const count = (n: number) => ({ kind: 'count', count: n });
const input = (key: string) => ({ kind: 'input', name: 'homeSales[0].' + key });
const partner = (key: string) => input('spouseTransfer.' + key);
const rate = (id: string) => ({ kind: 'rate', jurisdiction: 'federal', year: 2025, id });
const s3 = (line: string) => ({ form: 'Schedule 3', line });
const t = (line: string) => ({ form: 'T2091(IND)', part: 'Property 1', line });
const ref = (line: string) => ({ kind: 'line', ref: t(line) });
const row = (ref: object, label: string, n: string | number, working: string, ...basis: unknown[]) =>
  ({ ref, label, value: typeof n === 'string' ? money(n) : count(n), working, basis });
const tick = 'Did you dispose of a housing unit, or a right to acquire a housing unit, located in Canada (including a rental property) that was not considered inventory and was owned for less than 365 consecutive days before the disposition?';
const designation = 'Tick the box that applies to your designation of the property described on Form T2091(IND) or Form T1255:';
const section1 = (before: number, after: number) => [
  row(t('9955'), 'Year of acquisition', 2020, 'Original purchase year, including ownership before the transfer',
    input('yearAcquired'), partner('yearTransferred'), partner('rolloverConfirmed')),
  row(t('9954'), 'Proceeds of disposition', '230000.00', 'Your share of the sale price', input('proceeds')),
  row(t('1'), 'After 1981', before + after, `${before} before the transfer year plus ${after} from that year on`,
    partner('kind'), partner('principalYears'), partner('yearTransferred'), input('designatedYears'), input('designationConfirmed')),
  row(t('9956'), 'Total number of years designated (line 1 plus line 2)', before + after, 'Line 1. Line 2 is blank', ref('1')),
];
const records = 'Form T2091(IND) does not explain how to show a home received from a partner. Keep a note of the actual transfer year and how you combined the years for the home.';

test.each([[2024, 2025], [2024]].map(years => ({ years })))('joint owner, four earlier years and $years, no costs needed', ({ years }) => {
  // Six years owned. Four plus one or two plus the extra year covers all six.
  const home = { ...full, designatedYears: years };
  const senior = { birthYear: 1947 };
  const a = estimate([home], senior);
  expect(a.rows.filter(r => r.ref.form === 'T2091(IND)')).toEqual(section1(4, years.length));
  expect(a.row('17905')).toEqual(row(s3('17905'), tick, 0, 'No. Each home was held for at least 365 consecutive days',
    input('type'), partner('joint'), input('yearAcquired')));
  expect(a.row('17900')).toEqual(row(s3('17900'), designation, 1, 'One home for all years or all but one',
    input('yearAcquired'), partner('principalYears'), input('designatedYears')));
  expect(a.row('15800')).toBeUndefined();
  expect(a.row('19700')?.value).toEqual(money(z));
  expect(a.row('12700', 'T1')).toBeUndefined();
  expect(a.outcome).toEqual({ kind: 'zero' });
  expect(a.checklist.find(i => i.code === 'HOME_TRANSFER_RECORDS')).toEqual({
    code: 'HOME_TRANSFER_RECORDS', field: 'homeSales[0].spouseTransfer', message: records, cra: null });
  for (const cost of [null, z, '50000.00']) {
    expect(run([{ ...home, adjustedCostBase: cost, outlaysAndExpenses: cost, spouseTransfer: { ...death, adjustedCostBase: cost } }], senior))
      .toEqual(run([home], senior));
  }
});

test('joint shares on one form, partial exemption through refund and balance', () => {
  // 230000 - (55000 + 45000) - 10000 = 120000. (1 + 1 + 1)/6 exempts 60000.
  // Schedule 3: 60000 x 50% = 30000. T1: 4350 - round(16129 x .145) = 2011.29.
  // SK428: 3150 - round(19491 x .105) = 1103.44. Step 6: 3114.73 less 4000 = -885.27.
  const a = estimate([sale]);
  expect(a.row('17900')).toEqual(row(s3('17900'), designation, 2, 'One home for fewer years',
    input('yearAcquired'), partner('principalYears'), input('designatedYears')));
  expect(a.rows.filter(r => r.ref.form === 'T2091(IND)')).toEqual([
    ...section1(1, 1),
    row(t('4'), 'Number of tax years for which the property is designated as a principal residence (from line 3 of page 2)', 2, 'Line 9956', ref('9956')),
    row(t('5'), 'After 1981', 6, '2025 minus 2020 plus 1', ref('9955')),
    row(t('7'), 'Total number of years owned (line 5 plus line 6)', 6, 'Line 5. Line 6 is blank', ref('5')),
    row(t('8'), 'Proceeds of disposition or deemed disposition', '230000.00', 'Line 9954', ref('9954')),
    row(t('9'), 'Outlays and expenses made or incurred related to the disposition', '10000.00', 'Your share of the selling costs', input('outlaysAndExpenses')),
    row(t('10'), 'Adjusted cost base at the time of disposition', '100000.00', '$55,000.00 plus $45,000.00 carried over from your partner',
      input('adjustedCostBase'), partner('adjustedCostBase'), partner('rolloverConfirmed')),
    row(t('14'), 'Proceeds of disposition or deemed disposition (line 8)', '230000.00', 'Line 8', ref('8')),
    row(t('15'), 'Adjusted cost base at the time of disposition (line 10)', '100000.00', 'Line 10', ref('10')),
    row(t('16'), 'Outlays and expenses made or incurred (line 9)', '10000.00', 'Line 9', ref('9')),
    row(t('17'), 'Line 15 plus line 16', '110000.00', '$100,000.00 + $10,000.00', ref('15'), ref('16')),
    row(t('18'), 'Capital gain before principal residence exemption', '120000.00', '$230,000.00 minus $110,000.00. A personal loss counts as zero', ref('14'), ref('17')),
    row(t('19'), 'Amount from line 18', '120000.00', 'Line 18', ref('18')),
    row(t('20'), 'Line 4 plus 1 (see note on page 4)', 3, '2 plus 1', ref('4'), rate('residenceExtraYear')),
    row(t('21'), 'Multiply line 19 by line 20.', '360000.00', '$120,000.00 times 3', ref('19'), ref('20')),
    row(t('22'), 'Total number of years from line 7', 6, 'Line 7', ref('7')),
    row(t('23'), 'Divide line 21 by line 22.', '60000.00', '$360,000.00 divided by 6', ref('21'), ref('22')),
    row(t('24'), 'Net capital gain', '60000.00', '$120,000.00 minus $60,000.00, with a minimum of zero', ref('18'), ref('23')),
    row(t('54'), 'Total capital gain', '60000.00', 'Line 24. Part 2 does not apply', ref('24')),
  ]);
  expect(a.row('15800')).toEqual(row(s3('15800'), 'Total gain only', '60000.00', 'T2091(IND) Property 1 line 54: $60,000.00', ref('54')));
  expect(a.row('19700')?.value).toEqual(money('60000.00'));
  for (const line of ['12700', '15000', '23400', '23600', '26000']) expect(a.row(line, 'T1')?.value).toEqual(money('30000.00'));
  expect(a.outcome).toEqual({ kind: 'balanceOwing', amount: dollars('3114.73') });
  expect(estimate([sale], { taxInstalments: '4000.00' }).outcome).toEqual({ kind: 'refund', amount: dollars('885.27') });
});

test('T691 takes only the unexempted gain, stopping at one cent above ordinary tax', () => {
  // 681139.06 x (1 - 3/6) = 340569.53. 12700 rounds to 170284.77.
  // T1: 20081.25 + round((170284.77 - 114750) x .26) - 2338.71 = 32181.58.
  // T691: round((340569.53 - 177882) x .205) - 1169.36 = 32181.58.
  // Two cents more proceeds increase only minimum tax to 32181.59.
  const draft = createDraft(2025);
  draft.lines.push(...estimate([{ ...sale, proceeds: '791139.06' }]).rows);
  const c = checkMinimumTax(draft, files.federal, false);
  expect(c.part1).toMatchObject({ 1: 17028477, 15: 34056953, 16: 0, 17: 0, 18: 0, 19: 0, 20: 34056953,
    21: 17028477, 22: 17028476, 23: 17028476, 27: 34056953, 44: 34056953, 81: 34056953, 82: 34056953, 103: 3218158 });
  expect(c.part3[15]).toBe(3218158);
  expect(c.part5[11]).toBe(0);
  expect(run([{ ...sale, proceeds: '791139.08' }])).toEqual({ status: 'unsupported', reasons: [{
    field: 'input', code: 'MINIMUM_TAX_OWED', cra: 'Form T691; T1 line 41700',
    message: 'You owe alternative minimum tax (Form T691). BrightTax cannot calculate it yet, so no amount is shown.',
  }] });
});

test('living transfer requires attribution clearance on each positive gain, including without designation', () => {
  // Earlier year and later year give the same 3/6 exemption. Without any years, all 120000 remains.
  const former = { maritalStatus: 'divorced' };
  const a = estimate([{ ...sale, spouseTransfer: { ...living, gainIsMine: true } }], former);
  expect(a.row('15800')?.value).toEqual(money('60000.00'));
  expect(a.row('17905')?.basis).toEqual([input('type'), partner('joint'), partner('yearTransferred')]);
  expect(a.checklist.find(i => i.code === 'HOME_TRANSFER_RECORDS')?.message).toBe(records +
    ' Keep your partner’s Form T2091(IND) for any years they designated. Check with the CRA whether you need to submit it with yours.');
  const none = { type: 'home', yearAcquired: 2020, proceeds: sale.proceeds, adjustedCostBase: sale.adjustedCostBase,
    outlaysAndExpenses: sale.outlaysAndExpenses, meetsConditions: true, designatedYears: [] };
  const noYears = { ...living, principalYears: [] };
  const b = estimate([{ ...none, spouseTransfer: { ...noYears, gainIsMine: true } }], former);
  expect(b.row('15800')).toEqual(row(s3('15800'), 'Total gain only', '120000.00',
    '$230,000.00 minus $100,000.00 minus $10,000.00 = $120,000.00 after the $1,000.00 minimum for proceeds and cost and excluding losses',
    input('type'), input('yearAcquired'), input('proceeds'), input('adjustedCostBase'), partner('adjustedCostBase'),
    partner('rolloverConfirmed'), input('outlaysAndExpenses'), rate('personalUsePropertyFloor')));
  expect(b.row('17900')).toBeUndefined();
  for (const gain of [{}, { gainIsMine: false }]) {
    for (const entry of [{ ...sale, spouseTransfer: { ...living, ...gain } }, { ...none, spouseTransfer: { ...noYears, ...gain } }]) {
      expect(run([entry], former)).toEqual({ status: 'unsupported', reasons: [{
        field: 'homeSales[0].spouseTransfer.gainIsMine', code: 'HOME_GAIN_ATTRIBUTION', cra: 'Guide T4037, Transfers of property to your spouse or common-law partner',
        message: 'Your partner or former partner may have to report some or all of the gain. Check who must report it and whether a signed election is needed. BrightTax cannot divide this gain between returns.',
      }] });
    }
  }
  // Full exemption, loss, break-even, and a cent rounded entirely into the exemption.
  expect(estimate([{ ...full, spouseTransfer: { ...death, kind: 'living' } }], former).outcome.kind).toBe('zero');
  for (const proceeds of ['109999.99', '110000.00', '110000.01']) {
    expect(estimate([{ ...sale, proceeds, spouseTransfer: living }], former).row('15800')?.value).toEqual(money(z));
  }
  expect(run([{ ...sale, proceeds: '110000.02', spouseTransfer: living }], former)).toMatchObject({
    status: 'unsupported', reasons: [{ code: 'HOME_GAIN_ATTRIBUTION' }] });
});
