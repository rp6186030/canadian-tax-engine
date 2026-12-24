import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRateFile } from '../../engine/rate-file';

test('Guide T4036 line 8710 spreads qualifying fees over five years by default', () => {
  expect(parseRateFile(federal).values['rentalLoanFeeRate']).toMatchObject({
    kind: 'rate', rate: { text: '20%' }, source: {
      url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html',
      form: 'T4036(E) Rev. 25', location: 'Chapter 3, line 8710, loan fees', dateChecked: '2026-12-23',
    },
  });
});

test('combined income uses Schedule 3 Part 5 and the minimum tax check uses T691 Part 1', () => {
  const { values } = parseRateFile(federal);
  const root = 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg';
  expect(values['capitalGainsInclusionRate']).toMatchObject({ rate: { text: '50%' },
    source: { url: root + '/5000-s3/5000-s3-25e.pdf', form: '5000-S3 E (25)', location: 'Page 4, Part 5, line 23' } });
  const t691 = (line: string) => ({ url: root + '/t691/t691-25e.pdf', form: 'T691 E (25)', location: 'Page 5, Part 1, line ' + line });
  expect(values['minimumTaxBasicExemption']).toMatchObject({ amount: 17788200, source: t691('94') });
  expect(values['minimumTaxRate']).toMatchObject({ rate: { text: '20.5%' }, source: t691('96') });
  expect(values['minimumTaxCreditRate']).toMatchObject({ rate: { text: '50%' }, source: t691('98') });
});
