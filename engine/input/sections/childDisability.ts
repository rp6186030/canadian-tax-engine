// Schedule 5 pages 1, 3–4 and 6, RC4064, 5000-D1 page 6 and 5008-D page 2.
// See docs/child-disability-2025.md. No claim is different from a transfer with zero entries.
import type { Cents } from '../../money';
import type { Obj, Reader } from '../reader';
import { reasonAt } from '../section';

export const CHILD_DISABILITY_QUESTIONS = {
  disability: [
    'Does this child qualify for the disability tax credit, or do you want to claim the Canada caregiver amount for them?',
    '- Choose neither if neither applies. If your partner claims these amounts for this child, leave this section blank.',
    '- If the credit is approved but you are making neither claim, choose no for the caregiver amount and no transfer.',
    '- If unsure, check Schedule 5 and the child’s disability tax credit approval before continuing.',
  ].join('\n'),
  caregiverAmount: 'Do you want to claim the Canada caregiver amount for this child on line 30500? You do not need disability tax credit approval for this claim. If unsure, answer no and check Schedule 5 before filing.',
  transfer: [
    'Do you want to claim this child’s unused disability amount on lines 31800 and 58480?',
    '- If no, skip the four amounts below. If unsure, check with the CRA before continuing.',
    '- Use the child’s 2025 return or what it would show. Enter 0.00 for a blank line.',
  ].join('\n'),
  careExpenses: [
    'How much did everyone claim in total for this child’s child care and attendant care in 2025?',
    '- Include the part of line 21400 for this child on each return and any attendant care the child deducted on line 21500.',
    '- Use the amounts claimed after limits. If unsure how to divide costs between children, ask the CRA before continuing.',
  ].join('\n'),
  line98: 'What is the total on row 98 of the child’s federal return?',
  saskatchewanRow35: 'What is the total on row 35 of the child’s Form SK428?',
  taxableIncome: 'What is the child’s taxable income on line 26000?',
  meetsConditions: [
    'Are all the statements for the claims you chose true? Skip any claim you did not choose. Answer no if unsure or making no claim.',
    '- The child was under 18 at the end of 2025.',
    'For the caregiver amount only (30500)',
    '- This is your or your partner’s biological or adopted child, your child’s spouse or common-law partner, or someone in your custody and control who depends entirely on you for support.',
    '- Because of a mental or physical infirmity alone, the child depends on you for much more personal help and care than others their age.',
    '- They will likely depend on others for a long, continuous period with no known end. Leave out temporary illnesses and injuries.',
    '- Nobody else claims this child on line 30500. You can claim the full amount in the year of birth, death or adoption.',
    '- The child lived with both parents throughout 2025, or you or your spouse or common-law partner claimed line 30400 for this child or could not claim it for one of the reasons below.',
    '  - You or your partner claimed line 30300.',
    '  - You, your partner or someone else in your household claimed line 30400 for another dependant.',
    '  - The child’s income was too high.',
    '- If you shared custody all year, you are the parent claiming line 30400 for this child and both parents agree you will claim.',
    'For a disability transfer only (31800 and 58480)',
    '- A medical practitioner certified a severe and prolonged physical or mental impairment on Form T2201. CRA approval covers 2025.',
    '- The child lived in Canada as a resident at some time in 2025 and was a Saskatchewan resident at year-end.',
    '- The child is not your spouse or common-law partner. They regularly relied on you for some or all basic needs such as food, clothing or shelter.',
    '- At least one of these applies. Check Schedule 5 before answering.',
    '  - You claimed line 30400 for this child or could have if you had no spouse or common-law partner and the child had no income.',
    '  - This is your or your partner’s child and you could have claimed line 30450 for them if they had no income and were at least 18 in 2025.',
    '- Nobody else claims this child on line 30400. You alone claim the unused disability amount. BrightTax cannot split it.',
    '- If the child has a spouse or common-law partner, that person claims no non-refundable credit for the child except possibly medical expenses.',
    '- Nobody claims attendant care or care in a facility for this child as a medical expense. BrightTax cannot check those special rules.',
    'For either claim',
    '- If you had to pay support for this child, someone else also had to pay and everyone paying agrees you will claim. If only you had to pay, answer no and check the exceptions with the CRA.',
  ].join('\n'),
};

export type ChildTransfer = {
  readonly careExpenses: Cents;
  readonly line98: Cents;
  readonly saskatchewanRow35: Cents;
  readonly taxableIncome: Cents;
};
export type ChildDisability = {
  readonly caregiverAmount: boolean;
  readonly transfer: ChildTransfer | null;
  readonly meetsConditions: boolean;
};

export function readChildDisability(reader: Reader, child: Obj, field: string, netIncome: Cents | undefined, otherYear: boolean) {
  if (!Object.hasOwn(child, 'disability') || child.disability === null) return null;
  const path = field + '.disability';
  const obj = reader.object(child.disability, path, ['caregiverAmount', 'transfer', 'meetsConditions']);
  if (!obj) return undefined;
  const caregiverAmount = reader.boolean(obj, 'caregiverAmount', path);
  const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
  const raw = reader.get(obj, 'transfer');
  let transfer: ChildTransfer | null = null;
  if (raw !== null) {
    const group = path + '.transfer';
    const amounts = reader.object(raw, group, ['careExpenses', 'line98', 'saskatchewanRow35', 'taxableIncome']);
    if (!amounts) return undefined;
    const careExpenses = reader.requiredMoney(amounts, 'careExpenses', group);
    const line98 = reader.requiredMoney(amounts, 'line98', group);
    const saskatchewanRow35 = reader.requiredMoney(amounts, 'saskatchewanRow35', group);
    const taxableIncome = reader.requiredMoney(amounts, 'taxableIncome', group);
    if (careExpenses === undefined || line98 === undefined || saskatchewanRow35 === undefined || taxableIncome === undefined) return undefined;
    if (!otherYear && netIncome !== undefined && taxableIncome > netIncome) {
      return reader.fail(group + '.taxableIncome', 'The child’s taxable income cannot exceed their net income. Check lines 26000 and 23600.');
    }
    transfer = { careExpenses, line98, saskatchewanRow35, taxableIncome };
  }
  if (caregiverAmount === undefined || meetsConditions === undefined) return undefined;
  return { caregiverAmount, transfer, meetsConditions };
}

export function disabilityReasons(value: ChildDisability | null, field: string) {
  return value && (value.caregiverAmount || value.transfer) && !value.meetsConditions
    ? [reasonAt(field + '.meetsConditions', {
      code: 'CHILD_DISABILITY_CONDITIONS', cra: 'Schedule 5 page 6, 5000-D1 page 6 and 5008-D page 2',
      message: 'Check the conditions for each child claim you chose. BrightTax cannot estimate the claim without confirmation.',
    })] : [];
}
