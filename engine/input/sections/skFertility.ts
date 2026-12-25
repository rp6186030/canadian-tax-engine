// Saskatchewan fertility treatment tax credit, Form SK479 line 61268 and T1 line 47900. Conditions,
// checked 2026-12-23:
// Form SK479, 5008-TC E (25)
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-tc/5008-tc-25e.pdf
// 5008-PC, "Saskatchewan Fertility Treatment Tax Credit (FTTC)"
// https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html
import { ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import type { Reason } from '../reason';
import { reasonAt, type Section } from '../section';

export type SkFertilityInput = {
  readonly expenses: Cents; // Form SK479 line 61268
  readonly meetsConditions: boolean;
};

// The yes or no question behind meetsConditions.
export const SK_FERTILITY_CONDITIONS_QUESTION = [
  'Answer yes only if all of this is true for the expenses you entered.',
  'You were a resident of Saskatchewan at the end of 2025.',
  'You or your spouse or common-law partner paid the expenses for fertility treatments or surrogacy.',
  'You have never claimed the Saskatchewan fertility treatment tax credit before (only one lifetime claim per individual is allowed).',
  'You are not splitting this claim with a spouse or common-law partner.',
  'The expenses are eligible medical expenses that you or your spouse or common-law partner can claim on line 33099 of your return.',
  'All fees were paid to a health care professional, a donor bank, a public or licensed clinic, or a public or licensed hospital within Saskatchewan.',
  'All of the expenses were paid within one 12-month period ending in 2025.',
  'None of the expenses are eligible for reimbursement under a private insurance or similar health care plan.',
  'None of the expenses are for travel costs or for reversing a vasectomy or tubal ligation.',
  'You did not go bankrupt in 2025.',
].join(' ');

export const SK_FERTILITY_CONDITIONS_REASON: Reason = {
  code: 'SK_FERTILITY_CONDITIONS_NOT_MET', cra: 'SK479 line 61268; T1 line 47900',
  message: 'The Saskatchewan fertility treatment tax credit needs every condition in the question. No estimate is shown. Enter only expenses that meet them all, or say that you have no claim.',
};

function read(reader: Reader, raw: unknown, path: string): SkFertilityInput | null | undefined {
  if (raw === null) return null;
  if (raw === undefined) return reader.fail(path, 'This is required. Say that there is none if you have no fertility treatment claim.');
  const obj = reader.object(raw, path, ['expenses', 'meetsConditions']);
  if (obj === undefined) return undefined;
  const expenses = reader.requiredMoney(obj, 'expenses', path);
  const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
  return expenses === undefined || meetsConditions === undefined ? undefined : { expenses, meetsConditions };
}

export const skFertility: Section<SkFertilityInput | null> = {
  none: null,
  read,
  reasons: (value, path) =>
    (value !== null && value.expenses > ZERO && !value.meetsConditions
      ? [reasonAt(join(path, 'meetsConditions'), SK_FERTILITY_CONDITIONS_REASON)]
      : []),
  warnings: () => [],
  feeds: () => [], // Form SK479 works out T1 line 47900
};
