// 5000-D1 p. 4 and 5008-D p. 1 (25) have identical rows and separate thresholds.
import type { AddedLine } from '../added-lines';
import { floorAtZero, subtract, ZERO } from '../money';
import { applyRate } from '../rate';
import { ratesFor, show, worksheet } from './worksheet';

const birth = [{ input: 'birthYear' }, { rateId: 'seniorLatestBirthDate', jurisdiction: 'federal' }] as const;
const ageAmount = (line: '30100' | '58080' | '58220'): AddedLine => (input, files) => draft => {
  const born = files.federal.values['seniorLatestBirthDate'];
  if (born?.kind !== 'date') throw new Error('seniorLatestBirthDate must be a date.');
  const year = Number(born.date.slice(0, 4));
  if (input.birthYear > year) return null;
  const federal = line === '30100';
  const region = federal ? 'federal' : 'saskatchewan';
  const rates = ratesFor(region, files[region], draft.taxYear);
  const main = worksheet(draft.taxYear, federal ? 'T1' : 'SK428', undefined, draft.lines);
  const condition = `if you were born in ${year} or earlier`;
  if (line === '58220') {
    const supplement = rates.amount('seniorSupplement');
    return main.money(line, `Senior supplementary amount (${condition})`, supplement.amount,
      `Born in ${year} or earlier, so claim ${show(supplement.amount)}`, [...birth, supplement]);
  }

  const net = draft.get('T1', '23600');
  const maximum = rates.amount('ageMaximum');
  const threshold = rates.amount('ageThreshold');
  const cutoff = rates.amount('ageCutoff');
  const form = federal ? 'Federal Worksheet' : 'Worksheet SK428';
  const label = `Age amount (${condition}) (use ${form}) (maximum ${show(maximum.amount).replace(/\.00$/, '')})`;
  if (net.amount <= threshold.amount) return main.money(line, label, maximum.amount,
    `Line 23600 is at or below ${show(threshold.amount)}, so claim ${show(maximum.amount)}`, [...birth, net, threshold, maximum]);
  if (net.amount >= cutoff.amount) return main.money(line, label, ZERO,
    `Line 23600 is at or above ${show(cutoff.amount)}, so zero`, [...birth, net, cutoff, maximum]);

  const w = worksheet(draft.taxYear, federal ? '5000-D1' : '5008-D', `Line ${line} worksheet`, draft.lines);
  const a = w.money('1', 'Maximum amount', maximum.amount, 'Printed maximum', [maximum]);
  const b = w.money('2', 'Amount from line 23600 of your return', net.amount, 'T1 line 23600', [net]);
  const c = w.money('3', 'Income threshold', threshold.amount, 'Printed threshold', [threshold]);
  const d = w.money('4', 'Line 2 minus line 3 (if negative, enter "0")', floorAtZero(subtract(b.amount, c.amount)),
    `${show(b.amount)} minus ${show(c.amount)}, not below zero`, [b, c]);
  const rate = rates.rate('ageReductionRate'); // printed row 5
  const f = w.money('6', 'Line 4 multiplied by the percentage from line 5', applyRate(d.amount, rate.rate),
    `${show(d.amount)} times ${rate.rate.text}`, [d, rate]);
  const g = w.money('7', `Line 1 minus line 6 (if negative, enter "0") Enter this amount on line ${line} of your ${federal ? 'return' : 'Form SK428'}.`,
    floorAtZero(subtract(a.amount, f.amount)), `${show(a.amount)} minus ${show(f.amount)}, not below zero`, [a, f]);
  return main.money(line, label, g.amount, `${form} for line ${line}, line 7`, [...birth, g, cutoff]);
};

export const federalAge = ageAmount('30100');
export const skAge = ageAmount('58080');
export const skSenior = ageAmount('58220');
