import { foreign, foreignControls } from './foreignPensions';
import { isPension, pensionControls, type PensionStep } from './pensions';
import type { Control, Draft, Form } from './answers';
import { fieldAt } from './fields';
import { askPremiums } from './labels';
import { amended, latest, fieldsFor, isSlip, rrsp, signature, spec, type SlipId } from './slips';

export const keys = fieldsFor('t4Slips');
export const slipSignature = signature('t4Slips');
export const supported = (key: string): key is SlipId | PensionStep | 'rrsp' => isSlip(key) || isPension(key) || key === 'rrsp';
export function slipControls(d: Draft, id: SlipId): Control[] {
  const result: Control[] = [{ path: id }];
  for (let i = 0; i < (d.counts[id] ?? 0); i++) {
    const prefix = id + '.' + i + '.';
    for (const key of fieldsFor(id)) {
      const path = prefix + key;
      result.push({ path, nullable: fieldAt(path) === 'string' && !(id === 't4Slips' && key === 'box10'),
        ...(key === spec(id).check && { prompt: spec(id).prompt }) });
    }
    if (id === 't4Slips' && d.values[prefix + 'box85'] && !d.selected.includes('medicalExpenses'))
      result.push({ path: prefix + 'claim85', prompt: askPremiums });
  }
  if (amended(id,d.values)) result.push({ path: id + '.latest', prompt: latest(id) });
  return result;
}

const companions: Record<string, string[]> = {
  jointInvestmentConditions: ['jointInvestmentConditions','t3Slips','t5Slips','t5013Slips','foreignIncome','capitalGains','dividendsWithoutSlip'],
  t3Conditions: ['t3Slips'], t5013Conditions: ['t5013Slips'],
  foreignIncomeConditions: ['foreignIncome', 't5Slips'], foreignTaxConditions: ['foreignIncome', 't5Slips', 't3Slips'],
  eligibleDependantConditions: ['dependentChildren'], otherDependantsConditions: ['otherDependants'],
  pensionFromSpouseDeath: ['t4aSlips', 't4rifSlips', 't4rspSlips', 'pensionSplit'],
  capitalGainsDeduction: ['farmLandSales'],
};
export function applicable(draft: Draft, topic: string) {
  const selected = new Set<string>(draft.selected);
  return (companions[topic] ?? [topic]).some(owner => selected.has(owner));
}

// Additional section definitions are supplied only by test fixtures. They can
// never remove a field from a registered form or change who owns an entry.
export function formFor(draft: Draft, additional: Form = []): Control[] {
  const selected = new Set<string>(draft.selected);
  const result = additional.filter(c => {
    const key = c.path.split('.')[0]!;
    return (!supported(key) || c.path.endsWith('.treatyExempt')) && applicable(draft, key);
  });
  for (const id of selected) {
    if (!supported(id)) continue;
    // The engine also accepts CPP elections from a business. Those test
    // returns supply the fields explicitly without a T4.
    const defined: Control[] = isSlip(id) ? slipControls(draft, id)
      : id === foreign ? (additional.length ? additional.filter(c => c.path.split('.')[0] === id) : foreignControls(draft))
      : isPension(id) ? pensionControls(draft,id,additional.length > 0)
      : Object.keys(rrsp).map(key => ({ path: 'rrsp.' + key }));
    const supplied = new Map(additional.filter(c => c.path.split('.')[0] === id).map(c => [c.path, c]));
    for (const control of defined) {
      if (supplied.size && !supplied.has(control.path)) result.push({ ...control, missing: true });
      else if (supplied.get(control.path)?.omitBlank) result.push({ ...control, omitBlank: true });
      else result.push(control);
    }
  }
  const require = (path: string, extra: Partial<Control> = {}) => {
    if (!result.some(c => c.path === path)) result.push({ path, ...extra });
  };
  if (['t4aSlips', 't4rifSlips', 't4rspSlips'].some(id => selected.has(id))) require('pensionFromSpouseDeath');
  if (selected.has('otherDependants')) require('otherDependantsConditions');
  if (selected.has('dependentChildren') && Object.entries(draft.values).some(([key, value]) =>
    /^dependentChildren\.\d+\.claim$/.test(key) && value === 'eligibleDependant')) require('eligibleDependantConditions');
  if (selected.has('farmCca') && result.some(c => /^farmCca\.classes\.\d+\.dispositions\.\d+\.landSale$/.test(c.path))) {
    require('farmCca.specialAcquisition');
    if (draft.values['farmCca.specialAcquisition'] === 'true') require('farmCca.inheritedThisYear');
  }
  if (result.some(c => c.path.startsWith('rentalIncome.cca.'))) require('rentalIncome.cca.includesHome');
  for (const [path, open] of Object.entries(draft.parts)) {
    if (!open && applicable(draft, path.split('.')[0]!)) require(path, { whenOff: 'blank' });
  }
  const closed = result.filter(c => draft.parts[c.path] === false || (c.whenOff && draft.parts[c.path] !== true));
  return result.filter(c => !closed.some(parent => c.path.startsWith(parent.path + '.')));
}
