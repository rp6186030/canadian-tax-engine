// T929 E (24), both pages. CRA's 2025 edition checked 2026-12-25.
import { hasBusinessNet, type PensionableNet } from './employment';
import type { addedLinesFor, AddedLine } from '../added-lines';
import { createDraft, type Draft, type LineCalculation } from '../draft';
import { feedsOf } from '../input/sections';
import type { SupportedTaxInput } from '../input/types';
import { add, cents, type Cents, floorAtZero, minCents, subtract, ZERO } from '../money';
import type { RateFiles } from '../rate-file';
import { lineKey } from '../result';
import { UnsupportedError } from '../unsupported-error';
import { calculateCpp } from './cpp';
import { calculateIncome } from './income';
import { writePartnerDetails } from './partner';
import { addLines, federalRates, show, worksheet, type LineAmount, type Source } from './worksheet';

const entry = (key: string) => ({ input: 'disabilitySupports.' + key });

const STEP_4 = new Set(['24400', '24900', '25000', '25100', '25200', '25300', '25395', '25400', '25500', '25600']
  .map(line => 'T1 ' + line));
const payments: LineCalculation = draft => ['14400', '14500', '14600'].some(line => draft.find('T1', line) !== null)
  ? worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('25000', 'Other payments deduction',
    draft.get('T1', '14700').amount, 'Line 14700', [draft.get('T1', '14700')])
  : null;

// Page 2 defines row 5 as line 23600 without 21500. Both child care and benefit
// repayments can change. Nothing in the temporary draft reaches the real return.
function withoutSupports(original: SupportedTaxInput, files: RateFiles, linesFor: typeof addedLinesFor, assigned14500?: Cents) {
  const input = { ...original, disabilitySupports: null };
  // Row 5 stops at line 23600. A Step 4 deduction cannot change it, so its checks must not refuse
  // the return here. Line 25000 only has to be present when 14700 is. The real return runs them all.
  const added = Object.fromEntries(Object.entries(linesFor(input, files)).filter(([line]) => !STEP_4.has(line)));
  const draft = createDraft(input.taxYear, feedsOf(input, assigned14500), { ...added, 'T1 25000': payments });
  writePartnerDetails(input, draft);
  const contributions = (net?: PensionableNet) => {
    const cpp = calculateCpp({ status: 'supported', input, warnings: [] }, files.federal, net);
    draft.lines.push(...cpp.lines);
    return cpp.enhancedDeduction;
  };
  const income = calculateIncome(input, hasBusinessNet(input) ? contributions : contributions(), files.federal, draft);

  const sources = trialSources(draft, [income.netIncome], ['15000', '20700', '20800', '20805', '21000', '21200', '21300']);
  const total = draft.get('T1', '23300');
  return { amount: income.netIncome.amount, sources,
    working: `Recalculate T1 line 23600 without line 21500: ${show(income.totalIncome.amount)} minus ${show(total.amount)} in deductions minus ${show(income.socialBenefitsRepayment.amount)} in benefit repayments, not below zero` };
}

// Cite shared earlier lines. Trace later or changed rows back to their entries and rates.
export function trialSources(draft: Draft, rows: LineAmount[], shared: string[]) {
  const needed = new Set(rows.map(row => lineKey(row.ref)));
  const sources = new Map<string, Source>();
  for (const { ref, basis } of [...draft.lines].reverse()) {
    if (!needed.has(lineKey(ref))) continue;
    if (ref.form === 'T1' && !ref.part && shared.includes(ref.line)) {
      sources.set(lineKey(ref), { ref });
      continue;
    }
    for (const b of basis) {
      if (b.kind === 'line') needed.add(lineKey(b.ref));
      else if (b.kind === 'input') sources.set(b.name, { input: b.name });
      else sources.set(b.id, { rateId: b.id, jurisdiction: b.jurisdiction });
    }
  }
  return [...sources.values()];
}

export const disabilitySupportsDeduction = (linesFor: typeof addedLinesFor, comparisonNet?: LineAmount): AddedLine => (input, files) => draft => {
  const claim = input.disabilitySupports;
  if (!claim) return null;
  const { paid, reimbursed, schoolWeeks } = claim;
  const { taxYear, lines } = draft;
  const form = worksheet(taxYear, 'T929', undefined, lines);
  const one = form.money('1', 'Enter the total of all amounts in column 2', paid,
    'Your eligible costs before reimbursements', [entry('paid'), entry('meetsConditions')]);
  const two = form.money('2', 'Enter the total of all amounts in column 3', reimbursed,
    'Non-taxable reimbursements and assistance received or due', [entry('reimbursed')]);
  const three = form.money('3', 'Subtract line 2 from line 1. This amount is your net disability supports expenses',
    subtract(paid, reimbursed), `${show(paid)} minus ${show(reimbursed)}`, [one, two]);
  const earnings = ['10100', '10400', '13010', '13500', '13700', '13900', '14100']
    .flatMap(id => draft.find('T1', id) ?? []).filter(line => line.amount > ZERO);
  const earned = add(...earnings.map(line => line.amount));
  const four = form.money('4', 'Enter your earned income', earned,
    `${earnings.map(line => show(line.amount)).join(' + ') || show(ZERO)} from employment, taxable awards and business profits. Exclude business losses`,
    [...earnings, entry('otherEarnedIncome')]);

  const rates = federalRates(files.federal, taxYear);
  const maximum = rates.amount('disabilitySupportsMaximum');
  const printed = (amount: typeof paid) => show(amount).replace(/\.00$/, '');
  const label = `Enter the amount from line 7 or line 9, whichever is less (maximum ${printed(maximum.amount)})`;
  let ten: LineAmount;
  if (!schoolWeeks) {
    ten = form.money('10', label, ZERO, 'No weeks of attendance, so enter zero', [entry('schoolWeeks')]);
  } else {
    // In the line 14500 comparison the draft already omits 14500, 21400, 21500 and 23500.
    const net = comparisonNet
      ? { amount: floorAtZero(comparisonNet.amount), sources: [comparisonNet], working: 'Comparison net income before disability supports' }
      : withoutSupports(input, files, linesFor, input.socialAssistance ? draft.find('T1', '14500')?.amount ?? ZERO : undefined);
    const five = form.money('5', 'Enter your net income', net.amount, net.working, net.sources);
    const six = form.money('6', 'Enter your earned income from line 4', earned, 'Line 4', [four]);
    const seven = form.money('7', 'Line 5 minus line 6 (if negative, enter "0")', floorAtZero(subtract(net.amount, earned)),
      `${show(net.amount)} minus ${show(earned)}, not below zero`, [five, six]);
    const eight = form.count('8', 'Enter the number of weeks in the year that you attended the institution or secondary school',
      schoolWeeks, 'Weeks of attendance in 2025', [entry('schoolWeeks')]);
    const weekly = rates.amount('disabilitySupportsWeekly');
    const nine = form.money('9', `Line 8 multiplied by ${printed(weekly.amount)}`, cents(schoolWeeks * weekly.amount),
      `${schoolWeeks} times ${show(weekly.amount)}`, [eight, weekly]);
    ten = form.money('10', label, minCents(seven.amount, nine.amount, maximum.amount),
      `Least of ${show(seven.amount)}, ${show(nine.amount)} and ${show(maximum.amount)}`, [seven, nine, maximum]);
  }
  const eleven = addLines(form, '11', 'Add lines 4 and 10', [four, ten]);
  // Extra earned income can reduce the school amount by at most the same
  // amount. Row 11 cannot fall, so a covered cost is already deductible in full.
  if (claim.otherEarnedIncome && three.amount > eleven.amount) {
    throw new UnsupportedError({
      code: 'DISABILITY_SUPPORTS_INCOME', field: 'disabilitySupports.otherEarnedIncome', cra: 'Form T929, line 4',
      message: 'BrightTax cannot tell how much of your program support, earnings supplements or COVID-19 payments counts as earned income. That income could raise the limit on your disability supports claim. You can leave out this claim to see an estimate without it.',
    });
  }
  const twelve = form.money('12', 'Enter the amount from line 3 or line 11, whichever is less',
    minCents(three.amount, eleven.amount), `Lesser of ${show(three.amount)} and ${show(eleven.amount)}`, [three, eleven]);
  return worksheet(taxYear, 'T1', undefined, lines).money('21500', 'Disability supports deduction (complete Form T929)',
    twelve.amount, 'Form T929, line 12', [twelve]);
};
