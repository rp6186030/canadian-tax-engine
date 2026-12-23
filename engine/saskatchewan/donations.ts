// SK428 (5008-C E (25)), page 2, rows 54 to 56. Checked 2026-12-23.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf
import type { Draft } from '../draft';
import { addLines, ratesFor, show, worksheet, type LineAmount } from '../federal/worksheet';
import type { SupportedTaxInput } from '../input/types';
import { applyRate } from '../rate';
import type { RateFiles } from '../rate-file';

export const saskatchewanDonations = (_input: SupportedTaxInput, rateFiles: RateFiles) => (draft: Draft): LineAmount | null => {
  if (draft.find('T1', '34900') === null) return null;
  const rates = ratesFor('saskatchewan', rateFiles.saskatchewan, draft.taxYear);
  const s = worksheet(draft.taxYear, 'SK428', undefined, draft.lines);
  const row = (line: string, source: string, id: string) => {
    const base = draft.get('Schedule 9', source);
    const rate = rates.rate(id);
    return s.money(line, `Amount from line ${source} of your federal Schedule 9`, applyRate(base.amount, rate.rate),
      `${show(base.amount)} times ${rate.rate.text}`, [base, rate]);
  };
  const l54 = row('54', '13', 'donationsFirstRate');
  const l55 = row('55', '14', 'donationsMainRate');
  return addLines(s, '58969', 'Line 54 plus line 55', [l54, l55]);
};
