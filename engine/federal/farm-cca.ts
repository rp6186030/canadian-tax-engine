// T2042 E (25) pp. 5–6 and notes 3, 6, 8. See docs/farm-cca-2025.md.
import { EntryError } from '../entry-error';
import { activeClass, type FarmCca, type FarmClass } from '../input/sections/farmCca';
import { cents, minCents, subtract, ZERO, type Cents } from '../money';
import type { RateFile } from '../rate-file';
import { claimCca } from './business-cca';
import { ccaAdjusted, ccaOpening, ccaTotal } from './cca';
import { show, worksheet, type LineAmount, type Source, type Worksheet } from './worksheet';

const conditions = { input: 'farmCca.meetsConditions' };
const rates = {
  '6': 'rentalCcaRate6', '8': 'businessCcaRate8', '10': 'businessCcaRateVehicle',
  '12': 'businessCcaRate12', '16': 'farmCcaRate16', '50': 'businessCcaRate50',
};
function checked(amount: bigint, field: string) {
  if (amount > BigInt(Number.MAX_SAFE_INTEGER)) throw new EntryError(field, 'A total on Form T2042 is too large. Check the farm amounts.');
  return cents(Number(amount));
}

// T4002, Chapter 4, column 5. Apply the cost ceiling before grouping by class.
function areaD(sheet: Worksheet, row: FarmClass, field: string) {
  const sources: Source[] = [{ input: field + '.class' }, conditions];
  let sum = 0n;
  for (const [i, sale] of row.dispositions.entries()) {
    const at = field + '.dispositions[' + i + '].';
    sources.push({ input: at + 'capitalCost' }, { input: at + 'proceeds' }, { input: at + 'sellingExpenses' });
    sum += BigInt(minCents(sale.capitalCost, subtract(sale.proceeds, sale.sellingExpenses)));
  }
  const net = sheet.money('3', 'Proceeds of disposition (should not be more than the capital cost)', checked(sum, field + '.dispositions'),
    'Add the lesser of capital cost and proceeds less selling expenses for each item', sources);
  return sheet.money('5', 'Business part (column 3 minus column 4)', net.amount, 'Column 3. No personal use', [net, conditions]);
}

type Adjustment = { balance: LineAmount; left: { input: string } };
export type FarmAreas = ReturnType<typeof farmAreas>;

export function farmAreas(form: Worksheet, file: RateFile, entry: FarmCca) {
  const area = (part: string) => worksheet(file.year, form.form, part, form.lines);
  const purchases: LineAmount[] = [];
  const sales: LineAmount[] = [];
  const claims: LineAmount[] = [];
  const recapture: Adjustment[] = [];
  const terminal: Adjustment[] = [];
  for (const [i, row] of entry.classes.entries()) {
    if (!activeClass(row)) continue;
    const field = `farmCca.classes[${i}]`;
    const left = { input: field + '.hasPropertyAtYearEnd' };
    const sheet = area('Area A, Class ' + row.class);
    const building = row.class === '6';
    const { parts, cost } = ccaOpening(sheet, file, row, field, `Business part from Area ${building ? 'C' : 'B'}, column 5`);
    if (cost && building) area('Area C').money('9927', 'Total building additions in the year: Total of column 5', cost.amount, show(cost.amount), [cost]);
    else if (cost) purchases.push(cost);
    let sale: LineAmount | null = null;
    if (row.dispositions.length) {
      const proceeds = areaD(area('Area D, Class ' + row.class), row, field);
      sales.push(proceeds);
      sale = sheet.money('5', 'Proceeds of dispositions in the year (see Areas D and E below)', proceeds.amount,
        'Business part from Area D, column 5', [proceeds]);
    }
    const balance = sheet.money('7', 'UCC after additions and dispositions', subtract(ccaTotal(parts, field), sale?.amount ?? ZERO),
      sale ? 'Opening balance plus purchases minus proceeds' : 'Opening balance plus purchases. No dispositions',
      sale ? [...parts, sale] : parts);
    const negative = balance.amount < ZERO;
    if (negative || (!row.hasPropertyAtYearEnd && balance.amount > ZERO)) {
      if (row.claim) throw new EntryError(field + '.claim', 'You cannot claim depreciation in a class with recapture or a terminal loss. Choose zero.');
      (negative ? recapture : terminal).push({ balance, left });
      const why = negative ? 'Recapture on line 9600' : 'No property left. Terminal loss on line 9790';
      const sources = negative ? [balance] : [balance, left];
      claims.push(sheet.money('21', 'CCA for the year', ZERO, why, sources));
      sheet.money('22', 'UCC at the end of the year', ZERO, why, sources);
      continue;
    }
    const factor = row.class === '12' || row.class === '50' ? 'businessCcaFactor' + row.class : 'farmCcaFactor';
    const base = ccaAdjusted(sheet, file, balance, cost, field, conditions, factor, sale);
    claims.push(claimCca(sheet, file, base, balance, rates[row.class], entry.days, row.claim, field,
      { input: 'farmCca.days' }, conditions, [left]));
  }
  if (sales.length) area('Area D').money('9926', 'Total equipment dispositions in the year: Total of column 5',
    ccaTotal(sales, 'farmCca.classes'), sales.map(p => show(p.amount)).join(' + '), sales);
  return { purchases, claims, recapture, terminal };
}

// Keep the other amounts entered on 9600 and 9790. Write each printed line only once.
export function farmAdjustment(form: Worksheet, [line, label]: readonly [string, string], value: Cents,
  entered: { input: string }, adjustments: Adjustment[]) {
  const sources: Source[] = value ? [entered] : [];
  let sum = BigInt(value);
  for (const { balance, left } of adjustments) {
    sum += BigInt(line === '9600' ? -balance.amount : balance.amount);
    sources.push(balance);
    if (line === '9790') sources.push(left);
  }
  const how = line === '9600' ? 'Recapture from negative amounts in Area A column 7'
    : 'Terminal losses from positive amounts in Area A column 7 with no property left';
  return form.money(line, label, checked(sum, entered.input), how + (value ? ' plus the other amount entered' : ''), sources);
}
