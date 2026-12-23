// Runs one return file through the engine and prints every line: npm run try -- <file.json>
// Only for checking by hand. It holds no tax math.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const file = process.argv[2] ?? 'docs/examples/one-job.json';
const readJson = path => {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    // Never print the file's contents: they may be private.
    console.error(error.code === 'ENOENT' ? `There is no file at ${path}.` : `${path} is not valid JSON. Look for a missing comma or quote.`);
    process.exit(1);
  }
};

const server = await createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
try {
  const load = path => server.ssrLoadModule(path);
  const { calculateReturn } = await load('/engine/return.ts');
  const { parseRateFile } = await load('/engine/rate-file.ts');
  const { formatDollars } = await load('/engine/money.ts');
  const { NO_ENTRIES } = await load('/engine/input/sections/index.ts');
  const { QUESTIONS } = await load('/engine/input/scope.ts');

  const { t4Slips = [], questions = {}, ...mine } = readJson(file);
  const blankT4 = {
    box16: null, box16A: null, box18: null, box20: null, box22: null, box24: null, box26: null, box44: null, box52: null, box55: null,
    box28: { cppQpp: false, ei: false, ppip: false }, hasOtherBoxesOrCodes: false,
  };
  const entries = {
    ...NO_ENTRIES,
    taxYear: 2025, maritalStatus: 'single', hasDependants: false, residentOfSaskatchewanAllYear: true,
    questions: { ...Object.fromEntries(Object.keys(QUESTIONS).map(id => [id, false])), ...questions },
    t4Slips: t4Slips.map(slip => ({ ...blankT4, ...slip })),
    ...mine,
  };
  const rates = name => parseRateFile(readJson(`${root}data/2025/${name}.json`));
  const answer = calculateReturn(entries, { federal: rates('federal'), saskatchewan: rates('saskatchewan') });

  if (answer.status === 'invalid') {
    console.log('NO NUMBER: something in the file needs fixing.\n');
    for (const { field, message } of answer.problems) console.log(`- ${field}: ${message}`);
  } else if (answer.status === 'unsupported') {
    console.log('NO NUMBER: the engine does not cover this yet.\n');
    for (const { field, message, cra } of answer.reasons) console.log(`- ${field}: ${message} (${cra})`);
  } else {
    const { lines } = answer.result;
    let form = '';
    for (const { ref, label, value, working } of lines) {
      const heading = ref.part === undefined ? ref.form : `${ref.form}, ${ref.part}`;
      if (heading !== form) console.log(`\n=== ${form = heading} ===`);
      console.log(`${ref.line.padEnd(6)} ${(value.kind === 'money' ? formatDollars(value.amount) : String(value.count)).padStart(14)}  ${label}\n${' '.repeat(23)}How: ${working}`);
    }
    console.log(`\n=== Check these too ===\n${answer.checklist.map(({ message }) => `- ${message}`).join('\n')}`);
    console.log('\nEvery question you did not answer in the file was taken as "no", and every slip or claim you left out as "none".');
    const at = line => lines.find(({ ref }) => ref.form === 'T1' && ref.line === line)?.value.amount ?? 0;
    console.log('\n=== Result (an estimate only) ===');
    console.log(at('48400') > 0 ? `Refund: ${formatDollars(at('48400'))}` : `Balance owing: ${formatDollars(at('48500'))}`);
  }
} finally {
  await server.close();
}
