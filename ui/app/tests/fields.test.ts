import { execFileSync } from 'node:child_process';
import { expect, test } from 'vitest';
import { SECTION_IDS } from '../../../engine/input/sections';
import { fields, fieldAt, personal } from '../fields';

test('every registered section has a reviewed raw shape', () => {
  expect(Object.keys(fields).filter(k => k !== 'questions' && !(k in personal)).sort())
    .toEqual(SECTION_IDS.filter(k => !(k in personal)).sort());
});

test('a new engine field needs a screen path or a documented conversion', () => {
  // Use only the design tool that walks the current TypeScript TaxInput.
  // No preview data or design code goes in the app.
  const schema = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e',
    'import { fields } from "./ui/design/fields.mjs"; console.log(JSON.stringify(fields))'], { encoding: 'utf8' }));
  const computed = new Set(['lateT4a', 'taxYear', 'homeSales.0.index', 'farmLandSales.0.gain',
    'farmLandSales.0.path', 'farmCca.classes.0.dispositions.0.path', 'rentalIncome.cca.coOwned', 'rentalIncome.cca.classes.0.dispositions.0.path',
    'capitalGainsDeduction.history.0']);
  function visit(path: string, type: unknown) {
    if (computed.has(path)) return;
    if (path === 'rentalIncome.cca.classes.0.sales') path = 'rentalIncome.cca.classes.0';
    if (path) expect(fieldAt(path), path).toBeDefined();
    if (type && typeof type === 'object' && !Array.isArray(type)) {
      for (const [key, child] of Object.entries(type)) visit((path ? path + '.' : '') + (key === 'repeat' ? '0' : key), child);
    }
  }
  visit('', schema);
});
