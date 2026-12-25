import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { test } from 'vitest';

test('the offline design covers the current engine questions and agrees with hand-worked samples', () => {
  const check = fileURLToPath(new URL('../ui/design/coverage.test.mjs', import.meta.url));
  execFileSync(process.execPath, ['--test', check], { stdio: 'inherit' });
}, 30000);
