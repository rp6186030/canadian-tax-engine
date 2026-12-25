// T1163 and T1175 E (25), AGR-1 (25) and RC4060. Invented entries.
import { expect, test } from 'vitest';
import saskatchewan from '../../data/2025/saskatchewan.json';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { agriInvestQuestion } from '../../engine/input/sections/agriInvest';
import { parseRateFile } from '../../engine/rate-file';
import { moneyAt, type FormId } from '../../engine/result';
import { calculateReturn } from '../../engine/return';
import { rates } from './federal/helpers';

const files = { federal: rates, saskatchewan: parseRateFile(saskatchewan) };
const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
type Fields = Record<string, unknown>;
const z = '0.00';
const max = '90071992547409.91';
const run = (farming: unknown, extra: Fields = {}) => calculateReturn({ ...NO_ENTRIES, taxYear: 2025,
  birthYear: 1990, birthMonth: 6, maritalStatus: 'single', hasDependants: false,
  residentOfSaskatchewanAllYear: true, questions, farming, ...extra }, files);
function estimate(farming: unknown, extra?: Fields) {
  const answer = run(farming, extra);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const amount = (line: string, form: FormId = 'T1', part?: string) =>
    moneyAt(answer.result, part ? { form, line, part } : { form, line });
  return { ...answer, amount };
}

test('AGR-1 box 18, including an old account without a farm', () => {
  expect(agriInvestQuestion).toBe(`How much taxable money did you take out of AgriInvest Fund 2 in 2025?
- Use box 18 of your AGR-1 slip. If you have no slip, check the taxable withdrawals on your annual statement. Count each amount once.
- Include government contributions and interest withdrawn, even from an old account. Leave out your own deposits from Fund 1.
- Enter cents. Leave this off the farm and interest lines. Say none if you took nothing out of Fund 2.
- If a box 18 is negative, enter that amount separately with a minus sign. If unsure, ask the CRA before continuing.`);
  const withFund = (fund2: unknown) => run(null, { agriInvest: { fund2 } });
  expect(withFund(z)).toEqual(run(null));
  for (const bad of [null, undefined, 1, 'private-text']) {
    const answer = withFund(bad);
    expect(answer).toMatchObject({ status: 'invalid', problems: [{ field: 'agriInvest.fund2' }] });
    expect(JSON.stringify(answer)).not.toContain('private-text');
  }
  expect(withFund('-0.01')).toMatchObject({ status: 'unsupported', reasons: [{ code: 'AGRI_INVEST_NEGATIVE',
    field: 'agriInvest.fund2', cra: 'AGR-1 box 18 and T1 line 23200',
    message: 'A negative amount in AGR-1 box 18 goes on line 23200. BrightTax cannot calculate that deduction. Check the slip instructions before filing.' }] });
  // AGR-1 p. 2 sends the full positive amount to other income, with cents.
  const a = estimate(null, { agriInvest: { fund2: '123.45' } });
  expect(a.result.lines).toContainEqual({ ref: { form: 'T1', line: '13000' }, label: 'Other income (specify):',
    value: { kind: 'money', amount: 12345 }, working: 'Sum of slips: $123.45', basis: [{ kind: 'input', name: 'agriInvest.fund2' }] });
  expect(a.amount('15000')).toBe(12345);
  expect(run(null, { agriInvest: { fund2: max }, t4aSlips: [{ box028: '0.01', hasOtherBoxes: false }] }))
    .toMatchObject({ status: 'invalid', problems: [{ field: 'agriInvest.fund2' }] });
});
