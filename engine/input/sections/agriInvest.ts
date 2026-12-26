// AGR-1 (25) page 2, box 18. RC4060 p. 34 keeps Fund 2 off the farm statement.
import { ZERO, type Cents } from '../../money';
import { reasonAt, type Section } from '../section';

export const agriInvestQuestion = [
  'How much taxable money did you take out of AgriInvest Fund 2 in 2025?',
  '- Add the positive amounts from box 18 of your AGR-1 slips. For withdrawals without a slip, check the taxable amount on your annual statement. Count each amount once.',
  '- Include government contributions and interest withdrawn, even from an old account. Leave out your own deposits from Fund 1.',
  '- Enter cents. Leave this off the farm and interest lines. Say none if you took nothing out of Fund 2.',
  '- If any box 18 is negative, enter just that amount with a minus sign. Do not subtract it from positive amounts. If unsure, ask the CRA before continuing.',
].join('\n');

export const agriInvest: Section<{ readonly fund2: Cents } | null> = {
  none: null,
  read(reader, raw, path) {
    if (raw === null || raw === undefined) return null;
    const obj = reader.object(raw, path, ['fund2']);
    if (!obj) return undefined;
    const fund2 = reader.requiredMoney(obj, 'fund2', path, true);
    return fund2 === undefined ? undefined : fund2 ? { fund2 } : null;
  },
  reasons: (entry, path) => entry && entry.fund2 < ZERO ? [reasonAt(path + '.fund2', {
    code: 'AGRI_INVEST_NEGATIVE', cra: 'AGR-1 box 18 and T1 line 23200',
    message: 'A negative amount in AGR-1 box 18 goes on line 23200. BrightTax cannot calculate that deduction. Check the slip instructions before filing.',
  })] : [],
  warnings: () => [],
  feeds: (entry, path) => entry && entry.fund2 > ZERO ? [{ line: '13000', amount: entry.fund2, input: path + '.fund2' }] : [],
};
