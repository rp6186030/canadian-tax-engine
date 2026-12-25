import { expect, test } from 'vitest';
import sk from '../../data/2025/saskatchewan.json';

// SK428 page 1. Row 16 caps row 14 less row 15. Row 18 multiplies box 58209.
test.each([
  ['eligibleDependantBase', '21440.00', 58160, 14],
  ['eligibleDependantMaximum', '19491.00', 58160, 16],
  ['dependentChildAmount', '7704.00', 58210, 18],
] as const)('SK428 %s', (name, amount, line, row) => {
  expect(sk.values[name]).toMatchObject({ kind: 'amount', amount, source: {
    url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf',
    form: '5008-C E (25)', location: `Page 1, line ${line}, row ${row}`, dateChecked: '2026-12-24',
  } });
});
