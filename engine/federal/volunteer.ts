// Volunteer firefighters' and search and rescue volunteers' amounts, T1 lines 31220 and 31240.
// Labels: 5000-R E (25) page 6. The amount is not printed on the form: see data/2025/federal.json.
import type { Draft } from '../draft';
import type { SupportedTaxInput } from '../input/types';
import type { VolunteerClaim } from '../input/sections/volunteer';
import type { RateFiles } from '../rate-file';
import { federalRates, show, worksheet, type LineAmount } from './worksheet';

const volunteerAmount = (claim: VolunteerClaim, line: string, label: string) =>
  (input: SupportedTaxInput, rateFiles: RateFiles) => (draft: Draft): LineAmount | null => {
    if (input.volunteer?.claim !== claim) return null;
    const amount = federalRates(rateFiles.federal, draft.taxYear).amount('volunteerAmount');
    return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money(line, label, amount.amount,
      `Claim ${show(amount.amount)}`, [{ input: 'volunteer.claim' }, amount]);
  };

export const firefighterAmount = volunteerAmount('firefighter', '31220', 'Volunteer firefighters\' amount (VFA)');
export const searchAndRescueAmount = volunteerAmount('searchAndRescue', '31240', 'Search and rescue volunteers\' amount (SRVA)');
