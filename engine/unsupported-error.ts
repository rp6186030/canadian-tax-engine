import type { UnsupportedReason } from './input/types';

// A condition that becomes known only while working through the forms.
export class UnsupportedError extends Error {
  constructor(readonly reason: UnsupportedReason) {
    super(reason.message);
    this.name = 'UnsupportedError';
  }
}
