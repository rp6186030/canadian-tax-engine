import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRateFile } from '../../engine/rate-file';

test('T4002 ch.4 Calculation A and ordinary buildings, RC4060 pp.65, 73–74, 85 and 108', () => {
  const { values } = parseRateFile(federal);
  expect(values['farmLandGainYears']).toMatchObject({ kind: 'multiplier', multiplier: { numerator: 3, denominator: 1 },
    source: { form: 'T4002 (2025)', dateChecked: '2026-12-26',
      url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-6.html',
      location: 'Chapter 4, Special rules for disposing of a building, Calculation A line 5' } });
  expect(values['farmClass1AfterYear']).toMatchObject({ multiplier: { numerator: 1987, denominator: 1 },
    source: { location: 'Chapter 4, Class 1 (4%)', dateChecked: '2026-12-26' } });
  const v = federal.values;
  expect([v.rentalCcaRate1.rate, v.rentalCcaRate3.rate, v.rentalCcaRate6.rate, v.businessCcaYearDays.multiplier])
    .toEqual(['4%', '5%', '10%', '365']);
  // T2042 pp.5,9 and T1175 pp.2,5 columns 17–18, Schedule 3 p.4, T657 p.25, T691 p.5.
  expect([v.farmCcaFactor.rate, v.farmCcaHalfYear.rate, v.capitalGainsInclusionRate.rate,
    v.capitalGainsDeductionLimit.amount, v.minimumTaxCapitalGainsDeductionRate.rate])
    .toEqual(['50%', '50%', '50%', '625000.00', '40%']);
});
