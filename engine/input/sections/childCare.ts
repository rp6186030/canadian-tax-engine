// T778 E (25), pages 1–4. See docs/child-care-2025.md.
import federal from '../../../data/2025/federal.json';
import { formatDollars, parseDollars, type Cents } from '../../money';
import type { Reader } from '../reader';
import { reasonAt, type Section } from '../section';
import type { TaxInput } from '../types';

const incomeLimit = formatDollars(parseDollars(federal.values.childCareDependantIncome.amount));

export const CHILD_CARE_QUESTIONS = {
  children: [
    'How many eligible children belong in each group on Form T778?',
    '- Line 2 first. Count every child who qualifies for the disability amount, even if nobody claims it. Leave these children out of lines 1 and 3.',
    '- Line 1. Count the remaining children born in 2019 or later.',
    '- Line 3. Count the remaining children born from 2009 to 2018. Include eligible children born in 2008 with an infirmity here too.',
    '- Count each eligible child once, even if you paid nothing for that child. Include them in your list of dependent children.',
    '- The child must have been under 16 at some time in 2025 unless they had a mental or physical infirmity and depended on you or your partner.',
    '- Count your children and those of your spouse or common-law partner regardless of their income.',
    `- Count another child only if they depended on you or your partner and their 2025 net income was ${incomeLimit} or less.`,
    '- Enter zero for an empty group. If unsure, check with the CRA before continuing.',
  ].join('\n'),
  otherPerson: [
    'Did you live with any one of these people at some time in 2025 and at some time in the first 60 days of 2026?',
    '- A parent of the child.',
    '- Your spouse or common-law partner if you are the child’s parent.',
    '- Someone claiming the child on line 30400, 30425, 30450 or 30500.',
    '- If yes, enter that person even if they are not your partner. If no, choose none, even if you share custody or the other parent pays support.',
    '- Consider a new partner too. If someone who lived with you in both periods could claim one of these amounts but did not, check with the CRA before choosing none.',
    '- If unsure or different people qualify for different children, check with the CRA before continuing.',
  ].join('\n'),
  expenses: [
    'How much did you pay for eligible child care services provided in 2025? If you enter another person for this claim, add what they paid. Count only care for the time the child lived with you or the person you entered.',
    '- Enter the total before the limits and before subtracting any claim by the person you entered. Include the whole year even if you married or became common-law during 2025.',
    '- If you share custody, leave out the other parent’s costs unless they are the person you entered. If one parent reimbursed the other or you are unsure what to count, check with the CRA.',
    '- Include caregivers, nursery schools and daycare. For a school, count only the child care portion.',
    '- Count day camps and day sports schools mainly for child care. A sports study program does not qualify.',
    '- Include your share of CPP and EI paid for a caregiver in your home.',
    '- Leave out medical or hospital care, clothing, transportation, tuition, lessons and recreation fees.',
    '- Leave out the part covered by reimbursement or financial help anyone received or could receive, including employment credits for hiring.',
    '- For care paid by your employer, include only the part included in your income.',
    '- Taxable help can qualify if it was included in income and cannot be deducted. Check other costs with the CRA.',
  ].join('\n'),
  netIncome: [
    'If you chose none, skip this question and the next two about the other person. Otherwise, what was their net income for all of 2025? If unsure, check their return or ask the CRA.',
    '- Recalculate line 23600 without child care expenses on line 21400 or social benefits repayment on line 23500.',
    '- Use this same rule for both incomes, even if you married or became common-law in 2025.',
  ].join('\n'),
  claimed: [
    'How much did the person you entered claim on line 21400? If unsure, check their Form T778.',
    '- Normally the person with lower net income claims, even if their income is zero. If Part C or D applies, the higher earner calculates first and each person completes a separate Form T778.',
    '- Enter their claim if they had the higher net income. Otherwise enter 0.00. With equal incomes, agree who claims before continuing.',
  ].join('\n'),
  situation: [
    'If you had a higher net income than the person you entered, how many weeks and months qualify for Part C? Enter zero where none apply. If unsure, ask the CRA.',
    '- Count a week in 2025 only once. Include weeks when the other person attended school full time in a qualifying program or was in one of these situations.',
    '- They could not care for children because of a mental or physical infirmity. They were confined to bed, a wheelchair, a hospital or a similar institution for at least two weeks.',
    '- They could not care for children because of a mental or physical infirmity likely to keep them from providing care indefinitely.',
    '- For either infirmity, attach a statement from a medical doctor or nurse practitioner confirming the condition and how long it lasted or is expected to last.',
    '- They were confined to prison or a similar institution for at least two weeks.',
    '- Separately count months when they attended school part time in a qualifying program. Skip any month containing a week you counted.',
  ].join('\n'),
  program: [
    'Does the program qualify? If unsure, check with the school or the CRA.',
    '- It must last at least three consecutive weeks at a secondary school, college, university or other designated institution.',
    '- Include institutions certified by the Minister of Employment and Social Development Canada for courses that develop or improve job skills.',
    '- Full time requires at least 10 hours a week on courses or program work. Part time requires at least 12 hours of courses in a calendar month.',
  ].join('\n'),
  fullTimeWeeks: [
    'If you answered yes about studying, how many full-time weeks qualify for line 16 of Form T778?',
    '- Use your 2025 school records. Count each week of full-time enrolment in a qualifying program once.',
    '- If you entered another person, count only weeks when you were both enrolled full time in qualifying programs.',
    '- Enter zero if none. If unsure about either count, leave both blank and check with the school or the CRA.',
  ].join('\n'),
  months: [
    'How many other months in 2025 qualify for line 17 of Form T778?',
    '- Skip any month that includes even part of a week you counted on line 16.',
    '- If you chose no other person, count months when you were enrolled part time in a qualifying program.',
    '- If you entered another person, count months when you were both enrolled in qualifying programs at the same time. Each of you could be full time or part time.',
    '- Count each month once. Enter zero if none. If unsure, leave both counts blank and check with the school or the CRA.',
  ].join('\n'),
  meetsConditions: [
    'Are all the statements that apply to your claim true? Answer no if you are unsure.',
    '- The care let you or the person you entered earn employment income, run a business alone or as an active partner, attend a qualifying program or do grant-funded research or similar work. Fees that keep a child care place during a temporary leave, such as maternity leave, may count if the parent stayed employed and planned to return to the same employer. This applies if you or the person you entered paid to keep a daycare place or babysitter available for that return to work.',
    '- The child lived with you or the person you entered when the cost arose. If you chose no other person, you paid the cost of care for the time the child lived with you.',
    '- A Canadian resident provided the care in Canada.',
    '- No individual you counted as a caregiver was the child’s parent or, if you are a parent, your spouse or common-law partner.',
    '- Neither you nor anyone who qualifies as the other person claimed the caregiver on line 30400, 30425, 30450 or 30500.',
    '- No caregiver under 18 was related to you by blood, marriage, common-law partnership or adoption. This includes siblings, siblings-in-law and your or your partner’s children. Nieces, nephews, aunts and uncles do not count as relatives here.',
    '- If you chose no other person and lived with your year-end partner at any time in 2025, you did not live with that partner at any time in the first 60 days of 2026.',
    '- If you and the person you entered had equal net incomes, you both agreed that you would claim.',
    'BrightTax counts T4 pay, including exempt emergency volunteer pay, tips, occasional employment earnings, business profits, taxable awards, T4A box 130 apprenticeship grants and CPP disability benefits.',
    '- You had no additional earned income listed on page 2 of Form T778.',
    '- Check for research grants, other exempt pay and government COVID-19 payments on a T4A or T4E.',
    '- Check for earnings supplements under federal employment projects, Part II of the Employment Insurance Act or similar programs.',
  ].join('\n'),
};

type Other = {
  readonly netIncome: Cents;
  readonly claimed: Cents;
  readonly situation: { readonly weeks: number; readonly partTimeMonths: number };
};
type Care = {
  readonly childrenWithDisability: number;
  readonly childrenBorn2019OrLater: number;
  readonly childrenBorn2009To2018: number;
  readonly expenses: Cents;
  readonly otherPerson: Other | null;
  readonly study: { readonly fullTimeWeeks: number; readonly months: number } | null;
  readonly meetsConditions: boolean;
};

// Lines 11–12 and 16–17. Allow partial weeks at both ends of the year.
function readPeriods(reader: Reader, raw: unknown, field: string, weekKey: string, monthKey: string) {
  const obj = reader.object(raw, field, [weekKey, monthKey]);
  if (!obj) return undefined;
  const weeks = reader.integer(obj, weekKey, 0, 53, 'Enter whole weeks from 0 to 53.', field);
  const months = reader.integer(obj, monthKey, 0, 12, 'Enter whole months from 0 to 12.', field);
  if (weeks === undefined || months === undefined) return undefined;
  const availableDays = Math.min(365 - 28 * months, 31 * (12 - months));
  if (weeks && (!availableDays || weeks * 7 > availableDays + 12)) {
    return reader.fail(field, 'These periods cannot fit in 2025. Leave out months that include any week already counted.');
  }
  return { weeks, months };
}

function readOther(reader: Reader, raw: unknown, path: string): Other | null | undefined {
  if (raw === null) return null;
  const obj = reader.object(raw, path, ['netIncome', 'claimed', 'situation']);
  if (!obj) return undefined;
  const netIncome = reader.requiredMoney(obj, 'netIncome', path);
  const claimed = reader.requiredMoney(obj, 'claimed', path);
  const periods = readPeriods(reader, reader.get(obj, 'situation'), path + '.situation', 'weeks', 'partTimeMonths');
  if (netIncome === undefined || claimed === undefined || !periods) return undefined;
  return { netIncome, claimed, situation: { weeks: periods.weeks, partTimeMonths: periods.months } };
}

export const childCare: Section<Care | null> = {
  none: null,
  read(reader, raw, path) {
    if (raw === null) return null;
    const obj = reader.object(raw, path, ['childrenBorn2019OrLater', 'childrenBorn2009To2018', 'childrenWithDisability', 'expenses', 'otherPerson', 'study', 'meetsConditions']);
    if (!obj) return undefined;
    const count = (key: string) => reader.integer(obj, key, 0, Number.MAX_SAFE_INTEGER, 'Enter a whole number of children, zero or more.', path);
    const childrenBorn2019OrLater = count('childrenBorn2019OrLater');
    const childrenBorn2009To2018 = count('childrenBorn2009To2018');
    const childrenWithDisability = Object.hasOwn(obj, 'childrenWithDisability') ? count('childrenWithDisability') : 0;
    const expenses = reader.requiredMoney(obj, 'expenses', path);
    const otherPerson = readOther(reader, reader.get(obj, 'otherPerson'), path + '.otherPerson');
    const periods = !Object.hasOwn(obj, 'study') || obj.study === null ? null
      : readPeriods(reader, obj.study, path + '.study', 'fullTimeWeeks', 'months');
    const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
    if (childrenWithDisability === undefined || childrenBorn2019OrLater === undefined || childrenBorn2009To2018 === undefined || expenses === undefined
      || periods === undefined || otherPerson === undefined || meetsConditions === undefined) return undefined;
    const study = periods && { fullTimeWeeks: periods.weeks, months: periods.months };
    return { childrenWithDisability, childrenBorn2019OrLater, childrenBorn2009To2018, expenses, otherPerson, study, meetsConditions };
  },
  reasons: (care, field) => care?.expenses && !care.meetsConditions ? [reasonAt(field + '.meetsConditions', {
    code: 'CHILD_CARE_CONDITIONS', cra: 'Form T778, pages 1 and 2',
    message: 'Check the children, caregiver, costs, other person and earned income on Form T778. BrightTax needs all applicable conditions confirmed.',
  })] : [],
  warnings: (care, field) => !care?.expenses ? [] : [{
    code: 'CHILD_CARE_RECEIPTS', field,
    message: 'Keep receipts and get the SIN of any individual caregiver for Form T778. Do not enter it here. Attach the form if filing on paper. Check employer duties for care in your home.',
  }, ...(care.childrenBorn2019OrLater || care.childrenWithDisability ? [{
    code: 'CHILD_CARE_67954', field,
    message: 'Fill in box 67954 on Form T778 for costs incurred while a child aged 6 or younger at year-end lived with you.',
  }] : []), ...(care.childrenWithDisability ? [{
    code: 'CHILD_CARE_T2201', field,
    message: 'For line 67960, attach Form T2201. If already filed, attach a note to your paper return with the filer’s name, SIN and tax year. Do not enter personal details here. Check for any unclaimed amounts on lines 30500, 31800 and 58480.',
  }] : [])],
  feeds: () => [],
};

export function checkChildCare(reader: Reader, { childCare: care, dependentChildren, taxYear, questions }: TaxInput) {
  if (!care || taxYear !== 2025) return;
  if (care.study && (care.expenses || care.study.fullTimeWeeks || care.study.months)) {
    if (!questions.childCareStudy) {
      reader.fail('childCare.study', 'You entered study periods after answering no. Check the study question or remove the counts.');
    } else if (care.otherPerson && care.study.fullTimeWeeks > care.otherPerson.situation.weeks) {
      reader.fail('childCare.study.fullTimeWeeks', 'Weeks when both of you studied full time cannot exceed the weeks on line 11 of Form T778.');
    }
  }
  const count = care.childrenBorn2019OrLater + care.childrenBorn2009To2018 + care.childrenWithDisability;
  if (count > dependentChildren.length || (!count && care.expenses)) {
    reader.fail('childCare', 'Count at least one eligible child for a claim and list every counted child in your dependent children.');
  }
  // A transfer confirms eligibility for the disability amount, but does not by itself
  // establish eligibility for T778. Such a child cannot be in the other two groups.
  if (count <= dependentChildren.length && care.expenses && count - care.childrenWithDisability >
    dependentChildren.filter(child => !child.disability?.transfer).length) {
    reader.fail('childCare.childrenWithDisability', 'Count eligible children with a disability amount only on line 67960. Leave them out of both age groups.');
  }
  if (care.otherPerson && care.otherPerson.claimed > care.expenses) {
    reader.fail('childCare.otherPerson.claimed', 'The other person’s claim cannot exceed the total eligible expenses. Check both amounts.');
  }
}
