// T5 (25), 5000-D1 page 1 and T2209 pages 1–4. See docs/foreign-income-2025.md.
import { ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import { reasonAt, type Section } from '../section';
import type { TaxInput } from '../types';

type ForeignIncome = {
  readonly country: string;
  readonly interest: Cents;
  readonly dividends: Cents;
  readonly taxPaid: Cents;
};

export const FOREIGN_INCOME_QUESTION = [
  'Do your foreign interest and dividends on T5 slips or without a Canadian slip meet all the conditions that apply? Check T3 amounts in the T3 question instead. Answer no if unsure. Skip this question if you have none.',
  '- Include only your own taxable interest and dividends for 2025 outside registered plans. Answer no if any of this income was from a joint account, even if you know your share.',
  '- Enter the full income before foreign tax. Enter the foreign income tax separately, including tax withheld. Enter zero if none.',
  '- Use Canadian dollars. For foreign amounts, generally use the Bank of Canada rate on the day the income arose. Use the same rate for the tax. For payments at different times, you can use the annual average where allowed.',
  '- Enter foreign income in T5 box 15 and foreign tax in box 16 only if shown on that slip. Enter income without a Canadian slip in the foreign income list. Count each amount once.',
  '- Enter the source country code in three capital letters. Use VARIOUS only for several countries on one statement. If total foreign tax paid exceeds $200, split those amounts by country using the statement notes.',
  '- The credit counts tax up to 15% of income from each investment. Enter the full tax even if it is higher. Use annual amounts for each investment.',
  '- Separate taxed and untaxed income. Split investments with tax above 15% from those below it. When splitting a T5, enter its other boxes only once.',
  '- If you paid foreign tax, include only tax you owed for 2025 on that income. Exclude tax refunded or refundable to you. Answer no if anyone else received or can recover any of that tax. The tax must have gone to the source country or one of its regional or local governments.',
  '- Answer no if you claim any expense for this income, including interest on borrowed money or investment fees. Expenses only for Canadian income are fine.',
  '- If you paid foreign tax, answer no if foreign capital gains or losses outside the T3 footnotes must enter your foreign credit calculation. Check the country where the sale took place and any treaty exemption. Ask the CRA if unsure.',
  '- If you paid foreign tax, check for interest or dividends that a treaty exempts in the source country. Answer no for such income from any country you paid tax to. If total foreign tax was $200 or less, also check countries where you paid no tax and answer no for such income there.',
  '- BrightTax leaves out the optional deduction for tax on these investments on line 23200. It does not apply to tax in T3 box 34. Check that deduction before filing.',
].join('\n');

export function readCountry(reader: Reader, value: unknown, field: string): string | undefined {
  if (typeof value === 'string' && (/^[A-Z]{3}$/.test(value) || value === 'VARIOUS') && value !== 'CAN') return value;
  return reader.fail(field, 'Enter a foreign country code in three capital letters, or VARIOUS for several countries.');
}

export const foreignIncome: Section<readonly ForeignIncome[]> = {
  none: [],
  read: (reader, raw, path) => {
    if (raw === undefined) return [];
    if (!Array.isArray(raw)) return reader.fail(path, 'Enter a list of foreign income amounts, or an empty list if you have none.');
    const entries: ForeignIncome[] = [];
    for (let i = 0; i < raw.length; i++) {
      const at = `${path}[${i}]`;
      const obj = reader.object(Object.hasOwn(raw, i) ? raw[i] : undefined, at, ['country', 'interest', 'dividends', 'taxPaid']);
      if (!obj) continue;
      const country = readCountry(reader, reader.get(obj, 'country'), join(at, 'country'));
      const interest = reader.requiredMoney(obj, 'interest', at);
      const dividends = reader.requiredMoney(obj, 'dividends', at);
      const taxPaid = reader.requiredMoney(obj, 'taxPaid', at);
      if (!country || interest === undefined || dividends === undefined || taxPaid === undefined) continue;
      if (taxPaid && !interest && !dividends) reader.fail(join(at, 'taxPaid'), 'Enter the income this foreign tax was paid on.');
      entries.push({ country, interest, dividends, taxPaid });
    }
    return entries;
  },
  reasons: () => [], warnings: () => [], feeds: () => [],
};

export const foreignIncomeConditions: Section<boolean | null> = {
  none: null,
  read: (reader, raw, path) => raw == null ? null : reader.boolean({ [path]: raw }, path, ''),
  reasons: () => [], warnings: () => [], feeds: () => [],
};

function hasForeignIncome(input: TaxInput): boolean {
  return input.foreignIncome.some(x => x.interest || x.dividends) || input.t5Slips.some(slip => slip.box15);
}

export function checkForeignIncome(reader: Reader, input: TaxInput): void {
  if (input.taxYear === 2025 && hasForeignIncome(input) && input.foreignIncomeConditions === null) {
    reader.fail('foreignIncomeConditions', 'Answer the foreign interest and dividends question, including for a T5.');
  }
  let total = 0n;
  for (const slip of input.t3Slips) total += BigInt(slip.box34 ?? ZERO);
  for (const slip of input.t5Slips) total += BigInt(slip.box16 ?? ZERO);
  for (const entry of input.foreignIncome) total += BigInt(entry.taxPaid);
  if (total > BigInt(Number.MAX_SAFE_INTEGER)) reader.fail('foreignIncome', 'Total foreign tax is too large. Check the slips and other foreign tax paid.');
}

export function foreignReasons(input: TaxInput) {
  return hasForeignIncome(input) && input.foreignIncomeConditions === false ? [reasonAt('foreignIncomeConditions', {
    code: 'FOREIGN_INCOME_CONDITIONS', cra: 'T1 line 12100 and Form T2209',
    message: 'Check the foreign income and tax conditions. Joint investments, expenses for foreign income and foreign gains or losses outside the T3 footnotes that affect the credit need a separate calculation.',
  })] : [];
}
