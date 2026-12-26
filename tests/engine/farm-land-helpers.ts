// Invented parcels. All figures are the owner's share, in Canadian dollars.
import { expect } from 'vitest';
import sk from '../../data/2025/saskatchewan.json';
import { QUESTIONS } from '../../engine/input/scope';
import { NO_ENTRIES } from '../../engine/input/sections';
import { parseRateFile } from '../../engine/rate-file';
import { getLine, moneyAt, type Basis, type FormId } from '../../engine/result';
import { calculateReturn } from '../../engine/return';
import { rates as federal } from './federal/helpers';

const files = { federal, saskatchewan: parseRateFile(sk) };
export const questions = Object.fromEntries(Object.keys(QUESTIONS).map(key => [key, false]));
export const z = '0.00';
export const max = '90071992547409.91';
export const base = { ...NO_ENTRIES, taxYear: 2025, birthYear: 1965, birthMonth: 6, maritalStatus: 'single',
  hasDependants: false, residentOfSaskatchewanAllYear: true, questions };
export const parcel = { yearAcquired: 2001, proceeds: '151000.00', adjustedCostBase: '50000.00', outlaysAndExpenses: '1000.00',
  use: 'farm', qualified: 'yes', meetsConditions: true };
export const claim = { claimed: null, history: null, meetsConditions: true };
export const history = { investmentExpenses: z, investmentIncome: z, gains1985To1991: z, gains1992To1993: z, gains1994: z,
  gains1995: z, gains1996To1999: z, gains2000: z, gains2001: z, gains2002To2024: z, loss1985: z,
  businessInvestmentLosses: z, netCapitalLosses: z, deductions: z };
export const sale = { farmLandSales: [parcel], capitalGainsDeduction: claim };
export const gain = (proceeds: string) => ({ farmLandSales: [{ ...parcel, proceeds, adjustedCostBase: z, outlaysAndExpenses: z }] });
export const interest = (noSlip: string) => ({ otherInterest: { noSlip, creditedNotReceived: z, onTaxRefund: z } });
export const losses = (claimed: string) => ({ netCapitalLosses: { claimed, available: claimed, meetsConditions: true } });
export const fees = (interestExpenses: string, otherExpenses = z) =>
  ({ investmentExpenses: { carryingCharges: z, interestExpenses, otherExpenses, meetsConditions: true } });
export const business = (grossLoss: string, priorDeductions = z) =>
  ({ businessInvestmentLoss: { grossLoss, priorDeductions, priorReductions: z, election: false, meetsConditions: true } });
export const trust = (box21: string, box26 = z) => ({ t3Conditions: true, t3Slips: [{ box21, box26, hasOtherBoxesOrCodes: false }] });
export const rent = (grossRents: string, propertyTaxes = z) => ({ rentalIncome: { grossRents, otherIncome: z, personalPortion: z,
  expenses: { advertising: z, insurance: z, interestAndBankCharges: z, office: z, professionalFees: z, management: z,
    repairs: z, salaries: z, propertyTaxes, travel: z, utilities: z, other: z }, meetsConditions: true } });
export const run = (fields: object = {}) => calculateReturn({ ...base, ...sale, ...fields }, files);
export function estimate(fields: object = {}) {
  const answer = run(fields);
  if (answer.status !== 'estimate') throw new Error(JSON.stringify(answer));
  const { result } = answer;
  const amount = (line: string, form: FormId = 'T1', part?: string) => moneyAt(result, part ? { form, line, part } : { form, line });
  const check = (form: FormId, part?: string) => (line: string, amount: number, label: string, working: string, ...basis: Basis[]) => {
    const ref = part ? { form, line, part } : { form, line };
    expect(getLine(result, ref)).toEqual({ ref, label, value: { kind: 'money', amount }, working, basis });
  };
  const lines = (form: FormId, part?: string) => result.lines.filter(r => r.ref.form === form && (!part || r.ref.part === part)).map(r => r.ref.line);
  const notes = answer.checklist.filter(i => i.code.startsWith('FARM_LAND_'));
  return { ...answer, amount, check, lines, notes, codes: notes.map(n => n.code) };
}

export const input = (name: string): Basis => ({ kind: 'input', name });
export const from = (form: FormId, part?: string) => (line: string): Basis =>
  ({ kind: 'line', ref: part ? { form, line, part } : { form, line } });
export const rate = (id: string): Basis => ({ kind: 'rate', jurisdiction: 'federal', year: 2025, id });
export const t1 = from('T1');
export const s3 = from('Schedule 3');
export const half = rate('capitalGainsInclusionRate');
export const added = '. Any other line in this total is blank';
