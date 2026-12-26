// T776 E (25) page 7 notes 8 and 10, T4002 rate chart. Checked 2026-12-25.
import { expect, test } from 'vitest';
import federal from '../../data/2025/federal.json';
import { rentalForm } from '../../engine/federal/rental';
import { parseDollars, ZERO } from '../../engine/money';
import { parseRate } from '../../engine/rate';
import { parseRateFile } from '../../engine/rate-file';
import type { ResultLine } from '../../engine/result';
import { expenseKeys } from '../../engine/input/sections/rentalIncome';

test('co-owners use the ordinary class rates on their own rental additions', () => {
  const file = parseRateFile(federal);
  const chart = 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-10.html';
  const form = 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t776/t776-25e.pdf';
  const rows: ResultLine[] = [];
  // $100 of eligible additions per class is already the owner’s share. On a $150 base,
  // 4%, 5%, 10% and 20% give $6, $7.50, $15 and $30. Class 12 gets $100 on $100.
  const cases = [
    ['1', 'rentalCcaRate1', '4%', 600], ['3', 'rentalCcaRate3', '5%', 750],
    ['6', 'rentalCcaRate6', '10%', 1500], ['8', 'businessCcaRate8', '20%', 3000],
    ['12', 'businessCcaRate12', '100%', 10000],
  ] as const;
  const classes = cases.map(([number]) => ({ class: number, openingUcc: ZERO, additions: parseDollars('100.00'), claim: null }));
  const expenses = Object.fromEntries(expenseKeys.map(key => [key, ZERO])) as Parameters<typeof rentalForm>[0]['expenses'];
  rentalForm({ grossRents: parseDollars('1000.00'), otherIncome: ZERO, personalPortion: ZERO, expenses, meetsConditions: true,
    ownershipPercent: parseRate('25%'), coOwnerExpenses: ZERO, additionalProperties: [],
    cca: { classes, landAdditions: ZERO, meetsConditions: true, coOwned: true } }, file, rows);
  for (const [number, id, text, amount] of cases) {
    const factor = number === '12' ? 'rentalCcaFactor12' : 'rentalCcaFactor';
    expect(file.values[id]).toMatchObject({ rate: { text }, source: { url: chart } });
    expect(file.values[factor]).toMatchObject({ rate: { text: number === '12' ? '0%' : '50%' }, source: { url: form } });
    const column = (line: string) => rows.find(r => r.ref.part === 'Area A, Class ' + number && r.ref.line === line);
    for (const [line, key] of [['17', factor], ['21', id]] as const) {
      expect(column(line)?.basis).toContainEqual({ kind: 'rate', year: 2025, jurisdiction: 'federal', id: key });
    }
    expect(column('23')?.value).toEqual({ kind: 'money', amount });
  }
});
