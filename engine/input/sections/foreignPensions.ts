// CRA lines 11500, 25600 and 31400, T2209 note 2. See docs/foreign-pension-2025.md.
import federal from '../../../data/2025/federal.json';
import { ZERO } from '../../money';
import { reasonAt, type Section } from '../section';
import type { TaxInput } from '../types';
import { pensionTaxQuestions, pensionTaxReason, readPensionTax, usSocialSecurity, type Pension } from './foreignPensionTax';
import { taxedCountries } from './foreignIncome';

const year = federal.values.usSocialSecurityContinuityDate.date.slice(0, 4);
export const FOREIGN_PENSION_QUESTIONS = {
  country: 'Which country paid this pension? Enter its three-letter code, such as USA. If unsure, check with the payer.',
  kind: 'Is this a social security pension or another pension? Choose social security for U.S. Social Security. Choose other for a pension from an employer, including a government or military employer. If unsure, check with the payer.',
  amount: [
    'Enter your gross pension for 2025 in Canadian dollars before tax. Enter each amount only once.',
    '- Use the Bank of Canada rate for the day you received it. For payments at different times in the year, use the annual average rate.',
    '- For U.S. Social Security, include Medicare premiums paid on your behalf. Leave out benefits paid to your children, even if you received the money.',
    '- Leave out amounts an allied country paid for disability or death of a war veteran due to war service if that country does not tax them. You do not report them on your return. If unsure, check with the CRA.',
    '- If unsure, check your statement with the payer.',
  ].join('\n'),
  ...pensionTaxQuestions,
  meetsConditions: [
    'Are all these statements true for this pension? Answer no if unsure.',
    '- These were regular pension payments to me. They were not a lump sum or a death benefit. A regular survivor pension counts.',
    '- I included all foreign income tax paid or withheld on this pension. If I left the tax box blank or entered zero, there was none.',
    '- I did not transfer this pension to a registered plan or an annuity.',
    '- This was not a U.S. IRA, 401(k) or railroad retirement payment.',
  ].join('\n'),
  longTerm: [
    'Does either rule apply? Choose unsure if you cannot tell.',
    `- You lived in Canada as a tax resident and received U.S. Social Security continuously from before January 1, ${year} through 2025.`,
    '- For benefits related to someone who died, all three statements below are true.',
    '  - You were their spouse or common-law partner immediately before they died.',
    `  - From before January 1, ${year} until just before death, they were continuously a Canadian tax resident receiving benefits covered by Article XVIII, paragraph 5 of the Canada–U.S. treaty.`,
    '  - From their death through 2025, you were continuously a Canadian tax resident receiving benefits.',
  ].join('\n'),
  exemptAmount: [
    'How much of this pension is tax-free in Canada under a tax treaty? Enter the tax-free amount in Canadian dollars. Do not enter the taxable part or a percentage.',
    '- This is about Canadian tax only. A pension can be tax-free in the country that pays it and still be fully taxable in Canada.',
    '- Enter 0.00 only if you have checked that all of it is taxable in Canada.',
    '- For a German social security pension, the CRA explains how to work out the amount. Use its instructions.',
    '- If you do not know, choose unsure and contact the CRA.',
  ].join('\n'),
  sourceExempt: 'For the part taxable in Canada, does a treaty exempt it from tax in the country that paid the pension? Having no tax withheld does not settle this. Choose unsure if you cannot tell. If only part of that amount is exempt there, enter the parts separately. Ask the CRA if you cannot separate them.',
};

export { usSocialSecurity };

export const foreignPensions: Section<readonly Pension[]> = {
  none: [],
  read(reader, raw, path) {
    if (!Array.isArray(raw)) return reader.fail(path, 'Enter a list of foreign pensions. Use an empty list if you have none.');
    const entries: Pension[] = [];
    for (let i = 0; i < raw.length; i++) {
      const at = `${path}[${i}]`;
      const obj = reader.object(Object.hasOwn(raw, i) ? raw[i] : undefined, at, Object.keys(FOREIGN_PENSION_QUESTIONS));
      if (!obj) continue;
      const country = reader.get(obj, 'country');
      const kind = reader.choice(obj, 'kind', at, ['socialSecurity', 'other'] as const);
      const amount = reader.requiredMoney(obj, 'amount', at);
      const meetsConditions = reader.boolean(obj, 'meetsConditions', at);
      if (typeof country !== 'string' || !/^[A-Z]{3}$/.test(country) || country === 'CAN') {
        reader.fail(at + '.country', 'Enter a foreign country code in three capital letters.');
        continue;
      }
      if (!kind || amount === undefined || meetsConditions === undefined) continue;
      const us = usSocialSecurity({ country, kind });
      const active = amount > ZERO && meetsConditions;
      const answer = (key: 'longTerm' | 'sourceExempt') =>
        reader.get(obj, key) === null ? null : reader.boolean(obj, key, at);
      const key = us ? 'longTerm' : 'exemptAmount';
      if (active && reader.get(obj, key) === undefined) reader.fail(at + '.' + key, FOREIGN_PENSION_QUESTIONS[key]);
      const longTerm = reader.get(obj, 'longTerm') === undefined ? null : answer('longTerm') ?? null;
      const exemptAmount = reader.optionalMoney(obj, 'exemptAmount', at) ?? null;
      const sourceExempt = Object.hasOwn(obj, 'sourceExempt') ? answer('sourceExempt') : undefined;
      if (exemptAmount && exemptAmount > amount) reader.fail(at + '.exemptAmount', 'The tax-free part cannot exceed the gross pension.');
      if (us && exemptAmount) reader.fail(at + '.exemptAmount', 'Leave this blank for U.S. Social Security. BrightTax calculates the deduction.');
      if (!us && longTerm) reader.fail(at + '.longTerm', 'The long-term rule applies only to U.S. Social Security.');
      entries.push(readPensionTax(reader, obj, at, { country, kind, amount, meetsConditions, longTerm, exemptAmount, sourceExempt }));
    }
    return entries;
  },
  reasons(entries, path) {
    let previous: boolean | null = null;
    return entries.flatMap((entry, i) => {
      if (!entry.amount) return [];
      const at = `${path}[${i}]`;
      if (!entry.meetsConditions) return [reasonAt(at + '.meetsConditions', {
        code: 'FOREIGN_PENSION_CONDITIONS', cra: 'T1 line 11500 and Form T2209',
        message: 'BrightTax covers regular foreign pensions, including regular survivor pensions. Lump sums, death benefits, transfers, U.S. IRAs, 401(k) plans and railroad payments need separate review.' +
          (entry.taxPaid ? '\n' + FOREIGN_PENSION_QUESTIONS.meetsConditions : ''),
      })];
      const reason = pensionTaxReason(entry, at);
      if (reason) return [reason];
      if (!usSocialSecurity(entry)) return entry.exemptAmount !== null ? [] : [reasonAt(at + '.exemptAmount', {
        code: 'FOREIGN_PENSION_EXEMPTION', cra: 'T1 lines 11500 and 25600',
        message: 'Contact the CRA to check how much of this pension is tax-free in Canada under a treaty. Then enter that amount in Canadian dollars.',
      })];
      if (entry.longTerm === null || (previous !== null && previous !== entry.longTerm)) return [reasonAt(at + '.longTerm', {
        code: 'US_SOCIAL_SECURITY_HISTORY', cra: 'T1 line 25600',
        message: 'Contact the CRA to confirm which deduction applies to your U.S. Social Security. BrightTax needs one confirmed rate for all your benefits.',
      })];
      previous = entry.longTerm;
      return [];
    });
  },
  warnings(entries, path) {
    return entries.flatMap((p, i) => !p.amount ? [] : [{
      field: `${path}[${i}].amount`, code: 'FOREIGN_PENSION_NOTE',
      message: 'On a paper return, attach a note naming the country and type of ' +
        (p.kind === 'socialSecurity' ? 'social security pension.' : 'pension.') +
        (usSocialSecurity(p) ? ' Specify the U.S. Social Security deduction on line 25600.'
          : ' Check the treaty and CRA line 25600 for any tax-free part. Specify any deduction on line 25600.'),
    }, ...pensionTaxNotes(p, `${path}[${i}]`)]);
  },
  feeds: () => [],
};

function pensionTaxNotes(p: Pension, at: string) {
  if (!p.taxPaid) return [];
  if (p.amount === p.exemptAmount || usSocialSecurity(p) || p.sourceExempt) return [{
    field: at + '.taxPaid', code: 'FOREIGN_PENSION_TAX_EXEMPT',
    message: p.amount === p.exemptAmount
      ? 'This pension is tax-free in Canada under the treaty. You cannot claim a Canadian credit for tax paid on it.'
      : 'The tax treaty leaves this income out of your Canadian foreign tax credit. Ask the foreign tax authority about any tax it should return.',
  }];
  return !p.eligibleTax ? [] : [{
    field: at + '.eligibleTax', code: 'FOREIGN_PENSION_TAX_RECORDS',
    message: 'Keep proof of your pension and the foreign tax paid. For a paper return, include Form T2209, your calculations, supporting documents and Form T2036 if applicable. Check page 2 of T2209 for U.S. records and translation rules. Tell the CRA if the tax changes.',
  }];
}

// T2209 note 2. Article XVIII(5) exempts U.S. Social Security in the U.S.
export function pensionCreditCountries(input: TaxInput) {
  const countries = taxedCountries(input);
  return input.foreignPensions.flatMap((p, i) =>
    p.meetsConditions && p.exemptAmount !== null && !usSocialSecurity(p) && p.amount > p.exemptAmount && (p.taxPaid || countries.has(p.country))
      ? [{ ...p, exemptAmount: p.exemptAmount, path: `foreignPensions[${i}]` }] : []);
}

export function foreignPensionReasons(input: TaxInput) {
  const transferring = input.pensionSplit?.role === 'transferring' && input.pensionSplit.splitAmount;
  if (transferring && input.foreignPensions.some(p => p.taxPaid && p.amount !== p.exemptAmount)) {
    return [reasonAt('pensionSplit.splitAmount', {
      code: 'FOREIGN_PENSION_SPLIT', cra: 'Form T2209, page 1 and note 2',
      message: 'BrightTax cannot split a pension with foreign tax paid or withheld. Check Forms T1032 and T2209 with the CRA.',
    })];
  }
  return pensionCreditCountries(input).flatMap(p => {
    if (p.sourceExempt === null) return [reasonAt(p.path + '.sourceExempt', {
      code: 'FOREIGN_PENSION_SOURCE', cra: 'Form T2209 note 2',
      message: 'Contact the CRA to check whether a treaty exempts this pension in the country that paid it. Then answer the treaty question.',
    })];
    return !p.sourceExempt && transferring
      ? [reasonAt('pensionSplit.splitAmount', {
        code: 'FOREIGN_PENSION_SPLIT', cra: 'Form T2209, page 1 and note 2',
        message: 'Splitting a pension that counts on line 43300 needs a separate foreign tax credit calculation. Check Form T2209 with the CRA.',
      })] : [];
  });
}
