// 5000-D1 E (25) p2, T691 E (25) p4, CRA line 22100 and IT-238R2.
// Checked 2026-12-23. Sources and condition comparison: docs/investment-expenses-2025.md.
import { ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import type { Reason } from '../reason';
import { reasonAt, type Section } from '../section';

export type InvestmentExpensesInput = {
  readonly carryingCharges: Cents;
  readonly interestExpenses: Cents;
  readonly otherExpenses: Cents;
  readonly meetsConditions: boolean;
};

export const INVESTMENT_EXPENSES_QUESTION = [
  'Does your claim meet these conditions? Answer yes only if every applicable condition is met. If an expense fits none of these categories, or you are unsure, answer no and check with the CRA.',
  '- Enter zero for a category with no claim. You paid each expense in 2025. Claim it only once and exclude reimbursed amounts.',
  '- Claim only expenses for taxable interest, dividends or other taxable fund income from Canadian sources. Answer no if any claimed expense relates to foreign income. Having foreign income alone is fine. A T3 slip is fine. Exclude tax shelters, resource expenses, carrying charges on flow-through shares, amounts from a T5013 and costs you paid separately to buy partnership units. Enter slip amounts on the T5013 only.',
  '- In carrying charges, enter reasonable investment counsel fees for advice on buying or selling your specific shares or securities, or for administering or managing them.',
  '- The provider’s main business must be advice on buying or selling specific shares, or include administering or managing shares or securities. Include record-keeping that qualifies as this investment administration here, not in other expenses.',
  '- In interest expenses, enter only interest you were legally required to pay. Claim the lesser of the actual interest paid and a reasonable amount.',
  '- Trace the borrowed money to its use during each period of interest claimed. That use must be to try to earn taxable interest, dividends or other taxable income from a Canadian fund or another covered Canadian investment. Check again after any return of capital.',
  '- Exclude interest for personal use of the money, including returned capital spent personally while you still own the shares or units. Do not include an investment that can produce only capital gains.',
  '- Answer no if you are unsure how to allocate the interest or your claim needs an exception to these conditions.',
  '- In other expenses, enter fees for recording investment income that are not investment counsel fees, and reasonable return-preparation or filing-assistance fees if you have property income and have not already deducted them.',
  '- Other expenses may also include CRA refund interest repaid in 2025 after a reassessment, up to the amount you previously reported as income.',
  '- Do not include management or advice fees for a PRPP, RRIF, RRSP, SPP, TFSA or FHSA.',
  '- Do not include interest on money borrowed to contribute to an RRSP, DPSP, PRPP, RPP, RCA, net income stabilization account, SPP, RESP, RDSP, TFSA or FHSA.',
  '- Do not include safety deposit box charges, student loan interest, financial newspaper, magazine or newsletter subscriptions, or brokerage fees or commissions for buying or selling securities.',
  '- Do not include general financial counselling or planning fees, or legal fees for separation, divorce, custody or visitation.',
  '- BrightTax does not cover policy loan interest, financing expenses, life insurance premiums used as loan collateral, or legal fees relating to support payments. Answer no if you need any of these deductions.',
  '- Keep your supporting documents in case the CRA asks for them.',
].join('\n');

export const INVESTMENT_EXPENSES_REASON: Reason = {
  code: 'INVESTMENT_EXPENSES_CONDITIONS_NOT_MET', cra: 'T1 line 22100; Form T691 rows 64 to 68',
  message: 'The investment expense claim needs the conditions and categories in the question. Uncertain or unlisted fees, policy loans, financing expenses, collateral life insurance, support legal fees, resource expenses, costs of earning foreign income, tax shelters and separately paid partnership costs are not covered. Check with the CRA. No estimate is shown.',
};

function read(reader: Reader, raw: unknown, path: string): InvestmentExpensesInput | null | undefined {
  if (raw === null) return null;
  const obj = reader.object(raw, path, ['carryingCharges', 'interestExpenses', 'otherExpenses', 'meetsConditions']);
  if (obj === undefined) return undefined;
  const carryingCharges = reader.requiredMoney(obj, 'carryingCharges', path);
  const interestExpenses = reader.requiredMoney(obj, 'interestExpenses', path);
  const otherExpenses = reader.requiredMoney(obj, 'otherExpenses', path);
  const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
  if (carryingCharges === undefined || interestExpenses === undefined || otherExpenses === undefined || meetsConditions === undefined) return undefined;
  if (BigInt(carryingCharges) + BigInt(interestExpenses) + BigInt(otherExpenses) > BigInt(Number.MAX_SAFE_INTEGER)) {
    return reader.fail(path, 'The combined investment expenses are too large to calculate safely. Check the expense entries.');
  }
  return { carryingCharges, interestExpenses, otherExpenses, meetsConditions };
}

export const investmentExpenses: Section<InvestmentExpensesInput | null> = {
  none: null, read,
  reasons: (value, path) => value !== null && !value.meetsConditions &&
    (value.carryingCharges > ZERO || value.interestExpenses > ZERO || value.otherExpenses > ZERO)
    ? [reasonAt(join(path, 'meetsConditions'), INVESTMENT_EXPENSES_REASON)] : [],
  warnings: () => [],
  feeds: () => [],
};
