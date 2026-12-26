// T691 E (25), pages 1–7. Show the same amounts used by checkMinimumTax.
// Printed line numbers, including the three dividend amounts, identify the rows.
import type { PartnershipAdjustments } from './partnership-minimum-tax';
import type { Draft } from '../draft';
import type { SupportedTaxInput } from '../input/types';
import { add, floorAtZero, subtract, ZERO } from '../money';
import type { RateFile } from '../rate-file';
import type { FormId } from '../result';
import type { MinimumTaxCheck } from './minimum-tax';
import { addLines, federalRates, show, worksheet, type LineAmount, type Source, type Worksheet } from './worksheet';

export const part = (draft: Draft, n: number) => worksheet(draft.taxYear, 'T691', 'Part ' + n, draft.lines);
export const line = (draft: Draft, n: number, row: number) => draft.get('T691', String(row), 'Part ' + n);

export function copy(sheet: Worksheet, row: number, label: string, source: LineAmount) {
  const { form, part, line } = source.ref;
  return sheet.money(String(row), label, source.amount, `${part ?? form} line ${line}`, [source]);
}

// A printed subtotal can be zero even when none of its source lines apply.
// Name the entries that would supply those lines.
const blankInputs: Record<number, string[]> = {
  19: ['capitalGains', 'questions.minimumTaxExceptions'],
  43: ['nonCapitalLosses', 'restrictedFarmLosses', 'netCapitalLosses'],
  53: ['nonCapitalLosses', 'restrictedFarmLosses', 't4Slips', 'otherDues', 'childCare'],
  68: ['investmentExpenses'],
  76: ['employmentExpenses', 't4Slips'],
  86: ['t3Slips', 't5Slips', 'dividendsWithoutSlip'],
  9: ['foreignIncome', 't3Slips', 't5Slips', 'questions.minimumTaxExceptions'],
  14: ['politicalContributions', 'questions.investmentTaxCredit', 'questions.labourSponsoredFunds'],
  7: ['questions.minimumTaxExceptions', 'politicalContributions'],
  8: ['questions.splitIncome', 'questions.minimumTaxExceptions', 'politicalContributions'],
};

export function plus(sheet: Worksheet, row: number, label: string, ...rows: (LineAmount | null)[]) {
  const present = rows.filter(r => r !== null);
  return present.length ? addLines(sheet, String(row), label, present)
    : sheet.money(String(row), label, ZERO, 'All lines in this total are blank', blankInputs[row]!.map(input => ({ input })));
}

export function minus(sheet: Worksheet, row: number, label: string, a: LineAmount, b: LineAmount | null, floor = true) {
  const difference = subtract(a.amount, b?.amount ?? ZERO);
  return sheet.money(String(row), label, floor ? floorAtZero(difference) : difference,
    `${show(a.amount)} minus ${b ? show(b.amount) : 'zero (blank)'}${floor ? ', not below zero' : ''}`, b ? [a, b] : [a]);
}

export function minimumAmount(draft: Draft, input: SupportedTaxInput, file: RateFile, check: MinimumTaxCheck, partners: PartnershipAdjustments) {
  const { gain, gains: rentalGains, rentalSources } = partners;
  const s = part(draft, 1);
  const amounts = check.part1;
  const rates = federalRates(file, draft.taxYear);
  const write = (n: number, label: string, working: string, sources: Source[]) =>
    s.money(String(n), label, amounts[n] ?? ZERO, working, sources);
  const get = (n: number) => line(draft, 1, n);
  const optional = (form: FormId, line: string, part?: string) =>
    draft.lines.some(({ ref }) => ref.form === form && ref.line === line && ref.part === part)
      ? draft.get(form, line, part) : null;
  const t1 = (n: string) => optional('T1', n);
  const from = (row: number, label: string, source: LineAmount | null) => source && copy(s, row, label, source);
  const times = (n: number, label: string, source: LineAmount, id: string) => {
    const rate = rates.rate(id);
    return write(n, label, show(source.amount) + ' times ' + rate.rate.text, [source, rate]);
  };
  const start = [draft.get('T1', '23400'), draft.get('T1', '23500'), t1('25700')].filter(x => x !== null);
  write(1, 'Taxable income from line 26000 of your return (or the amount you would have entered on line 26000 if the instructions for lines 23600 and 26000 said "if negative, show in brackets")',
    start.map(x => show(x.amount)).join(' minus ') + ', keeping any loss', start);
  const rent = t1('12600');
  let adjustment = null;
  const rented = input.farmLandSales.filter(s => s.use === 'rental');
  if (rent || rented.length || rentalSources.length || rentalGains.length) {
    const cca = optional('T776', '9936');
    const charges = input.rentalIncome?.minimumTaxCarryingCharges ?? ZERO;
    const five = write(5, 'CCA and carrying charges (2) claimed on rental and leasing property (included on line 12600 of your return)',
      `CCA ${show(cca?.amount ?? ZERO)} plus carrying charges ${show(charges)}`
        + rentalSources.map(x => ' plus T5013 box ' + x.input.slice(-3) + ' ' + show(x.amount)).join(''),
      [...(cca ? [cca] : []), { input: input.rentalIncome ? 'rentalIncome.minimumTaxCarryingCharges' : 'rentalIncome' }, ...rentalSources]);
    const inclusion = rates.rate('capitalGainsInclusionRate');
    const six = write(6, 'Net income from rental and leasing property before CCA and carrying charges (if negative, enter "0") (3)',
      `${show(rent?.amount ?? ZERO)} plus ${show(five.amount)}` + (partners.charges ? ' minus box 212 ' + show(partners.charges) : '')
        + (gain > ZERO ? ` plus ${show(gain)} times ${inclusion.rate.text} for rental gains` : '') + ', not below zero',
      [...(rent ? [rent] : []), five, ...rentalSources.filter(x => x.input.endsWith('.box212')), ...rentalGains, ...(gain > ZERO ? [
        ...((!rented.length && !rentalGains.length) || input.rentalIncome?.cca ? [{ input: 'rentalIncome.cca.classes' }] : []),
        ...rented.flatMap(s => ['use', 'proceeds', 'adjustedCostBase', 'outlaysAndExpenses'].map(k => ({ input: s.path + '.' + k }))),
        inclusion] : [])]);
    adjustment = minus(s, 7, 'Line 5 minus line 6 (if negative, enter "0")', five, six);
  }
  // Notes 4 and 5 require a tax shelter. Both rows stay blank.
  const ten = partners.details.length ? write(10,
    'Carrying charges (2) for acquiring an interest in a partnership of which you are a limited or non-active partner, or which owns a rental or leasing property or a film property (included on line 22100 of your return) (6)',
    partners.working.join(' + '), partners.details) : null;
  const eleven = ten && plus(s, 11, 'Add lines 8 to 10.', ten);
  plus(s, 12, 'Add lines 1, 4, 7, and 11.', get(1), adjustment, eleven);
  copy(s, 13, 'Amount from line 12 of the previous page', get(12));
  const gains = optional('Schedule 3', '19700');
  let extraGain = null;
  if (gains) {
    const fifteen = copy(s, 15, 'Amount from line 19700 of Schedule 3 (if negative, enter "0" on line 23). Do not include a reserve from any year before 1986.', gains);
    const excluded = plus(s, 19, 'Add lines 16 to 18.');
    const twenty = minus(s, 20, 'Line 15 minus line 19 (if negative, show in brackets)', fifteen, excluded, false);
    const taxable = from(21, 'Amount from line 12700 of your return', t1('12700'));
    const difference = write(22, 'Line 20 minus line 21 (if negative, do not show in brackets.)',
      `Absolute difference between ${show(twenty.amount)} and ${show(taxable?.amount ?? ZERO)}`, [twenty, ...(taxable ? [taxable] : [])]);
    extraGain = write(23, 'If line 20 is positive, enter the amount from line 22. If line 20 is negative, enter whichever is less: the amount from line 21 or line 22 (show in brackets).',
      gains.amount < ZERO ? 'Line 15 is negative, so zero' : 'Line 22', [fifteen, twenty, difference]);
  }
  plus(s, 27, 'Add lines 13, 14, 23, and 26.', get(13), extraGain);
  const boxes = (row: number, label: string, pattern: RegExp) => {
    const feeds = draft.fed('24900').filter(b => pattern.test(b.input));
    return feeds.length ? write(row, label, feeds.map(b => show(b.amount)).join(' + '), feeds.map(b => ({ input: b.input }))) : null;
  };
  const options = boxes(28, 'Total of all amounts in boxes 39 and 91 of your T4 slips', /\.box(39|91)$/);
  const deferred = optional('T1212', '65210');
  const benefit = deferred && times(29, 'Amount from line 2 of Form T1212, Statement of Deferred Security Options Benefits (7)', deferred, 'deferredOptionsRate');
  const total = (options || benefit) && plus(s, 30, 'Line 28 plus line 29', options, benefit);
  const first = total && minus(s, 32, 'Line 30 minus line 31 (if negative, enter "0")', total, null);
  plus(s, 33, 'Line 27 plus line 32', get(27), first);
  copy(s, 34, 'Amount from line 33 of the previous page', get(33));
  const second = boxes(35, 'Security options deduction under paragraph 110(1)(d.1) included on line 24900 of your return: total of all amounts in boxes 41 and 92 of your T4 slips', /\.box(41|92)$/);
  const other = second && plus(s, 38, 'Add lines 35 to 37.', second);
  const losses = t1('25200');
  const capital = t1('25300');
  const prior = losses && write(41, 'If you claimed non-capital losses, including restricted farm losses or farm losses, incurred in another year on line 25200 of your 2025 return (9), indicate the difference between those losses and the losses that are deductible for AMT purposes (adjusted to restrict CCA or carrying charges claimed on multiple-unit residential buildings, rental and leasing property, certified feature films or certified productions, as well as the part for resource expenditures and depletion allowances).', 'No adjustment to the confirmed losses on line 25200', [losses,
    ...(['nonCapitalLosses', 'restrictedFarmLosses'] as const).flatMap(key => input[key]?.claimed ? [{ input: key + '.rentalOrResource' }] : [])]);
  const net = capital && write(42, 'If you claimed net capital losses, incurred in another year on line 25300 of your 2025 return, indicate the difference between those losses and the losses that are deductible for AMT purposes. (10)', 'The same net capital losses are deductible for minimum tax', [capital, { input: 'netCapitalLosses.meetsConditions' }]);
  plus(s, 43, 'Line 39 or 40, as applicable, plus line 41 and 42', prior, net);
  plus(s, 44, 'Add lines 34, 38, and 43.', get(34), other, get(43));
  const loss = from(48, 'The amount of non-capital losses of other years, including restricted farm losses or farm losses (from line 25200 of your return)', losses);
  const adjusted = from(49, 'Amount from line 41', prior);
  const rest = loss && minus(s, 50, 'Line 48 minus line 49', loss, adjusted, false);
  const dues = from(51, 'Union, professional, or like dues (line 21200 of your return)', t1('21200'));
  const care = from(52, 'Child care expenses (line 21400 of your return)', t1('21400'));
  plus(s, 53, 'Add lines 47, 50, 51, and 52.', rest, dues, care);
  copy(s, 54, 'Amount from line 53 of the previous page', get(53));
  const deductions = [
    from(55, 'Disability supports deduction from line 21500 of your return', t1('21500')),
    from(56, 'Moving expenses deduction from line 21900 of your return', t1('21900')),
    from(57, 'Deduction for CPP or QPP contributions on self-employment income and other earnings from line 22200 of your return', t1('22200')),
    from(58, 'Deduction for CPP or QPP enhanced contributions on employment income from line 22215 of your return', t1('22215')),
    from(60, 'Clergy residence deduction from line 23100 of your return', t1('23100')),
    from(61, 'Canadian Armed Forces personnel and police deduction from line 24400 of your return', t1('24400')),
    from(62, 'Northern residents deductions from line 25500 of your return', t1('25500')),
  ];
  plus(s, 63, 'Add lines 54 to 62.', get(54), ...deductions);
  function cost(row: number, label: string, kind: keyof PartnershipAdjustments['costs'], own?: 'interestExpenses' | 'carryingCharges') {
    const boxes = partners.costs[kind];
    if (!boxes.length && kind === 'interest') return from(row, label, optional('5000-D1', '2', 'Line 22100 worksheet'));
    if (kind === 'counsel' && !input.t5013Slips.some(s => s.box210)) return from(row, label, optional('5000-D1', '1', 'Line 22100 worksheet'));
    const parts = own && input.investmentExpenses ? [{ input: 'investmentExpenses.' + own, amount: input.investmentExpenses[own] }, ...boxes] : boxes;
    return parts.length ? s.money(String(row), label, add(...parts.map(x => x.amount)), parts.map(x => show(x.amount)).join(' + '),
      [...parts, ...boxes.map(x => ({ input: x.input + 'Type' }))]) : null;
  }
  const interest = cost(64, 'Interest expenses on money borrowed to earn income or to purchase an annuity contract (included on line 22100 of your return)', 'interest', 'interestExpenses');
  const financing = cost(66, 'Financing expenses on money borrowed to earn income from property (included on line 22100 of your return)', 'financing');
  const counsel = cost(67, 'Investment counsel fees (included on line 22100 of your return)', 'counsel', 'carryingCharges');
  plus(s, 68, 'Add lines 64 to 67 (11)', interest, financing, counsel);
  const deduction = t1('22900');
  const expenses = from(69, 'Other employment expenses from line 22900 of your return', deduction);
  const fees = optional('T777', '1');
  const commission = optional('T777', '2') && draft.get('T777', '17');
  const claimed = deduction && commission && write(70, 'Employment expenses claimed and calculated as a commission employee (excluding amounts claimed as a salaried employee)',
    'Deducted commission expenses after the limit, excluding fees on line 71', [deduction, commission, draft.get('T1', '10120'), ...(fees ? [fees] : [])]);
  const legal = deduction && fees && write(71, 'Legal and accounting expenses', 'Fees included in the deduction on line 22900', [fees, deduction]);
  const removed = plus(s, 76, 'Add lines 70 to 75.', claimed, legal);
  const office = write(77, 'Line 69 minus line 76',
    `${expenses ? show(expenses.amount) : 'zero (blank)'} minus ${show(removed.amount)}`, expenses ? [expenses, removed] : [removed]);
  plus(s, 78, 'Add lines 63, 68, and 77.', get(63), get(68), office);
  times(80, 'Line 78 multiply by the percentage from line 79', get(78), 'minimumTaxAddBackRate');
  copy(s, 81, 'Enter the amount from line 44.', get(44));
  plus(s, 82, 'Line 80 plus line 81', get(80), get(81));
  copy(s, 83, 'Amount from line 82 of the previous page', get(82));
  const dividends = t1('12000');
  let nonEligible = null, eligible = null;
  if (dividends) {
    const a = s.money('A', 'Line 12000 of your return', dividends.amount, 'T1 line 12000', [dividends]);
    const b = t1('12010');
    const other = s.money('B', 'Line 12010 of your return', b?.amount ?? ZERO, b ? 'T1 line 12010' : 'All dividends are eligible', [b ?? a]);
    const c = s.money('C', 'Amount A minus Amount B', subtract(a.amount, other.amount), `${show(a.amount)} minus ${show(other.amount)}`, [a, other]);
    nonEligible = times(84, 'Amount B × ' + rates.rate('minimumTaxOtherDividendRate').rate.text, other, 'minimumTaxOtherDividendRate');
    eligible = times(85, 'Amount C × ' + rates.rate('minimumTaxEligibleDividendRate').rate.text, c, 'minimumTaxEligibleDividendRate');
  }
  plus(s, 86, 'Line 84 plus line 85', nonEligible, eligible);
  const claim = t1('25400');
  const exemptionShare = claim && times(87, 'Lifetime capital gains exemption: Enter the amount from line 25400 of your return × ' + rates.rate('minimumTaxCapitalGainsDeductionRate').rate.text,
    claim, 'minimumTaxCapitalGainsDeductionRate');
  plus(s, 88, 'Line 86 plus line 87', get(86), exemptionShare);
  plus(s, 92, 'Line 88 plus line 91', get(88));
  write(93, 'Adjusted taxable income', `${show(get(83).amount)} minus ${show(get(92).amount)}, not below zero`, [get(83), get(92)]);
  const exemption = rates.amount('minimumTaxBasicExemption');
  const basic = s.money('94', 'Basic exemption', exemption.amount, 'Printed basic exemption', [exemption]);
  minus(s, 95, 'Net adjusted taxable income', get(93), basic);
  times(97, 'Gross minimum amount: line 95 multiplied by the percentage from line 96.', get(95), 'minimumTaxRate');
  const credits = times(98, 'Net non-refundable tax credits (line 33800 of your return)', draft.get('T1', '33800'), 'minimumTaxCreditRate');
  const gifts = t1('34900');
  const donations = gifts && times(99, 'Donations and gifts (line 34900 of your return)', gifts, 'minimumTaxDonationRate');
  plus(s, 102, 'Add lines 98 to 101.', credits, donations);
  const minimum = minus(s, 103, 'Minimum amount', get(97), get(102));
  if (minimum.amount !== amounts[103] || get(82).amount !== amounts[82]) throw new Error('T691 Part 1 does not match the minimum tax check.');
  return minimum;
}
