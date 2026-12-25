// Read from the printed 2025 forms on 2026-12-24. Keep all six decimals on T691 line 7.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseDollars } from '../../engine/money';
import { parseRate } from '../../engine/rate';
import { parseRateFile } from '../../engine/rate-file';

test.each([
  ['foreignPropertyTaxRate', '15%', 't2209', 'Page 1, note on property income'],
  ['foreignTaxCountryThreshold', '200.00', 't2209', 'Pages 1 and 3, separate country calculations. Also T2036 E (25), page 1'],
  ['minimumTaxForeignIncomeRate', '20.5%', 't691', 'Page 7, Part 4, line 5'],
  ['minimumTaxForeignTaxRate', '66.6666%', 't691', 'Page 7, Part 4, line 7'],
])('%s matches the printed form', (key, value, form, location) => {
  expect(parseRateFile(federal).values[key]).toMatchObject({
    ...(value.endsWith('%') ? { kind: 'rate', rate: parseRate(value) } : { kind: 'amount', amount: parseDollars(value) }),
    source: {
      url: `https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/${form}/${form}-25e.pdf`,
      form: form.toUpperCase() + ' E (25)', location, dateChecked: '2026-12-24',
    },
  });
});
