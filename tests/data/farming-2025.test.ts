// Checked 2026-12-25. T2042 uses the existing T2125 equipment and vehicle data.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRateFile } from '../../engine/rate-file';

const { values } = parseRateFile(federal);
test('T4002 line 9820 and T2042 Area A column 20, shared CCA classes', () => {
  expect(values['businessCcaToolLimit']).toMatchObject({ kind: 'amount', amount: 50000, source: { form: 'T4002 (2025)' } });
  for (const [key, text] of Object.entries({ '8': '20%', '12': '100%', '50': '55%', Vehicle: '30%' })) {
    expect(values['businessCcaRate' + key]).toMatchObject({ kind: 'rate', rate: { text }, source: { form: 'T4002 (2025)' } });
  }
  expect(values['businessCcaYearDays']).toMatchObject({ multiplier: { numerator: 365, denominator: 1 } });
});

test('T2042 p9 note 8, column 17 for 2025 purchases', () => {
  for (const [key, text] of Object.entries({ '8': '50%', '12': '0%', Vehicle: '50%' })) {
    expect(values['businessCcaFactor' + key]).toMatchObject({ kind: 'rate', rate: { text } });
  }
  for (const [key, n, d] of [['50', 9, 11], ['54', 7, 3]] as const) {
    expect(values['businessCcaFactor' + key + 'Numerator']).toMatchObject({ multiplier: { numerator: n, denominator: 1 } });
    expect(values['businessCcaFactor' + key + 'Denominator']).toMatchObject({ multiplier: { numerator: d, denominator: 1 } });
  }
});

test('T2042 p8, Charts B and C and p9 notes 11–13', () => {
  expect(values['businessVehicleInterestAfter2023']).toMatchObject({ amount: 35000 });
  expect(values['businessVehicleInterest2001To2023']).toMatchObject({ amount: 30000 });
  for (const key of ['businessVehicleInterestDays', 'leaseDays']) {
    expect(values[key]).toMatchObject({ multiplier: { numerator: 30, denominator: 1 } });
  }
  expect(values['vehicleLimit54']).toMatchObject({ amount: 6100000 });
  expect(values['leaseDeposit']).toMatchObject({ amount: 100000 });
  expect(values['vehiclePassengerUse']).toMatchObject({ rate: { text: '90%' } });
  for (const key of ['vehicleGoodsUse', 'businessVehicleTaxiUseThreshold']) {
    expect(values[key]).toMatchObject({ rate: { text: '50%' } });
  }
  for (const [key, numerator] of [['vehicleBattery', 7], ['vehicleFreightRating', 11788], ['businessVehicleYearDays', 365]] as const) {
    expect(values[key]).toMatchObject({ multiplier: { numerator, denominator: 1 } });
  }
  expect(values['vehicleGst']).toMatchObject({ rate: { text: '5%' } });
  expect(values['vehiclePst']).toMatchObject({ rate: { text: '6%' } });
  expect(values['leasePriceRate']).toMatchObject({ rate: { text: '85%' } });
  for (const [year, list, monthly, limit] of [
    ['2025', 4470600, 110000, 3800000], ['2024', 4352900, 105000, 3700000], ['2023', 4235300, 95000, 3600000],
    ['2022', 4000000, 90000, 3400000], ['Before2022', 3529400, 80000, 3000000],
  ] as const) {
    expect(values['leaseList' + year]).toMatchObject({ amount: list });
    expect(values['leaseMonthly' + year]).toMatchObject({ amount: monthly });
    expect(values['vehicleLimit' + year]).toMatchObject({ amount: limit });
  }
});
