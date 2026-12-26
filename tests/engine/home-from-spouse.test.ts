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
  expect(a.row('15800')).toEqual(row(s3('15800'), 'Total gain only', '60000.00',
    'T2091(IND) Property 1 line 54: $60,000.00', ref('54'), partner('gainIsMine')));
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
    partner('rolloverConfirmed'), input('outlaysAndExpenses'), partner('gainIsMine'), rate('personalUsePropertyFloor')));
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

const secret = 'InventedPrivateValue';
function invalid(sales: unknown[], field: string, changes = {}) {
  const answer = run(sales, changes);
  if (answer.status !== 'invalid') throw new Error('Expected a field error');
  expect(answer.problems.map(p => p.field)).toContain(field);
  expect(JSON.stringify(answer)).not.toContain(secret);
  expect(JSON.stringify(answer)).not.toContain('90071992547409.91');
}

test('365 consecutive days use the first actual ownership, not the deemed purchase year', () => {
  const recent = { ...full, spouseTransfer: { ...death, joint: false } };
  invalid([recent], 'homeSales[0].held365Days');
  invalid([{ ...full, held365Days: true }], 'homeSales[0].held365Days');
  const held = estimate([{ ...recent, held365Days: true }]);
  expect(held.row('17905')).toEqual(row(s3('17905'), tick, 0, 'No. Each home was held for at least 365 consecutive days',
    input('type'), partner('joint'), partner('yearTransferred'), input('held365Days')));
  const short = { ...recent, held365Days: false, lifeEvents: [1] };
  const a = estimate([short]);
  expect(a.row('17905')).toEqual(row(s3('17905'), tick, 1, 'Yes. Check the life events on line 17906',
    input('type'), partner('joint'), partner('yearTransferred'), input('held365Days')));
  expect(a.row('17906', 'Schedule 3', 'Box 1')).toEqual(row({ ...s3('17906'), part: 'Box 1' },
    'Was the disposition due to, or in anticipation of, any of the following life events? (Tick the boxes that apply, if any.)',
    1, 'Box 1 applies', { kind: 'line', ref: s3('17905') }, input('lifeEvents')));
  expect(a.rows.filter(r => r.ref.form === 'T2091(IND)')).toEqual(section1(4, 2));
  expect(run([{ ...short, lifeEvents: [] }])).toMatchObject({ status: 'unsupported', reasons: [{ code: 'FLIPPED_PROPERTY' }] });
  const current = { ...short, designatedYears: [2025], spouseTransfer: { ...short.spouseTransfer, kind: 'living', yearTransferred: 2025 } };
  invalid([{ ...current, held365Days: true }], 'homeSales[0].held365Days');
  expect(estimate([{ ...current, lifeEvents: [3] }], { maritalStatus: 'separated' }).row('17900')?.value).toEqual(count(1));
  const died = { ...current, spouseTransfer: { ...current.spouseTransfer, kind: 'death' } };
  expect(run([died], { statusChangedIn2025: true })).toMatchObject({ status: 'unsupported', reasons: [{ code: 'PARTNER_STATUS_CHANGED' }] });
  expect(run([died])).toEqual({ status: 'invalid', problems: [{ field: 'statusChangedIn2025',
    message: 'Answer yes to the change in status if your spouse or common-law partner died in 2025. Otherwise check the year of death on the home sale.' }] });
});

test('only earlier years still require confirmation and count towards box 3, once per property', () => {
  // Four plus one of six years: 120000 x 5/6 exempt, 20000 left. No gain on a second home with zero proceeds.
  const earlier = { ...sale, spouseTransfer: { ...death, adjustedCostBase: share.adjustedCostBase }, designatedYears: [] };
  const a = estimate([earlier]);
  expect(a.rows.filter(r => r.ref.form === 'T2091(IND)').slice(0, 4)).toEqual(section1(4, 0));
  expect(a.row('17900')?.value).toEqual(count(2));
  expect(a.row('15800')?.value).toEqual(money('20000.00'));
  expect(a.checklist.find(i => i.code === 'CHECK_RESIDENCE_YEARS')?.message).toBe('Check your choice of years before filing. Designating more eligible years may reduce a gain, but your family cannot use those years for another home. The extra year may already cover the whole gain.');
  invalid([{ ...earlier, designationConfirmed: undefined }], 'homeSales[0].designationConfirmed');
  expect(run([{ ...earlier, designationConfirmed: false }])).toMatchObject({ status: 'unsupported', reasons: [{ code: 'RESIDENCE_DESIGNATION' }] });
  const second = { type: 'home', yearAcquired: 2020, proceeds: z, adjustedCostBase: z, outlaysAndExpenses: z,
    meetsConditions: true, designatedYears: [2025], designationConfirmed: true };
  const b = estimate([second, earlier]);
  expect(b.row('17900')?.value).toEqual(count(3));
  expect(b.row('10', 'T2091(IND)', 'Property 2')?.value).toEqual(money('100000.00'));
  expect(b.row('15800')?.value).toEqual(money('20000.00'));
  invalid([second, { ...full, designatedYears: [2024] }], 'homeSales[1].spouseTransfer.adjustedCostBase');
  const overlap = { ...second, designatedYears: [2020] };
  invalid([overlap, earlier], 'homeSales[1].spouseTransfer.principalYears[0]');
  invalid([earlier, overlap], 'homeSales[1].designatedYears[0]');
});

const beforeBirth = { ...full, yearAcquired: 1984, designatedYears: [2020, 2021, 2022, 2023, 2024, 2025],
  spouseTransfer: { ...death, joint: false, yearTransferred: 2020, principalYears: Array.from({ length: 36 }, (_, i) => 1984 + i) } };

test.each([true, false])('a partner bought alone before the seller was born, rollover confirmed %s', rolloverConfirmed => {
  // Folio 2.20 and 2.71: deemed ownership does not establish the recipient’s residence in 1984 and 1985.
  const home = { ...beforeBirth, spouseTransfer: { ...beforeBirth.spouseTransfer, rolloverConfirmed } };
  expect(run([home], { birthYear: 1986 })).toEqual({ status: 'unsupported', reasons: [{
    field: 'homeSales[0].yearAcquired', code: 'HOME_BEFORE_BIRTH', cra: 'Income Tax Folio S1-F3-C2, paragraphs 2.20 and 2.71',
    message: 'Your partner owned this home before you were born. The CRA counts an earlier year only if you lived in Canada that year, and does not say how to work out this case. Ask the CRA before you file.',
  }] });
});

test('a joint purchase before the seller was born remains invalid', () => {
  const home = { ...beforeBirth, spouseTransfer: { ...beforeBirth.spouseTransfer, joint: true } };
  expect(run([home], { birthYear: 1986 })).toEqual({ status: 'invalid', problems: [{
    field: 'homeSales[0].yearAcquired', message: 'Check the year you acquired the property. It is before your year of birth.',
  }] });
});

test('the original purchase may be in the seller’s birth year', () => {
  // 1984–2019 plus 2020–2025 covers all 42 years, so Schedule 3 uses box 1.
  const a = estimate([beforeBirth], { birthYear: 1984 });
  expect(a.row('9955', 'T2091(IND)', 'Property 1')?.value).toEqual(count(1984));
  expect(a.row('9956', 'T2091(IND)', 'Property 1')?.value).toEqual(count(42));
  expect(a.row('17900')?.value).toEqual(count(1));
  expect(a.row('15800')).toBeUndefined();
});

test('the earliest original year, same-year transfer, and applicable costs', () => {
  // 1982 through 2025 = 44 years. Two earlier years plus 2024 plus one exempt 4/44 of 110000.
  const old = { ...sale, yearAcquired: 1982, proceeds: '220000.00', spouseTransfer: { ...share, principalYears: [1982, 2023] } };
  expect(estimate([old], { birthYear: 1961 }).row('15800')?.value).toEqual(money('100000.00'));
  expect(run([{ ...old, yearAcquired: 1981 }])).toMatchObject({ status: 'unsupported', reasons: [{ code: 'EARLY_PROPERTY' }] });
  const same = { ...full, yearAcquired: 2024, held365Days: true, spouseTransfer: { ...death, principalYears: [] } };
  expect(estimate([same]).row('17900')?.value).toEqual(count(1));
  invalid([{ ...same, spouseTransfer: { ...death, principalYears: [2024] } }], 'homeSales[0].spouseTransfer.principalYears[0]');
  for (const value of [undefined, null]) {
    invalid([{ ...sale, spouseTransfer: { ...share, adjustedCostBase: value } }], 'homeSales[0].spouseTransfer.adjustedCostBase');
    for (const key of ['adjustedCostBase', 'outlaysAndExpenses']) invalid([{ ...sale, [key]: value }], 'homeSales[0].' + key);
  }
  // No earlier years: 2024 alone plus one exempts 2/6. The full cost was carried over.
  const sole = { ...sale, adjustedCostBase: z, held365Days: true,
    spouseTransfer: { ...share, joint: false, adjustedCostBase: '100000.00', principalYears: [] } };
  expect(estimate([sole]).row('15800')?.value).toEqual(money('80000.00'));
});

test('invalid or misplaced fields never repeat the entry', () => {
  const bad = (spouseTransfer: unknown, suffix = '') => invalid([{ ...sale, spouseTransfer }], 'homeSales[0].spouseTransfer' + suffix);
  for (const value of [null, [], secret, 1, { ...share, [secret]: secret }]) bad(value);
  for (const key of Object.keys(share)) {
    for (const value of [undefined, null, secret]) bad({ ...share, [key]: value }, '.' + key);
  }
  for (const yearTransferred of [2019, 2026, 2022.5]) bad({ ...share, yearTransferred }, '.yearTransferred');
  for (const value of [2019, 2024, 2025, 2020.5, secret]) bad({ ...share, principalYears: [value] }, '.principalYears[0]');
  bad({ ...share, principalYears: Array(1) }, '.principalYears[0]');
  bad({ ...share, principalYears: [2021, 2021] }, '.principalYears[1]');
  invalid([{ ...sale, designatedYears: [2023] }], 'homeSales[0].designatedYears[0]');
  for (const adjustedCostBase of ['-0.01', '1.001', '', 1]) bad({ ...share, adjustedCostBase }, '.adjustedCostBase');
  for (const gainIsMine of [secret, null, true, false]) bad({ ...share, gainIsMine }, '.gainIsMine');
  invalid([{ ...full, spouseTransfer: { ...death, kind: 'living', gainIsMine: true } }], 'homeSales[0].spouseTransfer.gainIsMine');
  for (const type of ['personalLand', 'investmentLand']) invalid([{ ...sale, type }], 'homeSales[0].spouseTransfer');
});

test('zero with no years is ignored, but a carried cost alone is a sale', () => {
  const zero = { type: 'home', yearAcquired: 2020, proceeds: z, adjustedCostBase: z, outlaysAndExpenses: z, designatedYears: [],
    meetsConditions: false, spouseTransfer: { ...living, principalYears: [], adjustedCostBase: z, rolloverConfirmed: false, gainIsMine: false } };
  expect(run([zero])).toEqual(run([]));
  for (const entry of [full, { ...zero, meetsConditions: true, spouseTransfer: { ...zero.spouseTransfer, adjustedCostBase: '0.01' } }]) {
    expect(run([{ ...entry, spouseTransfer: { ...entry.spouseTransfer, rolloverConfirmed: false } }])).toEqual({
      status: 'unsupported', reasons: [{ field: 'homeSales[0].spouseTransfer.rolloverConfirmed', code: 'HOME_ROLLOVER',
        cra: 'Income Tax Folio S1-F3-C2, paragraphs 2.69 to 2.72',
        message: 'BrightTax needs one direct transfer from a spouse or partner at their tax cost. Check the transfer records and both ownership histories. A different cost or different years for two shares can change the gain.' }] });
  }
  expect(run([{ ...full, meetsConditions: false }])).toMatchObject({ status: 'unsupported', reasons: [{ code: 'HOME_SALE_CONDITIONS' }] });
  // Chapter 2 applies the $1,000 minimum once after combining both costs.
  const small = { ...zero, meetsConditions: true, adjustedCostBase: '600.00', proceeds: '1000.02',
    spouseTransfer: { ...share, principalYears: [], adjustedCostBase: '400.01' } };
  expect(estimate([small]).row('15800')?.value).toEqual(money('0.01'));
  invalid([{ ...small, spouseTransfer: { ...small.spouseTransfer, adjustedCostBase: null } }], 'homeSales[0].spouseTransfer.adjustedCostBase');
});

test('oversized combined cost, lines 17 and 21, and total income are field errors', () => {
  const max = '90071992547409.91';
  const large = { ...sale, adjustedCostBase: z, spouseTransfer: { ...share, adjustedCostBase: max } };
  invalid([{ ...large, adjustedCostBase: '0.01' }], 'homeSales[0].adjustedCostBase');
  invalid([large], 'homeSales[0]');
  invalid([{ ...sale, proceeds: max }], 'homeSales[0]');
  invalid([sale], 'homeSales', { t5Slips: [{ box13: max, hasOtherBoxesOrCodes: false }] });
  invalid([sale], 't5007Slips[0].box10', { t5007Slips: [{ box10: max, box11NeedsReview: false }] });
  expect(run([{ ...full, adjustedCostBase: max, spouseTransfer: { ...death, adjustedCostBase: max } }])).toEqual(run([full]));
});
