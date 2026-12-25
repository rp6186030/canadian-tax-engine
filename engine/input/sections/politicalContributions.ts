// Political contributions for T1 line 40900 and SK428 line 63554: the eligible amounts on official
// receipts for 2025. Federal receipts can be from either partner. SK uses only the contributor’s receipts.
import { cents, ZERO, type Cents } from '../../money';
import type { Reader } from '../reader';
import type { Section } from '../section';

export type PoliticalContributionsInput = {
  readonly federal: Cents;
  readonly saskatchewan: Cents;
};

// "Official receipts can be issued only for contributions of at least $25."
// 5008-PC, Saskatchewan tax information for 2025, line 72 (form row 73), checked 2026-12-22.
// https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html
// Here and not in data/, because warnings have no access to the rate files.
const SK_MINIMUM_RECEIPTED_CONTRIBUTION = cents(2500);

function read(reader: Reader, raw: unknown, path: string): PoliticalContributionsInput | null | undefined {
  if (raw === null) return null;
  if (raw === undefined) return reader.fail(path, 'This is required. Say that there are none if you made no political contributions.');
  const obj = reader.object(raw, path, ['federal', 'saskatchewan']);
  if (obj === undefined) return undefined;
  const federal = reader.requiredMoney(obj, 'federal', path);
  const saskatchewan = reader.requiredMoney(obj, 'saskatchewan', path);
  return federal === undefined || saskatchewan === undefined ? undefined : { federal, saskatchewan };
}

export const politicalContributions: Section<PoliticalContributionsInput | null> = {
  none: null,
  read,
  reasons: () => [],
  // A warning only: an advantage can bring the eligible amount below the contribution.
  warnings: (value, path) => (value !== null && value.saskatchewan > ZERO && value.saskatchewan < SK_MINIMUM_RECEIPTED_CONTRIBUTION
    ? [{
      code: 'SK_POLITICAL_UNDER_25', field: `${path}.saskatchewan`,
      message: 'Your Saskatchewan political contributions are under $25. Check your official receipt, because receipts are issued only for contributions of at least $25.',
    }]
    : []),
  feeds: () => [], // the worksheets work out lines 40900 and 63554
};
