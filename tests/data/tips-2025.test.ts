import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseDollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';

const file = parseRateFile(federal);
const formRoot = 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg';

test('line 31260 maximum is from T1 5000-R E (25) page 6 row 92', () => {
  expect(file.values['canadaEmploymentAmountMax']).toMatchObject({
    kind: 'amount', amount: parseDollars('1471.00'), source: {
      url: `${formRoot}/5000-r/5000-r-25e.pdf`, form: '5000-R E (25)',
      location: 'Page 6, Step 5, Part B, line 31260 (row 92)', dateChecked: '2026-12-23',
    },
  });
});

test('line 45200 earned-income minimum is from 5000-D1 E (25) page 9', () => {
  expect(file.values['medicalSupplementEarnedMinimum']).toMatchObject({
    kind: 'amount', amount: parseDollars('4390.00'), source: {
      url: `${formRoot}/5000-d1/5000-d1-25e.pdf`, form: '5000-D1 E (25)',
      location: 'Page 9, Line 45200 eligibility', dateChecked: '2026-12-23',
    },
  });
});

test('basic CWB working-income base is from 5000-S6 E (25) pages 2 and 4', () => {
  expect(file.values['cwbBasicWorkingBase']).toMatchObject({
    kind: 'amount', amount: parseDollars('3000.00'), source: {
      url: `${formRoot}/5000-s6/5000-s6-25e.pdf`, form: '5000-S6 E (25)', location: 'Page 4, Step 2, line 17',
    },
  });
});
