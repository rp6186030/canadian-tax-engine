import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { parseRateFile } from '../../engine/rate-file';

test('Schedule 15 Step 2 allows a period ending this December 31', () => {
  // CRA Closing your FHSA: turning 71 in 2025 (born in 1954) ends the period in 2025, not before.
  const { values } = parseRateFile(JSON.parse(readFileSync('data/2025/federal.json', 'utf8')));
  expect(values['fhsaEarliestBirthDate']).toMatchObject({
    kind: 'date', date: '1954-01-01', source: {
      url: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/first-home-savings-account/closing-your-fhsa.html',
      form: 'CRA Closing your FHSA', dateChecked: '2026-12-25', location: expect.stringContaining('year you turn 71'),
    },
  });
});
