// T1 E (25) rows 15 and 45. CRA support pages and Folio S1-F3-C3 in docs/support-payments-2025.md.
import federal from '../../../data/2025/federal.json';
import { floorAtZero, formatDollars, parseDollars, subtract, type Cents } from '../../money';
import type { Reader } from '../reader';
import { reasonAt, type Section } from '../section';

const start = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' })
  .format(new Date(federal.values.childSupportRuleStart.date));

const dollars = (value: string) => formatDollars(parseDollars(value)).replace(/\.00$/, '');

export const SUPPORT_QUESTIONS = {
  total: [
    'How much support did you pay or receive in 2025? Enter payments made and payments received separately.',
    '- Add child and spousal support actually paid under all court orders or written agreements with each former partner. Include child support even if that was all.',
    '- Count a cheque when received, even if you cashed it later. Include support assigned to a province for social assistance.',
    '- Leave out gifts, extra amounts and payments outside the order or agreement. Leave out a lump sum only if you know it does not qualify as support.',
    '- Leave a side blank if there were no payments. If unsure what counts, check with the CRA.',
  ].join('\n'),
  childSupport: [
    'How much child support was due for 2025? Enter 0.00 if none. Include amounts still unpaid.',
    '- Count a combined amount for a child and a former partner entirely as child support unless a separate amount is for the partner alone.',
    '- If child support was overdue from earlier years, use the next step to see how much to add.',
  ].join('\n'),
  earlierYears: [
    'Was child support still owing from earlier years? If no, skip this step. If unsure, check with the CRA.',
    '- Start with the earliest year for each former partner. Apply all that year’s payments to child support first, even payments called spousal support.',
    '- Carry any unpaid child support into the next year and repeat. Add only what was still unpaid going into 2025. Do not add overdue amounts already covered this way.',
  ].join('\n'),
  ownSupportDue: 'You received less than the child support due. Was any support also due for you personally? Answer no if only child support was due. Answer yes if unsure.',
  retroactive: [
    'Did you pay or receive a lump sum for past support? If so, check Form T1198. Ask the CRA if unsure.',
    `- Give the recipient this form for a single catch-up payment of at least ${dollars(federal.values.supportCatchUpPayment.amount)} if you can deduct it and they must report it as income.`,
    `- If you received taxable support, report it all this year. If at least ${dollars(federal.values.supportPriorYears.amount)} applies to earlier years excluding interest, check whether the special calculation would help you. You must have been resident in Canada to request it.`,
  ].join('\n'),
  meetsConditions: [
    'Is all of this true for the support you entered? Answer no if unsure. Skip this if you entered no payments.',
    '- When each payment was made, you lived apart from your former spouse or common-law partner because your relationship had broken down.',
    '- A court order or written agreement set the amount for the living costs of the recipient, their children or both. It set a regular schedule unless the court ordered a lump sum for a specific past period.',
    '- Payments went to the recipient or an agent enforcing collection. The recipient could decide how to use the money.',
    `- If there was child support, it was non-taxable. This generally applies to orders and agreements made on or after ${start}. For an older one, check for a change or election with the CRA.`,
    '- If you counted any payments made before the order or agreement, it expressly covers them. They were made in the year of the order or agreement or the year before.',
    '- If you included a lump sum, it caught up overdue regular payments or covered a past period specified by a court. No Form T1198 applies.',
    '- If a Quebec order or someone outside Canada was involved, you checked that the same tax rules apply.',
    '- If you paid several people, compare the total with the child support due for each person. Answer no if one total was below and another above. Do this separately for payments received.',
  ].join('\n'),
};

type Payment = { readonly total: Cents; readonly childSupport: Cents };
type Received = Payment & { readonly ownSupportDue: boolean | null };
type Support = { readonly paid: Payment | null; readonly received: Received | null; readonly meetsConditions: boolean };

export function supportAmount(payment: Payment): Cents {
  return floorAtZero(subtract(payment.total, payment.childSupport));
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
    const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
    if (paid === undefined || received === undefined || meetsConditions === undefined) return undefined;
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
    return (paid?.total || received?.total) && !value.meetsConditions ? [reasonAt(path + '.meetsConditions', {
      code: 'SUPPORT_CONDITIONS', cra: 'T1 lines 12799, 12800, 21999 and 22000',
      message: 'Check the support payment conditions with the CRA. Special rules or separate calculations may apply. Include all taxable support you received.',
    })] : [];
  },
  warnings: (value, field) => value?.paid?.total || value?.received?.total ? [{
    code: 'SUPPORT_REGISTRATION', field,
    message: 'If an order or agreement includes spousal support, register it with the CRA using a separate Form T1158 for each one. Do not register one for child support alone. Keep your payment records. Check for any deductions you left out, including eligible fees or repayments. They could lower your tax.',
  }] : [],
  feeds: () => [],
};
