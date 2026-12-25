import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';

// Read from T2222 E (25), including the 365 calendar days of 2025.
test.each([
  ['northernDayA', 'amount', '11.00', 'Page 7, lines 1 and 2'],
  ['northernDayB', 'amount', '5.50', 'Page 7, lines 6 and 7'],
  ['northernIncomeLimit', 'rate', '20%', 'Page 7, line 12'],
  ['northernTravelB', 'rate', '50%', 'Page 8, line 15'],
  ['northernStandard', 'amount', '1200.00', 'Page 8, Chart A row C'],
  ['northernYearDays', 'multiplier', '365', 'Page 7, lines 1 and 6, days in 2025'],
  ['northernOtherTrips', 'multiplier', '2', 'Page 2, Number of trips you can claim'],
  ['northernMonths', 'multiplier', '6', 'Page 1, Determine if you qualify'],
  ['northernSiteKm', 'multiplier', '30', 'Page 1, Special work site'],
  ['northernPopulation', 'multiplier', '40000', 'Page 1, Special work site'],
  ['northernChildAge', 'multiplier', '18', 'Page 2, Determine who an eligible family member is'],
] as const)('T2222 %s', (key, kind, value, location) => {
  expect(federal.values[key]).toMatchObject({ kind, [kind]: value, source: {
    url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2222/t2222-25e.pdf',
    form: 'T2222 E (25)', location, dateChecked: '2026-12-25',
  } });
});
