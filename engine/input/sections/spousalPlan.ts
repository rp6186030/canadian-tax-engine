// Form T2205 E (25), both pages. See docs/spousal-plan-2025.md.
import { floorAtZero, subtract, ZERO, type Cents } from '../../money';
import type { Reader } from '../reader';
import { reasonAt, type Section } from '../section';
import type { TaxInput } from '../types';

export const SPOUSAL_PLAN_QUESTIONS = {
  spousal: [
    'Is this a spousal or common-law partner plan? Check each slip, even if you no longer have a partner.',
    '- If you have a current partner, answer yes only if they paid into this plan or money was moved here from a plan they paid into. If only a former partner paid in, answer no even if the boxes below say yes.',
    '- Otherwise, on a T4RSP, answer yes if box 24 says yes or box 36 is filled in.',
    '- Otherwise, on a T4RIF, answer yes if box 26 says yes or box 32 is filled in.',
    '- Never enter a SIN or account number. If unsure, check with the issuer before continuing.',
  ].join('\n'),
  box24: 'For a spousal T4RIF, enter box 24 or leave it blank if empty. It shows the amount above the minimum. Enter all of box 16 as printed. It already includes box 24. If unsure, ask the issuer.',
  received: [
    'If you have no current spouse or common-law partner, skip these contribution questions.',
    'Do you have an amount above zero in box 22 of a spousal T4RSP or box 24 of a spousal T4RIF?',
    '- If no, skip this step. Regular RRSP annuity payments, HBP and LLP withdrawals and the RRIF minimum do not count here.',
    '- If yes, enter what your current partner paid into all your RRSPs for each calendar year from 2023 to 2025.',
    '- Include contributions made after the withdrawal. Use the year paid, even if the deduction was for another year.',
    '- Leave out your own contributions and those of a former partner.',
    '- Enter 0.00 for each year with none. If unsure, check the receipts with your partner.',
  ].join('\n'),
  prior: [
    'If all three contributions are zero, skip this step. Otherwise, did your current partner report any of your withdrawals as their income for 2023 or 2024? If no, skip this step.',
    '- How much of their 2021 and 2022 contributions to your plans was left at the start of 2023? Enter each year separately. Subtract amounts already counted as their income, oldest contributions first.',
    '- How much of your withdrawals did they report for 2023 and for 2024? Include both RRSP and RRIF amounts. Enter each year separately.',
    '- If you lost an earlier Form T2205, your partner’s 2023 and 2024 returns include the amounts they reported.',
    '- Enter 0.00 for zero. If unsure, check the earlier Forms T2205 and receipts with your partner before continuing.',
  ].join('\n'),
  copied: [
    'Did your current partner take money out of a spousal plan in 2025? Check even if you got no slip. Skip this step if you have no current partner.',
    '- If you paid into any of their RRSPs in 2023, 2024 or 2025, check whether they need Form T2205. Regular RRSP annuity payments and the RRIF minimum alone do not need it.',
    '- Copy lines 10 and 21 from their 2025 Form T2205. Enter 0.00 for a blank line or if there is no form. If unsure, check the form together first.',
    '- Enter only your own slips. Leave their tax deducted on their return. You can also have withdrawals of your own.',
  ].join('\n'),
  meetsConditions: [
    'Can you confirm both points for each Form T2205 you need? Answer no if unsure. Skip this check if neither of you needs the form.',
    '- We checked who paid into each plan and when. For any earlier withdrawals, we used the oldest eligible contributions first.',
    '- I used my partner’s net income from line 23600 after both of us reported our shares and after any pension split.',
  ].join('\n'),
};

export const contributionKeys = ['contributions2023', 'contributions2024', 'contributions2025'] as const;
const history = ['available2021', 'available2022', 'attributed2023', 'attributed2024'] as const;
type Prior = Readonly<Record<typeof history[number], Cents>>;
type Received = Readonly<Record<typeof contributionKeys[number], Cents>> & { readonly prior: Prior | null };
type Plan = {
  readonly received: Received | null;
  readonly line10: Cents;
  readonly line21: Cents;
  readonly meetsConditions: boolean;
};

function readReceived(reader: Reader, raw: unknown, path: string): Received | null | undefined {
  if (raw === null) return null;
  const obj = reader.object(raw, path, [...contributionKeys, 'prior']);
  if (!obj) return undefined;
  const amount = (key: typeof contributionKeys[number]) => reader.requiredMoney(obj, key, path) ?? ZERO;
  const priorPath = path + '.prior';
  const previous = reader.get(obj, 'prior');
  const old = previous === null ? null : reader.object(previous, priorPath, history);
  const prior = old ? Object.fromEntries(history.map(key => [key, reader.requiredMoney(old, key, priorPath) ?? ZERO])) as Prior : null;
  return { contributions2023: amount('contributions2023'), contributions2024: amount('contributions2024'),
    contributions2025: amount('contributions2025'), prior };
}

// Lines 7 and 18. Use only the 2022 balance left after 2023. Any remaining 2021
// contribution expires before the 2024 withdrawal. Never sum the older balances.
export function priorUse({ available2021, available2022, attributed2023, attributed2024 }: Prior) {
  const after2021 = floorAtZero(subtract(attributed2023, available2021));
  const used2023 = floorAtZero(subtract(after2021, available2022));
  const left2022 = floorAtZero(subtract(available2022, after2021));
  const used2024 = floorAtZero(subtract(attributed2024, left2022));
  return { used2023, used2024 };
}

export const hasContributions = (r: Received | null) => !!r && contributionKeys.some(key => r[key]);
const needsForm = (plan: Plan | null) => !!plan && !!(plan.line10 || plan.line21 || hasContributions(plan.received));

export const spousalPlan: Section<Plan | null> = {
  none: null,
  read(reader, raw, path) {
    if (raw === null) return null;
    const obj = reader.object(raw, path, ['received', 'line10', 'line21', 'meetsConditions']);
    if (!obj) return undefined;
    const received = readReceived(reader, reader.get(obj, 'received'), path + '.received');
    const line10 = reader.requiredMoney(obj, 'line10', path);
    const line21 = reader.requiredMoney(obj, 'line21', path);
    const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
    if (received === undefined || line10 === undefined || line21 === undefined || meetsConditions === undefined) return undefined;
    return { received, line10, line21, meetsConditions };
  },
  reasons: (plan, path) => needsForm(plan) && !plan?.meetsConditions ? [reasonAt(path + '.meetsConditions', {
    code: 'SPOUSAL_PLAN_CONDITIONS', cra: 'Form T2205, pages 1 and 2',
    message: 'Check the contribution dates, earlier withdrawals and your partner’s net income after Form T2205 and any pension split.',
  })] : [],
  warnings: (plan, field) => !needsForm(plan) ? [] : [
    { code: 'SPOUSAL_PLAN_INCOME_CHECK', field: 'partner.netIncome',
      message: 'On each return, use the other person’s line 23600 after Form T2205 and any pension split. Check any credits you transfer using those updated returns.' },
    { code: 'SPOUSAL_PLAN_COPY', field,
      message: 'Both of you must keep a copy of Form T2205 if filing electronically. Attach a copy to each paper return.' +
        (plan && hasContributions(plan.received) ? ' Your partner must report line 10 on line 12900, and line 21 on line 11500 if they were 65 or older at year-end or on line 13000 otherwise.' : '') },
    { code: 'SPOUSAL_PLAN_REFUND', field,
      message: 'If the contributor reports money they paid in and never deducted, check Form T746 for a possible deduction on line 23200. This estimate leaves it out.' },
  ],
  feeds: () => [],
};

export function checkSpousalPlan(reader: Reader, input: TaxInput) {
  const plan = input.spousalPlan;
  if (input.taxYear !== 2025) return;
  const received = plan?.received;
  const withdrawal = input.t4rspSlips.some(s => s.spousal && s.box22) || input.t4rifSlips.some(s => s.spousal && s.box24);
  if (input.partner && withdrawal && !received) {
    reader.fail('spousalPlan.received', 'Enter your partner’s contributions for 2023, 2024 and 2025, even if all three are zero.');
  }
  if (!input.partner && (plan?.line10 || plan?.line21)) {
    reader.fail('spousalPlan', 'Only copy amounts from a current spouse or common-law partner’s Form T2205.');
  }
  if (!received) return;
  const p = received.prior;
  if ((!input.partner || !withdrawal) && (hasContributions(received) || (p && Object.values(p).some(Boolean)))) {
    reader.fail('spousalPlan.received', 'Enter contributions here only with a current partner and a spousal T4RSP box 22 or spousal T4RIF box 24 amount.');
  }
  if (!p) return;
  const { used2023, used2024 } = priorUse(p);
  if (used2023 > received.contributions2023) {
    reader.fail('spousalPlan.received.prior.attributed2023', 'The 2023 amount exceeds the contributions available for 2023. Check both earlier balances and the 2023 contributions.');
  } else if (BigInt(used2024) > BigInt(subtract(received.contributions2023, used2023)) + BigInt(received.contributions2024)) {
    reader.fail('spousalPlan.received.prior.attributed2024', 'The 2024 amount exceeds the remaining contributions from 2022 to 2024. Check the earlier amounts.');
  }
}
