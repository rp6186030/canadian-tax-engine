// What a person enters, after parsing. No names, SINs, addresses or account numbers, ever.
// Box numbers: line map section 5. RRSP lines: Schedule 7 (5000-S7 E (25)).
import type { Cents } from '../money';
import type { InfoBox, OutOfScopeBox, QuestionId } from './scope';

// Marital status choices on page 1 of the 2025 T1 (5000-R E (25)).
export const MARITAL_STATUSES = [
  'married', 'commonLaw', 'widowed', 'divorced', 'separated', 'single',
] as const;
export type MaritalStatus = (typeof MARITAL_STATUSES)[number];

// RC4120, "Box 10 - Province of employment". US and ZZ mean outside Canada's provinces.
export const EMPLOYMENT_PROVINCES = [
  'AB', 'BC', 'MB', 'NB', 'NL', 'NT', 'NS', 'NU', 'ON', 'PE', 'QC', 'SK', 'YT', 'US', 'ZZ',
] as const;
export type EmploymentProvince = (typeof EMPLOYMENT_PROVINCES)[number];

// CRA "T4 slip - Information for employers", box 45 dental access codes.
export const DENTAL_CODES = ['1', '2', '3', '4', '5'] as const;
export type DentalCode = (typeof DENTAL_CODES)[number];

export type T4Slip = Readonly<Record<InfoBox | OutOfScopeBox, Cents>> & {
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
  readonly box52: Cents;
  readonly box55: Cents;
  // The answer to OTHER_BOX_QUESTION: the slip shows something that was not entered.
  readonly hasOtherBoxesOrCodes: boolean;
};

export type RrspInput = {
  readonly unusedContributions: Cents; // line 1
  readonly contributionsMar4ToDec31of2025: Cents; // line 2
  readonly contributionsJan1ToMar2of2026: Cents; // line 3
  readonly deductionLimit: Cents; // line 11; the form prints no floor, so it may be negative
  readonly amountToDeduct: Cents | null; // line 18; null means the maximum on line 17
};

export type TaxInput = {
  readonly taxYear: number;
  readonly birthYear: number;
  readonly birthMonth: number;
  readonly maritalStatus: MaritalStatus;
  readonly hasDependants: boolean;
  readonly residentOfSaskatchewanAllYear: boolean;
  readonly t4Slips: readonly T4Slip[];
  readonly rrsp: RrspInput | null;
  readonly questions: Readonly<Record<QuestionId, boolean>>;
};

// Only the supported branch promises the covered year.
export type SupportedTaxInput = TaxInput & { readonly taxYear: 2025 };

// field is a path such as "t4Slips[1].box16". Messages never repeat what was typed.
export type Problem = { readonly field: string; readonly message: string };
export type UnsupportedReason = Problem & {
  readonly code: string;
  readonly cra: string; // the CRA line or form the reason relates to
};
export type Warning = Problem & { readonly code: string };

// The parsed data has a different name on each branch, so code that wants `input`
// cannot compile until it has checked for 'supported'.
export type InputCheck =
  | { readonly status: 'invalid'; readonly problems: readonly Problem[] }
  | {
      readonly status: 'unsupported';
      readonly unsupportedInput: TaxInput;
      readonly reasons: readonly UnsupportedReason[];
    }
  | { readonly status: 'supported'; readonly input: SupportedTaxInput; readonly warnings: readonly Warning[] };
