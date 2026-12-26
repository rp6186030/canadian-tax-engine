// RC4065 (2025), lines 33099/33199 and 45200; sources and sentence checks in docs/medical-2025.md.
import { ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import type { Reason } from '../reason';
import { reasonAt, type Section } from '../section';

export type MedicalExpensesInput = {
  readonly expenses: Cents;
  readonly meetsConditions: boolean;
  readonly wageLossPlanIncome: boolean;
  readonly attendantOrFacilityCare: boolean;
};

export const MEDICAL_EXPENSES_QUESTION = [
  'How much are you claiming on line 33099?',
  '- Include eligible expenses for yourself, your spouse or common-law partner and dependent children of either of you under 18 at the end of 2025.',
  '- Use one period of 12 months in a row ending in 2025. Enter expenses for other dependants separately on line 33199.',
  '- Exclude amounts that you or someone else were or will be reimbursed for, unless the reimbursement is included in income and is not deducted anywhere else on the return, as explained in the conditions below.',
  '- Enter each expense once, including any eligible health plan premiums.',
  '- If you have T4 pay and claim line 21500 or 33199 without a line 33099 claim, enter "0.00" here and answer the wage-loss question.',
  '- Otherwise, enter "0.00" if zero or say you have no claim. If unsure, check the conditions below.',
].join('\n');
export const MEDICAL_CONDITIONS_QUESTION = [
  'Answer yes only if every statement below is true. Answer no if you are unsure; BrightTax will give a reason and no estimate for a positive claim.',
  'You or your spouse or common-law partner paid these expenses for yourself, your spouse or common-law partner, or dependent children of either of you under 18 at the end of 2025.',
  'All the expenses were paid in one period of 12 months in a row ending in 2025.',
  'Neither you nor anyone else claimed these expenses for 2024, and no one else is claiming them for 2025.',
  'Each expense meets the CRA rules for that expense. Check the CRA list of eligible medical expenses and its required documents before answering.',
  'You excluded amounts that you or someone else were or will be reimbursed for, unless the reimbursement is included in income and is not deducted anywhere else on the return.',
  'You have the records the CRA requires for each expense and the method you used. Where receipts are required, they show who was paid.',
  'For eligible meals and vehicle travel under the simplified method, detailed expense receipts are not required, but you must keep supporting records, including a kilometre log for vehicle travel.',
  'Accommodation still requires receipts.',
  'You have any prescription, written certification or CRA-approved Form T2201 required for each expense. Keep these records; do not enter personal details here.',
  'None of these expenses is also claimed for the multigenerational home renovation tax credit.',
  'The amount you entered leaves out every dollar claimed as a disability supports deduction on line 21500. If you split an expense with line 21500, you entered only the rest here.',
  'This is not a return for someone who died. BrightTax does not yet handle the special medical expense period for a death.',
].map(sentence => `- ${sentence}`).join('\n');
export const MEDICAL_ELIGIBLE_EXPENSES_URL = 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/lines-33099-33199-eligible-medical-expenses-you-claim-on-your-tax-return.html';
export const MEDICAL_CARE_QUESTION = 'Does this claim include attendant care, full-time care in a nursing home, care or supervision in a group home, or specialized care or training in a school, institution or other place? Answer yes if you are unsure. BrightTax cannot yet apply the rules linking these expenses and the disability amount.';
export const MEDICAL_WAGE_LOSS_QUESTION = 'Does any employment income on your T4 slips come from a wage-loss replacement plan? Answer yes if you are unsure. Enter the plan payments and contributions in the wage-loss section so BrightTax can exclude that income from the refundable medical expense supplement test.';

export const MEDICAL_REASONS = {
  conditions: { code: 'MEDICAL_CONDITIONS_NOT_MET', cra: 'T1 line 33099', message: 'Confirm every medical expense condition, or enter no claim. A positive claim with an uncertain or unmet condition cannot be estimated.' },
  care: { code: 'MEDICAL_ATTENDANT_OR_FACILITY_CARE', cra: 'T1 lines 33099 and 31600; RC4065', message: 'Attendant care and care in a facility need rules linking medical expenses and the disability amount that are not covered yet. No estimate is shown.' },
  wageLoss: { code: 'MEDICAL_WAGE_LOSS_PLAN', cra: 'T1 line 45200; 5000-D1 page 9', message: 'Wage-loss replacement plan income must be excluded from the supplement earned-income test. Enter the payments and contributions in the wage-loss section so BrightTax can separate them from your other T4 pay.' },
} as const satisfies Record<string, Reason>;

function read(reader: Reader, raw: unknown, path: string): MedicalExpensesInput | null | undefined {
  if (raw === null) return null;
  const obj = reader.object(raw, path, ['expenses', 'meetsConditions', 'wageLossPlanIncome', 'attendantOrFacilityCare']);
  if (obj === undefined) return undefined;
  const expenses = reader.requiredMoney(obj, 'expenses', path);
  const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
  const wageLossPlanIncome = reader.boolean(obj, 'wageLossPlanIncome', path);
  const attendantOrFacilityCare = reader.boolean(obj, 'attendantOrFacilityCare', path);
  return expenses === undefined || meetsConditions === undefined || wageLossPlanIncome === undefined || attendantOrFacilityCare === undefined
    ? undefined : { expenses, meetsConditions, wageLossPlanIncome, attendantOrFacilityCare };
}

export const medicalExpenses: Section<MedicalExpensesInput | null> = {
  none: null, read,
  reasons: (value, path) => value === null || value.expenses === ZERO ? [] : [
    ...(!value.meetsConditions ? [reasonAt(join(path, 'meetsConditions'), MEDICAL_REASONS.conditions)] : []),
    ...(value.attendantOrFacilityCare ? [reasonAt(join(path, 'attendantOrFacilityCare'), MEDICAL_REASONS.care)] : []),
  ],
  warnings: () => [],
  feeds: () => [],
};
