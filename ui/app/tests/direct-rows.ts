import { calculateReturn } from '../../../engine/return';
import { formatDollars } from '../../../engine/money';
import { parseRateFile } from '../../../engine/rate-file';
import federal from '../../../data/2025/federal.json';
import saskatchewan from '../../../data/2025/saskatchewan.json';
import { reference } from './fixtures';

export { reference };

const rates = { federal: parseRateFile(federal), saskatchewan: parseRateFile(saskatchewan) };

export function directRows(file: string, additions = {}) {
  const answer = calculateReturn({...reference(file), ...additions}, rates);
  if (answer.status !== 'estimate') throw Error(file);
  return answer.result.lines.map(({ ref, value }) => [ref.form, ref.part ?? '', ref.line,
    value.kind === 'money' ? formatDollars(value.amount).replace(/[$,]/g, '') : String(value.count)]);
}
