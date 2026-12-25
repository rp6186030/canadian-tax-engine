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

test('RC4060 pp. 52, 55, 65, 79, 89 and 108. Earlier leases, vehicle limits, depreciation and restricted losses', () => {
  const v = federal.values;
  expect([v.leaseList2024.amount, v.leaseList2023.amount, v.leaseList2022.amount, v.leaseListBefore2022.amount])
    .toEqual(['43529.00', '42353.00', '40000.00', '35294.00']);
  expect([v.leaseMonthly2024.amount, v.leaseMonthly2023.amount, v.leaseMonthly2022.amount, v.leaseMonthlyBefore2022.amount])
    .toEqual(['1050.00', '950.00', '900.00', '800.00']);
  expect([v.vehicleLimit2024.amount, v.vehicleLimit2023.amount, v.vehicleLimit2022.amount, v.vehicleLimitBefore2022.amount])
    .toEqual(['37000.00', '36000.00', '34000.00', '30000.00']);
  expect([v.leaseDeposit.amount, v.vehicleLimit54.amount, v.vehicleGst.rate, v.vehiclePst.rate])
    .toEqual(['1000.00', '61000.00', '5%', '6%']);
  expect([v.rentalCcaRate6.rate, v.businessCcaRate8.rate, v.businessCcaRateVehicle.rate, v.businessCcaRate12.rate,
    v.farmCcaRate16.rate, v.businessCcaRate50.rate, v.businessCcaYearDays.multiplier, v.businessCcaToolLimit.amount])
    .toEqual(['10%', '20%', '30%', '100%', '40%', '55%', '365', '500.00']);
  expect([v.restrictedFarmLossBase.amount, v.restrictedFarmLossRate.rate, v.restrictedFarmLossThreshold.amount,
    v.restrictedFarmLossMaximum.amount, v.restrictedFarmLossCarrybackYears.multiplier, v.restrictedFarmLossCarryforwardYears.multiplier])
    .toEqual(['2500.00', '50%', '32500.00', '17500.00', '3', '20']);
});
