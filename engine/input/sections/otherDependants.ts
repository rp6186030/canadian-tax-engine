import sk from '../../../data/2025/saskatchewan.json';
import { seniorBirthYear } from './seniors';
// Schedule 11 p2, T2202 p2 and 5000-D1 p7 (25). See docs/other-dependants-2025.md.
import { ADULT_CARE_QUESTIONS, careReasons, careWarnings, readAdultCare, type AdultCare } from './adultCare';
import federal from '../../../data/2025/federal.json';
import { formatDollars, parseDollars, type Cents } from '../../money';
import { reasonAt, type Section } from '../section';
import type { TaxInput } from '../types';

const thresholdLimit = parseDollars(federal.values.medicalIncomeMaximum.amount);
const eligibleBase = formatDollars(parseDollars(sk.values.eligibleDependantBase.amount)).replace(/\.00$/, '');
const caregiverBase = formatDollars(parseDollars(sk.values.caregiverBase.amount)).replace(/\.00$/, '');
const medicalLimit = formatDollars(thresholdLimit).replace(/\.00$/, '');

export const OTHER_DEPENDANT_QUESTIONS = {
  care: ADULT_CARE_QUESTIONS,
  otherDependants: [
    'Are you claiming tuition from a child or grandchild on line 32400, medical expenses for another dependant on line 33199 or any adult dependant amounts?',
    `- If you supported a parent or grandparent who lived with you, check the eligible dependant amount in adult care even if they were healthy. Their net income must be below ${eligibleBase} unless they depended on you because of an infirmity.`,
    '- Check the adult care section for a relative aged 18 or older who depended on you because of a mental or physical infirmity.',
    `- Check both your family and your partner’s. A parent or grandparent born in ${seniorBirthYear} or earlier may qualify even if healthy. Check line 58400 if they lived with you in a home you kept and their net income was below ${caregiverBase}.`,
    '- List each person once, even if you make several claims for them. Leave the list empty if you have no claims.',
    '- Include tuition from a child already on your dependent children list. Enter tuition from your spouse or common-law partner separately on Schedule 2.',
    '- For a dependent child of yours or your partner’s who was under 18 at the end of 2025, put medical expenses on line 33099 instead.',
    '- Enter 0.00 for amounts you are not claiming. If unsure, check the conditions below. Do not enter names or identification numbers.',
  ].join('\n'),
  tuitionTransferred: 'How much federal tuition did this student transfer to you on line 32700 of their 2025 Schedule 11? If unsure, check their signed transfer before continuing.',
  medicalExpenses: 'How much did you or your spouse or common-law partner pay in eligible medical expenses for this person? Enter only the part you are claiming, before subtracting their income threshold. If unsure, check the CRA list of eligible expenses.',
  line109: [
    'What amount goes on row 2 of the line 33199 worksheet for this person?',
    `- Enter the lesser of ${medicalLimit} and ${federal.values.medicalIncomeRate.rate} of their net income for 2025 (line 23600 of their return). Work it out even if they did not file or claimed no medical expenses.`,
    '- This is line 109 of their return, or line 113 if they lived in Quebec.',
    '- Enter 0.00 if they had no net income or you are not claiming medical expenses for them. If unsure, check their return or ask the CRA.',
  ].join('\n'),
  otherDependantsConditions: [
    'Is every statement for your tuition and medical claims true? Skip any group you are not claiming. Answer no if unsure or if you have neither claim.',
    'For each tuition transfer on line 32400',
    '- You are a parent or grandparent of the student or of their spouse or common-law partner. This includes a step-parent, an adoptive parent and the spouse or common-law partner of the student’s grandparent.',
    '- The student signed the transfer on their tuition certificate, such as Form T2202. You are the only person designated and the only one claiming the transfer.',
    '- The amount you entered matches the signed transfer and line 32700 of the student’s 2025 Schedule 11. It is no more than line 23 of that schedule.',
    '- The transfer includes only unused 2025 tuition. It excludes any fees carried forward from earlier years.',
    '- If the student has a spouse or common-law partner, that person is not claiming line 30300, 30425 or 32600 for the student.',
    'For each medical claim on line 33199 (“partner” means your spouse or common-law partner)',
    '- The person depended on you or your partner for support.',
    '- You used this person’s income threshold, even if the line was blank or they did not file.',
    '- The person belongs to at least one of these groups.',
    '  1. A child of either of you aged 18 or older at the end of 2025, or a grandchild of either of you of any age.',
    '  2. A parent, grandparent, sibling, aunt, uncle, niece or nephew of either of you who was resident in Canada at some point in 2025.',
    '- You or your partner paid the expenses in one 12-month period ending in 2025. You used the same period for everyone, including your own claim on line 33099.',
    '- Nobody claimed these expenses for 2024. No one else is claiming them for 2025. You counted each expense only once.',
    '- You left out amounts anyone has been or will be reimbursed for, unless the reimbursement is included in income and is not deducted elsewhere on the return.',
    '- Each expense meets the CRA rules. You have the required records and any required prescription, written certification or approved Form T2201.',
    '- None of these costs is also claimed for disability supports or the multigenerational home renovation tax credit.',
    '- You left out attendant care, full-time nursing home care, group home care or supervision, and specialized care or training in a school, institution or other place.',
  ].join('\n'),
};

type Dependant = { readonly tuitionTransferred: Cents; readonly medicalExpenses: Cents; readonly line109: Cents; readonly care: AdultCare | null };
const tuitionLimit = parseDollars(federal.values.tuitionTransferMaximum.amount);

export const otherDependantsConditions: Section<boolean> = {
  none: false,
  read: (reader, raw, path) => typeof raw === 'boolean' ? raw : reader.fail(path, 'Answer yes or no.'),
  reasons: () => [], warnings: () => [], feeds: () => [],
};

export const otherDependants: Section<readonly Dependant[]> = {
  none: [],
  read: (reader, raw, path, otherYear) => {
    if (!Array.isArray(raw)) return reader.fail(path, 'List each person once or enter an empty list.');
    const people: Dependant[] = [];
    for (let i = 0; i < raw.length; i++) {
      const field = `${path}[${i}]`;
      const person = reader.object(Object.hasOwn(raw, i) ? raw[i] : undefined, field, ['tuitionTransferred', 'medicalExpenses', 'line109', 'care']);
      if (!person) return undefined;
      const tuitionTransferred = reader.requiredMoney(person, 'tuitionTransferred', field);
      const medicalExpenses = reader.requiredMoney(person, 'medicalExpenses', field);
      const line109 = reader.requiredMoney(person, 'line109', field);
      const care = readAdultCare(reader, person, field, otherYear);
      if (care === undefined || tuitionTransferred === undefined || medicalExpenses === undefined || line109 === undefined) continue;
      if (!otherYear && tuitionTransferred > tuitionLimit) reader.fail(field + '.tuitionTransferred',
        'The amount exceeds the maximum for one student. Check lines 21 to 24 of their Schedule 11.');
      if (!otherYear && line109 > thresholdLimit) reader.fail(field + '.line109',
        'The threshold exceeds the federal maximum. Check row 2 of the line 33199 worksheet.');
      people.push({ tuitionTransferred, medicalExpenses, line109, care });
    }
    return people;
  },
  reasons: (people, field) => people.flatMap(({ care }, i) => careReasons(care, `${field}[${i}].care`)),
  feeds: () => [],
  warnings: (people, field) => people.length === 0 ? [] : [
    { field, code: 'OTHER_DEPENDANT_CREDITS',
      message: people.some(p => p.care)
        ? 'Check any amounts you left out on lines 30400, 58160, 30425, 30450, 58200, 58400, 31800 and 58480. Compare eligible dependants before choosing one. These credits can only reduce tax to zero. If you cannot use them all, check whether another eligible person could claim. BrightTax cannot split these claims.'
        : 'Check whether you can claim someone outside your dependent children list on line 30400 or 58160. Also check the caregiver and infirm dependant amounts on lines 30425, 30450, 58200 and 58400. This estimate leaves those claims out.' },
    ...people.flatMap(({ care }, i) => careWarnings(care, `${field}[${i}].care`)),
    ...(people.some(p => p.care?.eligibleDependant?.caregiver || p.care?.federalCaregiver || p.care?.saskatchewanAmount === 'infirmDependant') ? [{
      field, code: 'ADULT_CARE_PROOF',
      message: 'Unless the CRA has an approved Form T2201 for the period, it may ask for a signed statement from a medical practitioner showing when the impairment began and how long it is expected to last.',
    }] : []),
    ...(people.some(p => p.tuitionTransferred) ? [{ field, code: 'TUITION_TRANSFER_CHECK',
      message: 'Transferred tuition can only reduce your federal tax to zero. If you cannot use it all, the student may be able to transfer less and carry the rest forward. Keep their signed certificate. If you lived in different provinces or territories on December 31, check the transfer with the CRA.' }] : []),
    ...(people.some(p => p.medicalExpenses) ? [{ field, code: 'OTHER_MEDICAL_CHECK',
      message: 'Compare eligible 12-month periods and, if you have a partner, check who should claim the medical expenses. Your choice can change your tax and the refundable supplement.' }] : []),
  ],
};

export function otherDependantReasons(input: TaxInput) {
  const index = input.otherDependants.findIndex(p => p.care?.eligibleDependant);
  if (input.partner && index >= 0) return [reasonAt(`otherDependants[${index}].care.eligibleDependant`, {
    code: 'ELIGIBLE_DEPENDANT_PARTNER', cra: 'Schedule 5, line 30400',
    message: 'BrightTax cannot estimate an eligible dependant claim with a partner at year-end. Check line 30450 for an infirm adult instead.',
  })];
  if (input.otherDependantsConditions || !input.otherDependants.some(p => p.tuitionTransferred || p.medicalExpenses)) return [];
  return [reasonAt('otherDependantsConditions', {
    code: 'OTHER_DEPENDANTS_CONDITIONS', cra: 'Schedule 11 page 2 and 5000-D1 page 7',
    message: 'Confirm the conditions for each tuition transfer and medical expense you entered, or remove the unconfirmed claim.',
  })];
}
