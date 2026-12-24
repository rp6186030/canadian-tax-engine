import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { parseRate } from '../../engine/rate';
import { parseRateFile } from '../../engine/rate-file';

test('Schedule 3 (25), Part 5 prints 50% on line 23 for line 24', () => {
  const { values } = parseRateFile(JSON.parse(readFileSync('data/2025/federal.json', 'utf8')));
  expect(values['capitalGainsInclusionRate']).toMatchObject({
    kind: 'rate', rate: parseRate('50%'),
    source: {
      url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf',
      form: '5000-S3 E (25)', location: 'Page 4, Part 5, line 23', dateChecked: '2026-12-23',
    },
  });
});
