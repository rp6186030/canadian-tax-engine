import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRateFile } from '../../engine/rate-file';

test('T2125 E (25) Area A column 18 takes half the positive remainder', () => {
  expect(parseRateFile(federal).values['businessCcaHalfYear']).toEqual({
    kind: 'rate', rate: expect.objectContaining({ text: '50%' }),
    description: 'T2125 half-year adjustment on eligible net additions',
    source: {
      url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf',
      form: 'T2125 E (25)', location: 'Page 5, Area A column 18', dateChecked: '2026-12-25',
    },
  });
});

test('T4002 chart, Area A note 8 and Schedule 3 line 23', () => {
  const v = federal.values;
  expect([v.businessCcaToolLimit.amount, v.businessCcaYearDays.multiplier]).toEqual(['500.00', '365']);
  expect([v.businessCcaRate8.rate, v.businessCcaRateVehicle.rate, v.businessCcaRate12.rate,
    v.farmCcaRate16.rate, v.businessCcaRate50.rate]).toEqual(['20%', '30%', '100%', '40%', '55%']);
  expect([v.businessCcaFactor8.rate, v.farmCcaFactor.rate, v.businessCcaFactor12.rate,
    v.businessCcaFactor50Numerator.multiplier, v.businessCcaFactor50Denominator.multiplier,
    v.farmCcaHalfYear.rate, v.capitalGainsInclusionRate.rate]).toEqual(['50%', '50%', '0%', '9', '11', '50%', '50%']);
});

test('T4002 chapter 6 sends earlier purchases to Form T1105', () => {
  expect(parseRateFile(federal).values['equipmentSaleFirstYear']).toMatchObject({
    kind: 'multiplier', multiplier: { numerator: 1972, denominator: 1 },
    source: { form: 'T4002 (2025)', dateChecked: '2026-12-25',
      url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-9.html',
      location: 'Chapter 6, If you sold in 2025 capital property that you owned before 1972' },
  });
});
