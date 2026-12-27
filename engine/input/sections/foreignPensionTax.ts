// T2209 pp. 1–4, folio S5-F2-C1 1.32–45, 1.66–68 and Canada–U.S. treaty XVIII, XXIV and XXIX.
// See docs/foreign-pension-2025.md for the limit on regional taxes.
import federal from '../../../data/2025/federal.json';
import { formatDollars, ZERO, type Cents } from '../../money';
import { applyRate, parseRate } from '../../rate';
import type { Obj, Reader } from '../reader';
import { reasonAt } from '../section';

const usLimit = parseRate(federal.values.usPeriodicPensionTaxRate.rate);
export const pensionTaxQuestions = {
  taxPaid: 'How much foreign income tax did you pay on this pension for 2025? Include tax taken off your payments. Count it only once, before refunds. Leave this blank or enter 0.00 if there was none. Leave out Medicare premiums and pension plan contributions. Use Canadian dollars and the same exchange rate as for the pension.',
  eligibleTax: 'How much of that foreign tax counts for the Canadian credit? Enter it in Canadian dollars. Enter 0.00 if none counts. Choose unsure if you cannot tell.',
  taxConditions: 'Are these statements true for this pension? Answer no if unsure.',
};

export function pensionTaxHelp(country: string) {
  return [
    'Start with your foreign tax assessment and proof of payment. If the tax taken off was final, use the pension tax slip.',
    `For example, if the treaty allows ${usLimit.text} of a $10,000 pension, the most you can count is $1,500. If $2,000 was taken off and your final tax was $1,200, enter $1,200.`,
    'Count only income tax you paid for 2025 on the part of this pension taxed in both countries. Leave out any tax returned to you or anyone else, or that anyone can get back.',
    'Check the pension section of Canada’s tax treaty with that country. If it sets a limit, use no more than that limit, even if more was taken off. Ask the foreign tax authority whether you can get the rest back.',
    ...(country === 'USA' ? [`For a regular U.S. pension, count no more than ${usLimit.text} of each payment before tax. If you are a U.S. citizen, also count no more than the U.S. tax you would owe on it if you were not a citizen. Check with the CRA if you are unsure.`] : []),
    'Enter payments separately if the treaty limit or the share taken off changed.',
    'If your assessment covers other income, ask the foreign tax authority or your tax preparer for the amount for this pension for 2025.',
    "If that country's tax year is not January to December, the tax may need to be divided between the years to match 2025. Ask your tax preparer or the CRA if you are unsure how.",
    'If you are unsure about the treaty or the tax on the taxable part, check with the CRA.',
  ].join('\n');
}

type Payment = {
  readonly country: string;
  readonly kind: 'socialSecurity' | 'other';
  readonly amount: Cents;
  readonly meetsConditions: boolean;
  readonly longTerm: boolean | null;
  readonly exemptAmount: Cents | null;
  readonly sourceExempt: boolean | null | undefined;
};

export const usSocialSecurity = (entry: Pick<Payment, 'country' | 'kind'>) =>
  entry.country === 'USA' && entry.kind === 'socialSecurity';

export type Pension = Payment & {
  readonly taxPaid: Cents;
  readonly eligibleTax: Cents | null;
  readonly taxConditions: boolean | null;
};

export function pensionTaxPrompts(p: Pension) {
  const us = usSocialSecurity(p);
  if (!p.amount || !p.taxPaid || !p.meetsConditions) return {};
  if (us ? p.longTerm === null : p.exemptAmount === null || p.amount <= p.exemptAmount || p.sourceExempt == null) return {};
  const exempt = us || p.sourceExempt;
  const eligibleTax = exempt ? undefined : pensionTaxHelp(p.country) + '\n' + pensionTaxQuestions.eligibleTax;
  if (!exempt && p.eligibleTax === null) return { eligibleTax };
  const points = [
    pensionTaxQuestions.taxConditions,
    '- Apart from Canadian tax, I paid income tax on it only to the national government of the country that paid the pension. No state, province, city or other local government in that country taxed it.',
  ];
  if (!exempt) {
    points.push('- I checked the final tax on this pension against any treaty limit. I left out tax on the tax-free part and any tax anyone can get back.');
    if (p.country === 'USA') points.push(`- These were regular U.S. pension payments for my own benefit. I counted no more than ${usLimit.text} of the pension before tax. If I am a U.S. citizen, I also counted no more than the U.S. tax I would owe on this pension if I were not a citizen.`);
    if (p.eligibleTax) points.push(
      '- If some payments had tax taken off and others did not, I entered them as separate pensions.',
      '- I am not claiming expenses or other deductions against this pension, apart from the part that is tax-free in Canada.',
      '- If I sold property or investments in that country outside a registered plan, a treaty exempts any gain there. Leave out gains reported in T3 notes.');
  }
  return { eligibleTax, taxConditions: points.join('\n') };
}

export function readPensionTax(reader: Reader, obj: Obj, at: string, payment: Payment): Pension {
  const taxPaid = reader.optionalMoney(obj, 'taxPaid', at) ?? ZERO;
  const eligibleTax = reader.optionalMoney(obj, 'eligibleTax', at) ?? null;
  const taxConditions = reader.get(obj, 'taxConditions') == null ? null : reader.boolean(obj, 'taxConditions', at) ?? null;
  const p = { ...payment, taxPaid, eligibleTax, taxConditions };
  const field = at + '.eligibleTax';
  const prompts = pensionTaxPrompts(p);
  const limit = eligibleTax && p.country === 'USA' ? applyRate(p.amount, usLimit) : null;
  if (!p.amount && (taxPaid || eligibleTax)) {
    reader.fail(at + '.amount', 'Enter the gross pension or clear both the foreign tax paid and the amount that counts for the Canadian credit.');
  } else if (eligibleTax && !taxPaid) {
    reader.fail(at + '.taxPaid', 'The foreign tax paid box is blank or zero. Enter the tax paid or clear the earlier amount that counts for the Canadian credit.');
  } else if (eligibleTax && usSocialSecurity(p)) {
    reader.fail(at + '.kind', 'You chose U.S. Social Security as the pension type. Clear the earlier amount that counts for the Canadian credit.');
  } else if (eligibleTax && p.meetsConditions && p.exemptAmount === p.amount) {
    reader.fail(at + '.exemptAmount', 'You entered the whole pension as tax-free in Canada. Clear the earlier amount that counts for the Canadian credit.');
  } else if (eligibleTax && p.meetsConditions && p.exemptAmount !== null && p.sourceExempt) {
    reader.fail(at + '.sourceExempt', 'You answered yes to the treaty exemption in the paying country. Clear the earlier amount that counts for the Canadian credit.');
  } else if (prompts.eligibleTax && eligibleTax && eligibleTax > taxPaid) {
    reader.fail(field, 'The tax that counts cannot exceed the foreign tax you paid or had taken off.');
  } else if (prompts.eligibleTax && eligibleTax && limit !== null && eligibleTax > limit) {
    reader.fail(field, `Count no more than ${formatDollars(limit)} here. That is ${usLimit.text} of the U.S. pension you entered. A difference of a few cents can come from rounding. If clearly more than ${usLimit.text} was taken off, ask the U.S. tax authority whether you can get the rest back.`);
  } else {
    if (prompts.eligibleTax && !Object.hasOwn(obj, 'eligibleTax')) reader.fail(field, pensionTaxQuestions.eligibleTax);
    if (prompts.taxConditions && !Object.hasOwn(obj, 'taxConditions')) reader.fail(at + '.taxConditions', prompts.taxConditions);
  }
  return p;
}

export function pensionTaxReason(p: Pension, at: string) {
  const prompts = pensionTaxPrompts(p);
  if (prompts.eligibleTax && p.eligibleTax === null) return reasonAt(at + '.eligibleTax', {
    code: 'FOREIGN_PENSION_TAX_UNKNOWN', cra: 'Form T2209 note 1',
    message: 'Check your final tax and the treaty limit with the foreign tax authority or the CRA. BrightTax needs the amount for the part of this pension taxed in both countries.',
  });
  if (prompts.taxConditions && !p.taxConditions) return reasonAt(at + '.taxConditions', {
    code: 'FOREIGN_PENSION_TAX_CONDITIONS', cra: 'Form T2209 notes 1 and 2',
    message: 'Check the foreign tax confirmation for this pension. ' + (prompts.eligibleTax
      ? 'BrightTax needs confirmed pension tax from the paying country. Tax charged by another government, unclear treaty amounts, mixed payments, related deductions or sales may need a separate calculation. Check Form T2209 with the CRA.'
      : 'A state, province or local tax can change how the treaty applies. Ask the CRA how to report it on Form T2209.') +
      '\n' + prompts.taxConditions,
  });
}
