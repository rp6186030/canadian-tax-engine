// T2125 E (25) pp. 3, 5–6 and 8, checked 2026-12-24. See docs/business-cca-2025.md.
import { EntryError } from '../entry-error';
import type { BusinessCca } from '../input/sections/businessCca';
import { subtract } from '../money';
import { ccaBase, ccaMaximum, ccaTotal, whole } from './cca';
import type { RateFile } from '../rate-file';
import { federalRates, show, worksheet, type LineAmount, type Worksheet } from './worksheet';

const input = (key: string) => ({ input: 'businessCca.' + key });

export function equipment9936(form: Worksheet, file: RateFile, cca: BusinessCca) {
  const year = whole(file, 'businessCcaYearDays');
  const rates = federalRates(file, file.year);
  const purchases: LineAmount[] = [];
  const claims: LineAmount[] = [];
  const area = (part: string) => worksheet(file.year, 'T2125', part, form.lines);
  for (const [i, row] of cca.classes.entries()) {
    if (!row.openingUcc && !row.additions) continue;
    const field = `classes[${i}]`;
    const source = (key: string) => input(field + '.' + key);
    const sheet = area('Area A, Class ' + row.class);
    const { cost, balance, base } = ccaBase(sheet, file, row, 'businessCca.' + field, input('meetsConditions'),
      'Business part from Area B, column 5', 'businessCcaFactor' + row.class);
    if (cost) purchases.push(cost);
    const rate = rates.rate('businessCcaRate' + row.class);
    const limit = ccaMaximum(base, balance, rate.rate, cca.days, year.amount);
    if (row.claim !== null && row.claim > limit) {
      throw new EntryError('businessCca.' + field + '.claim', 'The claim exceeds the maximum for this class. Choose a smaller amount or use the maximum.');
    }
    const choice = row.claim === null ? 'Maximum claimed' : 'Chosen claim';
    const claimed = sheet.money('21', 'CCA for the year', row.claim ?? limit,
      `${choice}. Limit is column 19 times ${rate.rate.text} times ${cca.days}/${year.amount}, rounded once to cents, up to column 7 (${show(limit)} maximum)`,
      [base, rate, input('days'), year, balance, source('claim'), input('meetsConditions')]);
    claims.push(claimed);
    sheet.money('22', 'UCC at the end of the year', subtract(balance.amount, claimed.amount),
      `${show(balance.amount)} minus ${show(claimed.amount)}`, [balance, claimed]);
  }
  const sum = (part: string, line: string, label: string, parts: LineAmount[]) =>
    area(part).money(line, label, ccaTotal(parts, 'businessCca.classes'), parts.map(p => show(p.amount)).join(' + '), parts);
  if (purchases.length) sum('Area B', '9925', 'Total equipment additions in the year: Total of column 5', purchases);
  const ii = sum('Area A', 'ii', 'Total CCA claim for the year: Total of column 21', claims);
  return form.money('9936', 'Capital cost allowance (CCA)', ii.amount,
    'Area A amount ii. Personal use and business-use-of-home CCA are already excluded', [ii, input('meetsConditions')]);
}
