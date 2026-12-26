// Schedule 5 pp. 1–5, 5000-D1 p. 6 and 5008-PC. See docs/adult-dependants-2025.md.
import federal from '../../../data/2025/federal.json';
import sk from '../../../data/2025/saskatchewan.json';
import { formatDollars, parseDollars, subtract, type Cents } from '../../money';
import type { Obj, Reader } from '../reader';
import { reasonAt } from '../section';
import type { TaxInput, Warning } from '../types';
import { seniorBirthYear } from './seniors';
import type { ChildTransfer } from './childDisability';

const eligibleLimit = parseDollars(sk.values.eligibleDependantBase.amount);
// Both provincial worksheets have the same ceiling. At this income 58160 still covers all of it.
const skCaregiverStart = subtract(eligibleLimit, parseDollars(sk.values.caregiverMaximum.amount));
const dollars = (value: string) => formatDollars(parseDollars(value)).replace(/\.00$/, '');
const noReturn = '- If they had no taxable income, you can enter 0.00 and skip the rest of this question. Otherwise use what the row would show if they filed.';
const abroad = '- The amount may be lower if they moved to or left Canada in 2025. If unsure, check with the CRA before continuing.';

export const TURNED_18 = `- If this child turned 18 in 2025, keep them on the children list and leave their child disability section blank. Use adult care for their eligible dependant and caregiver claim. If anyone claims an amount for them on Saskatchewan line 58160 or 58120, choose neither on the children list. At net income of ${dollars(sk.values.eligibleDependantBase.amount)} or more, there is no amount on either of those lines. If nobody claims either amount, check whether you qualify for line 58210. A federal line 30425 claim alone does not prevent line 58210.`;

export const ADULT_CARE_QUESTIONS = {
  care: [
    'Are you claiming this person as an eligible dependant or claiming a caregiver amount, an infirm dependant amount or a disability transfer for them?',
    '- Use this section if they were born in 2007 or earlier. If they died in 2025, they must have turned 18 first. Leave it blank if you have no claim.',
    '- If your dependent child turned 18 in 2025, keep them on the dependent children list too. Leave their child disability section blank. Enter these claims only here.',
    '- Check each choice separately. You may qualify for more than one amount. If unsure, check the conditions before continuing.',
  ].join('\n'),
  netIncome: 'What was their net income on line 23600 for all of 2025? Use what they would have reported if they did not file. Enter 0.00 for zero. If unsure, check with the CRA.',
  eligibleDependant: [
    'Do you want to claim this adult as your eligible dependant? Leave this section blank if no. If unsure, check Schedule 5 before choosing.',
    '- Choose one person across both lists. BrightTax can estimate this only if you had no spouse or common-law partner at year-end.',
    `- Check lines 30400 and 58160 if their net income was below ${dollars(sk.values.eligibleDependantBase.amount)}. A parent or grandparent can qualify even if healthy.`,
    `- Check line 30425 if they depended on you because of an infirmity and their net income was below ${dollars(federal.values.infirmAdultBase.amount)}, even if both other amounts are zero.`,
    `- Line 51100 increases line 30400 before subtracting their income. Line 30425 can add more only above ${dollars(federal.values.infirmAdultThreshold.amount)}.`,
    '- Do not choose line 30450 for the same person. Check the Saskatchewan choices separately.',
  ].join('\n'),
  caregiver: [
    'Did this adult depend on you for a considerable time solely because of a mental or physical infirmity at any time in 2025?',
    '- A temporary illness or injury does not count. Answer no for a healthy parent or grandparent.',
    '- If unsure, check with the CRA before continuing.',
  ].join('\n'),
  eligibleDependantConditions: [
    'Are all these statements true for your adult eligible dependant? Answer no if unsure.',
    '- At some point in 2025 you lived together in a self-contained home you maintained alone or with others. They were more than a visitor. Time away at school counts if they normally lived with you outside school.',
    '- At that time you had no spouse or common-law partner, or you lived apart and neither of you supported the other.',
    '- At that time you supported them. They relied almost entirely on you, alone or with others who kept the home, for basic needs such as food, clothing and shelter.',
    '- They were resident in Canada then, unless they are your child. Your child must still have lived with you.',
    '- One of the relationships below applies. Count relationships by blood, marriage, common-law partnership or adoption, and use the CRA definitions of parent and child.',
    '  - A parent includes someone who had custody and control of you before you turned 19 and on whom you wholly depended for support. A child includes someone who wholly depends on you for support and is in your custody and control, in law or in fact, even if they are older than you. It also includes someone who wholly depends on you for support and was in your custody and control, in law or in fact, immediately before turning 19. A child also includes your partner’s child and your child’s spouse or common-law partner.',
    '  - They are your parent or grandparent.',
    '  - They are your child, grandchild, brother or sister. At that time they depended on you because of an infirmity and you answered yes to the caregiver question.',
    '- You are not claiming a spouse or common-law partner amount. Nobody else is claiming an eligible dependant in your household.',
    '- Nobody else claims this person on line 30400, 30425, 30450 or 58160. If someone else could claim this person as an eligible dependant, agree who will claim. You cannot split this claim.',
    '- If someone else claims this person on line 30300 or 58120, check when they became spouses or common-law partners and whether they lived apart because of a relationship breakdown. You cannot make this eligible dependant claim if they were spouses or common-law partners throughout 2025 and did not live apart because their relationship broke down.',
    TURNED_18,
    '- If you chose to report a universal child care benefit lump sum on their return, you included it in their net income.',
    '- If you claim an amount on line 58160 for them, nobody else claims line 58400 for them.',
    '- You did not have to pay child support for them in 2025. BrightTax cannot check the exceptions, even if both parents had to pay.',
  ].join('\n'),
  federalCaregiver: [
    'Do you want to claim the Canada caregiver amount on line 30450?',
    '- If you lived with this person in 2025, check the eligible dependant conditions first. If you have a partner and cannot claim line 30400, you may still qualify for line 30450.',
    `- Their net income must be below ${dollars(federal.values.adultCaregiverBase.amount)}. If unsure, answer no and check Schedule 5 before filing.`,
  ].join('\n'),
  saskatchewanAmount: [
    'Which Saskatchewan amount do you want to claim for this person?',
    '- Choose the infirm dependant amount on line 58200, the caregiver amount on line 58400 or neither.',
    `- Their net income must be below ${dollars(sk.values.infirmDependantBase.amount)} for line 58200 or below ${dollars(sk.values.caregiverBase.amount)} for line 58400.`,
    `- BrightTax subtracts any amount on line 58160 for this person. If you claim them on that line and their net income was ${formatDollars(skCaregiverStart).replace(/\.00$/, '')} or less, choose neither. Both choices would give zero.`,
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
    '- Nobody qualifies for line 30425 for them. Check even if income alone brings line 30300 or 30400 to zero.',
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
  readonly eligibleDependant: { readonly caregiver: boolean; readonly meetsConditions: boolean } | null;
  readonly netIncome: Cents;
  readonly federalCaregiver: boolean;
  readonly saskatchewanAmount: typeof choices[number];
  readonly transfer: AdultTransfer | null;
  readonly meetsConditions: boolean;
};

export function readAdultCare(reader: Reader, person: Obj, field: string, otherYear: boolean): AdultCare | null | undefined {
  if (!Object.hasOwn(person, 'care') || person.care === null) return null;
  const path = field + '.care';
  const obj = reader.object(person.care, path, ['netIncome', 'federalCaregiver', 'saskatchewanAmount', 'transfer', 'meetsConditions', 'eligibleDependant']);
  if (!obj) return undefined;
  const netIncome = reader.requiredMoney(obj, 'netIncome', path);
  const federalCaregiver = reader.boolean(obj, 'federalCaregiver', path);
  const saskatchewanAmount = reader.choice(obj, 'saskatchewanAmount', path, choices);
  const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
  let eligibleDependant: AdultCare['eligibleDependant'] = null;
  if (Object.hasOwn(obj, 'eligibleDependant') && obj.eligibleDependant !== null) {
    const group = path + '.eligibleDependant';
    const claim = reader.object(obj.eligibleDependant, group, ['caregiver', 'meetsConditions']);
    if (!claim) return undefined;
    const caregiver = reader.boolean(claim, 'caregiver', group);
    const confirmed = reader.boolean(claim, 'meetsConditions', group);
    if (caregiver === undefined || confirmed === undefined) return undefined;
    if (!otherYear && federalCaregiver) return reader.fail(path + '.federalCaregiver',
      'Do not claim line 30450 for your eligible dependant. Check lines 30400 and 30425 instead.');
    eligibleDependant = { caregiver, meetsConditions: confirmed };
  }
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
  return { netIncome, federalCaregiver, saskatchewanAmount, meetsConditions, transfer, eligibleDependant };
}

export function checkEligibleAdults(reader: Reader, input: TaxInput) {
  if (input.taxYear !== 2025) return;
  let chosen = input.dependentChildren.some(child => child.claim === 'eligibleDependant');
  input.otherDependants.forEach(({ care }, i) => {
    if (!care?.eligibleDependant) return;
    if (chosen) reader.fail(`otherDependants[${i}].care.eligibleDependant`, 'Choose only one eligible dependant across both lists.');
    chosen = true;
  });
}

const infirmAdultLimit = parseDollars(federal.values.infirmAdultBase.amount);
const federalLimit = parseDollars(federal.values.adultCaregiverBase.amount);
const infirmLimit = parseDollars(sk.values.infirmDependantBase.amount);
const caregiverLimit = parseDollars(sk.values.caregiverBase.amount);
const infirmPlateau = subtract(infirmLimit, parseDollars(sk.values.infirmDependantMaximum.amount));
const fedBase = parseDollars(federal.values.childDisabilityBase.amount);
const skBase = parseDollars(sk.values.childDisabilityBase.amount);

export function careReasons(care: AdultCare | null, path: string) {
  if (!care) return [];
  const eligible = care.eligibleDependant;
  const active = eligible && care.netIncome < (eligible.caregiver ? infirmAdultLimit : eligibleLimit);
  if (active && !eligible.meetsConditions) return [reasonAt(path + '.eligibleDependant.meetsConditions', {
    code: 'ADULT_ELIGIBLE_CONDITIONS', cra: 'Schedule 5 pages 1 to 4 and SK428 line 58160',
    message: 'Confirm the eligible dependant conditions for this adult. If unsure, check with the CRA or leave the claim out.',
  })];
  if (care.meetsConditions) return [];
  const { netIncome, federalCaregiver, saskatchewanAmount, transfer } = care;
  // All-zero transfer entries give the full base on both worksheets. A null transfer gives neither.
  const claim = active || federalCaregiver && netIncome < federalLimit
    || saskatchewanAmount === 'infirmDependant' && netIncome < infirmLimit
    || saskatchewanAmount === 'caregiver' && netIncome < caregiverLimit
    || transfer && (subtract(transfer.taxableIncome, transfer.line98) < fedBase
      || subtract(transfer.taxableIncome, transfer.saskatchewanRow35) < skBase);
  if (!claim) return [];
  return [reasonAt(path + '.meetsConditions', {
    code: 'ADULT_CARE_CONDITIONS', cra: 'Schedule 5, 5000-D1 line 31800 and 5008-PC lines 58200, 58400 and 58480',
    message: (federalCaregiver && netIncome < federalLimit
      ? 'Check lines 30400 and 30425 before claiming line 30450 for someone who lived with you. '
      : '') + 'Confirm the conditions for each adult claim. If you cannot confirm them, check with the CRA or leave the claim out.',
  })];
}

export function careWarnings(care: AdultCare | null, path: string) {
  const notes: Warning[] = [];
  if (!care) return notes;
  const { netIncome, federalCaregiver, saskatchewanAmount } = care;
  if (care.eligibleDependant && saskatchewanAmount === 'none' && netIncome < caregiverLimit
    && netIncome > skCaregiverStart) notes.push({
    field: path + '.saskatchewanAmount', code: 'ELIGIBLE_SK_CAREGIVER',
    message: 'Check line 58400 as well as line 58160. You may qualify even for a healthy parent or grandparent. If you qualify, the amount left after subtracting line 58160 could lower your tax.',
  });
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
