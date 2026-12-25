import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRateFile } from '../../engine/rate-file';

test('RC4060 p. 14 program deadlines are separate from the return and payment dates on p. 13', () => {
  const { values } = parseRateFile(federal);
  const source = { url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pub/rc4060/rc4060-25e.pdf',
    form: 'RC4060(E) Rev. 25', location: 'Page 14, Dates to remember', dateChecked: '2026-12-25' };
  expect(values['agriInitialDeadline']).toMatchObject({ kind: 'date', date: '2026-06-30', source });
  expect(values['agriFinalDeadline']).toMatchObject({ kind: 'date', date: '2026-09-30', source });
  expect([federal.values.businessFilingDate.date, federal.values.businessPaymentDate.date]).toEqual(['2026-06-15', '2026-04-30']);
});

test('T1175 note 8, RC4060 pp. 53–55 and T2042 Chart B reuse the existing factors and vehicle limits', () => {
  const v = federal.values;
  expect([v.farmCcaFactor.rate, v.businessCcaFactor12.rate, v.businessCcaFactor50Numerator.multiplier,
    v.businessCcaFactor50Denominator.multiplier, v.businessCcaFactor54Numerator.multiplier, v.businessCcaFactor54Denominator.multiplier])
    .toEqual(['50%', '0%', '9', '11', '7', '3']);
  expect([v.businessVehicleInterestAfter2023.amount, v.businessVehicleInterest2001To2023.amount, v.businessVehicleInterestDays.multiplier,
    v.leasePriceRate.rate, v.leaseList2025.amount, v.leaseMonthly2025.amount, v.vehicleLimit2025.amount, v.leaseDays.multiplier])
    .toEqual(['350.00', '300.00', '30', '85%', '44706.00', '1100.00', '38000.00', '30']);
});
