// T2209 E (25) pages 1, 3–5. Sources and supported cases in docs/foreign-income-2025.md.
import type { Draft, LineCalculation } from '../draft';
import { taxedCountries } from '../input/sections/foreignIncome';
import type { SupportedTaxInput } from '../input/types';
import { add, floorAtZero, minCents, multiplyDivide, subtract, ZERO, type Cents } from '../money';
import { applyRate } from '../rate';
import type { RateFiles } from '../rate-file';
import { UnsupportedError } from '../unsupported-error';
import { federalRates, show, worksheet, type LineAmount } from './worksheet';

function properties(input: SupportedTaxInput) {
  const slips = input.t5Slips.flatMap((slip, i) => {
    const path = `t5Slips[${i}]`;
    return slip.box15 && slip.foreignCountry ? [{
      country: slip.foreignCountry, treatyExempt: slip.treatyExempt, income: slip.box15, tax: slip.box16 ?? ZERO,
      source: path + '.foreignCountry', incomeFields: [path + '.box15'], taxField: path + '.box16',
    }] : [];
  });
  const other = input.foreignIncome.flatMap((entry, i) => {
    const path = `foreignIncome[${i}]`;
    return entry.interest || entry.dividends ? [{
      country: entry.country, treatyExempt: entry.treatyExempt, income: add(entry.interest, entry.dividends), tax: entry.taxPaid,
      source: path + '.country', incomeFields: [path + '.interest', path + '.dividends'], taxField: path + '.taxPaid',
    }] : [];
  });
  return [...slips, ...other];
}

// T691 Part 4 row 2 needs the income that bore tax, before T2209's net income ceiling.
export function foreignTotals(input: SupportedTaxInput) {
  const taxed = properties(input).filter(item => item.tax);
  return { income: add(...taxed.map(item => item.income)), paid: add(...taxed.map(item => item.tax)) };
}

// T2209 note 3. A non-positive signed 23600 stays non-positive after deductions.
// The ratio then has no tax to allocate. T1206 and deductions on 25600 are excluded.
// Note 3 lists 25300 but leaves out 25200. Both claims still change the tax being allocated.
export function creditNetIncome(draft: Draft) {
  const net = draft.get('T1', '23600');
  const less = ['24400', '24900', '25000', '25300', '25395', '25400'].flatMap(line => draft.find('T1', line) ?? []);
  const amount = floorAtZero(subtract(net.amount, add(...less.map(x => x.amount))));
  return { amount, sources: [net, ...less], working: [net, ...less].map(x => show(x.amount)).join(' minus ') };
}

export function taxShare(income: LineAmount, net: ReturnType<typeof creditNetIncome>, tax: Cents) {
  return net.amount === ZERO
    ? { amount: ZERO, working: 'Net income after the T2209 note (3) deductions is zero or less. No tax to allocate' }
    : { amount: multiplyDivide(income.amount, tax, net.amount),
        working: `${show(income.amount)} divided by (${net.working}) times ${show(tax)}` };
}

export function federalForeignCredit(input: SupportedTaxInput, files: RateFiles): LineCalculation {
  return draft => {
    const entries = properties(input);
    const paid = add(...entries.map(item => item.tax));
    if (!paid) return null;
    const rates = federalRates(files.federal, draft.taxYear);
    const limit = rates.rate('foreignPropertyTaxRate');
    const threshold = rates.amount('foreignTaxCountryThreshold');
    const countries = taxedCountries(input);
    const groups = new Map<string, typeof entries>();
    for (const item of entries) {
      if (paid > threshold.amount && item.country === 'VARIOUS') {
        throw new UnsupportedError({
          field: item.source, code: 'FOREIGN_COUNTRY_SPLIT', cra: 'Forms T2209 and T2036',
          message: `Total foreign tax paid exceeds ${show(threshold.amount)}. Use the notes with your slip to split the income and tax by country before entering them.`,
        });
      }
      // T2209 page 3 and note 2 apply before any pooling at or below the threshold.
      if (!countries.has(item.country) || item.treatyExempt) continue;
      const key = paid > threshold.amount ? item.country : 'combined';
      const group = groups.get(key);
      if (group) group.push(item);
      else groups.set(key, [item]);
    }
    const claims = [...groups.values()];
    const net = creditNetIncome(draft);
    const basic = draft.get('T1', '42900');
    const dividend = draft.find('T1', '40425');
    const base = add(basic.amount, dividend?.amount ?? ZERO);
    const credits = claims.map((group, i) => {
      const part = claims.length > 1 ? `Country ${i + 1}` : undefined;
      const sheet = worksheet(draft.taxYear, 'T2209', part, draft.lines);
      const fields = group.flatMap(item => [item.source, ...item.incomeFields]).map(name => ({ input: name }));
      // Note 1 excludes the amount deductible under 20(11) even when it is not deducted.
      const allowed = group.map(item => minCents(item.tax, applyRate(item.income, limit.rate)));
      const tax = sheet.money('43100', 'Non-business income tax paid to a foreign country (1)', add(...allowed),
        group.map(item => `Lesser of ${show(item.tax)} and ${limit.rate.text} of ${show(item.income)}`).join(' + '),
        [...fields, ...group.map(item => ({ input: item.taxField })), limit, threshold]);
      const gross = add(...group.map(item => item.income));
      const income = sheet.money('43300', 'Net foreign non-business income (2)', minCents(gross, net.amount),
        `Lesser of ${show(gross)} and net income after deductions, ${show(net.amount)}`, [...fields, ...net.sources]);
      const share = taxShare(income, net, base);
      const row2 = sheet.money('2', 'Line 2', share.amount,
        share.working + (dividend ? `. Basic federal tax includes the dividend credit of ${show(dividend.amount)}` : ''),
        [income, ...net.sources, basic, ...(dividend ? [dividend] : [])]);
      return sheet.money('3', 'Federal non-business foreign tax credit', minCents(tax.amount, row2.amount, basic.amount),
        `Lesser of ${show(tax.amount)} and ${show(row2.amount)}, limited to line 42900, ${show(basic.amount)}`, [tax, row2, basic]);
    });
    const form = worksheet(draft.taxYear, 'T2209', undefined, draft.lines);
    const row12 = form.money('12', 'Enter the amount from line 3, if any.', minCents(add(...credits.map(x => x.amount)), basic.amount),
      `Line 3 amounts: ${credits.map(x => show(x.amount)).join(' + ')}, limited to line 42900, ${show(basic.amount)}`, [...credits, basic]);
    const row13 = form.money('13', 'Federal foreign tax credit', row12.amount, 'Line 12. Line 11 is blank', [row12]);
    return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('40500', 'Federal foreign tax credit (complete Form T2209)',
      row13.amount, 'Form T2209 line 13', [row13]);
  };
}
