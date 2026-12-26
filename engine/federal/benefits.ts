// CRA July 2026 to June 2027 payment pages, 2025 base year. See docs/benefits-2025.md.
import { benefitIncomeProblem } from '../input/dividend-totals';
import type { BenefitChild, BenefitRequest, Benefits } from '../input/sections/benefits';
import type { SupportedTaxInput, UnsupportedReason } from '../input/types';
import { add, cents, minCents, multiplyDivide, subtract, ZERO, type Cents } from '../money';
import { applyRate, type Rate } from '../rate';
import type { RateFile } from '../rate-file';
import { createBenefitResult, moneyAt, type Result, type ResultLine } from '../result';
import { federalRates, show, worksheet, type LineAmount, type Rates, type Source, type Worksheet } from './worksheet';

const notice = 'The CRA decides what you receive, and this estimate assumes your marital status, custody, residence and other benefits stay the same through June 2027. One-time payments are excluded. Rounding can make payments differ from the yearly amount and the CRA’s figures by a few cents.';
type Stop = { readonly status: 'unsupported'; readonly reasons: readonly UnsupportedReason[] };
type Payment = { readonly date: string; readonly amount: Cents };
type Estimate = { readonly status: 'estimate'; readonly annual: Cents; readonly payments: readonly Payment[]; readonly timingNote?: string };
const skipped = Object.freeze({ status: 'not requested' } as const);
type Benefit = Estimate | Stop | typeof skipped;
export type BenefitResult = (Stop & { readonly ccb?: Benefit; readonly cgeb?: Benefit }) | typeof skipped | {
  readonly status: 'estimate'; readonly notice: string; readonly filingNote: string; readonly ccb: Benefit; readonly cgeb: Benefit;
  readonly result: Result;
};

type Family = { income: Cents; rdsp: boolean; partner: boolean; under19Exception?: 'yes' | 'no'; sources: Source[] };
type Period = { annual: LineAmount; payment: LineAmount; share?: ReturnType<Rates['rate']> };
const children = { input: 'benefits.children' };
const status = { input: 'maritalStatus' };
const source = (rateId: string) => ({ jurisdiction: 'federal' as const, rateId });
const above = (a: Cents, b: Cents) => a > b ? subtract(a, b) : ZERO;

// For the CCB and the claimant’s CGEB age test, use age at the previous month end.
function under(person: { birthYear: number; birthMonth: number }, age: number, date: string) {
  const year = person.birthYear + age;
  return year > Number(date.slice(0, 4)) || (year === Number(date.slice(0, 4)) && person.birthMonth >= Number(date.slice(5, 7)));
}

function age(file: RateFile, id: string) {
  const item = file.values[id];
  if (item?.kind !== 'multiplier' || item.multiplier.denominator !== 1) throw new Error(`Expected whole years for ${id}.`);
  return item.multiplier.numerator;
}

function income(s: Worksheet, line: string, family: Family) {
  return s.money(line, 'Adjusted family net income', family.income,
    family.rdsp ? 'Family net income from line 23600 minus RDSP income plus RDSP repayments'
      : family.partner ? 'Both amounts on line 23600, with no UCCB or RDSP adjustments'
      : 'Line 23600, with no UCCB or RDSP adjustments', family.sources);
}

function threshold(s: Worksheet, line: string, label: string, item: ReturnType<Rates['amount']>) {
  return s.money(line, label, item.amount, '2025 base year', [item]);
}

function excess(s: Worksheet, line: string, net: LineAmount, base: LineAmount) {
  return s.money(line, 'Income over threshold', above(net.amount, base.amount),
    `${show(net.amount)} minus ${show(base.amount)}, not below zero`, [net, base]);
}

function reduced(s: Worksheet, line: string, label: string, maximum: LineAmount, reduction: LineAmount) {
  return s.money(line, label, above(maximum.amount, reduction.amount),
    `${show(maximum.amount)} minus ${show(reduction.amount)}, not below zero`, [maximum, reduction]);
}

// CRA's eight examples drop fractional cents in percentage reductions and monthly payments.
function truncate(amount: Cents, rate: Rate) {
  return cents(Number(BigInt(amount) * rate.numerator / rate.denominator));
}

// Apply the parent's share before dividing. Keep fractional cents until the last step.
function ccbPortion(total: bigint, share: Period['share']) {
  const rate = share?.rate;
  return cents(Number(rate ? total * rate.numerator / (12n * rate.denominator) : total / 12n));
}

function ccbMonth(s: Worksheet, family: Family, rates: Rates, list: readonly BenefitChild[], young: number): Period {
  const maximum = (line: string, label: string, count: number, id: string, criteria: Source[]) => {
    const item = rates.amount(id);
    return s.money(line, label, cents(count * item.amount), `${count} times ${show(item.amount)}`,
      [children, { input: 'benefits.ccb' }, source('ccb202627AgeEnd'), ...criteria, item]);
  };
  const band = [source('ccb202627AgeChange')];
  const one = maximum('1', 'For each qualified dependant under age 6', young, 'ccb202627Young', band);
  const two = maximum('2', 'For each qualified dependant aged 6 to 17', list.length - young, 'ccb202627Older', band);
  const three = s.money('3', 'Subtotal', add(one.amount, two.amount), 'Add lines 1 and 2', [one, two]);
  const four = income(s, '4', family);
  const five = threshold(s, '5', 'Base amount', rates.amount('ccb202627First'));
  const six = excess(s, '6', four, five);
  const upper = rates.amount('ccb202627Second');
  const count = Math.min(4, list.length);
  const fixed = count && family.income > upper.amount ? rates.amount('ccb202627Fixed' + count) : null;
  const low = count && !fixed ? rates.rate('ccb202627Low' + count) : null;
  const seven = s.money('7', 'Reduction in the first income range',
    fixed ? fixed.amount : low ? truncate(six.amount, low.rate) : ZERO,
    fixed ? `Fixed reduction of ${show(fixed.amount)} because income exceeds ${show(upper.amount)}`
      : low ? `${low.rate.text} of line 6, dropping fractions of a cent` : 'No eligible children',
    fixed ? [one, two, four, upper, fixed] : [one, two, six, upper, ...(low ? [low] : [])]);
  const eight = income(s, '8', family);
  const nine = threshold(s, '9', 'Base amount', upper);
  const ten = excess(s, '10', eight, nine);
  const high = count && ten.amount ? rates.rate('ccb202627High' + count) : null;
  const eleven = s.money('11', 'Reduction above the second threshold',
    high ? truncate(ten.amount, high.rate) : ZERO,
    high ? `${high.rate.text} of line 10, dropping fractions of a cent`
      : 'No eligible children or no income above the second threshold',
    [one, two, ten, ...(high ? [high] : [])]);
  const twelve = s.money('12', 'Total benefit reduction', add(seven.amount, eleven.amount), 'Add lines 7 and 11', [seven, eleven]);
  const thirteen = reduced(s, '13', 'Annual CCB', three, twelve);

  const approved = list.filter(child => child.disabilityTaxCredit === 'all').length;
  const fourteen = maximum('14', 'Maximum child disability benefit', approved, 'cdb202627Maximum', []);
  const fifteen = income(s, '15', family);
  const sixteen = threshold(s, '16', 'Base amount', rates.amount('cdb202627Threshold'));
  const seventeen = excess(s, '17', fifteen, sixteen);
  const rate = approved ? rates.rate(approved === 1 ? 'cdb202627One' : 'cdb202627Several') : null;
  const eighteen = s.money('18', 'Child disability benefit reduction', rate ? truncate(seventeen.amount, rate.rate) : ZERO,
    rate ? `${rate.rate.text} of line 17, dropping fractions of a cent` : 'No child with an approved Form T2201',
    [fourteen, seventeen, ...(rate ? [rate] : [])]);
  const nineteen = reduced(s, '19', 'Annual child disability benefit', fourteen, eighteen);
  const annual = s.money('20', 'Annual Canada child benefit including the child disability benefit',
    add(thirteen.amount, nineteen.amount), 'Add lines 13 and 19 at full custody', [thirteen, nineteen]);
  const share = list[0]?.sharedCustody ? rates.rate('ccb202627Shared') : undefined;
  const payment = s.money('21', 'Monthly Canada child benefit', ccbPortion(BigInt(annual.amount), share),
    share ? `Your shared custody amount is ${share.rate.text} of line 20 divided by 12, dropping fractions of a cent once`
      : 'Line 20 divided by 12, dropping fractions of a cent', [annual, children, ...(share ? [share] : [])]);
  return { annual, payment, ...(share && { share }) };
}

function cgebQuarter(s: Worksheet, family: Family, rates: Rates, count: number, eligible: boolean): Period {
  const ageRule = source('cgeb202627Age');
  const base = rates.amount('cgeb202627Base');
  const spouse = rates.amount('cgeb202627Partner');
  const first = rates.amount('cgeb202627FirstChild');
  const child = rates.amount('cgeb202627Child');
  const parent = !family.partner && count > 0;
  const others = parent ? count - 1 : count;
  const one = s.money('1', 'Amount for an eligible individual', eligible ? base.amount : ZERO,
    eligible ? 'Eligible for this quarter' : 'Payments start in the quarter after your 19th birthday',
    [base, ageRule, status, { input: 'birthYear' }, { input: 'birthMonth' }, { input: 'benefits.cgeb' },
      ...(family.under19Exception ? [{ input: 'benefits.under19Exception' }] : [])]);
  const two = s.money('2', 'Amount for an eligible spouse', family.partner ? spouse.amount : ZERO,
    family.partner ? 'One spouse or common-law partner' : 'No spouse or common-law partner',
    [spouse, status, ...(family.partner ? [{ input: 'benefits.cgebPartner' }] : [])]);
  const three = s.money('3', 'Amount for the first eligible child in a single parent family', parent ? first.amount : ZERO,
    parent ? 'One child at the single parent amount' : 'No single parent amount', [first, one, status, children, ageRule]);
  const four = s.money('4', 'Amount for each eligible child under 19', cents(others * child.amount),
    `${others} times ${show(child.amount)}, excluding line 3`, [three, children, ageRule, child]);
  const five = income(s, '5', family);
  const six = threshold(s, '6', 'Phase-in threshold for the additional amount for single individual without children', rates.amount('cgeb202627Start'));
  const seven = excess(s, '7', five, six);
  const extra = rates.amount('cgeb202627Additional');
  const rate = rates.rate('cgeb202627Increase');
  const single = eligible && !family.partner;
  const eight = s.money('8', 'Additional amount for single individual',
    parent ? extra.amount : single ? minCents(extra.amount, applyRate(seven.amount, rate.rate)) : ZERO,
    parent ? 'Full additional amount for a single parent' : single ? `${rate.rate.text} of line 7, at most ${show(extra.amount)}`
      : 'No additional amount this quarter', [one, two, three, seven, extra, rate]);
  const nine = s.money('9', 'Subtotal', add(one.amount, two.amount, three.amount, four.amount, eight.amount),
    'Add lines 1 to 4 and line 8', [one, two, three, four, eight]);
  const ten = income(s, '10', family);
  const eleven = threshold(s, '11', 'Phase-out threshold', rates.amount('cgeb202627End'));
  const twelve = excess(s, '12', ten, eleven);
  const decrease = rates.rate('cgeb202627Decrease');
  const thirteen = s.money('13', 'Benefit reduction', applyRate(twelve.amount, decrease.rate),
    `${decrease.rate.text} of line 12`, [twelve, decrease]);
  const annual = reduced(s, '14', 'Annual Canada Groceries and Essentials Benefit', nine, thirteen);
  const payment = s.money('15', 'Quarterly Canada Groceries and Essentials Benefit', multiplyDivide(annual.amount, cents(1), cents(4)),
    'Line 14 divided by 4, rounded to the nearest cent', [annual]);
  return { annual, payment };
}

function paymentDate(file: RateFile, id: string) {
  const entry = file.values[id];
  if (entry?.kind !== 'date') throw new Error(`Expected payment date for ${id}.`);
  return entry.date;
}

function schedule(form: 'CCB' | 'CGEB', file: RateFile, rates: Rates, lines: ResultLine[],
  calculate: (sheet: Worksheet, date: string) => Period): Estimate {
  const monthly = form === 'CCB';
  const prefix = monthly ? 'ccb202627' : 'cgeb202627';
  const periods = Array.from({ length: monthly ? 12 : 4 }, (_, i) => {
    const id = prefix + 'Date' + (i + 1);
    const date = paymentDate(file, id);
    return { date, id, ...calculate(worksheet(file.year, form, date.slice(0, 7), lines), date) };
  });
  const sheet = worksheet(file.year, form, undefined, lines);
  const total = periods.reduce((sum, p) => sum + BigInt(p.annual.amount), 0n);
  const july = periods[0]!;
  // July establishes custody for the year, even if the last child later turns 18.
  const { share } = july;
  const annual = sheet.money('Annual', 'July 2026 to June 2027 entitlement',
    monthly ? ccbPortion(total, share) : cents(Number((total + 2n) / 4n)),
    share ? `Your shared custody amount is ${share.rate.text} of the average of the 12 line 20 amounts, dropping fractions of a cent once`
      : monthly ? 'Average the 12 annual amounts on line 20, dropping fractions of a cent'
        : 'Average the four annual amounts on line 14, rounding to the nearest cent',
    [...periods.map(p => p.annual), ...(monthly ? [children] : []), ...(share ? [share] : [])]);
  const limit = rates.amount(prefix + 'Lump');
  const lump = monthly ? annual.amount < limit.amount : july.annual.amount > ZERO && july.annual.amount < limit.amount * 4;
  const payments: Payment[] = [];
  // CRA describes the July test and later recalculation, but not the cash paid in between.
  if (lump && annual.amount && periods.some(p => p.annual.amount !== july.annual.amount)) {
    const birthday = monthly ? 'your child’s birthday' : 'your child’s 19th birthday';
    return { status: 'estimate', annual: annual.amount, payments,
      timingNote: `This yearly estimate accounts for ${birthday}. The CRA may make a July lump payment and adjust it later. Use your CRA notice for the payment amounts and dates.` };
  }
  for (const { date, id, payment } of lump ? [july] : periods) {
    const item = lump ? annual : payment;
    if (!item.amount) continue;
    sheet.money(date, form + ' payment', item.amount,
      lump ? `One July payment because the ${monthly ? 'yearly' : 'July quarterly'} amount is below ${show(limit.amount)}`
        : `Scheduled payment for ${date.slice(0, 7)}`,
      [item, source(id), limit, ...(monthly ? (lump ? [] : [annual]) : [july.annual])]);
    payments.push({ date, amount: item.amount });
  }
  return { status: 'estimate', annual: annual.amount, payments };
}

function stop(code: string, field: string, cra: string, message: string): Stop {
  return { status: 'unsupported', reasons: [{ code, field, cra, message }] };
}

const childBenefit = 'Canada child benefit';
const groceries = 'Canada Groceries and Essentials Benefit';

function conditions(entry: BenefitRequest, key: 'ccb' | 'cgeb') {
  if (entry[key] === 'skip') return skipped;
  if (entry[key] === 'yes') return;
  const name = key === 'ccb' ? childBenefit : groceries;
  return stop(key.toUpperCase() + '_CONDITIONS', 'benefits.' + key, name,
    `BrightTax cannot estimate the ${name} with these answers. Check the CRA’s eligibility rules for that benefit. You can still see your tax estimate.`);
}

function filingNote(entry: BenefitRequest, partner: boolean, child: BenefitChild | undefined, cgeb: boolean, register: boolean) {
  const notes = ['File your 2025 return even if you had no income.'];
  if (child) {
    if (partner) {
      notes.push('For the child benefit, your spouse or common-law partner also needs to file.');
      notes.push('If you and your partner live with the child, one parent applies. If your household has yet to apply, check which parent should apply.');
    }
    if (child.sharedCustody) notes.push('In shared custody, each eligible caregiver should apply.');
    else if (!partner) notes.push('Apply for the child benefit if you haven’t already.');
  }
  if (cgeb) {
    if (partner) notes.push('Report your partner’s information and income on your return.');
    notes.push('The CRA usually considers the groceries benefit when you file.');
    if (entry.newcomerInfo) notes.push('New to Canada and filing your first Canadian return later? You can apply for the groceries benefit before you file. If you apply for the child benefit using Form RC66, that application also covers the groceries benefit. Otherwise, use Form RC151.');
    if (register) notes.push('You may need to register children who aren’t covered by the child benefit.');
  }
  return notes.join(' ');
}

export function calculateBenefits(request: Benefits, input: SupportedTaxInput, file: RateFile, tax: Result,
  net: LineAmount, partner: LineAmount | null): BenefitResult {
  const both = childBenefit + ' and ' + groceries;
  if (request.stable !== true) return stop('BENEFITS_CONDITIONS', 'benefits.stable', both,
    'BrightTax estimates benefits for a household whose circumstances stay the same. Tell the CRA about changes such as a separation. You can still see your tax estimate.');
  const entry = request;
  if (entry.ccb === 'skip' && entry.cgeb === 'skip') return skipped;
  function common(code: string, field: string, message: string) {
    const name = entry.ccb === 'skip' ? groceries : entry.cgeb === 'skip' ? childBenefit : both;
    const issue = stop(code, field, name, message);
    if (entry.ccb === 'skip') return { ...issue, ccb: skipped, cgeb: issue };
    if (entry.cgeb === 'skip') return { ...issue, ccb: issue, cgeb: skipped };
    return issue;
  }
  const later = entry.children.findIndex(c => c.birthYear > input.taxYear);
  if (later >= 0) return common('BENEFITS_LATER_BIRTH', `benefits.children[${later}].birthYear`,
    'BrightTax cannot estimate these benefits for a household with a child born after 2025. You can still see your tax estimate. Check with the CRA about applying for child benefits when the child is born.');
  if (partner && entry.partnerSplitIncome !== 'no' && (entry.ccb === 'yes' || entry.cgeb === 'yes')) {
    return common('BENEFITS_SPLIT_INCOME', 'benefits.partnerSplitIncome',
      'BrightTax needs your partner’s adjusted income from Form T1206 to estimate these benefits. Check with the CRA. You can still see your tax estimate.');
  }
  if (partner && input.questions.partnerMedicalAdjustments) return common('BENEFITS_ADJUSTMENTS', 'questions.partnerMedicalAdjustments',
    'Your partner’s universal child care benefit or registered disability savings plan amounts could change both benefits. Check with the CRA.');
  // CCB and RC4210 start with the sum of the two reported 23600 amounts.
  // Unlike Schedule 6, do not floor each person's adjusted share.
  const ref = { form: 'T1', line: '12500' } as const;
  const received = input.t4aSlips.some(slip => slip.box131) ? moneyAt(tax, ref) : ZERO;
  const repaid = input.rdspRepayment?.amount ?? ZERO;
  const otherIncome = input.partner?.rdspIncome ?? ZERO;
  const otherRepaid = input.partner?.rdspRepayment ?? ZERO;
  const adjusted = BigInt(net.amount) + BigInt(partner?.amount ?? ZERO) - BigInt(received) - BigInt(otherIncome)
    + BigInt(repaid) + BigInt(otherRepaid);
  const problem = benefitIncomeProblem(net.amount, partner?.amount ?? ZERO, adjusted);
  if (problem) return common('BENEFITS_INCOME', problem.field, problem.message);
  const family: Family = {
    income: cents(Number(adjusted)), partner: !!partner, rdsp: !!(received || repaid || otherIncome || otherRepaid),
    sources: [net, ...(partner ? [partner, { input: 'questions.partnerMedicalAdjustments' }, { input: 'benefits.partnerSplitIncome' }] : []),
      status, { input: 'benefits.stable' }, { input: 'questions.universalChildCareBenefit' }, { input: 'questions.rdspIncome' },
      ...(received ? [{ ref }] : []), ...(repaid ? [{ input: 'rdspRepayment.amount' }] : []),
      ...(otherIncome ? [{ input: 'partner.rdspIncome' }] : []), ...(otherRepaid ? [{ input: 'partner.rdspRepayment' }] : [])],
  };
  const rates = federalRates(file, input.taxYear);
  const lines: ResultLine[] = [];
  const change = age(file, 'ccb202627AgeChange');
  const end = age(file, 'ccb202627AgeEnd');
  const adult = age(file, 'cgeb202627Age');
  const july = paymentDate(file, 'ccb202627Date1');
  const initial = entry.children.filter(c => c.ccb && under(c, end, july));
  function estimateCcb(): Benefit {
    const approval = entry.children.findIndex(c => c.ccb && (c.disabilityTaxCredit === 'some' || c.disabilityTaxCredit === 'unsure'));
    if (approval >= 0) return stop('CCB_APPROVAL', `benefits.children[${approval}].disabilityTaxCredit`, childBenefit,
      'BrightTax cannot estimate the child disability benefit with the approval dates given. Check the months covered by your CRA approval. You can still see your tax estimate and any groceries benefit estimate.');
    if (initial.some(c => c.sharedCustody !== initial[0]!.sharedCustody)) {
      return stop('CCB_MIXED_CUSTODY', 'benefits.children', childBenefit,
        'BrightTax cannot split the Canada child benefit when you share custody of some qualifying children and have full custody of others. Keep the children on your list and check with the CRA.');
    }
    return schedule('CCB', file, rates, lines, (sheet, date) => {
      const active = initial.filter(c => under(c, end, date));
      return ccbMonth(sheet, family, rates, active, active.filter(c => under(c, change, date)).length);
    });
  }
  // RC4210 tests children again on the first day of the payment month.
  const counts = (c: BenefitChild, date: string) => c.cgeb && under(c, adult, date)
    && !(c.birthdayOnFirst === 'yes' && c.birthYear + adult === Number(date.slice(0, 4)) && c.birthMonth === Number(date.slice(5, 7)));
  const eligible = (date: string) => input.maritalStatus !== 'single' || entry.under19Exception === 'yes' || !under(input, adult, date);
  // A child who ages out before the claimant qualifies contributes nothing, even in shared custody.
  const firstQuarter = [1, 2, 3, 4].map(n => paymentDate(file, 'cgeb202627Date' + n)).find(eligible);
  const cgebChildren = firstQuarter ? entry.children.filter(c => counts(c, firstQuarter)) : [];
  function estimateCgeb(): Benefit {
    if (partner && entry.cgebPartner !== 'yes') return stop('CGEB_PARTNER', 'benefits.cgebPartner', groceries,
      'You may still qualify if your partner cannot be included. BrightTax cannot estimate this household’s groceries benefit. Check with the CRA. You can still see your tax estimate.');
    if (entry.under19Exception === 'unsure') return stop('CGEB_AGE', 'benefits.under19Exception', groceries,
      'Check with the CRA whether you qualify for the groceries benefit before you turn 19. You can still see your tax estimate.');
    const uncertain = cgebChildren.find(c => c.birthdayOnFirst === 'unsure');
    if (uncertain) return stop('CGEB_BIRTHDAY', `benefits.children[${entry.children.indexOf(uncertain)}].birthdayOnFirst`, groceries,
      'Check whether this child turns 19 on the first day of the payment month. BrightTax needs that answer to estimate the groceries benefit.');
    if (cgebChildren.some(c => c.sharedCustody)) {
      return stop('CGEB_SHARED_CUSTODY', 'benefits.children', groceries,
        'BrightTax cannot work out your share of the Canada Groceries and Essentials Benefit for a child in shared custody. Check with the CRA.');
    }
    const household = { ...family, ...(entry.under19Exception && { under19Exception: entry.under19Exception }) };
    return schedule('CGEB', file, rates, lines, (sheet, date) => {
      const qualifies = eligible(date);
      const count = qualifies ? cgebChildren.filter(c => counts(c, date)).length : 0;
      return cgebQuarter(sheet, household, rates, count, qualifies);
    });
  }
  const ccb = conditions(entry, 'ccb') ?? estimateCcb();
  const cgeb = conditions(entry, 'cgeb') ?? estimateCgeb();
  if (ccb.status === 'unsupported' && cgeb.status === 'unsupported') {
    return { status: 'unsupported', reasons: [...ccb.reasons, ...cgeb.reasons] };
  }
  if (ccb.status === 'unsupported' && cgeb.status === 'not requested') return { ...ccb, ccb, cgeb };
  if (cgeb.status === 'unsupported' && ccb.status === 'not requested') return { ...cgeb, ccb, cgeb };
  const child = ccb.status === 'estimate' ? initial[0] : undefined;
  const register = cgebChildren.some(c => !child || !c.ccb);
  return { status: 'estimate', notice, filingNote: filingNote(entry, !!partner, child, cgeb.status === 'estimate', register),
    ccb, cgeb, result: createBenefitResult(tax, lines) };
}
