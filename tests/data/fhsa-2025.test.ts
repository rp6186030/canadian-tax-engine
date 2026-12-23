// Checked against the saved 5000-S15 E (25), pages 1–4, and CRA definitions on 2026-12-23.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from 'vitest';
import { parseDollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';

const { values } = parseRateFile(JSON.parse(readFileSync(resolve('data/2025/federal.json'), 'utf8')));
const schedule = 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s15/5000-s15-25e.pdf';
test.each([
  ['fhsaAnnualAmount', '8000.00', schedule, '5000-S15 E (25)', /line 14/],
  ['fhsaLifetimeLimit', '40000.00', schedule, '5000-S15 E (25)', /line 46/],
  // Only 2023 and 2024 precede 2025 (page 1); two annual $8,000 allocations = $16,000.
  // Carryforward moves room between years and does not create extra room.
  ['fhsaPriorAnnualLimitsMaximum', '16000.00', schedule, '5000-S15 E (25)', /2023 or 2024/],
  ['fhsaCarryforwardMaximum', '8000.00', 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/first-home-savings-account/definitions.html', 'CRA FHSA definitions', /FHSA carryforward/],
] as const)('%s matches its official source', (id, amount, url, form, location) => {
  expect(values[id]).toMatchObject({ kind: 'amount', amount: parseDollars(amount), source: { url, form, dateChecked: '2026-12-23', location: expect.stringMatching(location) } });
});
test('fhsaLatestBirthDate is the year-end boundary, not permission to open before the eighteenth birthday', () => {
  expect(values['fhsaLatestBirthDate']).toMatchObject({
    kind: 'date', date: '2007-12-31', source: {
      url: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/first-home-savings-account/opening-your-fhsas.html',
      form: 'CRA Opening your FHSAs', dateChecked: '2026-12-23', location: expect.stringContaining('18 or older'),
    },
  });
});
