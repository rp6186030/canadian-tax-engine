// T1 E (25) page 5, T4037 chapter 5 and T1A E (25) Part 2. Checked 2026-12-24, T1A rechecked 2026-12-26.
// See docs/other-year-losses-2025.md and docs/farm-loss-2025.md. Schedule 3 already applied the inclusion rate.
import type { ChecklistItem } from '../checklist';
import type { Draft, LineCalculation } from '../draft';
import { EntryError } from '../entry-error';
import { unconfirmedConversion } from '../input/sections/netCapitalLosses';
import { expiry } from '../input/sections/nonCapitalLosses';
import type { SupportedTaxInput } from '../input/types';
import { add, subtract, ZERO, type Cents } from '../money';
import { moneyAt, type Result } from '../result';
import type { TaxReturn } from '../return';
import { UnsupportedError } from '../unsupported-error';
import { farmCarry } from './farm-loss';
import { beforeLossClaims } from './security-options';
import { show, worksheet, type Source } from './worksheet';

const field = 'netCapitalLosses.claimed';
const farmField = 'restrictedFarmLosses.claimed';
const nonCapitalField = 'nonCapitalLosses.claimed';

// T1 page 5 row 62. T1A Part 2 does not include 25200 in B or E.
// Check the combined Step 4 deductions here before the printed total adds them.
export function nonCapitalLosses(input: SupportedTaxInput): LineCalculation {
  return draft => {
    const loss = input.nonCapitalLosses;
    const farm = input.restrictedFarmLosses;
    if (!loss?.claimed && !farm?.claimed) return null;
    const profit = farm?.claimed ? draft.find('T1', '14100') : null;
    if (farm?.claimed && (!profit || farm.claimed > profit.amount)) {
      throw new EntryError(farmField, 'Your restricted farm loss claim cannot exceed your net farming income on line 14100. Reduce the claim. Enter zero if you had no farm profit in 2025.');
    }
    const payments = beforeLossClaims(draft);
    const employment = payments > (draft.find('T1', '25000')?.amount ?? ZERO);
    const total = BigInt(payments) + BigInt(loss?.claimed ?? ZERO) + BigInt(farm?.claimed ?? ZERO) + BigInt(input.netCapitalLosses?.claimed ?? ZERO);
    if (total > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new EntryError(farm?.claimed ? farmField : nonCapitalField, employment
        ? 'The deductions on lines 24400, 24900, 25000, 25200 and 25300 are too large together. Check the entries.'
        : 'The deductions on lines 25000, 25200 and 25300 are too large together. Check the entries.');
    }
    const working: string[] = [];
    const sources: Source[] = [];
    if (loss?.claimed) {
      working.push(`You chose ${show(loss.claimed)} from your unused non-capital losses of ${show(loss.available)}.`);
      sources.push({ input: nonCapitalField }, { input: 'nonCapitalLosses.available' }, { input: 'nonCapitalLosses.meetsConditions' });
    }
    if (farm?.claimed && profit) {
      working.push(`You chose ${show(farm.claimed)} in restricted farm losses. The limit is the lesser of your unused balance (${show(farm.available)}) and line 14100 (${show(profit.amount)}).`);
      sources.push({ input: farmField }, { input: 'restrictedFarmLosses.available' }, { input: 'restrictedFarmLosses.meetsConditions' }, profit);
    }
    return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('25200', 'Non-capital losses of other years',
      add(loss?.claimed ?? ZERO, farm?.claimed ?? ZERO), working.join(' '), sources);
  };
}

export function otherYearLosses(input: SupportedTaxInput): LineCalculation {
  return draft => {
    const loss = input.netCapitalLosses;
    if (!loss?.claimed) return null;
    const gains = draft.find('T1', '12700');
    if (!gains || loss.claimed > gains.amount) {
      throw new EntryError(field, 'The claim exceeds your taxable capital gains on line 12700. Enter zero if you have no taxable gains.');
    }

    // T1A B includes 24400, 24900, 25000 and 25300. The 25200 calculation checks the larger total when present.
    const payments = beforeLossClaims(draft);
    const employment = payments > (draft.find('T1', '25000')?.amount ?? ZERO);
    const total = BigInt(payments) + BigInt(loss.claimed);
    if (total > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new EntryError(field, employment
        ? 'The deductions on lines 24400, 24900, 25000 and 25300 are too large together. Check the entries.'
        : 'The deductions on lines 25000 and 25300 are too large together. Check both entries.');
    }

    const years = loss.convertedAbil?.map(row => row.year);
    const conversion = years ? ` The balance includes CRA-confirmed net capital losses from allowable business investment losses incurred in ${years.join(', ')}. No further inclusion rate applies.` : '';
    return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('25300', 'Net capital losses of other years',
      loss.claimed, `You chose ${show(loss.claimed)}. The limit is the lesser of your unused losses (${show(loss.available)}) and line 12700 (${show(gains.amount)}).` + conversion,
      [{ input: field }, { input: 'netCapitalLosses.available' }, { input: 'netCapitalLosses.meetsConditions' },
        ...(years ?? []).flatMap((_, i) => [{ input: `netCapitalLosses.convertedAbil[${i}].year` }, { input: `netCapitalLosses.convertedAbil[${i}].craConfirmed` }]), gains]);
  };
}

// T1A Part 2, after all of Step 4. Suggest a smaller claim only when it can clear G.
export function checkLossClaims(input: SupportedTaxInput, draft: Draft, rental: Cents, business: Cents, excess: bigint) {
  if (excess <= 0n) return;
  const land = draft.find('T1', '25400')?.amount ?? ZERO;
  const partnershipLoss = (draft.find('T1', '12200')?.amount ?? ZERO) < ZERO;
  const loss = rental < ZERO || business < ZERO || partnershipLoss || draft.find('T1', '21700')?.amount;
  if (loss && excess <= BigInt(land)) throw new UnsupportedError({
    code: 'FARM_LAND_LOSS_CARRY', field: 'capitalGainsDeduction.claimed', cra: 'Form T1A Part 2, amounts B and G',
    message: 'Your capital gains deduction and other losses may leave a loss to carry to another year. Check Form T1A. Try a smaller deduction or zero if the loss came from this claim.',
  });
  if (land || excess > BigInt(draft.find('T1', '25300')?.amount ?? ZERO)) return;
  const treaty = draft.find('T1', '25600')?.amount;
  const employment = beforeLossClaims(draft) > (draft.find('T1', '25000')?.amount ?? ZERO);
  const advice = 'Check Form T1A. You can claim less on line 25300 so your deductions on lines 24400, 24900, 25000, 25300 and 25600 together do not exceed your net income.';
  if (input.farming && business < ZERO) throw farmCarry(input.farming, treaty ? ' ' + advice :
    ' You can claim less on line 25300 to keep your deductions on lines 24400, 24900, 25000 and 25300 within your net income.', field);
  if (rental < ZERO || business < ZERO || partnershipLoss) throw new UnsupportedError({
    code: rental < ZERO ? 'RENTAL_LOSS_CARRY' : 'BUSINESS_LOSS_CARRY', field, cra: 'Form T1A Part 2',
    message: treaty ? 'This claim and your rental or business loss may leave a loss to carry over. ' + advice : employment
      ? 'This claim combined with a rental or business loss may create a non-capital loss to carry over. Check Form T1A. You can claim less on line 25300 so lines 24400, 24900, 25000 and 25300 together do not exceed line 23600.'
      : 'This claim combined with a rental or business loss may create a non-capital loss to carry over. Check Form T1A. To get past this check, claim less on line 25300 so lines 25000 and 25300 together do not exceed your net income on line 23600.',
  });
}

// Check tax before ACWB, CPP, repayments and withholding. A refund alone says nothing about tax saved.
const zeroTax = (result: Result) => moneyAt(result, { form: 'T1', line: '41700' }) === ZERO
  && moneyAt(result, { form: 'SK428', line: '82' }) === ZERO;

type LossKey = 'restrictedFarmLosses' | 'nonCapitalLosses' | 'netCapitalLosses';

export function lossChecklist(input: SupportedTaxInput, result: Result,
  withoutClaim: (key: LossKey) => TaxReturn): ChecklistItem[] {
  const items: ChecklistItem[] = [];
  const { nonCapitalLosses: ordinary, netCapitalLosses: capital, restrictedFarmLosses: farm } = input;
  const note = (code: string, message: string, cra = 'T1 line 25300') => items.push({ code, message, cra, field });
  const ordinaryNote = (code: string, message: string, cra = 'T1 line 25200') =>
    items.push({ code, message, cra, field: nonCapitalField });
  const taxable = moneyAt(result, { form: 'T1', line: '26000' });
  const net = moneyAt(result, { form: 'T1', line: '23600' });
  const claimed25200 = add(ordinary?.claimed ?? ZERO, farm?.claimed ?? ZERO);
  const total = claimed25200 || capital?.claimed ? moneyAt(result, { form: 'T1', line: '25700' }) : ZERO;
  const gains = result.lines.find(({ ref }) => ref.form === 'T1' && ref.line === '12700')?.value;
  const ordinaryRoom = ordinary?.meetsConditions && ordinary.available > ordinary.claimed && taxable > ZERO;
  const confirmed = capital?.meetsConditions && unconfirmedConversion(capital, input.birthYear) < 0;
  const capitalRoom = confirmed && capital.available > capital.claimed
    && gains?.kind === 'money' && gains.amount > capital.claimed;

  const profit = farm?.available && input.farming ? moneyAt(result, { form: 'T1', line: '14100' }) : ZERO;
  const farmRoom = farm?.meetsConditions && farm.available > farm.claimed && taxable > ZERO && profit > farm.claimed;
  const farmNote = (code: string, message: string) => items.push({ code, message, cra: 'T1 line 25200', field: farmField });
  if (farm?.available) {
    if (!farm.meetsConditions) farmNote('RESTRICTED_FARM_LOSS_UNCONFIRMED',
      'You claimed no restricted farm losses. Check the balance and expiry with the CRA before claiming any.');
    else {
      if (farm.available > farm.claimed) farmNote('RESTRICTED_FARM_LOSS_CARRYFORWARD',
        'Keep your unused restricted farm losses by year. The deduction in any year cannot be more than your net farming income for that year. If you sell farmland, check Guide T4002, Chapter 5. They may reduce your capital gain. Check with the CRA before a loss expires.');
      if (farmRoom) farmNote('RESTRICTED_FARM_LOSS_ROOM',
        'You have farm profit, taxable income and unused restricted farm losses. You can choose to claim more on line 25200.');
      if (farm.claimed && total > net) farmNote('RESTRICTED_FARM_LOSS_EXCESS',
        'Part of your restricted farm loss claim gives no further reduction in taxable income. A smaller claim can save that part for later.');
    }
  }

  if (ordinary?.available) {
    if (!ordinary.meetsConditions) ordinaryNote('NON_CAPITAL_LOSS_UNCONFIRMED',
      (farm?.claimed ? 'You claimed no ordinary non-capital losses.' : 'Line 25200 is blank.') + ' Keep your records for each year and check the loss type and expiry with the CRA before claiming it.');
    else {
      if (ordinary.available > ordinary.claimed) ordinaryNote('NON_CAPITAL_LOSS_CARRYFORWARD',
        expiry + ' Keep a record for each year and check with the CRA if a loss is close to expiring.');
      if (ordinaryRoom) ordinaryNote('NON_CAPITAL_LOSS_ROOM',
        'You have taxable income left and unused non-capital losses. You can choose to claim more on line 25200.');
      if (ordinary.claimed && total > net) ordinaryNote('NON_CAPITAL_LOSS_EXCESS',
        'Part of your claim on line 25200 gives no further reduction in taxable income. You can lower the claim to keep that part until it expires.');
      if (capital?.available && confirmed) ordinaryNote('LOSS_CHOICE',
        'You can use net capital losses only against taxable capital gains. Non-capital losses can reduce any type of income. You choose how much of each to claim.',
        'T1 lines 25200 and 25300');
    }
  }
  if (capital?.available) {
    if (!confirmed) note('CAPITAL_LOSS_UNCONFIRMED',
      'You claimed none of these losses, so line 25300 is blank. Keep your records for each year. How and when you can use a loss depends on its type and year. Check with the CRA before you claim it.');
    else {
      if (capital.available > capital.claimed) note('CAPITAL_LOSS_CARRYFORWARD',
        'You can carry unused net capital losses forward indefinitely against future taxable capital gains. Keep a separate balance for each year.');
      if (capitalRoom) note('CAPITAL_LOSS_ROOM',
        'Your unused losses and taxable gains on line 12700 allow a larger claim. You can choose how much to use this year.');
      // T1A E (25) Part 2 excludes both 25200 and 25500 from B and E.
      const without25200 = subtract(total, claimed25200);
      const northern = input.northernResidents?.qualifies ? moneyAt(result, { form: 'T1', line: '25500' }) : ZERO;
      if (capital.claimed && without25200 > net && subtract(without25200, northern) <= net) {
        note('CAPITAL_LOSS_NORTHERN', 'With your northern residents deductions, part of your net capital loss claim gives no further reduction in taxable income. You could save that part for later.');
      } else if (capital.claimed && subtract(without25200, northern) > net) note('CAPITAL_LOSS_EXCESS',
        'You claimed more than you needed to bring taxable income to zero. Claiming less keeps more net capital losses for later years. The excess may count as a non-capital loss. Check Part 2 of Form T1A.',
        'T1 line 25300 and Form T1A Part 2');
    }
  }

  // Give one zero-tax reminder. Remove only the claim being compared, leaving the other choice intact.
  if (!zeroTax(result)) return items;
  const reminder = ' A claim can still change unused tuition or the credits your spouse or common-law partner can use.';
  for (const key of ['restrictedFarmLosses', 'nonCapitalLosses', 'netCapitalLosses'] as const) {
    if (!input[key]?.claimed) continue;
    const other = withoutClaim(key);
    if (other.status !== 'estimate' || !zeroTax(other.result)) continue;
    if (key === 'restrictedFarmLosses') farmNote('RESTRICTED_FARM_LOSS_ZERO_TAX',
      'Your federal and Saskatchewan income tax would be zero without this restricted farm loss claim. You could save it for a later year.' + reminder);
    else if (key === 'nonCapitalLosses') ordinaryNote('NON_CAPITAL_LOSS_ZERO_TAX',
      `Your federal and Saskatchewan income tax would be zero even without the ${farm?.claimed ? 'ordinary loss ' : ''}claim on line 25200. You could save these losses until they expire.` + reminder);
    else note('CAPITAL_LOSS_ZERO_TAX',
      'Your federal and Saskatchewan income tax would be zero even without this claim. You could save these losses for a later year.' + reminder);
    return items;
  }
  if (farm?.claimed && total <= net) {
    farmNote('RESTRICTED_FARM_LOSS_ZERO_TAX',
      'Your federal and Saskatchewan income tax is zero. You could save restricted farm losses for another year if a smaller claim gives the same result.' + reminder);
  } else if (ordinary?.claimed && total <= net) {
    ordinaryNote('NON_CAPITAL_LOSS_ZERO_TAX',
      'Your federal and Saskatchewan income tax is zero with this claim. A smaller claim may give the same result and save more of the loss.' + reminder);
  } else if (ordinaryRoom || capitalRoom || farmRoom) {
    const message = claimed25200 || capital?.claimed
      ? 'With your current claim, federal and Saskatchewan income tax is zero. Claiming more would not lower it.'
      : 'Your federal and Saskatchewan income tax is already zero. A claim would not lower it.';
    if (ordinaryRoom) ordinaryNote('NON_CAPITAL_LOSS_ZERO_TAX', message + reminder);
    else if (farmRoom) farmNote('RESTRICTED_FARM_LOSS_ZERO_TAX', message + reminder);
    else note('CAPITAL_LOSS_ZERO_TAX', message + reminder);
  }
  return items;
}
