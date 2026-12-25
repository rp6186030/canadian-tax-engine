// Guide T4002 chapter 5 and T1A E (25) Parts 2–4. See docs/farm-loss-2025.md.
import federal from '../../data/2025/federal.json';
import type { Draft } from '../draft';
import { farmConditionsReason, type Farm } from '../input/sections/farming';
import type { Warning } from '../input/types';
import { add, subtract, ZERO } from '../money';
import { applyRate } from '../rate';
import type { RateFile } from '../rate-file';
import { UnsupportedError } from '../unsupported-error';
import { federalRates, show, worksheet, type LineAmount, type Source, type Worksheet } from './worksheet';

const field = 'farming.lossType';
const cra = 'T2042 line 9946 and Guide T4002, Chapter 5';

export function farmNet14100(t1: Worksheet, file: RateFile, farm: Farm, actual: LineAmount,
  canAddInventory: boolean, claimedCca: boolean) {
  const label = 'Farming income Net';
  if (actual.amount < ZERO) {
    if (farm.lossType === 'personal') throw new UnsupportedError({
      code: 'FARM_PERSONAL', field, cra, message: 'You cannot deduct a loss from a personal farm. Remove the personal farm and its expenses. Ask the CRA how to report any income you received. https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-8.html',
    });
    if (!farm.lossType || farm.lossType === 'unsure') throw new UnsupportedError({
      code: 'FARM_LOSS', field, cra,
      message: 'A farm loss remains after inventory adjustments. How much you can deduct depends on whether farming was your main source of income. Check Chapter 5 of Guide T4002 or ask the CRA before claiming the loss. https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-8.html'
        + (canAddInventory ? ' With the cash method, you can also choose to add inventory to income, up to its market value. You deduct that amount next year.' : '')
        + (claimedCca ? ' You can also choose a smaller depreciation claim or zero.' : ''),
    });
  }
  if (!farm.meetsConditions) throw new UnsupportedError(farmConditionsReason);
  if (actual.amount >= ZERO) return t1.money('14100', label, actual.amount, 'Form T2042, line 9946', [actual]);

  const sources: Source[] = [actual, { input: field }];
  if (farm.lossType === 'main') return t1.money('14100', label, actual.amount,
    'Farming was your main source of income. Deduct the full loss on Form T2042, line 9946.', sources);

  const rates = federalRates(file, file.year);
  const loss = subtract(ZERO, actual.amount);
  const base = rates.amount('restrictedFarmLossBase');
  const threshold = rates.amount('restrictedFarmLossThreshold');
  let deduction = loss;
  let working: string;
  if (loss <= base.amount) {
    sources.push(base);
    working = `The loss of ${show(loss)} does not exceed ${show(base.amount)}. Deduct it all.`;
  } else if (loss >= threshold.amount) {
    const maximum = rates.amount('restrictedFarmLossMaximum');
    sources.push(threshold, maximum);
    deduction = maximum.amount;
    working = `The loss of ${show(loss)} is at least ${show(threshold.amount)}. Deduct the maximum of ${show(deduction)}.`;
  } else {
    const rate = rates.rate('restrictedFarmLossRate');
    sources.push(base, threshold, rate);
    deduction = add(base.amount, applyRate(subtract(loss, base.amount), rate.rate));
    working = `Deduct ${show(base.amount)} plus ${rate.rate.text} of (${show(loss)} minus ${show(base.amount)}).`;
  }
  const remainder = subtract(loss, deduction);
  if (remainder) worksheet(file.year, 'T1A', 'Part 4', t1.lines).money('P',
    'Restricted farm loss for the year available for carryback', remainder,
    `Loss on Form T2042, line 9946 of ${show(loss)} minus the deductible amount of ${show(deduction)}`, sources);
  return t1.money('14100', label, subtract(ZERO, deduction), working, sources);
}

// G > 0 with a deductible farm loss means K (farm loss) or L (non-capital loss) is positive.
// The separate amount P never enters B or H.
export function farmCarry(note: string, path = 'farming') {
  return new UnsupportedError({ code: 'FARM_LOSS_CARRY', field: path, cra: 'Form T1A Parts 2 and 3',
    message: 'Your farm loss may leave a farm or non-capital loss to carry to another year. Check Parts 2 and 3 of Form T1A before estimating your tax.' + note });
}

export function farmLossWarnings(draft: Draft): Warning[] {
  const notes: Warning[] = [];
  if ((draft.find('T1', '14100')?.amount ?? ZERO) >= ZERO) return notes;
  const { restrictedFarmLossCarrybackYears: back, restrictedFarmLossCarryforwardYears: forward } = federal.values;
  if (draft.lines.some(({ ref }) => ref.form === 'T1A' && ref.line === 'P')) notes.push({
    code: 'RESTRICTED_FARM_LOSS', field,
    message: `Write “Section 31” beside line 14099. Keep the restricted farm loss on Form T1A, Part 4, amount P. You can use it only against net farming income, up to ${back.multiplier} years back or ${forward.multiplier} years forward. Use Form T1A to request a carryback.`,
  });
  if (draft.lines.some(({ ref, value }) => ref.form === 'T2042' && ref.line === '9936' && value.kind === 'money' && value.amount)) notes.push({
    code: 'FARM_LOSS_CCA', field, message: 'You can claim less depreciation or none this year. A smaller claim reduces your farm loss and leaves more to claim later.',
  });
  return notes;
}
