// T776 E (25) pages 1–2, 5000-R E (25) page 3, T1A E (25) Part 2.
// Sources and scope checked 2026-12-23, docs/rental-2025.md.
import { partnershipBoxes } from '../input/sections/t5013';
import type { LineCalculation } from '../draft';
import { checkedRental as checked, rentalAdjustment, rentalDisposals, type Disposals } from './rental-sale';
import { applyRate } from '../rate';
import { expenseKeys, rentalPath } from '../input/sections/rentalIncome';
import type { SupportedTaxInput } from '../input/types';
import { subtract, ZERO, type Cents } from '../money';
import { UnsupportedError } from '../unsupported-error';
import type { RateFile, RateFiles } from '../rate-file';
import type { ResultLine } from '../result';
import { rental9936 } from './rental-cca';
import { addLines, show, worksheet, type Worksheet, type LineAmount } from './worksheet';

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

type RentalSet = Rental['additionalProperties'][number];

function amount3(form: Worksheet, entry: RentalSet, path: string, net: LineAmount) {
  const conditions = { input: path + '.meetsConditions' };
  if (!entry.ownershipPercent) return form.money('3', 'Subtotal', net.amount,
    'Sole owner. Use all of line 9369. Amount 2 and line 9945 are blank', [net, conditions]);
  const share = form.money('2', 'Co-owners: calculate your share of net income from line 9369',
    applyRate(net.amount, entry.ownershipPercent),
    `${show(net.amount)} times ${entry.ownershipPercent.text}, rounded to cents`,
    [net, { input: path + '.ownershipPercent' }, conditions]);
  const field = path + '.coOwnerExpenses';
  const own = form.money('9945', 'Other expenses of the co-owner', entry.coOwnerExpenses,
    'Your deductible expenses not claimed elsewhere', [{ input: field }, conditions]);
  return form.money('3', 'Subtotal', checked(BigInt(share.amount) - BigInt(own.amount), field),
    `${show(share.amount)} minus ${show(own.amount)}`, [share, own]);
}

function rentalSet(form: Worksheet, entry: RentalSet, path: string, rows: Disposals, multiple: boolean) {
  const rents = form.money('8141', 'Total of all your gross rents in the year you receive them', entry.grossRents,
    'Gross rents for all units', [{ input: path + '.grossRents' }]);
  const other = form.money('8230', 'Other income (for example, premiums and leases, sharecropping)', entry.otherIncome,
    'Other rental income for all properties', [{ input: path + '.otherIncome' }]);
  const gross = addLines(form, '8299', 'Total gross rental income', [rents, other]);
  const parts = expenseKeys.flatMap(key => {
    const [line, label] = expenses[key];
    const amount = entry.expenses[key];
    return amount === ZERO ? [] : [form.money(line, label, amount,
      'Total before personal use', [{ input: path + '.expenses.' + key }])];
  });
  const total = parts.length ? addLines(form, 'A', 'Total expenses', parts)
    : form.money('A', 'Total expenses', ZERO, 'No rental expenses entered', [{ input: path + '.expenses' }]);
  const personal = form.money('9949', 'Total for personal portion', entry.personalPortion,
    'Personal share of total expenses', [{ input: path + '.personalPortion' }]);
  const deductible = form.money('1', 'Deductible expenses', subtract(total.amount, personal.amount),
    `${show(total.amount)} minus ${show(personal.amount)}. Line 9366 is blank`, [total, personal]);
  const net = form.money('9369', 'Net income (loss) before adjustments', subtract(gross.amount, deductible.amount),
    `${show(gross.amount)} minus ${show(deductible.amount)}`, [gross, deductible]);
  const share = amount3(form, entry, path, net);
  const recapture = rentalAdjustment(form, rows, multiple, true);
  const afterRecapture = recapture ? form.money('4', 'Subtotal', checked(BigInt(share.amount) + BigInt(recapture.amount), path),
    show(share.amount) + ' + ' + show(recapture.amount), [share, recapture])
    : form.money('4', 'Subtotal', share.amount, 'Amount 3. Line 9947 is blank', [share]);
  const loss = rentalAdjustment(form, rows, multiple, false);
  const afterLoss = loss ? form.money('5', 'Subtotal', checked(BigInt(afterRecapture.amount) - BigInt(loss.amount), path),
    show(afterRecapture.amount) + ' minus ' + show(loss.amount), [afterRecapture, loss])
    : form.money('5', 'Subtotal', afterRecapture.amount, 'Amount 4. Line 9948 is blank', [afterRecapture]);
  return { gross, afterLoss };
}

// Use the same net amount in the total-income check and on T1 line 12600.
export function rentalForm(entry: Rental, file: RateFile, lines: ResultLine[] = [], parcels: SupportedTaxInput['farmLandSales'] = [], shares: LineAmount[] = []) {
  const form = worksheet(file.year, 'T776', undefined, lines);
  const multiple = entry.additionalProperties.length > 0;
  const disposals = rentalDisposals(entry.cca, file, lines, parcels);
  const groups = [entry, ...entry.additionalProperties].map((set, index) => rentalSet(
    multiple ? worksheet(file.year, 'T776', 'Rental ' + (index + 1), lines) : form, set, rentalPath(index),
    disposals.filter(row => row.group === index + 1), multiple));
  function combined(line: string, label: string, parts: LineAmount[]) {
    if (!multiple) return parts[0]!;
    const total = parts.reduce((sum, part) => sum + BigInt(part.amount), 0n);
    return form.money(line, label, checked(total, 'rentalIncome.additionalProperties'),
      parts.map(part => show(part.amount)).join(' + ').replaceAll(' + -', ' - '), parts);
  }
  const gross = combined('8299', 'Total gross rental income', groups.map(group => group.gross));
  const afterLoss = combined('5', 'Subtotal', groups.map(group => group.afterLoss));
  const cca = entry.cca && rental9936(form, file, entry.cca, afterLoss, disposals, shares);
  const amount6 = cca ? form.money('6', 'Net income (loss)', checked(BigInt(afterLoss.amount) - BigInt(cca.amount), 'rentalIncome.cca'),
    `${show(afterLoss.amount)} minus ${show(cca.amount)}`, [afterLoss, cca])
    : form.money('6', 'Net income (loss)', afterLoss.amount, 'Amount 5. No capital cost allowance claimed on line 9936',
      [afterLoss, { input: 'questions.rentalExceptions' }]);
  const working = multiple ? 'Amount 6 for all rental groups' : entry.ownershipPercent ? 'Amount 6 for a co-owner' : 'Amount 6 for a sole owner';
  const result = form.money('9946', 'Your net income (loss)', amount6.amount, working, [amount6]);
  return { gross, result, cca };
}

export function rentalTotals(input: SupportedTaxInput, file: RateFile, lines: ResultLine[] = []) {
  const shares: LineAmount[] = [];
  input.t5013Slips.forEach((s, i) => {
    const path = `t5013Slips[${i}].`;
    const boxes = (['box107', 'box110'] as const).flatMap(key => s[key] === null ? [] : [{ input: path + key, amount: s[key] }]);
    if (!boxes.length && s.box117 === null) return;
    const form = worksheet(file.year, 'T776', 'Partnership ' + (shares.length + 1), lines);
    const seven = form.money('7', 'Partners: your share of amount 6, or the amount from your T5013 slip, Statement of Partnership Income',
      s.box107 || s.box110 || ZERO, boxes.length ? 'Net rent from the slip' : 'Gross rent only. No net rent reported',
      boxes.length ? boxes : [{ input: path + 'box117' }]);
    shares.push(form.money('9946', 'Your net income (loss)', seven.amount, 'Amount 7. Lines 9974 and 9943 are blank', [seven]));
  });
  const own = input.rentalIncome && rentalForm(input.rentalIncome, file, lines, input.farmLandSales, shares);
  if (!own && !shares.length) return null;
  const gross = [...(own ? [own.gross] : []), ...partnershipBoxes(input, 'box117')];
  const net = [...(own ? [own.result] : []), ...shares];
  const total = (parts: typeof gross) => checked(parts.reduce((n, x) => n + BigInt(x.amount), 0n), 't5013Slips');
  const t1 = worksheet(file.year, 'T1', undefined, lines);
  if (gross.length) t1.money('12599', 'Rental income (complete Form T776) Gross', total(gross),
    own && gross.length === 1 ? 'Form T776, line 8299' : gross.map(x => show(x.amount)).join(' + '), gross);
  const amount = total(net);
  if (own?.cca?.amount && BigInt(amount) < partnershipBoxes(input, 'box212').reduce((n, x) => n + BigInt(x.amount), 0n)) {
    throw new UnsupportedError({ field: 'rentalIncome.cca', code: 'T5013_RENTAL_CCA', cra: 'T4036 Chapter 4 and T5013 box 212',
      message: 'Your CCA claim fits only before subtracting box 212 from net rent. Ask the CRA how to allow for those charges, or choose a smaller claim.' });
  }
  return t1.money('12600', 'Rental income (complete Form T776) Net', amount,
    shares.length ? net.map(x => show(x.amount)).join(' + ').replaceAll(' + -', ' - ') : 'Form T776, line 9946', net);
}

export function rentalNet(input: SupportedTaxInput, files: RateFiles): LineCalculation {
  return draft => rentalTotals(input, files.federal, draft.lines);
}

// With a rental loss, T1A Part 2 C is positive. A concurrent farm loss is checked first.
// G (and thus L) is positive exactly when D minus E minus C is negative.
// For covered entries that is 23400 less 23500, 24400, 24900, 25000, 25300, 25400 and treaty income on 25600 before floors.
export function checkRentalLoss(rental: Cents, before: Cents, repayment = ZERO, payments = ZERO, claimNote = ''): void {
  if (rental < ZERO && BigInt(before) < BigInt(repayment) + BigInt(payments)) {
    throw new UnsupportedError({
      code: 'RENTAL_LOSS_CARRY', field: 'rentalIncome', cra: 'T1 lines 15000, 23600 and 25000; Form T1A Part 2',
      message: 'Your rental loss leaves total income below zero or may create a non-capital loss to carry to another year. BrightTax cannot calculate this. Check Form T1A.' + claimNote,
    });
  }
}
