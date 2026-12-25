// T1212 E (25), rows 1–3. See docs/security-options-2025.md.
import federal from '../../../data/2025/federal.json';
import type { Cents } from '../../money';
import { reasonAt, type Section } from '../section';

const date = (value: string) => new Date(value).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' });
const after = date(federal.values.deferredOptionsAfter.date);
const until = date(federal.values.deferredOptionsUntil.date);

export const DEFERRED_SECURITY_OPTIONS_QUESTIONS = {
  openingBalance: [
    'What balance of deferred security option benefits did the CRA show on your 2024 assessment or reassessment?',
    '- Use Form T1212 only for benefits you previously deferred. Leave this section blank if you have none.',
    '- If unsure, check your notice or ask the CRA before continuing.',
  ].join('\n'),
  benefitsNoLongerDeferred: [
    'How much of that balance relates to securities you sold or otherwise disposed of in 2025?',
    '- Enter the deferred benefit, not the sale price or gain. Enter 0.00 if none.',
    '- If unsure, check your records or ask the CRA before continuing.',
  ].join('\n'),
  meetsConditions: [
    'Is all of this true for your deferred benefits? Answer no if unsure.',
    `- You exercised the options after ${after} and no later than 4 pm Eastern time on ${until}.`,
    '- You acquired common shares of a class listed on a designated stock exchange in Canada or abroad, or units of a mutual fund trust.',
    '- If any benefit came due in 2025, it was because you disposed of the securities. You included all such benefits.',
    '- None of the benefits you entered as due in 2025 are also on a T4 you entered.',
    '- Answer no for a final return after death or if you became a non-resident. Both events bring deferred benefits into income.',
  ].join('\n'),
};

type Deferred = { readonly openingBalance: Cents; readonly benefitsNoLongerDeferred: Cents; readonly meetsConditions: boolean };

export const deferredSecurityOptions: Section<Deferred | null> = {
  none: null,
  read(reader, raw, path, otherYear) {
    if (raw === null) return null;
    const obj = reader.object(raw, path, Object.keys(DEFERRED_SECURITY_OPTIONS_QUESTIONS));
    if (!obj) return undefined;
    const openingBalance = reader.requiredMoney(obj, 'openingBalance', path);
    const benefitsNoLongerDeferred = reader.requiredMoney(obj, 'benefitsNoLongerDeferred', path);
    const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
    if (openingBalance === undefined || benefitsNoLongerDeferred === undefined || meetsConditions === undefined) return undefined;
    if (!otherYear && benefitsNoLongerDeferred > openingBalance) return reader.fail(path + '.benefitsNoLongerDeferred',
      'The benefit on line 2 of Form T1212 cannot exceed the opening balance on line 1. Check your notice and the securities you disposed of.');
    return openingBalance ? { openingBalance, benefitsNoLongerDeferred, meetsConditions } : null;
  },
  reasons: (value, path) => value && !value.meetsConditions ? [reasonAt(path + '.meetsConditions', {
    code: 'DEFERRED_OPTIONS_CONDITIONS', cra: 'Form T1212',
    message: 'Check the option dates, securities and benefits due with the CRA. BrightTax cannot include the same benefit on both a T4 and Form T1212.',
  })] : [],
  warnings: (value, field) => value ? [{ code: 'FILE_T1212', field,
    message: 'File Form T1212 with your return every year you have an outstanding balance, even if you sold nothing. Include it for the year you dispose of the last securities too.',
  }] : [],
  feeds: () => [],
};
