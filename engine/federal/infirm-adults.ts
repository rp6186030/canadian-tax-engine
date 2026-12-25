// Schedule 5 pages 2 and 4 (25). See docs/infirm-adults-2025.md.
import type { AddedLine } from '../added-lines';
import type { Draft } from '../draft';
import { add, floorAtZero, minCents, subtract } from '../money';
import type { RateFile } from '../rate-file';
import { federalRates, show, worksheet, type Worksheet } from './worksheet';

// The partner and eligible dependant calculations start with the same three rows.
export function schedule5Base(draft: Draft, s: Worksheet, file: RateFile, partner: boolean,
  caregiver: boolean, field: string) {
  const basic = draft.get('T1', '30000');
  const one = s.money('1', 'Basic personal amount from line 30000 of your return', basic.amount, 'T1 line 30000', [basic]);
  if (!caregiver) return s.money('3', 'Line 1 plus line 2', one.amount, 'Line 1. No Canada caregiver amount on line 2',
    [one, { input: field }]);
  const unit = federalRates(file, draft.taxYear).amount(partner ? 'infirmPartner' : 'infirmEligibleDependant');
  const dollars = show(unit.amount).replace(/\.00$/, '');
  const two = s.money(partner ? '51090' : '51100', partner
    ? `If you are eligible for the Canada caregiver amount for your spouse or common-law partner, enter ${dollars} (see line 30425 on page 4).`
    : `If you are eligible for the Canada caregiver amount for your dependant (other than your infirm child under 18 years of age), enter ${dollars} (2) (see line 30425 below).`,
    unit.amount, show(unit.amount), [unit, { input: field }]);
  return s.money('3', 'Line 1 plus line 2', add(one.amount, two.amount),
    `${show(one.amount)} plus ${show(two.amount)}`, [one, two]);
}

export const caregiver30425: AddedLine = (input, files) => draft => {
  const partner = input.partner?.caregiver;
  if (!partner && !input.otherDependants.some(p => p.care?.eligibleDependant?.caregiver)) return null;
  const line = partner ? '30300' : '30400';
  const supplement = draft.get('Schedule 5', partner ? '51090' : '51100', 'Line ' + line);
  const income = draft.get('Schedule 5', partner ? '4' : '51106', 'Line ' + line);
  const rates = federalRates(files.federal, draft.taxYear);
  const threshold = rates.amount('infirmAdultThreshold');
  const base = rates.amount('infirmAdultBase');
  if (income.amount <= threshold.amount || income.amount >= base.amount) return null;

  const s = worksheet(draft.taxYear, 'Schedule 5', 'Line 30425', draft.lines);
  const one = s.money('1', 'Base amount', base.amount, show(base.amount), [base]);
  const two = s.money('2', 'Net income for this person from line 23600 of their return', income.amount,
    `Schedule 5, line ${line}, row 4`, [income, supplement, threshold]);
  const cap = rates.amount('infirmAdultMaximum');
  const three = s.money('3', `Line 1 minus line 2 (if negative, enter "0") (maximum ${show(cap.amount).replace(/\.00$/, '')})`,
    minCents(cap.amount, floorAtZero(subtract(one.amount, two.amount))),
    `${show(one.amount)} minus ${show(two.amount)}, not below zero and at most ${show(cap.amount)}`, [one, two, cap]);
  // Income can reduce 30300 or 30400 to zero without eliminating this claim.
  const claimed = draft.get('T1', line);
  const four = s.money('4', 'Amount claimed on line 30300 or line 30400 of your return, if applicable',
    claimed.amount, 'T1 line ' + line, [claimed]);
  const five = s.money('5', 'Line 3 minus line 4 (if negative, enter "0") Enter this amount on line 30425 of your return. Allowable amount for this person',
    floorAtZero(subtract(three.amount, four.amount)), `${show(three.amount)} minus ${show(four.amount)}, not below zero`, [three, four]);
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('30425',
    'Canada caregiver amount for spouse or common-law partner, or eligible dependant age 18 or older (complete Schedule 5)',
    five.amount, 'Schedule 5, line 5', [five]);
};
