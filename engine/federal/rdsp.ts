// 5000-D1 pp. 2, 3, 9 and Schedule 6 p. 3 (25). See docs/rdsp-income-2025.md.
import type { Draft } from '../draft';
import { EntryError } from '../entry-error';
import type { SupportedTaxInput } from '../input/types';
import { cents, subtract, ZERO } from '../money';
import { addLines, type LineAmount, type Source, type Worksheet } from './worksheet';

export function rdsp(input: SupportedTaxInput, draft: Draft, partner = false) {
  const line = partner ? null : draft.find('T1', '12500');
  const income = (partner ? input.partner?.rdspIncome : line?.amount) ?? ZERO;
  // Only this part of line 23200 is added back. Never include OAS box 20.
  const repaid = (partner ? input.partner?.rdspRepayment : input.rdspRepayment?.amount) ?? ZERO;
  const incomeSource = line ?? { input: 'partner.rdspIncome' };
  const repaymentSource = { input: partner ? 'partner.rdspRepayment' : 'rdspRepayment.amount' };
  const sources: Source[] = [...(income ? [incomeSource] : []), ...(repaid ? [repaymentSource] : [])];
  return { income, repaid, incomeSource, repaymentSource, sources, partner };
}

export function rdspCents(value: bigint, field = 'rdspRepayment.amount') {
  const limit = BigInt(Number.MAX_SAFE_INTEGER);
  if (value > limit || value < -limit) throw new EntryError(field,
    'The RDSP amounts and other entries make the income calculation too large. Check the amounts.');
  return cents(Number(value));
}

export function unknownPartnerNet(input: SupportedTaxInput) {
  const partner = input.partner;
  // A zero 23600 hides a possible loss. Only a net addition can lift it above zero.
  return partner?.netIncome === ZERO && (partner.rdspRepayment ?? ZERO) > (partner.rdspIncome ?? ZERO);
}

export const partnerLoss = {
  code: 'RDSP_PARTNER_NET', field: 'partner.rdspRepayment', cra: 'Schedule 6 line 7 and 5000-D1 line 45200, row 1',
  message: 'Your partner’s line 23600 is zero. Their RDSP repayment could change the result if they had a loss. BrightTax needs their net income before it was set to zero.',
};

// The two worksheets add repayments before subtracting income, then floor each column separately.
export function adjustedColumn(s: Worksheet, amounts: ReturnType<typeof rdsp>, net: LineAmount,
  exempt: LineAmount | null, checks: Source[], label: string, signedKnown = true) {
  const { income, repaid, incomeSource, repaymentSource, partner } = amounts;
  const medical = s.form === '5000-D1';
  const last = medical ? '5' : partner ? '38110' : '12';
  const who = partner ? 'Partner’s ' : '';
  const repayment = repaid ? s.money(medical ? '2' : '9', medical
    ? 'Total of the universal child care benefit (UCCB) repayment (line 21300 of the return) and the registered disability savings plan (RDSP) income repayment (included in the amount on line 23200 of the return)'
    : 'Total of universal child care benefit (UCCB) repayment (line 21300 of the return) and registered disability savings plan (RDSP) income repayment (included on line 23200 of the return)',
  repaid, who + 'RDSP repayment on line 23200. Line 21300 is blank', [repaymentSource, ...checks]) : null;
  const parts = [net, exempt, repayment].filter(row => row !== null);
  rdspCents(parts.reduce((sum, row) => sum + BigInt(row.amount), 0n),
    partner ? 'partner.rdspRepayment' : exempt ? 'canadaWorkersBenefit.includeExemptIncome' : 'rdspRepayment.amount');
  const total = !signedKnown ? null : medical ? addLines(s, '3', 'Line 1 plus line 2', parts)
    : addLines(s, '10', 'Add lines 7 to 9.', parts);
  const received = income ? s.money(medical ? '4' : '11', medical
    ? 'Total of the UCCB income (line 11700 of the return) and the RDSP income (line 12500 of the return)'
    : 'Total of UCCB (line 11700 of the return) and RDSP income (line 12500 of the return)',
  income, who + 'RDSP income on line 12500. Line 11700 is blank', [incomeSource, ...checks]) : null;
  if (!total) return s.money(last, label, ZERO,
    'Partner’s line 23600 is zero and RDSP income covers the repayment, so zero or a loss gives zero',
    [net, ...[repayment, received].filter(row => row !== null)]);
  const value = total.amount > income ? subtract(total.amount, income) : ZERO;
  const working = medical ? 'Line 3 minus line 4' : 'Line 10 minus line 11';
  return s.money(last, label, value, working + ', treating blanks as zero, not below zero',
    [total, ...(received ? [received] : [])]);
}
