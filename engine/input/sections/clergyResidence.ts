// T1223 E (25), Parts B and C. See docs/clergy-residence-2025.md.
import federal from '../../../data/2025/federal.json';
import { ZERO, type Cents } from '../../money';
import type { Reader } from '../reader';
import { reasonAt, type Section } from '../section';
import type { TaxInput, UnsupportedReason } from '../types';

export const CLERGY_QUESTIONS = {
  statusConfirmed: [
    'Did each employer for this claim complete and sign a separate Part B of Form T1223 and tick at least one box below in question 1? Answer no if unsure.',
    '- You were a member of the clergy.',
    '- You were a regular minister of a religious denomination.',
    '- You were a member of a religious order.',
    'Check that each employer completed the questions that apply and included the required documents.',
  ],
  functionConfirmed: [
    'Did each of those employers tick at least one of these in question 3? Answer no if unsure.',
    '- You were in charge of a diocese, parish or congregation.',
    '- You ministered to a diocese, parish or congregation.',
    '- You worked exclusively in full-time administration by appointment of a religious order or religious denomination.',
  ],
  amountsConfirmed: [
    'Can you confirm each point that applies to your pay and housing? Answer no if unsure.',
    '- I combined all qualifying jobs on one Form T1223 calculation.',
    '- I entered all clergy housing and eligible utilities shown in both box 30 and box 14 of my T4 slips. I left out unrelated board and lodging.',
    '- I included only electricity, heating, water and sewer as utilities.',
    '- For a home my employer provided that I did not own or rent, I entered its share of that total, including any eligible utility allowance.',
    '- For a home I owned or rented, I used section (B), even if I received a housing or utility allowance.',
    '- If I used both sections, they cover different periods with no overlap.',
    '- All my pay from qualifying jobs is on my T4 slips. Pay from other jobs does not matter here.',
    'Enter zero for an amount you did not receive. Do not enter box 30 again as tips or occasional earnings.',
    'A deduction for a vow of perpetual poverty belongs under other deductions on line 25600.',
  ],
  costsConfirmed: [
    'Can you confirm each point that applies to your owned or rented home? Answer no if unsure.',
    '- I entered all box 14 pay from qualifying jobs, including taxable benefits and allowances once. I left out other jobs, wage-loss payments and CPP or QPP disability benefits.',
    '- This was my main home. I entered the months I normally lived there separately from my months in qualifying work.',
    '- I counted each calendar month of qualifying work once across all jobs. I entered full months and part months separately.',
    '- A part month is one where I held qualifying jobs for only part of the month. I entered zero if there were none.',
    '- For line 6 I counted only time I lived there and was in qualifying work.',
    '- For a rental I used actual rent and eligible utilities paid.',
    '- If I or my spouse or common-law partner owned the home, I entered what it would rent for unfurnished, including eligible utilities.',
    '- I counted only electricity, heating, water and sewer as utilities. I counted each cost once.',
    '- If my spouse or common-law partner is also a clergy member, I entered the full rent or rental value on line 6. My partner should do the same if claiming.',
    '- On line 7 I included all other job or business deductions anyone claimed for this home for the same period. I entered zero for none.',
    '- This includes home office amounts actually deducted on T777, T2125 or T2042. I left out costs carried to another year and my own clergy deduction.',
    '- If we both claim clergy deductions, the person with the higher salary goes first. Answer no if the order is unsettled.',
    '- If I claim second, I included my partner’s clergy deduction for this home and period on line 7. If I claim first, I left theirs out.',
  ],
  newWorkplaceDeduction: [
    'How much of line 23100 relates to your new workplace?',
    'Answer only for a moving claim when some but not all T4 pay came from the new workplace.',
    'Include T4 clergy pay on line 10400 in workplace pay. Enter zero for an unrelated claim. If unsure, leave the share blank and check with the CRA.',
  ],
};

type Home = {
  qualifyingIncome: Cents; monthsOccupied: number; qualifyingMonths: number; partMonths: number;
  rentOrValue: Cents; otherClaims: Cents; costsConfirmed: boolean;
};
export type ClergyClaim = {
  statusConfirmed: boolean; functionConfirmed: boolean; amountsConfirmed: boolean;
  clergyBox30: Cents; providedBenefit: Cents; ownedOrRented: Home | null; newWorkplaceDeduction: Cents | null;
};

const months = Number(federal.values.clergyYearMonths.multiplier);
function readHome(reader: Reader, raw: unknown, path: string, otherYear: boolean): Home | null | undefined {
  if (raw === null) return null;
  const obj = reader.object(raw, path, ['qualifyingIncome', 'monthsOccupied', 'qualifyingMonths', 'partMonths', 'rentOrValue', 'otherClaims', 'costsConfirmed']);
  if (!obj) return undefined;
  const count = (key: string) => reader.integer(obj, key, 0, otherYear ? Number.MAX_SAFE_INTEGER : months,
    `Enter a whole number of months from 0 to ${months}.`, path) ?? 0;
  const home = {
    monthsOccupied: count('monthsOccupied'), qualifyingMonths: count('qualifyingMonths'), partMonths: count('partMonths'),
    qualifyingIncome: reader.requiredMoney(obj, 'qualifyingIncome', path) ?? ZERO,
    rentOrValue: reader.requiredMoney(obj, 'rentOrValue', path) ?? ZERO,
    otherClaims: reader.requiredMoney(obj, 'otherClaims', path) ?? ZERO,
    costsConfirmed: reader.boolean(obj, 'costsConfirmed', path) ?? false,
  };
  if (!otherYear && home.qualifyingMonths + home.partMonths > months) reader.fail(path + '.partMonths',
    `Full and part months together cannot exceed ${months}. Count each calendar month once.`);
  return home;
}

export const clergyResidence: Section<ClergyClaim | null> = {
  none: null,
  read(reader, raw, path, otherYear) {
    if (raw === null) return null;
    const obj = reader.object(raw, path, ['statusConfirmed', 'functionConfirmed', 'amountsConfirmed', 'clergyBox30', 'providedBenefit', 'ownedOrRented', 'newWorkplaceDeduction']);
    if (!obj) return undefined;
    const statusConfirmed = reader.boolean(obj, 'statusConfirmed', path);
    const functionConfirmed = reader.boolean(obj, 'functionConfirmed', path);
    const amountsConfirmed = reader.boolean(obj, 'amountsConfirmed', path);
    const clergyBox30 = reader.requiredMoney(obj, 'clergyBox30', path);
    const providedBenefit = reader.requiredMoney(obj, 'providedBenefit', path);
    const newWorkplaceDeduction = reader.optionalMoney(obj, 'newWorkplaceDeduction', path);
    const ownedOrRented = readHome(reader, reader.get(obj, 'ownedOrRented'), path + '.ownedOrRented', otherYear);
    if (statusConfirmed === undefined || functionConfirmed === undefined || amountsConfirmed === undefined ||
        clergyBox30 === undefined || providedBenefit === undefined || ownedOrRented === undefined || newWorkplaceDeduction === undefined) return undefined;
    if (!providedBenefit && !clergyBox30 && !ownedOrRented?.rentOrValue && !ownedOrRented?.otherClaims &&
        !ownedOrRented?.qualifyingIncome && !newWorkplaceDeduction) return null;
    return { statusConfirmed, functionConfirmed, amountsConfirmed, clergyBox30, providedBenefit, ownedOrRented, newWorkplaceDeduction };
  },
  reasons(claim, path) {
    if (!claim) return [];
    const reasons: UnsupportedReason[] = [];
    const stop = (key: string, code: string, message: string) => reasons.push(reasonAt(path + '.' + key,
      { code, message, cra: 'Form T1223' }));
    if (!claim.statusConfirmed) stop('statusConfirmed', 'CLERGY_STATUS', 'Check your status in question 1 and the signed Part B with each employer.');
    if (!claim.functionConfirmed) stop('functionConfirmed', 'CLERGY_FUNCTION', 'Check your duties in question 3 of Part B with each employer.');
    if (!claim.amountsConfirmed) stop('amountsConfirmed', 'CLERGY_AMOUNTS', 'Check your qualifying T4 pay and housing amounts. BrightTax cannot cover overlapping housing periods or qualifying pay outside a T4.');
    const home = claim.ownedOrRented;
    if (home && !home.costsConfirmed) stop('ownedOrRented.costsConfirmed', 'CLERGY_COSTS', 'Check the months, pay, housing costs and other claims for the same period. If you cannot tell who should claim first, ask the CRA.');
    if (home && home.otherClaims > home.rentOrValue) stop('ownedOrRented.otherClaims', 'CLERGY_NO_REMAINDER',
      'Other claims exceed the housing amount on line 6. Nothing is left for this home. Remove this claim.');
    return reasons;
  },
  warnings: (claim, field) => claim ? [{ field, code: 'CLERGY_RECORDS',
    message: 'Keep Form T1223 with a signed Part B from each employer. Check that you included every qualifying job and all eligible utilities. Missing amounts could reduce your deduction.' }] : [],
  feeds: () => [],
};

export function checkClergy(reader: Reader, input: TaxInput) {
  const claim = input.clergyResidence;
  if (!claim || input.taxYear !== 2025) return;
  const { providedBenefit, clergyBox30, ownedOrRented: home } = claim;
  const pay = input.t4Slips.reduce((n, s) => n + BigInt(s.box14), 0n) - BigInt(input.wageLossReplacement?.payments ?? ZERO);
  const housing = input.t4Slips.reduce((n, s) => n + BigInt(Math.min(s.box14, s.box30)), 0n);
  if (BigInt(clergyBox30) > housing || BigInt(clergyBox30) > pay) reader.fail('clergyResidence.clergyBox30',
    'Check the clergy amounts in boxes 30 and 14 of the same T4 slips. Put overflow codes on the main slip. Leave out wage-loss payments.');
  if (providedBenefit > clergyBox30) reader.fail('clergyResidence.providedBenefit', 'The employer-provided benefit cannot exceed the clergy part of box 30.');
  if (!home && (!providedBenefit || providedBenefit < clergyBox30)) reader.fail('clergyResidence.ownedOrRented',
    'Complete section (B) for a home you owned or rented. Otherwise enter only the benefit for a home your employer provided.');
  if (home && (home.qualifyingIncome < clergyBox30 || BigInt(home.qualifyingIncome) > pay)) reader.fail('clergyResidence.ownedOrRented.qualifyingIncome',
    'Include the clergy part of box 30 once. Qualifying pay cannot exceed total box 14 pay less wage-loss payments.');
  if (home && !home.qualifyingMonths && !home.partMonths && (home.qualifyingIncome || home.rentOrValue)) reader.fail('clergyResidence.ownedOrRented.qualifyingMonths',
    'Enter the full or part months you worked in qualifying employment.');
  if (claim.newWorkplaceDeduction && !input.movingExpenses) reader.fail('clergyResidence.newWorkplaceDeduction',
    'Enter a workplace share only with moving expenses.');
}
