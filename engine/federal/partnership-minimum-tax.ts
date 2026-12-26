// T691 E (25), Part 1 notes 1–6 and 11. See docs/t5013-slips-2025.md.
import { EntryError } from '../entry-error';
import type { T5013Slip } from '../input/sections/t5013';
import { cents, ZERO, type Cents } from '../money';
import { show } from './worksheet';

export function partnershipAdjustments(slips: readonly T5013Slip[] = [], ownRent = false, ownGain = ZERO) {
  const checked = (n: bigint) => {
    if (!Number.isSafeInteger(Number(n))) throw new EntryError('t5013Slips',
      'A partnership total on Form T691 is too large. Check the rental and carrying charge amounts.');
    return cents(Number(n));
  };
  const rented = ownRent || slips.some(s => s.box107 !== null || s.box110 !== null || s.box117 !== null || s.box212 || s.box220 || s.rentalCapitalGain);
  let cca = 0n, charges = 0n, gain = BigInt(ownGain), acquisition = 0n, excess = 0n, unknownGain = false;
  const missing: { field: string; box: string }[] = [];
  const details: { input: string }[] = [];
  const rentalSources: { input: string; amount: Cents }[] = [];
  const gains: { input: string }[] = [];
  const working: string[] = [];
  const costs: Record<'counsel' | 'interest' | 'financing', { input: string; amount: Cents }[]> = { counsel: [], interest: [], financing: [] };
  slips.forEach((s, i) => {
    const path = `t5013Slips[${i}].`;
    const need = (key: string, box: string) => missing.push({ field: path + key, box });
    if (s.box220 !== null) {
      cca += BigInt(s.box220);
      rentalSources.push({ input: path + 'box220', amount: s.box220 });
    } else if (s.box040 && (s.box107 !== null || s.box110 !== null || s.box117 !== null || s.box212)) {
      cca += BigInt(s.box040);
      need('box220', '220 (the rental part of box 040)');
    }
    if (s.box212 !== null) {
      charges += BigInt(s.box212);
      rentalSources.push({ input: path + 'box212', amount: s.box212 });
    }
    if (rented && (s.box151 || s.rentalCapitalGain)) {
      if (s.rentalCapitalGain === null) {
        unknownGain = true;
        need('rentalCapitalGain', '151 (the rental gain or loss)');
      } else {
        gain += BigInt(s.rentalCapitalGain);
        gains.push({ input: path + 'rentalCapitalGain' });
      }
    }
    if (s.box215 !== null) {
      const income = s.incomeForBox215 ?? ZERO;
      if (s.box215 && s.incomeForBox215 === null) need('incomeForBox215', '215 (your share of income under note 6)');
      acquisition += BigInt(s.box215);
      if (s.box215 > income) excess += BigInt(s.box215) - BigInt(income);
      working.push(`${show(s.box215)} minus ${show(income)}, not below zero`);
      details.push({ input: path + 'box215' });
      if (s.incomeForBox215 !== null) details.push({ input: path + 'incomeForBox215' });
    }
    if (s.box211 !== null) {
      const type = s.box211Type;
      if (type === 'interest' || type === 'counsel' || type === 'financing') costs[type].push({ input: path + 'box211', amount: s.box211 });
      else if (s.box211) need('box211Type', '211 (the kind of expense)');
    }
  });
  // Row 68 starts from D1 rows 1 and 2. Remove all of 212 and 215, even
  // where income absorbed the charges. Keep uncertain 211 in full for the test.
  return { cca: checked(cca), charges: checked(charges), gain: checked(gain), unknownGain, rentalSources, gains, costs,
    excluded: checked(charges + acquisition), excess: checked(excess), details, working, missing };
}
export type PartnershipAdjustments = ReturnType<typeof partnershipAdjustments>;
