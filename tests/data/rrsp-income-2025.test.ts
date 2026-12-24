import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';

test('CRA HBP limit after April 16, 2024 and LLP calendar-year limit', () => {
  expect(federal.values['hbpWithdrawalLimit']).toMatchObject({
    kind: 'amount', amount: '60000.00',
    source: {
      url: 'https://www.canada.ca/en/revenue-agency/news/newsroom/tax-tips/tax-tips-2025/what-you-need-to-know-for-2025-tax-filing-season.html',
      form: 'CRA 2025 tax-filing season', location: "Home Buyers' Plan withdrawals after April 16, 2024",
      dateChecked: '2026-12-23',
    },
  });
  expect(federal.values['llpAnnualWithdrawalLimit']).toMatchObject({
    kind: 'amount', amount: '10000.00',
    source: {
      url: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/rrsps-related-plans/lifelong-learning-plan/who-participate.html',
      form: 'CRA Participating in the Lifelong Learning Plan', location: 'Eligibility requirements, annual LLP limit',
      dateChecked: '2026-12-23',
    },
  });
});

test('T4079 page 8 gives the total limit shown in the LLP question', () => {
  expect(federal.values['llpTotalWithdrawalLimit']).toMatchObject({
    kind: 'amount', amount: '20000.00',
    source: {
      url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pub/t4079/t4079-25e.pdf',
      form: 'T4079(E) Rev. 25', location: 'Page 8, Box 25, LLP withdrawal', dateChecked: '2026-12-23',
    },
  });
});
