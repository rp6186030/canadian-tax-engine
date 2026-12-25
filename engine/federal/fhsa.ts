// Schedule 15, 5000-S15 E (25), Steps 2–4. Checked 2026-12-25.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s15/5000-s15-25e.pdf
import type { Draft } from '../draft';
import type { SupportedTaxInput } from '../input/types';
import { add, floorAtZero, minCents, subtract, ZERO, type Cents } from '../money';
import type { RateFiles } from '../rate-file';
import { federalRates, show, worksheet, type LineAmount, type Source } from './worksheet';

export const fhsaDeduction = (input: SupportedTaxInput, rateFiles: RateFiles) => (draft: Draft): LineAmount | null => {
  const claim = input.fhsa;
  if (!claim) return null;
  const withdrawals = claim.withdrawals;
  function step4() {
    // 68965 is a tick recorded by sameAddress, never an amount or a stored address.
    const boxes = withdrawals?.slips.flatMap((slip, i) => slip.box20
      ? [{ amount: slip.box20, input: `fhsa.withdrawals.slips[${i}].box20` }] : []) ?? [];
    if (!boxes.length) return;
    worksheet(draft.taxYear, 'Schedule 15', 'Step 4', draft.lines).money('68960',
      'Total amount of qualifying withdrawals made in 2025 (box 20 of your 2025 T4FHSA slips)',
      add(...boxes.map(b => b.amount)), `T4FHSA box 20: ${boxes.map(b => show(b.amount)).join(' + ')}`, boxes);
  }
  // Step 1 box 68930 is a tick, recorded by openedFirstIn2025, not an amount line.
  // Page 1 requires Steps 2–3 only for contributions, unused contributions, or unsupported activity.
  if (!claim.contributions2025 && !claim.statement?.unusedContributions) {
    step4();
    return null;
  }
  const rates = federalRates(rateFiles.federal, draft.taxYear);
  const annual = rates.amount('fhsaAnnualAmount');
  const lifetime = rates.amount('fhsaLifetimeLimit');
  let s = worksheet(draft.taxYear, 'Schedule 15', 'Step 2', draft.lines);
  const noActivity = { input: 'questions.fhsaActivity' };
  const entered = (line: string, label: string, key: keyof NonNullable<typeof claim.statement>) =>
    s.money(line, label, claim.statement?.[key] ?? ZERO,
      claim.statement === null ? 'First FHSA opened in 2025, so no prior-year amount' : 'From your 2025 FHSA participation room statement',
      [{ input: claim.statement === null ? 'fhsa.openedFirstIn2025' : `fhsa.statement.${key}` }]);
  const zero = (line: string, label: string, working: string) => s.money(line, label, ZERO, working, [noActivity]);
  const printedRow: Readonly<Record<string, string>> = { 68935: '1', 68940: '2', 68945: '6', 68950: '18', 68955: '21' };
  const copy = (line: string, label: string, from: LineAmount) => s.money(line, label, from.amount, `${from.ref.part}, line ${printedRow[from.ref.line] ?? from.ref.line}${printedRow[from.ref.line] === undefined ? '' : ` (${from.ref.line})`}`, [from]);
  const sum = (line: string, label: string, a: LineAmount, b: LineAmount) =>
    s.money(line, label, add(a.amount, b.amount), `${show(a.amount)} plus ${show(b.amount)}`, [a, b]);
  const minus = (line: string, label: string, a: LineAmount, b: LineAmount, floor = false) =>
    s.money(line, label, floor ? floorAtZero(subtract(a.amount, b.amount)) : subtract(a.amount, b.amount),
      `${show(a.amount)} minus ${show(b.amount)}${floor ? ', not below zero' : ''}`, [a, b]);
  const lesser = (line: string, label: string, a: LineAmount, b: LineAmount) =>
    s.money(line, label, minCents(a.amount, b.amount), `Lesser of ${show(a.amount)} and ${show(b.amount)}`, [a, b]);

  // Use each printed five-digit code; other lines keep their printed row number.
  const l1 = s.money('68935', 'Total contributions made to your FHSAs in 2025 (box 18 of your 2025 T4FHSA slips)',
    claim.contributions2025, 'Total of your 2025 T4FHSA box 18 contributions', [{ input: 'fhsa.contributions2025' }]);
  const label2 = 'Total contributions made to your FHSAs in 2025 after your first qualifying withdrawal';
  const qualifying = withdrawals && (withdrawals.firstQualifyingIn2024 || withdrawals.slips.some(slip => slip.box20));
  const l2 = !qualifying ? zero('68940', label2, 'No qualifying withdrawal in any year')
    : l1.amount === ZERO ? s.money('68940', label2, ZERO, 'No contributions on line 1', [l1])
      : s.money('68940', label2, withdrawals.contributionsAfterFirstQualifying,
        'From your 2025 contribution records after your first qualifying withdrawal', [{ input: 'fhsa.withdrawals.contributionsAfterFirstQualifying' }]);
  const l3 = minus('3', 'Line 1 minus line 2', l1, l2);
  const l4 = entered('4', 'Variable "B" amount of your annual FHSA limit for 2024 (from your 2025 FHSA participation room statement)', 'variableB2024');
  const l5 = sum('5', 'Line 3 plus line 4', l3, l4);
  const l6 = zero('68945', 'Total designated withdrawals from your FHSAs in 2025 (box 38 of your 2025 T4FHSA slips)', 'No designated withdrawal in any year');
  // Without a qualifying withdrawal before 2025, the difference is known even without the two amounts.
  const l9 = claim.statement?.contributions2024 != null
    ? minus('9', 'Line 7 minus line 8',
      entered('7', 'Total contributions made to your FHSAs in 2024 (from your 2025 FHSA participation room statement)', 'contributions2024'),
      entered('8', 'Contributions to your FHSAs in 2024 before your first qualifying withdrawal (from your 2025 FHSA participation room statement)', 'contributionsBeforeFirstQualifying2024'))
    : qualifying
      ? s.money('9', 'Line 7 minus line 8', ZERO, 'No qualifying withdrawal before 2025, so lines 7 and 8 are equal',
        [{ input: claim.openedFirstIn2025 ? 'fhsa.openedFirstIn2025' : 'fhsa.withdrawals.firstQualifyingIn2024' }])
      : zero('9', 'Line 7 minus line 8', 'No qualifying withdrawal in any year, so all 2024 contributions were before a first qualifying withdrawal and lines 7 and 8 are equal');
  const l10 = copy('10', 'Amount from line 2', l2);
  const l11 = sum('11', 'Line 9 plus line 10', l9, l10);
  const l12 = minus('12', 'Line 6 minus line 11 (if negative, enter "0")', l6, l11, true);
  const l13 = minus('13', 'Line 5 minus line 12 (if negative, enter "0")', l5, l12, true);
  const l14 = s.money('14', 'Line 14', annual.amount, 'Annual amount printed on Schedule 15', [annual]);
  const l15 = entered('15', 'Your FHSA carryforward for 2025 (from your 2025 FHSA participation room statement)', 'carryforward2025');
  const l16 = sum('16', 'Line 14 plus line 15', l14, l15);
  const l17 = zero('17', 'Total transfers from your RRSPs to your FHSAs in 2024 and prior years (from your 2025 FHSA participation room statement)', 'No RRSP-to-FHSA transfer in any year');
  const l18 = zero('68950', 'Total transfers from your RRSPs to your FHSAs in 2025 (boxes 32 and 34 of your 2025 T4FHSA slips)', 'No RRSP-to-FHSA transfer in any year');
  const l19 = sum('19', 'Line 17 plus line 18', l17, l18);
  const l20 = zero('20', 'Total designated transfers from your FHSAs to your RRSPs or RRIFs in 2024 and prior years (from your 2025 FHSA participation room statement)', 'No designated transfer in any year');
  const l21 = zero('68955', 'Total designated transfers from your FHSAs to your RRSPs or RRIFs in 2025 (box 36 of your 2025 T4FHSA slips)', 'No designated transfer in any year');
  const l22 = sum('22', 'Line 20 plus line 21', l20, l21);
  const l23 = minus('23', 'Net RRSP-to-FHSA transfer amount', l19, l22);
  const l24 = copy('24', 'Amount from line 23 of the previous page', l23);
  const l25 = copy('25', 'Amount from line 17 of the previous page', l17);
  const l26 = copy('26', 'Amount from line 20 of the previous page', l20);
  const l27 = minus('27', 'Net RRSP-to-FHSA transfer amount for 2024 and prior years: Line 25 minus line 26', l25, l26);
  const l28 = zero('28', 'Variable "H" amount of your annual FHSA limit for 2024 (from your 2025 FHSA participation room statement)', 'No transfers in any year, so the prior-year transfer adjustment is zero');
  const l29 = minus('29', 'Line 27 minus line 28 (if negative, enter "0")', l27, l28, true);
  // Rows 30–32 need an uncollected prior carryforward, but cannot affect min(0, row 32).
  const l33 = s.money('33', 'Enter whichever is less: amount from line 29 or line 32.', ZERO,
    'Line 29 is zero and line 32 is non-negative, so the lesser is zero', [l29, noActivity]);
  const l34 = zero('34', 'Variable "F" amount of your annual FHSA limit for 2024 (from your 2025 FHSA participation room statement)', 'No transfers in any year, so the cumulative prior-year transfer adjustment is zero');
  const l35 = sum('35', 'Line 33 plus line 34', l33, l34);
  const l36 = minus('36', 'Line 24 minus line 35', l24, l35);
  const l37 = copy('37', 'Amount from line 16 of the previous page', l16);
  const l38 = copy('38', 'Amount from line 36', l36);
  const l39 = minus('39', 'Line 37 minus line 38 (if negative, enter "0")', l37, l38, true);
  const l40 = lesser('40', 'Annual FHSA limit for 2025', l13, l39);
  s = worksheet(draft.taxYear, 'Schedule 15', 'Step 3', draft.lines);
  const l41 = copy('41', 'Annual FHSA limit from line 40', l40);
  const l42 = entered('42', 'Your total annual FHSA limits for 2024 and prior years (from your 2025 FHSA participation room statement)', 'annualLimitsPriorYears');
  const l43 = sum('43', 'Line 41 plus line 42', l41, l42);
  const l44 = entered('44', 'Your total FHSA deductions for 2024 and prior years (from your 2025 FHSA participation room statement)', 'deductionsPriorYears');
  const l45 = minus('45', 'Line 43 minus line 44', l43, l44);
  const l46 = s.money('46', 'Lifetime FHSA limit', lifetime.amount, 'Lifetime limit printed on Schedule 15', [lifetime]);
  const l47 = copy('47', 'Your FHSA deduction from line 44', l44);
  const l48 = minus('48', 'Line 46 minus line 47', l46, l47);
  const l49 = copy('49', 'Net RRSP-to-FHSA transfer amount from line 24', l24);
  const l50 = minus('50', 'Line 48 minus line 49 (if negative, enter "0")', l48, l49, true);
  const l51 = lesser('51', 'Maximum FHSA deduction available for 2025', l45, l50);
  const l52 = entered('52', 'Your unused FHSA contributions available to deduct in future years (from your 2025 FHSA participation room statement)', 'unusedContributions');
  const l53 = copy('53', 'Amount from line 3 of page 2', l3);
  const l54 = sum('54', 'Line 52 plus line 53', l52, l53);
  const l55 = copy('55', 'Amount from line 12 of page 2', l12);
  const l56 = minus('56', 'Line 54 minus line 55', l54, l55);
  const maximum = minCents(l51.amount, l56.amount);
  const chosen: Cents = claim.amountToDeduct ?? maximum;
  const basis: Source[] = [l51, l56];
  if (claim.amountToDeduct !== null) basis.push({ input: 'fhsa.amountToDeduct' });
  const l57 = s.money('57', 'FHSA deduction for 2025', chosen,
    claim.amountToDeduct === null ? 'The lesser of lines 51 and 56' : 'Your chosen deduction, no more than either line 51 or line 56', basis);
  minus('58', 'Your unused FHSA contributions available to deduct in future years', l56, l57);
  step4();
  return worksheet(draft.taxYear, 'T1', undefined, draft.lines).money('20805',
    'FHSA deduction (complete Schedule 15 and attach receipts)', l57.amount, 'Schedule 15 Step 3 line 57', [l57]);
};
