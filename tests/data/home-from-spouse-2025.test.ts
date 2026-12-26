import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRateFile } from '../../engine/rate-file';

test('folio S6-F4-C1 1.2 allows 36 months after death or a permitted extension', () => {
  expect(parseRateFile(federal).values['homeRolloverMonths']).toMatchObject({
    kind: 'multiplier', multiplier: { text: '36', numerator: 36, denominator: 1 },
    source: {
      url: 'https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-6-trusts/folio-4-testamentary-trusts/income-tax-folio-s6-f4-c1-testamentary-spouse-common-law-partner-trusts.html',
      form: 'CRA Income Tax Folio S6-F4-C1', location: 'Paragraph 1.2, subsection 70(6)', dateChecked: '2026-12-25',
    },
  });
});
