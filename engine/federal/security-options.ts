// T1212 E (25), 5000-R E (25) pages 3 and 5. See docs/security-options-2025.md.
import type { AddedLine } from '../added-lines';
import type { Draft } from '../draft';
import type { SupportedTaxInput, Warning } from '../input/types';
import { claimsVolunteerCredit } from '../input/sections/volunteer';
import type { Feed } from '../input/section';
import { add, subtract, ZERO, type Cents } from '../money';
import { applyRate } from '../rate';
import { FED_LINES } from './fed-lines';
import { federalRates, show, worksheet, type LineAmount, type Rates, type Source } from './worksheet';

const field = (name: string) => ({ input: 'deferredSecurityOptions.' + name });

function statement(draft: Draft, opening: Cents, due: Cents) {
  const form = worksheet(draft.taxYear, 'T1212', undefined, draft.lines);
  const one = form.money('1', "Opening balance of deferred security options benefits: (from your previous year's notice of assessment or reassessment)",
    opening, 'Balance from your 2024 assessment or reassessment', [field('openingBalance'), field('meetsConditions')]);
  const two = form.money('65210', 'Benefits that can no longer be deferred. Enter this amount on line 10100 of your return (1)',
    due, 'Deferred benefits on securities disposed of in 2025', [field('benefitsNoLongerDeferred'), one]);
  form.money('65220', 'Closing balance of deferred security options benefits: line 1 minus line 2', subtract(opening, due),
    `${show(opening)} minus ${show(due)}`, [one, two]);
  return two;
}

function write(draft: Draft, line: '10100' | '24900', slips: readonly Feed[], benefit?: LineAmount,
  rate?: ReturnType<Rates['rate']>, plan?: SupportedTaxInput['wageLossReplacement']) {
  const sources: Source[] = slips.map(({ input }) => ({ input }));
  const terms = slips.length ? ['Sum of slips: ' + slips.map(slip => show(slip.amount)).join(' + ')] : [];
  const amounts = slips.map(slip => slip.amount);
  if (plan?.unusedContributions) {
    sources.push({ input: 'wageLossReplacement.unusedContributions' }, { input: 'wageLossReplacement.payments' });
    terms[0] += ' minus unused wage-loss contributions of ' + show(plan.unusedContributions);
    amounts.push(subtract(ZERO, plan.unusedContributions));
  }
  if (slips.some(s => s.input.endsWith('.box87'))) {
    terms[0] += ' (including box 87 because you claimed a federal volunteer amount)';
    sources.push({ input: 'volunteer.claim' });
  }
  if (benefit?.amount) {
    sources.push(benefit);
    if (rate) sources.push(rate);
    terms.push(`Form T1212 line 2: ${show(benefit.amount)}` + (rate ? ' times ' + rate.rate.text : ''));
    amounts.push(rate ? applyRate(benefit.amount, rate.rate) : benefit.amount);
  }
  if (!amounts.length) return null;
  const total = add(...amounts);
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money(line, FED_LINES[line], total, terms.join(' plus '), sources);
}

const volunteerPay = (input: SupportedTaxInput) => input.t4Slips.flatMap((s, i) =>
  s.box87 ? [{ line: '10100' as const, input: `t4Slips[${i}].box87`, amount: s.box87 }] : []);

export const exemptPay: AddedLine = input => draft => {
  const pay = volunteerPay(input);
  if (!pay.length || claimsVolunteerCredit(input)) return null;
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('10105', 'Tax-exempt income for emergency services volunteers',
    add(...pay.map(p => p.amount)), 'Exempt T4 box 87 amounts: ' + pay.map(p => show(p.amount)).join(' + '),
    [...pay.map(p => ({ input: p.input })), { input: 'volunteer' }]);
};

export const planContributions: AddedLine = ({ wageLossReplacement: plan }) => draft => {
  if (!plan?.contributions) return null;
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('10130', 'Wage-loss replacement contributions',
    plan.contributions, 'Total employee contributions shown on the plan records', [{ input: 'wageLossReplacement.contributions' }]);
};

export const employmentIncome: AddedLine = input => draft => {
  const entry = input.deferredSecurityOptions;
  const benefit = entry ? statement(draft, entry.openingBalance, entry.benefitsNoLongerDeferred) : undefined;
  const taxable = claimsVolunteerCredit(input) ? volunteerPay(input) : [];
  return write(draft, '10100', [...draft.fed('10100'), ...taxable], benefit, undefined, input.wageLossReplacement);
};

export const securityOptionsDeduction: AddedLine = ({ deferredSecurityOptions: entry }, files) => draft => {
  const benefit = entry?.benefitsNoLongerDeferred ? draft.get('T1212', '65210') : undefined;
  const rate = benefit ? federalRates(files.federal, draft.taxYear).rate('deferredOptionsRate') : undefined;
  return write(draft, '24900', draft.fed('24900'), benefit, rate);
};

// T1A E (25), Part 2 B. Line 25300 has its own later check.
export function beforeLossClaims(draft: Draft) {
  return add(...['24400', '24900', '25000'].map(line => draft.find('T1', line)?.amount ?? ZERO));
}

export function optionWarnings(input: SupportedTaxInput, draft: Draft): Warning[] {
  const notes: Warning[] = [];
  const due = input.deferredSecurityOptions?.benefitsNoLongerDeferred;
  if (due || input.t4Slips.some(slip => slip.box38 || slip.box90)) notes.push({
    code: 'OPTION_SECURITIES', field: 'capitalGains',
    message: 'If you sold or exchanged option shares or units, enter the sale separately on Schedule 3. The cost is what you paid plus the full taxable benefit for the ones you sold, even if you claimed a deduction. If you sold only some, leave out the price and benefit of those you kept. Count the benefit only once, and check whether your broker’s cost already includes it. If you own others of the same kind, check the identical property rules in Guide T4037.',
  });
  if (input.t4Slips.some(s => (s.box38 || s.box90) && !s.box39 && !s.box41 && !s.box91 && !s.box92)) notes.push({
    code: 'OPTION_DEDUCTION_CHECK', field: 't4Slips',
    message: 'A T4 shows an option benefit without a deduction. Check boxes 39, 41, 91 and 92 with your employer. BrightTax included no deduction for that slip.',
  });
  if ((draft.find('T1', '24400') || draft.find('T1', '24900'))
    && beforeLossClaims(draft) > draft.get('T1', '23600').amount) notes.push({
    code: 'EMPLOYMENT_DEDUCTION_LOSS', field: due ? 'deferredSecurityOptions' : 't4Slips',
    message: 'Your deductions on lines 24400, 24900 and 25000 together exceed your net income. Check Part 2 of Form T1A for a possible non-capital loss to carry to another year.',
  });
  return notes;
}
