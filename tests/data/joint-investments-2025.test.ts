// Same rates for each owner's share. Printed 2025 worksheets checked 2026-12-25.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';

test('joint shares use the existing 2025 investment rates and thresholds', () => {
  const f = federal.values;
  const s = sk.values;
  // 5000-D1 p1 rows 12/15 and p8 rows 6/7. Only amounts without slips.
  expect([f.dividendEligibleGrossUp.grossUpRate, f.dividendOtherGrossUp.grossUpRate,
    f.dividendOtherCreditRate.rate, f.dividendEligibleCreditRate.rate]).toEqual(['138%', '115%', '9.0301%', '15.0198%']);
  // 5008-D p3 rows 1/2 use taxable amounts from both sources.
  expect([s.dividendOtherCreditRate.rate, s.dividendEligibleCreditRate.rate]).toEqual(['2.519%', '11%']);
  // Schedule 3 p4 row 23. T2209 p1 property limit and country threshold.
  expect(f.capitalGainsInclusionRate.rate).toBe('50%');
  expect([f.foreignPropertyTaxRate.rate, f.foreignTaxCountryThreshold.amount]).toEqual(['15%', '200.00']);
  // T691 p5 rows 84, 85, 94, 96, 98, 99 and p7 rows 5, 7.
  expect([f.minimumTaxOtherDividendRate.rate, f.minimumTaxEligibleDividendRate.rate,
    f.minimumTaxBasicExemption.amount, f.minimumTaxRate.rate, f.minimumTaxCreditRate.rate,
    f.minimumTaxDonationRate.rate, f.minimumTaxForeignIncomeRate.rate, f.minimumTaxForeignTaxRate.rate])
    .toEqual(['13.0435%', '27.5362%', '177882.00', '20.5%', '50%', '80%', '20.5%', '66.6666%']);
});
