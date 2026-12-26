// Transcribed from the printed 2025 Schedule 6, pages 1, 3 and 4, column 1, no spouse/dependants.
import { describe, expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseDollars } from '../../engine/money';
import { parseRate } from '../../engine/rate';
import { parseRateFile } from '../../engine/rate-file';

const { values } = parseRateFile(federal);
describe('2025 Schedule 6 values', () => {
  test.each([
    ['cwbBasicWorkingBase', '3000.00', 'Page 4, Step 2, line 17'],
    ['cwbBasicMaximum', '1633.00', 'Page 4, Step 2, line 21, no eligible spouse or dependant'],
    ['cwbBasicReductionBase', '26855.00', 'Page 4, Step 2, line 24, no eligible spouse or dependant'],
    ['cwbDisabilityWorkingBase', '1150.00', 'Page 4, Step 3, line 30'],
    ['cwbDisabilityMaximum', '843.00', 'Page 4, Step 3, line 34'],
    ['cwbDisabilityReductionBase', '37740.00', 'Page 4, Step 3, line 36, no eligible spouse or dependant'],
    ['cwbBasicNetLimit', '37742.00', 'Page 3, basic CWB net income limit, no eligible spouse or dependant'],
    ['cwbDisabilityNetLimit', '43360.00', 'Page 3, disability supplement net income limit, no eligible spouse or dependant'],
  ])('%s matches the form', (id, amount, location) => {
    expect(values[id]).toMatchObject({ kind: 'amount', amount: parseDollars(amount), source: { location } });
  });
  test('rates match the printed percentages', () => {
    expect(values['cwbWorkingRate']).toMatchObject({ kind: 'rate', rate: parseRate('27%'), source: { location: 'Page 4, lines 19 and 32' } });
    expect(values['cwbReductionRate']).toMatchObject({ kind: 'rate', rate: parseRate('15%'), source: { location: 'Page 4, line 26 and line 38 unless both spouses qualify for the DTC' } });
  });
  test('19 by December 31, 2025 means born on or before December 31, 2006', () => {
    expect(values['cwbLatestBirthDate']).toMatchObject({ kind: 'date', date: '2006-12-31' });
  });
  test('all sources name the 2025 form and date actually checked', () => {
    const entries = Object.entries(values).filter(([id]) => id.startsWith('cwb'));
    expect(entries).toHaveLength(11);
    for (const [, value] of entries) expect(value.source).toMatchObject({
      url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf',
      form: '5000-S6 E (25)', dateChecked: '2026-12-24',
    });
  });
});
