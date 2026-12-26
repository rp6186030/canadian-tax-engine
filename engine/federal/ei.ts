// Form T2204 (T2204 E (25)): EI overpayment and the credit for EI premiums, residents of
// other than Quebec without a Schedule 13 agreement.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf
import { hasEmployment, netSources, type PensionableNet } from './employment';
import type { InputCheck } from '../input/types';
import { add, floorAtZero, maxCents, minCents, subtract, ZERO } from '../money';
import { applyRate } from '../rate';
import type { RateFile } from '../rate-file';
import type { ResultLine } from '../result';
import { federalRates, inputForContributions, show, worksheet, type LineAmount } from './worksheet';

export type EiResult = {
  readonly lines: readonly ResultLine[];
  readonly premiumCredit: LineAmount | null; // T1 line 31200 and SK428 line 58300
  // T1 line 45000. Null when line 15 is $1 or less, because the form then enters nothing.
  readonly overpayment: LineAmount | null;
};

export function calculateEi(check: InputCheck, rateFile: RateFile, net?: PensionableNet): EiResult {
  const input = inputForContributions(check);
  const rates = federalRates(rateFile, input.taxYear);
  if (!hasEmployment(input)) return { lines: [], premiumCredit: null, overpayment: null };
  const form = worksheet(input.taxYear, 'T2204');
  const slips = input.t4Slips;

  const threshold = rates.amount('eiInsurableEarningsThreshold');
  const insurable = add(...slips.map(slip => slip.box24 ?? slip.box14));
  const tooLow = insurable < threshold.amount && (net?.amount ?? ZERO) <= ZERO; // footnote (1)
  const l1 = form.money('1', 'Total EI insurable earnings', tooLow ? ZERO : insurable,
    `Sum of slips: ${slips.map(slip => show(slip.box24 ?? slip.box14) + (slip.box24 === null ? ' (box 24 blank, box 14 used)' : '')).join(' + ')}${tooLow ? `. Less than ${show(threshold.amount)}, so zero (footnote 1)` : ''}`,
    [...slips.map((slip, index) => ({ input: `t4Slips[${index}].${slip.box24 === null ? 'box14' : 'box24'}` })), threshold, ...(net ? netSources(net) : [])]);
  const none = 'No agreement for EI special benefits under Schedule 13';
  const l2 = form.money('2', 'Self-employment and other earnings eligible for EI special benefits', ZERO, none, [{ input: 'questions.selfEmployment' }]);
  const maxEarnings = rates.amount('eiMaxInsurableEarnings');
  const l3 = form.money('3', 'Line 1 plus line 2', minCents(add(l1.amount, l2.amount), maxEarnings.amount),
    `${show(l1.amount)} plus ${show(l2.amount)}, maximum ${show(maxEarnings.amount)}`, [l1, l2, maxEarnings]);
  // Box 55 is refused as Quebec employment, so only box 18 is left.
  const l4 = form.money('4', 'Total premiums deducted', add(...slips.map(slip => slip.box18)),
    `Sum of slips: ${slips.map(slip => show(slip.box18)).join(' + ')}`,
    slips.map((_slip, index) => ({ input: `t4Slips[${index}].box18` })));
  const l5 = form.money('5', 'Total premiums payable from Schedule 13', ZERO, none, [{ input: 'questions.selfEmployment' }]);
  const l6 = form.money('6', 'Line 4 plus line 5', add(l4.amount, l5.amount), `${show(l4.amount)} plus ${show(l5.amount)}`, [l4, l5]);
  const l7 = form.money('7', `Line 3 minus ${show(threshold.amount)}`, floorAtZero(subtract(l3.amount, threshold.amount)),
    `${show(l3.amount)} minus ${show(threshold.amount)}, not below zero`, [l3, threshold]);
  const l8 = form.money('8', 'Line 6 minus line 7', floorAtZero(subtract(l6.amount, l7.amount)),
    `${show(l6.amount)} minus ${show(l7.amount)}, not below zero`, [l6, l7]);

  const l9 = form.money('9', 'Total premiums deducted from line 4', l4.amount, 'Line 4', [l4]);
  const rate = rates.rate('eiRate');
  const maxPremium = rates.amount('eiMaxPremium');
  const l10 = form.money('10', 'Required premiums, residents of other than Quebec',
    minCents(applyRate(l1.amount, rate.rate), maxPremium.amount),
    `${show(l1.amount)} times ${rate.rate.text}, maximum ${show(maxPremium.amount)}`, [l1, rate, maxPremium]);
  const l12 = form.money('12', 'Required premiums that apply', l10.amount, 'Line 10', [l10]);
  const l13 = form.money('13', 'Line 9 minus line 12', floorAtZero(subtract(l9.amount, l12.amount)),
    `${show(l9.amount)} minus ${show(l12.amount)}, not below zero`, [l9, l12]);
  const l14 = form.money('14', 'Greater of line 8 and line 13', maxCents(l8.amount, l13.amount),
    `Greater of ${show(l8.amount)} and ${show(l13.amount)}`, [l8, l13]);
  const minimum = rates.amount('eiOverpaymentThreshold');
  const l15amount = minCents(l9.amount, l14.amount);
  const claimable = l15amount > minimum.amount;
  const l15 = form.money('15', 'Employment insurance overpayment', l15amount,
    `Lesser of ${show(l9.amount)} and ${show(l14.amount)}. ${claimable ? 'More' : 'Not more'} than ${show(minimum.amount)}, so ${claimable ? 'entered' : 'not entered'} on T1 line 45000`,
    [l9, l14, minimum]);
  const l16 = form.money('16', 'Non-refundable tax credit for EI premiums through employment',
    minCents(l7.amount, l9.amount, l12.amount),
    `Least of ${show(l7.amount)}, ${show(l9.amount)} and ${show(l12.amount)}`, [l7, l9, l12]);
  return { lines: form.lines, premiumCredit: l16, overpayment: claimable ? l15 : null };
}
