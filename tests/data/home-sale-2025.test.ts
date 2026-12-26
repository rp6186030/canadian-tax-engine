import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRateFile } from '../../engine/rate-file';

const { values } = parseRateFile(federal);
const pdf = 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/';
const schedule = pdf + '5000-s3/5000-s3-25e.pdf';
const residence = pdf + 't2091ind/t2091ind-25e.pdf';
const guide = 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html';

test.each([
  ['residencePartnerYear', '2001', residence, 'Page 1, Definitions and Note'],
  ['propertyLossWindowDays', '30', guide, 'Chapter 5, Superficial loss'],
  ['residencePriorYear', '1981', residence, 'Pages 2 and 3, lines 1 and 5'],
  ['residenceExtraYear', '1', residence, 'Page 3, line 20 and page 4, Note'],
  ['residenceFamilyAge', '18', residence, 'Page 2, Section 1, Designation'],
  ['residenceLandHectares', '0.5', guide, 'Chapter 6, What is a principal residence'],
  ['homeHoldingDays', '365', schedule, 'Page 1, Part 1, line 17905'],
  ['homeSeparationDays', '90', schedule, 'Page 2, line 17906, box 3'],
  ['homeRelocationKm', '40', schedule, 'Page 2, line 17906, box 6'],
])('%s matches the 2025 designation or flipping rule', (key, text, url, location) => {
  const form = url === guide ? 'T4037(E) Rev. 25' : url === residence ? 'T2091(IND) E (25)' : '5000-S3 E (25)';
  expect(values[key]).toMatchObject({ kind: 'multiplier', multiplier: { text }, source: { url, location, form, dateChecked: '2026-12-25' } });
});

test('T4037 chapter 2 personal-use floor and Schedule 3 row 23 apply at different stages', () => {
  expect(values.personalUsePropertyFloor).toMatchObject({ amount: 100000, source: { url: guide, location: 'Chapter 2, Personal-use property (line 9)' } });
  expect(values.capitalGainsInclusionRate).toMatchObject({ rate: { text: '50%' }, source: { url: schedule, location: 'Page 4, Part 5, line 23' } });
});
