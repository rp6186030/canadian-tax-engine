import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRateFile } from '../../engine/rate-file';

test('T4002 passenger vehicle definition, taxi use in the interest question', () => {
  expect(parseRateFile(federal).values['businessVehicleTaxiUseThreshold']).toMatchObject({
    kind: 'rate', rate: { text: '50%' }, source: {
      url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-2.html',
      form: 'T4002 (2025)', location: 'Definitions, Passenger vehicle, taxi exclusion', dateChecked: '2026-12-24',
    },
  });
});

test('T2125 E (25) Chart B uses the purchase year and divides the dollar limit by 30', () => {
  const { values } = parseRateFile(federal);
  const source = {
    url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf',
    form: 'T2125 E (25)', location: 'Page 7, Chart B amount 18 and footnote ***', dateChecked: '2026-12-24',
  };
  expect(values['businessVehicleInterestAfter2023']).toMatchObject({ kind: 'amount', amount: 35000, source });
  expect(values['businessVehicleInterest2001To2023']).toMatchObject({ kind: 'amount', amount: 30000, source });
  expect(values['businessVehicleInterestDays']).toMatchObject({ kind: 'multiplier', source,
    multiplier: { text: '30', numerator: 30, denominator: 1 } });
  expect(values['businessVehicleYearDays']).toMatchObject({ kind: 'multiplier',
    multiplier: { text: '365', numerator: 365, denominator: 1 }, source: {
      url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-5.html',
      form: 'T4002 (2025)', location: 'Chapter 3, line 9281, Interest, full-year example', dateChecked: '2026-12-24',
    } });
});
