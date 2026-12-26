// 5000-R E (25) page 6 and 5000-D1 E (25) page 9. Checked 2026-12-23.
import type { Draft } from '../draft';
import { EntryError } from '../entry-error';
import { QUESTIONS } from '../input/scope';
import { otherMedical } from './other-dependants';
import { adjustedColumn, partnerLoss, rdsp, rdspCents, unknownPartnerNet } from './rdsp';
import { partnerNet } from './partner';
import { planReduction } from '../input/sections/wageLossReplacement';
import { MEDICAL_REASONS } from '../input/sections/medicalExpenses';
import { reasonAt } from '../input/section';
import type { SupportedTaxInput } from '../input/types';
import { add, floorAtZero, minCents, subtract, ZERO } from '../money';
import { applyRate } from '../rate';
import type { RateFiles } from '../rate-file';
import { employmentLine, hasEmployment } from './employment';
import { addLines, federalRates, show, worksheet, type LineAmount, type Source } from './worksheet';

export const federalMedicalExpenses = (input: SupportedTaxInput, files: RateFiles) => (draft: Draft): LineAmount | null => {
  const expenses = input.medicalExpenses?.expenses ?? ZERO;
  if (!expenses && !input.otherDependants.some(p => p.medicalExpenses)) return null;
  const t = worksheet(draft.taxYear, 'T1', undefined, draft.lines);
  const rates = federalRates(files.federal, draft.taxYear);
  const rate = rates.rate('medicalIncomeRate');
  const maximum = rates.amount('medicalIncomeMaximum');
  const net = draft.get('T1', '23600');
  const l107 = !expenses ? null : t.money('33099', 'Medical expenses for self, spouse or common-law partner and your dependent children under 18 years of age', expenses,
    'Your eligible medical expenses for the selected 12-month period', [{ input: 'medicalExpenses.expenses' }]);
  const l108 = t.money('108', 'Amount from line 23600', applyRate(net.amount, rate.rate), `${show(net.amount)} times ${rate.rate.text}`, [net, rate]);
  const l109 = t.money('109', 'Enter whichever is less: $2,834 or the amount from line 108.', minCents(maximum.amount, l108.amount),
    `Lesser of ${show(maximum.amount)} and ${show(l108.amount)}`, [maximum, l108]);
  const l110 = t.money('110', 'Line 107 minus line 109 (if negative, enter "0")', floorAtZero(subtract(expenses, l109.amount)),
    l107 ? `${show(expenses)} minus ${show(l109.amount)}, not below zero` : 'Line 107 is blank, so the difference cannot exceed zero',
    l107 ? [l107, l109] : [l109, { input: 'medicalExpenses' }]);
  const l111 = otherMedical(input, draft, t, rates);
  if (BigInt(draft.get('T1', '106').amount) + BigInt(l110.amount) + BigInt(l111?.amount ?? ZERO) > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new EntryError(l111 ? 'otherDependants' : 'medicalExpenses.expenses', 'The medical expenses make the credit total too large. Check the amount.');
  }
  return addLines(t, '33200', 'Line 110 plus line 111', l111 ? [l110, l111] : [l110]);
};

function missingPartnerAmounts(input: SupportedTaxInput) {
  return input.partner && (input.questions.partnerMedicalAdjustments || unknownPartnerNet(input));
}

// Apply the same signed rows and per-person floor for eligibility as for the printed worksheet.
function familyNet(input: SupportedTaxInput, draft: Draft) {
  const column = (net: bigint, partner: boolean) => {
    const { income, repaid } = rdsp(input, draft, partner);
    const total = rdspCents(net + BigInt(repaid), partner ? 'partner.rdspRepayment' : 'rdspRepayment.amount');
    return total > income ? subtract(total, income) : ZERO;
  };
  const net = column(BigInt(draft.get('T1', '23400').amount) - BigInt(draft.get('T1', '23500').amount), false);
  if (!input.partner || missingPartnerAmounts(input)) return net;
  const other = column(BigInt(partnerNet(draft).amount), true);
  try { return add(net, other); }
  catch { throw new EntryError('partner.netIncome', 'The combined net income is too large. Check both returns.'); }
}

// 5000-D1 page 9, lines 9–11. Either claim can stand alone.
function supplementClaims(draft: Draft) {
  return ['21500', '33200'].flatMap(id => draft.find('T1', id) ?? []);
}

function claimTotal(claims: LineAmount[]) {
  if (claims.reduce((sum, line) => sum + BigInt(line.amount), 0n) > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new EntryError('disabilitySupports.paid', 'The disability supports deduction and medical expenses are too large together. Check both claims.');
  }
  return add(...claims.map(line => line.amount));
}

function supplementEligibility(input: SupportedTaxInput, files: RateFiles, draft: Draft, claims: LineAmount[]):
  { reason: string; sources: Source[] } | { reason: null; sources: Source[]; working: string; wageLossMayAffect: boolean } {
  const rates = federalRates(files.federal, draft.taxYear);
  const born = files.federal.values['medicalSupplementBornBy'];
  if (born?.kind !== 'date') throw new Error('medicalSupplementBornBy must be a date.');
  const sources: Source[] = [{ input: 'birthYear' }, { input: 'residentOfSaskatchewanAllYear' },
    { rateId: 'medicalSupplementBornBy', jurisdiction: 'federal' }];
  if (input.birthYear > Number(born.date.slice(0, 4))) return { reason: 'You were under 18 at the end of 2025, so no supplement', sources };
  sources.push(...claims);
  if (!claimTotal(claims)) {
    const zero = claims.length === 2 ? 'Lines 21500 and 33200 are' : `Line ${claims[0]!.ref.line} is`;
    return { reason: `${zero} zero, so no supplement`, sources };
  }
  const net = draft.get('T1', '23600');
  const limit = rates.amount('medicalSupplementNetLimit');
  sources.push(net, limit);
  const own = rdsp(input, draft);
  if (own.sources.length) sources.push(draft.get('T1', '23400'), draft.get('T1', '23500'), ...own.sources);
  sources.push(...rdsp(input, draft, true).sources);
  if (input.partner) sources.push(partnerNet(draft), { input: 'questions.partnerMedicalAdjustments' });
  if (familyNet(input, draft) >= limit.amount) return { reason: 'Adjusted family net income is at or above the supplement limit, so no supplement', sources };
  const pay = employmentLine(hasEmployment(input), draft.find('T1', '10100'), '10100', line => line);
  const other = draft.find('T1', '10400');
  const business = (input.selfEmployment || input.farming) ? draft.get('T1', '27') : null;
  const profit = floorAtZero(business?.amount ?? ZERO);
  if (pay === null && other === null && !business) return { reason: 'There are no T4 slips and no supported earned income, so no supplement', sources: [...sources, { input: 't4Slips' }] };
  const deductions = ['20700', '21200', '22900', '23100'].flatMap(line => {
    const value = draft.find('T1', line); return value === null ? [] : [value];
  });
  // 5000-D1 p9 floors employment separately and excludes business losses.
  const deducted = add(...deductions.map(line => line.amount));
  const minimum = rates.amount('medicalSupplementEarnedMinimum');
  // Can we prove eligibility even without any T4 pay?
  const deferred = input.deferredSecurityOptions?.benefitsNoLongerDeferred
    ? draft.get('T1212', '65210') : null;
  const plan = input.wageLossReplacement;
  const excluded = plan ? subtract(plan.payments, planReduction(plan)) : ZERO;
  if (plan) sources.push({ input: 'wageLossReplacement.payments' }, { input: 'wageLossReplacement.unusedContributions' });
  const housing = input.clergyResidence?.clergyBox30 ?? ZERO;
  const withoutSlip = subtract(other?.amount ?? ZERO, housing);
  const t4Pay = add(pay?.amount ?? ZERO, housing);
  const uncertainPay = plan || (deferred && deferred.amount === t4Pay) ? false
    : input.medicalExpenses?.wageLossPlanIncome ?? !!t4Pay;
  const payMayBeExcluded = uncertainPay
    && add(floorAtZero(subtract(add(withoutSlip, deferred?.amount ?? ZERO), deducted)), profit) >= minimum.amount;
  const employment = [payMayBeExcluded ? deferred : pay, other].filter(line => line !== null);
  // Excluding all T4 pay also excludes its box 30 share on line 10400.
  const omit = payMayBeExcluded ? housing : ZERO;
  if (omit) sources.push({ input: 'clergyResidence.clergyBox30' });
  const included = subtract(add(...employment.map(line => line.amount)), payMayBeExcluded ? omit : excluded);
  const earned = add(floorAtZero(subtract(included, deducted)), profit);
  if (business) sources.push(business);
  sources.push(...employment, ...deductions, minimum);
  if (input.medicalExpenses) sources.push({ input: 'medicalExpenses.wageLossPlanIncome' });
  if (earned < minimum.amount) {
    const reason = business
      ? 'Net employment income plus self-employment profits, excluding losses, is below the earned-income minimum, so no supplement'
      : 'Employment income less lines 20700, 21200, 22900 and 23100 is below the earned-income minimum, so no supplement';
    return { reason: excluded ? 'After excluding wage-loss payments, earned income is below the minimum, so no supplement' : reason, sources };
  }
  const note = !input.medicalExpenses && payMayBeExcluded ? 'Even excluding all T4 pay, the earned-income test is met. ' : '';
  return { reason: null, sources, wageLossMayAffect: uncertainPay && pay !== null && !payMayBeExcluded,
    working: `${note}Earned income: ${employment.map(line => show(line.amount)).join(' + ') || show(ZERO)}${omit ? ` minus ${show(omit)} of T4 pay on line 10400` : ''}${excluded ? ` minus ${show(excluded)} of wage-loss payments still in line 10100` : ''} minus ${show(deducted)} for lines 20700, 21200, 22900 and 23100, not below zero${business ? `, plus ${show(profit)} of self-employment profit excluding losses` : ''}, is ${show(earned)}; at least ${show(minimum.amount)}. Age and full-year residence tests met` };
}

// For unknown partner adjustments, test the best possible case (column 2 is zero).
// A yes cannot affect a supplement already ruled out by the other tests.
export function medicalSupplementReasons(input: SupportedTaxInput, files: RateFiles, draft: Draft) {
  const adjustments = missingPartnerAmounts(input);
  const claims = supplementClaims(draft);
  if (!claims.length || (!adjustments && input.medicalExpenses?.wageLossPlanIncome === false)) return [];
  const eligibility = supplementEligibility(input, files, draft, claims);
  if (eligibility.reason !== null || (!adjustments && !eligibility.wageLossMayAffect)) return [];
  const rates = federalRates(files.federal, draft.taxYear);
  const beforeReduction = minCents(applyRate(claimTotal(claims), rates.rate('medicalSupplementRate').rate), rates.amount('medicalSupplementMaximum').amount);
  const excess = floorAtZero(subtract(familyNet(input, draft), rates.amount('medicalSupplementThreshold').amount));
  // If the supplement is already zero, excluding wage-loss income cannot create entitlement.
  if (beforeReduction <= applyRate(excess, rates.rate('medicalSupplementReductionRate').rate)) return [];
  if (!input.medicalExpenses && eligibility.wageLossMayAffect) throw new EntryError('medicalExpenses',
    'Enter 0.00 for your own medical expenses on line 33099, then answer the wage-loss replacement plan question. Your answer can change the refundable medical expense supplement on line 45200.');
  if (unknownPartnerNet(input)) return [partnerLoss];
  if (adjustments) return [reasonAt('questions.partnerMedicalAdjustments', QUESTIONS.partnerMedicalAdjustments)];
  return [reasonAt('medicalExpenses.wageLossPlanIncome', MEDICAL_REASONS.wageLoss)];
}

function partnerColumn(input: SupportedTaxInput, draft: Draft) {
  const s = worksheet(draft.taxYear, '5000-D1', 'Line 45200 worksheet, column 2', draft.lines);
  const net = partnerNet(draft);
  const label = 'Line 3 minus line 4 (if negative, enter "0")';
  const adjustments = { input: 'questions.partnerMedicalAdjustments' };
  const amounts = rdsp(input, draft, true);
  if (!net.amount && amounts.sources.length) return adjustedColumn(s, amounts, net, null, [adjustments], label, false);
  // At zero the exact signed value for rows 1 and 3 is unknown. Do not invent it.
  if (net.amount === ZERO) return s.money('5', label, ZERO,
    'Partner’s line 23600 is zero. With no adjustments, zero or a loss gives zero on line 5', [net, adjustments]);
  const one = s.money('1', 'Net income amount from line 23600 of the return (or the amount you would have entered if the instructions on line 23600 said "if negative, show in brackets")',
    net.amount, 'Partner’s net income from T1 page 1', [net]);
  if (amounts.sources.length) return adjustedColumn(s, amounts, one, null, [adjustments], label);
  const three = addLines(s, '3', 'Line 1 plus line 2', [one]);
  return s.money('5', label, three.amount, 'Line 3, not below zero. Line 4 is blank', [three, adjustments]);
}

export const refundableMedicalSupplement = (input: SupportedTaxInput, files: RateFiles) => (draft: Draft): LineAmount | null => {
  const claims = supplementClaims(draft);
  if (!claims.length) return null;
  const eligibility = supplementEligibility(input, files, draft, claims);
  const t = worksheet(draft.taxYear, 'T1', undefined, draft.lines);
  const label = 'Refundable medical expense supplement (use Federal Worksheet)';
  if (eligibility.reason !== null) return t.money('45200', label, ZERO, eligibility.reason, eligibility.sources);
  // medicalSupplementReasons has already proved that even a zero second
  // column would give no supplement. Do not print unknown adjustment rows.
  if (missingPartnerAmounts(input)) {
    return t.money('45200', label, ZERO, 'Even a zero partner share of adjusted family net income gives no supplement',
      [...eligibility.sources, ...['medicalSupplementRate', 'medicalSupplementMaximum', 'medicalSupplementThreshold', 'medicalSupplementReductionRate']
        .map(rateId => ({ rateId, jurisdiction: 'federal' as const }))]);
  }
  const rates = federalRates(files.federal, draft.taxYear);
  const s = worksheet(draft.taxYear, '5000-D1', 'Line 45200 worksheet', draft.lines);
  const before = draft.get('T1', '23400');
  const repayment = draft.get('T1', '23500');
  const l1 = s.money('1', 'Net income amount from line 23600 of the return (or the amount you would have entered if the instructions on line 23600 said "if negative, show in brackets")',
    subtract(before.amount, repayment.amount), 'T1 line 23400 minus line 23500, keeping a negative result', [before, repayment]);
  const adjustments = rdsp(input, draft);
  const difference = 'Line 3 minus line 4 (if negative, enter "0")';
  let l5: LineAmount;
  if (adjustments.sources.length) {
    l5 = adjustedColumn(s, adjustments, l1, null, [{ input: 'questions.universalChildCareBenefit' }], difference);
  } else {
    const l3 = addLines(s, '3', 'Line 1 plus line 2', [l1]);
    l5 = s.money('5', difference, floorAtZero(l3.amount), 'Line 3, not below zero. Line 4 is blank', [l3]);
  }
  const second = input.partner ? partnerColumn(input, draft) : null;
  const l6 = second ? addLines(s, '6', 'Adjusted family net income', [l5, second])
    : s.money('6', 'Adjusted family net income', l5.amount, 'Line 5, column 1. There is no spouse or common-law partner', [l5, { input: 'maritalStatus' }]);
  const threshold = rates.amount('medicalSupplementThreshold');
  const l7 = s.money('7', 'Income threshold', threshold.amount, `Printed amount: ${show(threshold.amount)}`, [threshold]);
  const l8 = s.money('8', 'Line 6 minus line 7 (if negative, enter "0")', floorAtZero(subtract(l6.amount, l7.amount)), `${show(l6.amount)} minus ${show(l7.amount)}, not below zero`, [l6, l7]);
  const amounts = claims.map(line => s.money(line.ref.line === '21500' ? '9' : '10',
    `Amount from line ${line.ref.line} of your return`, line.amount, `T1 line ${line.ref.line}`, [line]));
  const l11 = addLines(s, '11', 'Line 9 plus line 10', amounts);
  const rate = rates.rate('medicalSupplementRate');
  const l13 = s.money('13', 'Line 11 multiplied by the percentage from line 12', applyRate(l11.amount, rate.rate), `${show(l11.amount)} times ${rate.rate.text}`, [l11, rate]);
  const maximum = rates.amount('medicalSupplementMaximum');
  const l14 = s.money('14', 'Enter whichever is less: amount from line 13 or $1,504', minCents(l13.amount, maximum.amount), `Lesser of ${show(l13.amount)} and ${show(maximum.amount)}`, [l13, maximum]);
  const reduction = rates.rate('medicalSupplementReductionRate');
  const l15 = s.money('15', 'Amount from line 8', applyRate(l8.amount, reduction.rate), `${show(l8.amount)} times ${reduction.rate.text}`, [l8, reduction]);
  const l16 = s.money('16', 'Line 14 minus line 15 (if negative, enter "0") Enter this amount on line 45200 of your return.', floorAtZero(subtract(l14.amount, l15.amount)), `${show(l14.amount)} minus ${show(l15.amount)}, not below zero`, [l14, l15]);
  const working = eligibility.wageLossMayAffect && l16.amount === ZERO
    ? 'The supplement comes to zero even when all of your T4 pay is counted, so wage-loss replacement plan income does not change it.'
    : eligibility.working;
  return t.money('45200', label, l16.amount, `5000-D1, Line 45200 worksheet, line 16. ${working}`, [l16, ...eligibility.sources]);
};
