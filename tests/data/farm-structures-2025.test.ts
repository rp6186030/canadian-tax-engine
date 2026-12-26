import { expect, test } from 'vitest';
import { values as v } from '../../data/2025/federal.json';
import { values as sk } from '../../data/2025/saskatchewan.json';

test('RC4060 pp.107–108 and T4002 CCA chart, including Class 8 silage buildings', () => {
  for (const [entry, number, rate] of [[v.rentalCcaRate6, '6', '10%'], [v.businessCcaRate8, '8', '20%']] as const) {
    expect(entry).toMatchObject({ kind: 'rate', rate, source: {
      form: 'T4002 (2025)', location: 'Rate by class, Class ' + number, dateChecked: '2026-12-24',
      url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-10.html',
    } });
  }
  // T2042 pp.5,9 and T1175 pp.2,5, T4002 ch.6 and Calculation A line 5.
  expect([v.farmCcaFactor.rate, v.farmCcaHalfYear.rate, v.businessCcaYearDays.multiplier,
    v.equipmentSaleFirstYear.multiplier, v.farmLandGainYears.multiplier]).toEqual(['50%', '50%', '365', '1972', '3']);
  // Schedule 3 p.4, T657 p.25 and T691 p.5 lines 87, 94, 96 and 98.
  expect([v.capitalGainsInclusionRate.rate, v.capitalGainsDeductionLimit.amount, v.minimumTaxCapitalGainsDeductionRate.rate,
    v.minimumTaxBasicExemption.amount, v.minimumTaxRate.rate, v.minimumTaxCreditRate.rate])
    .toEqual(['50%', '625000.00', '40%', '177882.00', '20.5%', '50%']);
  // SK428 p.3 lines 65 and 68, T1237 p.1 opening instructions.
  expect([sk.minimumTaxRate.rate, sk.farmCreditIncomeThreshold.amount]).toEqual(['50%', '53463.00']);
});
