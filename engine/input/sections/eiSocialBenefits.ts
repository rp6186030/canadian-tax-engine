// T4E and T5007 (25), both sides, checked 2026-12-23. See docs/ei-social-benefits-2025.md.
import federal from '../../../data/2025/federal.json';
import { ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import { reasonAt, type Section } from '../section';

export const T4E_STOPPING_BOXES_QUESTION = [
  'Does this T4E show an amount in any of these boxes, or any other box or code that is not asked for here?',
  '- Box 18 (tax-exempt benefits) or 21 (non-taxable tuition assistance).',
  '- Box 24 (non-resident tax deducted).',
  '- Box 26 (overpayment recovered or repaid), 27 (tax deduction reversed) or 30 (total repayment).',
  '- Box 36 (provincial parental insurance benefits).',
  'Ignore box 12. Never enter your SIN. Answer yes if you are unsure.',
].join('\n');

export const T5007_BOX11_QUESTION = [
  'Does either statement apply to box 11 on this T5007?',
  '- You lived with a spouse or common-law partner when you received any of these payments, even if you were single at year-end.',
  '- Any of the money was paid for someone else.',
  'Include provincial or territorial supplements. Answer yes if you are unsure.',
].join('\n');

const amounts = ['box14', 'box15', 'box17', 'box20', 'box22', 'box23', 'box33', 'box37'] as const;
type T4E = Readonly<Record<typeof amounts[number], Cents | null>> & {
  readonly box7: string | null;
  readonly hasStoppingBoxes: boolean;
};
// Box 7 alone has no effect. Keep original indices for sources and validation messages.
export function t4esWithAmounts(slips: readonly T4E[]) {
  return slips.flatMap((slip, index) =>
    amounts.some(box => (slip[box] ?? ZERO) > ZERO) ? [{ slip, index }] : []);
}

type T5007 = {
  readonly box10: Cents | null;
  readonly box11: Cents | null;
  readonly box11NeedsReview: boolean;
};

function readSlips<T>(reader: Reader, raw: unknown, path: string, read: (value: unknown, field: string) => T | undefined) {
  if (!Array.isArray(raw)) return reader.fail(path, 'Enter a list of slips. Use an empty list if you have none.');
  const slips: T[] = [];
  for (let i = 0; i < raw.length; i++) {
    const slip = read(Object.hasOwn(raw, i) ? raw[i] : undefined, `${path}[${i}]`);
    if (slip !== undefined) slips.push(slip);
  }
  return slips;
}

// Like FHSA, the reader has no supplied rate file. Use the 2025 data for the slip choices.
const rate = federal.values.eiRepaymentRate.rate;
export const t4eSlips: Section<readonly T4E[]> = {
  none: [],
  read: (reader, raw, path, otherYear) => readSlips(reader, raw, path, (value, field) => {
    const obj = reader.object(value, field, ['box7', ...amounts, 'hasStoppingBoxes']);
    if (!obj) return undefined;
    const box7 = reader.get(obj, 'box7') === null ? null
      : reader.choice(obj, 'box7', field, [federal.values.eiNoRepaymentRate.rate, rate]);
    const boxes = Object.fromEntries(amounts.map(box => [box, reader.optionalMoney(obj, box, field) ?? null])) as
      Record<typeof amounts[number], Cents | null>;
    const hasStoppingBoxes = reader.boolean(obj, 'hasStoppingBoxes', field);
    // Box 14 names these individually. Box 20 is included in 17 or 33. Do not add overlapping boxes.
    if (!otherYear) {
      for (const box of ['box15', 'box17', 'box33', 'box37'] as const) {
        if ((boxes[box] ?? ZERO) > (boxes.box14 ?? ZERO)) {
          reader.fail(join(field, box), 'This amount is included in box 14. Check both boxes.');
        }
      }
    }
    if (box7 === undefined || hasStoppingBoxes === undefined) return undefined;
    return { box7, ...boxes, hasStoppingBoxes };
  }),
  reasons: (slips, path) => {
    const reasons = slips.flatMap((slip, i) => slip.hasStoppingBoxes ? [reasonAt(`${path}[${i}].hasStoppingBoxes`, {
      code: 'T4E_STOPPING_BOXES', cra: 'T4E, page 2',
      message: 'This T4E has a box or code that BrightTax cannot handle yet. Check the slip before calculating your return.',
    })] : []);
    if (t4esWithAmounts(slips).filter(({ slip }) => slip.box7 === rate).length > 1) {
      reasons.push(reasonAt(path, {
        code: 'T4E_MULTIPLE_REPAYMENTS', cra: 'T4E repayment chart, lines 0 to 4',
        message: 'More than one T4E shows the repayment rate. BrightTax cannot combine those charts using one income threshold yet.',
      }));
    }
    return reasons;
  },
  warnings: () => [],
  // Outside Quebec both taxes go on the federal return. Box 14 and its detail belong to 11900.
  feeds: (slips, path) => t4esWithAmounts(slips).flatMap(({ slip, index }) => (['box22', 'box23'] as const).flatMap(box => {
    const amount = slip[box];
    return amount === null ? [] : [{ line: '43700' as const, input: `${path}[${index}].${box}`, amount }];
  })),
};

export const t5007Slips: Section<readonly T5007[]> = {
  none: [],
  read: (reader, raw, path) => readSlips(reader, raw, path, (value, field) => {
    const obj = reader.object(value, field, ['box10', 'box11', 'box11NeedsReview']);
    if (!obj) return undefined;
    const box10 = reader.optionalMoney(obj, 'box10', field);
    const box11 = reader.optionalMoney(obj, 'box11', field);
    const box11NeedsReview = reader.boolean(obj, 'box11NeedsReview', field);
    if (box10 === undefined || box11 === undefined || box11NeedsReview === undefined) return undefined;
    return { box10, box11, box11NeedsReview };
  }),
  reasons: (slips, path) => slips.flatMap((slip, i) => slip.box11NeedsReview ? [reasonAt(`${path}[${i}].box11NeedsReview`, {
    code: 'T5007_BOX11_REVIEW', cra: 'T5007 box 11, T1 lines 14500 and 25000',
    message: 'BrightTax cannot determine who should report these payments. Check box 11 with the CRA.',
  })] : []),
  warnings: () => [],
  feeds: (slips, path) => slips.flatMap((slip, i) => (['box10', 'box11'] as const).flatMap(box => {
    const amount = slip[box];
    const line = box === 'box10' ? '14400' : '14500';
    return amount === null ? [] : [{ line, input: `${path}[${i}].${box}`, amount }];
  })),
};
