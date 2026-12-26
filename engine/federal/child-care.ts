// T778 E (25), pages 2–4. See docs/child-care-2025.md.
import type { AddedLine } from '../added-lines';
import type { Draft } from '../draft';
import { EntryError } from '../entry-error';
import { reasonAt } from '../input/section';
import { QUESTIONS } from '../input/scope';
import { add, cents, floorAtZero, minCents, multiplyDivide, subtract, ZERO, type Cents } from '../money';
import { applyRate } from '../rate';
import type { RateFile } from '../rate-file';
import { SUPPORTING_LINES } from '../supporting-lines';
import { UnsupportedError } from '../unsupported-error';
import { checkDeductionTotal } from './deduction-total';
import { addLines, federalRates, show, worksheet, type Source } from './worksheet';

const entry = (key: string) => ({ input: 'childCare.' + key });

// Page 2 uses line 23600 before 21400 and 23500. Later deductions print after
// this line, so cite their earlier worksheets or slip entries, as T1-M does.
function netBeforeCare(draft: Draft) {
  const income = draft.get('T1', '15000');
  const sources: Source[] = [income];
  const deductions = draft.lines.flatMap(({ ref, basis }) => {
    // Step 3 rows 35–52 exclude the PRPP information box and gross amounts.
    if (ref.form !== 'T1' || ref.part || ref.line.length !== 5 || ref.line < '20700' || ref.line > '23200'
      || ref.line === '20810' || SUPPORTING_LINES['T1 ' + ref.line]) return [];
    if (ref.line < '21400') sources.push({ ref });
    else for (const b of basis) sources.push(b.kind === 'line' ? { ref: b.ref }
      : b.kind === 'input' ? { input: b.name } : { rateId: b.id, jurisdiction: b.jurisdiction });
    return [draft.get('T1', ref.line)];
  });
  checkDeductionTotal(deductions);
  const total = add(...deductions.map(line => line.amount));
  const own = floorAtZero(subtract(income.amount, total));
  const working = `Net income before lines 21400 and 23500 is ${show(income.amount)} minus ${show(total)}, not below zero`;
  return { own, sources, working };
}

function comparison(net: ReturnType<typeof netBeforeCare>, other: Cents) {
  const relation = net.own > other ? 'higher than' : net.own === other ? 'equal to' : 'lower than';
  return { own: net.own, sources: [entry('otherPerson.netIncome'), ...net.sources],
    working: `${net.working}. ${show(net.own)} is ${relation} ${show(other)}` };
}

function fraction(file: RateFile, rateId: string) {
  const item = file.values[rateId];
  if (item?.kind !== 'multiplier' || item.multiplier.denominator !== 1) throw new Error(rateId + ' must be a whole multiplier.');
  return { rateId, jurisdiction: 'federal' as const, value: item.multiplier.numerator };
}

export const childCareDeduction: AddedLine = ({ childCare: care, questions, t4aSlips }, files) => draft => {
  if (!care?.expenses) return null;
  const { taxYear, lines } = draft;
  const rates = federalRates(files.federal, taxYear);
  const young = rates.amount('childCareYounger');
  const older = rates.amount('childCareOlder');
  const disability = rates.amount('childCareDisability');
  const numerator = fraction(files.federal, 'childCareEarnedNumerator');
  const denominator = fraction(files.federal, 'childCareEarnedDenominator');
  const form = worksheet(taxYear, 'T778', undefined, lines);
  const other = care.otherPerson;
  const net = other && netBeforeCare(draft);
  const compare = other && net && comparison(net, other.netIncome);
  const higher = !!other && !!compare && compare.own > other.netIncome;

  const paid = form.money('67950', 'Total', care.expenses, 'Eligible child care expenses paid for 2025',
    [entry('expenses'), entry('meetsConditions'), { input: 'questions.childCareOvernight' }, { input: 'questions.childCareAbroad' }]);
  const one = form.money('1', 'Number of eligible children born in 2019 or later whom the disability amount cannot be claimed for',
    cents(care.childrenBorn2019OrLater * young.amount), `${care.childrenBorn2019OrLater} times ${show(young.amount)}`,
    [entry('childrenBorn2019OrLater'), young]);
  const two = form.money('67960', 'Number of eligible children born in 2025 or earlier whom the disability amount can be claimed for (2)',
    cents(care.childrenWithDisability * disability.amount), care.childrenWithDisability
      ? `${care.childrenWithDisability} times ${show(disability.amount)}` : 'No eligible child qualifies for the disability amount',
    care.childrenWithDisability ? [entry('childrenWithDisability'), disability, { input: 'questions.childCareDisability' }]
      : [{ input: 'questions.childCareDisability' }]);
  const three = form.money('3', 'Number of eligible children born in 2009 to 2018 (and born in 2008 or earlier with a mental or physical infirmity whom the disability amount cannot be claimed for)',
    cents(care.childrenBorn2009To2018 * older.amount), `${care.childrenBorn2009To2018} times ${show(older.amount)}`,
    [entry('childrenBorn2009To2018'), older]);
  const four = addLines(form, '4', 'Add lines 1 to 3.', [one, two, three]);
  const five = form.money('5', 'Enter the amount from line 67950.', paid.amount, 'Line 67950', [paid]);

  // Page 2. Count only the qualifying part of 11400 and 13000, and no business losses.
  const earnings = ['10100', '10105', '10400', '11410', '13010', '13500', '13700', '13900', '14100']
    .flatMap(id => draft.find('T1', id) ?? []).filter(line => line.amount > ZERO);
  const grants = t4aSlips.flatMap((slip, i) => slip.box130 ? [{ amount: slip.box130, input: `t4aSlips[${i}].box130` }] : []);
  const parts = [...earnings, ...grants];
  const earned = add(...parts.map(part => part.amount));
  const detail = parts.map(part => show(part.amount)).join(' + ') || show(ZERO);
  const six = form.money('6', 'Enter your earned income.', multiplyDivide(earned, numerator.value, denominator.value),
    `(${detail}) times ${numerator.value}/${denominator.value}. Exclude business losses`,
    [...parts, entry('meetsConditions'), numerator, denominator]);
  const seven = form.money('7', 'Enter whichever amount is the least: line 4, line 5 or line 6.',
    minCents(four.amount, five.amount, six.amount), `Least of ${show(four.amount)}, ${show(five.amount)} and ${show(six.amount)}`, [four, five, six]);
  if (other && compare && other.claimed && (compare.own === other.netIncome || other.claimed > four.amount)) {
    throw new EntryError('childCare.otherPerson.claimed', other.claimed > four.amount
      ? 'The other person’s claim cannot exceed the annual limit.'
      : 'Only one person can claim with equal incomes. Agree who will claim before continuing.');
  }

  const finish = (row: typeof seven) => worksheet(taxYear, 'T1', undefined, lines).money('21400',
    'Child care expenses (complete Form T778)', row.amount, `Form T778, line ${row.ref.line}`, [row, { input: 'questions.childCareStudy' }]);
  // T778 page 4. The higher earner completes Part C first. The lower earner
  // and a claimant with equal income stop at line 9.
  const partD = (base: typeof seven, thirteen?: typeof seven) => {
    if (!questions.childCareStudy || (other && !higher) || seven.amount !== six.amount) return base;
    const study = care.study;
    if (study && !study.fullTimeWeeks && !study.months) return base;
    if (study && other && study.fullTimeWeeks > other.situation.weeks) {
      throw new EntryError('childCare.study.fullTimeWeeks', 'The weeks when both of you studied full time cannot exceed the weeks you entered for the other person in Part C. Check both counts.');
    }
    const income = net ?? netBeforeCare(draft);
    // Folio S1-F3-C1 ¶1.46: only the excess over line 6 can increase line 14.
    const excess = thirteen && floorAtZero(subtract(thirteen.amount, six.amount));
    if (!study) {
      if (base.amount === four.amount || base.amount === five.amount || !income.own || excess === ZERO) return base;
      throw new UnsupportedError(reasonAt('questions.childCareStudy', QUESTIONS.childCareStudy));
    }

    const rate = rates.rate('childCareStudyRate');
    const fifteen = form.money('15', 'Enter the amount from line 4.', applyRate(four.amount, rate.rate),
      `${show(four.amount)} times ${rate.rate.text}`, [four, rate]);
    const sixteen = form.money('16', 'Multiply the amount on line 15 by the number of weeks in 2025 that you were enrolled in a full-time educational program. (If there was another person, they must also have been enrolled in a full-time educational program during the same weeks.)',
      cents(fifteen.amount * study.fullTimeWeeks), `${show(fifteen.amount)} times ${study.fullTimeWeeks} ${study.fullTimeWeeks === 1 ? 'week' : 'weeks'}`, [fifteen, entry('study.fullTimeWeeks')]);
    const seventeen = form.money('17', 'Multiply the amount on line 15 by the number of months in 2025 (except for any month that includes a week used to calculate the amount on line 16) where either: • You were enrolled in a part-time educational program and there was no other person • You and the other person were enrolled in a full-time or part-time educational program during the same months',
      cents(fifteen.amount * study.months), `${show(fifteen.amount)} times ${study.months} ${study.months === 1 ? 'month' : 'months'}`, [fifteen, entry('study.months')]);
    const eighteen = addLines(form, '67990', 'Line 16 plus line 17', [sixteen, seventeen]);
    const nineteen = form.money('19', 'Line 4 minus whichever applies: line 9 or line 14', subtract(four.amount, base.amount),
      `${show(four.amount)} minus ${show(base.amount)}`, [four, base]);
    const twenty = form.money('20', 'Line 5 minus whichever applies: line 9 or line 14', subtract(five.amount, base.amount),
      `${show(five.amount)} minus ${show(base.amount)}`, [five, base]);
    const top = fraction(files.federal, 'childCareNetNumerator');
    const bottom = fraction(files.federal, 'childCareNetDenominator');
    const twentyOne = form.money('21', 'Enter your net income (not including lines 21400 and 23500 of your return).',
      multiplyDivide(income.own, top.value, bottom.value),
      `${income.working}. ${show(income.own)} times ${top.value}/${bottom.value}`, [...income.sources, top, bottom]);
    const limits = [eighteen, nineteen, twenty, twentyOne];
    if (thirteen && excess !== undefined) {
      limits.push(form.money('22', 'If you filled out Part C: line 13 minus line 6', excess,
        `${show(thirteen.amount)} minus ${show(six.amount)}, not below zero`, [thirteen, six]));
    }
    const twentyThree = form.money('23', 'Enter whichever is less: line 18, line 19, line 20, line 21 or line 22 if it applies.',
      minCents(eighteen.amount, ...limits.slice(1).map(line => line.amount)),
      'Least of ' + limits.map(line => show(line.amount)).join(', '), limits);
    const twentyFour = form.money('24', 'Enter whichever amount applies: line 9 or line 14.', base.amount, 'Line ' + base.ref.line, [base]);
    return addLines(form, '25', 'Allowable deduction', [twentyThree, twentyFour]);
  };

  if (!higher || !other || !compare) {
    const eight = form.money('8', 'Enter the amount that the other person with the higher net income entered on line 21400 of their 2025 return.',
      other?.claimed ?? ZERO, !compare || !other ? 'You chose no other person for this claim, so zero'
        : compare.working + (compare.own === other.netIncome ? '. You agreed to claim, so the other claim is zero' : '. Use the other person’s claim'),
      compare ? [...compare.sources, entry('otherPerson.claimed')] : [entry('otherPerson')]);
    const nine = form.money('9', 'Allowable deduction', floorAtZero(subtract(seven.amount, eight.amount)),
      `${show(seven.amount)} minus ${show(eight.amount)}, not below zero`, [seven, eight]);
    return finish(partD(nine));
  }

  const rate = rates.rate('childCarePeriodRate');
  const ten = form.money('10', 'Enter the amount from line 4.', applyRate(four.amount, rate.rate),
    `${compare.working}. ${show(four.amount)} times ${rate.rate.text}`, [four, rate, ...compare.sources]);
  const { weeks, partTimeMonths } = other.situation;
  const eleven = form.money('11', 'Multiply the amount on line 10 by the number of weeks in 2025 that b) to f) applied.',
    cents(ten.amount * weeks), `${show(ten.amount)} times ${weeks} weeks`, [ten, entry('otherPerson.situation.weeks')]);
  const twelve = form.money('12', 'Multiply the amount on line 10 by the number of months in 2025 that a) applied (except for any month that includes a week used to calculate the amount on line 11).',
    cents(ten.amount * partTimeMonths), `${show(ten.amount)} times ${partTimeMonths} months`, [ten, entry('otherPerson.situation.partTimeMonths')]);
  const thirteen = addLines(form, '67980', 'Line 11 plus line 12', [eleven, twelve]);
  const fourteen = form.money('14', 'Allowable deduction', minCents(seven.amount, thirteen.amount),
    `Lesser of ${show(seven.amount)} and ${show(thirteen.amount)}`, [seven, thirteen]);
  const deduction = partD(fourteen, thirteen);
  if (other.claimed > subtract(minCents(four.amount, five.amount), deduction.amount)) {
    throw new EntryError('childCare.otherPerson.claimed', 'The two claims exceed the shared costs or annual limit. Calculate the higher-income claim first.');
  }
  return finish(deduction);
};
