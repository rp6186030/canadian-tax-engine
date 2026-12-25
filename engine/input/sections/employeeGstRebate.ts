// GST370 E (25), Chart 1 and Part B. T4044 Rev. 25, chapter 11.
// Sources and question checks in docs/employee-gst-2025.md, checked 2026-12-24.
import federal from '../../../data/2025/federal.json';
import type { Cents } from '../../money';
import { join } from '../reader';
import { reasonAt, type Section } from '../section';

const fields = ['expensesGst5', 'expensesHst13', 'expensesHst14', 'expensesHst15'] as const;
type Claim = Readonly<Record<typeof fields[number], Cents> & { meetsConditions: boolean }>;

const { employeeGst3A, employeeGst3B, employeeGst3C, employeeGst3D } = federal.values;
export const EMPLOYEE_GST_AMOUNTS = [
  'How much of your 2025 deductions on lines 22900 and 21200 qualifies for the employee GST/HST rebate?',
  '- Enter the expenses including tax, not just the tax. Enter zero for each unused rate.',
  '- Use Form GST370, Chart 1. Subtract ineligible costs in column 2 from the costs in column 1.',
  `- Enter the totals for 3A (${employeeGst3A.rate} GST), 3B (${employeeGst3B.rate} HST), 3C (${employeeGst3C.rate} HST) and 3D (${employeeGst3D.rate} HST). Count each expense once.`,
  '- Leave out T4 box 77. For commission expenses, count only the part you deducted after the commission limit.',
  '- For meals and entertainment, use the reduced amount from T777 line 4. Do not reduce it again.',
  '- If you deducted only dues, skip the charts. Enter eligible dues by rate directly from your receipts.',
].join('\n');

export const EMPLOYEE_GST_CONDITIONS = [
  'Can you confirm all of the following for the amounts you entered? Answer no if unsure and check with your employer or the CRA.',
  '- I am claiming as an employee for 2025. I included only costs I deducted this year. I left out personal use and costs I can only deduct in a later year.',
  '- Each employer for these costs is registered for GST/HST and was registered when I incurred the costs.',
  '- None of those employers was a listed financial institution at any time in 2025. Examples include banks, credit unions, investment dealers, trust companies, insurance companies and corporations mainly in the business of lending money.',
  '- I paid GST or HST at the rate shown for each amount. Provincial sales tax (PST) alone does not qualify.',
  '- I included any PST on purchases with GST. I included tips only if they were on the bill and I paid GST or HST on them.',
  '- I excluded exempt and zero-rated items, including insurance, interest, vehicle licences and registration, property taxes, residential rent, salaries and basic groceries.',
  '- I excluded purchases from unregistered suppliers and suppliers using simplified GST/HST registration. Most costs outside Canada do not qualify.',
  '- I left out trade-union dues. If I counted dues from line 21200, they are professional dues and the receipt shows GST or HST.',
  '- I left out any amount my employer reimbursed or must reimburse. None of these costs relates to an allowance I received, including an unreasonable allowance requiring Part C.',
  '- I left out costs where the tax was already rebated, refunded, credited or remitted, or I can recover it another way.',
  '- I excluded amounts covered by a credit note I received or a debit note I issued.',
  '- This is my only GST370 application for 2025. I am within four years of the end of the year the expenses relate to.',
].join('\n');

export const employeeGstRebate: Section<Claim | null> = {
  none: null,
  read(reader, raw, path) {
    if (raw === null) return null;
    const obj = reader.object(raw, path, [...fields, 'meetsConditions']);
    if (!obj) return undefined;
    const expensesGst5 = reader.requiredMoney(obj, 'expensesGst5', path);
    const expensesHst13 = reader.requiredMoney(obj, 'expensesHst13', path);
    const expensesHst14 = reader.requiredMoney(obj, 'expensesHst14', path);
    const expensesHst15 = reader.requiredMoney(obj, 'expensesHst15', path);
    const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
    if (expensesGst5 === undefined || expensesHst13 === undefined || expensesHst14 === undefined
      || expensesHst15 === undefined || meetsConditions === undefined) return undefined;
    const claim = { expensesGst5, expensesHst13, expensesHst14, expensesHst15, meetsConditions };
    const total = fields.reduce((sum, key) => sum + BigInt(claim[key]), 0n);
    if (total > BigInt(Number.MAX_SAFE_INTEGER)) return reader.fail(path, 'The expenses total too much to calculate safely. Check all four amounts.');
    return total === 0n ? null : claim;
  },
  reasons: (claim, path) => claim && !claim.meetsConditions ? [reasonAt(join(path, 'meetsConditions'), {
    code: 'EMPLOYEE_GST_CONDITIONS', cra: 'T1 line 45700, Form GST370',
    message: 'The employee rebate needs confirmation of the conditions shown. Check the expenses, receipts and employer eligibility with the CRA.',
  })] : [],
  warnings: () => [],
  feeds: () => [],
};
