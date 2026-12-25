// Dates copied from the actual 2025 Schedule 7, not a current-year web page.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRateFile } from '../../engine/rate-file';

test.each([
  ['hbpLlpDesignationStart', '2025-01-01', 'Page 3, Part B, contribution designation dates'],
  ['rrspCurrentContributionStart', '2025-03-04', 'Page 2, Part A, line 2'],
  ['hbpLlpDesignationEnd', '2026-03-02', 'Page 3, Part B, contribution designation dates'],
])('2025 contribution date %s and its source', (key, date, location) => {
  expect(parseRateFile(federal).values[key]).toMatchObject({ kind: 'date', date, source: {
    url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf',
    form: '5000-S7 E (25)', location, dateChecked: '2026-12-23',
  } });
});
