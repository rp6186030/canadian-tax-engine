// Saskatchewan volunteer amounts, SK428 lines 58315 to 58317. Labels: 5008-C E (25) page 2. The
// amount and the rule that ties lines 58315 and 58316 to the federal claim are from 5008-PC.
import type { Draft } from '../draft';
import { ratesFor, show, worksheet, type LineAmount } from '../federal/worksheet';
import type { SupportedTaxInput } from '../input/types';
import type { RateFiles } from '../rate-file';

const amountOf = (rateFiles: RateFiles, draft: Draft) =>
  ratesFor('saskatchewan', rateFiles.saskatchewan, draft.taxYear).amount('volunteerAmount');
const sk428 = (draft: Draft) => worksheet(draft.taxYear, 'SK428', undefined, draft.lines);

// Entered if the federal line beside it was claimed.
const followsFederal = (federalLine: string, line: string, label: string) =>
  (_input: SupportedTaxInput, rateFiles: RateFiles) => (draft: Draft): LineAmount | null => {
    const federal = draft.find('T1', federalLine);
    if (federal === null) return null;
    const amount = amountOf(rateFiles, draft);
    return sk428(draft).money(line, label, amount.amount,
      `Line ${federalLine} of your return is claimed, so enter ${show(amount.amount)}`, [federal, amount]);
  };

export const skFirefighterAmount = followsFederal('31220', '58315', 'Volunteer firefighters\' amount');
export const skSearchAndRescueAmount = followsFederal('31240', '58316', 'Search and rescue volunteers\' amount');

export const skMedicalResponderAmount = (input: SupportedTaxInput, rateFiles: RateFiles) => (draft: Draft): LineAmount | null => {
  if (input.volunteer?.claim !== 'medicalFirstResponder') return null;
  const amount = amountOf(rateFiles, draft);
  return sk428(draft).money('58317', 'Volunteer emergency medical first responders\' amount', amount.amount,
    `Claim ${show(amount.amount)}`, [{ input: 'volunteer.claim' }, amount]);
};
