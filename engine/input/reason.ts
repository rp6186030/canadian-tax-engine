// Why no number is shown. lines names every printed line this keeps blocked, such as "T1 12100" or
// "SK428 72". tests/engine/input/coverage.test.ts checks that no line is left without an owner.
export type Reason = {
  readonly code: string;
  readonly cra: string;
  readonly message: string;
  readonly lines?: readonly string[];
};

// ask is the yes or no question. Yes means unsupported.
export type Question = Reason & { readonly lines: readonly string[]; readonly ask: string };
