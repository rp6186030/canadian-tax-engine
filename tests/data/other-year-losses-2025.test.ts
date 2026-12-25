import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRate } from '../../engine/rate';
import { parseRateFile } from '../../engine/rate-file';

test('T4037 chapter 5 special rules and Schedule 3 line 23', () => {
  const { values } = parseRateFile(federal);
  expect(values['capitalLossSpecialRulesCutoff']).toMatchObject({
    kind: 'date', date: '1985-05-23',
    source: {
      url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html',
      form: 'T4037(E) Rev. 25', location: 'Chapter 5, Applying your net capital losses of other years to 2025',
      dateChecked: '2026-12-24',
    },
  });
  expect(values['capitalGainsInclusionRate']).toMatchObject({
    kind: 'rate', rate: parseRate('50%'),
    source: {
      url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf',
      form: '5000-S3 E (25)', location: 'Page 4, Part 5, line 23', dateChecked: '2026-12-23',
    },
  });
});
