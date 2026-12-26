// Schedule 6, 5000-S6 E (25), checked 2026-12-24.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf
// T1 asks for 41500 before 45300. Work Schedule 6 once at 41500, then copy its claim at 45300.
import type { Draft } from '../draft';
import { EntryError } from '../entry-error';
import { UnsupportedError } from '../unsupported-error';
import { adjustedColumn, partnerLoss, rdsp, unknownPartnerNet } from './rdsp';
import { partnerNet } from './partner';
import { claimsCwb, type CanadaWorkersBenefitInput } from '../input/sections/canadaWorkersBenefit';
import type { SupportedTaxInput } from '../input/types';
import { floorAtZero, minCents, subtract, ZERO } from '../money';
import { applyRate } from '../rate';
import type { RateFiles } from '../rate-file';
import { employmentLine, employmentTotal, hasEmployment } from './employment';
import { addLines, federalRates, show, worksheet, type LineAmount, type Source } from './worksheet';

const claimSources = [{ input: 'canadaWorkersBenefit.claimBasic' }, { input: 'canadaWorkersBenefit.claimDisabilitySupplement' }];
const existing = (draft: Draft, line: string): LineAmount | null =>
  draft.lines.some(row => row.ref.form === 'Schedule 6' && row.ref.line === line) ? draft.get('Schedule 6', line) : null;

const eligible = { input: 'canadaWorkersBenefit.partner.isEligibleSpouse' };
const dtc = { input: 'canadaWorkersBenefit.partner.hasDisabilityTaxCredit' };
const netLabel = 'Net income from line 23600 of the return (or the amount you would have entered if the instructions on line 23600 said "if negative, show in brackets")';
const adjustedLabel = 'Line 10 minus line 11 (if negative, enter "0")';

function familyRates(entry: CanadaWorkersBenefitInput) {
  const spouse = entry.partner?.isEligibleSpouse ? entry.partner : null;
  const family = spouse !== null || entry.hasEligibleDependant === true;
  return {
    spouse, family,
    basicLimit: family ? 'familyCwbBasicNetLimit' : 'cwbBasicNetLimit',
    supplementLimit: spouse?.hasDisabilityTaxCredit ? 'familyCwbBothNetLimit'
      : family ? 'familyCwbDisabilityNetLimit' : 'cwbDisabilityNetLimit',
  };
}

// Only listed children require a box 38100 answer. Keep older childless ledgers unchanged.
const dependantBox = { ref: { form: 'Schedule 6', line: '38100' } } as const;

function partnerAdjusted(input: SupportedTaxInput, draft: Draft) {
  const column = worksheet(draft.taxYear, 'Schedule 6', 'Column 2', draft.lines);
  const net = partnerNet(draft);
  const adjustments = [{ input: 'questions.cwbPartnerExemptIncome' }, { input: 'questions.partnerMedicalAdjustments' }];
  if (unknownPartnerNet(input)) throw new UnsupportedError(partnerLoss);
  const amounts = rdsp(input, draft, true);
  if (amounts.sources.length) {
    const seven = net.amount ? column.money('7', netLabel, net.amount, 'Partner’s net income from T1 page 1', [net]) : net;
    return adjustedColumn(column, amounts, seven, null, adjustments, adjustedLabel, !!net.amount);
  }
  // With lines 8, 9 and 11 blank, a loss hidden by line 23600 cannot change line 12.
  // Skip the unknown signed lines 7 and 10 in that case.
  if (net.amount === ZERO) return column.money('38110', adjustedLabel, ZERO,
    'Partner’s line 23600 is zero. With no adjustments, zero or a loss gives zero on line 12', [net, ...adjustments]);
  const seven = column.money('7', netLabel, net.amount, 'Partner’s net income from T1 page 1', [net]);
  const ten = addLines(column, '10', 'Add lines 7 to 9.', [seven]);
  return column.money('38110', adjustedLabel, ten.amount, 'Line 10, not below zero. Line 11 is blank', [ten, ...adjustments]);
}

function steps1To3(input: SupportedTaxInput, rateFiles: RateFiles, draft: Draft): void {
  const entry = input.canadaWorkersBenefit;
  if (entry === null || !claimsCwb(entry)) return;
  const rates = federalRates(rateFiles.federal, draft.taxYear);
  const { spouse, family, basicLimit, supplementLimit } = familyRates(entry);
  const s6 = worksheet(draft.taxYear, 'Schedule 6', undefined, draft.lines);
  if (input.dependentChildren.length) {
    s6.count('38100', 'Do you have an eligible dependant?', entry.hasEligibleDependant ? 1 : 2,
      entry.hasEligibleDependant ? 'Yes, box 1' : 'No, box 2', [{ input: 'canadaWorkersBenefit.hasEligibleDependant' }]);
  }
  const copy = (line: string, label: string, from: LineAmount) =>
    s6.money(line, label, from.amount, `${from.ref.form}, line ${from.ref.line}`, [from]);
  const base = (line: string, id: string, label = 'Base amount') => {
    const value = rates.amount(id);
    const dependsOnChild = !spouse && input.dependentChildren.length && ['21', '24', '36'].includes(line);
    return s6.money(line, label, value.amount, `Printed amount: ${show(value.amount)}`, dependsOnChild ? [value, dependantBox] : [value]);
  };
  const difference = (line: string, a: LineAmount, b: LineAmount, label: string) =>
    s6.money(line, label, floorAtZero(subtract(a.amount, b.amount)), `${show(a.amount)} minus ${show(b.amount)}, not below zero`, [a, b]);
  const percentage = (line: string, from: LineAmount, id: string, label: string) => {
    const rate = rates.rate(id);
    return s6.money(line, label, applyRate(from.amount, rate.rate), `${show(from.amount)} times ${rate.rate.text}`,
      line === '39' && spouse ? [from, rate, dtc] : [from, rate]);
  };
  // Row 3 excludes a loss even though it reduces net income.
  // The election on page 2 includes line 10105 on both rows 4 and 8.
  const employed = hasEmployment(input);
  const pay = employmentLine(employed, draft.find('T1', '10100'), '10100', source => source);
  const employment = [pay, draft.find('T1', '10400')].filter(line => line !== null);
  const l1 = employment.length === 0 ? null :
    addLines(s6, '1', 'Employment income and other employment income from line 10100 and line 10400 of the return', employment);
  const awards = draft.find('T1', '13010');
  const l2 = awards === null ? null : copy('2',
    "Taxable scholarships, fellowships, bursaries, and artists' project grants from line 13010 of the return", awards);
  const business = (input.selfEmployment || input.farming) ? draft.get('T1', '27') : null;
  const l3 = business && business.amount > ZERO ? copy('3',
    'Total self-employment income from lines 13500, 13700, 13900, 14100, and 14300 of the return (excluding losses) (2)', business) : null;
  const exempt = input.t4Slips.some(s => s.box87) ? draft.find('T1', '10105') : null;
  const choice = exempt ? s6.count('38105', 'Are you choosing to include tax-exempt income to calculate the CWB? (1)',
    entry.includeExemptIncome ? 1 : 2, entry.includeExemptIncome ? 'Yes, box 1' : 'No, box 2',
    [{ input: 'canadaWorkersBenefit.includeExemptIncome' }]) : null;
  const allowance = (id: string, label: string) => exempt && choice && entry.includeExemptIncome
    ? s6.money(id, label, exempt.amount, 'Line 10105 included by choice on line 38105', [exempt, choice]) : null;
  const l4 = allowance('4', 'Tax-exempt working income earned on a reserve (from line 10000 of Form T90, Income Exempt From Tax under the Indian Act) (1) and the tax-exempt portion of any allowance received as an emergency volunteer (from line 10105 of the return)');
  // Schedule 6 page 2 explicitly requires row 5 even when working income is zero.
  const l5 = employmentTotal(employed, s6, '5', 'Working income', [l1, l2, l3, l4]);
  if (entry.partner && entry.claimBasic && l5.amount === ZERO) throw new UnsupportedError({
    code: 'CWB_NO_WORKING_INCOME', field: 'canadaWorkersBenefit.claimBasic', cra: 'Schedule 6 page 1 and line 5',
    message: 'You need working income of your own to claim the basic Canada workers benefit. The partner with working income should claim if eligible. Leave out your claim to get an estimate.',
  });
  const second = spouse ? worksheet(draft.taxYear, 'Schedule 6', 'Column 2', draft.lines).money('38108',
    'Working income', spouse.workingIncome, 'Partner’s total from lines 1 to 4 in column 2',
    [eligible, { input: 'canadaWorkersBenefit.partner.workingIncome' }]) : null;
  const l6 = addLines(s6, '6', 'Family working income', second ? [l5, second] : [l5]);
  // 23400 is signed. Reconstruct 23600 without its floor, as row 7 explicitly requires.
  const before = draft.get('T1', '23400');
  const repayment = draft.get('T1', '23500');
  const l7 = s6.money('7', netLabel,
    subtract(before.amount, repayment.amount), 'T1 line 23400 minus line 23500, keeping a negative result', [before, repayment]);
  const l8 = allowance('8', 'Total of net exempt income earned on a reserve (line 10026 of Form T90) and the tax-exempt portion of any allowance received as an emergency volunteer (line 10105 of the return)');
  if (l8 && BigInt(l7.amount) + BigInt(l8.amount) > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new EntryError('canadaWorkersBenefit.includeExemptIncome', 'Net income and exempt pay are too large together. Check the amounts.');
  }
  const amounts = rdsp(input, draft);
  let l12: LineAmount;
  if (amounts.sources.length) {
    l12 = adjustedColumn(s6, amounts, l7, l8, [{ input: 'questions.universalChildCareBenefit' }], adjustedLabel);
  } else {
    const l10 = addLines(s6, '10', 'Add lines 7 to 9.', l8 ? [l7, l8] : [l7]);
    l12 = s6.money('12', adjustedLabel, floorAtZero(l10.amount), 'Line 10, not below zero. Line 11 is blank', [l10]);
  }
  const adjusted = spouse ? partnerAdjusted(input, draft) : null;
  if (adjusted && BigInt(l12.amount) + BigInt(adjusted.amount) > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new EntryError('partner.netIncome', 'The combined net income is too large. Check both returns.');
  }
  const l13 = addLines(s6, '13', 'Add the amounts from line 12 in columns 1 and 2.', adjusted ? [l12, adjusted] : [l12]);
  let l15: LineAmount;
  if (second && adjusted) {
    const first = l5.amount < second.amount; // Equality uses column 2.
    const work = first ? l5 : second;
    const net = first ? l12 : adjusted;
    const maximum = rates.amount('familyCwbSecondaryMaximum');
    const l14 = s6.money('14', 'Secondary earner exemption', minCents(work.amount, net.amount, maximum.amount),
      `Use the lower earner’s column (column 2 for a tie), here column ${first ? 1 : 2}. Least of ${show(work.amount)}, ${show(net.amount)} and ${show(maximum.amount)}`,
      [l5, second, net, maximum]);
    l15 = s6.money('15', 'Adjusted family net income', subtract(l13.amount, l14.amount),
      `${show(l13.amount)} minus ${show(l14.amount)}`, [l13, l14]);
  } else {
    l15 = s6.money('15', 'Adjusted family net income', l13.amount,
      'Line 13. Line 14 is blank because there is no eligible spouse', entry.partner ? [l13, eligible] : [l13]);
  }

  let basic: LineAmount | null = null;
  if (entry.claimBasic && l6.amount > rates.amount('cwbBasicWorkingBase').amount && l15.amount < rates.amount(basicLimit).amount) {
    const l16 = copy('16', 'Family working income from line 6', l6);
    const l17 = base('17', 'cwbBasicWorkingBase');
    const l18 = difference('18', l16, l17, 'Line 16 minus line 17 (if negative, enter "0")');
    const l20 = percentage('20', l18, 'cwbWorkingRate', 'Line 18 multiplied by the percentage from line 19');
    const l21 = base('21', family ? 'familyCwbBasicMaximum' : 'cwbBasicMaximum', 'Maximum benefit');
    const l22 = s6.money('22', 'Enter whichever is less: amount from line 20 or line 21.', minCents(l20.amount, l21.amount),
      `Lesser of ${show(l20.amount)} and ${show(l21.amount)}`, [l20, l21]);
    const l23 = copy('23', 'Adjusted family net income from line 15', l15);
    const l24 = base('24', family ? 'familyCwbBasicReductionBase' : 'cwbBasicReductionBase');
    const l25 = difference('25', l23, l24, 'Line 23 minus line 24 (if negative, enter "0")');
    const l27 = percentage('27', l25, 'cwbReductionRate', 'Line 25 multiplied by the percentage from line 26');
    basic = difference('28', l22, l27, 'Line 22 minus line 27 (if negative, enter "0")');
  }
  if (entry.claimDisabilitySupplement && l5.amount > rates.amount('cwbDisabilityWorkingBase').amount && l15.amount < rates.amount(supplementLimit).amount) {
    const l29 = copy('29', 'Amount from line 5 in column 1', l5);
    const l30 = base('30', 'cwbDisabilityWorkingBase');
    const l31 = difference('31', l29, l30, 'Line 29 minus line 30 (if negative, enter "0")');
    const l33 = percentage('33', l31, 'cwbWorkingRate', 'Line 31 multiplied by the percentage from line 32');
    const maximum = rates.amount('cwbDisabilityMaximum');
    const l34 = s6.money('34', 'Enter whichever is less: amount from line 33 or $843.', minCents(l33.amount, maximum.amount),
      `Lesser of ${show(l33.amount)} and ${show(maximum.amount)}`, [l33, maximum]);
    const l35 = copy('35', 'Adjusted family net income from line 15', l15);
    const l36 = base('36', family ? 'familyCwbDisabilityReductionBase' : 'cwbDisabilityReductionBase');
    const l37 = difference('37', l35, l36, 'Line 35 minus line 36 (if negative, enter "0")');
    const l39 = percentage('39', l37, spouse?.hasDisabilityTaxCredit ? 'familyCwbBothReductionRate' : 'cwbReductionRate', 'Line 37 multiplied by the percentage from line 38');
    const l40 = difference('40', l34, l39, 'Line 34 minus line 39 (if negative, enter "0")');
    const l41 = s6.money('41', 'If you completed Step 2, enter the amount from line 28. If not, enter "0".', basic?.amount ?? ZERO,
      basic === null ? 'Step 2 was not completed, so zero' : 'Schedule 6, line 28', basic === null ? claimSources : [basic]);
    addLines(s6, '42', 'Line 40 plus line 41', [l40, l41]);
  }
}

// A requested part may be zero before Step 2/3: page 2 working-income bases and page 3 income limits.
function claim(draft: Draft, rateFiles: RateFiles, input: SupportedTaxInput): { amount: LineAmount['amount']; working: string; sources: readonly Source[] } {
  const total = existing(draft, '42') ?? existing(draft, '28');
  if (total !== null) return { amount: total.amount, working: `Schedule 6, line ${total.ref.line}`, sources: [total] };
  const rates = federalRates(rateFiles.federal, draft.taxYear);
  const { spouse, basicLimit, supplementLimit } = familyRates(input.canadaWorkersBenefit!);
  return {
    amount: ZERO,
    working: 'No requested part meets the Schedule 6 working-income and adjusted-net-income limits, so zero',
    sources: [draft.get('Schedule 6', '5'), draft.get('Schedule 6', '15'), ...claimSources,
      ...(spouse ? [draft.get('Schedule 6', '6'), dtc] : input.dependentChildren.length ? [dependantBox] : []),
      ...['cwbBasicWorkingBase', basicLimit, 'cwbDisabilityWorkingBase', supplementLimit].map(rates.amount)],
  };
}

export const advancedWorkersBenefit = (input: SupportedTaxInput, rateFiles: RateFiles) => (draft: Draft): LineAmount | null => {
  const entry = input.canadaWorkersBenefit;
  if (!entry) return null;
  const noAdvances = entry.advancedBasic === ZERO && entry.advancedDisability === ZERO && !entry.partner?.advancedBasic;
  if (!claimsCwb(entry) && noAdvances) return null;
  steps1To3(input, rateFiles, draft);
  const s6 = worksheet(draft.taxYear, 'Schedule 6', undefined, draft.lines);
  let l49: LineAmount;
  if (noAdvances) {
    l49 = s6.money('49', 'Advanced Canada workers benefit', ZERO, 'No RC210 advance payments, so zero',
      [{ input: 'canadaWorkersBenefit.advancedBasic' }, { input: 'canadaWorkersBenefit.advancedDisability' },
        ...(entry.partner ? [{ input: 'canadaWorkersBenefit.partner.advancedBasic' }] : [])]);
  } else {
    const benefit = claimsCwb(entry) ? claim(draft, rateFiles, input) : {
      amount: ZERO, working: 'Neither part is claimed, so zero', sources: claimSources,
    };
    const l43 = s6.money('43', 'Enter whichever is more: amount from line 28 or line 42. If you are not claiming the basic CWB or the CWB disability supplement, enter "0".',
      benefit.amount, benefit.working, benefit.sources);
    // Without either part, line 49 is zero regardless of which partner reports box 10.
    if (input.partner && !claimsCwb(entry)) {
      l49 = s6.money('49', 'Advanced Canada workers benefit', ZERO,
        'Line 43 is zero. Neither partner’s advances can change the lesser amount', [l43, { input: 'maritalStatus' }]);
    } else {
      let l46: LineAmount;
      if (entry.partner && !entry.claimBasic) {
        // The neither-claims-basic case with box 10 stops at the scope question.
        l46 = s6.money('46', 'Line 44 plus line 45', ZERO,
          'Supplement only. Any box 10 amounts are reported by your partner',
          [...claimSources, { input: 'questions.cwbBox10Choice' }, { input: 'maritalStatus' }]);
      } else {
        const l44 = s6.money('38120', 'Total basic ACWB paid to you (box 10 of your RC210 slip)', entry.advancedBasic,
          'Total from your RC210 box 10', [{ input: 'canadaWorkersBenefit.advancedBasic' }]);
        const l45 = entry.partner ? s6.money('38121', 'Total basic ACWB paid to your spouse or common-law partner (box 10 of their RC210 slip)',
          entry.partner.advancedBasic, 'Total from your partner’s RC210 box 10',
          [{ input: 'canadaWorkersBenefit.partner.advancedBasic' }, { input: 'canadaWorkersBenefit.claimBasic' }]) : null;
        l46 = addLines(s6, '46', 'Line 44 plus line 45', l45 ? [l44, l45] : [l44]);
      }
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
  const benefit = claim(draft, rateFiles, input);
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('45300', 'Canada workers benefit (CWB) (complete Schedule 6)',
    benefit.amount, benefit.working, benefit.sources);
};
