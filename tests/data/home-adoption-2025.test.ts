// Home buyers' amounts, home accessibility expenses and adoption expenses, typed from the 2025
// CRA forms and canada.ca pages:
// 5000-R E (25) page 6, row 93 ($10,000); 5000-D1 E (25) page 4, Line 31285 ($20,000);
// canada.ca "Line 31300 - Adoption expenses" ($19,580 federal, $0 Saskatchewan);
// 5008-C E (25) page 2, row 30 ($15,000).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import { ADOPTION_MAX_PER_CHILD_2025 } from '../../engine/input/sections/adoptions';
import { HOME_ACCESSIBILITY_MAX_2025 } from '../../engine/input/sections/homeAccessibility';
import { FEDERAL_HOME_BUYERS_MAX_2025, SK_HOME_BUYERS_MAX_2025 } from '../../engine/input/sections/homeBuyers';
import { parseDollars } from '../../engine/money';
import { parseRateFile } from '../../engine/rate-file';

const valuesOf = (jurisdiction: string) =>
  parseRateFile(JSON.parse(readFileSync(resolve(process.cwd(), `data/2025/${jurisdiction}.json`), 'utf8'))).values;
const federal = valuesOf('federal');
const saskatchewan = valuesOf('saskatchewan');

const FORM_5000R = 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf';
const FORM_5000D1 = 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf';
const FORM_5008C = 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf';
const LINE_31300_PAGE =
  'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31300-adoption-expenses.html';

describe('2025 home buyers, home accessibility and adoption values', () => {
  test('federal home buyers amount maximum', () => {
    expect(federal['homeBuyersAmountMax']).toMatchObject({ kind: 'amount', amount: parseDollars('10000.00') });
    expect(federal['homeBuyersAmountMax']?.source).toMatchObject({
      url: FORM_5000R, form: '5000-R E (25)', location: 'Page 6, Step 5, Part B, line 31270 (row 93)',
    });
  });

  test('Saskatchewan first-time home buyers amount maximum', () => {
    expect(saskatchewan['firstTimeHomeBuyersAmountMax']).toMatchObject({ kind: 'amount', amount: parseDollars('15000.00') });
    expect(saskatchewan['firstTimeHomeBuyersAmountMax']?.source).toMatchObject({
      url: FORM_5008C, form: '5008-C E (25)', location: 'Page 2 of 3, Part B, line 30 (58357)',
    });
  });

  test('home accessibility expenses maximum', () => {
    expect(federal['homeAccessibilityExpensesMax']).toMatchObject({ kind: 'amount', amount: parseDollars('20000.00') });
    expect(federal['homeAccessibilityExpensesMax']?.source).toMatchObject({
      url: FORM_5000D1, form: '5000-D1 E (25)', location: 'Page 4, Line 31285, line 2',
    });
  });

  test('adoption expenses per-child maximum', () => {
    expect(federal['adoptionExpensesMaxPerChild']).toMatchObject({ kind: 'amount', amount: parseDollars('19580.00') });
    expect(federal['adoptionExpensesMaxPerChild']?.source).toMatchObject({
      url: LINE_31300_PAGE, form: 'Line 31300 (canada.ca)',
      location: 'How much you can claim, Maximum claim amounts for each eligible child, Federal amount for 2025',
    });
  });

  // The input sections keep copies of the 2025 maximums because checkInput has no rate files.
  test('section validation caps match the 2025 rate files', () => {
    expect(FEDERAL_HOME_BUYERS_MAX_2025).toBe(
      federal['homeBuyersAmountMax']?.kind === 'amount' ? federal['homeBuyersAmountMax'].amount : undefined,
    );
    expect(SK_HOME_BUYERS_MAX_2025).toBe(
      saskatchewan['firstTimeHomeBuyersAmountMax']?.kind === 'amount' ? saskatchewan['firstTimeHomeBuyersAmountMax'].amount : undefined,
    );
    expect(HOME_ACCESSIBILITY_MAX_2025).toBe(
      federal['homeAccessibilityExpensesMax']?.kind === 'amount' ? federal['homeAccessibilityExpensesMax'].amount : undefined,
    );
    expect(ADOPTION_MAX_PER_CHILD_2025).toBe(
      federal['adoptionExpensesMaxPerChild']?.kind === 'amount' ? federal['adoptionExpensesMaxPerChild'].amount : undefined,
    );
  });
});
