// Existing 2025 rates and limits used by T5013 entries. Printed pages checked 2026-12-26.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { parseDollars } from '../../engine/money';
import { parseRate } from '../../engine/rate';
import { parseRateFile } from '../../engine/rate-file';

test.each([
  ['cppBasicExemption', '3500.00', '5000-s8', 'Page 3, Part 2, line E'],
  ['cppSelfBaseRate', '9.9%', '5000-s8', 'Part 4 line 10 and Part 5 line 43'],
  ['cppSelfBaseMaximum', '6712.20', '5000-s8', 'Part 4 line 10 and Part 5 line 43'],
  ['cppSelfFirstRate', '2%', '5000-s8', 'Part 4 line 11 and Part 5 line 44'],
  ['cppSelfFirstMaximum', '1356.00', '5000-s8', 'Part 4 line 11 and Part 5 line 44'],
  ['cppSelfSecondRate', '8%', '5000-s8', 'Part 4 line 12 and Part 5 line 45'],
  ['cppSelfSecondMaximum', '792.00', '5000-s8', 'Part 4 line 12 and Part 5 line 45'],
  ['cppSelfHalf', '50%', '5000-s8', 'Part 4 line 15 and Part 5 lines 50, 70, 71 and 84'],
  ['eiInsurableEarningsThreshold', '2000.00', 't2204', 'Page 1, line 7 and footnote (1)'],
  ['foreignPropertyTaxRate', '15%', 't2209', 'Page 1, note on property income'],
  ['minimumTaxBasicExemption', '177882.00', 't691', 'Page 5, Part 1, line 94'],
  ['minimumTaxRate', '50%', '5008-c', 'Page 3, Part C, lines 65 and 68'],
  ['minimumTaxRate', '20.5%', 't691', 'Page 5, Part 1, line 96'],
  ['minimumTaxAddBackRate', '50%', 't691', 'Page 4, Part 1, line 79'],
  ['minimumTaxCreditRate', '50%', 't691', 'Page 5, Part 1, line 98'],
  ['minimumTaxCapitalGainsDeductionRate', '40%', 't691', 'Page 5, Part 1, line 87'],
  ['capitalGainsInclusionRate', '50%', '5000-s3', 'Page 4, Part 5, line 23'],
  ['dividendOtherCreditRate', '2.519%', '5008-d', 'Page 3, Line 61520, row 1'],
  ['dividendEligibleCreditRate', '11%', '5008-d', 'Page 3, Line 61520, row 2'],
  ['minimumTaxOtherDividendRate', '13.0435%', 't691', 'Page 5, Part 1, row 84'],
  ['minimumTaxEligibleDividendRate', '27.5362%', 't691', 'Page 5, Part 1, row 85'],
  ['foreignTaxCountryThreshold', '200.00', 't2209', 'Pages 1 and 3, separate country calculations. Also T2036 E (25), page 1'],
  ['minimumTaxForeignIncomeRate', '20.5%', 't691', 'Page 7, Part 4, line 5'],
  ['minimumTaxForeignTaxRate', '66.6666%', 't691', 'Page 7, Part 4, line 7'],
])('%s comes from the printed worksheet', (id, value, form, location) => {
  expect(parseRateFile(form.startsWith('5008-') ? sk : federal).values[id]).toMatchObject({
    ...(value.endsWith('%') ? { kind: 'rate', rate: parseRate(value) } : { kind: 'amount', amount: parseDollars(value) }),
    source: { url: `https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/${form}/${form}-25e.pdf`,
      form: form.toUpperCase() + ' E (25)', location },
  });
});
