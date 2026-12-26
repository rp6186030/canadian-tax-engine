import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';

// Schedule 6 (25) p3 chart, eligible spouse or dependant row, and p4 Steps 2 and 3.
test.each([
  ['familyCwbSecondaryMaximum', '16386.00', 'Page 3, line 14'],
  ['familyCwbBasicNetLimit', '49393.00', 'Page 3, basic CWB, eligible spouse or dependant'],
  ['familyCwbDisabilityNetLimit', '55009.00', 'Page 3, eligible spouse or dependant, only you eligible for the DTC'],
  ['familyCwbBothNetLimit', '60629.00', 'Page 3, both spouses eligible for the DTC'],
  ['familyCwbBasicMaximum', '2813.00', 'Page 4, line 21, eligible spouse or dependant'],
  ['familyCwbBasicReductionBase', '30639.00', 'Page 4, line 24, eligible spouse or dependant'],
  ['familyCwbDisabilityReductionBase', '49389.00', 'Page 4, line 36, eligible spouse or dependant'],
  ['familyCwbBothReductionRate', '7.5%', 'Page 4, line 38, both spouses eligible for the DTC'],
] as const)('%s matches the printed amount and source', (id, value, location) => {
  const kind = value.endsWith('%') ? 'rate' : 'amount';
  expect(federal.values[id]).toMatchObject({ kind, [kind]: value, source: {
    url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf',
    form: '5000-S6 E (25)', location, dateChecked: '2026-12-24',
  } });
});
