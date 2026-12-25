// CRA July 2026 to June 2027 payment pages, 2025 base year. See docs/benefits-2025.md.
import { benefitIncomeProblem } from '../input/dividend-totals';
import type { BenefitChild, Benefits } from '../input/sections/benefits';
import type { SupportedTaxInput, UnsupportedReason } from '../input/types';
import { add, cents, floorAtZero, minCents, multiplyDivide, subtract, ZERO, type Cents } from '../money';
import { applyRate, type Rate } from '../rate';
import type { RateFile } from '../rate-file';
import { createBenefitResult, type Result, type ResultLine } from '../result';
import { federalRates, show, worksheet, type LineAmount, type Rates, type Source, type Worksheet } from './worksheet';

const notice = 'The CRA decides what you receive, and this estimate assumes your marital status, custody, residence and other benefits stay the same through June 2027. One-time payments are excluded. Rounding can make payments differ from the yearly amount and the CRA’s figures by a few cents.';
type Stop = { readonly status: 'unsupported'; readonly reasons: readonly UnsupportedReason[] };
type Payment = { readonly date: string; readonly amount: Cents };
type Estimate = { readonly status: 'estimate'; readonly annual: Cents; readonly payments: readonly Payment[] };
export type BenefitResult = Stop | {
  readonly status: 'estimate'; readonly notice: string; readonly ccb: Estimate | Stop; readonly cgeb: Estimate | Stop;
  readonly result: Result;
};

type Family = { income: Cents; partner: boolean; sources: Source[] };
type Period = { annual: LineAmount; payment: LineAmount; share?: ReturnType<Rates['rate']> };
const children = { input: 'benefits.children' };
const status = { input: 'maritalStatus' };
const source = (rateId: string) => ({ jurisdiction: 'federal' as const, rateId });
const above = (a: Cents, b: Cents) => floorAtZero(subtract(a, b));

// Eligibility changes in the month AFTER a birthday. The day of birth is unnecessary.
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
    family.partner ? 'Both amounts on line 23600, with no UCCB or RDSP adjustments'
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
      [children, source('ccb202627AgeEnd'), ...criteria, item]);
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

  const approved = list.filter(child => child.disabilityTaxCredit).length;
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
    [base, ageRule, status, children, { input: 'birthYear' }, { input: 'birthMonth' }, { input: 'benefits.meetsConditions' }]);
  const two = s.money('2', 'Amount for an eligible spouse', family.partner ? spouse.amount : ZERO,
    family.partner ? 'One spouse or common-law partner' : 'No spouse or common-law partner', [spouse, status]);
  const three = s.money('3', 'Amount for the first eligible child in a single parent family', parent ? first.amount : ZERO,
    parent ? 'One child at the single parent amount' : 'No single parent amount', [first, status, children, ageRule]);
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

function schedule(form: 'CCB' | 'CGEB', file: RateFile, rates: Rates, lines: ResultLine[],
  calculate: (sheet: Worksheet, date: string) => Period): Estimate {
  const monthly = form === 'CCB';
  const prefix = monthly ? 'ccb202627' : 'cgeb202627';
  const periods = Array.from({ length: monthly ? 12 : 4 }, (_, i) => {
    const id = prefix + 'Date' + (i + 1);
    const entry = file.values[id];
    if (entry?.kind !== 'date') throw new Error(`Expected payment date for ${id}.`);
    const { date } = entry;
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

export function calculateBenefits(entry: Benefits, input: SupportedTaxInput, file: RateFile, tax: Result,
  net: LineAmount, partner: LineAmount | null): BenefitResult {
  const list = entry.children;
  const both = 'Canada child benefit and Canada Groceries and Essentials Benefit';
  const later = list.findIndex(c => c.birthYear > input.taxYear);
  if (later >= 0) return stop('BENEFITS_LATER_BIRTH', `benefits.children[${later}].birthYear`, both,
    'BrightTax cannot estimate these benefits for a household with a child born after 2025. Check with the CRA.');
  if (!entry.meetsConditions) return stop('BENEFITS_CONDITIONS', 'benefits.meetsConditions', both,
    'Check the benefit conditions with the CRA. Your tax estimate is still available.');
  if (partner && input.questions.partnerMedicalAdjustments) return stop('BENEFITS_ADJUSTMENTS', 'questions.partnerMedicalAdjustments', both,
    'Your partner’s universal child care benefit or registered disability savings plan amounts could change both benefits. Check with the CRA.');
  const problem = benefitIncomeProblem(net.amount, partner?.amount ?? ZERO);
  if (problem) return stop('BENEFITS_INCOME', problem.field, both, problem.message);
  const family = {
    income: add(net.amount, partner?.amount ?? ZERO), partner: !!partner,
    sources: [net, ...(partner ? [partner, { input: 'questions.partnerMedicalAdjustments' }] : []),
      status, { input: 'benefits.meetsConditions' }, { input: 'questions.universalChildCareBenefit' }, { input: 'questions.rdspIncome' }],
  };
  const rates = federalRates(file, input.taxYear);
  const lines: ResultLine[] = [];
  const change = age(file, 'ccb202627AgeChange');
  const end = age(file, 'ccb202627AgeEnd');
  const adult = age(file, 'cgeb202627Age');
  // The list can only shrink. If custody is uniform in July, it stays uniform.
  const initial = list.filter(c => under(c, end, '2026-07'));
  const mixed = initial.some(c => c.sharedCustody !== initial[0]!.sharedCustody);
  const shared = list.some(c => c.sharedCustody && under(c, adult, '2026-07'));
  const ccb = mixed ? stop('CCB_MIXED_CUSTODY', 'benefits.children', 'Canada child benefit',
    'BrightTax cannot split the Canada child benefit when you share custody of some qualifying children and have full custody of others. Check with the CRA.')
    : schedule('CCB', file, rates, lines, (sheet, date) => {
      const active = list.filter(c => under(c, end, date));
      return ccbMonth(sheet, family, rates, active, active.filter(c => under(c, change, date)).length);
    });
  const cgeb = shared ? stop('CGEB_SHARED_CUSTODY', 'benefits.children', 'Canada Groceries and Essentials Benefit',
    'BrightTax cannot work out your share of the Canada Groceries and Essentials Benefit for a child in shared custody. Check with the CRA.')
    : schedule('CGEB', file, rates, lines, (sheet, date) => {
      const eligible = input.maritalStatus !== 'single' || list.length > 0 || !under(input, adult, date);
      return cgebQuarter(sheet, family, rates, list.filter(c => under(c, adult, date)).length, eligible);
    });
  if (ccb.status === 'unsupported' && cgeb.status === 'unsupported') {
    return { status: 'unsupported', reasons: [...ccb.reasons, ...cgeb.reasons] };
  }
  return { status: 'estimate', notice, ccb, cgeb, result: createBenefitResult(tax, lines) };
}
