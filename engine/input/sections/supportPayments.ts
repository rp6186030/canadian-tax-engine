// T1 E (25) rows 15 and 45. CRA support pages and Folio S1-F3-C3 in docs/support-payments-2025.md.
import federal from '../../../data/2025/federal.json';
import { floorAtZero, formatDollars, parseDollars, subtract, type Cents } from '../../money';
import type { Reader } from '../reader';
import { reasonAt, type Section } from '../section';
import type { Warning } from '../types';

const firstDay = new Date(federal.values.childSupportRuleStart.date);
const start = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(firstDay);
const month = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
export const supportCutoffMonth = month.format(firstDay);
const priorMonth = month.format(Date.UTC(firstDay.getUTCFullYear(), firstDay.getUTCMonth(), 0));
const dollars = (value: string) => formatDollars(parseDollars(value)).replace(/\.00$/, '');

export const SUPPORT_QUESTIONS = {
  total: [
    'How much support did you pay or receive in 2025? Enter payments made and received separately. Leave a side blank if there were none.',
    '- Add all support actually paid under a court order or written agreement, even if it was only child support.',
    '- Leave out money under only a verbal agreement, gifts and anything above the set amount.',
    '- Leave out money that went to someone else, such as a landlord or daycare, or had to be spent a certain way. If you paid it, you may be missing a deduction. Payments through a support enforcement office count.',
    '- Include a lump sum if it caught up overdue regular payments or a court order set it for a past period. If it replaced future payments or cancelled what was owing, check with the CRA.',
    '- If you received support, count a cheque in the year you got it. Include support assigned to a province for social assistance.',
    '- Leave interest on late payments out of support. If you paid interest, you cannot deduct it. If you received interest, report it as income.',
  ].join('\n'),
  childSupport: [
    'How much child support was due for 2025, paid or not? Enter 0.00 if none.',
    `- If only child support was ever due, under orders or agreements made after ${priorMonth}, enter the total again and skip the next step. None of it is taxable or deductible.`,
    '- If one amount covers a child and a former partner together, count all of it as child support.',
    '- If you left payments to someone else out of the total, leave them out here too.',
  ].join('\n'),
  earlierYears: [
    'Was child support short in any year before 2025? If not, skip this step. If unsure, check with the CRA.',
    '- For each former partner, add up all the earlier years: the child support due, plus the support you could deduct on line 22000 or reported on line 12800. Subtract all the support paid in those years. If the answer is above zero, add it to the child support due for 2025.',
    '- For example, $9,000 due plus $4,200 deducted, minus $13,200 paid, is zero. Add nothing.',
  ].join('\n'),
  ownSupportDue: 'You received less than the child support due. Was any support also due for you personally? Answer no if only child support was due. Answer yes if unsure.',
};

type Payment = { readonly total: Cents; readonly childSupport: Cents };
type Received = Payment & { readonly ownSupportDue: boolean | null };
type Support = { readonly paid: Payment | null; readonly received: Received | null; readonly meetsConditions: boolean };

export function supportAmount(payment: Payment): Cents {
  return floorAtZero(subtract(payment.total, payment.childSupport));
}

// A shortfall still needs the checks, even when the deduction or taxable amount is zero.
function needsConditions(paid: Payment | null, received: Payment | null): boolean {
  return paid?.total !== paid?.childSupport || received?.total !== received?.childSupport;
}

export function supportConditionsQuestion(paid: Payment | null, received: Payment | null): string | null {
  if (!needsConditions(paid, received)) return null;
  const points = [
    'Is all of this true for the support you entered? Answer no if unsure.',
    "- If you were a couple, you lived apart because your relationship had broken down. Otherwise, the payer was a legal parent of the recipient's child and a court order set the support.",
    '- The order or agreement set regular payments, or a court order set support for a past period. It said how much was only for the living costs of the former partner or other parent.',
    '- The money went to the recipient, a support enforcement office or a province, and the recipient could spend it freely.',
    '- Any lump sum caught up overdue regular payments without cancelling any, or covered a past period set by a court order.',
    '- If you counted payments made before the order or agreement, it says they count. They were made in the same year or the year before.',
    '- If either of you lived outside Canada, you checked that a tax treaty does not change the result.',
  ];
  if (paid?.childSupport || received?.childSupport) points.push(
    `- Any child support came from an order or agreement made on or after ${start}, or you checked that it is not taxable.`,
  );
  if (paid && supportAmount(paid)) points.push(
    '- You are not also claiming the spouse or common-law partner amount for the person you paid.',
  );
  return points.join('\n');
}

function readSide(reader: Reader, raw: unknown, path: string, received: boolean): Received | null | undefined {
  if (raw === null) return null;
  const keys = ['total', 'childSupport'];
  if (received) keys.push('ownSupportDue');
  const obj = reader.object(raw, path, keys);
  if (!obj) return undefined;
  const total = reader.requiredMoney(obj, 'total', path);
  const childSupport = reader.requiredMoney(obj, 'childSupport', path);
  if (total === undefined || childSupport === undefined) return undefined;
  const ownSupportDue = received && reader.get(obj, 'ownSupportDue') != null
    ? reader.boolean(obj, 'ownSupportDue', path) : null;
  if (ownSupportDue === undefined) return undefined;
  if (received && total < childSupport && ownSupportDue === null) {
    return reader.fail(path + '.ownSupportDue', SUPPORT_QUESTIONS.ownSupportDue);
  }
  return { total, childSupport, ownSupportDue };
}

export const supportPayments: Section<Support | null> = {
  none: null,
  read(reader, raw, path) {
    if (raw == null) return null;
    const obj = reader.object(raw, path, ['paid', 'received', 'meetsConditions']);
    if (!obj) return undefined;
    const paid = readSide(reader, reader.get(obj, 'paid'), path + '.paid', false);
    const received = readSide(reader, reader.get(obj, 'received'), path + '.received', true);
    if (paid === undefined || received === undefined) return undefined;
    const meetsConditions = !needsConditions(paid, received) && reader.get(obj, 'meetsConditions') == null
      ? false : reader.boolean(obj, 'meetsConditions', path);
    if (meetsConditions === undefined) return undefined;
    return { paid: paid && { total: paid.total, childSupport: paid.childSupport }, received, meetsConditions };
  },
  reasons(value, path) {
    if (!value) return [];
    const { paid, received } = value;
    if (received?.ownSupportDue && received.total < received.childSupport) {
      return [reasonAt(path + '.received.ownSupportDue', {
        code: 'SUPPORT_RECEIVED_SHORTFALL', cra: 'T1 line 12800 and Income Tax Folio S1-F3-C3, paragraph 3.16',
        message: 'CRA guidance disagrees about how much support to report when child support was not fully paid and support was also due for you. Ask the CRA how much to report on line 12800.',
      })];
    }
    return !value.meetsConditions && needsConditions(paid, received) ? [reasonAt(path + '.meetsConditions', {
      code: 'SUPPORT_CONDITIONS', cra: 'T1 lines 12799, 12800, 21999 and 22000',
      message: 'Check these support payments with the CRA. If you paid the support, you can leave your payments out and get an estimate without the deduction. If you received it, do not leave out taxable support.',
    })] : [];
  },
  warnings(value, field) {
    if (!value?.paid?.total && !value?.received?.total) return [];
    const warnings: Warning[] = [{
      code: 'SUPPORT_REGISTRATION', field,
      message: 'If an order or agreement includes spousal support, register it with the CRA using a separate Form T1158 for each one. Do not register one for child support alone. Keep your payment records. Check for any deductions you left out, including eligible fees or repayments. They could lower your tax.',
    }];
    if (value.paid && supportAmount(value.paid)) warnings.push({
      code: 'SUPPORT_T1198_PAID', field: field + '.paid.total',
      message: `If you made one catch-up payment of at least ${dollars(federal.values.supportCatchUpPayment.amount)} that you can deduct, give the recipient a filled-out Form T1198.`,
    });
    if (value.received && supportAmount(value.received)) warnings.push({
      code: 'SUPPORT_T1198_RECEIVED', field: field + '.received.total',
      message: `Report all taxable support in the year you received it. If at least ${dollars(federal.values.supportPriorYears.amount)} of a lump sum was for earlier years, not counting interest, and you were resident in Canada, you can send Form T1198 with your return and ask the CRA to tax that part as if you got it in those years. This estimate leaves that out.`,
    });
    return warnings;
  },
  feeds: () => [],
};
