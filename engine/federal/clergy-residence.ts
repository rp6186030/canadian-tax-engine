// T1223 E (25), page 2. Checked 2026-12-25, docs/clergy-residence-2025.md.
import type { AddedLine } from '../added-lines';
import type { Draft } from '../draft';
import type { ClergyClaim } from '../input/sections/clergyResidence';
import type { SupportedTaxInput } from '../input/types';
import { add, cents, maxCents, minCents, multiplyDivide, subtract, ZERO } from '../money';
import type { RateFile } from '../rate-file';
import { UnsupportedError } from '../unsupported-error';
import { federalRates, show, worksheet } from './worksheet';

const entry = (key: string) => ({ input: 'clergyResidence.' + key });
const home = (key: string) => entry('ownedOrRented.' + key);
const confirmed = [entry('statusConfirmed'), entry('functionConfirmed'), entry('amountsConfirmed')];

function factor(file: RateFile, rateId: string) {
  const item = file.values[rateId];
  if (item?.kind !== 'multiplier' || item.multiplier.denominator !== 1) throw new Error(rateId + ' must be a whole multiplier.');
  return { rateId, jurisdiction: 'federal' as const, value: item.multiplier.numerator };
}

// T1-M needs the same result before the return reaches 23100.
export function clergyForm(claim: ClergyClaim, input: SupportedTaxInput, draft: Draft, file: RateFile) {
  const { providedBenefit, ownedOrRented: b } = claim;
  const form = worksheet(draft.taxYear, 'T1223', undefined, draft.lines);
  const a = providedBenefit ? form.money('A', '(A)', providedBenefit,
    'Employer-provided home and eligible utilities included in T4 box 30',
    [entry('providedBenefit'), entry('clergyBox30'), ...confirmed]) : null;
  if (!b) {
    if (!a) throw new Error('T1223 needs a provided home or an owned or rented home.');
    return a;
  }
  const pay = input.t4Slips.map((_, i) => ({ input: `t4Slips[${i}].box14` }));
  form.count('monthsOccupied', 'How many months did you ordinarily occupy this residence during the year?',
    b.monthsOccupied, 'Months ordinarily occupied, separate from months in qualifying employment', [home('monthsOccupied')]);
  const one = form.money('1', 'Income from qualifying employment from all eligible employers (see note 1)',
    b.qualifyingIncome, 'Qualifying T4 pay including taxable benefits and allowances once, excluding wage-loss and CPP or QPP disability payments',
    [home('qualifyingIncome'), ...confirmed, home('costsConfirmed'), ...pay,
      ...(input.wageLossReplacement ? [{ input: 'wageLossReplacement.payments' }] : [])]);
  const numerator = factor(file, 'clergyNumerator');
  const denominator = factor(file, 'clergyDenominator');
  const fraction = `${numerator.value}/${denominator.value}`;
  const two = form.money('2', 'Amount from line 1 multiplied by ' + fraction,
    multiplyDivide(one.amount, numerator.value, denominator.value), `${show(one.amount)} × ${fraction}, rounded once to cents`, [one, numerator, denominator]);
  const answer = b.partMonths ? b.partMonthsCount : null;
  const months = b.qualifyingMonths + (answer ? b.partMonths : 0);
  const working = !b.partMonths ? 'Full months in all qualifying jobs, counting each month once'
    : answer === true ? 'Full months plus part months, as the CRA told you'
    : answer === false ? 'Full months without part months, as the CRA told you'
    : 'Full months only. Counting the part months would give the same amount on ' + (a ? 'line 23100' : 'line 10');
  const three = form.count('3', 'Number of months in qualifying employment', months, working,
    [home('qualifyingMonths'), home('partMonths'), ...(answer === null ? [] : [home('partMonthsCount')])]);
  const rates = federalRates(file, draft.taxYear);
  const monthly = rates.amount('clergyMonthly');
  const maximum = rates.amount('clergyMaximum');
  const limit = (months: number) => {
    const product = BigInt(months) * BigInt(monthly.amount);
    return product > BigInt(maximum.amount) ? maximum.amount : cents(Number(product));
  };
  const four = form.money('4', `Line 3 multiplied by ${show(monthly.amount).replace(/\.00$/, '')} (maximum ${show(maximum.amount).replace(/\.00$/, '')})`,
    limit(months), `${months} × ${show(monthly.amount)}, maximum ${show(maximum.amount)}`, [three, monthly, maximum]);
  const five = form.money('5', 'Enter whichever is more: line 2 or line 4.', maxCents(two.amount, four.amount),
    `Greater of ${show(two.amount)} and ${show(four.amount)}`, [two, four]);
  const six = form.money('6', 'Actual rent and eligible utilities paid or, if residence is owned, fair rental value including eligible utilities for the total period in the year that the residence was owned or rented and you were in qualifying employment (see note 2 and note 3)',
    b.rentOrValue, 'Rent or fair rental value with eligible utilities for the qualifying period', [home('rentOrValue'), home('costsConfirmed')]);
  const seven = form.money('7', 'All amounts claimed by you, or any person, for the accommodation (see note 4)',
    b.otherClaims, 'Other deductions for the same home and period, including any prior claim by a partner', [home('otherClaims'), home('costsConfirmed')]);
  const eight = form.money('8', 'Line 6 minus line 7', subtract(six.amount, seven.amount),
    `${show(six.amount)} minus ${show(seven.amount)}`, [six, seven]);
  const nine = form.money('9', 'Enter whichever is less: Line 5 or line 8.', minCents(five.amount, eight.amount),
    `Lesser of ${show(five.amount)} and ${show(eight.amount)}`, [five, eight]);
  const ten = form.money('10', 'Enter whichever is less: Line 1 or line 9. Enter this amount on line 23100 of your return.',
    minCents(one.amount, nine.amount), `Lesser of ${show(one.amount)} and ${show(nine.amount)}`, [one, nine]);
  // Counting more months can only increase line 10. Once (C) reaches line 1, that increase has no effect.
  const room = subtract(one.amount, providedBenefit);
  if (b.partMonths && answer === null && ten.amount < room &&
      minCents(eight.amount, maxCents(two.amount, limit(months + b.partMonths))) > ten.amount) {
    throw new UnsupportedError({ code: 'CLERGY_PART_MONTHS', field: home('partMonthsCount').input, cra: 'Form T1223 line 3',
      message: 'Counting your part months changes the deduction on line 10, and Form T1223 does not say how to count them. Ask the CRA, then answer the question about part months.' });
  }
  if (!a) return ten;
  // Apply the income limit before narrowing the combined amount to safe cents.
  return form.money('C', '(C)', add(a.amount, minCents(ten.amount, room)),
    `${show(a.amount)} plus ${show(ten.amount)}, limited to qualifying income of ${show(one.amount)}`, [a, ten, one]);
}

export const clergyDeduction: AddedLine = (input, files) => draft => {
  const claim = input.clergyResidence;
  if (!claim) return null;
  const last = !claim.ownedOrRented ? 'A' : claim.providedBenefit ? 'C' : '10';
  const amount = input.movingExpenses ? draft.get('T1223', last) : clergyForm(claim, input, draft, files.federal);
  // T4044 limits a home office to the related job. T777 line 52 does not settle the order for the same job.
  if (!claim.homeOfficeOtherJob && input.employmentExpenses?.homeOffice && draft.get('T777', '54').amount > ZERO &&
      subtract(draft.get('T777', '53').amount, draft.get('T777', '54').amount) < amount.amount) {
    throw new UnsupportedError({ code: 'CLERGY_HOME_OFFICE', field: 'employmentExpenses.homeOffice', cra: 'T777 lines 51 to 54 and T1223 line 7',
      message: 'The clergy deduction could change the home office limit, and the CRA forms do not say which comes first. If your home office serves only a job outside this clergy claim, answer yes to that question. Otherwise check with the CRA. To continue without the home office, remove it. If you included it on Form T1223 line 7, take it off there too.' });
  }
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('23100',
    'Clergy residence deduction (complete Form T1223)', amount.amount, 'Form T1223, ' + (last === '10' ? 'line 10' : `(${last})`), [amount]);
};
