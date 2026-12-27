// T1032 E (25), pages 1–4. See docs/pension-split-2025.md.
import federal from '../../../data/2025/federal.json';
import type { TaxInput } from '../types';
import { eligibleT4a, T4A_PENSION_BOXES } from './pensions';
import { seniorBirthYear } from './seniors';
import type { Cents } from '../../money';
import { reasonAt, type Section } from '../section';

const months = Number(federal.values.pensionSplitYearMonths.multiplier);
export const PENSION_SPLIT_QUESTIONS = {
  role: [
    'Are you and your spouse or common-law partner jointly choosing to split eligible pension income for 2025?',
    '- Choose transferring if you are giving part of your pension income to your partner.',
    '- Choose receiving if your partner is giving you part of theirs.',
    '- Leave this section blank if you are not splitting. If unsure, check Form T1032 before choosing.',
  ].join('\n'),
  splitAmount: 'Enter the amount you both chose on line 22 of Form T1032. Use the same amount on both copies. If unsure, check the limit on line 21 with your partner.',
  monthsTogether: [
    `Enter ${months} unless you married, became common-law or got back together in 2025.`,
    '- If you did, copy the number of months from box 68030 on line 18 of Form T1032.',
    '- The form does not explain how to count part of a month in these cases. Check with the CRA if unsure.',
  ].join('\n'),
  taxDeducted: 'Copy the tax deducted from line 36 of your completed joint Form T1032. Enter "0.00" for zero. If unsure, check Step 5 with your partner.',
  pensionAmountFromSplit: 'Copy line 33 of your completed joint Form T1032. Enter "0.00" for zero. If unsure, check note 1 in Step 4 with your partner. You may qualify for only part of the split or none of it.',
  meetsConditions: [
    'Are all these statements true? Answer no if you are unsure.',
    '- This is our only joint pension splitting election for 2025. We both agree on who is transferring and how much.',
    '- Neither of us died in 2025. We were both residents of Canada for tax purposes on December 31, 2025.',
    '- There was no period of 90 or more days in a row that included December 31, 2025, when we lived apart because of a relationship breakdown.',
    '- The person transferring received eligible pension income in 2025. If I am receiving, I checked that line 22 does not exceed line 21 on our completed Form T1032.',
    '- Our split involves no veterans benefits (T4A box 128) or retirement compensation arrangement payments (T4A-RCA box 17).',
    '- If we split a foreign pension, none of the foreign tax on it counts for the Canadian foreign tax credit.',
    '- If I am receiving a share of a foreign pension and claiming a foreign tax credit, the treaty exempts that pension in the country that paid it or I paid no tax to that country.',
    '- I used my partner’s net income from line 23600 after the split.',
  ].join('\n'),
};

type Split = { readonly splitAmount: Cents; readonly meetsConditions: boolean } & (
  | { readonly role: 'transferring'; readonly monthsTogether: number }
  | { readonly role: 'receiving'; readonly taxDeducted: Cents; readonly pensionAmountFromSplit: Cents }
);

export const pensionSplit: Section<Split | null> = {
  none: null,
  read(reader, raw, path) {
    if (raw === null) return null;
    const common = ['role', 'splitAmount', 'meetsConditions'];
    const giving = typeof raw === 'object' && Object.hasOwn(raw, 'role') && 'role' in raw && raw.role === 'transferring';
    const obj = reader.object(raw, path, [...common, ...(giving ? ['monthsTogether'] : ['taxDeducted', 'pensionAmountFromSplit'])]);
    if (!obj) return undefined;
    const role = reader.choice(obj, 'role', path, ['transferring', 'receiving'] as const);
    const splitAmount = reader.requiredMoney(obj, 'splitAmount', path);
    const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
    if (role === undefined || splitAmount === undefined || meetsConditions === undefined) return undefined;
    if (role === 'transferring') {
      const monthsTogether = reader.integer(obj, 'monthsTogether', 1, months, `Enter a whole number of months from 1 to ${months}.`, path);
      return monthsTogether === undefined ? undefined : { role, splitAmount, meetsConditions, monthsTogether };
    }
    const taxDeducted = reader.requiredMoney(obj, 'taxDeducted', path);
    const pensionAmountFromSplit = reader.requiredMoney(obj, 'pensionAmountFromSplit', path);
    if (taxDeducted === undefined || pensionAmountFromSplit === undefined) return undefined;
    if (!splitAmount && taxDeducted) reader.fail(path + '.taxDeducted', 'Line 36 must be zero when line 22 is zero.');
    if (pensionAmountFromSplit > splitAmount) reader.fail(path + '.pensionAmountFromSplit', 'Line 33 cannot exceed the split on line 22.');
    return { role, splitAmount, meetsConditions, taxDeducted, pensionAmountFromSplit };
  },
  reasons: (split, path) => split?.splitAmount && !split.meetsConditions ? [reasonAt(path + '.meetsConditions', {
    code: 'PENSION_SPLIT_CONDITIONS', cra: 'Form T1032, Steps 1 to 4',
    message: 'Check the joint election, eligible income, separation and your partner’s income after the split. BrightTax cannot handle a partner who died in 2025, either person being non-resident on December 31, or a split involving veterans benefits (T4A box 128), retirement compensation arrangements (T4A-RCA box 17) or foreign pensions that need a foreign tax credit calculation.',
  })] : [],
  warnings: (split, field) => !split?.splitAmount ? [] : [
    { field: 'partner.netIncome', code: 'PENSION_SPLIT_INCOME',
      message: 'Use your partner’s line 23600 after the split. BrightTax does not choose the best split. You can compare estimates for both returns using different amounts.' },
    { field, code: 'PENSION_SPLIT_SIGN',
      message: 'Both of you must sign Form T1032 by the filing due date. Keep it if filing electronically. Attach identical signed copies to both paper returns.' },
  ],
  feeds: () => [],
};

export function splitReasons(input: TaxInput) {
  const split = input.pensionSplit;
  if (!split?.splitAmount) return [];
  if (!input.partner) return [reasonAt('pensionSplit', {
    code: 'PENSION_SPLIT_PARTNER', cra: 'Form T1032, page 1',
    message: 'Pension splitting needs a spouse or common-law partner. BrightTax cannot handle the death of a partner in 2025.',
  })];
  if (split.role === 'receiving') return [];
  const senior = input.birthYear <= seniorBirthYear;
  const mixed = (field: string) => reasonAt(field, {
    code: 'PENSION_SPLIT_MIXED_TAX', cra: 'Form T1032, line 35',
    message: 'This slip includes eligible pension and non-pension income. Form T1032 does not explain how to divide the tax deducted between them. Check with the CRA.',
  });
  const reasons = [];
  for (const [i, s] of input.t4aSlips.entries()) {
    if (s.box022 && (s.box020 || s.box028 || s.box042 || s.box048 || s.box105 || s.box130 || s.box131)
      && T4A_PENSION_BOXES.some(box => s[box] && eligibleT4a(s, box, senior))) {
      reasons.push(mixed(`t4aSlips[${i}].box022`));
    }
  }
  for (const [i, s] of input.t4rspSlips.entries()) {
    if (senior && s.box16 && s.box30 && (s.box22 || s.box26 || s.box28)) reasons.push(mixed(`t4rspSlips[${i}].box30`));
  }
  return reasons;
}
