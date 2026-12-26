// Existing thresholds used again for RDSP adjustments. Checked on the printed (25) forms on 2026-12-25.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRateFile } from '../../engine/rate-file';

test('T4E chart and Federal Worksheet pages 2, 3 and 9', () => {
  const values = parseRateFile(federal).values;
  const ei = { form: 'T4E (25)', url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4e/t4e-fill-25e.pdf' };
  const d1 = { form: '5000-D1 E (25)', url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf' };
  expect(values['eiRepaymentThreshold']).toMatchObject({ amount: 8212500, source: ei });
  expect(values['eiRepaymentRate']).toMatchObject({ rate: { text: '30%' }, source: ei });
  expect(values['oasBase']).toMatchObject({ amount: 9345400, source: d1 });
  expect(values['oasRepaymentRate']).toMatchObject({ rate: { text: '15%' }, source: d1 });
  expect(values['medicalSupplementNetLimit']).toMatchObject({ amount: 6337400, source: d1 });
});
