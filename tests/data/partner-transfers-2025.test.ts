import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';

// Schedules 2 and SK(S2) (25), row 7. Under-18 disability worksheets print the largest possible amount.
const source = (form: string, location: string) => ({
  url: `https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/${form}/${form}-25e.pdf`,
  form: `${form.toUpperCase()} E (25)`, location, dateChecked: '2026-12-24',
});
test.each([
  [federal.values, '5000-s2', '57375.00', '14.5%', '16052.00', '5000-d1', 'Page 5, line 31600, row 7'],
  [sk.values, '5008-s2', '53463.00', '10.5%', '27972.00', '5008-d', 'Page 2, line 58440, row 7'],
] as const)('limits from schedule %# and the disability worksheet', (values, form, amount, rate, disability, sheet, location) => {
  const row = source(form, 'Page 1, line 7');
  expect(values['partnerTransferThreshold']).toMatchObject({ kind: 'amount', amount, source: row });
  expect(values['partnerTransferRate']).toMatchObject({ kind: 'rate', rate, source: row });
  expect(values['partnerDisabilityMaximum']).toMatchObject({ kind: 'amount', amount: disability, source: source(sheet, location) });
});

test('T1 pages 5–6, SK428 pages 1–2 and Schedule 11 line 21 supply the remaining limits', () => {
  const f = federal.values;
  const s = sk.values;
  expect([f.ageMaximum, f.pensionIncomeMaximum, f.disabilityAmount, f.tuitionTransferMaximum,
    f.federalBasicPersonalAmountMax].map(v => v.amount)).toEqual(['9028.00', '2000.00', '10138.00', '5000.00', '16129.00']);
  expect([s.ageMaximum, s.seniorSupplement, s.pensionIncomeMaximum, s.disabilityAmount,
    s.basicPersonalAmount].map(v => v.amount)).toEqual(['5785.00', '2028.00', '1000.00', '13986.00', '19491.00']);
  // Row 76 and row 8 use the printed constants, including rounding at the first change of bracket.
  expect(f.federalTaxBrackets.brackets.map(b => [b.over, b.rate, b.constant])).toEqual([
    ['0.00', '14.5%', '0.00'], ['57375.00', '20.5%', '8319.38'], ['114750.00', '26%', '20081.25'],
    ['177882.00', '29%', '36495.57'], ['253414.00', '33%', '58399.85'],
  ]);
  expect(s.taxBrackets.brackets.map(b => [b.over, b.rate, b.constant])).toEqual([
    ['0.00', '10.5%', '0.00'], ['53463.00', '12.5%', '5613.62'], ['152750.00', '14.5%', '18024.49'],
  ]);
});
