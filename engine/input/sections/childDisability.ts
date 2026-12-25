// Schedule 5 pages 1, 3–4 and 6, RC4064, 5000-D1 page 6 and 5008-D page 2.
// See docs/child-disability-2025.md. No claim is different from a transfer with zero entries.
import federal from '../../../data/2025/federal.json';
import sk from '../../../data/2025/saskatchewan.json';
import { formatDollars, parseDollars, type Cents } from '../../money';
import type { Obj, Reader } from '../reader';
import { reasonAt } from '../section';

const dollars = (value: string) => formatDollars(parseDollars(value)).replace(/\.00$/, '');
const federalBasic = dollars(federal.values.federalBasicPersonalAmountMax.amount);
const threshold = dollars(federal.values.federalBasicPersonalAmountThreshold.amount);
const skBasic = dollars(sk.values.basicPersonalAmount.amount);
const noReturn = '- If the child has no taxable income, you can enter 0.00 and skip the rest of this question. Otherwise enter what this row would show if they filed.';

export const CHILD_DISABILITY_QUESTIONS = {
  disability: [
    'Does this child qualify for the disability tax credit or do you want to claim the Canada caregiver amount?',
    '- Use this section for a child who was under 18 at year-end or died in 2025 before turning 18.',
    '- If they turned 18 in 2025, leave this section blank. Use the adult care section under other dependants for their caregiver or disability claims.',
    '- Leave this section blank if neither applies. If your partner claims the caregiver amount for this child, answer no to that amount. You may still be able to claim the disability transfer.',
    '- If the CRA approved the child’s disability tax credit for 2025, you may qualify for both amounts.',
    '- If the credit is approved and neither of you claims either amount, choose no for the caregiver amount and no transfer.',
    '- If unsure, check Schedule 5 and the child’s disability tax credit approval before continuing.',
  ].join('\n'),
  caregiverAmount: 'Do you want to claim the Canada caregiver amount for this child on line 30500? You do not need disability tax credit approval for this claim. If unsure, answer no and check Schedule 5 before filing.',
  transfer: [
    'Do you want to claim this child’s unused disability amount on lines 31800 and 58480?',
    '- If no, skip the four amounts below. If unsure, check with the CRA before continuing.',
    '- Use the child’s 2025 return. If they did not file, work out what it would show.',
  ].join('\n'),
  careExpenses: [
    'How much did everyone claim in total for this child’s child care and attendant care in 2025?',
    '- Include the part of line 21400 for this child on each return and any attendant care the child deducted on line 21500.',
    '- Use the amounts claimed after limits. If all the costs were deducted, use what was paid for this child’s care.',
    '- Enter 0.00 if no costs were claimed. If unsure how to divide costs between children, ask the CRA before continuing.',
  ].join('\n'),
  line98: [
    'What is the total on row 98 of the child’s federal return?',
    noReturn,
    `- Include the basic personal amount from line 30000. For a full-year Canadian resident with net income of ${threshold} or less, this row is at least ${federalBasic}.`,
  ].join('\n'),
  saskatchewanRow35: [
    'What is the total on row 35 of the child’s Form SK428?',
    noReturn,
    `- Include the basic personal amount from line 58040. For a full-year Canadian resident in Saskatchewan at year-end, this row is at least ${skBasic}.`,
  ].join('\n'),
  taxableIncome: 'What is the child’s taxable income on line 26000? Enter 0.00 if they had no taxable income.',
  meetsConditions: [
    'Are all the statements for the claims you chose true? Skip any claim you did not choose. Answer no if unsure or making no claim.',
    '- The child was under 18 at year-end or died in 2025 before turning 18.',
    'If you chose the caregiver amount (30500)',
    '- This is your or your partner’s biological or adopted child, your child’s spouse or common-law partner, or someone in your custody and control who depends entirely on you for support.',
    '- The child had a mental or physical infirmity. Because of it, they needed much more help with personal needs and care than others their age.',
    '- They are likely to keep depending on others for a long, continuous period with no known end. Leave out temporary illnesses and injuries.',
    '- Nobody else claims this child on line 30500. You can claim the full amount in the year of birth, death or adoption.',
    '- At least one of these applies to this child.',
    '  - They lived with both parents throughout 2025.',
    '  - You or your spouse or common-law partner claimed line 30400 for this child.',
    '  - Nobody could claim line 30400 for this child, for one of these reasons.',
    '    - You had a spouse or common-law partner.',
    '    - You, your partner or someone else in your household claimed line 30400 for another dependant.',
    '    - The child’s income was too high.',
    '- If you shared custody all year and someone claims line 30400 for this child, that person is you or your partner.',
    '- If you shared custody all year, both parents agree who claims line 30500 for this child.',
    'If you chose a disability transfer (31800 and 58480)',
    '- A medical practitioner certified a severe and prolonged impairment in physical or mental functions on Form T2201. CRA approval covers 2025.',
    '- If the child qualified in 2024 and still qualifies, send a new form only if approval expired before 2025 or the CRA asks for one.',
    '- The child was a Canadian resident at some time in 2025 and a Saskatchewan resident at year-end. BrightTax cannot estimate a transfer from a child who died in 2025.',
    '- The child is not your spouse or common-law partner. They regularly relied on you for some or all basic needs such as food, clothing or shelter.',
    '- At least one of these applies. Check Schedule 5 before answering.',
    '  - You claimed line 30400 for this child or could have if you had no spouse or common-law partner and the child had no income.',
    '  - This is your or your partner’s child and you could have claimed line 30450 for them if they had no income and were at least 18 in 2025.',
    '- Nobody else claims this child on line 30400. You alone claim the unused disability amount. BrightTax cannot split it.',
    '- If the child has a spouse or common-law partner, that person claims no non-refundable credit for the child except possibly medical expenses.',
    '- Nobody claims attendant care or care in a facility for this child as a medical expense. BrightTax cannot check those special rules.',
    'For either claim',
    '- If you and someone else had to pay support for this child, everyone who had to pay agrees you will claim.',
    '- If only you had to pay support for this child, both statements below must be true.',
    '  - You were separated from your spouse or common-law partner because of a relationship breakdown for only part of 2025.',
    '  - You did not deduct support paid to that person on line 22000.',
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
