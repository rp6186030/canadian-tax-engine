import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRateFile } from '../../engine/rate-file';

test('T4002 chapter 5, restricted farm loss calculation and carry periods', () => {
  const { values } = parseRateFile(federal);
  const source = { form: 'T4002 (2025)', dateChecked: '2026-12-25',
    url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-8.html', location: 'Chapter 5, How to calculate your restricted farm loss' };
  for (const [id, amount] of [['restrictedFarmLossBase', 250000], ['restrictedFarmLossThreshold', 3250000], ['restrictedFarmLossMaximum', 1750000]] as const) {
    expect(values[id]).toMatchObject({ kind: 'amount', amount, source });
  }
  expect(values['restrictedFarmLossRate']).toMatchObject({ kind: 'rate', rate: { text: '50%' }, source });
  for (const [id, numerator] of [['restrictedFarmLossCarrybackYears', 3], ['restrictedFarmLossCarryforwardYears', 20]] as const) {
    expect(values[id]).toMatchObject({ kind: 'multiplier', multiplier: { numerator, denominator: 1 },
      source: { ...source, location: 'Chapter 5, Applying your 2025 restricted farm loss' } });
  }
});
