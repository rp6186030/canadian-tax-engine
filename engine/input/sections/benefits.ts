// Optional estimates after filing. See docs/benefits-2025.md for the CRA conditions.
import federal from '../../../data/2025/federal.json';
import type { Reader } from '../reader';
import type { Section } from '../section';
import type { TaxInput } from '../types';

const answers = ['yes', 'no', 'unsure'] as const;
const requests = [...answers, 'skip'] as const;
const approvals = ['all', 'none', 'some', 'unsure'] as const;
type Answer = typeof answers[number];
type Request = typeof requests[number];
type Birth = { readonly birthYear: number; readonly birthMonth: number };

export type BenefitChild = Birth & {
  readonly sharedCustody: boolean;
  readonly ccb: boolean;
  readonly cgeb: boolean;
  readonly disabilityTaxCredit?: typeof approvals[number];
  readonly birthdayOnFirst?: Answer;
};
export type Benefits = { readonly stable: false | 'unsure' } | BenefitRequest;
export type BenefitRequest = {
  readonly stable: true;
  readonly ccb: Request;
  readonly cgeb: Request;
  readonly newcomerInfo?: boolean;
  readonly partnerSplitIncome?: Answer;
  readonly cgebPartner?: Answer;
  readonly under19Exception?: Answer;
  readonly children: readonly BenefitChild[];
};

const values = federal.values;
const quarters = [values.cgeb202627Date1, values.cgeb202627Date2, values.cgeb202627Date3, values.cgeb202627Date4];
const adult = Number(values.cgeb202627Age.multiplier);
const end = Number(values.ccb202627AgeEnd.multiplier);
const birthday = (person: Birth, age: number) => (person.birthYear + age) * 100 + person.birthMonth;
const paymentMonths = quarters.map(q => Number(q.date.slice(0, 4)) * 100 + Number(q.date.slice(5, 7)));
const july = paymentMonths[0]!;

type Child = Birth & { ccb?: boolean; cgeb?: boolean };
type Claimant = Pick<TaxInput, 'maritalStatus' | 'birthYear' | 'birthMonth'>;

function childFields(child: Child, request: Pick<BenefitRequest, 'ccb' | 'cgeb'>) {
  const ccb = request.ccb === 'yes' && birthday(child, end) >= july;
  const cgeb = request.cgeb === 'yes' && birthday(child, adult) >= july;
  return {
    ccb, cgeb,
    disabilityTaxCredit: ccb && child.ccb === true,
    birthdayOnFirst: cgeb && child.cgeb === true && paymentMonths.includes(birthday(child, adult)),
  };
}

// RC4210 tests the claimant's age in the month before the payment. Only ask about
// a child's first-day birthday if the claimant could receive that quarter.
export function childQuestions(child: Child,
  request: Pick<BenefitRequest, 'ccb' | 'cgeb' | 'under19Exception' | 'cgebPartner'>, person: Claimant) {
  const fields = childFields(child, request);
  const first = paymentMonths.find(month => person.maritalStatus !== 'single'
    || request.under19Exception === 'yes' || birthday(person, adult) < month);
  return { ...fields, birthdayOnFirst: fields.birthdayOnFirst && first !== undefined && birthday(child, adult) >= first
    && request.under19Exception !== 'unsure' && (!request.cgebPartner || request.cgebPartner === 'yes') };
}

export function householdQuestions(input: Claimant & Pick<TaxInput, 'partner'>,
  entry: Pick<BenefitRequest, 'stable' | 'ccb' | 'cgeb'> | { stable: false | 'unsure' }) {
  const groceries = entry.stable === true && entry.cgeb === 'yes';
  return {
    partnerSplitIncome: entry.stable === true && !!input.partner && (entry.ccb === 'yes' || groceries),
    cgebPartner: groceries && !!input.partner,
    under19Exception: groceries && input.maritalStatus === 'single' && birthday(input, adult) >= july,
  };
}

export function checkBenefitAnswers(reader: Reader, input: TaxInput) {
  const entry = input.benefits;
  if (entry?.stable !== true) return;
  const required = householdQuestions(input, entry);
  for (const key of ['partnerSplitIncome', 'cgebPartner', 'under19Exception'] as const) {
    if (required[key] !== (entry[key] !== undefined)) {
      reader.fail('benefits.' + key, required[key] ? 'Choose yes, no or unsure.' : 'Leave this answer out. It does not apply.');
    }
  }
  entry.children.forEach((child, i) => {
    if (child.birthdayOnFirst === undefined && childQuestions(child, entry, input).birthdayOnFirst) {
      reader.fail(`benefits.children[${i}].birthdayOnFirst`, 'Choose yes, no or unsure.');
    }
  });
}

export const benefits: Section<Benefits | null> = {
  none: null,
  read(reader, raw, path) {
    if (raw === null) return null;
    // A scope stop discards the entire remainder, including stale or unknown keys.
    if (typeof raw === 'object' && !Array.isArray(raw) && Object.hasOwn(raw, 'stable') && 'stable' in raw) {
      const { stable } = raw;
      if (stable === false || stable === 'unsure') return { stable };
    }
    const obj = reader.object(raw, path, ['stable', 'ccb', 'cgeb', 'newcomerInfo', 'partnerSplitIncome',
      'cgebPartner', 'under19Exception', 'children']);
    if (!obj) return undefined;
    if (reader.get(obj, 'stable') !== true) return reader.fail(path + '.stable', 'Choose yes, no or unsure.');
    const ccb = reader.choice(obj, 'ccb', path, requests);
    const cgeb = reader.choice(obj, 'cgeb', path, requests);
    const newcomerInfo = Object.hasOwn(obj, 'newcomerInfo') && reader.boolean(obj, 'newcomerInfo', path);
    if (Object.hasOwn(obj, 'newcomerInfo') && cgeb !== 'yes') {
      reader.fail(path + '.newcomerInfo', 'Ask for newcomer information only with a groceries benefit estimate.');
    }
    const partnerSplitIncome = Object.hasOwn(obj, 'partnerSplitIncome') && reader.choice(obj, 'partnerSplitIncome', path, answers);
    const cgebPartner = Object.hasOwn(obj, 'cgebPartner') && reader.choice(obj, 'cgebPartner', path, answers);
    const under19Exception = Object.hasOwn(obj, 'under19Exception') && reader.choice(obj, 'under19Exception', path, answers);
    const list = reader.get(obj, 'children');
    if (!Array.isArray(list)) return reader.fail(path + '.children', 'List the children or enter an empty list if you have none.');
    if (!ccb || !cgeb) return undefined;
    const children: BenefitChild[] = [];
    for (let i = 0; i < list.length; i++) {
      const field = `${path}.children[${i}]`;
      const child = reader.object(Object.hasOwn(list, i) ? list[i] : undefined, field,
        ['birthYear', 'birthMonth', 'sharedCustody', 'ccb', 'cgeb', 'disabilityTaxCredit', 'birthdayOnFirst']);
      if (!child) return undefined;
      const birthYear = reader.integer(child, 'birthYear', 1000, 9999, 'Enter a four-digit year of birth.', field);
      const birthMonth = reader.integer(child, 'birthMonth', 1, 12, 'Enter the month of birth as a number from 1 to 12.', field);
      const sharedCustody = reader.boolean(child, 'sharedCustody', field);
      if (birthYear === undefined || birthMonth === undefined || sharedCustody === undefined) return undefined;
      const birth = { birthYear, birthMonth };
      const applicable = childFields(birth, { ccb, cgeb });
      const counts = (key: 'ccb' | 'cgeb') => {
        if (!applicable[key] && !Object.hasOwn(child, key)) return false;
        const value = reader.boolean(child, key, field);
        if (value && !applicable[key]) return reader.fail(field + '.' + key, 'Leave this child out of this benefit.');
        return value;
      };
      const forCcb = counts('ccb');
      const forCgeb = counts('cgeb');
      if (forCcb === undefined || forCgeb === undefined) return undefined;
      const info = { ...birth, sharedCustody, ccb: forCcb, cgeb: forCgeb };
      const ask = childFields(info, { ccb, cgeb });
      for (const key of ['disabilityTaxCredit', 'birthdayOnFirst'] as const) {
        if (!ask[key] && Object.hasOwn(child, key)) reader.fail(field + '.' + key, 'Leave this answer out. It does not apply.');
      }
      const disabilityTaxCredit = ask.disabilityTaxCredit && reader.choice(child, 'disabilityTaxCredit', field, approvals);
      // The claimant's age is available only in checkBenefitAnswers.
      const birthdayOnFirst = ask.birthdayOnFirst && Object.hasOwn(child, 'birthdayOnFirst')
        && reader.choice(child, 'birthdayOnFirst', field, answers);
      children.push({ ...info, ...(disabilityTaxCredit && { disabilityTaxCredit }), ...(birthdayOnFirst && { birthdayOnFirst }) });
    }
    return { stable: true, ccb, cgeb, children, ...(newcomerInfo && { newcomerInfo }), ...(cgebPartner && { cgebPartner }),
      ...(partnerSplitIncome && { partnerSplitIncome }), ...(under19Exception && { under19Exception }) };
  },
  reasons: () => [], warnings: () => [], feeds: () => [],
};
