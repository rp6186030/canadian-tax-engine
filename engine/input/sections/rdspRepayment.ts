// CRA line 23200, Repayment of amounts included in income. See docs/rdsp-income-2025.md.
import type { Cents } from '../../money';
import { reasonAt, type Section } from '../section';

export const RDSP_REPAYMENT = [
  'Enter the RDSP income you repaid in 2025. Leave this blank if you repaid none.',
  'Are both statements true? Answer no if you are unsure.',
  '- I included this amount in RDSP income on my 2025 return or an earlier return.',
  '- I counted only what I paid back. I left out any grants or bonds the plan returned to the government.',
].join('\n');

export const rdspRepayment: Section<{ readonly amount: Cents; readonly meetsConditions: boolean } | null> = {
  none: null,
  read(reader, raw, path) {
    if (raw === null) return null;
    const obj = reader.object(raw, path, ['amount', 'meetsConditions']);
    if (!obj) return undefined;
    const amount = reader.requiredMoney(obj, 'amount', path);
    const meetsConditions = reader.boolean(obj, 'meetsConditions', path);
    return amount === undefined || meetsConditions === undefined ? undefined : { amount, meetsConditions };
  },
  reasons: (claim, path) => claim?.amount && !claim.meetsConditions ? [reasonAt(`${path}.meetsConditions`, {
    code: 'RDSP_REPAYMENT', cra: 'T1 line 23200',
    message: 'Check that you repaid the amount in 2025 and reported it as RDSP income for 2025 or an earlier year. BrightTax cannot deduct an unconfirmed repayment.',
  })] : [],
  warnings: () => [],
  feeds: (claim, path) => claim?.amount ? [{ line: '23200', amount: claim.amount, input: `${path}.amount` }] : [],
};
