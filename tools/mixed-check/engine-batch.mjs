// Transport for the public return entry point. Tax expectations come from Python.
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('../../', import.meta.url));
const server = await createServer({
  root, configFile: false, logLevel: 'error', appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
});

try {
  const load = path => server.ssrLoadModule(path);
  const { calculateReturn } = await load('/engine/return.ts');
  const { parseRateFile } = await load('/engine/rate-file.ts');
  const { NO_ENTRIES } = await load('/engine/input/sections/index.ts');
  const { QUESTIONS } = await load('/engine/input/scope.ts');
  const rates = Object.fromEntries(['federal', 'saskatchewan'].map(name => [
    name, parseRateFile(JSON.parse(readFileSync(`${root}data/2025/${name}.json`, 'utf8'))),
  ]));
  const defaultQuestions = Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false]));
  const blankT4 = {
    box16: null, box16A: null, box18: null, box20: null, box22: null, box24: null,
    box26: null, box44: null, box52: null, box55: null, hasOtherBoxesOrCodes: false,
    box28: { cppQpp: false, ei: false, ppip: false },
  };

  function run({ t4Slips = [], questions = {}, ...input }) {
    const answer = calculateReturn({
      ...NO_ENTRIES, taxYear: 2025, maritalStatus: 'single', hasDependants: false,
      residentOfSaskatchewanAllYear: true, questions: { ...defaultQuestions, ...questions },
      t4Slips: t4Slips.map(slip => ({ ...blankT4, ...slip })), ...input,
    }, rates);
    if (answer.status === 'estimate') {
      return { status: answer.status, t3CostBaseReminder: answer.checklist.some(item => item.code === 'T3_COST_BASE'),
        childDisabilityCareReminder: answer.checklist.some(
        item => item.code === 'CHILD_DISABILITY_CARE',
      ), counts: answer.result.lines.filter(line => line.value.kind === 'count').map(
        ({ ref }) => [ref.form, ref.part ?? '', ref.line].join('|'),
      ), rows: Object.fromEntries(answer.result.lines.map(({ ref, value }) => [
        [ref.form, ref.part ?? '', ref.line].join('|'),
        value.kind === 'money' ? value.amount : value.count,
      ])) };
    }
    return {
      status: answer.status,
      reasons: (answer.reasons ?? answer.problems).map(({ code, field, message, cra }) => ({
        code, field, message, cra,
      })),
    };
  }

  function safeRun(input) {
    try {
      return run(input);
    } catch (error) {
      return { status: 'threw', reasons: [{ code: error.name, message: error.message }] };
    }
  }

  function countryWorksheets(rows) {
    const countries = new Map();
    for (const [key, value] of Object.entries(rows)) {
      if (!key.startsWith('T2209|Country ') && !key.startsWith('T2036|Country ')) continue;
      const [form, part, line] = key.split('|');
      if (!countries.has(part)) countries.set(part, []);
      countries.get(part).push([form, line, value]);
    }
    return [...countries.values()].map(sheet => JSON.stringify(sheet.sort())).sort();
  }

  function changes(base, variant, name) {
    if (base.status !== 'estimate' || variant.status !== 'estimate') {
      const signatures = result => (result.reasons ?? []).map(
        reason => reason.code ?? reason.message,
      ).sort().join('|');
      return base.status === variant.status && signatures(base) === signatures(variant)
        ? [] : [[base.status, variant.status, base.reasons, variant.reasons]];
    }
    const renumbered = name === 'slip order' &&
      JSON.stringify(countryWorksheets(base.rows)) === JSON.stringify(countryWorksheets(variant.rows));
    const rows = [...new Set([...Object.keys(base.rows), ...Object.keys(variant.rows)])]
      .filter(key => !renumbered || !/^(T2209|T2036)\|Country \d+\|/.test(key))
      .filter(key => base.rows[key] !== variant.rows[key])
      .map(key => [key, base.rows[key] ?? null, variant.rows[key] ?? null]);
    if (base.t3CostBaseReminder !== variant.t3CostBaseReminder) {
      rows.push(['T3_COST_BASE', base.t3CostBaseReminder, variant.t3CostBaseReminder]);
    }
    return rows;
  }

  const zeroEquivalent = new Set(['empty parts', 'all-zero parts', 'zero 30% T4E', 'zero disposition']);
  const isBlankOrZero = value => value === null || value === 0;
  const requiredAmounts = new Set([
    'T1||12599', 'T1||12600', 'T1||12900', 'T1||13000', 'T1||43700', 'T1||48400', 'T1||48500',
    'T1||11300', 'T1||11400', 'T1||11410', 'T1||14600', 'T1||23200', 'T1||23500', 'T1||25000',
    'T1||30100', 'T1||42200', 'SK428||58080', 'SK428||58220',
    'T1||11500', 'T1||13499', 'T1||13500', 'T1||13699', 'T1||13700', 'T1||13899', 'T1||13900',
    'T1||12100', '5000-D1|Line 12100 worksheet|6', 'T1||25200', 'T1||25300', 'T1||25700', 'T1||26000',
    'T1||12799', 'T1||12800', 'T1||21999', 'T1||22000',
    'T1||40500', 'SK428||70', 'Schedule 3||17600',
    '5000-D1|Lines 12000 and 12010 worksheet|1', '5000-D1|Lines 12000 and 12010 worksheet|6',
    '5000-D1|Line 12100 worksheet|1', '5000-D1|Line 40425 worksheet|1',
    'T1||11600', 'T1||21000', 'T1||21400', 'T1||30400', 'T1||30425', 'T1||30450', 'T1||30499',
    'T1||30500', 'T1||31800', 'Schedule 5|Line 30300|51090', 'Schedule 5|Line 30400|51100',
    'T1||32400', 'T1||33199', 'T1||33200', 'T1||45200',
    'SK428||58160', 'SK428||58200', 'SK428||58209', 'SK428||58210', 'SK428||58400', 'SK428||58480',
    'SK428||58729', 'SK428||58769',
    'T1||22200', 'T1||31000', 'T1||31400', 'T1||42100', 'T1||45700',
    'SK428||58280', 'SK428||58360',
    'T1||30300', 'T1||32600', 'T1||41500', 'T1||45200', 'T1||45300', 'SK428||58120', 'SK428||58640',
  ]);
  const newWorksheet = key => ['T776|', 'T2125|', 'S7|Part E|', 'GST370|', 'S8|Part 4|', 'S8|Part 5|',
    'Schedule 5|Line 30300|', '5000-D1|Line 45200 worksheet, column 2|',
    'Schedule 2|', 'Schedule SK(S2)|', 'Schedule 6|Column 2|', 'T1032|', 'T778|', 'Schedule 5|Line 30400|',
    '5000-D1|Child ', '5008-D|Child ', '5000-D1|Line 33199 worksheet',
    'Schedule 5|Line 30425|', 'Schedule 5|Line 30450', '5008-D|Line 58200 worksheet', '5008-D|Line 58400 worksheet',
    '5000-D1|Dependant ', '5008-D|Dependant ', 'T2209|', 'T2036|']
    .some(prefix => key.startsWith(prefix));

  for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
    const { input, expected, counts, variants, joint } = JSON.parse(line);
    const result = safeRun(input);
    let shared = 0;
    const differences = [];
    const onlyEngine = [];
    const onlyOracle = [];
    if (result.status === 'estimate' && expected !== null) {
      const hasPart4 = Object.hasOwn(expected, 'S8|Part 4|14');
      const requiresCppRoute = input.selfEmployment != null && hasPart4;
      const missingCppMonths = requiresCppRoute && !Object.hasOwn(expected, 'S8|Part 2|A');
      for (const [key, amount] of Object.entries(result.rows)) {
        if (Object.hasOwn(expected, key)) {
          shared++;
          if (amount !== expected[key]) differences.push([key, expected[key], amount]);
          if (counts.includes(key) !== result.counts.includes(key)) {
            differences.push([key, counts.includes(key) ? 'count' : 'money',
              result.counts.includes(key) ? 'count' : 'money']);
          }
        } else {
          onlyEngine.push([key, amount]);
          if (key.startsWith('Schedule 6|Column 2|') || (amount !== 0 && newWorksheet(key)) ||
              (requiresCppRoute && /^S8\|Part (3[ab]?|5)\|/.test(key))) {
            differences.push([key, null, amount]);
          } else if (missingCppMonths && /^S8\|(Part 2|Part 4)\|/.test(key)) {
            differences.push([key, null, amount]);
          }
        }
      }
      for (const [key, amount] of Object.entries(expected)) {
        if (Object.hasOwn(result.rows, key)) continue;
        if (amount !== 0) onlyOracle.push([key, amount]);
        // T2036 page 1 permits omitting a sheet when all eligible tax was used federally.
        if (key.startsWith('T2036|')) {
          const row3 = `T2036|${key.split('|', 2)[1]}|3`;
          if (expected[row3] === 0 && !Object.hasOwn(result.rows, row3)) continue;
        }
        if (key === 'T1||167' || key.startsWith('Schedule 6|Column 2|') ||
            (requiresCppRoute && key === 'S8|Part 4|14') ||
            (amount !== 0 && (newWorksheet(key) || requiredAmounts.has(key)))) {
          differences.push([key, amount, null]);
        }
      }
      for (const key of ['T1||48400', 'T1||48500']) {
        if (!Object.hasOwn(expected, key) && (result.rows[key] ?? 0) !== 0) {
          differences.push([key, 0, result.rows[key]]);
        }
      }
      if (expected['T1||33199'] > 0 && !Object.hasOwn(expected, 'T1||33099')) {
        for (const key of ['T1||33099', 'SK428||58689']) {
          if (Object.hasOwn(result.rows, key)) differences.push([key, null, result.rows[key]]);
        }
      }
      if (input.netCapitalLosses && !Object.hasOwn(expected, 'T1||25300') && Object.hasOwn(result.rows, 'T1||25300')) {
        differences.push(['T1||25300', null, result.rows['T1||25300']]);
      }
    }
    const checks = {};
    const zeroRows = {};
    for (const [name, variant] of Object.entries(variants)) {
      const differences = changes(result, safeRun(variant), name);
      checks[name] = [];
      for (const change of differences) {
        if (zeroEquivalent.has(name) && change.length === 3 &&
            isBlankOrZero(change[1]) && isBlankOrZero(change[2])) {
          zeroRows[name] ??= [];
          zeroRows[name].push(change[0]);
        } else {
          checks[name].push(change);
        }
      }
    }
    const jointRows = joint && result.status === 'estimate' ? result.rows : undefined;
    process.stdout.write(`${JSON.stringify({
      status: result.status, reasons: result.reasons, shared, differences, onlyEngine, onlyOracle, checks, zeroRows, jointRows,
      childDisabilityCareReminder: result.childDisabilityCareReminder ?? false,
      t3CostBaseReminder: result.t3CostBaseReminder ?? false,
    })}\n`);
  }
} finally {
  await server.close();
}
