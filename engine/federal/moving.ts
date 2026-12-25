// T1-M E (25) pages 4–6 and 5000-R E (25) page 4. Checked 2026-12-23, docs/moving-2025.md.
import type { AddedLine } from '../added-lines';
import { EntryError } from '../entry-error';
import { costs } from '../input/sections/movingExpenses';
import { add, floorAtZero, minCents, subtract, ZERO } from '../money';
import { UnsupportedError } from '../unsupported-error';
import { clergyForm } from './clergy-residence';
import { employmentCosts, employmentExpenseTotal } from './employment-expenses';
import { addLines, federalRates, show, worksheet, type LineAmount, type Source } from './worksheet';

const input = (key: string) => ({ input: 'movingExpenses.' + key });
const km = (n: number) => `${Math.trunc(n / 10)}.${n % 10} km`;
const total = (lines: readonly (LineAmount | null)[]) => lines.reduce((sum, line) => sum + BigInt(line?.amount ?? 0), 0n);

export const movingDeduction: AddedLine = (person, files) => draft => {
  const { movingExpenses: move, employmentExpenses, otherEmploymentIncome, deferredSecurityOptions, clergyResidence } = person;
  if (!move) return null;
  const { taxYear, lines } = draft;
  const limit = federalRates(files.federal, taxYear).amount('movingVacantHomeMaximum');
  const vacant = minCents(move.vacantHomeCosts, limit.amount);
  // All costs are non-negative. Check the capped sum before any subtotal.
  const sum = costs.reduce((n, key) => n + BigInt(key === 'vacantHomeCosts' ? vacant : move[key]), 0n);
  if (sum > BigInt(Number.MAX_SAFE_INTEGER)) throw new EntryError('movingExpenses', 'The moving costs total more than this calculator can handle. Check the costs.');

  const expenses22900 = employmentExpenses ? employmentExpenseTotal(employmentExpenses, draft, files.federal) : null;
  const form = worksheet(taxYear, 'T1-M', undefined, lines);
  const old = move.oldHomeToNewWorkKm;
  const current = move.newHomeToNewWorkKm;
  const entered = (line: string, label: string, key: typeof costs[number] | 'reimbursementNotInIncome') =>
    form.money(line, label, move[key], 'Amount entered', [input(key)]);
  const r4 = entered('4', 'Transportation and storage costs for household items', 'transportationAndStorage');
  const r8 = addLines(form, '8', 'Add lines 5 to 7.', [
    entered('5', 'Travel expenses', 'travel'),
    entered('6', 'Accommodation expenses', 'travelAccommodation'),
    entered('7', 'Meal expenses', 'travelMeals'),
  ]);
  const r11 = addLines(form, '11', 'Line 9 plus line 10', [
    entered('9', 'Accommodation expenses', 'temporaryAccommodation'),
    entered('10', 'Meal expenses', 'temporaryMeals'),
  ]);
  const r15 = addLines(form, '15', 'Add lines 12 to 14.', [
    entered('12', 'Cost of cancelling the lease for your old home', 'leaseCancellation'),
    entered('13', 'Incidental costs related to the move (specify):', 'incidentalCosts'),
    form.money('14', 'Costs to maintain your old home when vacant', vacant,
      `${show(move.vacantHomeCosts)}, maximum ${show(limit.amount)}`, [input('vacantHomeCosts'), limit]),
  ]);
  const r20 = addLines(form, '20', 'Add lines 16 to 19.', [
    entered('16', 'Real estate commission', 'realEstateCommission'),
    entered('17', 'Legal or notarial fees', 'sellingLegalFees'),
    entered('18', 'Advertising', 'advertising'),
    entered('19', 'Other selling costs (specify):', 'otherSellingCosts'),
  ]);
  const r23 = addLines(form, '23', 'Line 21 plus line 22', [
    entered('21', 'Legal or notarial fees', 'buyingLegalFees'),
    entered('22', 'Taxes paid for the registration or transfer of title (do not include GST/HST)', 'transferTaxes'),
  ]);
  const r24 = addLines(form, '24', 'Total moving expenses', [r4, r8, r11, r15, r20, r23]);
  const r25 = entered('25', 'Enter any reimbursement or allowance that is not included in your income and that you received for moving expenses included in the amount on line 24.', 'reimbursementNotInIncome');
  const r26 = form.money('26', 'Net moving expenses', floorAtZero(subtract(r24.amount, r25.amount)),
    `${show(r24.amount)} minus ${show(r25.amount)}, not below zero`, [r24, r25]);
  const r27 = form.money('27', 'Amount from line 26 of the previous page', r26.amount, 'Line 26', [r26]);

  // T1-M row 28 includes T4 clergy pay moved to 10400. Tips outside T4s still do not count.
  const housing = clergyResidence?.clergyBox30 ?? ZERO;
  const clergy = clergyResidence ? clergyForm(clergyResidence, person, draft, files.federal) : null;
  const pay = draft.find('T1', '10100');
  const t4Income = subtract(add(pay?.amount ?? ZERO, housing), deferredSecurityOptions?.benefitsNoLongerDeferred ?? ZERO);
  const deductions = [draft.find('T1', '20700'), draft.find('T1', '21200')];
  const { newWorkIncome: income, newWorkDeductions: expenses } = move;
  if (income > t4Income) throw new EntryError(input('newWorkIncome').input, housing
    ? 'Workplace pay cannot exceed total T4 pay, including clergy pay on line 10400. Leave out tips and earnings outside T4 slips.' :
    'New workplace pay cannot exceed T4 pay on line 10100. Enter only T4 pay from the new workplace. Leave out pay without a slip, including tips and occasional earnings on line 10400.');
  if (BigInt(expenses) > total(deductions)) throw new EntryError(input('newWorkDeductions').input, 'New workplace deductions cannot exceed lines 20700 and 21200 combined. BrightTax handles lines 22215 and 22900.');
  const cpp = income > ZERO && pay !== null ? draft.get('T1', '22215').amount : ZERO;
  const { newWorkExpenses, newWorkTips } = move;
  const { amount: allExpenses, repayments, limit: commission } = employmentCosts(draft, expenses22900, employmentExpenses);
  const tips = otherEmploymentIncome?.tips ?? ZERO;
  if (newWorkExpenses !== null && newWorkExpenses > allExpenses) throw new EntryError(input('newWorkExpenses').input,
    'New workplace expenses cannot exceed the employment expenses claimed on line 22900.');
  if (newWorkTips !== null && newWorkTips > tips) throw new EntryError(input('newWorkTips').input,
    'New workplace tips cannot exceed the tips entered outside your T4 slips.');
  const expensesKnown = newWorkExpenses !== null && allExpenses > ZERO;
  const tipsKnown = newWorkTips !== null && tips > ZERO;
  // #109: before the first T4 pay, the move carries forward. Keep the
  // stated share as a source without reducing the full deduction on 22900.
  const employment = income === ZERO ? ZERO : newWorkExpenses ?? allExpenses;
  const split = income > ZERO && income !== t4Income;
  const share = clergyResidence?.newWorkplaceDeduction;
  const field = 'clergyResidence.newWorkplaceDeduction';
  const deduction = clergy?.amount ?? ZERO;
  if (split && deduction && share == null) throw new EntryError(field,
    'Enter the share of line 23100 for the new workplace. Enter zero for none. If unsure, check with the CRA.');
  const workplace = income === ZERO ? ZERO : split ? share ?? ZERO : deduction;
  if (workplace > deduction || (share != null && share !== workplace)) throw new EntryError(field,
    'Check the share of line 23100. Use the whole deduction if all T4 pay was from the new workplace, zero if none and at most the full deduction otherwise.');
  const before = subtract(income, expenses);
  const afterClergy = before < ZERO ? before : subtract(before, workplace);
  // T1-M p. 6 uses only deductions for this workplace. Under #103, even with
  // all T4 pay here, fees can relate to a former job and other work can have costs.
  const otherPay = housing || (!expensesKnown && employment > ZERO && !split) ? draft.find('T1', '10400') : null;
  const fees = !expensesKnown && employment > ZERO && !split && (otherPay?.amount ?? ZERO) === housing && expenses22900 && !repayments.length ? draft.get('T777', '1') : null;
  const certain = expensesKnown ? employment : fees ? subtract(employment, minCents(employment, fees.amount)) : ZERO;
  const uncertain = subtract(employment, certain);
  // Check before subtracting so two large deductions cannot overflow safe cents.
  const afterCpp = afterClergy < ZERO ? ZERO : subtract(afterClergy, cpp);
  if (afterClergy < certain || (!split && afterCpp < certain)) throw new UnsupportedError({
    code: 'MOVING_NEGATIVE_INCOME', field: 'movingExpenses', cra: 'T1-M line 28',
    message: 'Net eligible income would be negative. Check the new workplace amounts with the CRA.',
  });
  const high = subtract(split ? afterClergy : afterCpp, certain);
  const low = afterCpp < employment ? ZERO : subtract(afterCpp, employment);
  const claim = minCents(r27.amount, low);
  if (afterCpp < employment || claim !== minCents(r27.amount, high)) {
    const shares = split && cpp > ZERO ? 'lines 22215 and 22900' : 'line 22900';
    throw new UnsupportedError({
      code: uncertain ? 'MOVING_EXPENSE_ALLOCATION' : 'MOVING_CPP_ALLOCATION', field: 'movingExpenses', cra: 'T1-M line 28',
      message: uncertain
        ? `The claim depends on the new workplace share of ${shares}. BrightTax cannot determine that share.`
        : 'The claim depends on how much of line 22215 relates to the new workplace. BrightTax cannot determine that share.',
    });
  }
  // Line 22215 prints later. Cite its earlier Schedule 8 source and limit directly.
  const sources: Source[] = [input('newWorkIncome'), input('newWorkDeductions'),
    ...repayments.map(p => ({ input: p.input })),
    ...[pay, ...deductions, expenses22900, commission, otherPay, fees].filter((line): line is LineAmount => line !== null)];
  if (clergy) sources.push(clergy);
  if (split && share != null) sources.push({ input: field });
  if (expensesKnown) sources.push(input('newWorkExpenses'));
  if (tipsKnown) sources.push(input('newWorkTips'), { input: 'otherEmploymentIncome.tips' });
  const cppLine = income === ZERO ? undefined : lines.find(line => line.ref.form === 'T1' && line.ref.line === '22215');
  for (const basis of cppLine?.basis ?? []) {
    if (basis.kind === 'line') sources.push({ ref: basis.ref });
    if (basis.kind === 'rate') sources.push({ rateId: basis.id, jurisdiction: basis.jurisdiction });
  }
  const range = low !== high;
  if (range) sources.push(r27);
  const automatic = expenses22900 || repayments.length ? 'lines 22215 and 22900' : 'line 22215';
  const why = expensesKnown && income === ZERO
    ? 'With no T4 pay from the new workplace, the moving claim is zero. The full employment expense deduction stays on line 22900'
    : expensesKnown ? 'Only the entered share of line 22900 applies to the new workplace'
    : income === ZERO ? `There was no ${tipsKnown ? 'T4 ' : ''}pay from the new workplace, so none of ${automatic} applies`
    : split ? 'No enhanced CPP or employment expenses apply' : 'All T4 pay is from the new workplace';
  const employmentStep = expenses22900 || repayments.length ? ` minus ${show(employment)} from line 22900` : '';
  const clergyStep = clergy ? ` minus ${show(workplace)} from line 23100 for this workplace` : '';
  const calculation = `${show(income)} minus ${show(expenses)} minus ${show(cpp)} from line 22215${employmentStep}${clergyStep}`;
  const tipNote = tipsKnown ? `New workplace tips of ${show(newWorkTips)} are outside T4 slips and excluded here. ` : '';
  const r28 = form.money('28', range ? 'Net eligible income (lower bound)' : 'Net eligible income', low,
    tipNote + (range ? `Lower bound = ${calculation}. Net eligible income ranges from ${show(low)} to ${show(high)}. The claim is the same either way.`
      : `${calculation}. ${why}`), sources);
  const incomeLimit = range ? `at least ${show(low)}` : show(low);
  const r29 = form.money('29', 'Allowable moving expenses', claim,
    `Lines 1 to 3: ${km(old)} minus ${km(current)} = ${km(old - current)}. Lesser of ${show(r27.amount)} and ${incomeLimit}`,
    [r27, r28, input('oldHomeToNewWorkKm'), input('newHomeToNewWorkKm')]);
  form.money('30', 'Your unused moving expenses available to carry forward to a future year', floorAtZero(subtract(r27.amount, low)),
    `${show(r27.amount)} minus ${incomeLimit}, not below zero`, [r27, r28]);
  return worksheet(taxYear, 'T1', undefined, lines).money('21900', 'Moving expenses (complete Form T1-M)', r29.amount, 'Form T1-M line 29', [r29]);
};
