import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';

test('the treaty limit on periodic pension payments is separate from the limit for investments', () => {
  expect(federal.values['usPeriodicPensionTaxRate']).toMatchObject({ kind: 'rate', rate: '15%', source: {
    url: 'https://www.canada.ca/en/department-finance/programs/tax-policy/tax-treaties/country/united-states-america-convention-consolidated-1980-1983-1984-1995-1997-2007.html',
    form: 'Canada–United States Tax Convention', location: 'Article XVIII, paragraph 2(a), gross periodic pension payment',
    dateChecked: '2026-12-26',
  } });
});

// CRA line 25600, Exempt foreign income. Article XVIII(5)(a) gives the ordinary exemption.
test.each([
  ['usSocialSecurityExemptionRate', 'rate', '15%', 'Exempt foreign income, U.S. Social Security, first rule'],
  ['usSocialSecurityLongTermRate', 'rate', '50%', 'Exempt foreign income, continuous benefits and survivor conditions'],
  ['usSocialSecurityContinuityDate', 'date', '1996-01-01', 'Exempt foreign income, continuous benefits and survivor conditions'],
] as const)('%s and its CRA source', (id, kind, value, location) => {
  expect(federal.values[id]).toMatchObject({ kind, [kind]: value, source: {
    url: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-25600-additional-deductions.html',
    form: 'CRA line 25600 – Additional deductions', location, dateChecked: '2026-12-26',
  } });
});
