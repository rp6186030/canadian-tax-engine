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
  'Enter the total eligible home accessibility expenses paid or incurred in 2025 for the eligible dwelling, including all applicable taxes, before the $20,000.00 annual limit. Only one dwelling can qualify for a qualifying individual at a time. If different dwellings qualified at different times in 2025, include the eligible expenses for each, subject to one annual limit of $20,000. For a condominium or co-operative housing corporation, enter only your share of eligible common-area expenses. Do not subtract federal, provincial or territorial government grants, forgivable loans or tax credits, and generally do not subtract reasonable vendor or manufacturer rebates or incentives. The $20,000.00 limit applies per qualifying individual across all eligible dwellings in 2025 and is also shared per eligible dwelling when more than one qualifying individual lives there. Enter "0.00" if there were none.';

export const HOME_ACCESSIBILITY_CLAIMED_BY_OTHERS_QUESTION =
  'Enter the total amount claimed on line 31285 by other qualifying individuals and eligible individuals living in the same eligible dwelling. The combined claim for the dwelling (and for any one qualifying individual across moves in 2025) cannot be more than $20,000.00, and this entry cannot be more than the lesser of your total eligible expenses and $20,000.00. Enter "0.00" if no one else is claiming an amount for the dwelling.';

// The yes or no question behind meetsConditions, broken into claimant, dwelling and expense checks.
export const HOME_ACCESSIBILITY_CONDITIONS_QUESTION = [
  'Answer yes only if every condition below is true for the expenses you entered.',
  'Claimant: You are either a qualifying individual (eligible for the disability tax credit at any time in 2025, or 65 years of age or older at the end of 2025) or an eligible individual claiming for a qualifying individual. An eligible individual is: (1) the qualifying individual\'s spouse or common-law partner; (2) a parent, grandparent, child (including the child\'s spouse or common-law partner), grandchild, brother, sister, aunt, uncle, nephew or niece of the qualifying individual or of their spouse or common-law partner who claimed the amount for an eligible dependant, the Canada caregiver amount for spouse or common-law partner, or eligible dependant age 18 or older, or the Canada caregiver amount for other infirm dependants age 18 or older for the qualifying individual — or could have claimed one of those amounts if the qualifying individual had no income, had been 18 or older in 2025 (if a child), was not married or in a common-law partnership (for the eligible dependant amount), or was 65 or older at the end of 2025 without eligibility for the disability tax credit and was dependent on you because of mental or physical infirmity (for the Canada caregiver amount for other infirm dependants age 18 or older); or (3) if (2) does not apply, someone who is entitled to claim the disability amount for the qualifying individual, or would be entitled to if no amount was claimed for 2025 by the qualifying individual or their spouse or common-law partner.',
  'Dwelling: The expenses are for an eligible dwelling in Canada owned alone or jointly by the qualifying individual and ordinarily inhabited (or expected to be ordinarily inhabited) in 2025 by the qualifying individual, or owned alone or jointly by you and ordinarily inhabited (or expected to be ordinarily inhabited) in 2025 by both you and the qualifying individual when the qualifying individual did not, throughout 2025, own (alone or jointly) and ordinarily inhabit another housing unit in Canada. A share of the capital stock of a co-operative housing corporation counts only if it was acquired for the sole purpose of acquiring the right to inhabit the housing unit owned by the corporation. Land under the dwelling and adjacent land up to half a hectare (1.24 acres) counts as part of the dwelling. Only one dwelling can qualify for the qualifying individual at a time. If different dwellings qualified at different times in 2025, include the eligible expenses for each, subject to one annual limit of $20,000, and that $20,000 limit is also shared per eligible dwelling when more than one qualifying individual lives there.',
  'Renovation and expenses: The renovation or alteration is enduring and integral to the dwelling (not an item that will not become a permanent part of it) and either allows the qualifying individual to gain access to or be mobile or functional within the dwelling, or reduces their risk of harm within the dwelling or in gaining access to it. The expenses were paid or incurred in 2025 for work performed and goods acquired in 2025, and are backed by itemized agreements, invoices or receipts that identify the supplier (including business address and GST/HST number if applicable), the work or goods (including the address where work was done), the dates and the amounts, plus other proof of payment if the records do not show payment in full (and, where applicable, a statement from the condominium or co-operative housing corporation signed by an authorized individual). For a condominium or co-operative housing corporation, you included only your share of eligible common-area expenses. You did not include the value of your own labour or tools for work you did yourself, and you did not include goods or services provided by a person related to either the qualifying individual or the eligible individual unless that person is registered for GST/HST under the Excise Tax Act. If part of the dwelling is used to earn business or rental income, you included only the personal-use portion (dividing whole-dwelling or common-area costs between personal and income-earning use). You did not include property that can be used independently of the renovation, annual, recurring or routine repairs or maintenance, household appliances, electronic home-entertainment devices, housekeeping, security monitoring, gardening, outdoor maintenance or similar services, financing costs, or renovations done mainly to increase or maintain the dwelling\'s value. Government assistance (grants, forgivable loans or tax credits) does not reduce eligible expenses, and reasonable vendor or manufacturer rebates or incentives generally do not reduce them either.',
].join('\n');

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
