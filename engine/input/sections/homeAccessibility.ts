// Home accessibility expenses, T1 line 31285 and Federal Worksheet 5000-D1 page 4.
// Conditions, checked 2026-12-23: canada.ca "Line 31285 - Home accessibility expenses"
// https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31285-home-accessibility-expenses.html
import { cents, minCents, ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import type { Reason } from '../reason';
import { reasonAt, type Section } from '../section';

export type HomeAccessibilityInput = {
  readonly expenses: Cents; // line 1: total eligible expenses for the dwelling(s) in 2025
  readonly claimedByOthers: Cents; // line 3: claimed on line 31285 by other qualifying/eligible individuals
  readonly meetsConditions: boolean;
};

// 2025 printed maximum for input validation (checkInput has no access to rate files; tested
// against data/2025/federal.json in tests/data/home-adoption-2025.test.ts).
// 5000-D1 E (25) page 4, Line 31285, line 2.
export const HOME_ACCESSIBILITY_MAX_2025 = cents(2_000_000);

export const HOME_ACCESSIBILITY_EXPENSES_QUESTION =
  'Enter the total eligible home accessibility expenses paid or incurred in 2025 for the eligible dwelling, including all applicable taxes, before the $20,000.00 annual limit. If the qualifying individual had more than one eligible dwelling in 2025, include the eligible expenses for all of them. Enter "0.00" if there were none.';

export const HOME_ACCESSIBILITY_CLAIMED_BY_OTHERS_QUESTION =
  'Enter the total amount claimed on line 31285 by other qualifying individuals and eligible individuals living in the same eligible dwelling. This cannot be more than the lesser of your total eligible expenses and $20,000.00. Enter "0.00" if no one else is claiming an amount for the dwelling.';

// The yes or no question behind meetsConditions.
export const HOME_ACCESSIBILITY_CONDITIONS_QUESTION =
  'Answer yes only if all of this is true for the expenses you entered. You are a qualifying individual (eligible for the disability tax credit at any time in 2025, or 65 or older at the end of 2025), or an eligible individual claiming for a qualifying individual. An eligible individual is: (1) their spouse or common-law partner; (2) a parent, grandparent, child (including the child\'s spouse or common-law partner), grandchild, brother, sister, aunt, uncle, nephew or niece of the qualifying individual or of their spouse or common-law partner who claimed the eligible dependant amount or Canada caregiver amount for them, or could have claimed it if the qualifying individual had no income, had been 18 or older in 2025 (if a child), was not married or in a common-law partnership (for the eligible dependant amount), or was 65 or older without the disability tax credit and dependent because of mental or physical infirmity (for the Canada caregiver amount for other infirm dependants); or (3) if (2) does not apply, someone entitled to claim the disability amount for them, or who would be entitled if neither they nor their spouse or common-law partner claimed it. The expenses are for a qualifying renovation to an eligible dwelling in Canada owned alone or jointly and ordinarily inhabited (or expected to be) in 2025 by the qualifying individual, or owned alone or jointly by you and ordinarily inhabited (or expected to be) in 2025 by both you and the qualifying individual when they did not own and ordinarily inhabit another housing unit in Canada throughout 2025 (including a co-operative housing share giving the right to inhabit the unit). The renovation is enduring and integral to the dwelling (or its land up to half a hectare) and either lets the qualifying individual gain access to or be mobile or functional in the dwelling, or reduces their risk of harm inside or in gaining access to it. The expenses were paid or incurred in 2025 for work performed and goods acquired in 2025, with acceptable receipts, invoices or statements showing proof of payment. You did not include the value of your own labour or tools, or goods or services from a related person who is not registered for GST/HST. If part of the dwelling earns business or rental income, you included only the personal-use portion. You did not include items that can be used independently of the renovation, routine or annual repairs or maintenance, household appliances, electronic home-entertainment devices, housekeeping, security monitoring, gardening or outdoor maintenance, financing costs, or renovations done mainly to increase or maintain the dwelling\'s value.';

export const HOME_ACCESSIBILITY_CONDITIONS_REASON: Reason = {
  code: 'HOME_ACCESSIBILITY_CONDITIONS_NOT_MET', cra: 'T1 line 31285; 5000-D1 Line 31285',
  message: 'Home accessibility expenses require meeting every condition in the question. No estimate is shown. Enter only eligible expenses that meet them all, or say that you have no claim.',
};

const KEYS = ['expenses', 'claimedByOthers', 'meetsConditions'];

function read(reader: Reader, raw: unknown, path: string, otherYear: boolean): HomeAccessibilityInput | null | undefined {
  if (raw === null) return null;
  if (raw === undefined) return reader.fail(path, 'This is required. Say that there are none if you have no home accessibility expenses.');
  const obj = reader.object(raw, path, KEYS);
  if (obj === undefined) return undefined;
  const expenses = reader.requiredMoney(obj, 'expenses', path);
  const claimedByOthers = reader.requiredMoney(obj, 'claimedByOthers', path);
  const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
  // 5000-D1 Line 31285 row 4 has no "if negative, enter 0", so line 3 cannot exceed line 2.
  if (!otherYear && expenses !== undefined && claimedByOthers !== undefined) {
    if (claimedByOthers > minCents(expenses, HOME_ACCESSIBILITY_MAX_2025)) {
      reader.fail(join(path, 'claimedByOthers'), 'The amount claimed by others cannot be more than the lesser of your eligible expenses and $20,000.00 (Federal Worksheet, Line 31285, line 2).');
    }
  }
  if (expenses === undefined || claimedByOthers === undefined || meetsConditions === undefined) return undefined;
  return { expenses, claimedByOthers, meetsConditions };
}

export const homeAccessibility: Section<HomeAccessibilityInput | null> = {
  none: null,
  read,
  reasons: (value, path) =>
    (value !== null && value.expenses > ZERO && !value.meetsConditions
      ? [reasonAt(join(path, 'meetsConditions'), HOME_ACCESSIBILITY_CONDITIONS_REASON)]
      : []),
  warnings: () => [],
  feeds: () => [], // added calculation works out 5000-D1 Line 31285 and T1 31285
};
