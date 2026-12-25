import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { parseRateFile } from '../../engine/rate-file';

const { values } = parseRateFile(federal);
const root = 'https://www.canada.ca/en/revenue-agency/services/';
const family = root + 'child-family-benefits/';
const ccb = family + 'canada-child-benefit/';
const cgeb = family + 'canada-groceries-essentials-benefit/';
const guide = root + 'forms-publications/publications/rc4210/gst-hst-credit.html';

function check(url: string, expected: Record<string, number | string>) {
  for (const [id, value] of Object.entries(expected)) {
    const item = typeof value === 'number' ? { kind: 'amount', amount: value }
      : value.includes('-') ? { kind: 'date', date: value }
      : value.endsWith('%') ? { kind: 'rate', rate: { text: value } }
      : { kind: 'multiplier', multiplier: { numerator: Number(value), denominator: 1 } };
    expect(values[id], id).toMatchObject({ ...item, source: { url, dateChecked: '2026-12-24',
      form: expect.stringMatching(/\S/), location: expect.stringMatching(/\S/) } });
  }
}

test('July 2026 to June 2027 CCB, including CDB and shared custody', () => {
  check(ccb + 'how-much.html', {
    'ccb202627Young': 815700, 'ccb202627Older': 688300, 'ccb202627AgeChange': '6', 'ccb202627AgeEnd': '18', 'ccb202627First': 3823700, 'ccb202627Second': 8284700, 'ccb202627Shared': '50%',
    'ccb202627Low1': '7%', 'ccb202627Low2': '13.5%', 'ccb202627Low3': '19%', 'ccb202627Low4': '23%',
    'ccb202627Fixed1': 312300, 'ccb202627Fixed2': 602200, 'ccb202627Fixed3': 847600, 'ccb202627Fixed4': 1026000,
    'ccb202627High1': '3.2%', 'ccb202627High2': '5.7%', 'ccb202627High3': '8%', 'ccb202627High4': '9.5%',
  });
  check(family + 'child-disability-benefit.html', {
    'cdb202627Maximum': 348000, 'cdb202627Threshold': 8284700, 'cdb202627One': '3.2%', 'cdb202627Several': '5.7%',
  });
  check(ccb + 'payment-dates.html', { 'ccb202627Lump': 24000, 'ccb202627Date1': '2026-07-20', 'ccb202627Date2': '2026-08-20',
    'ccb202627Date3': '2026-09-18', 'ccb202627Date4': '2026-10-20', 'ccb202627Date5': '2026-11-20', 'ccb202627Date6': '2026-12-11' });
  check(family + 'benefit-payment-dates.html', { 'ccb202627Date7': '2027-01-20', 'ccb202627Date8': '2027-02-19',
    'ccb202627Date9': '2027-03-19', 'ccb202627Date10': '2027-04-20', 'ccb202627Date11': '2027-05-20', 'ccb202627Date12': '2027-06-18' });
});

test('CGEB 2025 base year, with the increase already included', () => {
  check(cgeb + 'how-much/payment-amounts.html', {
    'cgeb202627Base': 44500, 'cgeb202627Partner': 44500, 'cgeb202627Child': 23400, 'cgeb202627FirstChild': 44500, 'cgeb202627Additional': 23400, 'cgeb202627Start': 1156400, 'cgeb202627End': 4643200,
  });
  // Chart, single person. 48.72 / (14000 - 11564) = 2%. (679 - 500.60) / (50000 - 46432) = 5%.
  check(cgeb + 'how-much/payments-chart.html', { 'cgeb202627Increase': '2%', 'cgeb202627Decrease': '5%' });
  check(guide, { 'cgeb202627Age': '19', 'cgeb202627Lump': 5000 });
  check(cgeb + 'payment-dates.html', { 'cgeb202627Date1': '2026-07-03', 'cgeb202627Date2': '2026-10-05' });
  check(family + 'benefit-payment-dates.html', { 'cgeb202627Date3': '2027-01-05', 'cgeb202627Date4': '2027-04-05' });
});
