import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRate } from '../../engine/rate';
import { parseRateFile } from '../../engine/rate-file';

test('T4002 chapter 5 carryforward for losses after 2005 and T691 row 79', () => {
  const { values } = parseRateFile(federal);
  const source = {
    url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-8.html',
    form: 'T4002 (2025)', location: 'Chapter 5, Non-capital losses', dateChecked: '2026-12-24',
  };
  expect(values['nonCapitalLossCarryforwardYears']).toMatchObject({ kind: 'multiplier', multiplier: { text: '20' }, source });
  expect(values['nonCapitalLossExtensionAfter']).toMatchObject({ kind: 'date', date: '2005-12-31', source });
  expect(values['minimumTaxAddBackRate']).toMatchObject({
    kind: 'rate', rate: parseRate('50%'),
    source: {
      url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf',
      form: 'T691 E (25)', location: 'Page 4, Part 1, line 79', dateChecked: '2026-12-23',
    },
  });
});
