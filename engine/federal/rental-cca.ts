// T776 E (25) pp. 2–4 and 7, T4036 Chapter 4. See docs/rental-cca-2025.md.
import { EntryError } from '../entry-error';
import { equipment, type RentalCca } from '../input/sections/rentalCca';
import type { Warning } from '../input/types';
import { floorAtZero, minCents, subtract, ZERO } from '../money';
import type { RateFile } from '../rate-file';
import type { ResultLine } from '../result';
import { checkedRental, rentalAdditionWorking, rentalClasses, type Disposals } from './rental-sale';
import { ccaAdjusted, ccaBase, ccaMaximum, ccaTotal } from './cca';
import { federalRates, show, worksheet, type LineAmount, type Source, type Worksheet } from './worksheet';

const path = 'rentalIncome.cca';
const conditions = { input: path + '.meetsConditions' };
const classes = path + '.classes';

export function rental9936(form: Worksheet, file: RateFile, cca: RentalCca, before: LineAmount, disposals: Disposals, shares: LineAmount[]) {
  const area = (part: string) => worksheet(file.year, 'T776', part, form.lines);
  if (cca.landAdditions) area('Area F').money('9923', 'Total cost of all land additions in the year', cca.landAdditions,
    'Land is excluded from CCA', [{ input: path + '.landAdditions' }]);

  // Reserve every chosen amount before applying the remaining income to automatic claims.
  const limitSources = [before, ...shares];
  let room = floorAtZero(checkedRental(limitSources.reduce((n, x) => n + BigInt(x.amount), 0n), 't5013Slips'));
  for (const [i, row] of cca.classes.entries()) {
    if (!row.claim) continue;
    if (row.claim > room) throw new EntryError(`${classes}[${i}].claim`,
      'Your chosen claims exceed net rental income before CCA. Reduce them or use the maximum allowed.');
    room = subtract(room, row.claim);
  }
  const rates = federalRates(file, file.year);
  const buildings: LineAmount[] = [];
  const purchases: LineAmount[] = [];
  const claims: LineAmount[] = [];
  const byClass = new Map(disposals.map(d => [d.field, d]));
  const allocation: Source[] = [...limitSources, { input: classes }];
  for (const { row, suffix, field } of rentalClasses(cca)) {
    const sheet = area('Area A' + suffix);
    const isEquipment = equipment(row);
    const factor = row.class === '12' ? 'rentalCcaFactor12' : 'rentalCcaFactor';
    const disposal = byClass.get(field);
    const details = disposal ?? ccaBase(sheet, file, row, field, conditions, rentalAdditionWorking(isEquipment), factor);
    const { balance, cost } = details;
    if (cost) (isEquipment ? purchases : buildings).push(cost);
    if (disposal && (disposal.negative || disposal.terminal)) {
      const why = disposal.negative ? 'Recapture on line 9947' : 'No property left. Terminal loss on line 9948';
      const sources = disposal.negative ? [balance] : [balance, disposal.left];
      const available = sheet.money('21', 'Available CCA for the year', ZERO, why, sources);
      claims.push(sheet.money('23', 'CCA claim for the year', ZERO, 'Column 21. Column 22 is blank', [available]));
      sheet.money('24', 'UCC at the end of the year', ZERO, why, sources);
      continue;
    }
    const base = 'base' in details ? details.base : ccaAdjusted(sheet, file, balance, cost, field, conditions, factor, details.sale);
    const rate = rates.rate((isEquipment ? 'businessCcaRate' : 'rentalCcaRate') + row.class);
    const limit = ccaMaximum(base, balance, rate.rate);
    if (row.claim !== null && row.claim > limit) {
      throw new EntryError(field + '.claim', 'The claim exceeds the maximum for this class. Choose a smaller amount or use the maximum.');
    }
    const automatic = row.claim === null;
    const choice = automatic ? `Maximum within ${show(room)} of rental income left after chosen and earlier automatic claims` : 'Chosen claim';
    const available = sheet.money('21', 'Available CCA for the year', row.claim ?? minCents(limit, room),
      `${choice}. Class limit is column 19 times ${rate.rate.text}, rounded to cents, up to column 7 (${show(limit)} maximum)`,
      [base, rate, balance, ...(disposal ? [disposal.left] : []), { input: field + '.claim' }, conditions, ...(automatic ? allocation : limitSources)]);
    const claim = sheet.money('23', 'CCA claim for the year', available.amount, 'Column 21. Column 22 is blank', [available]);
    claims.push(claim);
    if (automatic) {
      room = subtract(room, claim.amount);
      // The preceding allocation already depends on all earlier ones.
      allocation[limitSources.length + 1] = claim;
    }
    sheet.money('24', 'UCC at the end of the year', subtract(balance.amount, claim.amount),
      `${show(balance.amount)} minus ${show(claim.amount)}`, [balance, claim]);
  }
  if (!claims.length) return null;
  const sum = (part: string, line: string, label: string, parts: LineAmount[]) =>
    area(part).money(line, label, ccaTotal(parts, classes), parts.map(p => show(p.amount)).join(' + '), parts);
  if (purchases.length) sum('Area B', '9925', 'Total equipment additions in the year: Total of column 5', purchases);
  if (buildings.length) sum('Area C', '9927', 'Total building additions in the year: Total of column 5', buildings);
  const ii = sum('Area A', 'ii', 'Total CCA claim for the year: Total of column 23', claims);
  return form.money('9936', 'Total CCA claim for the year', ii.amount,
    'Area A amount ii. Only the rental share is included', [ii, conditions]);
}

export function rentalCcaWarnings(lines: readonly ResultLine[], cca: RentalCca | null | undefined): Warning[] {
  const closed = new Set(rentalClasses(cca).filter(({ row }) => row.sales?.hasPropertyAtYearEnd === false)
    .map(({ suffix }) => 'Area A' + suffix));
  const balances = lines.flatMap(({ ref, value }) =>
    ref.form === 'T776' && ref.line === '24' && ref.part && !closed.has(ref.part) && value.kind === 'money'
      ? [ref.part.slice('Area A, '.length) + ' ' + show(value.amount)] : []);
  if (!balances.length) return [];
  return [{ code: 'RENTAL_CCA_BALANCES', field: path,
    message: 'Rental CCA cannot create or increase a loss. BrightTax reserves your chosen claims first, then uses the remaining rental income in entry order for maximum claims. You can split the claim differently. This estimate leaves out CCA on anything you did not enter. A larger allowable claim may reduce tax now but leaves less for later. If you already pay no income tax, consider claiming less. Keep these Form T776 column 24 balances for next year. ' + balances.join('. ') + '.',
  }];
}
