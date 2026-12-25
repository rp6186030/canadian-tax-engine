import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRateFile } from '../../engine/rate-file';

const { values } = parseRateFile(federal);
const chapter = { form: 'T4002 (2025)', dateChecked: '2026-12-24',
  url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-6.html' };

test('T4002 chapter 4, short fiscal period and cost per tool', () => {
  expect(values['businessCcaYearDays']).toMatchObject({ kind: 'multiplier', multiplier: { numerator: 365, denominator: 1 },
    source: { ...chapter, location: 'Chapter 4, How much CCA you can claim, 214-day example' } });
  expect(values['businessCcaToolLimit']).toMatchObject({ kind: 'amount', amount: 50000,
    source: { ...chapter, location: 'Chapter 4, Classes of depreciable property, Classes 8 and 12' } });
});

test.each([
  ['8', 'businessCcaRate8', '20%'], ['12', 'businessCcaRate12', '100%'], ['50', 'businessCcaRate50', '55%'],
] as const)('T4002 rate chart, Class %s', (number, id, text) => {
  expect(values[id]).toMatchObject({ kind: 'rate', rate: { text }, source: {
    ...chapter, url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-10.html',
    location: 'Rate by class, Class ' + number,
  } });
});

test('T2125 Area A column 17 uses endnote 8 for purchases after 2024', () => {
  const source = { url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf',
    form: 'T2125 E (25)', location: 'Page 8, endnote 8, Area A column 17', dateChecked: '2026-12-24' };
  expect(values['businessCcaFactor8']).toMatchObject({ kind: 'rate', rate: { text: '50%' }, source });
  expect(values['businessCcaFactor12']).toMatchObject({ kind: 'rate', rate: { text: '0%' }, source });
  expect(values['businessCcaFactor50Numerator']).toMatchObject({ kind: 'multiplier', multiplier: { numerator: 9, denominator: 1 }, source });
  expect(values['businessCcaFactor50Denominator']).toMatchObject({ kind: 'multiplier', multiplier: { numerator: 11, denominator: 1 }, source });
});
