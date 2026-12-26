// T2125, T2042 and T1175 E (25), Areas A–F and notes 3, 6, 8. See docs/equipment-sale-2025.md.
import { farmDollars } from './farm-dollars';
import { EntryError } from '../entry-error';
import { activeClass } from '../input/sections/equipmentSales';
import type { FarmCca, FarmClass } from '../input/sections/farmCca';
import { cents, ZERO, type Cents } from '../money';
import type { RateFile } from '../rate-file';
import { claimCca } from './business-cca';
import { ccaAdjusted, ccaOpening, ccaTotal, dispositionAmount, dispositionBalance } from './cca';
import { show, worksheet, type LineAmount, type Source, type Worksheet } from './worksheet';

const rates = {
  '1': 'rentalCcaRate1', '3': 'rentalCcaRate3', '6': 'rentalCcaRate6', '8': 'businessCcaRate8', '10': 'businessCcaRateVehicle',
  '12': 'businessCcaRate12', '16': 'farmCcaRate16', '50': 'businessCcaRate50',
};
function checked(amount: bigint, field: string, form: Worksheet) {
  if (amount > BigInt(Number.MAX_SAFE_INTEGER)) throw new EntryError(field,
    'A total on Form ' + form.form + ' is too large. Check the ' + (form.form === 'T2125' ? 'business' : 'farm') + ' amounts.');
  return cents(Number(amount));
}

// T4002, Chapter 4, column 5. Apply the cost ceiling before grouping by class.
function dispositions(sheet: Worksheet, row: FarmClass, fixed: boolean, field: string, conditions: Source, prices: ReadonlyMap<string, LineAmount>) {
  const sources: Source[] = [{ input: field + '.class' }, conditions];
  let sum = 0n;
  for (const [i, sale] of row.dispositions.entries()) {
    if (fixed !== ('landSale' in sale)) continue;
    const path = 'classCapitalCost' in row ? row.dispositions[i]!.path : field + '.dispositions[' + i + ']';
    const at = path + '.';
    const price = prices.get(path);
    if ('structure' in sale) sources.push({ input: at + 'structure' });
    sources.push({ input: at + 'capitalCost' }, price ?? { input: at + 'proceeds' }, { input: at + 'sellingExpenses' });
    const value = dispositionAmount(sale.capitalCost, price?.amount ?? sale.proceeds, sale.sellingExpenses);
    sum += BigInt(sheet.form === 'T1175' ? farmDollars(value, at + 'proceeds') : value);
  }
  const net = sheet.money('3', 'Proceeds of disposition (should not be more than the capital cost)', checked(sum, field + '.dispositions', sheet),
    'Add the lesser of capital cost and proceeds less selling expenses for each item', sources);
  return sheet.money('5', 'Business part (column 3 minus column 4)', net.amount, 'Column 3. No personal use', [net, conditions]);
}

type Adjustment = { balance: LineAmount; left: { input: string } };
export type EquipmentAreas = ReturnType<typeof equipmentAreas>;

export function equipmentAreas(form: Worksheet, file: RateFile, entry: FarmCca, prices: ReadonlyMap<string, LineAmount> = new Map()) {
  const business = form.form === 'T2125';
  const section = business ? 'businessCca' : 'farmCca';
  const conditions = { input: section + '.meetsConditions' };
  const area = (part: string) => worksheet(file.year, form.form, part, form.lines);
  const purchases: LineAmount[] = [];
  const sales: LineAmount[] = [];
  const additions: LineAmount[] = [];
  const hasBuildingSale = entry.classes.some(c => 'classCapitalCost' in c && c.dispositions.length);
  const totalAdditions = () => total('Area C', '9927', 'Total building additions in the year: Total of column 5', additions);
  const buildings: LineAmount[] = [];
  const claims: LineAmount[] = [];
  const recapture: Adjustment[] = [];
  const terminal: Adjustment[] = [];
  for (const [i, row] of entry.classes.entries()) {
    if (!activeClass(row)) continue;
    const field = `${section}.classes[${i}]`;
    const left = { input: field + '.hasPropertyAtYearEnd' };
    const sheet = area('Area A, Class ' + row.class);
    const building = 'classCapitalCost' in row && row.class !== '8';
    const { parts, cost } = ccaOpening(sheet, file, row, field, `Business part from Area ${building ? 'C' : 'B'}, column 5`, row.dispositions.length > 0);
    if (cost && building) {
      additions.push(cost);
      // Without a sale only Class 6 is possible. Keep 9927 beside its cost.
      if (!hasBuildingSale) totalAdditions();
    } else if (cost) purchases.push(cost);
    let sale: LineAmount | null = null;
    if (row.dispositions.length) {
      // One Class 8 can have both machinery in Area D and fixed property in Area E.
      const amounts: LineAmount[] = [];
      const equipment = row.dispositions.some(s => !('landSale' in s));
      const fixed = row.dispositions.some(s => 'landSale' in s);
      if (equipment) {
        const d = dispositions(area('Area D, Class ' + row.class), row, false, field, conditions, prices);
        sales.push(d);
        amounts.push(d);
      }
      if (fixed) {
        const e = dispositions(area('Area E, Class ' + row.class), row, true, field, conditions, prices);
        buildings.push(e);
        amounts.push(e);
      }
      sale = sheet.money('5', 'Proceeds of dispositions in the year (see Areas D and E below)', ccaTotal(amounts, field + '.dispositions'),
        'Business part from ' + (equipment && fixed ? 'Areas D and E' : fixed ? 'Area E' : 'Area D') + ', column 5', amounts);
    }
    const { balance, negative, terminal: empty } = dispositionBalance(sheet, parts, field, sale, row.hasPropertyAtYearEnd, row.claim);
    if (negative || empty) {
      (negative ? recapture : terminal).push({ balance, left });
      const agri = form.form === 'T1175';
      const why = negative ? 'Recapture on line ' + (business ? '8230' : agri ? '9575' : '9600')
        : 'No property left. Terminal loss on line ' + (business ? '9270' : agri ? '9896' : '9790');
      const sources = negative ? [balance] : [balance, left];
      claims.push(sheet.money('21', 'CCA for the year', ZERO, why, sources));
      sheet.money('22', 'UCC at the end of the year', ZERO, why, sources);
      continue;
    }
    const factor = business || row.class === '12' || row.class === '50' ? 'businessCcaFactor' + row.class : 'farmCcaFactor';
    const base = ccaAdjusted(sheet, file, balance, cost, field, conditions, factor, business && !sale ? undefined : sale);
    claims.push(claimCca(sheet, file, base, balance, rates[row.class], entry.days, row.claim, field,
      { input: section + '.days' }, conditions, business && !sale ? [] : [left]));
  }
  function total(part: string, line: string, label: string, parts: LineAmount[]) {
    if (parts.length) area(part).money(line, label, ccaTotal(parts, section + '.classes'), parts.map(p => show(p.amount)).join(' + '), parts);
  }
  if (hasBuildingSale) totalAdditions();
  total('Area D', '9926', 'Total equipment dispositions in the year: Total of column 5', sales);
  total('Area E', '9928', 'Total building dispositions in the year: Total of column 5', buildings);
  return { purchases, claims, recapture, terminal };
}

// Keep the other amounts entered on the same line. Write each printed line only once.
export function equipmentAdjustment(form: Worksheet, [line, label]: readonly [string, string], value: Cents,
  entered: { input: string }, adjustments: Adjustment[], home?: LineAmount) {
  const recapture = line === '8230' || line === '9600' || line === '9575';
  const sources: Source[] = value ? [entered] : [];
  let sum = BigInt(value);
  for (const { balance, left } of adjustments) {
    sum += BigInt(recapture ? -balance.amount : balance.amount);
    sources.push(balance);
    if (!recapture) sources.push(left);
  }
  if (home) {
    sum += BigInt(home.amount);
    sources.push(home);
  }
  const how = !adjustments.length ? 'Current home expenses from T1175 line 9' : recapture ? 'Recapture from negative amounts in Area A column 7'
    : 'Terminal losses from positive amounts in Area A column 7 with no property left';
  return form.money(line, label, checked(sum, entered.input, form), how
    + (adjustments.length && home ? ' plus current home expenses from T1175 line 9' : '') + (value ? ' plus the other amount entered' : ''), sources);
}
