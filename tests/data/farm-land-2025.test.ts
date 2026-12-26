import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';

const pdf = (id: string) => 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/' + id + '/' + id + '-25e.pdf';
const guide = 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-9.html';
const values = { ...federal.values, ...sk.values };

// 2025 printed rates and limits, checked independently of the worksheet output.
test.each([
  ['capitalGainsDeductionLimit', 'amount', '625000.00', pdf('t657'), 'Chart 2025 Part 2, amount A'],
  ['capitalLoss1985Limit', 'amount', '2000.00', pdf('t657'), 'Step 2, line 10'],
  ['minimumTaxCapitalGainsDeductionRate', 'rate', '40%', pdf('t691'), 'Part 1, line 87'],
  ['priorDeductionFactor', 'multiplier', '2', pdf('t1436'), 'line 6'],
  ['farmCreditIncomeThreshold', 'amount', '53463.00', pdf('t1237'), 'opening instructions'],
  ['farmLandFirstDeductionYear', 'multiplier', '2001', pdf('t657'), 'Chart 2, line 18'],
  ['farmLandCutoff', 'date', '1987-06-18', guide, 'before June 18, 1987'],
  ['farmLandCustodyAge', 'multiplier', '19', guide, 'Your children include'],
  ['farmLandMonths', 'multiplier', '24', guide, 'ownership and family business use'],
  ['farmLandYears', 'multiplier', '2', guide, 'farming and gross income tests'],
  ['farmLandEarlierYears', 'multiplier', '5', guide, 'second condition'],
] as const)('%s from the 2025 forms and T4002 chapter 6', (id, kind, printed, url, location) => {
  expect(values[id]).toMatchObject({ kind, [kind]: printed, source: { url, dateChecked: '2026-12-26', location: expect.stringContaining(location) } });
});

test('Schedule 3 line 23, T936 Chart A and T657 use the same half, T4002 and T4037 scope', () => {
  expect(values.capitalGainsInclusionRate.rate).toBe('50%');
  expect(values.equipmentSaleFirstYear.multiplier).toBe('1972');
  expect(values.propertyLossWindowDays.multiplier).toBe('30');
});
