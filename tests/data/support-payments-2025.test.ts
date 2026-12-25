import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRateFile } from '../../engine/rate-file';

test('new orders and agreements after April 1997 generally use non-taxable child support', () => {
  expect(parseRateFile(federal).values['childSupportRuleStart']).toMatchObject({
    kind: 'date', date: '1997-05-01',
    source: {
      url: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/support-payments/what-amount-claim-report.html',
      form: 'CRA Support payments',
      location: 'Amount you can claim or report, tax rules for orders and agreements made after April 1997',
      dateChecked: '2026-12-24',
    },
  });
});

test('Form T1198 tests a single payment for the payer and the prior-year portion for the recipient', () => {
  const { values } = parseRateFile(federal);
  expect(values['supportCatchUpPayment']).toMatchObject({
    kind: 'amount', amount: 300000, source: {
      url: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/lines-21999-22000-support-payments-made.html',
      form: 'CRA lines 21999 and 22000', location: 'Retroactive lump-sum payments, first condition',
      dateChecked: '2026-12-24',
    },
  });
  expect(values['supportPriorYears']).toMatchObject({
    kind: 'amount', amount: 300000, source: {
      url: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/lines-12799-12800-support-payments-received.html',
      form: 'CRA lines 12799 and 12800', location: 'Retroactive lump-sum payment, first condition',
      dateChecked: '2026-12-24',
    },
  });
});
