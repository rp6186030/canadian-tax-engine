// An entry whose permitted amount becomes known only while working through the forms.
// Messages may name a calculated limit, but must never repeat the value the person typed.
export class EntryError extends Error {
  constructor(readonly field: string, message: string) {
    super(message);
    this.name = 'EntryError';
  }
}
