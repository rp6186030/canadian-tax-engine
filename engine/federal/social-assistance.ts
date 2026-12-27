// T5007 E (25) page 2, CRA line 14500, T1 pages 3–4. Checked 2026-12-26.
// See docs/ei-social-benefits-2025.md for the project reading of T929 row 5.
import { addedLinesFor } from '../added-lines';
import { createDraft, type Draft } from '../draft';
import { EntryError } from '../entry-error';
import { checkComparisonEntries } from '../input/check-input';
import { checkDividendTotals } from '../input/dividend-totals';
import { feedsOf } from '../input/sections';
import { hasSharedPayments, type SocialAssistance } from '../input/social-assistance';
import type { SupportedTaxInput } from '../input/types';
import { cents, floorAtZero, subtract, ZERO, type Cents } from '../money';
import type { RateFiles } from '../rate-file';
import { UnsupportedError } from '../unsupported-error';
import { calculateCpp } from './cpp';
import { disabilitySupportsDeduction, trialSources } from './disability-supports';
import { hasBusinessNet, type PensionableNet } from './employment';
import { FED_LINES } from './fed-lines';
import { beforeRepayment } from './income';
import { show, worksheet, type Source } from './worksheet';

function trial(original: SupportedTaxInput, files: RateFiles, assigned?: Cents) {
  const comparing = assigned === undefined;
  const checked = comparing ? { ...original, childCare: null } : original;
  // Check earned income for T929 even though the deduction is applied separately below.
  const problem = checkDividendTotals(checked, files.federal, assigned ?? ZERO);
  if (problem) throw new EntryError(problem.field, problem.message);
  const input = comparing ? { ...checked, disabilitySupports: null } : checked;
  const draft = createDraft(input.taxYear, feedsOf(input, assigned ?? ZERO), addedLinesFor(input, files));
  const contributions = (net?: PensionableNet) => {
    const cpp = calculateCpp({ status: 'supported', input, warnings: [] }, files.federal, net);
    draft.lines.push(...cpp.lines);
    return cpp.enhancedDeduction;
  };
  const income = beforeRepayment(input, hasBusinessNet(input) ? contributions : contributions(), files.federal, draft, comparing);
  return { draft, ...income };
}

function comparison(input: SupportedTaxInput, files: RateFiles) {
  // The subtotal is T929 row 5 for this trial. This breaks the dependency on 21500.
  const { draft, l15000, l23400 } = trial(input, files);
  const supports = disabilitySupportsDeduction(addedLinesFor, l23400)(input, files)(draft);
  const beforeSupports = floorAtZero(l23400.amount);
  const amount = floorAtZero(subtract(beforeSupports, supports?.amount ?? ZERO));
  const deductions = draft.get('T1', '23300');
  const working = `Without lines 14500, 21400 and 23500, take ${show(l15000.amount)} minus ${show(deductions.amount)}`
    + (supports ? ` minus ${show(supports.amount)} for disability supports` : '') + ', with a minimum of zero';
  const sources = trialSources(draft, supports ? [l23400, supports] : [l23400], ['28', '14400']);
  return { amount, beforeSupports, working, sources };
}

type Comparison = ReturnType<typeof comparison>;

function distribute(input: SupportedTaxInput, details: SocialAssistance, amount: Cents) {
  let own = 0n;
  let partner = 0n;
  const other = details.partnerComparison;
  const slips = input.t5007Slips.filter(s => s.box11);
  for (const [i, row] of details.own.entries()) {
    const moved = other !== null && amount < other ? BigInt(row.together) : 0n;
    own += BigInt(slips[i]!.box11!) - BigInt(row.exempt ?? ZERO) - moved;
    partner += moved;
  }
  for (const row of details.partner) {
    const moved = other !== null && amount > other ? BigInt(row.together) : 0n;
    partner += BigInt(row.box11) - BigInt(row.exempt ?? ZERO) - moved;
    own += moved;
  }
  if (own > BigInt(Number.MAX_SAFE_INTEGER) || partner > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new EntryError('socialAssistance', 'The payments total too much for line 14500. Check both partners’ slips.');
  }
  return { own14500: cents(Number(own)), partner14500: cents(Number(partner)) };
}

export function allocateAssistance(input: SupportedTaxInput, files: RateFiles) {
  const details = input.socialAssistance;
  if (!details) return undefined;
  const net = hasSharedPayments(details) ? comparison(input, files) : null;
  const amounts = distribute(input, details, net?.amount ?? ZERO);
  return { details, net, ...amounts };
}

type Allocation = NonNullable<ReturnType<typeof allocateAssistance>>;

// No test of the two figures can prove a mix-up. A student's T929 deduction or benefit
// repayments can move the final figure either way, so always show what each one must hold.
export function assistanceWarnings(input: SupportedTaxInput, allocation: Allocation | undefined) {
  const other = allocation?.net ? allocation.details.partnerComparison : null;
  if (!allocation || other === null || !input.partner) return [];
  const slips = allocation.details.partner.reduce((sum, row) => sum + BigInt(row.box11), 0n);
  const expected = BigInt(other) + BigInt(allocation.partner14500);
  const final = BigInt(input.partner.netIncome);
  const safe = (amount: bigint) => amount <= BigInt(Number.MAX_SAFE_INTEGER) ? show(cents(Number(amount))) : 'a larger amount';
  const parts = [
    `You entered ${show(other)} as your partner’s income for the comparison and ${show(input.partner.netIncome)} as their final line 23600.`,
    `The comparison income must leave out all social assistance${slips ? `, including the ${safe(slips)} in box 11 of their own T5007 slips` : ''}.`,
    allocation.partner14500 ? `The final line 23600 must include only the ${show(allocation.partner14500)} of social assistance they report.`
      : 'The final line 23600 must not include any social assistance.',
    ...final < expected ? [`We expected ${safe(expected)}. The final figure can be lower because of child care expenses (21400), social benefits repayment (23500), a student’s disability supports deduction (21500), or deductions and losses above their income. If none of these apply, one figure is wrong.`] : [],
    ...final > expected ? [`We expected ${safe(expected)}. The final figure can only be higher if they claim a student’s disability supports deduction (21500). Otherwise one figure is wrong.`] : [],
    'A wrong figure can change who reports the payments and the credits on this return.',
  ];
  return [{ code: 'T5007_PARTNER_FIGURES', field: 'socialAssistance.partnerComparison', message: parts.join(' ') }];
}

// Compare with holding the ordinary student deduction fixed. Stop only if a
// payment would actually change hands, including a tie on a one-slip return.
export function checkStudentAllocation(input: SupportedTaxInput, allocation: Allocation, draft: Draft) {
  const { net, details, own14500 } = allocation;
  if (!net || !input.disabilitySupports?.schoolWeeks) return;
  const ordinary = draft.get('T1', '21500').amount;
  const alternate = floorAtZero(subtract(net.beforeSupports, ordinary));
  if (distribute(input, details, alternate).own14500 !== own14500) throw new UnsupportedError({
    code: 'T5007_STUDENT_SUPPORTS', field: 'disabilitySupports.schoolWeeks', cra: 'CRA line 14500 and Form T929, row 5',
    message: 'The student calculation on Form T929 could change who reports social assistance. Ask the CRA which net income to use on row 5 before comparing your incomes.',
  });
}

// A preview never runs the partner credits or produces a refund. Either partner
// can obtain a comparison before entering the other's figure or final line 23600.
export function previewSocialAssistance(entries: unknown, files: RateFiles) {
  const checked = checkComparisonEntries(entries);
  if (checked.status === 'invalid') return { status: 'invalid', problems: checked.problems } as const;
  if (checked.status === 'unsupported') return { status: 'unsupported', reasons: checked.reasons } as const;
  const { input } = checked;
  try {
    const details = input.socialAssistance;
    if (!details) throw new EntryError('socialAssistance', 'Enter the payment details from both returns first.');
    if (hasSharedPayments(details) && details.partnerComparison === null) {
      return { status: 'comparison', comparison: comparison(input, files).amount } as const;
    }
    const allocation = allocateAssistance(input, files)!;
    const { net, own14500, partner14500 } = allocation;
    const { draft, l23400 } = trial(input, files, own14500);
    checkStudentAllocation(input, allocation, draft);
    const repayment = draft.ask('T1', '23500')?.amount ?? ZERO;
    return { status: 'allocation', comparison: net?.amount ?? null, partnerComparison: details.partnerComparison,
      own14500, partner14500, own23600: floorAtZero(subtract(l23400.amount, repayment)) } as const;
  } catch (error) {
    if (error instanceof UnsupportedError) return { status: 'unsupported', reasons: [error.reason] } as const;
    if (error instanceof EntryError) return { status: 'invalid', problems: [{ field: error.field, message: error.message }] } as const;
    throw error;
  }
}

function ownComparison(draft: Draft, net: Comparison) {
  return worksheet(draft.taxYear, 'T1', 'Line 14500 comparison', draft.lines)
    .money('23600', 'Your net income for the comparison', net.amount, net.working, net.sources);
}

export function assistanceLine(input: SupportedTaxInput, allocation: Allocation) {
  return (draft: Draft) => {
    const { net, details, own14500, partner14500 } = allocation;
    const w = worksheet(draft.taxYear, 'T1', 'Line 14500 comparison', draft.lines);
    const sources: Source[] = [{ input: 'socialAssistance.detailsConfirmed' }, { input: 'questions.partnerSocialAssistance' }];
    let working = 'Report your own payments after exemptions';
    if (net && details.partnerComparison !== null) {
      sources.push(ownComparison(draft, net), w.money('Partner', 'Your partner’s net income for the comparison',
        details.partnerComparison, 'From your partner’s comparison calculation', [{ input: 'socialAssistance.partnerComparison' }]));
      working = net.amount === details.partnerComparison ? 'Equal incomes. Follow the name on each slip'
        : net.amount > details.partnerComparison
          ? 'Your income is higher. Report all payments received while living together'
          : 'Your partner’s income is higher. They report all payments received while living together';
    }
    input.t5007Slips.forEach((s, i) => {
      if (s.box11) sources.push({ input: `t5007Slips[${i}].box11` });
    });
    for (const key of ['own', 'partner'] as const) details[key].forEach((row, i) => {
      const path = `socialAssistance.${key}[${i}]`;
      if (key === 'partner') sources.push({ input: path + '.box11' });
      sources.push({ input: path + '.together' });
      if (row.exempt !== null) sources.push({ input: path + '.exempt' });
    });
    const assigned = w.money('14500', 'Your share of social assistance', own14500,
      working + `. Your line 14500 is ${show(own14500)}` + (input.partner ? `. Your partner’s is ${show(partner14500)}` : ''), sources);
    if (!draft.fed('14500').length) return null;
    return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('14500', FED_LINES['14500'], own14500,
      'Reportable payments from the line 14500 comparison', [assigned]);
  };
}
