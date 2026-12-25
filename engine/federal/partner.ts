// 5000-R page 1, Schedule 5 page 2 and SK428 page 1 (25), checked 2026-12-24.
import type { AddedLine } from '../added-lines';
import type { Draft } from '../draft';
import { MARITAL_STATUSES, type SupportedTaxInput } from '../input/types';
import { floorAtZero, minCents, subtract } from '../money';
import { ratesFor, show, worksheet } from './worksheet';

const page = 'Step 1 – Identification and other information';
const statusLabels = ['Married', 'Living common-law', 'Widowed', 'Divorced', 'Separated', 'Single'];
const claim = [{ input: 'partner.claimPartnerAmount' }, { input: 'partner.meetsConditions' }];

export function writePartnerDetails(input: SupportedTaxInput, draft: Draft) {
  if (input.maritalStatus === 'single') return;
  const t = worksheet(draft.taxYear, 'T1', page, draft.lines);
  const index = MARITAL_STATUSES.indexOf(input.maritalStatus);
  const status = t.count('Marital status', 'Marital status on December 31, 2025:', index + 1,
    `Box ${index + 1} – ${statusLabels[index]}`, [{ input: 'maritalStatus' }]);
  if (input.partner) t.money('Partner net income',
    'Net income from line 23600 of their return (or the amount that it would be if they filed a return, even if the amount is "0")',
    input.partner.netIncome, 'Your partner’s net income for all of 2025', [status, { input: 'partner.netIncome' }]);
}

export const partnerNet = (draft: Draft) => draft.get('T1', 'Partner net income', page);
const netLabel = "Your spouse's or common-law partner's net income from line 23600 of their return";
export const federalPartner: AddedLine = input => draft => {
  if (!input.partner?.claimPartnerAmount) return null;
  const s = worksheet(draft.taxYear, 'Schedule 5', 'Line 30300', draft.lines);
  const basic = draft.get('T1', '30000');
  const one = s.money('1', 'Basic personal amount from line 30000 of your return', basic.amount, 'T1 line 30000', [basic]);
  // Row 2 (51090) stays blank. The caregiver case stops at the infirmity question.
  const three = s.money('3', 'Line 1 plus line 2', one.amount, 'Line 1. No Canada caregiver amount on line 2',
    [one, { input: 'questions.partnerInfirmity' }]);
  const income = partnerNet(draft);
  const four = s.money('4', netLabel + ' (1)', income.amount, 'Partner’s net income from T1 page 1', [income]);
  const five = s.money('5', 'Line 3 minus line 4 (if negative, enter "0") Enter this amount on line 30300 of your return.',
    floorAtZero(subtract(three.amount, four.amount)), `${show(three.amount)} minus ${show(four.amount)}, not below zero`, [three, four]);
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('30300', 'Spouse or common-law partner amount (complete Schedule 5)',
    five.amount, 'Schedule 5, line 5', [five, ...claim]);
};

export const skPartner: AddedLine = (input, files) => draft => {
  if (!input.partner?.claimPartnerAmount) return null;
  const s = worksheet(draft.taxYear, 'SK428', undefined, draft.lines);
  const rates = ratesFor('saskatchewan', files.saskatchewan, draft.taxYear);
  const base = rates.amount('partnerBase');
  const cap = rates.amount('partnerMaximum');
  const eleven = s.money('11', 'Base amount', base.amount, 'Printed base amount', [base]);
  const income = partnerNet(draft);
  const twelve = s.money('12', netLabel, income.amount, 'Partner’s net income from T1 page 1', [income]);
  return s.money('58120', 'Spouse or common-law partner amount', minCents(cap.amount, floorAtZero(subtract(eleven.amount, twelve.amount))),
    `${show(eleven.amount)} minus ${show(twelve.amount)}, not below zero and at most ${show(cap.amount)}`, [eleven, twelve, cap, ...claim]);
};
