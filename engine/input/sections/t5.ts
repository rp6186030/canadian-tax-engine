// The T5 slip, Statement of Investment Income. Box meanings: CRA guide T4015 (2025), chapter 4,
// https://www.canada.ca/content/dam/cra-arc/formspubs/pub/t4015/t4015-25e.pdf (checked 2026-12-22).
// Which boxes go on line 12100: 5000-D1 (2025) "Line 12100" row 2 lists 13, 14, 15 and 30.
// The back of the 2025 slip sends 13, 14 and 30 to line 12100 too:
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5/t5-fill-25e.pdf (checked 2026-12-22).
// Box 15 is foreign income. See docs/foreign-income-2025.md. Joint accounts, report only your share:
// https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12100-interest-other-investment-income.html
// (checked 2026-12-24).
// Dividend boxes: CRA T5 slip information for individuals and 5000-D1 E (25), pages 1 and 8,
// checked 2026-12-23. The box amounts are copied, never recomputed; links: docs/dividends-2025.md.
import { ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import type { Reason } from '../reason';
import { reasonAt, type Section } from '../section';
import type { UnsupportedReason, Warning } from '../types';
import { readCountry } from './foreignIncome';
import { dividendAgeReasons } from './dividends';

export const INTEREST_BOXES = ['box13', 'box14', 'box15', 'box30'] as const;
export type InterestBox = (typeof INTEREST_BOXES)[number];

export const DIVIDEND_BOXES = ['box10', 'box11', 'box12', 'box24', 'box25', 'box26'] as const;
export type DividendBox = (typeof DIVIDEND_BOXES)[number];
// A non-zero amount in any of these means no number.
export const OUT_OF_SCOPE_T5_BOXES = {
  box17: { code: 'T5_ROYALTIES', cra: 'T1 lines 10400, 12100 and 13500', message: 'Royalties are not covered yet.' },
  box19: { code: 'T5_ACCRUED_ANNUITY', cra: 'T5 box 19; T1 lines 11500 and 12100', message: 'Accrued income from annuities and life insurance policies in box 19 is not covered yet.' },
} as const satisfies Readonly<Record<string, Reason>>;
export type OutOfScopeT5Box = keyof typeof OUT_OF_SCOPE_T5_BOXES;

export const T5_FOREIGN_CURRENCY_REASON: Reason = {
  code: 'T5_FOREIGN_CURRENCY', cra: 'T5 box 27',
  message: 'This slip is in a foreign currency. Convert each amount to Canadian dollars, generally at the Bank of Canada rate for the day the income arose. For several payments in the year, you can use the annual average rate. Then enter the converted amounts and leave box 27 blank.',
};
export const T5_CANCELLED_REASON: Reason = {
  code: 'T5_CANCELLED_SLIP', cra: 'T5 box 21',
  message: 'Box 21 says this slip is cancelled, so its amounts cannot be used. Remove it, and enter the slip that replaces it if there is one.',
};
export const T5_JOINT_REASON: Reason = {
  code: 'T5_JOINT_ACCOUNT', cra: 'T5 box 23; T1 line 12100',
  message: 'For a joint T5, BrightTax covers only your share of Canadian interest in box 13.',
};
export const T5_NOT_INDIVIDUAL_REASON: Reason = {
  code: 'T5_NOT_AN_INDIVIDUAL', cra: 'T5 box 23',
  message: 'Box 23 says this slip was not issued to an individual, which is not covered.',
};
export const T5_OTHER_BOX_QUESTION =
  'Does this slip show any box or code with something in it that you have not entered here? Ignore your SIN (box 22), the transit number (box 28) and your account number (box 29). Also ignore box 27 if you converted every amount to Canadian dollars.';
export const T5_OTHER_BOX_REASON: Reason = {
  code: 'T5_OTHER_BOX', cra: 'T5 slip',
  message: 'This slip has a box or code that was not entered and may not be covered yet.',
};

const REPORT_CODES = ['O', 'A', 'C'] as const; // original, amended, cancelled
const RECIPIENT_TYPES = ['1', '2', '3', '4', '5'] as const;

export type T5Slip = Readonly<Record<OutOfScopeT5Box, Cents>> & Readonly<Record<InterestBox | DividendBox, Cents | null>> & {
  readonly box16: Cents | null;
  readonly foreignCountry: string | null;
  readonly treatyExempt: boolean | null;
  readonly box18: Cents | null; // T5 (25), page 2, Schedule 3 line 17400
  readonly box21: (typeof REPORT_CODES)[number] | null;
  readonly box23: (typeof RECIPIENT_TYPES)[number] | null;
  readonly box27: boolean; // something is in the box
  // The answer to T5_OTHER_BOX_QUESTION.
  readonly hasOtherBoxesOrCodes: boolean;
};

const OUT_BOX_IDS = Object.keys(OUT_OF_SCOPE_T5_BOXES) as OutOfScopeT5Box[];
// These identify a person or account, so they are never taken.
const PRIVATE_BOXES = ['box22', 'box28', 'box29'];
const SLIP_KEYS = [...INTEREST_BOXES, ...DIVIDEND_BOXES, ...OUT_BOX_IDS, ...PRIVATE_BOXES, 'box16', 'foreignCountry', 'treatyExempt', 'box18', 'box21', 'box23', 'box27', 'hasOtherBoxesOrCodes'];

function readSlip(reader: Reader, raw: unknown, path: string): T5Slip | undefined {
  const obj = reader.object(raw === undefined ? null : raw, path, SLIP_KEYS);
  if (obj === undefined) return undefined;
  const given = (key: string): boolean => reader.get(obj, key) !== undefined && reader.get(obj, key) !== null;
  const amount = (key: string): Cents | null => reader.optionalMoney(obj, key, path) ?? null;

  for (const box of PRIVATE_BOXES) {
    if (given(box)) reader.fail(join(path, box), 'Leave this box out. SINs, transit and account numbers are never needed.');
  }
  const currency = reader.get(obj, 'box27');
  if (given('box27') && (typeof currency !== 'string' || currency.trim() === '')) {
    reader.fail(join(path, 'box27'), 'Enter the currency code as text, or leave the box blank.');
  }

  const dividends = Object.fromEntries(DIVIDEND_BOXES.map(box => [box, amount(box)])) as Record<DividendBox, Cents | null>;
  // A positive amount needs all three printed boxes in that dividend group (issue #55).
  for (const group of [['box10', 'box11', 'box12'], ['box24', 'box25', 'box26']] as const) {
    if (group.some(box => (dividends[box] ?? ZERO) > ZERO)) {
      for (const box of group) {
        if (!given(box)) reader.fail(join(path, box), 'Enter all three boxes in this dividend group, including any zero amount.');
      }
    }
    const [actual, taxable, credit] = group.map(box => dividends[box]);
    // T4015 E (25), chapter 4, pp. 9/11 (checked 2026-12-23): taxable = actual +
    // a non-negative gross-up; either credit method gives no more than the gross-up or actual
    // dividend. These inequalities survive cent rounding on each payment and aggregation.
    // Only these necessary relationships are enforced. No annual percentage equality or fixed
    // cent tolerance: repeated payments and either CRA credit method can round differently.
    if (actual !== null && actual !== undefined && taxable !== null && taxable !== undefined && credit !== null && credit !== undefined) {
      // T4015's 15%/38% gross-ups cannot exceed a non-negative whole-cent payment,
      // even rounded per payment: rounding is monotone and the payment is already whole cents.
      // Adding payments preserves that bound; the alternative credit methods do not change it.
      if (taxable < actual || (actual === ZERO && taxable > ZERO) || taxable - actual > actual) {
        reader.fail(join(path, group[1]), 'These dividend boxes cannot go together. Check the actual and taxable amounts on your T5 slip.');
      }
      if (credit > actual || credit > taxable || (taxable >= actual && credit > taxable - actual)) {
        reader.fail(join(path, group[2]), 'These dividend boxes cannot go together. Check the dividend tax credit on your T5 slip.');
      }
    }
  }

  const box15 = amount('box15');
  const box16 = amount('box16');
  const foreignCountry = box15 || box16 || given('foreignCountry')
    ? readCountry(reader, reader.get(obj, 'foreignCountry'), join(path, 'foreignCountry')) ?? null : null;
  if (box16 && !box15) reader.fail(join(path, 'box16'), 'Check the foreign income in box 15 for this tax.');

  return {
    ...dividends, box15, box16, foreignCountry,
    treatyExempt: given('treatyExempt') ? reader.boolean(obj, 'treatyExempt', path) ?? null : null,
    ...Object.fromEntries(OUT_BOX_IDS.map(box => [box, amount(box) ?? ZERO])) as Record<OutOfScopeT5Box, Cents>,
    box13: amount('box13'),
    box14: amount('box14'),
    box18: amount('box18'),
    box30: amount('box30'),
    box21: given('box21') ? reader.choice(obj, 'box21', path, REPORT_CODES) ?? null : null,
    box23: given('box23') ? reader.choice(obj, 'box23', path, RECIPIENT_TYPES) ?? null : null,
    box27: given('box27'),
    hasOtherBoxesOrCodes: reader.boolean(obj, 'hasOtherBoxesOrCodes', path) ?? false,
  };
}

function reasonsFor(slip: T5Slip, path: string): UnsupportedReason[] {
  const found: UnsupportedReason[] = [];
  const add = (box: string, reason: Reason): void => { found.push(reasonAt(join(path, box), reason)); };
  for (const box of OUT_BOX_IDS) {
    if (slip[box] !== ZERO) add(box, OUT_OF_SCOPE_T5_BOXES[box]);
  }
  if (slip.box21 === 'C') add('box21', T5_CANCELLED_REASON);
  if (slip.box23 === '2') {
    // Box 13 is Canadian interest. Boxes 14, 15 and 30 also reach 12100 but are different kinds of income.
    if (slip.box14 || slip.box15 || slip.box16 || slip.box30 || slip.box18 || DIVIDEND_BOXES.some(box => slip[box])) add('box23', T5_JOINT_REASON);
  } else if (slip.box23 !== null && slip.box23 !== '1') add('box23', T5_NOT_INDIVIDUAL_REASON);
  if (slip.box27) add('box27', T5_FOREIGN_CURRENCY_REASON);
  if (slip.hasOtherBoxesOrCodes) add('hasOtherBoxesOrCodes', T5_OTHER_BOX_REASON);
  return found;
}

function warningsFor(slip: T5Slip, path: string): Warning[] {
  const found: Warning[] = [];
  if (slip.box23 === '2' && slip.box13) found.push({
    code: 'JOINT_INTEREST_SHARE', field: join(path, 'box13'),
    message: 'Check that box 13 includes only your share of the joint interest, generally based on how much you contributed.',
  });
  if (slip.box21 === 'A') {
    found.push({
      code: 'T5_AMENDED', field: join(path, 'box21'),
      message: 'Box 21 says this slip is amended. Enter only the amended slip, not the one it replaces.',
    });
  }
  return found;
}

const at = (path: string, index: number): string => `${path}[${index}]`;

export const t5Slips: Section<readonly T5Slip[]> = {
  none: [],
  read: (reader, raw, path) => {
    if (!Array.isArray(raw)) return reader.fail(path, 'This is required. Enter an empty list if you have no T5 slips.');
    const slips: T5Slip[] = [];
    for (let index = 0; index < raw.length; index++) {
      const slip = readSlip(reader, Object.hasOwn(raw, index) ? raw[index] : undefined, at(path, index));
      if (slip !== undefined) slips.push(slip);
    }
    return slips;
  },
  reasons: (slips, path, person) => slips.flatMap((slip, index) => [
    ...reasonsFor(slip, at(path, index)),
    ...dividendAgeReasons(DIVIDEND_BOXES.some(box => (slip[box] ?? ZERO) > ZERO), at(path, index), person),
  ]),
  warnings: (slips, path) => slips.flatMap((slip, index) => warningsFor(slip, at(path, index))),
  feeds: () => [], // the dividend and interest worksheets and Schedule 3 read the boxes
};
