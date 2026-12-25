// Existing entries reused by the T3 worksheets. Printed pages checked 2026-12-24.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { parseDollars } from '../../engine/money';
import { parseRate } from '../../engine/rate';
import { parseRateFile } from '../../engine/rate-file';

test.each([
  ['capitalGainsInclusionRate', '50%', '5000-s3', 'Page 4, Part 5, line 23'],
  ['dividendOtherCreditRate', '2.519%', '5008-d', 'Page 3, Line 61520, row 1'],
  ['dividendEligibleCreditRate', '11%', '5008-d', 'Page 3, Line 61520, row 2'],
  ['minimumTaxOtherDividendRate', '13.0435%', 't691', 'Page 5, Part 1, row 84'],
  ['minimumTaxEligibleDividendRate', '27.5362%', 't691', 'Page 5, Part 1, row 85'],
  ['foreignTaxCountryThreshold', '200.00', 't2209', 'Pages 1 and 3, separate country calculations. Also T2036 E (25), page 1'],
  ['minimumTaxForeignIncomeRate', '20.5%', 't691', 'Page 7, Part 4, line 5'],
  ['minimumTaxForeignTaxRate', '66.6666%', 't691', 'Page 7, Part 4, line 7'],
])('%s comes from the printed worksheet', (id, value, form, location) => {
  expect(parseRateFile(form === '5008-d' ? sk : federal).values[id]).toMatchObject({
    ...(value.endsWith('%') ? { kind: 'rate', rate: parseRate(value) } : { kind: 'amount', amount: parseDollars(value) }),
    source: { url: `https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/${form}/${form}-25e.pdf`,
      form: form.toUpperCase() + ' E (25)', location },
  });
});
