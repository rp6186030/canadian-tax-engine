// Schedule 8 E (25), pages 6–11. Checked 2026-12-24, docs/self-employment-2025.md.
// Keep the printed conversion factors exact until the dollar-and-cent row.
import type { LineCalculation } from '../draft';
import { EntryError } from '../entry-error';
import type { SupportedTaxInput, TaxInput } from '../input/types';
import { hasPay } from '../input/sections/seniors';
import { add, cents, floorAtZero, minCents, multiplyDivide, subtract, ZERO } from '../money';
import { applyRate } from '../rate';
import type { RateFile } from '../rate-file';
import type { ResultLine } from '../result';
import type { CppResult } from './cpp';
import { hasBusinessNet, hasEmploymentCpp, netSources, type PensionableNet } from './employment';
import { addLines, federalRates, show, worksheet, type LineAmount, type Rates, type Source } from './worksheet';

type Part2 = {
  months: number; lineA: Source; lineB: LineAmount; lineC: LineAmount; lineD: LineAmount; lineE: LineAmount;
};
type Part3 = Record<'l1' | 'l2' | 'l8' | 'l9' | 'l10' | 'l11' | 'l12' | 'l16' | 'l19' | 'l20' | 'l21' | 'l22' | 'l23' | 'l24', LineAmount>;
const payable = 'CPP contributions payable on self-employment income and other earnings';
const base = 'Base CPP contributions on self-employment income and other earnings';
const deduction = 'Deduction for CPP contributions on self-employment income and other earnings';
const subjectToBase = 'Self-employment income and other earnings subject to base and first additional contributions';
const subjectToSecond = 'Self-employment income and other earnings subject to second additional contributions';
const less = (a: LineAmount, b: LineAmount) => `Lesser of ${show(a.amount)} and ${show(b.amount)}`;
const neg = (v: LineAmount) => subtract(ZERO, v.amount);

// Part 2 A–E and prorated earnings cannot be printed without a month count.
// Keep only the results that are the same for every row of the monthly table.
export function cppWithoutMonths(input: TaxInput, net: PensionableNet, rates: Rates, missing: string): CppResult | null {
  const lines: ResultLine[] = [];
  const exemption = rates.amount('cppBasicExemption');
  const noEarnings = hasPay(input) ? 'There are no pensionable T4 earnings.' : 'There is no T4 pay.';
  let why = 'CPP months are unknown and do not change the result. ' + noEarnings + ' '
    + 'Net self-employment income does not exceed the annual basic exemption of ' + show(exemption.amount)
    + '. Prorating both by the same months leaves no earnings subject to CPP.';
  const sources: Source[] = [...netSources(net), exemption, { input: 't4Slips' }, { input: missing }, { input: 'questions.cppPensionStarted' }];
  if (net.amount > exemption.amount) {
    // Part 5 row 30 itself must be known if CPP was deducted. Only Part 4
    // can omit the earnings rows and report the rounded contributions alone.
    if (hasEmploymentCpp(input)) return null;
    const baseRate = rates.rate('cppSelfBaseRate');
    const firstRate = rates.rate('cppSelfFirstRate');
    for (let m = 12; m > 0; m--) {
      const row = rates.monthRow('cppMonthlyProrationTable', ['maxBasicExemption'], m);
      const excess = floorAtZero(subtract(multiplyDivide(net.amount, cents(m), cents(12)), row.amounts[0]!));
      if (applyRate(excess, baseRate.rate) || applyRate(excess, firstRate.rate)) return null;
      if (m === 12) sources.push(row, baseRate, firstRate);
    }
    why = 'For every month count from 0 to 12, prorated earnings less the monthly exemption give zero CPP after rounding Part 4 lines 10 and 11 separately.';
  }
  if (!hasEmploymentCpp(input)) {
    const form = worksheet(input.taxYear, 'S8', 'Part 4', lines);
    const due = form.money('14', payable, ZERO, why, sources);
    form.money('15', base, ZERO, 'No base contribution is payable', [due]);
    form.money('17', deduction, ZERO, 'No base or additional contributions are payable', [due]);
    return { lines, baseContributions: null, enhancedDeduction: null, overpayment: null };
  }

  // With no pensionable T4 earnings, page 9 sends us back to Part 3.
  if (net.amount > ZERO) {
    const form = worksheet(input.taxYear, 'S8', 'Part 5', lines);
    form.money('30', subjectToBase, ZERO, why, sources);
    form.money('42', subjectToSecond, ZERO, why, sources);
  }
  const paid = add(...input.t4Slips.flatMap(s => [s.box16, s.box16A]));
  if (!paid) {
    const form = worksheet(input.taxYear, 'S8', 'Part 3b', lines);
    const baseContributions = form.money('36', 'Base CPP contributions through employment income', ZERO, why, sources);
    const enhancedDeduction = form.money('48', 'Deduction for CPP enhanced contributions on employment income', ZERO, why, sources);
    return { lines, baseContributions, enhancedDeduction, overpayment: null };
  }
  const form = worksheet(input.taxYear, 'S8', 'Part 3a', lines);
  const baseContributions = form.money('25', 'Base CPP contributions through employment income', ZERO, why, sources);
  const enhancedDeduction = form.money('28', 'Deduction for CPP enhanced contributions on employment income', ZERO, why, sources);
  const overpayment = form.money('29', 'CPP overpayment', paid,
    (hasPay(input) ? 'No pensionable T4 earnings.' : 'No T4 pay.') + ' All CPP in boxes 16 and 16A is excess.',
    input.t4Slips.flatMap((_, i) => [{ input: 't4Slips[' + i + '].box16' }, { input: 't4Slips[' + i + '].box16A' }]));
  return { lines, baseContributions, enhancedDeduction, overpayment };
}

function rows(lines: ResultLine[], file: RateFile, p: Part2, net: PensionableNet, part: 'Part 4' | 'Part 5') {
  const sheet = worksheet(file.year, 'S8', part, lines);
  const rates = federalRates(file, file.year);
  const { money } = sheet;
  const copy = (line: string, a: LineAmount, label = `Amount from line ${a.ref.line}`) =>
    money(line, label, a.amount, `${a.ref.part} line ${a.ref.line}`, [a]);
  const plus = (line: string, a: LineAmount, b: LineAmount, label = `Line ${a.ref.line} plus line ${b.ref.line}`) =>
    money(line, label, add(a.amount, b.amount), `${show(a.amount)} plus ${show(b.amount)}`, [a, b]);
  const minus = (line: string, a: LineAmount, b: LineAmount, floor = false, label = `Line ${a.ref.line} minus line ${b.ref.line}`) => {
    // Rows 28 and 30 can subtract a positive amount from a loss already at
    // the safe cents limit. Apply the printed zero floor before subtracting.
    const value = floor && a.amount < b.amount ? ZERO : subtract(a.amount, b.amount);
    return money(line, label, value,
      `${show(a.amount)} minus ${show(b.amount)}${floor ? ', not below zero' : ''}`, [a, b]);
  };
  const lesser = (line: string, a: LineAmount, b: LineAmount, label = 'Line ' + line) =>
    money(line, label, minCents(a.amount, b.amount), less(a, b), [a, b]);
  const half = (line: string, a: LineAmount, label = 'Amount from line ' + a.ref.line, absolute = false) => {
    const rate = rates.rate('cppSelfHalf');
    const value = absolute ? neg(a) : a.amount;
    return money(line, label, applyRate(value, rate.rate), `${show(value)} times ${rate.rate.text}`, [a, rate]);
  };
  const required = (line: string, from: LineAmount, name: 'Base' | 'First' | 'Second', label: string) => {
    const rate = rates.rate('cppSelf' + name + 'Rate');
    const cap = rates.amount('cppSelf' + name + 'Maximum');
    return money(line, 'Required ' + label + ' contributions on CPP pensionable earnings',
      minCents(applyRate(from.amount, rate.rate), cap.amount),
      `${show(from.amount)} times ${rate.rate.text}, maximum ${show(cap.amount)}`, [from, rate, cap]);
  };
  const first = money('1', 'Pensionable net self-employment earnings',
    multiplyDivide(net.amount, cents(p.months), cents(12)),
    net.partnership ? `T1 line 27 plus line 12200, together times ${p.months}/12`
      : net.ref.line === '12200' ? `T1 line 12200 times ${p.months}/12. Line 27 is blank`
      : `T1 line 27 times ${p.months}/12. Line 12200 is blank`, [...netSources(net), p.lineA]);
  return { sheet, money, rates, copy, plus, minus, lesser, half, required, first };
}

export function part4(lines: ResultLine[], file: RateFile, p: Part2, net: PensionableNet): CppResult {
  const { money, copy, plus, minus, lesser, half, required, first } = rows(lines, file, p, net, 'Part 4');
  const earnings = money('3', 'CPP pensionable earnings', floorAtZero(first.amount),
    'Line 1, not below zero. Line 2 is blank', [first, { input: 'questions.cpt20Election' }]);
  const l4 = lesser('4', p.lineD, earnings);
  const l5 = copy('5', p.lineB, 'Amount from line B of Part 2');
  const l6 = minus('6', l4, l5, true, 'Earnings subject to second additional contributions');
  const l7 = minus('7', l4, l6, true);
  const l8 = copy('8', p.lineE, 'Amount from line E of Part 2');
  const l9 = minus('9', l7, l8, true, 'Earnings subject to base and first additional contributions');
  const l10 = required('10', l9, 'Base', 'base');
  const l11 = required('11', l9, 'First', 'first additional');
  const l12 = required('12', l6, 'Second', 'second additional');
  const l13 = plus('13', l11, l12);
  plus('14', l10, l13, payable);
  const l15 = half('15', l10, base);
  const l16 = copy('16', l13);
  plus('17', l15, l16, deduction);
  return { lines, baseContributions: null, enhancedDeduction: null, overpayment: null };
}

export function part5(lines: ResultLine[], file: RateFile, p: Part2, net: PensionableNet, t: Part3, farm = false): CppResult | null {
  const { sheet, money, rates, copy, plus, minus, lesser, half, required, first } = rows(lines, file, p, net, 'Part 5');
  const positive = (line: string, a: LineAmount) => money(line, 'Line ' + line, floorAtZero(a.amount),
    `Part 3 line ${a.ref.line}, not below zero`, [a]);
  const reverse = (line: string, a: LineAmount) => money(line, 'Line ' + line, neg(a),
    `${a.ref.part} line ${a.ref.line} as a positive amount`, [a]);
  const offset = (line: string, a: LineAmount, b: LineAmount) => money(line, 'Line ' + line,
    floorAtZero(minCents(a.amount, b.amount)), less(a, b) + ', not below zero', [a, b]);
  const factor = (line: string, a: LineAmount, id: string) => {
    const item = file.values[id];
    if (item?.kind !== 'multiplier') throw new Error(id + ' must be a multiplier.');
    const { numerator, denominator, text } = item.multiplier;
    const value = floorAtZero(a.amount);
    if (BigInt(value) * BigInt(numerator) > BigInt(Number.MAX_SAFE_INTEGER) * BigInt(denominator)) {
      throw new EntryError('t4Slips', 'The CPP contribution total is too large. Check boxes 16 and 16A.');
    }
    return money(line, line === '48' ? 'Amount from line 24 of Part 3 (if positive)' : 'Amount from line 10',
      multiplyDivide(value, numerator, denominator), `${show(value)} times ${text}`, [a, { rateId: id, jurisdiction: 'federal' }]);
  };
  const l4 = money('4', 'Add lines 1 to 3.', first.amount, 'Line 1. Lines 2 and 3 are blank', [first, { input: 'questions.cpt20Election' }]);
  const l5 = copy('5', t.l8, 'Total actual base and first additional contributions from line 8 of Part 3');
  const l6 = positive('6', t.l20);
  const l7 = minus('7', l5, l6);
  const l9 = t.l20.amount < ZERO && t.l23.amount > ZERO ? lesser('9', t.l23, reverse('8', t.l20))
    : money('9', 'Line 9', ZERO, 'No Part 3 line 20 shortfall paired with a line 23 surplus', [t.l20, t.l23]);
  const l10 = plus('10', l7, l9);
  const l11 = copy('11', t.l21, 'Total actual second additional contributions from line 21 of Part 3');
  const l12 = positive('12', t.l23);
  const l13 = minus('13', l11, l12);
  const l15 = t.l20.amount > ZERO && t.l23.amount < ZERO ? lesser('15', t.l20, reverse('14', t.l23))
    : money('15', 'Line 15', ZERO, 'No Part 3 line 23 shortfall paired with a line 20 surplus', [t.l20, t.l23]);
  const l16 = plus('16', l13, l15);
  const l17 = copy('17', p.lineB, 'Amount from line B of Part 2');
  const l18 = copy('18', p.lineE, 'Amount from line E of Part 2');
  const l19 = minus('19', l17, l18, true);
  const l20 = factor('20', l10, 'cppEarningsFactor');
  const l21 = minus('21', l19, l20, true);
  const l22 = lesser('22', l4, l21);
  let l25: LineAmount | null = null;
  let l29: LineAmount;
  if (t.l1.amount < l18.amount) {
    const l23 = copy('23', l18);
    const l24 = copy('24', t.l1, 'Amount from line 1 of Part 3');
    l25 = minus('25', l23, l24, true);
    const l26 = copy('26', l4);
    const l27 = copy('27', l19);
    const l28 = minus('28', l26, l27, true);
    l29 = minus('29', l25, l28, true);
  } else l29 = money('29', 'Line 29', ZERO, 'Part 3 line 1 is at least line 18', [t.l1, l18]);
  const l30 = minus('30', l22, l29, true, subjectToBase);
  const l31 = copy('31', l4);
  const l32 = copy('32', t.l2, 'Amount from line 2 of Part 3');
  if (BigInt(l31.amount) + BigInt(l32.amount) > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new EntryError(net.ref.line === '12200' ? 't5013Slips' : farm ? 'farming.income' : 'selfEmployment.sales', 'The combined earnings on Schedule 8 are too large. Check sales and T4 earnings.');
  }
  const l33 = plus('33', l31, l32);
  let l42: LineAmount;
  if (l33.amount > l17.amount) {
    const l34 = copy('34', p.lineC, 'Amount from line C of Part 2');
    const rate = rates.rate('cppSecondAdditionalRate');
    const l35 = money('35', 'Amount from line 16', multiplyDivide(l16.amount, cents(Number(rate.rate.denominator)), cents(Number(rate.rate.numerator))),
      `${show(l16.amount)} divided by ${rate.rate.text}`, [l16, rate]);
    const l36 = minus('36', l34, l35);
    const l37 = copy('37', l4);
    const l38 = l25 ? copy('38', l25, 'Amount from line 25 (if any)')
      : money('38', 'Amount from line 25 (if any)', ZERO, 'Line 25 is blank', [t.l1, l18]);
    const l39 = minus('39', l37, l38);
    const l40 = copy('40', l30);
    const l41 = minus('41', l39, l40);
    // High T4 pay can take row 33 past B even with a loss. Keep row 41
    // signed, but a loss cannot create negative CPP2 or a refund (#204).
    l42 = l4.amount <= ZERO
      ? money('42', subjectToSecond, ZERO, 'No positive earnings on line 4. A loss cannot reduce CPP on employment income.', [l4, l36, l41])
      : lesser('42', l36, l41, subjectToSecond);
  } else l42 = money('42', subjectToSecond, ZERO, 'Line 33 does not exceed line 17', [l33, l17]);
  // Page 9 directs the reader back to Part 3 before any credit or deduction is calculated.
  if (!l30.amount && !l42.amount) return null;

  const l43 = required('43', l30, 'Base', 'base');
  const l44 = required('44', l30, 'First', 'first additional');
  const l45 = required('45', l42, 'Second', 'second additional');
  const l46 = plus('46', l44, l45);
  const l47 = plus('47', l43, l46);
  const l48 = factor('48', t.l24, 'cppOverpaymentFactor');
  const l49 = minus('49', l47, l48, false, payable);
  const overpayment = l49.amount < ZERO ? half('50', l49, 'CPP overpayment', true) : null;

  // Lines 51–68 use Part 3 actual contributions for a shortage, required amounts otherwise.
  const choose = (line: string, diff: LineAmount, actual: LineAmount, needed: LineAmount, label = 'Line ' + line) => {
    const source = diff.amount < ZERO ? actual : needed;
    return money(line, label, source.amount, `Part 3 line ${source.ref.line} because Part 3 line ${diff.ref.line} is ${diff.amount < ZERO ? 'negative' : 'positive or zero'}`, [source, diff]);
  };
  const through = 'Base CPP contributions through employment income';
  const l51 = choose('51', t.l16, t.l9, t.l11);
  let l56: LineAmount | null = null;
  let l57: LineAmount;
  if (t.l16.amount < ZERO) {
    const l52 = reverse('52', t.l16);
    const l53 = offset('53', t.l19, l52);
    const l54 = minus('54', l52, l53);
    const l55 = plus('55', l51, l53);
    l56 = offset('56', t.l23, l54);
    l57 = plus('57', l55, l56, through);
  } else l57 = choose('57', t.l16, t.l9, t.l11, through);
  const l58 = choose('58', t.l19, t.l10, t.l12);
  let l64: LineAmount;
  if (t.l19.amount < ZERO) {
    const l59 = reverse('59', t.l19);
    const l60 = offset('60', t.l16, l59);
    const l61 = minus('61', l59, l60);
    const l62 = plus('62', l58, l60);
    const left = subtract(t.l23.amount, l56?.amount ?? ZERO);
    const l63 = money('63', 'Line 63', floorAtZero(minCents(l61.amount, left)),
      `Lesser of ${show(l61.amount)} and ${show(left)} remaining from Part 3 line 23, not below zero`, l56 ? [l61, t.l23, l56] : [l61, t.l23]);
    l64 = plus('64', l62, l63);
  } else l64 = choose('64', t.l19, t.l10, t.l12);
  const l65 = choose('65', t.l23, t.l21, t.l22);
  const l68 = t.l23.amount < ZERO ? plus('68', l65, offset('67', t.l20, reverse('66', t.l23)))
    : choose('68', t.l23, t.l21, t.l22);
  const l69 = plus('69', l64, l68, 'Deduction for CPP enhanced contributions on employment income');
  const l70 = half('70', l43, 'Base CPP contributions through self-employment income and other earnings');
  const l71 = half('71', l44);
  const l72 = plus('72', l70, l71);
  const l73 = positive('73', t.l24);
  const l74 = minus('74', l72, l73);
  const a = lesser('A', l72, l73, 'Amount A');
  const split = rates.rate('cppBaseContributionSplitRate');
  const l75 = money('75', 'Line 75', applyRate(a.amount, split.rate), `${show(a.amount)} times ${split.rate.text}`, [a, split]);
  const l76 = copy('76', l75);
  const l77 = minus('77', a, l76, false, 'Amount A minus line 76');
  const l78 = copy('78', l70);
  const l79 = copy('79', l75);
  const l80 = minus('80', l78, l79);
  const l81 = copy('81', l71);
  const l82 = copy('82', l77);
  const l83 = minus('83', l81, l82);
  const l84 = half('84', l45);
  const l85 = copy('85', l84);
  const l87 = l74.amount < ZERO ? minus('87', l85, reverse('86', l74), true)
    : money('87', 'Line 85 minus line 86', l85.amount, 'Line 85 because line 74 is positive or zero', [l85, l74]);
  addLines(sheet, '88', 'Deduction for CPP enhanced contributions on self-employment income and other earnings', [l80, l81, l83, l84, l87]);
  return { lines, baseContributions: l57, enhancedDeduction: l69, overpayment };
}

const targets = {
  '22200': [deduction.replace('CPP', 'CPP or QPP') + ' (complete Schedule 8 or Form RC381, whichever applies)', '17', '88'],
  '31000': [base.replace('CPP', 'CPP or QPP'), '15', '70'],
  '42100': [payable + ' (complete Schedule 8 or Form RC381, whichever applies)', '14', '49'],
} as const;
export const selfCpp = (line: keyof typeof targets) => (input: SupportedTaxInput): LineCalculation => draft => {
  if (!hasBusinessNet(input)) return null;
  const [label, alone, mixed] = targets[line];
  const employed = hasEmploymentCpp(input);
  if (employed) {
    const net = input.selfEmployment || input.farming ? draft.get('T1', '27').amount : ZERO;
    if (add(net, draft.find('T1', '12200')?.amount ?? ZERO) <= ZERO) return null;
  }
  if (employed && !draft.get('S8', '30', 'Part 5').amount && !draft.get('S8', '42', 'Part 5').amount) return null;
  const from = draft.get('S8', employed ? mixed : alone, employed ? 'Part 5' : 'Part 4');
  if (line === '42100' && employed && from.amount <= ZERO) return null;
  return worksheet(input.taxYear, 'T1', undefined, draft.lines).money(line, label, from.amount,
    `Schedule 8, ${from.ref.part}, line ${from.ref.line}`, [from]);
};

export const skSelfCpp = (): LineCalculation => draft => {
  const from = draft.find('T1', '31000');
  return from && worksheet(draft.taxYear, 'SK428', undefined, draft.lines).money('58280',
    'CPP or QPP contributions: Amount from line 31000 of your return', from.amount, 'T1 line 31000', [from]);
};
