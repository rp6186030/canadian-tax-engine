import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';
import { parseRateFile } from '../../engine/rate-file';

const f = parseRateFile(federal).values;
const s = parseRateFile(sk).values;
function source(form: string, location: string) {
  const file = form.toLowerCase();
  return { form: form + ' E (25)', location, dateChecked: '2026-12-24',
    url: `https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/${file}/${file}-25e.pdf` };
}

test('2025 federal and Saskatchewan age worksheets, including the separate printed upper cutoffs', () => {
  for (const [values, form, line, max, threshold, cutoff] of [
    [f, '5000-D1', 'Page 4, line 30100', 902800, 4552200, 10570900],
    [s, '5008-D', 'Page 1, line 58080', 578500, 4306600, 8163300],
  ] as const) {
    expect(values['ageMaximum']).toMatchObject({ amount: max, source: source(form, line + ', row 1') });
    expect(values['ageThreshold']).toMatchObject({ amount: threshold, source: source(form, line + ', row 3') });
    expect(values['ageReductionRate']).toMatchObject({ rate: { text: '15%' }, source: source(form, line + ', row 5') });
    expect(values['ageCutoff']).toMatchObject({ amount: cutoff, source: source(form, line + ', second bullet') });
  }
  expect(s['seniorSupplement']).toMatchObject({ amount: 202800, source: source('5008-C', 'Page 1, line 58220') });
  expect(f['seniorLatestBirthDate']).toMatchObject({ date: '1960-12-31', source: source('5000-R', 'Page 5, line 30100') });
});

test('2025 pension and contribution dates and OAS repayment', () => {
  expect(f['oasBase']).toMatchObject({ amount: 9345400, source: source('5000-D1', 'Page 2, line 23500 row 16 and page 3, line 25000 after row 9') });
  expect(f['oasRepaymentRate']).toMatchObject({ rate: { text: '15%' }, source: source('5000-D1', 'Page 2, line 23500 row 18') });
  expect(f['cppTurningSeventy']).toMatchObject({ date: '1955-12-31', source: source('5000-S8', 'Page 3, Part 2, conditions f and g') });
  expect(f['cppRetirementLatestBirthDate']).toMatchObject({ date: '1965-12-31', source: source('5000-S8', 'Page 2, Part 1, CPP working beneficiary') });
  expect(f['rrspLastContributionBirthYear']).toMatchObject({ date: '1954-12-31', source: {
    url: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/rrsps-related-plans/what-home-buyers-plan/repay-funds-withdrawn-rrsp-s-under-home-buyers-plan.html',
    location: 'The participant of the HBP reaches the age of 71', dateChecked: '2026-12-24',
  } });
});
