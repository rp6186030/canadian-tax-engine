import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';

// 5000-S6 E (25), pages 2–4. An eligible child selects the same family
// row as an eligible spouse. The lower rate needs two eligible spouses with DTCs.
test.each([
  ['cwbBasicWorkingBase', '3000.00', 'Page 4, Step 2, line 17'],
  ['cwbDisabilityWorkingBase', '1150.00', 'Page 4, Step 3, line 30'],
  ['cwbWorkingRate', '27%', 'Page 4, lines 19 and 32'],
  ['cwbReductionRate', '15%', 'Page 4, line 26 and line 38 unless both spouses qualify for the DTC'],
  ['familyCwbSecondaryMaximum', '16386.00', 'Page 3, line 14'],
  ['familyCwbBasicNetLimit', '49393.00', 'Page 3, basic CWB, eligible spouse or dependant'],
  ['familyCwbDisabilityNetLimit', '55009.00', 'Page 3, eligible spouse or dependant, only you eligible for the DTC'],
  ['familyCwbBothNetLimit', '60629.00', 'Page 3, both spouses eligible for the DTC'],
  ['familyCwbBasicMaximum', '2813.00', 'Page 4, line 21, eligible spouse or dependant'],
  ['familyCwbBasicReductionBase', '30639.00', 'Page 4, line 24, eligible spouse or dependant'],
  ['cwbDisabilityMaximum', '843.00', 'Page 4, Step 3, line 34'],
  ['familyCwbDisabilityReductionBase', '49389.00', 'Page 4, line 36, eligible spouse or dependant'],
  ['familyCwbBothReductionRate', '7.5%', 'Page 4, line 38, both spouses eligible for the DTC'],
] as const)('%s matches Schedule 6 for a family', (id, value, location) => {
  const kind = value.endsWith('%') ? 'rate' : 'amount';
  expect(federal.values[id]).toMatchObject({ kind, [kind]: value, source: {
    url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf',
    form: '5000-S6 E (25)', location, dateChecked: '2026-12-24',
  } });
});
