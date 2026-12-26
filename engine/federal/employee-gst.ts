// GST370 E (25), Chart 1 and Part B, checked 2026-12-24. See docs/employee-gst-2025.md.
// T1 45700 is a Step 6 credit. It changes no T691, Schedule 6 or 45200 row.
import type { AddedLine } from '../added-lines';
import { EntryError } from '../entry-error';
import { add, ZERO } from '../money';
import { applyRate } from '../rate';
import { addLines, federalRates, show, worksheet, type LineAmount } from './worksheet';

export const employeeRebate: AddedLine = (input, files) => draft => {
  const claim = input.employeeGstRebate;
  if (!claim) return null;
  const dues = draft.find('T1', '21200');
  const expenses = draft.find('T1', '22900');
  const deductions = [dues, expenses].filter(line => line !== null);
  const repayment = draft.fed('22900').reduce((n, p) => n + BigInt(p.amount), 0n);
  const costs = BigInt(expenses?.amount ?? ZERO) - repayment;
  const limit = BigInt(dues?.amount ?? ZERO) + costs;
  const total = add(claim.expensesGst5, claim.expensesHst13, claim.expensesHst14, claim.expensesHst15);
  if (BigInt(total) > limit) {
    if (repayment) throw new EntryError('employeeGstRebate', 'Leave out workers’ compensation repaid to your employer in box 77. It does not qualify for the GST/HST rebate.');
    throw new EntryError('employeeGstRebate', 'The four expenses together cannot exceed the deductions on lines 21200 and 22900. Leave out unused home office costs.');
  }
  // Chart 1 blacks out vehicle insurance and registration. Give reimbursements
  // first use of these costs and round down, so only an impossible claim fails.
  const raw = input.employmentExpenses ? BigInt(draft.get('T777', '17').amount) : 0n;
  // Assign costs lost to the commission cap or home limit to ineligible items
  // first. The receipts still determine which remaining amounts qualify.
  let possible = BigInt(dues?.amount ?? ZERO) + raw;
  const car = input.employmentExpenses?.vehicle;
  if (car) {
    const excluded = car.fuel || car.maintenance || car.other
      ? BigInt(add(car.insurance, car.licence)) * BigInt(car.workKm) / BigInt(car.totalKm) - BigInt(car.reimbursements)
      : BigInt(draft.get('T777', '32').amount);
    if (excluded > 0n) possible -= excluded;
    if (BigInt(total) > possible) {
      throw new EntryError('employeeGstRebate', 'Leave out vehicle insurance, licence and registration costs. They do not qualify on GST370 Chart 1.');
    }
  }

  const home = input.employmentExpenses?.homeOffice;
  if (home && (home.insurance || home.propertyTaxes)) {
    const eligible = applyRate(add(home.utilities, home.maintenance, home.other), home.employmentUsePercent);
    const used = draft.get('T777', '54').amount;
    if (used > eligible && BigInt(total) > possible - BigInt(used - eligible)) {
      throw new EntryError('employeeGstRebate', 'Leave out home insurance and property taxes. They do not qualify on GST370 Chart 1.');
    }
  }

  const chart = worksheet(draft.taxYear, 'GST370', 'Chart 1', draft.lines);
  const part = worksheet(draft.taxYear, 'GST370', 'Part B', draft.lines);
  const rates = federalRates(files.federal, draft.taxYear);
  const columns = [
    ['3A', 'expensesGst5'], ['3B', 'expensesHst13'], ['3C', 'expensesHst14'], ['3D', 'expensesHst15'],
  ] as const;
  const amounts = columns.map(([col, key]) => {
    const sources = [{ input: 'employeeGstRebate.' + key }, { input: 'employeeGstRebate.meetsConditions' }, ...deductions];
    // T4044 chapter 11, situation 1: dues alone go straight to Part B.
    if (!costs) return { col, amount: claim[key], working: 'Eligible professional dues from receipts', sources };
    const line = chart.money(col, 'Total eligible expenses (other than CCA) in each of columns 3A, 3B, 3C and 3D',
      claim[key], `Column ${col} total after excluding ineligible expenses`, sources);
    return { col, amount: line.amount, working: `Chart 1 column ${col}`, sources: [line] };
  });
  function tax(n: string, col: string, base: LineAmount) {
    const source = rates.rate('employeeGst' + col);
    const { numerator, denominator } = source.rate;
    const fraction = `${numerator}/${denominator + numerator}`;
    const label = n === '4' ? `Eligible GST – multiply line 3 by ${fraction}` : `Multiply line 7 in column ${col} by ${fraction}`;
    return part.money(n, label, applyRate(base.amount, { text: fraction, numerator, denominator: denominator + numerator }),
      `${show(base.amount)} times ${fraction}`, [base, source]);
  }

  const gst = amounts[0]!;
  const hst = amounts.slice(1);
  const r1 = part.money('1', 'Eligible expenses, other than capital cost allowance (CCA), on which you paid the GST (total of column 3A of Chart 1 on page 4)',
    gst.amount, gst.working, gst.sources);
  const r3 = addLines(part, '3', 'Total eligible expenses for the GST rebate (line 1 plus line 2)', [r1]);
  const r4 = tax('4', gst.col, r3);
  const r5 = hst.map(({ col, amount, working, sources }) =>
    part.money('5 ' + col, 'Eligible expenses, other than CCA, on which you paid the HST (totals of each of columns 3B, 3C and 3D of Chart 1 on page 4)',
      amount, working, sources));
  const r7 = hst.map(({ col }, i) => part.money('7 ' + col, 'Total (add lines 5 and 6 in each of columns 3B, 3C and 3D)',
    r5[i]!.amount, `Line 5, column ${col}. Line 6 is blank`, [r5[i]!]));
  addLines(part, '8', 'Total eligible expenses for the HST rebate (add the totals of columns 3B, 3C and 3D together from line 7)', r7);
  const r12 = addLines(part, '12', 'Total (add lines 9, 10 and 11)',
    hst.map(({ col }, i) => tax(String(9 + i), col, r7[i]!)));
  // No Chart 2 (lines 2 and 6) or Chart 3 (lines 13 and 14).
  const r15 = addLines(part, '15', 'Employee and partner GST/HST rebate (add lines 4, 12 and 14)', [r4, r12]);
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('45700',
    'Employee and partner GST/HST rebate (complete Form GST370)', r15.amount, 'Form GST370 Part B line 15', [r15]);
};
