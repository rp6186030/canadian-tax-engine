import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRateFile } from '../../engine/rate-file';

const { values } = parseRateFile(federal);
const dateChecked = '2026-12-24';
const form = { dateChecked, form: 'T2125 E (25)', url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf' };
const guide = (page: number, location: string) => ({ dateChecked, form: 'T4002 (2025)',
  url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-' + page + '.html', location });

test('T2125 Area A and T4002, vehicle classes and conditions', () => {
  expect(values['vehicleGoodsUse']).toMatchObject({ kind: 'rate', rate: { text: '50%' },
    source: guide(5, 'Chapter 3, Vehicle definitions, pickups and vans') });
  expect(values['vehicleFreightRating']).toMatchObject({ kind: 'multiplier', multiplier: { numerator: 11788, denominator: 1 },
    source: guide(6, 'Chapter 4, Class 16 (40%)') });
  const source = { ...form, location: 'Page 8, endnote 8, Area A column 17' };
  expect(values['businessCcaFactorVehicle']).toMatchObject({ kind: 'rate', rate: { text: '50%' }, source });
  expect(values['businessCcaFactor54Numerator']).toMatchObject({ kind: 'multiplier', multiplier: { numerator: 7, denominator: 1 }, source });
  expect(values['businessCcaFactor54Denominator']).toMatchObject({ kind: 'multiplier', multiplier: { numerator: 3, denominator: 1 }, source });
  expect(values['businessCcaRateVehicle']).toMatchObject({ kind: 'rate', rate: { text: '30%' },
    source: guide(6, 'Chapter 4, Classes 10, 10.1 and 54') });
  expect(values['vehicleLimit54']).toMatchObject({ kind: 'amount', amount: 6100000, source: guide(6, 'Chapter 4, Class 54 (30%)') });
  expect(values['vehicleBattery']).toMatchObject({ kind: 'multiplier', multiplier: { numerator: 7, denominator: 1 },
    source: guide(2, 'Definitions, Zero-emission vehicle') });
  expect(values['vehiclePassengerUse']).toMatchObject({ kind: 'rate', rate: { text: '90%' },
    source: guide(6, 'Chapter 4, Grants, subsidies, and rebates') });
  expect(values['leaseDeposit']).toMatchObject({ kind: 'amount', amount: 100000,
    source: guide(5, 'Chapter 3, line 9281, Repayments and imputed interest') });
});

test('sales taxes on the prescribed amounts, list price fraction and day divisor', () => {
  expect(values['vehicleGst']).toMatchObject({ kind: 'rate', rate: { text: '5%' },
    source: { ...form, location: 'Page 8, Chart C, instruction above amount 24' } });
  expect(values['vehiclePst']).toMatchObject({ kind: 'rate', rate: { text: '6%' }, source: {
    dateChecked, url: 'https://www.saskatchewan.ca/business/taxes-licensing-and-reporting/provincial-taxes-policies-and-bulletins/provincial-sales-tax',
    form: 'Provincial Sales Tax', location: 'Provincial Sales Tax, opening paragraph' } });
  expect(values['leasePriceRate']).toMatchObject({ kind: 'rate', rate: { text: '85%' },
    source: { ...form, location: 'Page 8, Chart C, amount 24' } });
  expect(values['leaseDays']).toMatchObject({ kind: 'multiplier', multiplier: { numerator: 30, denominator: 1 },
    source: { ...form, location: 'Page 8, Chart C, amount 25' } });
});

test.each([
  ['2025', 'leaseList2025', 4470600, 'leaseMonthly2025', 110000, 'vehicleLimit2025', 3800000],
  ['2024', 'leaseList2024', 4352900, 'leaseMonthly2024', 105000, 'vehicleLimit2024', 3700000],
  ['2023', 'leaseList2023', 4235300, 'leaseMonthly2023', 95000, 'vehicleLimit2023', 3600000],
  ['2022', 'leaseList2022', 4000000, 'leaseMonthly2022', 90000, 'vehicleLimit2022', 3400000],
  ['before 2022', 'leaseListBefore2022', 3529400, 'leaseMonthlyBefore2022', 80000, 'vehicleLimitBefore2022', 3000000],
] as const)('Chart C and notes 11 to 13, %s', (year, list, floor, monthly, limit, price, capital) => {
  for (const [id, amount, row, note] of [[list, floor, 24, 11], [monthly, limit, 25, 12], [price, capital, 27, 13]] as const) {
    const location = year === '2025' ? 'Page 8, Chart C, amount ' + row : `Page 9, endnote ${note}, leases entered into ${year}`;
    expect(values[id]).toMatchObject({ kind: 'amount', amount, source: { ...form, location } });
  }
});
