// 5008-C E (25), page 2, rows 43 to 50. Checked 2026-12-23.
import type { Draft } from '../draft';
import { EntryError } from '../entry-error';
import { addLines, ratesFor, show, worksheet, type LineAmount } from '../federal/worksheet';
import type { SupportedTaxInput } from '../input/types';
import { add, floorAtZero, minCents, subtract, ZERO } from '../money';
import { applyRate } from '../rate';
import type { RateFiles } from '../rate-file';

export const skMedicalExpenses = (input: SupportedTaxInput, files: RateFiles) => (draft: Draft): LineAmount | null => {
  if ((input.medicalExpenses?.expenses ?? ZERO) === ZERO) return null;
  const s = worksheet(draft.taxYear, 'SK428', undefined, draft.lines);
  const rates = ratesFor('saskatchewan', files.saskatchewan, draft.taxYear);
  const medical = draft.get('T1', '33099');
  const net = draft.get('T1', '23600');
  const l43 = s.money('58689', 'Amount from line 33099 of your return', medical.amount, 'T1 line 33099; the same expenses and 12-month period', [medical]);
  const l44 = s.money('44', 'Amount from line 23600 of your return', net.amount, 'T1 line 23600', [net]);
  const rate = rates.rate('medicalIncomeRate');
  const l46 = s.money('46', 'Line 44 multiplied by the percentage from line 45', applyRate(l44.amount, rate.rate), `${show(l44.amount)} times ${rate.rate.text}`, [l44, rate]);
  const maximum = rates.amount('medicalIncomeMaximum');
  const l47 = s.money('47', 'Enter whichever is less: $2,681 or the amount on line 46.', minCents(maximum.amount, l46.amount), `Lesser of ${show(maximum.amount)} and ${show(l46.amount)}`, [maximum, l46]);
  const l48 = s.money('48', 'Line 43 minus line 47 (if negative, enter "0")', floorAtZero(subtract(l43.amount, l47.amount)), `${show(l43.amount)} minus ${show(l47.amount)}, not below zero`, [l43, l47]);
  try { add(draft.get('SK428', '42').amount, l48.amount); }
  catch { throw new EntryError('medicalExpenses.expenses', 'The medical expenses make the provincial credit total too large. Check the amount.'); }
  return addLines(s, '58769', 'Line 48 plus line 49', [l48]);
};
