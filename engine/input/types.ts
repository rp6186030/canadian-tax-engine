// What a person enters, after parsing. No names, SINs, addresses or account numbers, ever.
// Each kind of slip or claim has its own type in sections/.
import type { SocialAssistance } from './social-assistance';
import type { QuestionId } from './scope';
import type { SectionValues } from './sections/index';

export type { T4Slip } from './sections/t4';
export type { RrspInput } from './sections/rrsp';

// Marital status choices on page 1 of the 2025 T1 (5000-R E (25)).
export const MARITAL_STATUSES = [
  'married', 'commonLaw', 'widowed', 'divorced', 'separated', 'single',
] as const;
export type MaritalStatus = (typeof MARITAL_STATUSES)[number];

export type TaxInput = SectionValues & {
  // Optional reconciliation across both partners' slips. Omit on existing returns.
  readonly socialAssistance?: SocialAssistance;
  // Earlier fees with no current activity. Check the slips without starting a form or CPP.
  readonly lateT4a?: Partial<Pick<SectionValues, 'selfEmployment' | 'farming'>>;
  readonly taxYear: number;
  readonly birthYear: number;
  readonly birthMonth: number;
  readonly maritalStatus: MaritalStatus;
  readonly hasDependants: boolean;
  readonly residentOfSaskatchewanAllYear: boolean;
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
