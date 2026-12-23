// 5000-S6 E (25), pages 1 and 2; CRA CWB eligibility and RC210 pages. Checked 2026-12-23.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf
import federal from '../../../data/2025/federal.json';
import { add, ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import type { Reason } from '../reason';
import { reasonAt, type Section } from '../section';

export type CanadaWorkersBenefitInput = {
  readonly claimBasic: boolean;
  readonly claimDisabilitySupplement: boolean;
  readonly meetsConditions: boolean;
  readonly advancedBasic: Cents;
  readonly advancedDisability: Cents;
};

// Each bullet corresponds to a page 1 condition, with the DTC condition from CRA's eligibility
// page. Spouses, dependants and deceased returns remain blocked by the existing scope questions.
export const CWB_CONDITIONS_QUESTION = [
  'Are all the following statements true? Answer no if you are unsure.',
  '- You were a resident of Canada throughout 2025.',
  '- You earned working income in 2025.',
  '- You were at least 19 years old on December 31, 2025. This claim covers only a single person with no dependants.',
  '- You were not enrolled as a full-time student at a designated educational institution for a total of more than 13 weeks in 2025.',
  '- You were not confined to a prison or similar institution for a period of at least 90 days in 2025.',
  '- You were not exempt from Canadian income tax for any period in 2025 as an officer or servant of another country residing in Canada, such as a diplomat.',
  '- You were not exempt from Canadian income tax for any period in 2025 as a family member living with such a person or as their employee.',
  '- If you are claiming the disability supplement, you were eligible for the disability tax credit for 2025 and the CRA has an approved Form T2201 for you that covers 2025.',
].join('\n');

export const CWB_ADVANCES_QUESTION =
  'Enter the totals from boxes 10 and 11 of all your RC210 slips for 2025, even if you are not claiming either part of the Canada workers benefit. Leave a box blank if you received no amount for it. If you are unsure, check your slips in CRA My Account before continuing.';

export const CWB_CONDITIONS_REASON: Reason = {
  code: 'CWB_CONDITIONS_NOT_MET', cra: 'Schedule 6 page 1; T1 line 45300',
  message: 'A Canada workers benefit claim needs every applicable condition in the question. No estimate is shown. Check the conditions, or say that you are not claiming either part. Still enter any RC210 advance payments.',
};
export const CWB_AGE_REASON: Reason = {
  code: 'CWB_UNDER_19', cra: 'Schedule 6 page 1',
  message: 'A single person with no dependants must be at least 19 at the end of 2025 to claim the Canada workers benefit. Say that you are not claiming either part, but still enter any RC210 advance payments.',
};
export const CWB_EXEMPT_ALLOWANCE_REASON: Reason = {
  code: 'CWB_EXEMPT_ALLOWANCE', cra: 'Schedule 6 page 2, footnote 1; T1 line 10105; T4 box 87',
  message: 'Schedule 6 has an optional choice to include tax-exempt emergency volunteer pay in both working income and adjusted net income. That choice is not covered yet, so a Canada workers benefit claim with T4 box 87 cannot be estimated.',
};

export const claimsCwb = (value: CanadaWorkersBenefitInput | null): boolean =>
  value !== null && (value.claimBasic || value.claimDisabilitySupplement);

function read(reader: Reader, raw: unknown, path: string): CanadaWorkersBenefitInput | null | undefined {
  if (raw === null) return null;
  if (raw === undefined) return reader.fail(path, 'This is required. Say that there is none if you have no claim and no RC210 advance payments.');
  const obj = reader.object(raw, path, ['claimBasic', 'claimDisabilitySupplement', 'meetsConditions', 'advancedBasic', 'advancedDisability']);
  if (obj === undefined) return undefined;
  const claimBasic = reader.boolean(obj, 'claimBasic', path);
  const claimDisabilitySupplement = reader.boolean(obj, 'claimDisabilitySupplement', path);
  const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
  const advancedBasic = reader.optionalMoney(obj, 'advancedBasic', path);
  const advancedDisability = reader.optionalMoney(obj, 'advancedDisability', path);
  if (claimBasic === undefined || claimDisabilitySupplement === undefined || meetsConditions === undefined
    || advancedBasic === undefined || advancedDisability === undefined) return undefined;
  // Both boxes can individually fit while their printed total (row 48) cannot.
  try { add(advancedBasic ?? ZERO, advancedDisability ?? ZERO); }
  catch { return reader.fail(path, 'The total RC210 advance payments are too large. Check the amounts in both boxes.'); }
  return { claimBasic, claimDisabilitySupplement, meetsConditions, advancedBasic: advancedBasic ?? ZERO, advancedDisability: advancedDisability ?? ZERO };
}

export const canadaWorkersBenefit: Section<CanadaWorkersBenefitInput | null> = {
  none: null,
  read,
  reasons: (value, path, person) => !claimsCwb(value) ? [] : [
    ...(value?.meetsConditions === false ? [reasonAt(join(path, 'meetsConditions'), CWB_CONDITIONS_REASON)] : []),
    ...(person.birthYear > Number(federal.values.cwbLatestBirthDate.date.slice(0, 4)) ? [reasonAt(path, CWB_AGE_REASON)] : []),
  ],
  warnings: () => [],
  feeds: () => [],
};
