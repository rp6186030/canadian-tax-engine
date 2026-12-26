// T4015 pp. 8 and 11, T4013 box 18, CRA lines 12000 and 12100. See docs/joint-investments-2025.md.
import { join, type Obj, type Reader } from '../reader';
import { reasonAt, type Section } from '../section';
import type { TaxInput, Warning } from '../types';

// Show the matching hint beside each marked entry, before asking for money.
export const JOINT_ENTRY_HELP = {
  t5013Slips: 'Joint T5013. Enter your share only of each box, including income, tax and expenses.',
  t5Slips: 'Joint T5 (box 23 is 2). Enter your share only of each box, even if both owners received a copy of the full slip. Mark it as joint if the code is missing.',
  t3Slips: 'Joint T3 (box 18 is 2). Enter your share only of each box and footnote, including any cost adjustment. Mark it as joint if the code is missing.',
  dividendsWithoutSlip: 'For joint dividends without a slip, include your share only of the actual dividends in each total.',
  otherInterest: 'For joint interest without a slip, include your share only, generally based on how much you contributed. Enter your own tax refund interest separately.',
  foreignIncome: 'For a joint investment, enter your share only of the foreign income before tax and your share only of the foreign tax.',
  capitalGains: 'For a joint sale, enter your share only of the proceeds, adjusted cost base and selling expenses. Check your own purchase records.',
} as const;

export const JOINT_INVESTMENT_QUESTION = [
  'Can you confirm each point that applies to your joint investments? Answer no if a point is false or you are unsure.',
  '- I know what share of each joint investment to report. I worked it out from what each owner contributed or, if that does not fit, such as after inheriting it together, from records of what each of us owned.',
  '- I entered my share only, in Canadian dollars. My share can be the full amount, such as when I put in all the money or nobody else owned any of it in 2025.',
  '- If we both put our pay into one account, I used our contributions to work out my share. Having two names on the account does not mean we each report half.',
  '- If one person earned and put in all the money, I checked who reports the income. Answer no if you split it just because the account is joint.',
  '- No family gift, loan or transfer could change who reports the income, gain or loss. Check both directions. Include transfers through a trust and anything bought with the money.',
  '  Check transfers to a spouse or common-law partner. For interest and dividends, also check transfers to a relative under 18 at the end of 2025, including a niece or nephew.',
  '  Interest on Canada child benefit payments deposited in a child’s name belongs to the child.',
  '- If there was a slip, all owners’ shares add up to the full amount in each box. If rounding leaves a cent, count it once between you.',
].join('\n');

export type Joint = { readonly joint?: true };
export const RECIPIENT_TYPES = ['1', '2', '3', '4', '5'] as const;

export function readJoint(reader: Reader, obj: Obj, path: string, code?: string | null): Joint {
  const marked = reader.get(obj, 'joint') === undefined ? undefined : reader.boolean(obj, 'joint', path);
  if (marked !== undefined && code && marked !== (code === '2')) {
    reader.fail(join(path, 'joint'), 'Check the joint account answer against the code on the slip. Code 2 means joint.');
  }
  return code === '2' || marked ? { joint: true } : {};
}

export const jointInvestmentConditions: Section<boolean | null> = {
  none: null,
  read: (reader, raw, path) => raw == null ? null : reader.boolean({ [path]: raw }, path, ''),
  reasons: () => [], warnings: () => [], feeds: () => [],
};

// Only parsed amounts are numbers. Codes, countries and answers never count as money.
function hasShare(item: Joint | null, skip?: string): boolean {
  return !!item?.joint && Object.entries(item).some(([key, value]) =>
    key !== skip && typeof value === 'number' && value !== 0);
}

export function needsJointAnswer(input: TaxInput): boolean {
  return input.t5Slips.some(s => hasShare(s, 'box13')) || input.t3Slips.some(s => hasShare(s))
    || input.t5013Slips.some(s => !s.hasOtherBoxesOrCodes && (hasShare(s) || s.joint && s.foreign.some(f => f.box135 || f.box171)))
    || hasShare(input.dividendsWithoutSlip) || input.foreignIncome.some(s => hasShare(s))
    || !!input.capitalGains?.dispositions.some(s => hasShare(s));
}

export function hasJointAmounts(input: TaxInput): boolean {
  return input.t5Slips.some(s => s.joint && s.box13) || hasShare(input.otherInterest, 'onTaxRefund')
    || needsJointAnswer(input);
}

export function jointReasons(input: TaxInput) {
  return input.jointInvestmentConditions === false && hasJointAmounts(input)
    ? [reasonAt('jointInvestmentConditions', {
      code: 'JOINT_INVESTMENT_CONDITIONS', cra: 'T1 lines 12000, 12100, 12700 and 13000',
      message: 'Check each owner’s contributions and share. A family gift, loan or transfer can change who reports the income, gain or loss. Ask the CRA if unsure.',
    })] : [];
}

export function jointWarnings(input: TaxInput): Warning[] {
  return needsJointAnswer(input) ? [{
    code: 'JOINT_INVESTMENT_SHARE', field: 'jointInvestmentConditions',
    message: 'Check that you entered your share only. All owners’ shares must add up to each box on the full slip. Count any rounding cent only once.',
  }] : [];
}
