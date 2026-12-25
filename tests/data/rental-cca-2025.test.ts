import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRateFile } from '../../engine/rate-file';

const { values } = parseRateFile(federal);
const dateChecked = '2026-12-24';

test.each([
  ['1', 'rentalCcaRate1', '4%'], ['3', 'rentalCcaRate3', '5%'], ['6', 'rentalCcaRate6', '10%'],
  ['8', 'businessCcaRate8', '20%'], ['12', 'businessCcaRate12', '100%'],
])('T4002 rate chart, rental Class %s', (number, id, text) => {
  expect(values[id]).toMatchObject({ kind: 'rate', rate: { text }, source: {
    url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-10.html',
    form: 'T4002 (2025)', location: 'Rate by class, Class ' + number, dateChecked,
  } });
});

test('T776 proposed factors for additions acquired after 2024', () => {
  const source = { form: 'T776 E (25)', url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf',
    location: 'Page 7, endnote 8, Area A column 17', dateChecked };
  expect(values['rentalCcaFactor']).toMatchObject({ kind: 'rate', rate: { text: '50%' }, source });
  expect(values['rentalCcaFactor12']).toMatchObject({ kind: 'rate', rate: { text: '0%' }, source });
});

test('T4036 separate classes and excluded rate, T4002 per-tool limit', () => {
  const guide = { form: 'T4036 (2025)', dateChecked, url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4036/rental-income.html' };
  expect(values['rentalCcaSeparateBuilding']).toMatchObject({ kind: 'amount', amount: 5000000,
    source: { ...guide, location: 'Chapter 4, Area A, column 1' } });
  expect(values['rentalCcaRented']).toMatchObject({ kind: 'rate', rate: { text: '90%' },
    source: { ...guide, location: 'Definitions, Available for use' } });
  expect(values['rentalCcaPurposeBuilt']).toMatchObject({ kind: 'rate', rate: { text: '10%' },
    source: { ...guide, location: 'Chapter 4, Class 1' } });
  expect(values['businessCcaToolLimit']).toMatchObject({ kind: 'amount', amount: 50000,
    source: { form: 'T4002 (2025)', dateChecked, url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-6.html',
      location: 'Chapter 4, Classes of depreciable property, Classes 8 and 12' } });
});
