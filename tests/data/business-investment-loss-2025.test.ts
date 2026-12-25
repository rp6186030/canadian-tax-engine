import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRate } from '../../engine/rate';
import { parseRateFile } from '../../engine/rate-file';

test('T1436 page 2 and T4037 definitions and chapter 5, checked 2026-12-25', () => {
  const { values } = parseRateFile(federal);
  const dateChecked = '2026-12-25';
  expect(values['businessInvestmentLossRate']).toMatchObject({
    kind: 'rate', rate: parseRate('50%'), source: {
      url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1436/t1436-25e.pdf',
      form: 'T1436 E (2025)', location: 'Page 2, Line 21700, row 19', dateChecked,
    },
  });
  const guide = {
    url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html',
    form: 'T4037(E) Rev. 25', dateChecked,
  };
  expect(values['smallBusinessAssetShare']).toMatchObject({ kind: 'rate', rate: parseRate('90%'),
    source: { ...guide, location: 'Definitions, Small business corporation' } });
  expect(values['businessInvestmentLookbackMonths']).toMatchObject({ kind: 'multiplier', multiplier: { text: '12' },
    source: { ...guide, location: 'Chapter 5, What is a business investment loss' } });
  expect(values['businessInvestmentRestartMonths']).toMatchObject({ kind: 'multiplier', multiplier: { text: '24' },
    source: { ...guide, location: 'Chapter 5, What is a business investment loss, note' } });
});
