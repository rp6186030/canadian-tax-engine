// T5013 (21), T5013-INST and T4068 (Rev. 25). See docs/t5013-slips-2025.md.
import { ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import { reasonAt, type Section } from '../section';
import type { TaxInput, Warning } from '../types';
import { checkDividendGroups, dividendAgeReasons } from './dividends';
import { foreignIncomeConditions } from './foreignIncome';
import { readJoint } from './jointInvestments';

const signed = ['box010', 'box020', 'box030', 'box104', 'box105', 'box106', 'box107', 'box108', 'box109', 'box110', 'box116'] as const;
const boxes = [...signed, 'box040', 'box113', 'box117', 'box118', 'box128', 'box129', 'box130', 'box131',
  'box132', 'box133', 'box134', 'box146', 'box151', 'box168', 'box169', 'box170', 'box210', 'box211', 'box212', 'box215', 'box220'] as const;
export type PartnershipBox = typeof boxes[number];
type Amounts = Readonly<Record<PartnershipBox, Cents | null>>;
const keys = [...boxes, 'box002', 'box003', 'box004', 'box147', 'joint', 'foreign', 'hasOtherBoxesOrCodes',
  'box211Type', 'incomeForBox215', 'rentalCapitalGain'];
type Foreign = {
  readonly country: string; readonly box135: Cents | null; readonly box171: Cents | null; readonly treatyExempt: boolean | null;
};

function readForeign(reader: Reader, raw: unknown, path: string): readonly Foreign[] {
  const entries: Foreign[] = [];
  if (raw === undefined) return entries;
  if (!Array.isArray(raw)) {
    reader.fail(path, 'Enter a list of amounts for boxes 135 and 171 by country.');
    return entries;
  }
  for (let i = 0; i < raw.length; i++) {
    const at = path + '[' + i + ']';
    const obj = reader.object(Object.hasOwn(raw, i) ? raw[i] : undefined, at, ['country', 'box135', 'box171', 'treatyExempt']);
    if (!obj) continue;
    const country = reader.get(obj, 'country');
    if (typeof country !== 'string' || !/^[A-Z]{3}$/.test(country) || country === 'CAN') {
      reader.fail(at + '.country', 'Enter the three letters for the foreign country beside box 135 or 171. Ask the issuer for the amounts by country.');
      continue;
    }
    const box135 = reader.optionalMoney(obj, 'box135', at) ?? null;
    const box171 = reader.optionalMoney(obj, 'box171', at) ?? null;
    if (box171 && !box135) reader.fail(at + '.box171', 'Check the income in box 135 for this tax.');
    const treatyExempt = reader.get(obj, 'treatyExempt') == null ? null : reader.boolean(obj, 'treatyExempt', at) ?? null;
    entries.push({ country, box135, box171, treatyExempt });
  }
  return entries;
}

function readSlip(reader: Reader, raw: unknown, path: string) {
  const obj = reader.object(raw, path, keys);
  if (!obj) return;
  const given = (key: string) => reader.get(obj, key) != null;
  const amounts = Object.fromEntries(boxes.map(key => [key, given(key)
    ? reader.money(obj, key, path, key === 'box151' || signed.some(box => box === key)) ?? null : null])) as Amounts;
  const foreign = readForeign(reader, reader.get(obj, 'foreign'), path + '.foreign');
  const owner = readJoint(reader, obj, path);
  const hasOtherBoxesOrCodes = reader.boolean(obj, 'hasOtherBoxesOrCodes', path) ?? false;
  const box002 = given('box002') || (!hasOtherBoxesOrCodes && hasAmounts({ ...amounts, foreign }))
    ? reader.choice(obj, 'box002', path, ['0', '1', '2', '3', '4', '5', '6'] as const) : undefined;
  const box003 = reader.get(obj, 'box003');
  if (box003 != null && (typeof box003 !== 'string' || !/^[A-Z]{3}$/.test(box003))) {
    reader.fail(path + '.box003', 'Enter the three capital letters in box 003.');
  }
  const box004 = given('box004') ? reader.choice(obj, 'box004', path, ['1', '3', '4'] as const) : undefined;
  const box147 = given('box147') || (amounts.box146 && !hasOtherBoxesOrCodes)
    ? reader.choice(obj, 'box147', path, ['ordinary', 'other', 'unsure'] as const) : undefined;
  const box211Type = given('box211Type')
    ? reader.choice(obj, 'box211Type', path, ['interest', 'counsel', 'financing', 'other', 'unsure'] as const) : undefined;
  const detail = (key: 'incomeForBox215' | 'rentalCapitalGain') => !given(key) || reader.get(obj, key) === 'unsure'
    ? null : reader.money(obj, key, path, key === 'rentalCapitalGain') ?? null;
  const incomeForBox215 = detail('incomeForBox215');
  const rentalCapitalGain = detail('rentalCapitalGain');
  if (!hasOtherBoxesOrCodes && (box002 === '0' || box002 === '1')) {
    checkDividendGroups(reader, obj, path, 'T5013', amounts, [['box129', 'box130', 'box131'], ['box132', 'box133', 'box134']], owner.joint);
    for (const [total, part] of [['box010', 'box104'], ['box020', 'box116'], ['box030', 'box151']] as const) {
      if (amounts[total] !== null && amounts[total] !== (amounts[part] ?? ZERO)) {
        reader.fail(join(path, total), 'Check for a missed box. The total does not match the amounts entered.');
      }
    }
    if (box002 === '0' ? amounts.box110 || amounts.box116
      : amounts.box104 || amounts.box105 || amounts.box106 || amounts.box107 || amounts.box108 || amounts.box109) {
      reader.fail(path + '.box002', 'Check the partner code. Boxes 104 to 109 are for limited partners. Boxes 110 and 116 are for other partners.');
    }
    if (amounts.box040 !== null && (amounts.box220 ?? ZERO) > amounts.box040) {
      reader.fail(path + '.box220', 'Rental depreciation in box 220 cannot exceed total depreciation in box 040.');
    }
    if (BigInt(amounts.box210 ?? 0) !== BigInt(amounts.box211 ?? 0) + BigInt(amounts.box212 ?? 0) + BigInt(amounts.box215 ?? 0)) {
      reader.fail(path + '.box210', 'Check box 210 against boxes 211, 212 and 215. If there are other charges, answer yes to the other boxes question.');
    }
    if (rentalCapitalGain && amounts.box151 === null) reader.fail(path + '.rentalCapitalGain', 'Check the rental gain or loss against box 151.');
    if (incomeForBox215 && !amounts.box215) reader.fail(path + '.incomeForBox215', 'Enter this amount only for charges in box 215.');
  }
  return { ...amounts, ...owner, box002, box003: typeof box003 === 'string' ? box003 : null, box004, box147,
    foreign, hasOtherBoxesOrCodes, box211Type, incomeForBox215, rentalCapitalGain } as const;
}
export type T5013Slip = NonNullable<ReturnType<typeof readSlip>>;
export function hasAmounts(slip: Amounts & { readonly foreign: readonly Foreign[] }) {
  return boxes.some(key => slip[key]) || slip.foreign.some(f => f.box135 || f.box171);
}
export function partnershipBoxes(input: TaxInput, ...keys: PartnershipBox[]) {
  return input.t5013Slips.flatMap((s, i) => keys.flatMap(key => s[key] === null ? [] :
    [{ input: `t5013Slips[${i}].${key}`, amount: s[key] }]));
}
export const hasPartnershipBusiness = (input: TaxInput) =>
  input.t5013Slips.some(s => s.box104 !== null || s.box116 !== null);

export const t5013Conditions = foreignIncomeConditions;
export function needsT5013Answer(input: TaxInput) {
  return input.t5013Slips.some(s => !s.hasOtherBoxesOrCodes && (s.box002 === '0' || s.box002 === '1') && hasAmounts(s));
}
export const t5013Slips: Section<readonly T5013Slip[]> = {
  none: [],
  read(reader, raw, path) {
    if (raw === undefined) return [];
    if (!Array.isArray(raw)) return reader.fail(path, 'Enter a list of T5013 slips, or an empty list if you have none.');
    const slips: T5013Slip[] = [];
    for (let i = 0; i < raw.length; i++) {
      const slip = readSlip(reader, Object.hasOwn(raw, i) ? raw[i] : undefined, path + '[' + i + ']');
      if (slip) slips.push(slip);
    }
    return slips;
  },
  reasons: (slips, path, person) => slips.flatMap((s, i) => {
    const at = path + '[' + i + ']';
    const stop = (key: string, code: string, message: string) => reasonAt(join(at, key), { code, cra: 'T5013 slip and T5013-INST', message });
    if (s.hasOtherBoxesOrCodes) return [stop('hasOtherBoxesOrCodes', 'T5013_OTHER_BOX',
      'BrightTax cannot cover every T5013 yet. Check for farming, fishing, professional, commission or other income, resource expenses, gifts, investment tax credits, special gains, tax shelters, foreign rent or business income, or another box or code. This does not mean the rest of your return is wrong.')];
    const reasons = dividendAgeReasons(Boolean(s.box130 || s.box133), at, person);
    if (s.box002 && s.box002 !== '0' && s.box002 !== '1') reasons.push(stop('box002', 'T5013_PARTNER',
      'BrightTax covers only limited partners with code 0 and non-active partners with code 1. Check the partner code with the issuer.'));
    if (s.box003 && s.box003 !== 'CAN' || s.box004 && s.box004 !== '1') reasons.push(stop(s.box003 && s.box003 !== 'CAN' ? 'box003' : 'box004',
      'T5013_RECIPIENT', 'BrightTax covers T5013 slips issued to individuals resident in Canada.'));
    if (s.box146 && s.box147 !== 'ordinary') reasons.push(stop('box147', 'T5013_INVESTMENT',
      'Ask the issuer whether box 146 is ordinary Canadian investment income. Other types may need a minimum tax adjustment.'));
    // T4068 box 108. The issuer has already restricted the losses in 104 and 107.
    const losses = -BigInt(Math.min(0, s.box104 ?? 0)) - BigInt(Math.min(0, s.box107 ?? 0));
    for (const key of ['box105', 'box106'] as const) {
      if (s[key] !== null && losses > BigInt(Math.max(0, s[key]))) {
        reasons.push(stop(key, 'T5013_AT_RISK', 'The losses in boxes 104 and 107 exceed the at-risk limit. Ask the issuer to check boxes 105, 106 and 108 before using this slip.'));
        break;
      }
    }
    return reasons;
  }),
  warnings: (slips, path) => {
    const notes: Warning[] = [];
    slips.forEach((s, i) => {
      const note = (key: string, code: string, message: string) => notes.push({ field: path + '[' + i + '].' + key, code, message });
      if (s.box108) note('box108', 'T5013_LOSS', 'Keep the loss in box 108 for a later year. You cannot deduct it in 2025. You can carry it forward indefinitely and may be able to use it when your at-risk amount allows.');
      if (s.box109) note('box109', 'T5013_PRIOR_LOSS', 'This estimate leaves out line 25100. Box 109 may reduce your tax if you have a positive at-risk amount in box 105. For a paper claim, attach a breakdown by year showing the losses and what you already claimed.');
      if (s.box113) note('box113', 'T5013_COST', 'Reduce the adjusted cost of your partnership units by box 113 once. Keep the adjusted cost for later. A negative cost can mean a gain to report this year.');
    });
    if (slips.some(hasAmounts)) notes.push({ field: path, code: 'T5013_RECORDS',
      message: 'Keep your T5013 slips and attach a copy to a paper return. If you had investment income or expenses, complete and keep Form T936 even if you are not claiming a capital gains deduction.' });
    return notes;
  },
  feeds: (slips, path) => slips.flatMap((s, i) => s.box168 === null ? [] :
    [{ line: '43700', input: path + '[' + i + '].box168', amount: s.box168 }]),
};
