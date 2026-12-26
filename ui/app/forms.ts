import { OTHER_BOX_QUESTION } from '../../engine/input/sections/t4';
import type { Control, Draft, Form } from './answers';
import { fieldAt } from './fields';

// The first reviewed form. Both the page and the adapter use this definition.
export const common = ['box10', 'box29', 'box14', 'box16', 'box16A', 'box18', 'box20', 'box22', 'box24', 'box26', 'box44'];
export const exemptions = ['box28.cppQpp', 'box28.ei', 'box28.ppip'];
export const more = Object.keys(fieldAt('t4Slips.0')!).filter(k =>
  k !== 'box28' && k !== 'hasOtherBoxesOrCodes' && !common.includes(k)).sort((a,b) => a.localeCompare(b, 'en', { numeric: true }));
export const keys = [...common, ...exemptions, ...more, 'hasOtherBoxesOrCodes'];
export const entered = 'I entered every box on this slip that has an amount, a code or a check mark.';
export const askPremiums = 'Do you want to claim the eligible premiums in box 85 as a medical expense?';
export const slipSignature = JSON.stringify([entered, keys, OTHER_BOX_QUESTION, askPremiums]);

function t4Slips(d: Draft): Control[] {
  const rows = Array.from({ length: d.counts.t4Slips ?? 0 }, (_, i) =>
    keys.map(key => ({
      path: 't4Slips.' + i + '.' + key, nullable: key === 'box45',
      ...(key === 'hasOtherBoxesOrCodes' && { prompt: OTHER_BOX_QUESTION }),
    })));
  const prompts = rows.flatMap((_, i) => d.values['t4Slips.' + i + '.box85'] && !d.selected.includes('medicalExpenses')
    ? [{ path: 't4Slips.' + i + '.claim85', prompt: askPremiums }] : []);
  return [{ path: 't4Slips' }, ...rows.flat(), ...prompts];
}

const definitions = { t4Slips };
const companions: Record<string, string[]> = {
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
    return !Object.hasOwn(definitions, key) && applicable(draft, key);
  });
  for (const [id, define] of Object.entries(definitions)) {
    if (!selected.has(id)) continue;
    const supplied = new Map(additional.filter(c => c.path.split('.')[0] === id).map(c => [c.path, c]));
    for (const control of define(draft)) {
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
