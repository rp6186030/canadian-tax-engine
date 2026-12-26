// T4RIF (25), pages 1–2. See docs/pensions-2025.md for the box 22 conflict.
import { ZERO, type Cents } from '../../money';
import { reasonAt, type Section } from '../section';
import type { TaxInput } from '../types';
import { seniorBirthYear } from './seniors';

// Use the same #107 partition for 11500, T1032 line 35 and the mixed-slip check.
export const T4A_PENSION_BOXES = ['box016', 'box018', 'box024'] as const;
type T4a = TaxInput['t4aSlips'][number];
export function eligibleT4a(slip: T4a, box: typeof T4A_PENSION_BOXES[number], senior: boolean) {
  return box === 'box016' || (senior && (box === 'box024' || slip.box018Plan === 'yes'));
}

export const SPOUSE_DEATH_QUESTION =
  'Did you receive any pension, lump sum, RRIF payment or annuity on a T4A, T4RIF or T4RSP because your spouse or common-law partner died? Answer yes if you are unsure.';

export const pensionFromSpouseDeath: Section<boolean> = {
  none: false,
  read: (reader, raw, path) => typeof raw === 'boolean' ? raw : reader.fail(path, 'Answer yes or no.'),
  reasons: (yes, path) => yes ? [reasonAt(path, {
    code: 'PENSION_SPOUSE_DEATH', cra: '5000-G, Retirement income summary table',
    message: 'Payments because a spouse or common-law partner died need a separate check of the income and pension credit.',
  })] : [],
  warnings: () => [],
  feeds: () => [],
};

const boxes = ['box16', 'box22', 'box28'] as const;
type Slip = Readonly<Record<typeof boxes[number], Cents | null>> & { readonly spousal: boolean; readonly box24: Cents | null };

export const t4rifSlips: Section<readonly Slip[]> = {
  none: [],
  read(reader, raw, path) {
    if (!Array.isArray(raw)) return reader.fail(path, 'Enter a list of T4RIF slips. Use an empty list if you have none.');
    const slips: Slip[] = [];
    for (let i = 0; i < raw.length; i++) {
      const field = `${path}[${i}]`;
      const obj = reader.object(Object.hasOwn(raw, i) ? raw[i] : undefined, field, [...boxes, 'spousal', 'box24']);
      if (!obj) continue;
      const spousal = Object.hasOwn(obj, 'spousal') && reader.boolean(obj, 'spousal', field) === true;
      const box16 = reader.money(obj, 'box16', field, true) ?? null;
      const box24 = spousal || Object.hasOwn(obj, 'box24') ? reader.money(obj, 'box24', field) ?? null : null;
      if (box24 && box24 > (box16 ?? ZERO)) reader.fail(field + '.box24', 'Box 24 is already included in box 16. It cannot be more than box 16.');
      slips.push({ spousal, box16, box24,
        box22: reader.money(obj, 'box22', field, true) ?? null,
        box28: reader.money(obj, 'box28', field, true) ?? null });
    }
    return slips;
  },
  reasons: (slips, path, person) => slips.flatMap((slip, i) => {
    const reasons = boxes.flatMap(box => (slip[box] ?? ZERO) < ZERO ? [reasonAt(`${path}[${i}].${box}`, {
      code: 'NEGATIVE_T4RIF', cra: 'T4RIF, page 2',
      message: box === 'box22'
        ? 'A deduction in T4RIF box 22 needs a separate calculation on line 23200.'
        : `BrightTax cannot handle a negative amount in T4RIF box ${box.slice(3)}. Check the slip with the issuer.`,
    })] : []);
    if (person.birthYear <= seniorBirthYear && (slip.box22 ?? ZERO) > ZERO) {
      reasons.push(reasonAt(`${path}[${i}].box22`, {
        code: 'T4RIF_BOX22_CONFLICT', cra: '5000-G, Retirement income summary table and T4RIF, page 2',
        message: 'For someone 65 or older with T4RIF box 22 income unrelated to a death, the CRA guide says line 11500 and the CRA slip instructions say line 13000. Check with the CRA before claiming the pension income amount.',
      }));
    }
    return reasons;
  }),
  warnings(slips, path) {
    // Box 24 is part of 16 and never added again. Ask once across slips.
    const i = slips.findIndex(slip => slip.box16);
    return i < 0 ? [] : [{
      code: 'RRIF_UNUSED_REFUND', field: `${path}[${i}].box16`,
      message: 'Box 16 already includes T4RIF box 24. If box 24 includes a refund of RRSP contributions you could not deduct, check Form T746. You may be able to claim a deduction on line 23200. This estimate includes no such deduction.',
    }];
  },
  feeds: (slips, path) => slips.flatMap(({ box28 }, i) => box28 === null ? [] : [
    { line: '43700' as const, amount: box28, input: `${path}[${i}].box28` },
  ]),
};
