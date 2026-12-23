// What one kind of slip or claim must provide. Each kind has its own file in sections/ and one
// line in sections/index.ts.
import type { FedLine } from '../federal/fed-lines';
import type { Cents } from '../money';
import type { Reader } from './reader';
import type { Reason } from './reason';
import type { UnsupportedReason, Warning } from './types';

export type Person = { readonly taxYear: number; readonly birthYear: number; readonly birthMonth: number };

// An entered amount that goes straight onto a T1 line, such as T4 box 22 onto line 43700.
// Several slips of any kind can feed one line. Leave blank boxes out.
export type Feed = { readonly line: FedLine; readonly input: string; readonly amount: Cents };

export type Section<T> = {
  // The entry that means "I have none". A missing entry is a mistake, never the same as none.
  readonly none: unknown;
  // Returns undefined when it has reported a problem that leaves nothing usable.
  // otherYear: not 2025, so rules that belong to 2025 must not run.
  readonly read: (reader: Reader, raw: unknown, path: string, otherYear: boolean) => T | undefined;
  readonly reasons: (value: T, path: string, person: Person) => readonly UnsupportedReason[];
  readonly warnings: (value: T, path: string) => readonly Warning[];
  readonly feeds: (value: T, path: string) => readonly Feed[];
};

export const reasonAt = (field: string, { code, cra, message }: Reason): UnsupportedReason => ({ code, field, cra, message });
