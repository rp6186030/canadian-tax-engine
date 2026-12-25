// 5000-R E (25) rows 15 and 45. See docs/support-payments-2025.md.
import type { AddedLine } from '../added-lines';
import { supportAmount } from '../input/sections/supportPayments';
import { show, worksheet } from './worksheet';

export function supportPayments(side: 'paid' | 'received'): AddedLine {
  return input => draft => {
    const entry = input.supportPayments?.[side];
    if (!entry?.total) return null;
    const received = side === 'received';
    const path = 'supportPayments.' + side;
    const label = `Support payments ${received ? 'received' : 'made'} (go to canada.ca/taxes-support-payments)`;
    const t1 = worksheet(draft.taxYear, 'T1', undefined, draft.lines);
    const total = t1.money(received ? '12799' : '21999', label + ' Total', entry.total,
      `Child and spousal support ${side} in 2025`, [{ input: path + '.total' }]);
    return t1.money(received ? '12800' : '22000', label + (received ? ' Taxable amount' : ' Allowable deduction'),
      supportAmount(entry), `${show(total.amount)} minus ${show(entry.childSupport)} for child support, not below zero`,
      [total, { input: path + '.childSupport' },
        ...(entry.total !== entry.childSupport ? [{ input: 'supportPayments.meetsConditions' }] : []),
        ...(received && entry.total < entry.childSupport ? [{ input: path + '.ownSupportDue' }] : [])]);
  };
}
