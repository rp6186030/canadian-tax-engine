// T4RSP (25) pp. 1–2, Schedule 7 Part E and 5000-D1 line 31400. See docs/rrsp-income-2025.md.
import federal from '../../../data/2025/federal.json';
import { formatDollars, parseDollars, type Cents } from '../../money';
import { reasonAt, type Section } from '../section';

export const OTHER_AMOUNTS = [
  'Does any of this appear on your T4RSP? Answer yes if you are unsure.',
  'Leave out box 35, a direct transfer after a marriage or common-law relationship ended. Leave out the annuity purchase in box 37 and do not claim a deduction for it.',
  '- An amount in box 18, 20, 34 or 40.',
  '- An amount in brackets in box 28. Leave that amount out of the entry.',
  'Mark a spousal plan separately. Boxes 24 and 36 alone do not count here. Never enter a SIN or account number.',
].join('\n');

// T4079(E) Rev. 25, p. 8. Earlier years are confirmed by the person, never inferred.
const annual = formatDollars(parseDollars(federal.values.llpAnnualWithdrawalLimit.amount));
const total = formatDollars(parseDollars(federal.values.llpTotalWithdrawalLimit.amount));
export const WITHDRAWAL_CONDITIONS = [
  'Answer yes if all the statements for boxes with amounts apply to you. Answer no if you are unsure.',
  '- If box 16 has an amount, the annuity was unrelated to the death of a spouse or common-law partner.',
  '- If box 22 has an amount, I am not claiming a deduction on line 23200 for a refund of unused contributions from that amount.',
  '- If box 27 has an amount, my withdrawal met the Home Buyers’ Plan conditions.',
  '- If box 25 has an amount, my withdrawal met the Lifelong Learning Plan conditions and I was the student.',
  `- If box 25 has an amount, my LLP withdrawals across all slips were no more than ${annual} in any year and ${total} in total for this participation period. Leave out taxable amounts already in box 22.`,
].join('\n');

export const INCOME_BOXES = ['box16', 'box22', 'box26', 'box28'] as const;
const boxes = [...INCOME_BOXES, 'box25', 'box27', 'box30'] as const;
type Slip = Readonly<Record<typeof boxes[number], Cents | null>> & {
  readonly spousal: boolean;
  readonly hasOtherAmounts: boolean;
  readonly meetsConditions: boolean;
};

export const hasRrspAmount = (slip: Slip) => boxes.some(box => box !== 'box30' && slip[box]);

export const t4rspSlips: Section<readonly Slip[]> = {
  none: [],
  read(reader, raw, path) {
    if (!Array.isArray(raw)) return reader.fail(path, 'Enter a list of T4RSP slips. Use an empty list if you have none.');
    const slips: Slip[] = [];
    for (let i = 0; i < raw.length; i++) {
      const field = `${path}[${i}]`;
      const obj = reader.object(Object.hasOwn(raw, i) ? raw[i] : undefined, field, [...boxes, 'spousal', 'hasOtherAmounts', 'meetsConditions']);
      if (!obj) continue;
      const amounts = Object.fromEntries(boxes.map(box => [box, reader.optionalMoney(obj, box, field) ?? null])) as Record<typeof boxes[number], Cents | null>;
      const spousal = Object.hasOwn(obj, 'spousal') && reader.boolean(obj, 'spousal', field) === true;
      slips.push({ ...amounts, spousal, hasOtherAmounts: reader.boolean(obj, 'hasOtherAmounts', field) ?? false,
        meetsConditions: reader.boolean(obj, 'meetsConditions', field) ?? false });
    }
    return slips;
  },
  reasons: (slips, path) => slips.flatMap((slip, i) => {
    const reasons = [];
    if (slip.spousal && slip.box26) reasons.push(reasonAt(`${path}[${i}].box26`, {
      code: 'SPOUSAL_RRSP_DEREGISTERED', cra: 'Form T2205, line 1',
      message: 'BrightTax cannot divide the value of a deregistered spousal RRSP. Check Form T2205 and T4RSP box 26.',
    }));
    if (slip.hasOtherAmounts) reasons.push(reasonAt(`${path}[${i}].hasOtherAmounts`, {
      code: 'T4RSP_OTHER_AMOUNTS', cra: 'T4RSP, page 2',
      message: 'BrightTax cannot handle the other boxes or deductions on this T4RSP.',
    }));
    if (!slip.meetsConditions && (slip.box16 || slip.box22 || slip.box25 || slip.box27)) {
      reasons.push(reasonAt(`${path}[${i}].meetsConditions`, {
        code: 'T4RSP_CONDITIONS', cra: 'T1 lines 12900, 23200 and 31400 and Schedule 7 Part E',
        message: 'Check the annuity, unused contributions or plan withdrawal conditions for this T4RSP before BrightTax can show an estimate.',
      }));
    }
    return reasons;
  }),
  warnings(slips, path) {
    const i = slips.findIndex(slip => slip.box27);
    const notes = i < 0 ? [] : [{
      code: 'HBP_ADDRESS', field: `${path}[${i}].box27`,
      message: 'When you file, answer line 25900 on Schedule 7 yourself. Tick this box if the address on page 1 of your return is the same as the address of the home you purchased under the HBP.',
    }];
    const j = slips.findIndex(slip => slip.box22);
    if (j >= 0) notes.push({
      code: 'RRSP_UNUSED_REFUND', field: `${path}[${j}].box22`,
      message: 'If box 22 includes a refund of contributions you did not deduct, check Form T746. You may be able to claim a deduction on line 23200. This estimate includes no such deduction.',
    });
    return notes;
  },
  feeds: (slips, path) => slips.flatMap(({ box30 }, i) => box30 === null ? [] : [
    { line: '43700' as const, amount: box30, input: `${path}[${i}].box30` },
  ]),
};
