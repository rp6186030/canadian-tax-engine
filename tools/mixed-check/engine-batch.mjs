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
      return { status: answer.status, counts: answer.result.lines.filter(line => line.value.kind === 'count').map(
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

  function changes(base, variant) {
    if (base.status !== 'estimate' || variant.status !== 'estimate') {
      const signatures = result => (result.reasons ?? []).map(
        reason => reason.code ?? reason.message,
      ).sort().join('|');
      return base.status === variant.status && signatures(base) === signatures(variant)
        ? [] : [[base.status, variant.status, base.reasons, variant.reasons]];
    }
    return [...new Set([...Object.keys(base.rows), ...Object.keys(variant.rows)])]
      .filter(key => base.rows[key] !== variant.rows[key])
      .map(key => [key, base.rows[key] ?? null, variant.rows[key] ?? null]);
  }

  for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
    const { input, expected, counts, variants } = JSON.parse(line);
    const result = safeRun(input);
    let shared = 0;
    const differences = [];
    const onlyEngine = [];
    const onlyOracle = [];
    if (result.status === 'estimate') {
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
        }
      }
      for (const key of ['T1||167', 'T1||48400', 'T1||48500']) {
        if (Object.hasOwn(expected, key) && !Object.hasOwn(result.rows, key)) {
          differences.push([key, expected[key], null]);
        }
      }
      for (const [key, amount] of Object.entries(expected)) {
        if (!Object.hasOwn(result.rows, key) && amount !== 0) onlyOracle.push([key, amount]);
      }
    }
    const checks = Object.fromEntries(Object.entries(variants).map(
      ([name, variant]) => [name, changes(result, safeRun(variant))],
    ));
    process.stdout.write(`${JSON.stringify({
      status: result.status, reasons: result.reasons, shared, differences, onlyEngine, onlyOracle, checks,
    })}\n`);
  }
} finally {
  await server.close();
}
