import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

process.chdir(import.meta.dirname);
process.chdir('../..');

test('every engine section and question is mapped and current', () => {
  execFileSync(process.execPath, ['ui/design/generate.mjs', '--check'], { stdio: 'inherit' });
  const map = readFileSync('ui/design/README.md', 'utf8');
  const snapshot = readFileSync('ui/design/preview.js', 'utf8');
  const { fields, prompts, checks } = JSON.parse(
    snapshot.slice(snapshot.indexOf('{'), snapshot.lastIndexOf('}') + 1),
  );
  for (const key of [
    ...Object.keys(fields).filter((key) => key !== 'questions'),
    ...Object.keys(checks).map((key) => 'questions.' + key),
    ...Object.values(prompts).flatMap(Object.keys),
  ]) {
    assert(map.includes('| `' + key + '` | '), 'Missing ' + key);
  }
});
