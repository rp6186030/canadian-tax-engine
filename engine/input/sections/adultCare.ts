// Schedule 5 pp. 1–5, 5000-D1 p. 6 and 5008-PC. See docs/adult-dependants-2025.md.
import federal from '../../../data/2025/federal.json';
import sk from '../../../data/2025/saskatchewan.json';
import { formatDollars, parseDollars, subtract, type Cents } from '../../money';
import type { Obj, Reader } from '../reader';
import { reasonAt } from '../section';
import type { Warning } from '../types';
import { seniorBirthYear } from './seniors';
import type { ChildTransfer } from './childDisability';

const dollars = (value: string) => formatDollars(parseDollars(value)).replace(/\.00$/, '');
const noReturn = '- If they had no taxable income, you can enter 0.00 and skip the rest of this question. Otherwise use what the row would show if they filed.';
const abroad = '- The amount may be lower if they moved to or left Canada in 2025. If unsure, check with the CRA before continuing.';

export const ADULT_CARE_QUESTIONS = {
  care: [
    'Are you claiming a caregiver amount, an infirm dependant amount or a disability transfer for this person?',
    '- Use this section if they were born in 2007 or earlier. If they died in 2025, they must have turned 18 first. Leave it blank if you have no claim.',
    '- If your dependent child turned 18 in 2025, keep them on the dependent children list too. Leave their child disability section blank. Enter these claims only here.',
    '- Check each choice separately. You may qualify for more than one amount. If unsure, check the conditions before continuing.',
  ].join('\n'),
  netIncome: 'What was their net income on line 23600 for all of 2025? Use what they would have reported if they did not file. Enter 0.00 for zero. If unsure, check with the CRA.',
  federalCaregiver: [
    'Do you want to claim the Canada caregiver amount on line 30450?',
    '- If you had no spouse or common-law partner and lived with this person, check line 30400 first. It may be the right line. BrightTax cannot work it out for an infirm adult yet.',
    `- Their net income must be below ${dollars(federal.values.adultCaregiverBase.amount)}. If unsure, answer no and check Schedule 5 before filing.`,
  ].join('\n'),
  saskatchewanAmount: [
    'Which Saskatchewan amount do you want to claim for this person?',
    '- Choose the infirm dependant amount on line 58200, the caregiver amount on line 58400 or neither.',
    `- Their net income must be below ${dollars(sk.values.infirmDependantBase.amount)} for line 58200 or below ${dollars(sk.values.caregiverBase.amount)} for line 58400.`,
    '- If you lived together, check line 58400. It may give you more. If unsure, choose neither and check the Saskatchewan guide before filing.',
  ].join('\n'),
  transfer: 'Do you want to claim their unused disability amount on lines 31800 and 58480? If no, skip the next three amounts. If unsure, check their 2025 return and CRA approval before continuing.',
  line98: [
    'What is the total on row 98 of their federal return?',
    noReturn,
    `- Include line 30000. For a full-year Canadian resident with net income of ${dollars(federal.values.federalBasicPersonalAmountThreshold.amount)} or less, this row is at least ${dollars(federal.values.federalBasicPersonalAmountMax.amount)}.`,
    abroad,
  ].join('\n'),
  saskatchewanRow35: [
    'What is the total on row 35 of their Form SK428?',
    noReturn,
    `- Include line 58040. For a full-year Canadian resident in Saskatchewan at year-end, this row is at least ${dollars(sk.values.basicPersonalAmount.amount)}.`,
    abroad,
  ].join('\n'),
  taxableIncome: 'What was their taxable income on line 26000 for 2025? Enter 0.00 for zero. If they did not file, use what they would have reported. If unsure, check with the CRA.',
  meetsConditions: [
    'Is every statement for your choices true? Skip groups you did not choose. Answer no if unsure or making no claim.',
    'For all your choices (“partner” means spouse or common-law partner)',
    '- This person was born in 2007 or earlier. If they died in 2025, they had turned 18. They are not your partner.',
    '- You listed them only once here. You left their child disability section blank if they are also on your dependent children list.',
    '- You are not claiming them as an eligible dependant on line 30400 or 58160.',
    '- Nobody else claims any part of the amounts you chose for this person. BrightTax cannot split them.',
    'For line 30450, 58200 or 58400',
    '- They are your or your partner’s child, grandchild, parent, grandparent, brother, sister, aunt, uncle, niece or nephew.',
    '- A parent includes someone who had custody and control of you when you were under 19 and on whom you depended completely.',
    '- A child includes someone in your custody and control who depends entirely on you for support, even if older than you.',
    '- If you had to pay child support for them, both statements below are true.',
    '  - You were separated from your partner for only part of 2025 because the relationship broke down.',
    '  - You did not deduct support paid to that partner on line 22000.',
    'For line 30450',
    '- They depended on you for a considerable time solely because of a mental or physical infirmity. A temporary illness or injury does not count. This applies even to an older parent.',
    '- They were a resident of Canada at some time in 2025. They were not just visiting you. They need not have lived with you. BrightTax requires this even for children and grandchildren.',
    '- Nobody, including you, can claim line 30300 or 30400 for them. Choosing to leave a claim out does not count.',
    '- If you or someone in your household claims line 30400 for someone else, your household cannot claim it again. Check whether anyone else can claim for this person.',
    '- Answer no if the dependant’s income is the only reason someone gets zero on line 30300 or 30400 for them. Check line 30425 with the CRA.',
    'For either Saskatchewan amount',
    '- Unless they are your or your partner’s child or grandchild, they were a resident of Canada at some time in 2025.',
    '- Nobody else claims line 58200 or 58400 for this person.',
    'For line 58200',
    '- They depended on you, alone or with others, because of an impairment in physical or mental functions.',
    'For line 58400',
    '- You kept a home, alone or with someone else. This person was 18 or older when they lived there with you in 2025. They were more than a visitor.',
    '- Nobody else claims line 58160 for them.',
    '- At least one of these applies.',
    '  - They depended on you because of an impairment in physical or mental functions.',
    `  - They are your or your partner’s parent or grandparent born in ${seniorBirthYear} or earlier. They do not need an impairment.`,
    'For the disability transfer on lines 31800 and 58480',
    '- A medical practitioner certified a severe and prolonged impairment in physical or mental functions on Form T2201. CRA approval covers 2025.',
    '- If they qualified in 2024 and still qualify, send a new form only if approval expired before 2025 or the CRA asks for one.',
    '- They were a Canadian resident at some time in 2025 and a Saskatchewan resident at year-end. BrightTax cannot estimate a transfer from someone who died in 2025.',
    '- Their income and other assistance did not cover their basic needs. They regularly relied on you for some or all of those needs, such as food, clothing or shelter.',
    '- At least one of these applies. Check Schedule 5 before answering.',
    '  - You could have claimed line 30400 for them if you had no partner and they had no income.',
    '  - They are one of the relatives listed under line 30450. You claimed line 30450 for them or could have claimed it if they had no income.',
    '- Nobody else claims line 30400 for them. If they have a partner, that partner claims no non-refundable credit for them except possibly medical expenses.',
    '- Nobody claims attendant care or care in a facility for them as a medical expense. BrightTax cannot check those special rules.',
    '- If you and others had to pay support for this child, everyone required to pay agrees you will claim the transfer.',
    '- If only you had to pay support for this child, both statements below are true.',
    '  - You were separated from your partner for only part of 2025 because the relationship broke down.',
    '  - You did not deduct support paid to that partner on line 22000.',
  ].join('\n'),
};

const choices = ['infirmDependant', 'caregiver', 'none'] as const;
type AdultTransfer = Omit<ChildTransfer, 'careExpenses'>;
export type AdultCare = {
  readonly netIncome: Cents;
  readonly federalCaregiver: boolean;
  readonly saskatchewanAmount: typeof choices[number];
  readonly transfer: AdultTransfer | null;
  readonly meetsConditions: boolean;
};

export function readAdultCare(reader: Reader, person: Obj, field: string, otherYear: boolean): AdultCare | null | undefined {
  if (!Object.hasOwn(person, 'care') || person.care === null) return null;
  const path = field + '.care';
  const obj = reader.object(person.care, path, ['netIncome', 'federalCaregiver', 'saskatchewanAmount', 'transfer', 'meetsConditions']);
  if (!obj) return undefined;
  const netIncome = reader.requiredMoney(obj, 'netIncome', path);
  const federalCaregiver = reader.boolean(obj, 'federalCaregiver', path);
  const saskatchewanAmount = reader.choice(obj, 'saskatchewanAmount', path, choices);
  const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
  const raw = reader.get(obj, 'transfer');
  let transfer: AdultTransfer | null = null;
  if (raw !== null) {
    const group = path + '.transfer';
    const amounts = reader.object(raw, group, ['line98', 'saskatchewanRow35', 'taxableIncome']);
    if (!amounts) return undefined;
    const line98 = reader.requiredMoney(amounts, 'line98', group);
    const saskatchewanRow35 = reader.requiredMoney(amounts, 'saskatchewanRow35', group);
    const taxableIncome = reader.requiredMoney(amounts, 'taxableIncome', group);
    if (line98 === undefined || saskatchewanRow35 === undefined || taxableIncome === undefined) return undefined;
    if (!otherYear && netIncome !== undefined && taxableIncome > netIncome) {
      return reader.fail(group + '.taxableIncome', 'Taxable income cannot exceed net income. Check the dependant’s lines 26000 and 23600.');
    }
    transfer = { line98, saskatchewanRow35, taxableIncome };
  }
  if (netIncome === undefined || federalCaregiver === undefined || saskatchewanAmount === undefined || meetsConditions === undefined) return undefined;
  return { netIncome, federalCaregiver, saskatchewanAmount, meetsConditions, transfer };
}

const federalLimit = parseDollars(federal.values.adultCaregiverBase.amount);
const infirmLimit = parseDollars(sk.values.infirmDependantBase.amount);
const caregiverLimit = parseDollars(sk.values.caregiverBase.amount);
const infirmPlateau = subtract(infirmLimit, parseDollars(sk.values.infirmDependantMaximum.amount));
const fedBase = parseDollars(federal.values.childDisabilityBase.amount);
const skBase = parseDollars(sk.values.childDisabilityBase.amount);

export function careReasons(care: AdultCare | null, path: string) {
  if (!care || care.meetsConditions) return [];
  const { netIncome, federalCaregiver, saskatchewanAmount, transfer } = care;
  // All-zero transfer entries give the full base on both worksheets. A null transfer gives neither.
  const claim = federalCaregiver && netIncome < federalLimit
    || saskatchewanAmount === 'infirmDependant' && netIncome < infirmLimit
    || saskatchewanAmount === 'caregiver' && netIncome < caregiverLimit
    || transfer && (subtract(transfer.taxableIncome, transfer.line98) < fedBase
      || subtract(transfer.taxableIncome, transfer.saskatchewanRow35) < skBase);
  if (!claim) return [];
  return [reasonAt(path + '.meetsConditions', {
    code: 'ADULT_CARE_CONDITIONS', cra: 'Schedule 5, 5000-D1 line 31800 and 5008-PC lines 58200, 58400 and 58480',
    message: (federalCaregiver && netIncome < federalLimit
      ? 'Check line 30400 first if you had no spouse or common-law partner and lived with the dependant. BrightTax cannot estimate that claim for an infirm adult. '
      : '') + 'Confirm the conditions for each adult claim. If you cannot confirm them, check with the CRA or leave the claim out.',
  })];
}

export function careWarnings(care: AdultCare | null, path: string) {
  const notes: Warning[] = [];
  if (!care) return notes;
  const { netIncome, federalCaregiver, saskatchewanAmount } = care;
  if (federalCaregiver && netIncome >= federalLimit) notes.push({
    field: path + '.federalCaregiver', code: 'ADULT_FEDERAL_ZERO',
    message: 'This person’s net income is too high for line 30450. Nothing is claimed for them on that line or counted on line 51120.',
  });
  if (saskatchewanAmount === 'infirmDependant' && netIncome >= infirmLimit
    || saskatchewanAmount === 'caregiver' && netIncome >= caregiverLimit) notes.push({
    field: path + '.saskatchewanAmount', code: 'ADULT_SK_ZERO',
    message: 'This person’s net income is too high for the Saskatchewan amount you chose. Nothing is claimed for them on that line.',
  });
  // Equal maxima. After 58200 starts falling, 58400 is larger until it too reaches zero.
  if (saskatchewanAmount === 'infirmDependant' && netIncome > infirmPlateau && netIncome < caregiverLimit) notes.push({
    field: path + '.saskatchewanAmount', code: 'CHECK_SK_CAREGIVER',
    message: 'Line 58400 would give a larger amount than line 58200 for this person. If you lived together, check the conditions for line 58400. This estimate keeps your choice.',
  });
  return notes;
}
