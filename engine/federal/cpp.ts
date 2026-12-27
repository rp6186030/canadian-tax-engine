// Schedule 8 (5000-S8 E (25)), Parts 2, 3, 3a and 3b: CPP on employment income.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf
// Lines the form tells you to skip are left out of the result.
import { cppWithoutMonths, part4, part5 } from './self-cpp';
import { UnsupportedError } from '../unsupported-error';
import { QUESTIONS } from '../input/scope';
import { reasonAt } from '../input/section';
import { canElectCpp, hasPay, omittedEmploymentElection, selfCppReason, turningSeventy, unknownDisabilityMonths } from '../input/sections/seniors';
import { hasEmploymentCpp, hasBusinessNet, type PensionableNet } from './employment';
import type { InputCheck, TaxInput } from '../input/types';
import { add, floorAtZero, minCents, subtract, ZERO, type Cents } from '../money';
import { applyRate } from '../rate';
import type { RateFile } from '../rate-file';
import type { ResultLine } from '../result';
import {
  federalRates, inputForContributions, show, worksheet, type LineAmount, type Rates, type Source,
} from './worksheet';

export type CppResult = {
  readonly lines: readonly ResultLine[];
  readonly baseContributions: LineAmount | null; // T1 line 30800 and SK428 line 58240
  readonly enhancedDeduction: LineAmount | null; // T1 line 22215
  readonly overpayment: LineAmount | null; // T1 line 44800; null when there is none
};

// Part 2, line A. Condition (g) fixes the count independently of the slip.
function contributionMonths(input: TaxInput): { months: number; why: string } {
  const age = input.taxYear - input.birthYear; // at the end of the year
  if (age < 18) {
    // The form has no line for this. It only gets here with no CPP deducted, so every amount
    // carried to the return is zero whatever the months.
    return { months: 0, why: 'Under 18 all year, so CPP did not apply, and no CPP was deducted' };
  }
  if (age === 18) return { months: 12 - input.birthMonth, why: 'Condition a): months after the month of turning 18' };
  if (input.birthYear < turningSeventy) return { months: 0, why: 'Condition g): 70 or older all year' };
  const excluded = input.t4aP?.box21;
  if (excluded) return {
    months: 12 - excluded,
    why: `Condition b): 12 months minus the ${excluded} excluded for disability in T4A(P) box 21`,
  };
  const election = input.cppElection;
  if (election?.status === 'electedBefore2025') return { months: 0, why: 'Condition d): the earlier election stayed in effect' };
  if (election?.status === 'electedIn2025' && election.month) {
    return { months: election.month, why: 'Condition c): months up to and including the election month' };
  }
  if (election?.status === 'revokedIn2025' && election.month) {
    const turns70 = input.birthYear === turningSeventy;
    return { months: (turns70 ? input.birthMonth : 12) - election.month, why: turns70
      ? 'Conditions e) and f): months after revocation through the month of turning 70'
      : 'Condition e): months after the revocation month' };
  }
  if (input.birthYear === turningSeventy) return { months: input.birthMonth, why: 'Condition f): months up to and including the month of turning 70' };
  return { months: 12, why: 'No condition applies' };
}

const negated = (value: Cents): Cents => subtract(ZERO, value);
const lesser = (a: LineAmount, b: LineAmount): string => `Lesser of ${show(a.amount)} and ${show(b.amount)}`;
const minus = (a: LineAmount, b: LineAmount): string => `${show(a.amount)} minus ${show(b.amount)}`;
const plus = (a: LineAmount, b: LineAmount): string => `${show(a.amount)} plus ${show(b.amount)}`;

function part2(input: TaxInput, rates: Rates, lines: ResultLine[], net?: PensionableNet) {
  const p2 = worksheet(input.taxYear, 'S8', 'Part 2', lines);
  const { months, why } = contributionMonths(input);
  const sources: Source[] = [{ input: 'birthYear' }, { input: 'birthMonth' }];
  const usesDisability = input.birthYear >= turningSeventy && !!input.t4aP?.box21;
  if (usesDisability) sources.push({ input: 't4aP.box16' }, { input: 't4aP.box21' });
  if (input.cppElection) sources.push({ input: 't4aP.box14' }, { input: 'cppElection.receivedRetirementPensionAllYear' },
    { input: 'cppElection.status' }, { input: 'cppElection.month' }, { input: 'questions.cppPensionStarted' },
    { rateId: 'seniorLatestBirthDate', jurisdiction: 'federal' }, { rateId: 'cppTurningSeventy', jurisdiction: 'federal' });
  if (net && net.amount > ZERO && input.cppElection) sources.push({ input: 'questions.cpt30ElectionOrRevocation' });
  const lineA = p2.count('A', 'Number of months that CPP applied in 2025', months, why, sources);
  const row = rates.monthRow('cppMonthlyProrationTable', [
    'maxPensionableEarnings', 'maxSecondAdditionalEarnings', 'additionalMaxPensionableEarnings', 'maxBasicExemption',
  ], months);
  const [maxEarnings = ZERO, maxSecond = ZERO, additionalMax = ZERO, exemption = ZERO] = row.amounts;
  const zeroWhy = usesDisability
    ? 'the disability pension covered all 12 months, so BrightTax uses $0.00 for each limit'
    : input.cppElection
    ? 'the election leaves no contributory months, so the zero-month table amounts are used'
    : input.birthYear < turningSeventy
    ? '$0.00 is a project decision for people 70 or older all year (DECISIONS.md)'
    : '$0.00 is used because no CPP was deducted, so nothing carried to the return depends on it';
  const rowWhy = months === 0
    ? `Zero months. The CRA prints no row for zero months; ${zeroWhy}`
    : `Monthly proration table, row ${months}`;
  const fromTable: readonly Source[] = [lineA, row];
  const lineB = p2.money('B', 'Maximum pensionable earnings', maxEarnings, rowWhy, fromTable);
  const lineC = p2.money('C', 'Maximum amount subject to second additional contributions', maxSecond, rowWhy, fromTable);
  const lineD = p2.money('D', 'Additional maximum pensionable earnings', additionalMax, rowWhy, fromTable);
  const lineE = p2.money('E', 'Maximum basic exemption', exemption, rowWhy, fromTable);

  return { months, lineA, lineB, lineC, lineD, lineE };
}

export function calculateCpp(check: InputCheck, rateFile: RateFile, net?: PensionableNet): CppResult {
  const input = inputForContributions(check);
  const rates = federalRates(rateFile, input.taxYear);
  if (hasBusinessNet(input) && !net) throw new Error('Schedule 8 requires T1 line 27 for self-employment.');
  if (!net && !hasEmploymentCpp(input)) return { lines: [], baseContributions: null, enhancedDeduction: null, overpayment: null };
  const unknownDisability = unknownDisabilityMonths(input);
  if (net) {
    const reason = selfCppReason(input, net.amount);
    // A new pension can change E separately. With no pay and a loss,
    // Part 4 line 3 is already zero before subtracting any exemption.
    if (reason?.code === 'CPP_PENSION_STARTED' && net.amount > ZERO) throw new UnsupportedError(reason);
    const missing = input.questions.cpt30ElectionOrRevocation
      ? reasonAt('questions.cpt30ElectionOrRevocation', QUESTIONS.cpt30ElectionOrRevocation) : reason;
    if (missing) {
      // Missing disability months with pay can reach here only if Part 3
      // line 1 is zero. A small business may also have zero CPP for every A.
      const certain = (!hasPay(input) || unknownDisability) && cppWithoutMonths(input, net, rates, missing.field);
      if (certain) return certain;
      throw new UnsupportedError(missing);
    }
  }
  const lines: ResultLine[] = [];

  const limits = !net && (unknownDisability || omittedEmploymentElection(input)) ? null : part2(input, rates, lines, net);
  if (net && limits && !hasEmploymentCpp(input)) return part4(lines, rateFile, limits, net);

  // --- Part 3 ---
  const p3 = worksheet(input.taxYear, 'S8', 'Part 3', lines);
  const slipCap = rates.amount('cppPerSlipMaxPensionableEarnings');
  const pensionable = input.t4Slips.map((slip, index) => {
    const blank = slip.box26 === null;
    const earnings = slip.box26 ?? slip.box14;
    return {
      amount: minCents(earnings, slipCap.amount),
      source: { input: `t4Slips[${index}].${blank ? 'box14' : 'box26'}` },
      working: `${show(minCents(earnings, slipCap.amount))}${blank ? ' (box 26 blank, box 14 used)' : ''}`,
    };
  });
  const l1 = p3.money('1', 'Total CPP pensionable earnings (50339)', add(...pensionable.map(p => p.amount)),
    `Sum of slips, each at most ${show(slipCap.amount)}: ${pensionable.map(p => p.working).join(' + ')}`,
    [...pensionable.map(p => p.source), slipCap]);
  // With an unknown election, line 1 is zero. Every possible Part 2 limit
  // is non-negative, so lines 2, 4 and 7 are known even though 3 and 6 are not.
  const l2 = limits
    ? p3.money('2', 'Lesser of Part 2 line D and line 1', minCents(limits.lineD.amount, l1.amount),
      lesser(limits.lineD, l1), [limits.lineD, l1])
    : p3.money('2', 'Lesser of Part 2 line D and line 1', ZERO,
      unknownDisability
        ? 'Line 1 is zero. The number of months excluded for disability cannot change line 2.'
        : 'Every T4 shows zero pensionable earnings in box 26 and no CPP or CPP2 deductions. The election month and basic exemption cannot change your CPP.',
      unknownDisability ? [l1, { input: 't4aP.box16' }]
        : [l1, ...input.t4Slips.flatMap((_, i) => [{ input: `t4Slips[${i}].box16` }, { input: `t4Slips[${i}].box16A` }])]);
  const l3 = limits && p3.money('3', 'Amount from line B of Part 2', limits.lineB.amount, 'Part 2 line B', [limits.lineB]);
  const second = 'Earnings subject to second additional contributions';
  const l4 = l3
    ? p3.money('4', second, floorAtZero(subtract(l2.amount, l3.amount)), `${minus(l2, l3)}, not below zero`, [l2, l3])
    : p3.money('4', second, ZERO, 'Line 2 is zero for every month count', [l2]);
  const l5 = p3.money('5', 'Line 2 minus line 4', floorAtZero(subtract(l2.amount, l4.amount)), `${minus(l2, l4)}, not below zero`, [l2, l4]);
  const l6 = limits && p3.money('6', 'Amount from line E of Part 2', limits.lineE.amount, 'Part 2 line E', [limits.lineE]);
  const earningsCap = rates.amount('cppMaxContributoryEarnings');
  const base = 'Earnings subject to base and first additional contributions';
  const l7 = l6
    ? p3.money('7', base, minCents(floorAtZero(subtract(l5.amount, l6.amount)), earningsCap.amount),
      `${minus(l5, l6)}, not below zero, maximum ${show(earningsCap.amount)}`, [l5, l6, earningsCap])
    : p3.money('7', base, ZERO, 'Line 5 is zero before subtracting any basic exemption', [l5]);

  const slipSum = (line: string, label: string, box: 'box16' | 'box16A'): LineAmount => p3.money(line, label,
    add(...input.t4Slips.map(slip => slip[box])),
    `Sum of slips: ${input.t4Slips.map(slip => show(slip[box])).join(' + ')}`,
    input.t4Slips.map((_slip, index) => ({ input: `t4Slips[${index}].${box}` })));
  const required = (line: string, label: string, on: LineAmount, rateId: string, maxId: string): LineAmount => {
    const rate = rates.rate(rateId);
    const max = rates.amount(maxId);
    return p3.money(line, label, minCents(applyRate(on.amount, rate.rate), max.amount),
      `${show(on.amount)} times ${rate.rate.text}, maximum ${show(max.amount)}`, [on, rate, max]);
  };
  const difference = (line: string, label: string, a: LineAmount, b: LineAmount): LineAmount =>
    p3.money(line, label, subtract(a.amount, b.amount), minus(a, b), [a, b]);
  const total = (line: string, label: string, a: LineAmount, b: LineAmount): LineAmount =>
    p3.money(line, label, add(a.amount, b.amount), plus(a, b), [a, b]);
  const carry = (line: string, from: LineAmount): LineAmount =>
    p3.money(line, `Amount from line ${from.ref.line}`, from.amount, `Line ${from.ref.line}`, [from]);

  const l8 = slipSum('8', 'Total actual base and first additional contributions (50340)', 'box16');
  const split = rates.rate('cppBaseContributionSplitRate');
  const l9 = p3.money('9', 'Actual base contributions', applyRate(l8.amount, split.rate), `${show(l8.amount)} times ${split.rate.text}`, [l8, split]);
  const l10 = difference('10', 'Actual first additional contributions', l8, l9);
  const l11 = required('11', 'Required base contributions', l7, 'cppBaseRate', 'cppMaxBaseContribution');
  const l12 = required('12', 'Required first additional contributions', l7, 'cppFirstAdditionalRate', 'cppMaxFirstAdditionalContribution');
  total('13', 'Required base and first additional contributions', l11, l12);
  const l14 = carry('14', l9);
  const l15 = carry('15', l11);
  const l16 = difference('16', 'Line 14 minus line 15', l14, l15);
  const l17 = carry('17', l10);
  const l18 = carry('18', l12);
  const l19 = difference('19', 'Line 17 minus line 18', l17, l18);
  const l20 = total('20', 'Line 16 plus line 19', l16, l19);
  const l21 = slipSum('21', 'Total actual second additional contributions (50341)', 'box16A');
  const l22 = required('22', 'Required second additional contributions', l4, 'cppSecondAdditionalRate', 'cppMaxSecondAdditionalContribution');
  const l23 = difference('23', 'Line 21 minus line 22', l21, l22);
  const l24 = total('24', 'Line 20 plus line 23', l20, l23);

  // Pages 1 and 5 send self-employed workers through Part 5 even with a loss.
  // Page 9 returns them here when both contribution bases are zero.
  // A new pension with no pensionable pay and no profit can leave the election
  // unknown. Do not show prorated Part 5 earnings for an assumed month count.
  if (net && limits && (input.cppElection || !canElectCpp(input))) {
    const mixed = part5(lines, rateFile, limits, net, { l1, l2, l8, l9, l10, l11, l12, l16, l19, l20, l21, l22, l23, l24 }, !!input.farming);
    if (mixed) return mixed;
  }
  if (l24.amount > 0) {
    // --- Part 3a ---
    const p3a = worksheet(input.taxYear, 'S8', 'Part 3a', lines);
    const l25 = p3a.money('25', 'Base CPP contributions through employment income', l15.amount, 'Part 3 line 15', [l15]);
    const l26 = p3a.money('26', 'Amount from line 18', l18.amount, 'Part 3 line 18', [l18]);
    const l27 = p3a.money('27', 'Amount from line 22', l22.amount, 'Part 3 line 22', [l22]);
    const l28 = p3a.money('28', 'Deduction for CPP enhanced contributions on employment income', add(l26.amount, l27.amount), plus(l26, l27), [l26, l27]);
    const l29 = p3a.money('29', 'CPP overpayment', l24.amount, 'Part 3 line 24', [l24]);
    return { lines, baseContributions: l25, enhancedDeduction: l28, overpayment: l29 };
  }

  // --- Part 3b ---
  const p3b = worksheet(input.taxYear, 'S8', 'Part 3b', lines);
  // "If both are positive, enter whichever is less. If not, enter 0."
  const lesserIfPositive = (line: string, label: string, a: LineAmount, b: LineAmount): LineAmount => {
    const both = a.amount > 0 && b.amount > 0;
    return p3b.money(line, label, both ? minCents(a.amount, b.amount) : ZERO,
      both ? lesser(a, b) : `Not both positive: ${show(a.amount)} and ${show(b.amount)}`, [a, b]);
  };
  const addTo = (line: string, label: string, a: LineAmount, b: LineAmount): LineAmount =>
    p3b.money(line, label, add(a.amount, b.amount), plus(a, b), [a, b]);
  const takeFrom = (line: string, label: string, a: LineAmount, b: LineAmount): LineAmount =>
    p3b.money(line, label, subtract(a.amount, b.amount), minus(a, b), [a, b]);
  // The form enters the same amount on the first and last line of a block, then skips the rest.
  const fromPart3 = (line: string, label: string, from: LineAmount, because: LineAmount): LineAmount =>
    p3b.money(line, label, from.amount, `Part 3 line ${from.ref.line}, because line ${because.ref.line} is ${because.amount < 0 ? 'negative' : 'positive or zero'}`, [from, because]);
  const asPositive = (line: string, from: LineAmount): LineAmount =>
    p3b.money(line, `Line ${from.ref.line} as a positive amount`, negated(from.amount), `Part 3 line ${from.ref.line} is ${show(from.amount)}`, [from]);

  const BASE = 'Base CPP contributions through employment income';
  let l35: LineAmount | null = null; // blank when line 16 is positive or zero
  let l36: LineAmount;
  if (l16.amount >= 0) {
    fromPart3('30', 'Amount from line 15', l15, l16);
    l36 = fromPart3('36', BASE, l15, l16);
  } else {
    const l30 = fromPart3('30', 'Amount from line 14', l14, l16);
    const l31 = asPositive('31', l16);
    const l32 = lesserIfPositive('32', 'Lesser of line 19 and line 31', l19, l31);
    const l33 = takeFrom('33', 'Line 31 minus line 32', l31, l32);
    const l34 = addTo('34', 'Line 30 plus line 32', l30, l32);
    l35 = lesserIfPositive('35', 'Lesser of line 23 and line 33', l23, l33);
    l36 = addTo('36', BASE, l34, l35);
  }

  let l43: LineAmount;
  if (l19.amount >= 0) {
    fromPart3('37', 'Amount from line 18', l18, l19);
    l43 = fromPart3('43', 'First additional contributions', l18, l19);
  } else {
    const l37 = fromPart3('37', 'Amount from line 17', l17, l19);
    const l38 = asPositive('38', l19);
    const l39 = lesserIfPositive('39', 'Lesser of line 16 and line 38', l16, l38);
    const l40 = takeFrom('40', 'Line 38 minus line 39', l38, l39);
    const l41 = addTo('41', 'Line 37 plus line 39', l37, l39);
    const left = subtract(l23.amount, l35?.amount ?? ZERO);
    const both = l23.amount > 0 && l40.amount > 0;
    const l42 = p3b.money('42', 'Lesser of line 40 and line 23 minus line 35', both ? minCents(l40.amount, left) : ZERO,
      both ? `Lesser of ${show(l40.amount)} and ${show(left)}` : `Lines 23 and 40 are not both positive: ${show(l23.amount)} and ${show(l40.amount)}`,
      l35 === null ? [l23, l40] : [l23, l35, l40]);
    l43 = addTo('43', 'First additional contributions', l41, l42);
  }

  let l47: LineAmount;
  if (l23.amount >= 0) {
    fromPart3('44', 'Amount from line 22', l22, l23);
    l47 = fromPart3('47', 'Second additional contributions', l22, l23);
  } else {
    const l44 = fromPart3('44', 'Amount from line 21', l21, l23);
    const l45 = asPositive('45', l23);
    const l46 = lesserIfPositive('46', 'Lesser of line 20 and line 45', l20, l45);
    l47 = addTo('47', 'Second additional contributions', l44, l46);
  }
  const l48 = addTo('48', 'Deduction for CPP enhanced contributions on employment income', l43, l47);
  return { lines, baseContributions: l36, enhancedDeduction: l48, overpayment: null };
}
