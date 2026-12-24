import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRateFile } from '../../engine/rate-file';

test('Guide T4036 line 8710 spreads qualifying fees over five years by default', () => {
  expect(parseRateFile(federal).values['rentalLoanFeeRate']).toMatchObject({
    kind: 'rate', rate: { text: '20%' }, source: {
      url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html',
      form: 'T4036(E) Rev. 25', location: 'Chapter 3, line 8710, loan fees', dateChecked: '2026-12-23',
    },
  });
});
