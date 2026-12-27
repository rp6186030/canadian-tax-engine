// T5 (25), 5000-D1 page 1 and T2209 pages 1–4. See docs/foreign-income-2025.md.
import { readJoint, type Joint } from './jointInvestments';
import { ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import { reasonAt, type Section } from '../section';
import type { TaxInput } from '../types';

type ForeignIncome = Joint & {
  readonly country: string;
  readonly interest: Cents;
  readonly dividends: Cents;
  readonly taxPaid: Cents;
  readonly treatyExempt: boolean | null;
};

export const FOREIGN_INCOME_QUESTION = [
  'Is all of this true for your foreign interest and dividends on T5 slips or without a Canadian slip? Answer no if unsure. Skip this if you have none. Check T3 income in the T3 question.',
  '- It is your own 2025 income from outside registered plans such as an RRSP or TFSA. For joint investments, enter your share only of the income and foreign tax, with or without a T5.',
  '- You entered each amount once, in Canadian dollars and before foreign tax. Generally use the Bank of Canada rate on the day the income arose, and the same rate for the tax. For several payments in the year, you can use the annual average rate.',
  '- You are not claiming any expense for earning this income, such as interest on borrowed money or investment fees.',
].join('\n');

export const FOREIGN_TAX_QUESTION = [
  'You entered foreign tax from a T5 or without a Canadian slip. Is all of this true for it? Answer no if unsure.',
  '- The country the income came from, or one of its regional or local governments, charged the tax on this income.',
  '- You left out any tax that was or can be refunded to you, and any tax above the limit in the tax treaty. For U.S. dividends, the limit is generally 15%. Nobody else received or can recover any of the tax you entered.',
  '- If any one investment was charged more than 15%, you entered it on its own line.',
  '- Each line has only taxed income or only untaxed income. Enter income that had no foreign tax, such as interest from a U.S. bank account, on its own line, even if it came from the same country as taxed income. If a T5 mixes them, enter it as two slips and enter its other boxes only once.',
  '- You entered income from different countries on separate lines. If one statement covers several countries or does not name the country, you can enter VARIOUS while your total foreign tax, including T3 box 34, is $200 or less. Count tax from all slips and investments and the pension tax that counts for your Canadian credit.',
  '- Leave out gains reported in T3 footnotes for this point. You did not sell investments in a country that charged this tax, or a tax treaty exempts any gain on them there. The Canada–U.S. treaty generally does this for shares sold on a U.S. stock exchange. It does not cover U.S. real estate interests.',
].join('\n');

export const TREATY_EXEMPT_QUESTION =
  'Does a tax treaty exempt this income from tax in the country it came from? Interest from a U.S. bank account is generally exempt there. Its income still counts on your Canadian return. If unsure, check with the CRA before answering.';

export function readCountry(reader: Reader, value: unknown, field: string): string | undefined {
  if (typeof value === 'string' && (/^[A-Z]{3}$/.test(value) || value === 'VARIOUS') && value !== 'CAN') return value;
  return reader.fail(field, 'Enter a foreign country code in three capital letters. Enter VARIOUS if the statement covers several countries or does not name the country.');
}

export const foreignIncome: Section<readonly ForeignIncome[]> = {
  none: [],
  read: (reader, raw, path) => {
    if (raw === undefined) return [];
    if (!Array.isArray(raw)) return reader.fail(path, 'Enter a list of foreign income amounts, or an empty list if you have none.');
    const entries: ForeignIncome[] = [];
    for (let i = 0; i < raw.length; i++) {
      const at = `${path}[${i}]`;
      const obj = reader.object(Object.hasOwn(raw, i) ? raw[i] : undefined, at, ['joint', 'country', 'interest', 'dividends', 'taxPaid', 'treatyExempt']);
      if (!obj) continue;
      const country = readCountry(reader, reader.get(obj, 'country'), join(at, 'country'));
      const interest = reader.requiredMoney(obj, 'interest', at);
      const dividends = reader.requiredMoney(obj, 'dividends', at);
      const taxPaid = reader.requiredMoney(obj, 'taxPaid', at);
      if (!country || interest === undefined || dividends === undefined || taxPaid === undefined) continue;
      if (taxPaid && !interest && !dividends) reader.fail(join(at, 'taxPaid'), 'Enter the income this foreign tax was paid on.');
      const treatyExempt = reader.get(obj, 'treatyExempt') == null ? null : reader.boolean(obj, 'treatyExempt', at) ?? null;
      entries.push({ ...readJoint(reader, obj, at), country, interest, dividends, taxPaid, treatyExempt });
    }
    return entries;
  },
  reasons: () => [],
  warnings: (entries, path) => entries.flatMap((entry, i) => entry.interest ? [{
    code: 'JOINT_INTEREST_SHARE', field: `${path}[${i}].interest`,
    message: 'For a joint account or investment, enter only your share, generally based on how much you contributed.',
  }] : []),
  feeds: () => [],
};

export const foreignIncomeConditions: Section<boolean | null> = {
  none: null,
  read: (reader, raw, path) => raw == null ? null : reader.boolean({ [path]: raw }, path, ''),
  reasons: () => [], warnings: () => [], feeds: () => [],
};

export const foreignTaxConditions = foreignIncomeConditions;

function hasForeignIncome(input: TaxInput): boolean {
  return input.foreignIncome.some(x => x.interest || x.dividends) || input.t5Slips.some(slip => slip.box15);
}

function hasDirectTax(input: TaxInput): boolean {
  return input.t5Slips.some(slip => slip.box16) || input.foreignIncome.some(entry => entry.taxPaid);
}

function investmentTaxCountries(input: TaxInput): Set<string> {
  const countries = new Set<string>();
  for (const slip of input.t5013Slips) {
    if (!slip.hasOtherBoxesOrCodes) for (const f of slip.foreign) if (f.box171) countries.add(f.country);
  }
  for (const slip of input.t3Slips) if (slip.box34 && slip.foreignCountry) countries.add(slip.foreignCountry);
  for (const slip of input.t5Slips) if (slip.box16 && slip.foreignCountry) countries.add(slip.foreignCountry);
  for (const entry of input.foreignIncome) if (entry.taxPaid) countries.add(entry.country);
  return countries;
}

export function taxedCountries(input: TaxInput, investments = investmentTaxCountries(input)): Set<string> {
  const countries = new Set(investments);
  for (const p of input.foreignPensions) {
    if (p.eligibleTax && p.meetsConditions && p.taxConditions && p.sourceExempt === false) countries.add(p.country);
  }
  return countries;
}

export function checkForeignIncome(reader: Reader, input: TaxInput): void {
  if (input.taxYear !== 2025) return;
  if (hasForeignIncome(input) && input.foreignIncomeConditions === null) {
    reader.fail('foreignIncomeConditions', 'Answer the foreign interest and dividends question, including for a T5.');
  }
  const investments = investmentTaxCountries(input);
  const countries = taxedCountries(input, investments);
  if (hasDirectTax(input) && input.foreignTaxConditions === null) {
    reader.fail('foreignTaxConditions', 'Answer the foreign tax question, including for a T5.');
  }
  let total = 0n;
  function check(path: string, country: string, tax: Cents, exempt: boolean | null) {
    total += BigInt(tax);
    if (tax && exempt) reader.fail(join(path, 'treatyExempt'), 'Check the foreign tax entered for income exempt in the source country.');
    if (!tax && countries.has(country) && exempt === null) reader.fail(join(path, 'treatyExempt'), TREATY_EXEMPT_QUESTION);
  }
  input.t5013Slips.forEach((slip, i) => slip.foreign.forEach((f, j) => {
    if (!slip.hasOtherBoxesOrCodes && f.box135) check(`t5013Slips[${i}].foreign[${j}]`, f.country, f.box171 ?? ZERO, f.treatyExempt);
  }));
  input.t3Slips.forEach((slip, i) => {
    if ((slip.box25 || slip.foreignCapitalGains) && slip.foreignCountry) {
      // A blank T3 answer historically meant no. Require a decision when a pension brings in a new country.
      const exempt = slip.treatyExempt === undefined ? (investments.has(slip.foreignCountry) ? false : null) : slip.treatyExempt;
      check(`t3Slips[${i}]`, slip.foreignCountry, slip.box34 ?? ZERO, exempt);
    }
  });
  input.t5Slips.forEach((slip, i) => {
    if (slip.box15 && slip.foreignCountry) check(`t5Slips[${i}]`, slip.foreignCountry, slip.box16 ?? ZERO, slip.treatyExempt);
  });
  input.foreignIncome.forEach((entry, i) => {
    if (entry.interest || entry.dividends) check(`foreignIncome[${i}]`, entry.country, entry.taxPaid, entry.treatyExempt);
  });
  if (total > BigInt(Number.MAX_SAFE_INTEGER)) {
    reader.fail('foreignIncome', 'Total foreign tax is too large. Check the slips and other foreign tax paid.');
    return;
  }
  for (const [i, pension] of input.foreignPensions.entries()) {
    total += BigInt(pension.eligibleTax ?? ZERO);
    if (total > BigInt(Number.MAX_SAFE_INTEGER)) {
      reader.fail(`foreignPensions[${i}].eligibleTax`, 'Total foreign tax is too large. Check your pension tax and other foreign tax paid.');
      break;
    }
  }
}

export function foreignReasons(input: TaxInput) {
  const reason = {
    code: 'FOREIGN_INCOME_CONDITIONS', cra: 'T1 line 12100 and Form T2209',
    message: 'Check the conditions in the foreign income questions. Expenses for foreign income and foreign gains or losses outside the T3 footnotes that affect the credit need a separate calculation.',
  } as const;
  const reasons = [];
  if (hasForeignIncome(input) && input.foreignIncomeConditions === false) reasons.push(reasonAt('foreignIncomeConditions', reason));
  if (input.foreignTaxConditions === false && hasDirectTax(input)) reasons.push(reasonAt('foreignTaxConditions', reason));
  return reasons;
}
