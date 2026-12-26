// Keep test workers and the three independent TypeScript projects running together.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const checks = ['tsconfig.json', 'engine/tsconfig.json', 'ui/app/tsconfig.json']
  .map(project => ['typescript/bin/tsc', '-p', project]);
if (!process.argv.includes('--types')) checks.push(['vitest/vitest.mjs', 'run']);
await Promise.all(checks.map(([bin, ...args]) => new Promise((resolve, reject) => {
  const command = fileURLToPath(new URL('../../node_modules/' + bin, import.meta.url));
  const child = spawn(process.execPath, [command, ...args], { stdio: 'inherit' });
  child.on('error', reject);
  child.on('exit', code => {
    if (code !== 0) process.exitCode = 1;
    resolve();
  });
})));
