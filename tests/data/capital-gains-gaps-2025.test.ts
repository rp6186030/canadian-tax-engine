import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRateFile } from '../../engine/rate-file';

test('sole T5008 reporting amount and ABIL conversion period, checked 2026-12-26', () => {
  const { values } = parseRateFile(federal);
  const dateChecked = '2026-12-26';
  expect(values['negativeT5008Proceeds']).toMatchObject({
    kind: 'amount', amount: 100, source: {
      url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5008/t5008-fill-25e.pdf',
      form: 'T5008 (25)', location: 'Page 2, box 21', dateChecked,
    },
  });
  const source = { url: 'https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-4-businesses/series-4-businesses-folio-8-losses/income-tax-folio-s4-f8-c1-business-investment-losses.html',
    form: 'Income Tax Folio S4-F8-C1', dateChecked };
  expect(values['abilTenYearRuleStart']).toMatchObject({ kind: 'date', date: '2004-03-23',
    source: { ...source, location: 'Paragraphs 1.5 to 1.8' } });
  expect(values['abilCarryforwardYears']).toMatchObject({ kind: 'multiplier', multiplier: { text: '10' },
    source: { ...source, location: 'Paragraphs 1.5 and 1.7, example 1' } });
});
