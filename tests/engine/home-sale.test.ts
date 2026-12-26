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
    { field: 'homeSales', cra: null, code: 'CHECK_RESIDENCE_YEARS',
      message: n === 4
        ? 'Check your choice of years before filing. Designating more eligible years may reduce a gain, but your family cannot use those years for another home. The extra year may already cover the whole gain.'
        : 'Your family cannot designate another home for any year you designated this home, even if you sell the other home later.' },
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

test('only designated homes count for box 3 and sale numbers survive ignored entries', () => {
  // 2025 alone gets (1+1)/1 x 150,000, capped at the gain by line 24.
  // The earlier home has (2+1)/5 exempt, leaving 60,000. An extra land loss is nil.
  const recent = { ...full, ...costs, yearAcquired: 2025, designatedYears: [2025], held365Days: false, lifeEvents: [9, 1, 4] };
  const ignored = { ...land, proceeds: z, adjustedCostBase: z, outlaysAndExpenses: z, meetsConditions: false };
  const a = estimate([ignored, partial, personal, recent]);
  expect(a.row('17900')).toEqual(row(s3('17900'), designate, 3, 'More than one home designated',
    input('yearAcquired', 1), input('designatedYears', 1), input('yearAcquired', 3), input('designatedYears', 3)));
  expect(a.row('17905')).toEqual(row(s3('17905'), held, 1, 'Yes. Check the life events on line 17906',
    input('type', 1), input('yearAcquired', 1), input('type', 3), input('held365Days', 3)));
  expect(a.rows.filter(r => r.ref.line === '17906')).toEqual([1, 4, 9].map(box =>
    row({ ...s3('17906'), part: 'Box ' + box },
      'Was the disposition due to, or in anticipation of, any of the following life events? (Tick the boxes that apply, if any.)',
      1, 'Box ' + box + ' applies', from('17905'), input('lifeEvents', 3))));
  const value = (line: string) => a.row(line, 'T2091(IND)', 'Property 4')?.value;
  expect(value('7')).toEqual(count(1));
  expect(value('23')).toEqual(money('300000.00'));
  expect(value('24')).toEqual(money(z));
  expect(a.row('15800')?.value).toEqual(money('60000.00'));
  const loss = estimate([partial, { ...recent, proceeds: '1.00' }]);
  for (const line of ['18', '21', '23', '24', '54']) expect(loss.row(line, 'T2091(IND)', 'Property 2')?.value).toEqual(money(z));
  expect(loss.row('15800')?.value).toEqual(money('60000.00'));
  const noClaim = { ...personal, type: 'home', designatedYears: [], proceeds: '105001.00' };
  const one = estimate([full, noClaim]);
  expect(one.row('17900')?.value).toEqual(count(1));
  expect(one.row('15800')?.value).toEqual(money('1.00'));
  expect(one.rows.filter(r => r.ref.form === 'T2091(IND)')).toEqual(section1(5));
});

test('365 days is enough, and each short holding needs its own event', () => {
  const recent = { ...full, yearAcquired: 2024, designatedYears: [2024], held365Days: true };
  expect(estimate([recent]).row('17905')).toEqual(row(s3('17905'), held, 0,
    'No. Each home was held for at least 365 consecutive days', input('type'), input('held365Days')));
  const short = { ...recent, ...costs, held365Days: false, lifeEvents: [1, 2, 3, 4, 5, 6, 7, 8, 9] };
  const other = { ...short, designatedYears: [2025], lifeEvents: [6] };
  const a = estimate([short, other]);
  expect(a.rows.filter(r => r.ref.line === '17906').map(r => r.ref.part)).toEqual(short.lifeEvents.map(i => 'Box ' + i));
  expect(a.row('17906', 'Schedule 3', 'Box 6')?.basis).toEqual([from('17905'), input('lifeEvents'), input('lifeEvents', 1)]);
  expect(run([short, { ...other, lifeEvents: [] }])).toEqual({ status: 'unsupported', reasons: [{
    field: 'homeSales[1].lifeEvents', code: 'FLIPPED_PROPERTY', cra: 'Schedule 3, lines 17905 and 17906',
    message: 'Without a qualifying life event, this short ownership period means the flipping rule applies. Check business income on Form T2125.',
  }] });
});

test('round the exemption once before subtracting and applying the inclusion rate', () => {
  // 1 year plus 1, divided by 4: 3 cents x 2/4 = 1.5 cents, so two exempt.
  // 1 cent left x 50% rounds to 1 cent at 19900.
  const a = estimate([{ ...partial, yearAcquired: 2022, designatedYears: [2023], proceeds: '105000.03' }]);
  expect(a.row('23', 'T2091(IND)', 'Property 1')?.value).toEqual(money('0.02'));
  expect(a.row('15800')?.value).toEqual(money('0.01'));
  expect(a.row('19900')?.value).toEqual(money('0.01'));
});

test.each([
  // T4037 ch2: max(P,1000) - max(ACB,1000) - costs. Line 9 never negative.
  ['999.99', '999.99', z, z], ['1000.00', '999.99', z, z], ['1000.01', '999.99', z, '0.01'],
  ['1000.01', '1000.00', '0.01', z], ['1000.02', '1000.01', z, '0.01'],
])('personal-use floors on %s and %s before expenses %s', (proceeds, adjustedCostBase, outlaysAndExpenses, expected) => {
  const sale = { ...personal, proceeds, adjustedCostBase, outlaysAndExpenses };
  for (const s of [sale, { ...sale, type: 'home', designatedYears: [] }]) {
    const a = estimate([s]);
    expect(a.row('15800')?.value).toEqual(money(expected));
    expect(a.row('17900')).toBeUndefined();
    expect(a.row('13599')).toBeUndefined();
    expect(a.rows.some(r => r.ref.form === 'T2091(IND)')).toBe(false);
  }
});

test('line 11 combines property and ordinary sales before slips and inclusion', () => {
  // Shares 1, land -15000, bonds 2, crypto 3, home 60000. Add 4 from box 18.
  const dispositions = ['shares', 'bonds', 'crypto'].map((type, i) =>
    ({ type, proceeds: (i + 1) + '.00', adjustedCostBase: z, outlaysAndExpenses: z }));
  const a = estimate([land, partial], { capitalGains: { dispositions, meetsConditions: true },
    t5Slips: [{ box18: '4.00', hasOtherBoxesOrCodes: false }] });
  expect(a.row('11')).toEqual(row(s3('11'), 'Total gains or losses of qualified properties and other properties', '45006.00',
    '$1.00 + -$15,000.00 + $2.00 + $3.00 + $60,000.00. Any other line in this total is blank',
    ...['13200', '13800', '15300', '15301', '15800'].map(from)));
  expect(a.row('12700', 'T1')?.value).toEqual(money('22505.00'));
});

test('the supplied personal floor and extra year reach both the form and totals', () => {
  // Deliberately changed data: 150,000 x (1 - 4/5) + (2,100 - 2,000) = 30,100.
  const data = structuredClone(federal);
  data.values.residenceExtraYear.multiplier = '2';
  data.values.personalUsePropertyFloor.amount = '2000.00';
  const answer = calculateReturn({ ...base, homeSales: [partial, { ...personal, proceeds: '2100.00', adjustedCostBase: z, outlaysAndExpenses: z }] },
    { ...files, federal: parseRateFile(data) });
  if (answer.status !== 'estimate') throw new Error(answer.status);
  expect(answer.result.lines.find(r => r.ref.line === '12700')?.value).toEqual(money('15050.00'));
});

const maximum = '90071992547409.91';
test('unsafe totals at each stage give field errors without leaking the amount', () => {
  // A safe input can overflow 13599, 13800, 15800, 11, T2091 17 or 21, or T1 15000.
  const big = { ...land, proceeds: maximum, adjustedCostBase: z, outlaysAndExpenses: z };
  const small = { ...big, proceeds: '0.01' };
  const loss = { ...big, proceeds: z, adjustedCostBase: maximum };
  const gain = { ...big, type: 'personalLand' };
  const cases: [unknown[], string, object?][] = [
    [[big, small], 'homeSales'], [[loss, loss], 'homeSales'], [[{ ...loss, outlaysAndExpenses: '0.01' }], 'homeSales[0]'],
    [[gain, gain], 'homeSales'], [[big, { ...gain, proceeds: '1000.01' }], 'homeSales'],
    [[{ ...partial, adjustedCostBase: maximum }], 'homeSales[0]'], [[{ ...partial, proceeds: maximum }], 'homeSales[0]'],
    [[small], 't5007Slips[0].box10', { t5007Slips: [{ box10: maximum, box11NeedsReview: false }] }],
    [[partial], 'homeSales', { t5Slips: [{ box13: maximum, hasOtherBoxesOrCodes: false }] }],
  ];
  for (const [sales, field, changes] of cases) {
    const a = run(sales, changes);
    expect(a).toMatchObject({ status: 'invalid', problems: [{ field }] });
    expect(JSON.stringify(a)).not.toContain(maximum);
  }
  // Box 1 ignores both optional costs even when adding them would overflow.
  expect(run([{ ...full, adjustedCostBase: maximum, outlaysAndExpenses: maximum }])).toEqual(run([full]));
});

test('omission, empty list and zero amounts with no designation leave every line and note alone', () => {
  const { homeSales: none, ...saved } = base;
  const empty = calculateReturn(saved, files);
  expect(none).toEqual([]);
  expect(run([])).toEqual(empty);
  const zero = { ...land, proceeds: z, adjustedCostBase: z, outlaysAndExpenses: z, meetsConditions: false };
  expect(run([zero, { ...zero, type: 'personalLand' },
    { ...zero, type: 'home', designatedYears: [], yearAcquired: 2025, held365Days: false, lifeEvents: [] }])).toEqual(empty);
  expect(run([{ ...full, adjustedCostBase: null, outlaysAndExpenses: null }])).toEqual(run([full]));
});

test('only complete applicable answers are read, without echoing private text', () => {
  const secret = 'InventedUnknownSensitiveValue';
  const recent = { ...full, yearAcquired: 2025, designatedYears: [2025], held365Days: false, lifeEvents: [1] };
  const bad = (sales: unknown, field: string) => {
    const answer = run(sales);
    if (answer.status !== 'invalid') throw new Error('Expected a field error');
    expect(answer.problems.map(p => p.field)).toContain('homeSales' + field);
    expect(JSON.stringify(answer)).not.toContain(secret);
  };
  for (const raw of [null, {}, secret, 0]) bad(raw, '');
  for (const raw of [Array(1), [null], [secret], [[land]], [{ ...land, [secret]: secret }]]) bad(raw, '[0]');
  for (const key of Object.keys(recent)) {
    const copy: Record<string, unknown> = { ...recent };
    delete copy[key];
    bad([copy], '[0].' + key);
    bad([{ ...recent, [key]: secret }], '[0].' + key);
  }
  for (const key of ['proceeds', 'adjustedCostBase', 'outlaysAndExpenses']) {
    for (const raw of [null, undefined, '', 1, '-0.01', '1.005', secret]) {
      for (const sale of [land, personal, partial]) bad([{ ...sale, [key]: raw }], '[0].' + key);
    }
  }
  for (const raw of [2026, 2022.5, 1969, secret]) bad([{ ...land, yearAcquired: raw }], '[0].yearAcquired');
  for (const raw of [2020, 2026, 2023.5, secret]) bad([{ ...partial, designatedYears: [raw] }], '[0].designatedYears[0]');
  for (const raw of [0, 10, 1.5, secret]) bad([{ ...recent, lifeEvents: [raw] }], '[0].lifeEvents[0]');
  bad([{ ...recent, lifeEvents: Array(1) }], '[0].lifeEvents[0]');
  bad([{ ...recent, lifeEvents: [1, 1] }], '[0].lifeEvents[1]');
  bad([{ ...partial, designatedYears: Array(1) }], '[0].designatedYears[0]');
  bad([{ ...partial, designatedYears: [2024, 2024] }], '[0].designatedYears[1]');
  bad([partial, { ...partial, designatedYears: [2024] }], '[1].designatedYears[0]');
  bad([{ ...full, yearAcquired: 2024, designatedYears: [2024] }], '[0].held365Days');
  bad([{ ...recent, held365Days: true }], '[0].held365Days');
  for (const key of ['designatedYears', 'designationConfirmed', 'held365Days', 'lifeEvents']) {
    bad([{ ...land, [key]: secret }], '[0].' + key);
  }
  bad([{ ...partial, designatedYears: [] }], '[0].designationConfirmed');
  bad([{ ...partial, held365Days: true }], '[0].held365Days');
  bad([{ ...partial, lifeEvents: [] }], '[0].lifeEvents');
  bad([{ ...full, designatedYears: [2021, 2022, 2023, 2024] }, recent], '[0].adjustedCostBase');
  bad([{ ...full, designatedYears: [2021, 2022, 2023, 2024] }, recent], '[1].outlaysAndExpenses');
});

test('scope limits with amounts and unconfirmed designations give only reasons', () => {
  // 1982 is the first year after the line 5 cutoff. 44 years through 2025.
  const first = { ...partial, yearAcquired: 1982 };
  expect(estimate([first]).row('5', 'T2091(IND)', 'Property 1')?.value).toEqual(count(44));
  for (const sale of [first, land, personal]) {
    expect(run([{ ...sale, yearAcquired: 1981 }])).toEqual({ status: 'unsupported', reasons: [{
      field: 'homeSales[0].yearAcquired', code: 'EARLY_PROPERTY', cra: 'T2091(IND), Section 2',
      message: 'BrightTax covers sales of property acquired after 1981. Earlier purchases may need historical values.',
    }] });
  }
  for (const type of ['home', 'investmentLand', 'personalLand']) {
    for (const key of ['proceeds', 'adjustedCostBase', 'outlaysAndExpenses']) {
      const sale = { type, yearAcquired: 2000, ...(type === 'home' && { designatedYears: [] }),
        proceeds: z, adjustedCostBase: z, outlaysAndExpenses: z, [key]: '0.01', meetsConditions: false };
      expect(run([sale])).toEqual({ status: 'unsupported', reasons: [{
        field: 'homeSales[0].meetsConditions', code: 'HOME_SALE_CONDITIONS', cra: 'Schedule 3 and Guide T4037',
        message: 'Check the sale conditions for this type of property. BrightTax cannot estimate a sale outside those conditions.',
      }] });
    }
  }
  for (const sale of [full, partial, { ...full, proceeds: z }]) {
    expect(run([{ ...sale, designationConfirmed: false }])).toEqual({ status: 'unsupported', reasons: [{
      field: 'homeSales[0].designationConfirmed', code: 'RESIDENCE_DESIGNATION', cra: 'T2091(IND), Section 1',
      message: 'BrightTax needs every point about the chosen years confirmed. Check which years qualify, whether your family designated another home, whether you acquired the property on December 31 and whether the lot is over 0.5 hectare. If the date or lot size is the problem, BrightTax cannot estimate this sale, but you may still qualify for the exemption. Do not remove the years just to get a number, because that taxes the whole gain. Check Guide T4037, chapter 6.',
    }] });
  }
  expect(run([full], { questions: { ...questions, capitalGains: true } })).toMatchObject({
    status: 'unsupported', reasons: [{ code: 'CAPITAL_GAINS' }],
  });
});
