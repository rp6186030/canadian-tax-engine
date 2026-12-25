import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';

test('T4 exemption per employer, T777 line 4 and travel meal conditions', () => {
  // Checked on the CRA line 10100 page, printed T777 E (25) and Guide T4044 chapters 2 and 3.
  const volunteerExemptMaximum = federal.values['volunteerExemptMaximum'];
  const employeeMealsRate = federal.values['employeeMealsRate'];
  const employeeMealHours = federal.values['employeeMealHours'];
  expect(volunteerExemptMaximum.amount).toBe('1000.00');
  expect(employeeMealsRate.rate).toBe('50%');
  expect(employeeMealHours.multiplier).toBe('12');
  expect([volunteerExemptMaximum, employeeMealsRate, employeeMealHours].map(v => v.source)).toEqual([
    {
      'url': 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-10100-employment-income.html',
      'form': 'Line 10100 (canada.ca)',
      'location': 'Emergency services volunteers',
      'dateChecked': '2026-12-25'
    },
    {
      'url': 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t777/t777-25e.pdf',
      'form': 'T777 E (25)',
      'location': 'Page 1, line 4',
      'dateChecked': '2026-12-25'
    },
    {
      'url': 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4044/employment-expenses.html',
      'form': 'T4044 Rev. 25',
      'location': 'Chapters 2 and 3, food and beverages',
      'dateChecked': '2026-12-25'
    }
  ]);
});
