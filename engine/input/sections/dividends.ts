// 5000-D1 E (25), page 1, rows 11 and 14, checked 2026-12-23.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf
import { ZERO, type Cents } from '../../money';
import type { Reason } from '../reason';
import { reasonAt, type Person, type Section } from '../section';

export type DividendsWithoutSlip = { readonly eligible: Cents; readonly other: Cents };

export const DIVIDENDS_WITHOUT_SLIP_QUESTION =
  'Enter the actual eligible and other than eligible dividends you received from taxable Canadian corporations in 2025 without an information slip. Do not enter a taxable or grossed-up amount. Do not enter dividends already on a slip. If you do not know the dividend type, ask the payer before entering it.';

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
    const obj = reader.object(raw, path, ['eligible', 'other']);
    if (obj === undefined) return undefined;
    const eligible = reader.requiredMoney(obj, 'eligible', path);
    const other = reader.requiredMoney(obj, 'other', path);
    return eligible === undefined || other === undefined ? undefined : { eligible, other };
  },
  reasons: (value, path, person) => dividendAgeReasons(value !== null && (value.eligible > ZERO || value.other > ZERO), path, person),
  warnings: () => [],
  feeds: () => [], // the lines 12000 and 12010 worksheet works out the taxable amounts
};
