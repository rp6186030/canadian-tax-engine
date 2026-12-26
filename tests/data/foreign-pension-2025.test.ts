import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';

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
