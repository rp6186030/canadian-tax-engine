import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import sk from '../../data/2025/saskatchewan.json';

test('T2205 lines 21 and 22 use the existing age cutoff and pension rules', () => {
  // T2205 E (25) p1: 65 or older at the end of 2025. No new dollar or percentage limit.
  const source = (id: string, location: string) => ({
    url: `https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/${id}/${id}-25e.pdf`,
    form: id.toUpperCase() + ' E (25)', location, dateChecked: '2026-12-24',
  });
  expect(federal.values.seniorLatestBirthDate).toMatchObject({ kind: 'date', date: '1960-12-31',
    source: source('5000-r', 'Page 5, line 30100') });
  expect(federal.values.pensionIncomeMaximum).toMatchObject({ kind: 'amount', amount: '2000.00',
    source: source('5000-d1', 'Page 5, line 31400, after row 8') });
  expect(sk.values.pensionIncomeMaximum).toMatchObject({ kind: 'amount', amount: '1000.00',
    source: source('5008-c', 'Page 2, line 58360, row 33') });
  expect(federal.values.pensionSplitMaximumRate).toMatchObject({ kind: 'rate', rate: '50%',
    source: source('t1032', 'Page 2, line 20') });
});
