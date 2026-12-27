// T2209 E (25) pages 1, 3–5. Sources and supported cases in docs/foreign-income-2025.md.
import type { Draft, LineCalculation } from '../draft';
import { pensionCreditCountries } from '../input/sections/foreignPensions';
import { EntryError } from '../entry-error';
import { taxedCountries } from '../input/sections/foreignIncome';
import type { SupportedTaxInput } from '../input/types';
import { add, floorAtZero, minCents, multiplyDivide, subtract, ZERO, type Cents } from '../money';
import { applyRate } from '../rate';
import type { RateFiles } from '../rate-file';
import { UnsupportedError } from '../unsupported-error';
import { federalRates, show, worksheet, type LineAmount } from './worksheet';

function properties(input: SupportedTaxInput) {
  const trusts = input.t3Slips.flatMap((slip, i) => {
    const path = `t3Slips[${i}]`;
    const fields = (['box25', 'foreignCapitalGains'] as const).filter(key => slip[key]);
    // T4013 Box 21: the footnote already gives the taxable portion. Never include it on 12100.
    return fields.length && slip.foreignCountry ? [{
      country: slip.foreignCountry, treatyExempt: slip.treatyExempt, income: add(slip.box25 ?? ZERO, slip.foreignCapitalGains ?? ZERO),
      tax: slip.box34 ?? ZERO, allocated: true, source: path + '.foreignCountry',
      incomeFields: fields.map(key => path + '.' + key), taxField: path + '.box34',
    }] : [];
  });
  const slips = input.t5Slips.flatMap((slip, i) => {
    const path = `t5Slips[${i}]`;
    return slip.box15 && slip.foreignCountry ? [{
      country: slip.foreignCountry, treatyExempt: slip.treatyExempt, income: slip.box15, tax: slip.box16 ?? ZERO, allocated: false,
      source: path + '.foreignCountry', incomeFields: [path + '.box15'], taxField: path + '.box16',
    }] : [];
  });
  const partners = input.t5013Slips.flatMap((s, i) => s.foreign.flatMap((f, j) => {
    const path = `t5013Slips[${i}].foreign[${j}]`;
    return f.box135 ? [{
      country: f.country, treatyExempt: f.treatyExempt, income: f.box135, tax: f.box171 ?? ZERO, allocated: false,
      source: path + '.country', incomeFields: [path + '.box135'], taxField: path + '.box171',
    }] : [];
  }));
  const other = input.foreignIncome.flatMap((entry, i) => {
    const path = `foreignIncome[${i}]`;
    return entry.interest || entry.dividends ? [{
      country: entry.country, treatyExempt: entry.treatyExempt, income: add(entry.interest, entry.dividends), tax: entry.taxPaid, allocated: false,
      source: path + '.country', incomeFields: [path + '.interest', path + '.dividends'], taxField: path + '.taxPaid',
    }] : [];
  });
  return [...trusts, ...slips, ...partners, ...other];
}

// T691 Part 4 row 2 needs the income that bore tax, before T2209's net income ceiling.
export function foreignTotals(input: SupportedTaxInput) {
  const taxed = properties(input).filter(item => item.tax);
  const pensions = pensionCreditCountries(input).filter(p => p.eligibleTax);
  // Folio S5-F2-C1, paras 1.66–1.67 and 1.71: row 3 uses the same countries
  // and treaty exclusions as 43300, even if another entry bore the tax.
  const countries = taxedCountries(input);
  // At the 2025 inclusion rate the other half equals the taxable footnote, up to
  // rounding. It cannot exceed the amount actually left in that slip's box 21.
  const gains = input.t3Slips.flatMap(({ box21, foreignCapitalGains, foreignCountry, treatyExempt }) =>
    box21 && foreignCapitalGains && foreignCountry && countries.has(foreignCountry) && !treatyExempt
      ? [minCents(foreignCapitalGains, subtract(box21, foreignCapitalGains))] : []);
  return {
    income: add(...taxed.map(item => item.income), ...pensions.map(p => subtract(p.amount, p.exemptAmount))),
    paid: add(...taxed.map(item => item.tax), ...pensions.map(p => p.eligibleTax!)),
    nonTaxableGains: add(...gains), hasDirectTax: taxed.some(item => !item.allocated),
  };
}

// T2209 note 3. A non-positive signed 23600 stays non-positive after deductions.
// The ratio then has no tax to allocate. Only treaty-exempt pensions reach 25600.
// Note 3 lists 25300 but leaves out 25200. Both claims still change the tax being allocated.
export function creditNetIncome(draft: Draft) {
  const net = draft.get('T1', '23600');
  const less = ['24400', '24900', '25000', '25300', '25395', '25400', '25600'].flatMap(line => draft.find('T1', line) ?? []);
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
    const pensions = pensionCreditCountries(input);
    const paid = add(...entries.map(item => item.tax), ...pensions.map(p => p.eligibleTax ?? ZERO));
    if (!paid) return null;
    const rates = federalRates(files.federal, draft.taxYear);
    const limit = rates.rate('foreignPropertyTaxRate');
    const threshold = rates.amount('foreignTaxCountryThreshold');
    const countries = taxedCountries(input);
    const groups = new Map<string, { investments: typeof entries; pensions: typeof pensions }>();
    function claim(country: string) {
      const key = paid > threshold.amount ? country : 'combined';
      if (!groups.has(key)) groups.set(key, { investments: [], pensions: [] });
      return groups.get(key)!;
    }
    for (const item of entries) {
      if (paid > threshold.amount && item.country === 'VARIOUS') {
        throw new UnsupportedError({
          field: item.source, code: 'FOREIGN_COUNTRY_SPLIT', cra: 'Forms T2209 and T2036',
          message: `Your total foreign tax is more than ${show(threshold.amount)}, so Form T2209 needs the income and tax for each country. Enter one line for each country instead of VARIOUS. If your slip does not show the countries, ask the fund company or payer.`,
        });
      }
      // T2209 page 3 and note 2 apply before any pooling at or below the threshold.
      if (!countries.has(item.country) || item.treatyExempt) continue;
      claim(item.country).investments.push(item);
    }
    for (const p of pensions) if (countries.has(p.country)) claim(p.country).pensions.push(p);
    const claims = [...groups.values()];
    const net = creditNetIncome(draft);
    const basic = draft.get('T1', '42900');
    const dividend = draft.find('T1', '40425');
    const base = add(basic.amount, dividend?.amount ?? ZERO);
    const credits = claims.map(({ investments, pensions }, i) => {
      const part = claims.length > 1 ? `Country ${i + 1}` : undefined;
      const sheet = worksheet(draft.taxYear, 'T2209', part, draft.lines);
      const fields = investments.flatMap(item => [item.source, ...item.incomeFields]).map(name => ({ input: name }));
      // Note 1 excludes the amount deductible under 20(11) even when it is not deducted.
      // IT-506 paragraph 11: neither deduction applies to the beneficiary's allocated box 34.
      const allowed = investments.map(item => item.allocated ? item.tax : minCents(item.tax, applyRate(item.income, limit.rate)));
      const working = investments.map(item => item.allocated ? `T3 box 34: ${show(item.tax)}` : `Lesser of ${show(item.tax)} and ${limit.rate.text} of ${show(item.income)}`);
      // No property-income limit on a regular pension. Use only the confirmed tax on the non-exempt part.
      const pensionFields = ['country', 'kind', 'amount', 'exemptAmount', 'sourceExempt'];
      const paidPensions = pensions.filter(p => p.eligibleTax);
      const pensionTaxSources = paidPensions.flatMap(p => [...pensionFields, 'taxPaid', 'eligibleTax', 'taxConditions']
        .map(key => ({ input: p.path + '.' + key })));
      for (const p of paidPensions) {
        allowed.push(p.eligibleTax!);
        working.push(`Eligible pension tax: ${show(p.eligibleTax!)} of ${show(p.taxPaid)} paid or withheld`);
      }
      const tax = sheet.money('43100', 'Non-business income tax paid to a foreign country (1)', add(...allowed), working.join(' + '),
        [...fields, ...investments.map(item => ({ input: item.taxField })), ...pensionTaxSources,
          ...(investments.some(item => !item.allocated) ? [limit] : []),
          ...(paidPensions.some(p => p.country === 'USA') ? [rates.rate('usPeriodicPensionTaxRate')] : []), threshold]);
      // Note 2 excludes amounts exempt in either country.
      const pensionSources = pensions.flatMap(p => pensionFields.map(key => ({ input: p.path + '.' + key })));
      let gross = add(...investments.map(item => item.income));
      for (const p of pensions) {
        if (p.sourceExempt) continue;
        const taxable = subtract(p.amount, p.exemptAmount);
        if (BigInt(gross) + BigInt(taxable) > BigInt(Number.MAX_SAFE_INTEGER)) {
          throw new EntryError(p.path + '.amount', 'The foreign income on line 43300 is too large. Check your pension and investment amounts.');
        }
        gross = add(gross, taxable);
      }
      const income = sheet.money('43300', 'Net foreign non-business income (2)', minCents(gross, net.amount),
        `Lesser of ${show(gross)} and net income after deductions, ${show(net.amount)}`, [...fields, ...pensionSources, ...net.sources]);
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
