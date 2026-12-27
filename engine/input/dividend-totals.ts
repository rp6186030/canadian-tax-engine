// A representation check, not a tax limit. Keep every intermediate as bigint until the existing
// calculations can safely use whole cents. Do not catch arithmetic or configuration exceptions.
import { dispositionResult } from './sections/capitalGains';
import { farmSales } from '../federal/farm-building';
import { equipmentSales } from '../federal/equipment-sale';
import { rentalPrices } from '../federal/rental-sale';
import { homeSaleRows } from '../federal/home-sale';
import { farmForm } from '../federal/farming';
import { businessForm } from '../federal/self-employment';
import { foreignPayments, treatyDeduction } from '../federal/foreign-pension';
import { pensionAmounts } from '../federal/pensions';
import { partnershipBoxes, type PartnershipBox } from './sections/t5013';
import { rentalTotals } from '../federal/rental';
import { awardAmounts } from '../federal/scholarships';
import { rrspAmounts, spousalForm } from '../federal/spousal-plan';
import { federalRates } from '../federal/worksheet';
import { ZERO } from '../money';
import { applyGrossUp, applyRate, type GrossUpRate, type Rate } from '../rate';
import type { RateFile } from '../rate-file';
import { t4esWithAmounts } from './sections/eiSocialBenefits';
import { businessLossReduction } from './sections/businessInvestmentLoss';
import { planReduction } from './sections/wageLossReplacement';
import { claimsVolunteerCredit } from './sections/volunteer';
import { claimsCwb } from './sections/canadaWorkersBenefit';
import { supportAmount } from './sections/supportPayments';
import { withdrawalFeeds } from './sections/t4fhsa';
import { INTEREST_FIELDS } from './sections/other-interest';
import { hasJointAmounts } from './sections/jointInvestments';
import { INTEREST_BOXES } from './sections/t5';
import type { Problem, SupportedTaxInput } from './types';

type Entry = { readonly field: string; readonly amount: bigint };
const LIMIT = BigInt(Number.MAX_SAFE_INTEGER);
const tooLarge = (field: string): Problem => ({ field,
  message: 'These amounts make a total too large to calculate safely. Check the entries.',
});

function sumProblem(entries: readonly Entry[]): Problem | undefined {
  let total = 0n;
  for (const { field, amount } of entries) {
    total += amount;
    if (total > LIMIT || total < -LIMIT) return tooLarge(field);
  }
  return undefined;
}

// CCB and CGEB never enter line 15000. Only after both 23600 amounts are known
// can we check their sum. A problem here belongs to the benefit estimate alone.
export function benefitIncomeProblem(net: number, partner: number, adjusted: bigint): Problem | undefined {
  return sumProblem([{ field: 'benefits', amount: BigInt(net) }, { field: 'partner.netIncome', amount: BigInt(partner) }])
    ?? sumProblem([{ field: 'benefits', amount: adjusted }]);
}

// Same exact half-cent rule as the calculation, without narrowing the result to safe cents.
function product(amount: bigint, rate: Rate | GrossUpRate): bigint {
  if (rate.grossUp === true) applyGrossUp(ZERO, rate);
  else applyRate(ZERO, rate);
  const value = amount * rate.numerator;
  return value / rate.denominator + (2n * (value % rate.denominator) >= rate.denominator ? 1n : 0n);
}

export function checkDividendTotals(input: SupportedTaxInput, file: RateFile): Problem | undefined {
  if (BigInt(input.rdspRepayment?.amount ?? ZERO) + BigInt(input.t4aOas?.box20 ?? ZERO) > LIMIT) {
    return tooLarge('rdspRepayment.amount');
  }
  // Schedule 5 lines 51090, 51100 and 30425 are bounded credits. The partner’s
  // and dependant’s net incomes only reduce these claims and never enter 15000.
  // Check 32400 and D1 row 4 separately, after each row 3 floor.
  let tuition = 0n;
  let medical = 0n;
  for (const [i, person] of input.otherDependants.entries()) {
    // The adult's income belongs only on their worksheets. Check D1 row 10 here.
    // The shared disability worksheet checks SK row 9 with the supplied provincial rates.
    const transfer = person.care?.transfer;
    if (transfer && BigInt(transfer.line98) + BigInt(federalRates(file, input.taxYear).amount('childDisabilityBase').amount) > LIMIT) {
      return tooLarge(`otherDependants[${i}].care.transfer.line98`);
    }
    tuition += BigInt(person.tuitionTransferred);
    if (tuition > LIMIT) return tooLarge(`otherDependants[${i}].tuitionTransferred`);
    if (person.medicalExpenses > person.line109) medical += BigInt(person.medicalExpenses) - BigInt(person.line109);
    if (medical > LIMIT) return tooLarge(`otherDependants[${i}].medicalExpenses`);
  }
  // Partner amounts never enter 15000. Check each transfer schedule’s row 11 on its own.
  const transfers = input.partnerTransfers;
  if (transfers) {
    // A child’s own income never enters 15000. The partner’s 58210 enters SK(S2) row 6.
    const f = transfers.federal;
    if (BigInt(f.childCaregiver) + BigInt(f.ageAmount) + BigInt(f.pensionIncomeAmount)
      + BigInt(f.disabilityAmount) + BigInt(f.tuitionTransferred) > LIMIT) return tooLarge('partnerTransfers.federal.childCaregiver');
    const sk = transfers.saskatchewan;
    if (BigInt(sk.dependentChildren ?? ZERO) + BigInt(sk.ageAmount) + BigInt(sk.seniorSupplementary)
      + BigInt(sk.pensionIncomeAmount) + BigInt(sk.disabilityAmount) > LIMIT) return tooLarge('partnerTransfers.saskatchewan.dependentChildren');
    for (const region of ['federal', 'saskatchewan'] as const) {
      const parts = transfers[region];
      const total = BigInt(parts.basicPersonalAmount) + BigInt('line96' in parts ? parts.line96 : parts.line31)
        + BigInt(parts.tuitionUsed);
      if (total > LIMIT) return tooLarge(`partnerTransfers.${region}`);
    }
  }
  const income: Entry[] = input.t5Slips.flatMap((slip, index) => ['box11', 'box25'].map(box => ({
    field: `t5Slips[${index}].${box}`, amount: BigInt(slip[box as 'box11' | 'box25'] ?? ZERO),
  })));
  const credits: Entry[] = input.t5Slips.flatMap((slip, index) => ['box12', 'box26'].map(box => ({
    field: `t5Slips[${index}].${box}`, amount: BigInt(slip[box as 'box12' | 'box26'] ?? ZERO),
  })));
  const slips = (...keys: PartnershipBox[]) =>
    partnershipBoxes(input, ...keys).map(x => ({ field: x.input, amount: BigInt(x.amount) }));
  const partnership = { field: 't5013Slips', amount: slips('box104', 'box116').reduce((n, x) => n + x.amount, 0n) };
  const expenses = input.investmentExpenses;
  const slipProblem = sumProblem([partnership]) ?? sumProblem([
    { field: 'investmentExpenses', amount: BigInt(expenses?.carryingCharges ?? 0)
      + BigInt(expenses?.interestExpenses ?? 0) + BigInt(expenses?.otherExpenses ?? 0) }, ...slips('box210')]);
  if (slipProblem && input.t5013Slips.length) return slipProblem;
  income.push(...slips('box130', 'box133'));
  credits.push(...slips('box131', 'box134'));
  const trustIncome: Entry[] = [];
  const trustGains: Entry[] = [];
  const footnotes: Entry[] = [];
  for (const [i, slip] of input.t3Slips.entries()) {
    const entry = (box: 'box21' | 'box25' | 'box26' | 'box32' | 'box39' | 'box50' | 'box51' | 'foreignCapitalGains') =>
      ({ field: `t3Slips[${i}].${box}`, amount: BigInt(slip[box] ?? ZERO) });
    income.push(entry('box32'), entry('box50'));
    credits.push(entry('box39'), entry('box51'));
    trustIncome.push(entry('box26'));
    trustGains.push(entry('box21'));
    if (slip.foreignCapitalGains) {
      // T4013 box 21: the footnote is already taxable. Allow a cent of issuer rounding (#154).
      const rate = federalRates(file, input.taxYear).rate('capitalGainsInclusionRate').rate;
      const note = entry('foreignCapitalGains');
      if (!slip.box21 || slip.foreignCapitalGains > slip.box21 || note.amount > product(BigInt(slip.box21), rate) + 1n) {
        return { field: note.field, message: 'Check the taxable foreign amount in the footnote. It cannot exceed half of T3 box 21, allowing a cent for rounding.' };
      }
      footnotes.push(note);
    }
  }
  if (input.dividendsWithoutSlip !== null) {
    const rates = federalRates(file, input.taxYear);
    for (const [key, grossId, creditId] of [
      ['eligible', 'dividendEligibleGrossUp', 'dividendEligibleCreditRate'],
      ['other', 'dividendOtherGrossUp', 'dividendOtherCreditRate'],
    ] as const) {
      const field = `dividendsWithoutSlip.${key}`;
      const amount = product(BigInt(input.dividendsWithoutSlip[key]), rates.grossUpRate(grossId).grossUpRate);
      if (amount > LIMIT) return tooLarge(field);
      income.push({ field, amount });
      credits.push({ field, amount: product(amount, rates.rate(creditId).rate) });
    }
  }
  const ownProblem = sumProblem(income) ?? sumProblem(credits);
  if (ownProblem !== undefined) return ownProblem;
  const otherEmployment = input.otherEmploymentIncome;
  const tips = otherEmployment === null ? [] : (['tips', 'occasionalEarnings'] as const).flatMap(key =>
    otherEmployment[key] === ZERO ? [] : [{ field: `otherEmploymentIncome.${key}`, amount: BigInt(otherEmployment[key]) }]);
  const rental = input.rentalIncome;
  const fhsa = withdrawalFeeds(input.fhsa?.withdrawals?.slips ?? [], 'fhsa')
    .filter(feed => feed.line !== '43700' && feed.amount > ZERO);
  const shares = spousalForm(input);
  const withdrawals = rrspAmounts(input, shares.rrsp).map(({ input, amount }) => ({ field: input, amount: BigInt(amount) }));
  const allowances = input.t4Slips.flatMap((slip, i) => (['box66', 'box67'] as const).flatMap(box => slip[box]
    ? [{ field: `t4Slips[${i}].${box}`, amount: BigInt(slip[box]) }] : []));
  const priorLoss = input.nonCapitalLosses?.claimed || input.restrictedFarmLosses?.claimed;
  const business = input.selfEmployment || input.farming;
  const { eligible, other, annuities } = pensionAmounts(input, file, shares.rrif);
  const entry = ({ input, amount }: { input: string; amount: number }) => ({ field: input, amount: BigInt(amount) });
  const gross = [...eligible, ...foreignPayments(input)].map(entry);
  const overflow = sumProblem(gross);
  if (overflow) return overflow;
  const credit = [...gross, { field: 'foreignPensions', amount: -BigInt(treatyDeduction(input, file)?.amount ?? ZERO) }, ...annuities.map(entry)];
  const pensions: Entry[] = [
    ...gross,
    { field: 't4aOas.box18', amount: BigInt(input.t4aOas?.box18 ?? ZERO) },
    { field: 't4aP.box20', amount: BigInt(input.t4aP?.box20 ?? ZERO) },
  ];
  const split = input.pensionSplit;
  if (split?.role === 'receiving' && split.splitAmount) {
    pensions.push({ field: 'pensionSplit.splitAmount', amount: BigInt(split.splitAmount) });
    // A loss could hide an oversized T1032 line 34 even when total income fits.
    const problem = sumProblem(credit.concat({
      field: 'pensionSplit.pensionAmountFromSplit', amount: BigInt(split.pensionAmountFromSplit),
    }));
    if (problem) return problem;
  }
  const supplement = input.t4aOas?.box21 ?? ZERO;
  const fund2 = input.agriInvest?.fund2;
  const hasBenefits = !!fund2 || supplement > ZERO || other.length > 0 || pensions.some(entry => entry.amount > 0n);
  const t4es = t4esWithAmounts(input.t4eSlips);
  const cwb = input.canadaWorkersBenefit;
  const spouse = claimsCwb(cwb) && cwb?.partner?.isEligibleSpouse ? cwb.partner : null;
  const foreign = input.foreignIncome.flatMap((item, i) => (['interest', 'dividends'] as const).map(key => ({
    field: `foreignIncome[${i}].${key}`, amount: BigInt(item[key]),
  })));
  input.t5013Slips.forEach((s, i) => s.foreign.forEach((f, j) => {
    if (f.box135) foreign.push({ field: `t5013Slips[${i}].foreign[${j}].box135`, amount: BigInt(f.box135) });
  }));
  input.t3Slips.forEach((slip, i) => {
    if (slip.box25) foreign.push({ field: `t3Slips[${i}].box25`, amount: BigInt(slip.box25) });
  });
  // Sales losses can offset the gains on Schedule 3, but not the foreign footnotes on T2209.
  const foreignProblem = sumProblem([...foreign, ...footnotes, ...input.t5Slips.map((slip, i) => ({
    field: `t5Slips[${i}].box15`, amount: BigInt(slip.box15 ?? ZERO),
  })), ...input.foreignPensions.flatMap((p, i) => p.eligibleTax ? [{
    field: `foreignPensions[${i}].amount`, amount: BigInt(p.amount) - BigInt(p.exemptAmount!),
  }] : [])]);
  if (foreignProblem) return foreignProblem;
  // Shares already occupy the ordinary boxes. Include joint interest and sales
  // even when no dividend or foreign amount triggers the combined check.
  const joint = hasJointAmounts(input);
  const hasT3 = input.t3Slips.some(slip => slip.box21 || slip.box25 || slip.box26 || slip.box32 || slip.box50);
  const hasForeign = foreign.some(entry => entry.amount > 0n) || input.t5Slips.some(slip => slip.box15);
  const received = input.supportPayments?.received;
  const support = received ? supportAmount(received) : ZERO;
  // T2222 adds no income. Travel is already in T4 box 14 or T4A box 028.
  // Check the full total before 25500 can reduce taxable income.
  const northern = input.northernResidents?.qualifies;
  // T929 reuses income. Its costs do not enter line 15000. A rental loss can
  // mask excess wages, tips, taxable awards and positive business income on row 4.
  const supports = input.disabilitySupports;
  const due = input.deferredSecurityOptions?.benefitsNoLongerDeferred;
  // T1223 moves part of box 14 from 10100 to 10400. Check both the original
  // T4 total and the new 10400 subtotal. Combined income still uses box 14 once.
  if (input.clergyResidence?.clergyBox30) {
    const problem = sumProblem([...tips, { field: 'clergyResidence.clergyBox30', amount: BigInt(input.clergyResidence.clergyBox30) }]);
    if (problem) return problem;
  }
  // T691 balances and charges are not new income. Check all income (including
  // Schedule 3) before reconstructing signed taxable income for a carryover.
  const hasLoss = !!rental || partnership.amount < 0n || input.t5013Slips.some(s => (s.box107 ?? 0) < 0 || (s.box110 ?? 0) < 0);
  const checkSlips = !!input.t4psSlips?.length || !!input.negativeT5008 || !!input.capitalGains?.dispositions.some(d => d.superficialLoss) ||
    !!input.t5013Slips.length || !!input.minimumTaxCarryover || input.clergyResidence !== null || input.wageLossReplacement !== null || input.t4Slips.some(s => s.box42 || s.box77 || s.box43 || s.box39 || s.box41 || s.box91 || s.box92);
  const volunteerPay = input.t4Slips.flatMap((s, i) => s.box87 ? [{ field: `t4Slips[${i}].box87`, amount: BigInt(s.box87) }] : []);
  const unused = planReduction(input.wageLossReplacement);
  const loss = input.businessInvestmentLoss;
  if (!joint && !input.farmLandSales.length && !input.homeSales.length && !loss && !volunteerPay.length && !due && !checkSlips && !northern && !supports && !priorLoss && !support && !hasT3 && !hasForeign && !spouse && !business && !hasBenefits && !rental && !fhsa.length && !withdrawals.length && !allowances.length && tips.length === 0 && !income.some(entry => entry.amount > 0n) && !t4es.length && !input.t5007Slips.length && !input.t4aSlips.length) return undefined;

  // Partner net income is never part of this person’s 15000. Check family net income at Schedule 6 row 13 and 45200.
  // Check combined income before any form narrows its totals.
  const wages = input.t4Slips.map((slip, index) => ({ field: `t4Slips[${index}].box14`, amount: BigInt(slip.box14) }));
  if (unused) wages.push({ field: 'wageLossReplacement.unusedContributions', amount: -BigInt(unused) });
  const exempt = !claimsVolunteerCredit(input);
  if (!exempt) wages.push(...volunteerPay);
  if (due) wages.push({ field: 'deferredSecurityOptions.benefitsNoLongerDeferred', amount: BigInt(due) });
  if (due || checkSlips || volunteerPay.length) {
    // Step 4 is separate from income. Neither a loss nor box 14 can offset an oversized total.
    const amounts = input.t4Slips.flatMap((s, i) => (['box43', 'box39', 'box41', 'box91', 'box92'] as const)
      .map(box => ({ field: `t4Slips[${i}].${box}`, amount: BigInt(s[box]) })));
    if (due) amounts.push({ field: 'deferredSecurityOptions.benefitsNoLongerDeferred',
      amount: product(BigInt(due), federalRates(file, input.taxYear).rate('deferredOptionsRate').rate) });
    const problem = sumProblem(wages) ?? sumProblem(amounts);
    if (problem) return problem;
  }
  const rdsp = input.t4aSlips.map((slip, i) => ({ field: `t4aSlips[${i}].box131`, amount: BigInt(slip.box131 ?? ZERO) }));
  const otherIncome: Entry[] = [
    ...wages, ...pensions, ...foreign, ...slips('box128', 'box146'),
    ...input.t5Slips.flatMap((slip, index) => INTEREST_BOXES.map(box => ({ field: `t5Slips[${index}].${box}`, amount: BigInt(slip[box] ?? ZERO) }))),
    ...INTEREST_FIELDS.map(key => ({ field: `otherInterest.${key}`, amount: BigInt(input.otherInterest?.[key] ?? ZERO) })),
  ];
  // Box 37 is already inside 14. The T5007 amounts enter 15000 before they come off at 25000.
  const benefits: Entry[] = [
    { field: 't4aOas.box21', amount: BigInt(supplement > ZERO ? supplement : ZERO) },
    ...t4es.map(({ slip, index }) => ({ field: `t4eSlips[${index}].box14`, amount: BigInt(slip.box14 ?? ZERO) })),
    ...input.t5007Slips.flatMap((slip, i) => (['box10', 'box11'] as const).map(box => ({
      field: `t5007Slips[${i}].${box}`, amount: BigInt(slip[box] ?? ZERO),
    }))),
  ];
  const t4aIncome: Entry[] = input.t4aSlips.flatMap((slip, i) => (['box028', 'box042', 'box130'] as const).map(box => ({
    field: `t4aSlips[${i}].${box}`, amount: BigInt(slip[box] ?? ZERO),
  })));
  t4aIncome.push(...other.map(entry), ...trustIncome);
  if (fund2) t4aIncome.push({ field: 'agriInvest.fund2', amount: BigInt(fund2) });
  // A rental loss can hide overflow in 13000, D1 line 31400 row 8 or Schedule 6 line 5.
  if (hasLoss) {
    const otherProblem = sumProblem([...allowances, ...t4aIncome]) ?? sumProblem(credit);
    if (otherProblem) return otherProblem;
  }
  if (input.t4aSlips.some(slip => slip.box105)) {
    const award = { field: 't4aSlips', amount: BigInt(awardAmounts(input, file).taxable) };
    if (hasLoss && claimsCwb(input.canadaWorkersBenefit)) {
      const problem = sumProblem([...wages, ...tips, award]);
      if (problem) return problem;
    }
    t4aIncome.push(award);
  }
  // Check repayment shortfalls together with taxable withdrawals and other income before adding them.
  const plans = input.rrspRepayments;
  const rrspIncome: Entry[] = [];
  if (plans && (joint || loss || checkSlips || volunteerPay.length || due || supports || support || hasT3 || hasForeign || business || hasBenefits || rental || fhsa.length || withdrawals.length || allowances.length || tips.length || input.t5007Slips.length || input.t4aSlips.length)) {
    const hbp = BigInt(plans.hbpRequired) - BigInt(plans.hbpDesignated);
    const llp = BigInt(plans.llpRequired) - BigInt(plans.llpDesignated);
    rrspIncome.push({ field: 'rrspRepayments', amount: (hbp > 0n ? hbp : 0n) + (llp > 0n ? llp : 0n) });
  }
  // 12599 is informational. Only signed 12600 reaches 15000.
  const combined = [...otherIncome, ...rrspIncome, ...income, ...tips, partnership, ...rdsp];
  if (hasLoss) {
    // A loss must not hide an oversized withdrawal total or benefit subtotal.
    const problem = sumProblem([...rrspIncome, ...withdrawals]) ?? sumProblem(benefits);
    if (problem) return problem;
  }
  // T776 checks the whole gross and each signed share before combining all groups for CCA.
  const rent = rentalTotals(input, file);
  if (rent) combined.push({ field: rental ? 'rentalIncome' : 't5013Slips', amount: BigInt(rent.amount) });
  // A business or rental loss can hide overflow on D1 line 23500 row 3.
  if ((business || hasLoss) && BigInt(input.t4aOas?.box18 ?? ZERO) + BigInt(supplement) > LIMIT) {
    return tooLarge('t4aOas.box21');
  }
  // The guard at 12700 cannot see line 14600 or later entries. Include Schedule 3
  // rows 21–26 for a business, a supplement, pension income added at 13000 or mixed rental cases.
  // Lines 25200 and 25300 leave all of 12700 in 15000. Neither loss balance nor claim is income.
  // A mixed Class 8 contributes machinery through equipmentSales and linked
  // structures through farmSales. The farm form below uses the same adjusted prices.
  const equipment = equipmentSales(input);
  const sales = farmSales(input);
  const rentals = rentalPrices(rental?.cca, file);
  if (rdsp.some(box => box.amount) || joint || rentals.length || input.farmLandSales.length || input.homeSales.length || loss || checkSlips || volunteerPay.length || due || northern || supports || fhsa.length || support || hasT3 || hasForeign || priorLoss || input.netCapitalLosses?.claimed || business || fund2 || supplement > ZERO || other.length || (rental && (allowances.length || input.t4aSlips.length || input.t5007Slips.length))) {
    // Includes the carried cost and both periods of ownership for a home from a partner.
    const property = homeSaleRows(input.homeSales, file, undefined, rentals, equipment, sales.properties).reduce((n, line) => n + BigInt(line.amount), 0n);
    const gains = (input.capitalGains?.dispositions ?? []).reduce((sum, sale) =>
      sum + dispositionResult(sale), property + BigInt(input.negativeT5008?.box21 ?? ZERO));
    const t5 = input.t5Slips.reduce((sum, slip) => sum + BigInt(slip.box18 ?? ZERO), gains);
    const partnerships = slips('box151').reduce((sum, x) => sum + x.amount, t5);
    const with17400 = (input.t4psSlips ?? []).reduce((sum, x) => sum + BigInt(x.box34), partnerships);
    // Only 17800 reduces Schedule 3 gains. Line 21700 enters 23300 after total income.
    const reduction = loss ? businessLossReduction(loss).reduction : ZERO;
    const net = trustGains.reduce((sum, entry) => sum + entry.amount, with17400) - BigInt(reduction);
    if (net > 0n) combined.push({ field: input.farmLandSales.length ? 'farmLandSales' : equipment.parts.length ? equipment.field : rentals.length ? 'rentalIncome.cca.classes' : property ? 'homeSales' : 'capitalGains', amount: product(net, federalRates(file, input.taxYear).rate('capitalGainsInclusionRate').rate) });
  }
  // A rental loss can mask an oversized line even when T1 row 21 fits.
  for (const line of ['12905', '12906']) {
    const amounts = fhsa.filter(feed => feed.line === line).map(entry);
    const problem = hasLoss && sumProblem(amounts);
    if (problem) return problem;
    combined.push(...amounts);
  }
  // Only the taxable part of support is income. It is not earned or working income.
  if (support) combined.push({ field: 'supportPayments.received.total', amount: BigInt(support) });
  // Schedule 6 row 6 counts both working incomes, including taxable awards
  // and business profits. Neither partner income nor a business loss belongs in this person's row 5.
  const working = [...wages, ...tips];
  // T778 line 6 also needs CPP disability and apprenticeship grants. Never add
  // child care costs or the other person's income to line 15000.
  if (supports || claimsCwb(cwb) || input.childCare?.expenses) working.push(...t4aIncome.filter(a => a.field === 't4aSlips'));
  const forCare = input.childCare?.expenses ? [
    { field: 't4aP.box16', amount: BigInt(input.t4aP?.box16 ?? ZERO) },
    ...t4aIncome.filter(a => a.field.endsWith('.box130')), ...(exempt ? volunteerPay : []),
  ] : [];
  const include = exempt && claimsCwb(cwb) && cwb?.includeExemptIncome;
  const partnerWork = spouse ? [{ field: 'canadaWorkersBenefit.partner.workingIncome', amount: BigInt(spouse.workingIncome) }] : [];
  const familyWorking = () => sumProblem([...working, ...forCare])
    ?? sumProblem([...working, ...(include ? volunteerPay : []), ...partnerWork]);
  const farm = input.farming;
  // Reuse each complete calculation, including the vehicle and equipment charts.
  // Farm losses enter the total only to the extent deductible on 14100.
  const statement = farm && 'method' in farm ? farmForm(farm, file, input.businessVehicle, input.businessCca, input.farmCca, sales.prices)
    : input.selfEmployment ? businessForm(input.selfEmployment, file, input.businessVehicle, input.businessCca).result : null;
  if (statement || input.t5013Slips.length) {
    const cpp = input.t4Slips.flatMap((slip, i) => (['box16', 'box16A'] as const).map(box => ({
      field: `t4Slips[${i}].${box}`, amount: BigInt(slip[box]),
    })));
    const problem = sumProblem(cpp);
    if (problem) return problem;
  }
  if (statement) {
    // Preserve row 21 before the signed row 27. T5007 and OAS box 21 enter 14700 after row 28.
    const net = BigInt(statement.amount);
    const self = { field: farm ? 'farming' : 'selfEmployment', amount: net };
    const isT4e = (entry: Entry) => entry.field.startsWith('t4eSlips[');
    const t4e = benefits.filter(isT4e);
    const late = benefits.filter(entry => !isT4e(entry));
    // A rental loss can mask an oversized earned-income test, including Schedule 6 row 5.
    if (net > 0n) working.push(self);
    return sumProblem([partnership, self]) ?? familyWorking() ?? sumProblem(late)
      ?? sumProblem([...combined, ...t4e, ...withdrawals, ...allowances, ...t4aIncome, self, ...late]);
  }
  if (supports || spouse || include || input.childCare?.expenses) {
    const problem = familyWorking();
    if (problem) return problem;
  }
  return sumProblem([...combined, ...benefits, ...withdrawals, ...allowances, ...t4aIncome]);
}
