// Interest and investment income without a slip: 5000-D1 (2025) "Line 12100" rows 4, 5 and 7.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf
// (checked 2026-12-22).
import { readJoint, type Joint } from './jointInvestments';
import { ZERO, type Cents } from '../../money';
import { join, type Reader } from '../reader';
import type { Section } from '../section';

export type OtherInterest = Joint & {
  readonly creditedNotReceived: Cents; // row 4
  readonly onTaxRefund: Cents; // row 5
  readonly noSlip: Cents; // row 7
};

export const INTEREST_FIELDS = ['creditedNotReceived', 'onTaxRefund', 'noSlip'] as const;
const JOINT_ROWS = ['creditedNotReceived', 'noSlip'] as const; // rows 4 and 7

function read(reader: Reader, raw: unknown, path: string): OtherInterest | null | undefined {
  if (raw === null) return null;
  if (raw === undefined) return reader.fail(path, 'This is required. Say that there is none if you have no interest without a slip.');
  const obj = reader.object(raw, path, [...INTEREST_FIELDS, 'joint']);
  if (obj === undefined) return undefined;
  const creditedNotReceived = reader.requiredMoney(obj, 'creditedNotReceived', path);
  const onTaxRefund = reader.requiredMoney(obj, 'onTaxRefund', path);
  const noSlip = reader.requiredMoney(obj, 'noSlip', path);
  if (creditedNotReceived === undefined || onTaxRefund === undefined || noSlip === undefined) return undefined;
  return { ...readJoint(reader, obj, path), creditedNotReceived, onTaxRefund, noSlip };
}

export const otherInterest: Section<OtherInterest | null> = {
  none: null,
  read,
  reasons: () => [],
  // canada.ca "Line 12100": for a joint account or investment, report your share.
  warnings: (value, path) => (value === null ? [] : JOINT_ROWS.filter(key => value[key] !== ZERO).map(key => ({
    code: 'JOINT_INTEREST_SHARE', field: join(path, key),
    message: 'For a joint account or investment, enter only your share, generally based on how much you contributed.',
  }))),
  feeds: () => [], // the line 12100 worksheet works out the line
};
