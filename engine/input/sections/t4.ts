// The T4 slip. Box numbers: docs/line-map-2025-sk.md section 5. What version 1 leaves out:
// sections 5.3, 7 and 8 of that map, PLAN.md and DECISIONS.md.
import federal from '../../../data/2025/federal.json';
import { formatDollars, parseDollars, ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import type { Reason } from '../reason';
import { reasonAt, type Feed, type Section } from '../section';
import type { UnsupportedReason, Warning } from '../types';
import { DONATIONS_CARRYFORWARD_WARNING } from './donations';

// RC4120, "Box 10 - Province of employment". US and ZZ mean outside Canada's provinces.
export const EMPLOYMENT_PROVINCES = [
  'AB', 'BC', 'MB', 'NB', 'NL', 'NT', 'NS', 'NU', 'ON', 'PE', 'QC', 'SK', 'YT', 'US', 'ZZ',
] as const;
export type EmploymentProvince = (typeof EMPLOYMENT_PROVINCES)[number];

// CRA "T4 slip - Information for employers", box 45 dental access codes.
export const DENTAL_CODES = ['1', '2', '3', '4', '5'] as const;
export type DentalCode = (typeof DENTAL_CODES)[number];

export type T4Slip = Readonly<Record<InfoBox | DeductionBox | OutOfScopeBox, Cents>> & {
  readonly box10: EmploymentProvince;
  readonly box14: Cents;
  readonly box16: Cents;
  readonly box16A: Cents;
  readonly box18: Cents;
  readonly box20: Cents;
  readonly box22: Cents;
  // null is a blank box; 0 is a printed zero. The box 14 fallback belongs to the calculation.
  readonly box24: Cents | null;
  readonly box26: Cents | null;
  readonly box28: { readonly cppQpp: boolean; readonly ei: boolean; readonly ppip: boolean };
  readonly box44: Cents;
  readonly box45: DentalCode | null;
  readonly box46: Cents;
  readonly box52: Cents;
  readonly box55: Cents;
  readonly box66: Cents | null;
  readonly box67: Cents | null;
  readonly box85: Cents; // reminder only; medical expenses are entered separately
  // The answer to OTHER_BOX_QUESTION: the slip shows something that was not entered.
  readonly hasOtherBoxesOrCodes: boolean;
};

// --- Map 8.1 #4: Quebec employment, QPP and PPIP are not covered (working default) ---
export const QUEBEC_PROVINCE_REASON: Reason = {
  code: 'QUEBEC_EMPLOYMENT', cra: 'Form RC381',
  message: 'Employment in Quebec is not covered yet.',
};
const QUEBEC_QPP: Reason = {
  code: 'QUEBEC_QPP', cra: 'Form RC381',
  message: 'Quebec Pension Plan contributions are not covered yet.',
};
const QUEBEC_PPIP: Reason = {
  code: 'QUEBEC_PPIP', cra: 'T2204 line 4; T1 line 31200',
  message: 'Quebec parental insurance (PPIP) premiums are not covered yet.',
};

// T4 boxes already inside box 14 or for information only (map 5.2). Box 45 is a code, not money.
// Box 90 is not in the map: CRA's T4 slip page reports that benefit in box 14 and code 38 or 90.
export const INFO_BOXES = [
  'box30', 'box31', 'box32', 'box33', 'box34', 'box36', 'box38', 'box40', 'box56', 'box86', 'box90',
] as const;
export type InfoBox = (typeof INFO_BOXES)[number];

// Checklist notes from map 5.2. These do not block.
export const NORTHERN_BOXES = ['box32', 'box33'] as const satisfies readonly InfoBox[];

// T4 slip instructions. See docs/t4-amounts-2025.md.
const exemptMaximum = formatDollars(parseDollars(federal.values.volunteerExemptMaximum.amount)).replace(/\.00$/, '');
export const T4_AMOUNTS_HELP = [
  'Copy boxes 42, 77 and 87 as printed. Leave missing boxes blank. The only exception is taxable volunteer pay in box 87.',
  'Box 87 is taxable if the same employer also paid you as an employee for the same or similar duties. Add it to box 14 and leave box 87 blank. If box 24 or 26 is blank, enter the original box 14 amount there, or 0.00 if there was none.',
  `The exemption is up to ${exemptMaximum} for each employer, even with two slips.`,
  `If box 87 has an amount and you volunteered at least ${federal.values.volunteerHours.multiplier} hours, compare the exemption with the federal volunteer amount.`,
  'Box 42 is already in box 14. BrightTax adds box 77 to line 22900 automatically. Leave it out of T777 and GST370.',
  'If your slip shows only a repayment or exempt pay, enter 0.00 in box 14. If unsure, check with your employer.',
].join('\n');

// RC4120 Rev. 25, overflow slips and codes 38–43, 90–92. See docs/security-options-2025.md.
export const T4_OPTIONS_HELP = [
  'Enter codes from an overflow T4 once on the main slip because the extra slip leaves box 14 blank.',
  'Copy the amounts as printed. Boxes 38 and 90 are already in box 14.',
  'If unsure which slips go together, ask your employer.',
].join('\n');
const OPTIONS = ['box39', 'box41', 'box91', 'box92'] as const;
type DeductionBox = typeof OPTIONS[number] | 'box43' | 'box42' | 'box77' | 'box87';

function checkDeductions(reader: Reader, slip: T4Slip, path: string) {
  const deductions = OPTIONS.reduce((n, box) => n + BigInt(slip[box]), 0n);
  if (deductions > BigInt(slip.box38) + BigInt(slip.box90)) {
    reader.fail(join(path, OPTIONS.find(box => slip[box])!),
      'Check boxes 38 and 90, including any overflow slip. Together they must cover the deductions in boxes 39, 41, 91 and 92. Put codes from an overflow slip on the main T4. Ask your employer if a benefit is missing.');
  }
  if (slip.box42 > slip.box14) reader.fail(join(path, 'box42'),
    'Commissions in box 42 are already in box 14. Check both amounts and put overflow codes on the main slip.');
  if (slip.box87 > parseDollars(federal.values.volunteerExemptMaximum.amount)) reader.fail(join(path, 'box87'),
    'Box 87 exceeds the exemption for one employer. Enter each employer’s T4 separately or ask for a corrected slip.');
  if (slip.box43 > slip.box14) reader.fail(join(path, 'box43'),
    'Box 43 cannot exceed box 14. Put codes from an overflow slip on the main T4. If unsure, ask your employer.');
}

const INDIAN_ACT: Reason = {
  code: 'INDIAN_ACT_EXEMPT_INCOME', cra: 'Form T90',
  message: 'Income exempt under the Indian Act is not covered yet.',
};
const PAST_SERVICE: Reason = {
  code: 'PAST_SERVICE_PENSION', cra: 'T1 line 20700',
  message: 'Past service pension contributions for 1989 or earlier are not covered yet.',
};
const WORKER_INCOME: Reason = {
  code: 'SELF_EMPLOYMENT_SLIP_INCOME', cra: 'Forms T2121 and T2125',
  message: 'Fishing, agency, taxi and barber income is not covered yet.',
};

// Map 5.3, plus codes 94 and 95 (RC4120). A non-zero amount means unsupported.
export const OUT_OF_SCOPE_BOXES = {
  box17: QUEBEC_QPP,
  box17A: QUEBEC_QPP,
  box69: INDIAN_ACT,
  box71: INDIAN_ACT,
  box74: PAST_SERVICE,
  box75: PAST_SERVICE,
  box78: WORKER_INCOME,
  box79: WORKER_INCOME,
  box80: WORKER_INCOME,
  box81: WORKER_INCOME,
  box82: WORKER_INCOME,
  box83: WORKER_INCOME,
  box88: INDIAN_ACT,
  box94: INDIAN_ACT,
  box95: INDIAN_ACT,
} as const satisfies Readonly<Record<string, Reason>>;
export type OutOfScopeBox = keyof typeof OUT_OF_SCOPE_BOXES;

export const BOX55_REASON: Reason = QUEBEC_PPIP;

export const OUTSIDE_CANADA_REASON: Reason = {
  code: 'EMPLOYMENT_OUTSIDE_CANADA', cra: 'T4 box 10',
  message: 'Employment outside a Canadian province or territory is not covered yet.',
};
// The question behind T4Slip.hasOtherBoxesOrCodes. It catches entries the person left out.
export const OTHER_BOX_QUESTION =
  'Does this slip show any box or code with something in it that you have not entered here? Ignore your SIN (box 12), the pension plan registration number (box 50) and the employer\'s account number (box 54).';
export const OTHER_BOX_REASON: Reason = {
  code: 'T4_OTHER_BOX', cra: 'T4 slip',
  message: 'This slip has a box or code that was not entered and may not be covered yet.',
};
// DECISIONS.md (Raj): under 18 all year with CPP contributions gets no number.
export const ADULT_AGE = 18;
export const UNDER_18_CPP_REASON: Reason = {
  code: 'UNDER_18_WITH_CPP', cra: 'Schedule 8 Part 2; T4 boxes 16 and 16A',
  message: 'CPP contributions for someone under 18 for all of 2025 are not covered.',
};

// TEMPORARY, waiting on Raj: born in December, turning 18 in 2025, gives zero CPP months under
// Schedule 8 condition (a). No 0-month row is printed and DECISIONS.md does not cover it.
// Remove this, and its one use below, once Raj decides.
export const TURNED_18_IN_DECEMBER_CPP_REASON: Reason = {
  code: 'TURNED_18_IN_DECEMBER_WITH_CPP', cra: 'Schedule 8 Part 2, condition (a); T4 boxes 16 and 16A',
  message: 'CPP contributions for someone who turned 18 in December 2025 are waiting on a BrightTax project decision, so no number is shown yet. This is not a CRA rule excluding them.',
};

const OUT_BOX_IDS = Object.keys(OUT_OF_SCOPE_BOXES) as OutOfScopeBox[];
const OPTIONAL_MONEY_BOXES: readonly (InfoBox | DeductionBox | OutOfScopeBox)[] = [...INFO_BOXES, ...OPTIONS, 'box42', 'box43', 'box77', 'box87', ...OUT_BOX_IDS];
const SLIP_KEYS = [
  'box10', 'box14', 'box16', 'box16A', 'box18', 'box20', 'box22', 'box24', 'box26', 'box28',
  'box44', 'box45', 'box46', 'box52', 'box55', 'box66', 'box67', 'box85', 'hasOtherBoxesOrCodes', ...OPTIONAL_MONEY_BOXES,
];
const BOX28_KEYS = ['cppQpp', 'ei', 'ppip'];

function readSlip(reader: Reader, raw: unknown, path: string): T4Slip | undefined {
  const obj = reader.object(raw === undefined ? null : raw, path, SLIP_KEYS);
  if (obj === undefined) return undefined;
  const blankAsZero = (key: string): Cents => reader.money(obj, key, path) ?? ZERO;

  const others = Object.fromEntries(OPTIONAL_MONEY_BOXES.map(key => [
    key, Object.hasOwn(obj, key) ? blankAsZero(key) : ZERO,
  ])) as Record<InfoBox | DeductionBox | OutOfScopeBox, Cents>;

  const box28Path = join(path, 'box28');
  const box28 = reader.object(reader.get(obj, 'box28'), box28Path, BOX28_KEYS);
  const dental = reader.get(obj, 'box45');

  return {
    ...others,
    box10: reader.choice(obj, 'box10', path, EMPLOYMENT_PROVINCES) ?? 'SK',
    box14: reader.requiredMoney(obj, 'box14', path) ?? ZERO,
    box16: blankAsZero('box16'),
    box16A: blankAsZero('box16A'),
    box18: blankAsZero('box18'),
    box20: blankAsZero('box20'),
    box22: blankAsZero('box22'),
    box24: reader.money(obj, 'box24', path) ?? null,
    box26: reader.money(obj, 'box26', path) ?? null,
    box28: {
      cppQpp: box28 !== undefined && reader.boolean(box28, 'cppQpp', box28Path) === true,
      ei: box28 !== undefined && reader.boolean(box28, 'ei', box28Path) === true,
      ppip: box28 !== undefined && reader.boolean(box28, 'ppip', box28Path) === true,
    },
    box44: blankAsZero('box44'),
    box45: dental === undefined || dental === null ? null : reader.choice(obj, 'box45', path, DENTAL_CODES) ?? null,
    box46: reader.optionalMoney(obj, 'box46', path) ?? ZERO,
    box52: blankAsZero('box52'),
    box55: blankAsZero('box55'),
    box66: reader.optionalMoney(obj, 'box66', path) ?? null,
    box67: reader.optionalMoney(obj, 'box67', path) ?? null,
    box85: reader.optionalMoney(obj, 'box85', path) ?? ZERO,
    hasOtherBoxesOrCodes: reader.boolean(obj, 'hasOtherBoxesOrCodes', path) ?? false,
  };
}


function reasonsFor(slip: T4Slip, path: string, age: number, birthMonth: number): UnsupportedReason[] {
  const found: UnsupportedReason[] = [];
  const add = (box: string, reason: Reason): void => { found.push(reasonAt(join(path, box), reason)); };
  if (slip.box10 === 'QC') add('box10', QUEBEC_PROVINCE_REASON);
  if (slip.box10 === 'US' || slip.box10 === 'ZZ') add('box10', OUTSIDE_CANADA_REASON);
  for (const box of OUT_BOX_IDS) {
    if (slip[box] !== ZERO) add(box, OUT_OF_SCOPE_BOXES[box]);
  }
  if (slip.box55 !== ZERO) add('box55', BOX55_REASON);
  if (slip.hasOtherBoxesOrCodes) add('hasOtherBoxesOrCodes', OTHER_BOX_REASON);
  // Under 18 all year means they do not reach 18 in the tax year.
  if (age < ADULT_AGE) {
    if (slip.box16 !== ZERO) add('box16', UNDER_18_CPP_REASON);
    if (slip.box16A !== ZERO) add('box16A', UNDER_18_CPP_REASON);
  }
  // Temporary: see TURNED_18_IN_DECEMBER_CPP_REASON.
  if (age === ADULT_AGE && birthMonth === 12) {
    if (slip.box16 !== ZERO) add('box16', TURNED_18_IN_DECEMBER_CPP_REASON);
    if (slip.box16A !== ZERO) add('box16A', TURNED_18_IN_DECEMBER_CPP_REASON);
  }
  return found;
}

function warningsFor(slip: T4Slip, path: string): Warning[] {
  const found: Warning[] = [];
  if (slip.box46 !== ZERO) {
    // CRA T4 slip (25), Box 46: enter on Schedule 9 line 1. Checked 2026-12-23.
    // https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t4-slips/t4-statement-remuneration-paid.html
    found.push({
      code: 'T4_DONATIONS', field: `${path}.box46`,
      message: `Your T4 box 46 donation is added automatically to Schedule 9. Do not enter it again in donations. ${DONATIONS_CARRYFORWARD_WARNING}`,
    });
  }
  // Map 5.1: the blank box still falls back to box 14, so never tell the person to type zero.
  if (slip.box28.cppQpp && slip.box26 === null) {
    found.push({
      code: 'CPP_EXEMPT_BOX26_BLANK', field: `${path}.box26`,
      message: 'Box 28 says CPP exempt but box 26 is blank, so box 14 will be used. Check the slip or ask your employer for a corrected T4.',
    });
  }
  if (slip.box28.ei && slip.box24 === null) {
    found.push({
      code: 'EI_EXEMPT_BOX24_BLANK', field: `${path}.box24`,
      message: 'Box 28 says EI exempt but box 24 is blank, so box 14 will be used. Check the slip or ask your employer for a corrected T4.',
    });
  }
  for (const box of NORTHERN_BOXES) {
    if (slip[box] !== ZERO) {
      found.push({
        code: 'NORTHERN_RESIDENTS_CHECK', field: `${path}.${box}`,
        message: 'Check the northern residents section for a travel deduction on line 25500. Box 32 already includes the medical travel amount in box 33.',
      });
    }
  }
  return found;
}

const FEEDS = [
  ['10100', 'box14'], ['10120', 'box42'], ['22900', 'box77'], ['20600', 'box52'], ['20700', 'box20'], ['21200', 'box44'], ['43700', 'box22'],
  ['13000', 'box66'], ['13000', 'box67'], ['24400', 'box43'], ...OPTIONS.map(box => ['24900', box] as const),
] as const;

const at = (path: string, index: number): string => `${path}[${index}]`;

export const t4Slips: Section<readonly T4Slip[]> = {
  none: [],
  read: (reader, raw, path, otherYear) => {
    const slips: T4Slip[] = [];
    let premiums = 0n;
    if (!Array.isArray(raw)) return reader.fail(path, 'Enter a list of T4 slips. Use an empty list if you have none.');
    for (let index = 0; index < raw.length; index++) {
      // A hole must not be filled from the array's prototype.
      const slip = readSlip(reader, Object.hasOwn(raw, index) ? raw[index] : undefined, at(path, index));
      if (slip !== undefined) {
        if (!otherYear) checkDeductions(reader, slip, at(path, index));
        slips.push(slip);
        premiums += BigInt(slip.box85);
        if (premiums > BigInt(Number.MAX_SAFE_INTEGER)) {
          reader.fail(join(at(path, index), 'box85'), 'The total of the T4 box 85 amounts is too large. Check the amounts.');
        }
      }
    }
    return slips;
  },
  reasons: (slips, path, person) =>
    slips.flatMap((slip, index) => reasonsFor(slip, at(path, index), person.taxYear - person.birthYear, person.birthMonth)),
  warnings: (slips, path) => slips.flatMap((slip, index) => warningsFor(slip, at(path, index))),
  feeds: (slips, path) => FEEDS.flatMap(([line, box]): Feed[] =>
    slips.flatMap((slip, index) => {
      const amount = slip[box];
      return amount === null || (!amount && ['10120', '22900', '24400', '24900'].includes(line)) ? [] : [{ line, input: `${at(path, index)}.${box}`, amount }];
    })),
};
