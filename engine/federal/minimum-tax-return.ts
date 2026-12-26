// T691 E (25), Parts 2 and 8 and T1 page 7. Checked 2026-12-25.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf
import type { AddedLine } from '../added-lines';
import type { Draft } from '../draft';
import { EntryError } from '../entry-error';
import type { SupportedTaxInput, Warning } from '../input/types';
import { add, floorAtZero, minCents, subtract, ZERO, type Cents } from '../money';
import type { RateFile } from '../rate-file';
import { UnsupportedError } from '../unsupported-error';
import { hasEmployment } from './employment';
import { foreignTotals } from './foreign-income';
import { partnershipAdjustments } from './partnership-minimum-tax';
import { checkMinimumTax } from './minimum-tax';
import { copy, line, minimumAmount, minus, part, plus } from './minimum-tax-lines';
import { additionalTax } from './minimum-tax-payable';
import { otherPersonSplitIncomeReason } from './other-person-split-income';
import { rentalGain, rentalPrices } from './rental-sale';
import { show, worksheet, type LineAmount } from './worksheet';

const field = 'minimumTaxCarryover';
const claim = field + '.claimed';

function part8(draft: Draft, input: SupportedTaxInput, before: LineAmount, minimum: LineAmount,
  credits: LineAmount | null, extra: LineAmount | null) {
  const s = part(draft, 8);
  const balance = input.minimumTaxCarryover;
  const available = s.money('1', 'Minimum tax carryover from previous years (2018 to 2024)', balance?.available ?? ZERO,
    balance ? 'Unused balance from the latest assessment or reassessment' : 'No earlier balance',
    balance ? [{ input: field + '.available' }, { input: field + '.meetsConditions' }] : [{ input: field }]);
  const two = copy(s, 2, 'Tax payable before minimum tax carryover from line 5 of Part 2', before);
  const four = plus(s, 4, 'Line 2 plus line 3', two);
  const seven = credits && copy(s, 7, 'Amount from line 41600 of your return', credits);
  const eight = plus(s, 8, 'Add lines 5 to 7', seven);
  if (BigInt(four.amount) - BigInt(eight.amount) < -BigInt(Number.MAX_SAFE_INTEGER)) throw new EntryError('input',
    'Your credits make the minimum tax calculation too large. Check your entries.');
  const nine = minus(s, 9, 'Line 4 minus line 8', four, eight, false);
  const ten = copy(s, 10, 'Minimum amount from line 103 of Part 1', minimum);
  const limit = s.money('11', 'Maximum carryover that can be applied in 2025: line 9 minus line 10 (if negative, enter "0")',
    nine.amount > ten.amount ? subtract(nine.amount, ten.amount) : ZERO,
    `${show(nine.amount)} minus ${show(ten.amount)}, not below zero`, [nine, ten]);
  const maximum = minCents(limit.amount, available.amount);
  if (balance && balance.claimed > maximum) throw new EntryError(claim,
    `You can claim up to ${show(maximum)} on line 40427. Check Part 8, lines 1 and 11 of Form T691.`);
  const used = s.money('12', 'Minimum tax carryover applied in 2025', balance?.claimed ?? ZERO,
    balance ? 'Your choice, limited to the lesser of lines 1 and 11' : 'No earlier balance to claim',
    [available, limit, ...(balance ? [{ input: claim }] : [])]);
  const rest = minus(s, 13, 'Balance of minimum tax carryover available for later years, if any: line 1 minus line 12', available, used, false);
  const added = extra && copy(s, 14, 'Additional 2025 taxes for carryover to later years from line 14 of Part 7', extra);
  if (BigInt(rest.amount) + BigInt(extra?.amount ?? ZERO) > BigInt(Number.MAX_SAFE_INTEGER)) throw new EntryError(field + '.available',
    'The earlier balance and new minimum tax carryover are too large together. Check your entries.');
  const total = plus(s, 15, 'Line 13 plus line 14', rest, added);
  const expired = s.money('16', 'Unapplied 2018 minimum tax carryover', floorAtZero(subtract(balance?.from2018 ?? ZERO, used.amount)),
    balance ? '2018 balance minus line 12, not below zero. BrightTax uses 2018 first by choice' : 'No 2018 balance',
    balance ? [{ input: field + '.from2018' }, used] : [available]);
  minus(s, 17, 'Total minimum tax carryover available for 2026: line 15 minus line 16', total, expired, false);
  return used;
}

// A positive Part 8 line 11 proves there is no AMT even before T2209:
// Part 4 line 11 is at least the ordinary foreign credit. If there is no room,
// wait for T2209 before distinguishing a claim over the limit from AMT owed.
function calculate(draft: Draft, input: SupportedTaxInput, file: RateFile, credits: LineAmount | null, early: boolean) {
  const balance = input.minimumTaxCarryover;
  const rental = input.rentalIncome;
  const partners = partnershipAdjustments(input.t5013Slips, !!rental || input.farmLandSales.some(s => s.use === 'rental'),
    rentalGain(rentalPrices(rental?.cca, file), input.farmLandSales));
  const foreign = foreignTotals(input);
  const check = (adjustment: Cents) => checkMinimumTax(draft, file, hasEmployment(input),
    foreign.income, foreign.nonTaxableGains, adjustment, partners.gain, rental ? rental.minimumTaxCarryingCharges : ZERO, partners);
  const result = check(ZERO);
  if (early && result.owed) return null;
  const loss = input.nonCapitalLosses;
  const farm = input.restrictedFarmLosses;
  const ordinary = loss?.rentalOrResource === false ? ZERO : loss?.claimed ?? ZERO;
  const restricted = farm?.rentalOrResource === false ? ZERO : farm?.claimed ?? ZERO;
  const adjustment = add(ordinary, restricted);
  const possible = result.owed || (adjustment && check(adjustment).owed);
  if (!possible && (!balance || (!balance.claimed && partners.missing.length))) return null;
  const missing = partners.missing[0];
  if (missing) throw new UnsupportedError({
    field: missing.field, code: 'T5013_MINIMUM_TAX', cra: 'Form T691 Part 1, notes 1 to 6 and 11',
    message: 'Ask the issuer to confirm T5013 box ' + missing.box + ' before completing Form T691. This can affect minimum tax or a claim for earlier years.',
  });
  const split = otherPersonSplitIncomeReason(input, draft, 'beforeMinimumTax');
  if (split) throw new UnsupportedError(split);
  if (rental && rental.minimumTaxCarryingCharges == null) throw new UnsupportedError({
    code: 'RENTAL_MINIMUM_TAX', field: 'rentalIncome.minimumTaxCarryingCharges', cra: 'Form T691 Part 1, lines 5 to 7',
    message: 'Enter your share of rental carrying charges for Form T691. '
      + (draft.get('T1', '12600').amount > ZERO
        ? 'Your rentals made a profit overall. This breakdown changes only lines 5 and 6 on Form T691. Your tax stays the same. ' : '')
      + 'Include the qualifying interest and financing costs you deducted this year, such as the deductible part of a mortgage processing fee. Leave out routine bank account fees and depreciation. Enter 0.00 if none apply. If unsure, check with the CRA.',
  });
  if (adjustment) throw new UnsupportedError({
    field: (restricted ? 'restrictedFarmLosses' : 'nonCapitalLosses') + '.rentalOrResource',
    code: 'NON_CAPITAL_LOSS_MINIMUM_TAX', cra: 'Form T691 row 41; T1 line 41700',
    message: 'Check whether any losses you claimed on line 25200 came from rental or leasing property, certified films, resource expenditures or depletion allowances. Answer no for each claim where none did. If unsure, check Form T691 or leave out the affected claim.',
  });
  if (input.t4Slips.some(s => s.box77)) throw new UnsupportedError({
    field: 't4Slips', code: 'MINIMUM_TAX_REPAYMENT', cra: 'Form T691 Part 1, lines 69 to 77',
    message: 'Ask the CRA whether to include the workers’ compensation repayment in T4 box 77 on line 72 of Form T691. BrightTax cannot confirm the adjustment.',
  });
  if (balance?.claimed && result.owed) throw new UnsupportedError({
    field: claim, code: 'MINIMUM_TAX_SAME_YEAR', cra: 'Form T691 Part 5 line 11 and Part 8 line 11',
    message: 'You owe minimum tax for 2025. Enter 0.00 for the earlier minimum tax you want to use this year.',
  });

  const minimum = minimumAmount(draft, input, file, result, partners);
  const s = part(draft, 2);
  const one = copy(s, 1, 'Enter the amount from line 40400 of your return', draft.get('T1', '40400'));
  const two = copy(s, 2, 'Total non-refundable tax credits (line 35000 of your return)', draft.get('T1', '35000'));
  const dividend = draft.find('T1', '40425');
  const three = dividend && copy(s, 3, 'Dividend tax credit (line 40425 of your return)', dividend);
  const four = plus(s, 4, 'Line 2 plus line 3', two, three);
  const before = minus(s, 5, 'Tax payable before minimum tax carryover', one, four, false);
  const used = !result.owed && part8(draft, input, before, minimum, credits, null);
  const six = used ? copy(s, 6, 'Minimum tax carryover applied in 2025 from line 12 of Part 8', used) : null;
  minus(s, 7, 'Basic federal tax', before, six, false);
  if (used) return used;
  const extra = additionalTax(draft, file, result, credits, input.t5013Slips.some(s => s.foreign.some(f => f.box171)));
  part8(draft, input, before, minimum, credits, extra);
  return line(draft, 6, 14);
}

export const carryover40427: AddedLine = (input, files) => draft => {
  if (!input.minimumTaxCarryover?.claimed) return null;
  const credits = draft.lines.some(({ ref }) => ref.form === 'T1' && ref.line === '41600') ? draft.get('T1', '41600') : null;
  const used = calculate(draft, input, files.federal, credits, true);
  return used && worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('40427', 'Minimum tax carryover (complete Form T691)',
    used.amount, 'Form T691 Part 8 line 12', [used]);
};

export function minimum41700(draft: Draft, input: SupportedTaxInput, file: RateFile, credits: LineAmount | null) {
  if (draft.find('T1', '40427')) return null;
  const row = calculate(draft, input, file, credits, false);
  return row?.ref.part === 'Part 6' ? row : null;
}

export function minimumTaxNotes(draft: Draft, file: RateFile, input: SupportedTaxInput): Warning[] {
  if (!draft.lines.some(l => l.ref.form === 'T691')) {
    // An unclaimed balance can be left unused when the upper bound rules out tax.
    return input.minimumTaxCarryover ? [{
      code: 'T5013_UNUSED_CARRYOVER', field: claim,
      message: 'You may be able to use some of your earlier minimum tax balance. Confirm the T5013 details with the issuer before claiming it on Form T691.',
    }] : [];
  }
  const years = file.values['minimumTaxCarryforwardYears'];
  if (years?.kind !== 'multiplier') throw new Error('Missing minimum tax carry-forward period');
  const amount = (n: number) => line(draft, 8, n).amount;
  const messages = [
    'Keep Form T691 and attach a copy if you file on paper.',
    `Your minimum tax balance for 2026 is ${show(amount(17))}. You may recover minimum tax when regular tax is higher. Each amount lasts ${years.multiplier.text} years after the year you paid it. Keep track of each year separately.`,
  ];
  if (draft.lines.some(l => l.ref.form === 'T691' && l.ref.part === 'Part 7') && amount(14)) messages.push(`You can use the 2025 amount from 2026 through ${draft.taxYear + Number(years.multiplier.text)}.`);
  if (amount(16)) messages.push('Any unused 2018 amount expires after 2025.');
  if (minCents(amount(1), amount(11)) > amount(12)) messages.push(`You could claim up to ${show(minCents(amount(1), amount(11)))} this year. Compare the tax saved before you file.`);
  if (amount(12) && draft.find('T1', '40500')) messages.push('Using a carryover can reduce your foreign tax credit. Compare a smaller claim before you file.');
  return [{ field, code: 'MINIMUM_TAX_CARRYOVER', message: messages.join(' ') }];
}
