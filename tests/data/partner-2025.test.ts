import { expect, test } from 'vitest';
import sk from '../../data/2025/saskatchewan.json';

// 5008-C E (25) page 1. Row 11 prints the base and row 13 caps the difference.
test.each([
  ['partnerBase', '21440.00', 11],
  ['partnerMaximum', '19491.00', 13],
] as const)('SK428 line 58120 %s', (name, amount, row) => {
  expect(sk.values[name]).toMatchObject({ kind: 'amount', amount, source: {
    url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf',
    form: '5008-C E (25)', location: `Page 1, line 58120, row ${row}`, dateChecked: '2026-12-24',
  } });
});
