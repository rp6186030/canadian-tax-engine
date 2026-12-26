// Form T691 E (25), Part 1, Parts 2 to 5: is minimum tax owed? Checked 2026-12-22.
// https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf
// See minimum-tax-return.ts for the printed rows, Parts 6–8 and transfers to T1 and SK428.
import { partnershipAdjustments } from './partnership-minimum-tax';
import type { Draft } from '../draft';
import { EntryError } from '../entry-error';
import { add, floorAtZero, maxCents, minCents, subtract, ZERO, type Cents } from '../money';
import { applyRate } from '../rate';
import type { RateFile } from '../rate-file';
import { federalRates } from './worksheet';

// Every T1 line that changes the check. 'used' lines are read below. A 'stops' line has a row that is
// not built: the item that adds the line must build the row here and change it to 'used'.
export const T691_T1_LINES = {
  // #237: 12500 and RDSP repayments on 23200 enter signed row 1 through 23400.
  // Neither is a film or resource deduction. Withholding on 43700 comes after tax.
  // #184: 21500 enters row 55 and changes signed income at row 1, credits at
  // rows 98–99 and ordinary tax in Part 2. The 45200 supplement stays outside T691.
  // #171: CCB, CDB and CGEB only read completed returns. No T691 row changes.
  // Support: 12800 and 22000 reach row 1 through 23400 and benefit repayments.
  // 12799 and 21999 are information only. No 22000 add-back on page 4.
  // T3 (#154): 12100 and 13000 via row 1, 19700 and 12700 via rows 15–23,
  // 12000/12010 on rows 84–85, 40425 in Part 2, 40500 in Parts 3–5.
  // T3 foreign income and box 34 also reach Part 4 rows 2, 3 and 7.
  // #148: 51090 and 51100 change 30300 or 30400. Those and 30425 reach Part 1
  // row 98 via 33800 and Part 2 row 2 via 35000 (including 34990). No SK428 adjustment.
  // Adult dependants (#144): 30450 and 31800 reach Part 1 row 98 through 33800 and
  // Part 2 row 2 through 35000 including 34990. No separate row for 51120 or SK428.
  // Other dependants (#142): 32400 and 33199 via 33200 reach Part 1 row 98 through
  // 33800 and Part 2 row 2 through 35000 (including any 34990). No SK428 or 45200 adjustment.
  // Child disability (#139): 30499 → 30500, 31800 and Schedule 2 35300 → 32600
  // reach 33800 and 35000, not separate rows. T778 67960 changes 21400 (row 52)
  // and taxable income. SK428 58480 has no federal effect. See docs/child-disability-2025.md.
  // Children (#129): 30400 reaches Part 1 row 98 through 33800 and Part 2 row 2
  // through 35000 (including 34990). SK428 and SK(S2) do not enter T691.
  // T1032 (#126): 11600 and 21000 flow into Part 1 row 1 via 23400, 23500
  // and 25700. No separate add-back. Updated 31400 reaches 33800 and 35000,
  // donations reach 34900, and ordinary tax reaches 40400. See docs/pension-split-2025.md.
  // Schedule 2 (#122): 32600 reaches Part 1 row 98 via 33800 and Part 2 row 2
  // via 35000 (including any 34990 top-up). SK428 line 58640 does not enter T691.
  // Partner (#113): 30300 enters Part 1 row 98 via 33800 and Part 2 row 2
  // via 35000 (including any top-up). Neither 58120 nor 45200 is used.
  // T2125 #166: Chart C through 9281 and vehicle CCA through 9936 reduce
  // earned income. Neither is leasing income on 12600 or a prior loss at row 41.
  // See docs/vehicle-cca-lease-2025.md.
  // T2125 #159: 9936 reduces profit through 9368 and 9946. Equipment CCA does
  // not enter rows 2–4 (certified film) or 5–7 (line 12600). See docs/business-cca-2025.md.
  // T2125 (#104, #136): 9281 reduces profit. Chart B interest is not a 22100
  // property expense. 13500/13700/13900 enter row 1 via taxable income. 22200/22215
  // enter rows 57/58. 30800/31000 feed 33800 and 35000. See docs/self-employment-2025.md.
  // T2205 (#234): only each person's share enters the same pension and RRSP
  // lines below. No separate add-back. Donations affect row 99 via 34900.
  // Pensions (#107): 11500, 12900 and 13000 reach row 1 through taxable income.
  // 31400 reaches row 98 via 33800 and Part 2 row 2 via 35000. Neither withholding
  // nor SK428 58360 enters T691. See docs/pensions-2025.md.
  // Tips (#87): T691 E (25) names neither 10400 nor 31260. Income reaches Part 1
  // row 1 via 23400/23600/26000. Changed tax and federal credits reach Part 1 row 98
  // and Part 2 rows 1-2 via 33800, 40400 and 35000. See docs/tips-2025.md.
  // FHSA #183: T691 E (25) names none of 12905, 12906, 20805, 43700 or Schedule 15.
  // Withholding and Step 4 do not enter T691. Income less the deduction reaches
  // Part 1 row 1 through 23400/23600/26000, all used below; it is not added back.
  // Changed income-based credits reach row 98 / Part 2 row 2 through 33800/35000.
  // Regular tax reaches Part 2 row 1 through 40400. See docs/fhsa-withdrawals-2025.md.
  // T4RSP withdrawals, retiring allowances and T4A 028 follow the same 12900/13000
  // paths below. Part E lines 24700 and 26300 are information only. See docs/rrsp-income-2025.md.
  // HBP/LLP: T1 12900 and 20800 / Schedule 7 are not separately named in T691 E (25).
  // Their net effect reaches Part 1 row 1 through 23400/23600/26000, already used.
  // Income-sensitive credits reach row 98 via 33800 and Part 2 via 35000/40400.
  // No new stops row is needed. See docs/hbp-llp-2025.md (checked 2026-12-23).
  // CWB: neither 41500 nor 45300 is named in T691 E (25), pages 1–10 (checked 2026-12-23).
  // Neither changes a T691 row. In particular, Part 3 stops before T1 adds 41500;
  // 45300 is a refundable credit, not part of the non-refundable credits in row 98.
  // MHRTC (45355) is a Step 6 refundable credit. T691 E (25) names neither it nor
  // Schedule 12 / 45354, and uses none of its changed totals (48200, 48400, 48500).
  // No T691 row or used/stops entry is appropriate; see docs/multigenerational-2025.md.
  // T4E/T5007: 11900 and 14400/14500 via 14700 reach 23400. Row 1 already deducts
  // 23500 and 25000 (via 25700). 11905 is information only. 42200 and 43700 follow tax.
  // T691 E (25) names none separately. See docs/ei-social-benefits-2025.md.
  // T4A: 13000 and 13010 reach row 1 through taxable income, rows 98/99 and Part 2
  // through ordinary tax and credits. Neither 43700 nor Schedule 6 enters T691.
  // Part 1. Row 1 is line 26000 without "if negative, enter 0", so it starts from line 23400.
  '23400': 'used', '23500': 'used', '25700': 'used', '23600': 'used', '26000': 'used', // row 1
  // #257: Farm building gains join land on 19700 and 12700, never row 6.
  // Farm adjustments reach 14100 and CPP. Only the 25400 claim enters row 87.
  // #241: Equipment enters 19700 and 12700 (rows 15 and 21), never rental row 6.
  // Recapture and terminal losses change signed row 1 and CPP rows 57–58.
  // #231: 9947 less 9948 changes 12600. Note 3 adds net taxable rental gains
  // on row 6. Schedule 3 line 13800 also feeds 19700 and 12700 at rows 15 and 21.
  // T776 #225: the owner's share after 9945 and 9936 enters rows 5–7 via 12600.
  // The loss bound covers interest in 9945 too. No gross 12599 or partnership row 8.
  '12600': 'used',
  '12200': 'used', // T5013 enters row 1. Only tax shelters would enter rows 8 and 9.
  // #211: T1163 uses the same 14100. Fund 2 on 13000 enters signed row 1.
  // Neither T1175 nor 14099 is added back. See docs/agri-programs-2025.md.
  // #204: use the deductible loss on 14100. T1A Part 4 P is for other years only.
  // #197: T2042 9600, 9790 and 9936 affect 14100. Farm machinery is neither
  // rental property (rows 5–7) nor a prior loss (row 41). See docs/farm-cca-2025.md.
  // T2042 (sole owner only). 14100 enters signed row 1 through 23400. Row 8
  // note 4 only adds back partnership tax shelter losses. See docs/farming-2025.md.
  '14100': 'used',
  '22100': 'used', // T5013 boxes 212 and 215 go to 5 and 10. Box 211 goes to 64, 66 or 67.
  // OAS and CPP enter row 1 via 23400, 23500 and 25700. The age credit reaches
  // row 98 via 33800. OAS recovery is neither film nor resource costs. See docs/seniors-2025.md.
  '23200': 'used', // Part 1 row 2 and Part 9 row 1: exclude only OAS recovery and RDSP income repayment
  '22400': 'stops', // Part 9, row 14
  '25600': 'used', // Treaty pensions reduce row 1 via 25700. Row 17 is only for exempt capital gains.
  // #224, #230: 13800 and 15800 enter 19700 before rows 15 and 21. No separate
  // add-back for the principal residence exemption. See docs/home-sale-2025.md.
  // T1436 row 17 reduces 19700 and 12700 before rows 15 and 21. T1 21699 is
  // information only. Line 21700 enters signed row 1 via 23400, with no add-back.
  '12700': 'used', // row 21, paired with Schedule 3 line 19700 on row 15
  '24900': 'used', // rows 28–38. T1212 also enters 10100, hence row 1, credits and Part 2.
  '25100': 'stops', // rows 39–40 and 45–47
  '25200': 'used', // rows 41 and 48–50, signed row 1 via 25700. See docs/non-capital-losses-2025.md.
  '25300': 'used', // row 42 and signed row 1 via 25700. See docs/other-year-losses-2025.md.
  // 21200 includes receipts outside T4 box 44 (#80), with the same row 51 add-back.
  // Changed income and medical credits also flow through the existing used rows; see docs/other-dues-2025.md.
  // T778 line 9, 14 or 25 (#132, #215) enters row 52 in full, then row 80 adds back half the combined
  // deductions. Its net income, repayment and credit effects also reach rows 1, 98–99 and Part 2.
  '21200': 'used', '21400': 'used', // rows 51 and 52
  '21500': 'used', '21900': 'used', '22200': 'used', '22215': 'used', '22300': 'used', // rows 55 to 59
  '23100': 'used', '24400': 'used', '25500': 'used', // rows 60 to 62
  // #200: 10120 limits the deduction on 22900. Neither 10105 nor 10130 enters
  // separately. Changes to 10100 affect row 1, credits and ordinary tax.
  '22900': 'used', // rows 69–71. See docs/t4-amounts-2025.md for the box 77 bound.
  '12000': 'used', '12010': 'used', // rows 84 and 85
  '25400': 'used', '25395': 'stops', // rows 87 to 91
  // Medical: 33099/33200 change row 98 through 33800 and Part 2 row 2 through
  // 35000 (both already used). Neither 45200 nor SK428 medical lines changes T691.
  // No new stops row is needed; see docs/medical-2025.md.
  // Tuition (32300) and student loan interest (31900) reach row 98 through 33800,
  // and Part 2 row 2 through 35000. Training credit (45350) and SK428 claims do not change T691.
  '33800': 'used', '34900': 'used', // rows 98 and 99; Schedule 9 line 23 is written on T1 34900
  '133': 'stops', // row 100 and Part 3 row 8
  // Parts 2 and 3
  '40400': 'used', '35000': 'used', // Part 2 rows 1 and 2; 35000 includes donations and the 34990 top-up
  '40425': 'used', // Part 2 row 3
  '40427': 'used', // Part 2 row 6, Part 8
  '127': 'stops', // Part 3 row 4 and Part 5 row 5, federal surtax
  '131': 'stops', // Part 3 row 5, investment tax credit recapture
  // Foreign interest and dividends on 12100 enter row 1 through 23400. No gross-up.
  '40500': 'used', // Part 3 row 7, Part 4 row 11 and Part 5 row 2
  '41000': 'used', '41200': 'used', '41400': 'used', // Part 3 rows 11 to 13
} as const;

// These references are used after Part 5.
export const T691_OTHER_LINES = {
  '41600': 'Total credits in Part 7 row 6 and Part 8 row 7',
  '41700': 'Where Part 6 puts the minimum tax',
  '42900': 'Part 6 footnote, the Quebec and Yukon abatements',
  '137': 'Row 100 for Quebec residents, who are not covered',
} as const;

type T1Lines = typeof T691_T1_LINES;
type UsedLine = { [Line in keyof T1Lines]: T1Lines[Line] extends 'used' ? Line : never }[keyof T1Lines];
type Rows = Readonly<Record<number, Cents>>;
export type MinimumTaxCheck = {
  readonly owed: boolean; // Part 5 line 11 is positive
  readonly part1: Rows; // rows that are not listed are zero
  readonly part2: Rows;
  readonly part3: Rows;
  readonly part4: Rows;
  readonly part5: Rows;
};

// Run after the federal tax lines are written.
export function checkMinimumTax(draft: Draft, rateFile: RateFile, hasEmployment = true, taxedForeignIncome = ZERO, nonTaxableForeignGains = ZERO,
  priorLossAdjustment: 'none' | 'full' | Cents = 'none', rentalCapitalGain = ZERO, carryingCharges?: Cents | null,
  partners = partnershipAdjustments()): MinimumTaxCheck {
  const rates = federalRates(rateFile, draft.taxYear);
  // Read from what is written, because no form asks for some of these lines, such as 34900.
  const written = (line: string) => draft.lines.find(({ ref }) => ref.form === 'T1' && ref.part === undefined && ref.line === line);
  const stops = Object.entries(T691_T1_LINES).filter(([line, use]) => use === 'stops' && written(line) !== undefined);
  const recovery = written('23200');
  if (recovery) {
    const feeds = draft.fed('23200');
    const allowed = new Set(['t4aOas.box20', 'rdspRepayment.amount']);
    if (!feeds.length || feeds.length !== recovery.basis.length || recovery.basis.some((source, i) =>
      source.kind !== 'input' || !allowed.delete(source.name) || feeds[i]?.input !== source.name)
      || add(...feeds.map(feed => feed.amount)) !== draft.get('T1', '23200').amount) {
      throw new Error('Form T691: the minimum tax check does not yet handle T1 line 23200 outside T4A(OAS) box 20 and RDSP income repayments.');
    }
  }
  if (stops.length > 0) {
    throw new Error(`Form T691: the minimum tax check does not yet handle T1 line ${stops.map(([line]) => line).join(', ')}.`);
  }
  const amount = (line: UsedLine): Cents => (written(line) === undefined ? ZERO : draft.get('T1', line).amount);
  const must = (line: UsedLine): Cents => draft.get('T1', line).amount;
  // Issue 67: blank employment lines are valid only with an empty T4 list. Missing rows
  // on a return with a T4 remain calculation errors, including rows reaching T691 via 33800.
  if (hasEmployment) {
    for (const line of ['10100', '22215', '30800', '31200', '31260']) draft.get('T1', line);
  }

  // --- Part 1 ---
  // Row 48 includes both ordinary and restricted farm losses. Only unconfirmed
  // sources can require an adjustment to row 41 (note 9).
  const row48 = amount('25200');
  const claimField = () => written('25200')?.basis.some(b => b.kind === 'input' && b.name === 'restrictedFarmLosses.claimed')
    ? 'restrictedFarmLosses.claimed' : 'nonCapitalLosses.claimed';
  // T2222 line 19 enters signed row 1 through 25700, and row 62 in full before row 80.
  const row62 = amount('25500');
  const row61 = amount('24400');
  const row60 = amount('23100'); // T1223 also reduces signed row 1 through 23400.
  const options = amount('24900');
  const limit = BigInt(Number.MAX_SAFE_INTEGER);
  const deferred = draft.lines.some(({ ref }) => ref.form === 'T1212') ? draft.get('T1212', '65210').amount : ZERO;
  const tooLarge = () => new EntryError(row62 ? 'northernResidents' : row48 ? claimField()
    : deferred ? 'deferredSecurityOptions.benefitsNoLongerDeferred' : 't4Slips',
    'The claim and other amounts make the minimum tax calculation too large. Check the entries.');
  if (BigInt(must('23400')) - BigInt(must('23500')) - BigInt(amount('25700')) < -limit) throw tooLarge();
  const row1 = subtract(subtract(must('23400'), must('23500')), amount('25700'));
  // T691 E (25) p1 notes 2–3. For signed rent N after line 9936, and C
  // equal to rental CCA plus qualifying carrying charges and G equal to net taxable rental gains,
  // row 7 = min(C, max(0, -N - G)). T4036 also lists interest under 9270 (phone
  // equipment, vacant land). Neither 8710 nor the combined personal share
  // identifies C. Use the whole loss as the upper bound (#99). Rows 5/6
  // without an exact entry are a bound only. Do not print them. Routine bank account fees and
  // personal use can only reduce the true adjustment. Nothing downstream
  // decreases with row 7, and regular tax is independent of it.
  const rental = amount('12600');
  // CCA can never make N negative. With a claim, rows 5 and 6 both include
  // 9936 and row 7 stays zero. With a loss, the full loss bound still applies.
  const cca = draft.lines.some(({ ref }) => ref.form === 'T776' && ref.line === '9936')
    ? draft.get('T776', '9936').amount : ZERO;
  const charges = carryingCharges ?? floorAtZero(subtract(ZERO, rental));
  if (BigInt(cca) + BigInt(charges) + BigInt(partners.cca) + BigInt(partners.charges) > limit) throw new EntryError('rentalIncome.minimumTaxCarryingCharges',
    'The carrying charges and rental depreciation are too large together. Check both amounts.');
  const row5 = add(cca, charges, partners.cca, partners.charges);
  // Box 212 was deducted on 22100, outside net rent. Do not add it back to 12600.
  const before = subtract(row5, partners.charges);
  const taxableRentalGain = rentalCapitalGain > ZERO ? applyRate(rentalCapitalGain, rates.rate('capitalGainsInclusionRate').rate) : ZERO;
  if (BigInt(rental) + BigInt(before) + BigInt(taxableRentalGain) > limit) {
    throw new EntryError('rentalIncome', 'Rental income and gains make the minimum tax total too large. Check your entries.');
  }
  const row6 = partners.unknownGain ? ZERO : floorAtZero(add(rental, before, taxableRentalGain));
  const row7 = floorAtZero(subtract(row5, row6));
  if (BigInt(row1) + BigInt(row7) > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new EntryError('rentalIncome', 'The rental loss and other income make the minimum tax total too large. Check the entries.');
  }
  // Note 4 names 14100 only for losses from tax shelter partnerships.
  // Covered T5013 slips and sole farms have no tax shelter costs.
  const farming = written('14100');
  const shelter = partners.details.length ? { 10: partners.excess, 11: partners.excess } : farming ? { 8: ZERO, 11: ZERO } : undefined;
  if (BigInt(row1) + BigInt(row7) + BigInt(partners.excess) > limit) throw new EntryError('t5013Slips',
    'Partnership charges and income make line 12 of Form T691 too large. Check the amounts.');
  const row12 = add(row1, row7, partners.excess); // row 4 blank
  // T691 E (25), page 2, checked 2026-12-23. Foreclosures, treaty-exempt gains and
  // graduated rate estates are refused, so rows 16–19 are zero and row 20 equals row 15.
  const row21 = amount('12700');
  const hasSchedule = draft.lines.some(({ ref }) => ref.form === 'Schedule 3');
  const row15 = hasSchedule || row21 !== ZERO ? draft.get('Schedule 3', '19700').amount : ZERO;
  const row20 = row15;
  const difference = subtract(row20, row21);
  const row22 = difference < ZERO ? subtract(ZERO, difference) : difference; // no brackets
  // Row 15 explicitly sends a loss to zero on row 23. With row 19 zero there
  // is no other way for row 20 to be negative. Never round the other half again.
  const row23 = row15 < ZERO ? ZERO : row22;
  if (BigInt(row12) + BigInt(row23) > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new EntryError('input', 'Capital gains and other income make the minimum tax total too large. Check the entries.');
  }
  const row27 = add(row12, row23); // rows 14 and 26 are blank
  // T691 E (25), pp. 2–3, note 7. Gifts, prospectors and profit-sharing plans
  // are excluded. The two categories of option deductions are added back in full.
  const boxes = draft.fed('24900');
  const row28 = add(...boxes.filter(b => /\.box(39|91)$/.test(b.input)).map(b => b.amount));
  const row29 = deferred ? applyRate(deferred, rates.rate('deferredOptionsRate').rate) : ZERO;
  const row30 = add(row28, row29);
  const row32 = row30; // row 31 blank
  const row35 = add(...boxes.filter(b => /\.box(41|92)$/.test(b.input)).map(b => b.amount));
  const row38 = row35; // rows 36–37 blank
  if (add(row32, row38) !== options) throw new Error('Form T691: T1 line 24900 must match T4 deductions and Form T1212.');
  if (BigInt(row27) + BigInt(options) > limit) throw tooLarge();
  const row33 = add(row27, row32);
  const row34 = row33;
  // T691 (25) p3 note 10. Only ordinary same-rate losses, no mortgage foreclosures
  // or conditional sale repossessions. The entire claim is deductible for AMT.
  // Note 9 and the half add-back through rows 45–53 do not apply to 25300.
  // T691 E (25) page 3 note 9. The prior-year adjustment is bounded by the claim.
  // Raising 41 raises 81 dollar for dollar and reduces 78 before the half add-back.
  const row41 = priorLossAdjustment === 'full' ? row48 : priorLossAdjustment === 'none' ? ZERO : priorLossAdjustment;
  const row42 = amount('25300') ? ZERO : undefined; // 67922: no difference
  const row43 = add(row41, row42 ?? ZERO); // rows 39–40 blank
  if (row41 && BigInt(row34) + BigInt(row38) + BigInt(row43) > limit) throw tooLarge();
  const row44 = add(row34, row38, row43);
  const row49 = row41;
  const row50 = subtract(row48, row49);
  const row51 = amount('21200');
  const row52 = amount('21400');
  // Each subtotal is non-negative. Check before narrowing any sum to cents.
  function deductionTotal(...parts: Cents[]) {
    if (parts.reduce((sum, part) => sum + BigInt(part), 0n) > limit) throw tooLarge();
    return add(...parts);
  }
  const row53 = deductionTotal(row50, row51, row52); // 47 blank
  const row54 = row53;
  const row55 = amount('21500'); // T929 line 12. T691 E (25) page 4, checked 2026-12-25.
  const row56 = amount('21900'); // T1-M line 29, T691 E (25) page 4, checked 2026-12-23
  const row57 = amount('22200');
  const row58 = hasEmployment ? must('22215') : amount('22215');
  const row63 = deductionTotal(row54, row55, row56, row57, row58, amount('22300'),
    row60, row61, row62);
  // The three-field claim restricts row 1 to counsel fees and row 2 to borrowing interest.
  // Other expenses (record-keeping, return preparation, refund-interest repayments) are not
  // in T691 rows 64-67. Preserve the existing check when no expense worksheet was written.
  const hasExpenseWorksheet = draft.lines.some(({ ref }) => ref.form === '5000-D1' && ref.part === 'Line 22100 worksheet');
  const propertyCosts = hasExpenseWorksheet
    ? add(draft.get('5000-D1', '1', 'Line 22100 worksheet').amount, draft.get('5000-D1', '2', 'Line 22100 worksheet').amount)
    : amount('22100');
  const row68 = subtract(propertyCosts, partners.excluded);
  // T691 p4. T777 row 2 exists only under the commission method. Never exclude
  // fees twice. Keep T4 box 77 in row 77 as a conservative bound (row 72 blank).
  const row69 = amount('22900');
  const commission = draft.lines.some(({ ref }) => ref.form === 'T777' && ref.line === '2');
  const allowed = commission ? minCents(draft.get('T777', '17').amount, draft.get('T1', '10120').amount) : row69;
  const fees = draft.lines.some(({ ref }) => ref.form === 'T777') ? draft.get('T777', '1').amount : ZERO;
  const row71 = minCents(fees, allowed);
  const row70 = commission ? subtract(allowed, row71) : ZERO;
  const row76 = add(row70, row71);
  const row77 = subtract(row69, row76);
  const row78 = deductionTotal(row63, row68, row77);
  const row80 = applyRate(row78, rates.rate('minimumTaxAddBackRate').rate);
  const row81 = row44;
  if (BigInt(row80) + BigInt(row81) > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new EntryError('input', 'The minimum tax total is too large. Check the income and deductions.');
  }
  const row82 = add(row80, row81);
  // T691 E (25), pages 5-6, checked 2026-12-23: subtract the printed percentages of taxable dividends, not actual
  // dividends or a recomputed gross-up. Row 87 subtracts 40% of 25400. Row 91 remains blank.
  const row84 = applyRate(amount('12010'), rates.rate('minimumTaxOtherDividendRate').rate);
  const row85 = applyRate(subtract(amount('12000'), amount('12010')), rates.rate('minimumTaxEligibleDividendRate').rate);
  const row86 = add(row84, row85);
  const deduction = amount('25400');
  const row87 = deduction ? applyRate(deduction, rates.rate('minimumTaxCapitalGainsDeductionRate').rate) : ZERO;
  const row88 = add(row86, row87);
  const row92 = row88;
  const row93 = row82 > row92 ? subtract(row82, row92) : ZERO;
  const row95 = floorAtZero(subtract(row93, rates.amount('minimumTaxBasicExemption').amount));
  const row97 = applyRate(row95, rates.rate('minimumTaxRate').rate);
  const row98 = applyRate(must('33800'), rates.rate('minimumTaxCreditRate').rate);
  const row99 = applyRate(amount('34900'), rates.rate('minimumTaxDonationRate').rate);
  const row102 = add(row98, row99);
  const row103 = floorAtZero(subtract(row97, row102));

  // --- Part 2. The form does not floor rows 5 and 7. ---
  if (BigInt(must('35000')) + BigInt(amount('40425')) > limit) throw tooLarge();
  const basicCredits = add(must('35000'), amount('40425'));
  const beforeCarryover = subtract(must('40400'), basicCredits);
  const carryover = amount('40427');
  const basicFederalTax = subtract(beforeCarryover, carryover);

  // --- Part 3. Rows 4, 5 and 8 are zero. ---
  const tax7 = amount('40500');
  const tax10 = basicFederalTax > tax7 ? subtract(basicFederalTax, tax7) : ZERO;
  const tax12 = amount('41200');
  const tax14 = add(amount('41000'), tax12, amount('41400'));
  const tax15 = floorAtZero(subtract(tax10, tax14));

  // --- Part 4. T691 E (25) page 7. Line 67940 cannot exceed the actual
  // gain added back on Part 1 row 23 after losses. Note 12 uses T2209 note 1.
  const foreign3 = minCents(nonTaxableForeignGains, row23);
  if (BigInt(taxedForeignIncome) + BigInt(foreign3) > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new EntryError('t3Slips', 'The foreign income and gains are too large for the minimum tax check. Check the slips.');
  }
  const foreign4 = add(taxedForeignIncome, foreign3);
  const foreign6 = applyRate(foreign4, rates.rate('minimumTaxForeignIncomeRate').rate);
  const paid = add(...draft.lines.flatMap(({ ref }) => ref.form === 'T2209' && ref.line === '43100'
    ? [draft.get('T2209', '43100', ref.part).amount] : []));
  if (paid && !taxedForeignIncome) throw new Error('Form T691 Part 4 needs the income on which foreign tax was paid.');
  const foreign7 = applyRate(paid, rates.rate('minimumTaxForeignTaxRate').rate);
  const foreign10 = minCents(foreign6, foreign7);
  const foreign11 = maxCents(tax7, foreign10);

  // --- Part 5. Row 5 is zero without a surtax. ---
  const net3 = floorAtZero(subtract(row103, foreign11));
  const net7 = floorAtZero(subtract(net3, tax15));
  // Row 9 is Form T2038(IND) Part D line 15, which is the amount that form puts on line 41200.
  const net10 = floorAtZero(subtract(tax12, amount('41200')));
  const net11 = floorAtZero(subtract(net7, net10));

  return {
    owed: net11 > ZERO,
    part1: { 1: row1, 5: row5, 6: row6, 7: row7, ...shelter, 12: row12, 13: row12, 15: row15, 16: ZERO, 17: ZERO, 18: ZERO, 19: ZERO, 20: row20, 21: row21, 22: row22, 23: row23,
      27: row27, ...(options ? { 28: row28, 29: row29, 30: row30, 32: row32, 35: row35, 38: row38 } : {}),
      33: row33, 34: row34, 41: row41, ...(row42 === undefined ? {} : { 42: row42 }), 43: row43, 44: row44,
      48: row48, 49: row49, 50: row50, 51: row51, 52: row52, 53: row53, 54: row54, 55: row55, 56: row56, 57: row57, 58: row58, ...(written('23100') ? { 60: row60 } : {}), ...(row61 ? { 61: row61 } : {}), ...(row62 ? { 62: row62 } : {}), 63: row63, 68: row68,
      69: row69, ...(commission ? { 70: row70 } : {}), 71: row71, 76: row76, 77: row77, 78: row78, 80: row80, 81: row81,
      82: row82, 83: row82, 84: row84, 85: row85, 86: row86, ...(deduction ? { 87: row87 } : {}), 88: row88, 92: row92,
      93: row93, 95: row95, 97: row97, 98: row98, 99: row99, 102: row102, 103: row103 },
    part2: { 1: must('40400'), 2: must('35000'), 3: amount('40425'), 4: basicCredits, 5: beforeCarryover, ...(carryover ? { 6: carryover } : {}), 7: basicFederalTax },
    part3: { 7: tax7, 9: tax7, 10: tax10, 14: tax14, 15: tax15 },
    part4: { 1: ZERO, 2: taxedForeignIncome, 3: foreign3, 4: foreign4, 6: foreign6, 7: foreign7,
      8: ZERO, 9: foreign7, 10: foreign10, 11: foreign11 },
    part5: { 1: row103, 2: foreign11, 3: net3, 4: tax15, 6: tax15, 7: net7, 10: net10, 11: net11 },
  };
}
