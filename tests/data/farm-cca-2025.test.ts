import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRateFile } from '../../engine/rate-file';

const { values } = parseRateFile(federal);
const chapter = { form: 'T4002 (2025)', dateChecked: '2026-12-25',
  url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-6.html', location: 'Chapter 4, Class 16, freight trucks' };

test('T4002 chart and Chapter 4, farm class rates and freight truck limits', () => {
  expect(values['farmCcaRate16']).toMatchObject({ kind: 'rate', rate: { text: '40%' }, source: {
    ...chapter, url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-10.html', location: 'Rate by class, Class 16' } });
  expect(federal.values.farmCcaFreightDate).toMatchObject({ kind: 'date', date: '1991-12-06', source: chapter });
  expect(values['vehicleFreightRating']).toMatchObject({ kind: 'multiplier', multiplier: { numerator: 11788, denominator: 1 }, source: { ...chapter, dateChecked: '2026-12-24', location: 'Chapter 4, Class 16 (40%)' } });
  const v = federal.values;
  expect([v.rentalCcaRate6.rate, v.businessCcaRate8.rate, v.businessCcaRateVehicle.rate, v.businessCcaRate12.rate,
    v.businessCcaRate50.rate, v.businessCcaToolLimit.amount, v.businessCcaYearDays.multiplier])
    .toEqual(['10%', '20%', '30%', '100%', '55%', '500.00', '365']);
});

test('T2042 column 17 factors and the separate column 18 adjustment', () => {
  const source = { url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2042/t2042-25e.pdf', form: 'T2042 E (25)', dateChecked: '2026-12-25' };
  expect(values['farmCcaFactor']).toMatchObject({ kind: 'rate', rate: { text: '50%' },
    source: { ...source, location: 'Page 9, endnote 8, Area A column 17' } });
  expect(values['farmCcaHalfYear']).toMatchObject({ kind: 'rate', rate: { text: '50%' },
    source: { ...source, location: 'Page 5, Area A column 18' } });
  const v = federal.values;
  expect([v.businessCcaFactor12.rate, v.businessCcaFactor50Numerator.multiplier, v.businessCcaFactor50Denominator.multiplier])
    .toEqual(['0%', '9', '11']);
});
