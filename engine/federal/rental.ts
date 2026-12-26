// T776 E (25) pages 1–2, 5000-R E (25) page 3, T1A E (25) Part 2.
// Sources and scope checked 2026-12-23, docs/rental-2025.md.
import type { LineCalculation } from '../draft';
import { expenseKeys } from '../input/sections/rentalIncome';
import type { SupportedTaxInput } from '../input/types';
import { subtract, ZERO, type Cents } from '../money';
import { UnsupportedError } from '../unsupported-error';
import type { RateFile, RateFiles } from '../rate-file';
import type { ResultLine } from '../result';
import { rental9936 } from './rental-cca';
import { addLines, show, worksheet } from './worksheet';

const expenses = {
  advertising: ['8521', 'Advertising'],
  insurance: ['8690', 'Insurance'],
  interestAndBankCharges: ['8710', 'Interest and bank charges'],
  office: ['8810', 'Office expenses'],
  professionalFees: ['8860', 'Professional fees (including legal and accounting fees)'],
  management: ['8871', 'Management and administration fees'],
  repairs: ['8960', 'Repairs and maintenance'],
  salaries: ['9060', "Salaries, wages, and benefits (including employer's contributions)"],
  propertyTaxes: ['9180', 'Property taxes'],
  travel: ['9200', 'Travel'],
  utilities: ['9220', 'Utilities'],
  other: ['9270', 'Other expenses'],
} as const;

type Rental = NonNullable<SupportedTaxInput['rentalIncome']>;

// Use the same net amount in the total-income check and on T1 line 12600.
export function rentalForm(entry: Rental, file: RateFile, lines: ResultLine[] = []) {
  const form = worksheet(file.year, 'T776', undefined, lines);
  const rents = form.money('8141', 'Total of all your gross rents in the year you receive them', entry.grossRents,
    'Gross rents for all units', [{ input: 'rentalIncome.grossRents' }]);
  const other = form.money('8230', 'Other income (for example, premiums and leases, sharecropping)', entry.otherIncome,
    'Other rental income for all properties', [{ input: 'rentalIncome.otherIncome' }]);
  const gross = addLines(form, '8299', 'Total gross rental income', [rents, other]);
  const parts = expenseKeys.flatMap(key => {
    const [line, label] = expenses[key];
    const amount = entry.expenses[key];
    return amount === ZERO ? [] : [form.money(line, label, amount,
      'Total before personal use', [{ input: 'rentalIncome.expenses.' + key }])];
  });
  const total = parts.length ? addLines(form, 'A', 'Total expenses', parts)
    : form.money('A', 'Total expenses', ZERO, 'No rental expenses entered', [{ input: 'rentalIncome.expenses' }]);
  const personal = form.money('9949', 'Total for personal portion', entry.personalPortion,
    'Personal share of total expenses', [{ input: 'rentalIncome.personalPortion' }]);
  const deductible = form.money('1', 'Deductible expenses', subtract(total.amount, personal.amount),
    `${show(total.amount)} minus ${show(personal.amount)}. Line 9366 is blank`, [total, personal]);
  const net = form.money('9369', 'Net income (loss) before adjustments', subtract(gross.amount, deductible.amount),
    `${show(gross.amount)} minus ${show(deductible.amount)}`, [gross, deductible]);
  const share = form.money('3', 'Subtotal', net.amount, 'Sole owner. Use all of line 9369. Amount 2 and line 9945 are blank',
    [net, { input: 'rentalIncome.meetsConditions' }]);
  const afterRecapture = form.money('4', 'Subtotal', share.amount, 'Amount 3. Line 9947 is blank', [share]);
  const afterLoss = form.money('5', 'Subtotal', afterRecapture.amount, 'Amount 4. Line 9948 is blank', [afterRecapture]);
  const cca = entry.cca && rental9936(form, file, entry.cca, afterLoss);
  const amount6 = cca ? form.money('6', 'Net income (loss)', subtract(afterLoss.amount, cca.amount),
    `${show(afterLoss.amount)} minus ${show(cca.amount)}`, [afterLoss, cca])
    : form.money('6', 'Net income (loss)', afterLoss.amount, 'Amount 5. No capital cost allowance claimed on line 9936',
      [afterLoss, { input: 'questions.rentalExceptions' }]);
  const result = form.money('9946', 'Your net income (loss)', amount6.amount, 'Amount 6 for a sole owner', [amount6]);
  return { gross, result };
}

export function rentalNet(input: SupportedTaxInput, files: RateFiles): LineCalculation {
  return draft => {
    if (!input.rentalIncome) return null;
    const { gross, result } = rentalForm(input.rentalIncome, files.federal, draft.lines);
    const t1 = worksheet(draft.taxYear, 'T1', undefined, draft.lines);
    t1.money('12599', 'Rental income (complete Form T776) Gross', gross.amount, 'Form T776, line 8299', [gross]);
    return t1.money('12600', 'Rental income (complete Form T776) Net', result.amount, 'Form T776, line 9946', [result]);
  };
}

// With a rental loss, T1A Part 2 C is positive. A concurrent farm loss is checked first.
// G (and thus L) is positive exactly when D minus E minus C is negative.
// For covered entries that is 23400 less 23500, 24400, 24900 and 25000 before floors. Line 25300 checks its own effect.
export function checkRentalLoss(rental: Cents, before: Cents, repayment = ZERO, payments = ZERO, claimNote = ''): void {
  if (rental < ZERO && BigInt(before) < BigInt(repayment) + BigInt(payments)) {
    throw new UnsupportedError({
      code: 'RENTAL_LOSS_CARRY', field: 'rentalIncome', cra: 'T1 lines 15000, 23600 and 25000; Form T1A Part 2',
      message: 'Your rental loss leaves total income below zero or may create a non-capital loss to carry to another year. BrightTax cannot calculate this. Check Form T1A.' + claimNote,
    });
  }
}
