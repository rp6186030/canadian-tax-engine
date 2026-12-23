// Issue 67 regression proof. Only generated entries; never opens tests/returns or another branch.
// Run: node scripts/compare-t4.mjs [baseline-ref, default origin/main]
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const ref = process.argv[2] ?? 'origin/main';
const commit = execFileSync('git', ['rev-parse', '--verify', `${ref}^{commit}`], { cwd: root, encoding: 'utf8' }).trim();
const temporary = mkdtempSync(join(tmpdir(), 'brighttax-67-comparison-'));
const servers = [];
try {
  // Export just engine/data from the named commit, not a worktree or any return answers.
  const archive = execFileSync('git', ['archive', commit, 'engine', 'data'], { cwd: root, maxBuffer: 20 * 1024 * 1024 });
  execFileSync('tar', ['-x', '-C', temporary], { input: archive });
  writeFileSync(join(temporary, 'package.json'), JSON.stringify({ type: 'module' }));
  async function load(directory) {
    const server = await createServer({ root: directory, configFile: false, logLevel: 'error', appType: 'custom',
      server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
    servers.push(server);
    const { calculateReturn } = await server.ssrLoadModule('/engine/return.ts');
    const { parseRateFile } = await server.ssrLoadModule('/engine/rate-file.ts');
    const { NO_ENTRIES } = await server.ssrLoadModule('/engine/input/sections/index.ts');
    const { QUESTIONS } = await server.ssrLoadModule('/engine/input/scope.ts');
    const rate = name => parseRateFile(JSON.parse(readFileSync(join(directory, 'data/2025', `${name}.json`), 'utf8')));
    return { calculateReturn, NO_ENTRIES, QUESTIONS, rates: { federal: rate('federal'), saskatchewan: rate('saskatchewan') } };
  }
  const baseline = await load(temporary);
  const changed = await load(root);
  // Fixed seed makes every comparison reproducible. This generates test inputs, not tax answers.
  let seed = 67;
  const random = maximum => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed % maximum; };
  const money = cents => `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
  const amount = maximum => money(random(maximum));
  const optional = maximum => random(3) === 0 ? null : amount(maximum);
  const results = { estimate: 0, unsupported: 0, invalid: 0 };
  for (let index = 0; index < 2800; index++) {
    const birthYear = index < 2500 ? 1961 + random(46) : [2008, 2007, 1960, 1955, 1954][index % 5];
    const birthMonth = 1 + random(12);
    const input = {
      ...baseline.NO_ENTRIES, taxYear: 2025, birthYear, birthMonth, maritalStatus: 'single',
      hasDependants: false, residentOfSaskatchewanAllYear: true,
      questions: Object.fromEntries(Object.keys(baseline.QUESTIONS).map(id => [id, false])),
      t4Slips: Array.from({ length: 1 + random(4) }, () => ({
        box10: ['SK', 'AB', 'ON'][random(3)], box14: amount(50_000_001),
        box16: optional(500_001), box16A: optional(60_001), box18: optional(200_001),
        box20: optional(500_001), box22: optional(15_000_001),
        box24: optional(10_000_001), box26: optional(10_000_001),
        box28: { cppQpp: random(4) === 0, ei: random(4) === 0, ppip: false },
        box44: optional(100_001), box46: optional(100_001), box52: optional(100_001),
        box55: null, hasOtherBoxesOrCodes: false,
      })),
      otherInterest: random(2) ? { creditedNotReceived: amount(100_001), onTaxRefund: amount(10_001), noSlip: amount(10_000_001) } : null,
      taxInstalments: optional(5_000_001),
      politicalContributions: random(2) ? { federal: amount(200_001), saskatchewan: amount(200_001) } : null,
      rrsp: random(2) ? { unusedContributions: amount(300_001), contributionsMar4ToDec31of2025: amount(500_001),
        contributionsJan1ToMar2of2026: amount(200_001), deductionLimit: amount(1_000_001), amountToDeduct: null } : null,
    };
    if ('dividendsWithoutSlip' in baseline.NO_ENTRIES) {
      input.dividendsWithoutSlip = random(2) ? { eligible: amount(5_000_001), other: amount(5_000_001) } : null;
    }
    const before = baseline.calculateReturn(input, baseline.rates);
    const after = changed.calculateReturn(input, changed.rates);
    assert.deepStrictEqual(after, before, `Complete result differs for generated case ${index}, initial seed 67`);
    results[before.status]++;
  }
  assert.ok(results.estimate >= 2000, `Expected at least 2,000 estimates, got ${results.estimate}`);
  console.log(JSON.stringify({ baseline: commit, seed: 67, comparisons: 2800, results, completeResultsIdentical: true }, null, 2));
} finally {
  for (const server of servers) await server.close();
  rmSync(temporary, { recursive: true, force: true });
}
