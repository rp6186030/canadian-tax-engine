import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';

test('CRA Folio S1-F2-C3 allows one additional $500 for the year', () => {
  expect(federal.values['scholarshipBasicExemption']).toMatchObject({
    kind: 'amount', amount: '500.00',
    source: {
      url: 'https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-2-students/income-tax-folio-s1-f2-c3-scholarships-research-grants-other-education-assistance.html',
      form: 'CRA Income Tax Folio S1-F2-C3',
      location: 'Paragraphs 3.90 and 3.101, effective February 27, 2025',
      dateChecked: '2026-12-23',
    },
  });
});
