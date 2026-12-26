import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { SECTION_IDS } from '../engine/input/sections/index';
import { QUESTIONS } from '../engine/input/scope';

// The offline snapshot is a design reference. The live app reads current wording
// and fields. Check exact snapshot freshness manually with generate.mjs --check.
test('every engine section and scope question has a preview route or an explicit notice', () => {
  const read = (file: string) => readFileSync(new URL('../ui/design/' + file, import.meta.url), 'utf8');
  const table = read('README.md');
  const snapshot = read('preview.js');
  const preview: {
    fields: Record<string, unknown>;
    noScreenYet: Record<string, string>;
    checks: Record<string, unknown>;
    sections: { ids: string[] }[];
  } = JSON.parse(snapshot.slice(snapshot.indexOf('{'), snapshot.lastIndexOf('}') + 1));
  const missing = [];
  for (const id of SECTION_IDS) {
    const row = '| `' + id + '` | ';
    if (!Object.hasOwn(preview.fields, id) || !table.includes(row)) missing.push(id);
    if (Object.hasOwn(preview.noScreenYet, id))
      expect(table).toContain(row + 'Not covered yet · ' + preview.noScreenYet[id]);
  }
  const routed = new Set(['livedOutsideSaskatchewanAtEndOf2024', ...preview.sections.flatMap(group => group.ids)]);
  for (const id of Object.keys(QUESTIONS)) {
    if (!routed.has(id) || !Object.hasOwn(preview.checks, id) || !table.includes('| `questions.' + id + '` | '))
      missing.push('questions.' + id);
  }
  expect(missing, 'Missing preview sections or scope questions').toEqual([]);
});
