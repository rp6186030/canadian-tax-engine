// Schedule 6, column 1 only (5000-S6 E (25)), checked 2026-12-23.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf
// T1 asks for 41500 before 45300. Work Schedule 6 once at 41500, then copy its claim at 45300.
import type { Draft } from '../draft';
import { claimsCwb } from '../input/sections/canadaWorkersBenefit';
import type { SupportedTaxInput } from '../input/types';
import { floorAtZero, minCents, subtract, ZERO } from '../money';
import { applyRate } from '../rate';
import type { RateFiles } from '../rate-file';
import { employmentLine, employmentTotal, hasEmployment } from './employment';
import { addLines, federalRates, show, worksheet, type LineAmount, type Source } from './worksheet';

const claimSources = [{ input: 'canadaWorkersBenefit.claimBasic' }, { input: 'canadaWorkersBenefit.claimDisabilitySupplement' }];
const existing = (draft: Draft, line: string): LineAmount | null =>
  draft.lines.some(row => row.ref.form === 'Schedule 6' && row.ref.line === line) ? draft.get('Schedule 6', line) : null;

function steps1To3(input: SupportedTaxInput, rateFiles: RateFiles, draft: Draft): void {
  const entry = input.canadaWorkersBenefit;
  if (entry === null || !claimsCwb(entry)) return;
  const rates = federalRates(rateFiles.federal, draft.taxYear);
  const s6 = worksheet(draft.taxYear, 'Schedule 6', undefined, draft.lines);
  const copy = (line: string, label: string, from: LineAmount) =>
    s6.money(line, label, from.amount, `${from.ref.form}, line ${from.ref.line}`, [from]);
  const base = (line: string, id: string, label = 'Base amount') => {
    const value = rates.amount(id);
    return s6.money(line, label, value.amount, `Printed amount: ${show(value.amount)}`, [value]);
  };
  const difference = (line: string, a: LineAmount, b: LineAmount, label: string) =>
    s6.money(line, label, floorAtZero(subtract(a.amount, b.amount)), `${show(a.amount)} minus ${show(b.amount)}, not below zero`, [a, b]);
  const percentage = (line: string, from: LineAmount, id: string, label: string) => {
    const rate = rates.rate(id);
    return s6.money(line, label, applyRate(from.amount, rate.rate), `${show(from.amount)} times ${rate.rate.text}`, [from, rate]);
  };
  // Row 4 stays blank. Row 3 excludes a loss even though it reduces net income.
  // T4 box 87 also stays blocked: its inclusion on both rows 4 and 8 is an optional choice.
  const employed = hasEmployment(input);
  const pay = employmentLine(employed, draft.find('T1', '10100'), '10100', source => source);
  const employment = [pay, draft.find('T1', '10400')].filter(line => line !== null);
  const l1 = employment.length === 0 ? null :
    addLines(s6, '1', 'Employment income and other employment income from line 10100 and line 10400 of the return', employment);
  const awards = draft.find('T1', '13010');
  const l2 = awards === null ? null : copy('2',
    "Taxable scholarships, fellowships, bursaries, and artists' project grants from line 13010 of the return", awards);
  const business = input.selfEmployment ? draft.get('T1', '27') : null;
  const l3 = business && business.amount > ZERO ? copy('3',
    'Total self-employment income from lines 13500, 13700, 13900, 14100, and 14300 of the return (excluding losses) (2)', business) : null;
  // Schedule 6 page 2 explicitly requires row 5 even when working income is zero.
  const l5 = employmentTotal(employed, s6, '5', 'Working income', [l1, l2, l3]);
  const l6 = addLines(s6, '6', 'Family working income', [l5]);
  // 23400 is signed. Reconstruct 23600 without its floor, as row 7 explicitly requires.
  const before = draft.get('T1', '23400');
  const repayment = draft.get('T1', '23500');
  const l7 = s6.money('7', 'Net income from line 23600 of the return (or the amount you would have entered if the instructions on line 23600 said "if negative, show in brackets")',
    subtract(before.amount, repayment.amount), 'T1 line 23400 minus line 23500, keeping a negative result', [before, repayment]);
  // Rows 8, 9 and 11 are blank: exempt income, UCCB and RDSP income/repayments stay blocked.
  const l10 = addLines(s6, '10', 'Add lines 7 to 9.', [l7]);
  const l12 = s6.money('12', 'Line 10 minus line 11 (if negative, enter "0")', floorAtZero(l10.amount),
    'Line 10, not below zero. Line 11 is blank', [l10]);
  const l13 = addLines(s6, '13', 'Add the amounts from line 12 in columns 1 and 2.', [l12]);
  const l15 = s6.money('15', 'Adjusted family net income', l13.amount, 'Line 13. Line 14 is blank because there is no eligible spouse', [l13]);

  let basic: LineAmount | null = null;
  if (entry.claimBasic && l6.amount > rates.amount('cwbBasicWorkingBase').amount && l15.amount < rates.amount('cwbBasicNetLimit').amount) {
    const l16 = copy('16', 'Family working income from line 6', l6);
    const l17 = base('17', 'cwbBasicWorkingBase');
    const l18 = difference('18', l16, l17, 'Line 16 minus line 17 (if negative, enter "0")');
    const l20 = percentage('20', l18, 'cwbWorkingRate', 'Line 18 multiplied by the percentage from line 19');
    const l21 = base('21', 'cwbBasicMaximum', 'Maximum benefit');
    const l22 = s6.money('22', 'Enter whichever is less: amount from line 20 or line 21.', minCents(l20.amount, l21.amount),
      `Lesser of ${show(l20.amount)} and ${show(l21.amount)}`, [l20, l21]);
    const l23 = copy('23', 'Adjusted family net income from line 15', l15);
    const l24 = base('24', 'cwbBasicReductionBase');
    const l25 = difference('25', l23, l24, 'Line 23 minus line 24 (if negative, enter "0")');
    const l27 = percentage('27', l25, 'cwbReductionRate', 'Line 25 multiplied by the percentage from line 26');
    basic = difference('28', l22, l27, 'Line 22 minus line 27 (if negative, enter "0")');
  }
  if (entry.claimDisabilitySupplement && l5.amount > rates.amount('cwbDisabilityWorkingBase').amount && l15.amount < rates.amount('cwbDisabilityNetLimit').amount) {
    const l29 = copy('29', 'Amount from line 5 in column 1', l5);
    const l30 = base('30', 'cwbDisabilityWorkingBase');
    const l31 = difference('31', l29, l30, 'Line 29 minus line 30 (if negative, enter "0")');
    const l33 = percentage('33', l31, 'cwbWorkingRate', 'Line 31 multiplied by the percentage from line 32');
    const maximum = rates.amount('cwbDisabilityMaximum');
    const l34 = s6.money('34', 'Enter whichever is less: amount from line 33 or $843.', minCents(l33.amount, maximum.amount),
      `Lesser of ${show(l33.amount)} and ${show(maximum.amount)}`, [l33, maximum]);
    const l35 = copy('35', 'Adjusted family net income from line 15', l15);
    const l36 = base('36', 'cwbDisabilityReductionBase');
    const l37 = difference('37', l35, l36, 'Line 35 minus line 36 (if negative, enter "0")');
    const l39 = percentage('39', l37, 'cwbReductionRate', 'Line 37 multiplied by the percentage from line 38');
    const l40 = difference('40', l34, l39, 'Line 34 minus line 39 (if negative, enter "0")');
    const l41 = s6.money('41', 'If you completed Step 2, enter the amount from line 28. If not, enter "0".', basic?.amount ?? ZERO,
      basic === null ? 'Step 2 was not completed, so zero' : 'Schedule 6, line 28', basic === null ? claimSources : [basic]);
    addLines(s6, '42', 'Line 40 plus line 41', [l40, l41]);
  }
}

// A requested part may be zero before Step 2/3: page 2 working-income bases and page 3 income limits.
function claim(draft: Draft, rateFiles: RateFiles): { amount: LineAmount['amount']; working: string; sources: readonly Source[] } {
  const total = existing(draft, '42') ?? existing(draft, '28');
  if (total !== null) return { amount: total.amount, working: `Schedule 6, line ${total.ref.line}`, sources: [total] };
  const rates = federalRates(rateFiles.federal, draft.taxYear);
  return {
    amount: ZERO,
    working: 'No requested part meets the Schedule 6 working-income and adjusted-net-income limits, so zero',
    sources: [draft.get('Schedule 6', '5'), draft.get('Schedule 6', '15'), ...claimSources,
      ...['cwbBasicWorkingBase', 'cwbBasicNetLimit', 'cwbDisabilityWorkingBase', 'cwbDisabilityNetLimit'].map(rates.amount)],
  };
}

export const advancedWorkersBenefit = (input: SupportedTaxInput, rateFiles: RateFiles) => (draft: Draft): LineAmount | null => {
  const entry = input.canadaWorkersBenefit;
  if (entry === null || (!claimsCwb(entry) && entry.advancedBasic === ZERO && entry.advancedDisability === ZERO)) return null;
  steps1To3(input, rateFiles, draft);
  const s6 = worksheet(draft.taxYear, 'Schedule 6', undefined, draft.lines);
  let l49: LineAmount;
  if (entry.advancedBasic === ZERO && entry.advancedDisability === ZERO) {
    l49 = s6.money('49', 'Advanced Canada workers benefit', ZERO, 'No RC210 advance payments, so zero',
      [{ input: 'canadaWorkersBenefit.advancedBasic' }, { input: 'canadaWorkersBenefit.advancedDisability' }]);
  } else {
    const benefit = claimsCwb(entry) ? claim(draft, rateFiles) : {
      amount: ZERO, working: 'Neither part is claimed, so zero', sources: claimSources,
    };
    const l43 = s6.money('43', 'Enter whichever is more: amount from line 28 or line 42. If you are not claiming the basic CWB or the CWB disability supplement, enter "0".',
      benefit.amount, benefit.working, benefit.sources);
    // Partner claims stop at input. Row 43 is then zero, hence so is 49
    // regardless of which partner reports both box 10 totals. Do not invent row 45.
    if (input.partner) {
      l49 = s6.money('49', 'Advanced Canada workers benefit', ZERO,
        'Line 43 is zero. Neither partner’s advances can change the lesser amount', [l43, { input: 'maritalStatus' }]);
    } else {
      const l44 = s6.money('38120', 'Total basic ACWB paid to you (box 10 of your RC210 slip)', entry.advancedBasic,
        'Total from your RC210 box 10', [{ input: 'canadaWorkersBenefit.advancedBasic' }]);
      const l46 = addLines(s6, '46', 'Line 44 plus line 45', [l44]);
      const l47 = s6.money('38122', 'Total ACWB disability supplement paid to you (box 11 of your RC210 slip)', entry.advancedDisability,
        'Total from your RC210 box 11', [{ input: 'canadaWorkersBenefit.advancedDisability' }]);
      const l48 = addLines(s6, '48', 'Line 46 plus line 47', [l46, l47]);
      l49 = s6.money('49', 'Advanced Canada workers benefit', minCents(l43.amount, l48.amount),
        `Lesser of ${show(l43.amount)} and ${show(l48.amount)}`, [l43, l48]);
    }
  }
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('41500', 'Advanced Canada workers benefit (ACWB) (complete Schedule 6)',
    l49.amount, 'Schedule 6, line 49', [l49]);
};

export const workersBenefit = (input: SupportedTaxInput, rateFiles: RateFiles) => (draft: Draft): LineAmount | null => {
  if (!claimsCwb(input.canadaWorkersBenefit)) return null;
  const benefit = claim(draft, rateFiles);
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('45300', 'Canada workers benefit (CWB) (complete Schedule 6)',
    benefit.amount, benefit.working, benefit.sources);
};
