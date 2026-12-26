// 5000-D1 E (25), page 1, rows 11 and 14, checked 2026-12-23.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf
import { readJoint, type Joint } from './jointInvestments';
import { ZERO, type Cents } from '../../money';
import { join, type Obj, type Reader } from '../reader';
import type { Reason } from '../reason';
import { reasonAt, type Person, type Section } from '../section';

export type DividendsWithoutSlip = Joint & { readonly eligible: Cents; readonly other: Cents };

export const DIVIDENDS_WITHOUT_SLIP_QUESTION =
  'Enter the actual eligible and other than eligible dividends you received from taxable Canadian corporations in 2025 without an information slip. For joint investments, include your share only. Do not enter a taxable or grossed-up amount. Do not enter dividends already on a slip. If you do not know the dividend type, ask the payer before entering it.';

export const DIVIDENDS_UNDER_18: Reason = {
  code: 'DIVIDENDS_UNDER_18', cra: 'T1 lines 12000 and 12010; Form T1206',
  message: 'Dividends for someone under 18 at the end of 2025 are not covered yet.',
};

// Scope restriction in issue #55; CRA line 12000, Loans and transfers of property, and T1206.
export const dividendAgeReasons = (hasDividends: boolean, path: string, person: Person) =>
  hasDividends && person.taxYear - person.birthYear < 18 ? [reasonAt(path, DIVIDENDS_UNDER_18)] : [];

export const dividendsWithoutSlip: Section<DividendsWithoutSlip | null> = {
  none: null,
  read: (reader, raw, path) => {
    if (raw === null) return null;
    if (raw === undefined) return reader.fail(path, 'This is required. Say that there are none if you have no dividends without a slip.');
    const obj = reader.object(raw, path, ['eligible', 'other', 'joint']);
    if (obj === undefined) return undefined;
    const eligible = reader.requiredMoney(obj, 'eligible', path);
    const other = reader.requiredMoney(obj, 'other', path);
    return eligible === undefined || other === undefined ? undefined : { eligible, other, ...readJoint(reader, obj, path) };
  },
  reasons: (value, path, person) => dividendAgeReasons(value !== null && (value.eligible > ZERO || value.other > ZERO), path, person),
  warnings: () => [],
  feeds: () => [], // the lines 12000 and 12010 worksheet works out the taxable amounts
};

export function checkDividendGroups<K extends string>(
  reader: Reader, obj: Obj, path: string, kind: 'T3' | 'T5' | 'T5013',
  dividends: Readonly<Record<K, Cents | null>>, groups: readonly (readonly [K, K, K])[], joint = false,
): void {
  // #227: each owner's share of each box rounds separately. Allow one cent
  // on the two differences only. Keep the ordering and the credit ceiling.
  const tolerance = joint ? 1 : 0;
  // A positive amount needs all three printed boxes in that dividend group (issue #55).
  for (const group of groups) {
    if (group.some(box => (dividends[box] ?? ZERO) > ZERO)) {
      for (const box of group) {
        if (reader.get(obj, box) == null) reader.fail(join(path, box), 'Enter all three boxes in this dividend group, including any zero amount.');
      }
    }
    const [actual, taxable, credit] = group.map(box => dividends[box]);
    // T4015 E (25), chapter 4, pp. 9/11 (checked 2026-12-23): taxable = actual +
    // a non-negative gross-up; either credit method gives no more than the gross-up or actual
    // dividend. These inequalities survive cent rounding on each payment and aggregation.
    // Only these necessary relationships are enforced. No annual percentage equality or fixed
    // cent tolerance: repeated payments and either CRA credit method can round differently.
    if (actual !== null && actual !== undefined && taxable !== null && taxable !== undefined && credit !== null && credit !== undefined) {
      // T4015's 15%/38% gross-ups cannot exceed a non-negative whole-cent payment,
      // even rounded per payment: rounding is monotone and the payment is already whole cents.
      // Adding payments preserves that bound; the alternative credit methods do not change it.
      if (taxable < actual || taxable - actual - tolerance > actual) {
        reader.fail(join(path, group[1]), `These dividend boxes cannot go together. Check the actual and taxable amounts on your ${kind} slip.`);
      }
      if (credit > actual || credit > taxable || (taxable >= actual && credit - tolerance > taxable - actual)) {
        reader.fail(join(path, group[2]), `These dividend boxes cannot go together. Check the dividend tax credit on your ${kind} slip.`);
      }
    }
  }
}
