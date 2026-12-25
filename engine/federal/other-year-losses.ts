// T1 E (25) page 5, T4037 chapter 5 and T1A E (25) Part 2. Checked 2026-12-24.
// See docs/other-year-losses-2025.md. Schedule 3 already applied the inclusion rate.
import type { LineCalculation } from '../draft';
import { EntryError } from '../entry-error';
import type { SupportedTaxInput } from '../input/types';
import { ZERO } from '../money';
import { UnsupportedError } from '../unsupported-error';
import { show, worksheet } from './worksheet';

const field = 'netCapitalLosses.claimed';

export function otherYearLosses(input: SupportedTaxInput): LineCalculation {
  return draft => {
    const loss = input.netCapitalLosses;
    if (!loss?.claimed) return null;
    const gains = draft.find('T1', '12700');
    if (!gains || loss.claimed > gains.amount) {
      throw new EntryError(field, 'The claim exceeds your taxable capital gains on line 12700. Enter zero if you have no taxable gains.');
    }

    // Only lines 25000 and 25300 can enter 25700 in scope. A loss in income can mask overflow.
    const payments = draft.find('T1', '25000')?.amount ?? ZERO;
    const total = BigInt(payments) + BigInt(loss.claimed);
    if (total > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new EntryError(field, 'The deductions on lines 25000 and 25300 are too large together. Check both entries.');
    }

    // T1A B includes 25300. If D − E − C was already negative, leave the original
    // rental and business stops in place. Only suggest a smaller claim if it can help.
    const before = BigInt(draft.get('T1', '23400').amount) - BigInt(draft.get('T1', '23500').amount);
    if (before >= BigInt(payments) && before < total) {
      const rental = draft.find('T1', '12600')?.amount ?? ZERO;
      const business = input.selfEmployment ? draft.get('T1', '27').amount : ZERO;
      if (rental < ZERO || business < ZERO) throw new UnsupportedError({
        code: rental < ZERO ? 'RENTAL_LOSS_CARRY' : 'BUSINESS_LOSS_CARRY', field, cra: 'Form T1A Part 2',
        message: 'This claim combined with a rental or business loss may create a non-capital loss to carry over. Check Form T1A. To get past this check, claim less on line 25300 so lines 25000 and 25300 together do not exceed your net income on line 23600.',
      });
    }

    return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('25300', 'Net capital losses of other years',
      loss.claimed, `You chose ${show(loss.claimed)}. The limit is the lesser of your unused losses (${show(loss.available)}) and line 12700 (${show(gains.amount)}).`,
      [{ input: field }, { input: 'netCapitalLosses.available' }, { input: 'netCapitalLosses.meetsConditions' }, gains]);
  };
}
