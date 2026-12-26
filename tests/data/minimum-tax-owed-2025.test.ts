import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { parseRateFile } from '../../engine/rate-file';

test('T691 Part 8 and CRA line 40427 allow seven years, 2018 to 2024', () => {
  expect(parseRateFile(federal).values['minimumTaxCarryforwardYears']).toMatchObject({
    kind: 'multiplier', multiplier: { text: '7' }, source: {
      url: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-40427-minimum-tax-carryover.html',
      form: 'CRA line 40427 (2025)', location: 'Who can claim this credit, carry-forward period', dateChecked: '2026-12-25',
    },
  });
});

test('SK428 uses the same percentage for the carryover and additional tax', () => {
  expect(parseRateFile(sk).values['minimumTaxRate']).toMatchObject({
    kind: 'rate', rate: { text: '50%' }, source: {
      url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf',
      form: '5008-C E (25)', location: 'Page 3, Part C, lines 65 and 68', dateChecked: '2026-12-25',
    },
  });
});
