import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRateFile } from '../../engine/rate-file';

const { values } = parseRateFile(federal);
test('T4036 Calculation A, T776 Area A and Schedule 3', () => {
  expect(values['rentalLandGainYears']).toMatchObject({ kind: 'multiplier', multiplier: { numerator: 3, denominator: 1 },
    source: { form: 'T4036 (2025)', location: 'Chapter 4, Disposing of a building, Calculation A line 5',
      url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html',
      dateChecked: '2026-12-25' } });
  expect(values['rentalCcaHalfYear']).toMatchObject({ kind: 'rate', rate: { text: '50%' },
    source: { form: 'T776 E (25)', location: 'Page 3, Area A column 18',
      url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf', dateChecked: '2026-12-25' } });
  for (const [key, text] of Object.entries({ rentalCcaRate1: '4%', rentalCcaRate3: '5%', rentalCcaRate6: '10%',
    businessCcaRate8: '20%', businessCcaRate12: '100%', rentalCcaFactor: '50%', rentalCcaFactor12: '0%',
    capitalGainsInclusionRate: '50%' })) expect(values[key]).toMatchObject({ rate: { text } });
  for (const [key, numerator] of Object.entries({ homeHoldingDays: 365, homeSeparationDays: 90,
    homeRelocationKm: 40, propertyLossWindowDays: 30 })) expect(values[key]).toMatchObject({ multiplier: { numerator, denominator: 1 } });
});
