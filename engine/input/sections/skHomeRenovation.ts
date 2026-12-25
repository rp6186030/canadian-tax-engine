// Saskatchewan home renovation expenses, Schedule SK(S12) and SK428 line 58340. Conditions, checked
// 2026-12-23:
// Schedule SK(S12), 5008-S12 E (25)
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s12/5008-s12-25e.pdf
// 5008-PC, "Line 58340 – Home renovation expenses"
// https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html
// Government of Saskatchewan, Home Renovation Tax Credit
// https://www.saskatchewan.ca/Residents/Taxes-and-Investments/Tax-Credits/Home-Renovation-Tax-Credit
import { ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import type { Reason } from '../reason';
import { reasonAt, type Section } from '../section';

export type SkHomeRenovationInput = {
  readonly expenses: Cents; // total eligible expenses paid or incurred, before the line 1 maximum
  readonly claimedByOthers: Cents; // Schedule SK(S12) line 4
  readonly allFamilyMembers65OrOlder: boolean; // Schedule SK(S12) footnote (1)
  readonly meetsConditions: boolean;
};

// The yes or no question behind meetsConditions.
export const SK_HOME_RENOVATION_CONDITIONS_QUESTION = [
  'Answer yes only if all of this is true for the expenses you entered.',
  'At the time of the renovations, you owned, alone or jointly with another person, an eligible dwelling (a house, cottage, condominium unit, or a housing unit or share in a co-operative housing corporation) that was your principal residence in Saskatchewan.',
  'You or an eligible family member paid or incurred the expenses between October 1, 2024 and December 31, 2025, and no third party paid them directly. You entered the family’s total eligible expenses before the limit and the part of line 3 claimed by other eligible family members, including your partner. If unsure, answer no.',
  'The expenses were for improvements of an enduring nature that are integral to your principal residence or the land needed to use and enjoy it.',
  'For a condominium or co-operative housing corporation, the expenses are only for your unit or your share of common areas.',
  'If you earn business or rental income from part of the property, the expenses include only renovations to personal-use areas and the personal-use share of renovations to the property as a whole.',
  'None of the expenses are for annual, recurring or routine repairs, maintenance or services, furniture, appliances, hot tubs, audio or visual electronics, tools, carpet or house cleaning, maintenance contracts, or financing costs.',
  'Any goods or services provided by someone related to you came from a person registered for GST/HST.',
  'You did not go bankrupt in 2025.',
].join(' ');

// The yes or no question behind allFamilyMembers65OrOlder.
export const SK_HOME_RENOVATION_SENIOR_QUESTION = [
  'Were you and all eligible family members 65 years of age or older at the end of 2025?',
  'An eligible family member is you, your spouse or common-law partner, and any child of either of you who was under 18 at the end of 2025.',
  'Do not count a child who was married, in a common-law relationship or a parent at any time during the eligibility period (October 1, 2024 to December 31, 2025).',
].join(' ');

export const SK_HOME_RENOVATION_CONDITIONS_REASON: Reason = {
  code: 'SK_HOME_RENOVATION_CONDITIONS_NOT_MET', cra: 'SK428 line 58340; Schedule SK(S12)',
  message: 'Saskatchewan home renovation expenses need every condition in the question. No estimate is shown. Enter only expenses that meet them all, or say that you have no claim.',
};

const KEYS = ['expenses', 'claimedByOthers', 'allFamilyMembers65OrOlder', 'meetsConditions'];

function read(reader: Reader, raw: unknown, path: string, otherYear: boolean): SkHomeRenovationInput | null | undefined {
  if (raw === null) return null;
  if (raw === undefined) return reader.fail(path, 'This is required. Say that there is none if you have no home renovation claim.');
  const obj = reader.object(raw, path, KEYS);
  if (obj === undefined) return undefined;
  const expenses = reader.requiredMoney(obj, 'expenses', path);
  const claimedByOthers = reader.requiredMoney(obj, 'claimedByOthers', path);
  const allFamilyMembers65OrOlder = reader.boolean(obj, 'allFamilyMembers65OrOlder', path);
  const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
  if (expenses === undefined || claimedByOthers === undefined
    || allFamilyMembers65OrOlder === undefined || meetsConditions === undefined) {
    return undefined;
  }
  // Schedule SK(S12) line 4 is the part of line 3 claimed by other eligible family members, so it
  // cannot exceed the eligible expenses entered when expenses are above zero.
  if (!otherYear && expenses > ZERO && claimedByOthers > expenses) {
    reader.fail(
      join(path, 'claimedByOthers'),
      'The amount claimed by other eligible family members cannot be more than the total eligible expenses entered (Schedule SK(S12) line 4).',
    );
  }
  return { expenses, claimedByOthers, allFamilyMembers65OrOlder, meetsConditions };
}

export const skHomeRenovation: Section<SkHomeRenovationInput | null> = {
  none: null,
  read,
  reasons: (value, path) =>
    (value !== null && value.expenses > ZERO && !value.meetsConditions
      ? [reasonAt(join(path, 'meetsConditions'), SK_HOME_RENOVATION_CONDITIONS_REASON)]
      : []),
  warnings: () => [],
  feeds: () => [], // Schedule SK(S12) works out SK428 line 58340
};
