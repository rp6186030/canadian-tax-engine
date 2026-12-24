// Federal home buyers' amount (T1 line 31270) and Saskatchewan first-time home buyers' amount
// (SK428 line 58357). Conditions, checked 2026-12-23:
// canada.ca "Line 31270 - Home buyers' amount"
// https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31270-home-buyers-amount.html
// 5008-PC, "Line 58357 - First-time home buyers' amount"
// https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html
import { cents, ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import type { Reason } from '../reason';
import { reasonAt, type Section } from '../section';
import type { UnsupportedReason } from '../types';

export type HomeBuyersInput = {
  readonly federal: Cents; // this person's share, up to $10,000.00
  readonly saskatchewan: Cents; // this person's share, up to $15,000.00
  readonly meetsFederalConditions: boolean;
  readonly meetsSaskatchewanConditions: boolean;
};

// 2025 printed maximums for input validation (checkInput has no access to rate files; tested
// against data/2025/*.json in tests/data/home-adoption-2025.test.ts).
// 5000-R E (25) page 6, row 93 (line 31270) and 5008-C E (25) page 2, row 30 (line 58357).
export const FEDERAL_HOME_BUYERS_MAX_2025 = cents(1_000_000);
export const SK_HOME_BUYERS_MAX_2025 = cents(1_500_000);

export const HOME_BUYERS_FEDERAL_AMOUNT_QUESTION =
  'Enter your share of the federal home buyers\' amount, up to $10,000.00. If more than one eligible buyer bought the same home, you can split the claim, but the combined total for that home cannot be more than $10,000.00. Enter "0.00" if you are not claiming the federal amount.';

export const HOME_BUYERS_SK_AMOUNT_QUESTION =
  'Enter your share of the Saskatchewan first-time home buyers\' amount, up to $15,000.00. If more than one eligible buyer bought the same home, you can split the claim, but the combined total for that home cannot be more than $15,000.00. Enter "0.00" if you are not claiming the Saskatchewan amount.';

// The yes or no question behind meetsFederalConditions.
export const HOME_BUYERS_FEDERAL_CONDITIONS_QUESTION = [
  'Do you meet all the conditions that apply to you? Answer no if you are unsure.',
  '- You or your spouse or common-law partner acquired a qualifying home in Canada in 2025. It can be an existing home or one under construction, such as a house, townhouse, mobile home, condo or apartment. A co-operative share must give the buyer ownership and an equity interest. A right to tenancy alone does not qualify.',
  '- The home is registered in your name or your spouse’s or common-law partner’s name under the applicable land registration system.',
  '- You did not live in another home in Canada or abroad that you or your spouse or common-law partner owned in 2025 or in the four preceding years (2021 to 2024). The disability exception is explained below.',
  '- The previous ownership test does not apply if you qualify for the disability tax credit for 2025 or you acquired the home for a related person who qualifies for that credit for 2025.',
  '- To use this exception, the purchase must let the person with the disability live in a home that is more accessible or better suited to their needs.',
  '- You intend that you, or the related person with a disability, will occupy the home as a principal place of residence no later than one year after it is acquired.',
  '- Only eligible people may split the claim. Together, they can claim up to $10,000.',
].join('\n');

// The yes or no question behind meetsSaskatchewanConditions.
// The four-year rule in 5008-PC is read separately from the federal rule.
export const HOME_BUYERS_SK_CONDITIONS_QUESTION = [
  'Do you meet all the conditions that apply to you? Answer no if you are unsure.',
  '- You meet the rules for the federal home buyers\' amount (line 31270).',
  '- The qualifying home is located in Saskatchewan and is registered in your name or your spouse’s or common-law partner’s name with the Land Titles Registry.',
  '- You did not previously own another home during 2025 or in any of the previous four years (2021 to 2024).',
  '- You occupy the home within one year of purchase.',
  '- You did not receive a loan through the Graduate Retention Program First Home Plan.',
  '- Only eligible people may split the claim. Together, they can claim up to $15,000.',
].join('\n');

export const HOME_BUYERS_FEDERAL_CONDITIONS_REASON: Reason = {
  code: 'HOME_BUYERS_FEDERAL_CONDITIONS_NOT_MET', cra: 'T1 line 31270; SK428 line 58357',
  message: 'The home buyers\' amount requires meeting every federal condition in the question (Saskatchewan line 58357 also requires meeting the line 31270 rules). No estimate is shown. Enter "0.00" or say that you have no claim if you do not meet them.',
};

export const HOME_BUYERS_SK_CONDITIONS_REASON: Reason = {
  code: 'HOME_BUYERS_SK_CONDITIONS_NOT_MET', cra: 'SK428 line 58357',
  message: 'The Saskatchewan first-time home buyers\' amount requires meeting every Saskatchewan condition in the question. No estimate is shown. Enter "0.00" for the Saskatchewan amount if you do not meet them.',
};

const KEYS = ['federal', 'saskatchewan', 'meetsFederalConditions', 'meetsSaskatchewanConditions'];

function read(reader: Reader, raw: unknown, path: string, otherYear: boolean): HomeBuyersInput | null | undefined {
  if (raw === null) return null;
  if (raw === undefined) return reader.fail(path, 'This is required. Say that there is none if you have no home buyers\' claim.');
  const obj = reader.object(raw, path, KEYS);
  if (obj === undefined) return undefined;
  const federal = reader.requiredMoney(obj, 'federal', path);
  const saskatchewan = reader.requiredMoney(obj, 'saskatchewan', path);
  const meetsFederalConditions = reader.boolean(obj, 'meetsFederalConditions', path);
  const meetsSaskatchewanConditions = reader.boolean(obj, 'meetsSaskatchewanConditions', path);
  if (!otherYear) {
    if (federal !== undefined && federal > FEDERAL_HOME_BUYERS_MAX_2025) {
      reader.fail(join(path, 'federal'), 'The federal home buyers\' amount cannot be more than $10,000.00 (T1 line 31270).');
    }
    if (saskatchewan !== undefined && saskatchewan > SK_HOME_BUYERS_MAX_2025) {
      reader.fail(join(path, 'saskatchewan'), 'The Saskatchewan first-time home buyers\' amount cannot be more than $15,000.00 (Form SK428, line 58357).');
    }
  }
  if (federal === undefined || saskatchewan === undefined
    || meetsFederalConditions === undefined || meetsSaskatchewanConditions === undefined) {
    return undefined;
  }
  return { federal, saskatchewan, meetsFederalConditions, meetsSaskatchewanConditions };
}

function reasonsFor(value: HomeBuyersInput | null, path: string): UnsupportedReason[] {
  if (value === null) return [];
  const found: UnsupportedReason[] = [];
  if ((value.federal > ZERO || value.saskatchewan > ZERO) && !value.meetsFederalConditions) {
    found.push(reasonAt(join(path, 'meetsFederalConditions'), HOME_BUYERS_FEDERAL_CONDITIONS_REASON));
  }
  if (value.saskatchewan > ZERO && !value.meetsSaskatchewanConditions) {
    found.push(reasonAt(join(path, 'meetsSaskatchewanConditions'), HOME_BUYERS_SK_CONDITIONS_REASON));
  }
  return found;
}

export const homeBuyers: Section<HomeBuyersInput | null> = {
  none: null,
  read,
  reasons: reasonsFor,
  warnings: () => [],
  feeds: () => [], // added calculations work out T1 31270 and SK428 58357
};
