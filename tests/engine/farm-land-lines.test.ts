// T936 (25) pp. 1–4 and T657 (25) pp. 3–4, 25, 27. Dollars on the
// working lines, integer cents in the assertions. Only invented amounts.
import { expect, test } from 'vitest';
import { added, business, claim, estimate, fees, from, half, input, interest, losses, parcel, rate, rent, s3, t1, trust, z } from './farm-land-helpers';

const h = { investmentExpenses: '6000.00', investmentIncome: '1000.00', gains1985To1991: '100.00',
  gains1992To1993: '200.00', gains1994: '300.00', gains1995: '400.00', gains1996To1999: '500.00', gains2000: '600.00',
  gains2001: '700.00', gains2002To2024: '1200.00', loss1985: '100.00', businessInvestmentLosses: '200.00',
  netCapitalLosses: '300.00', deductions: '1000.00' };
const prior = (key?: string) => input('capitalGainsDeduction.history' + (key ? '.' + key : ''));
const conditions = input('capitalGainsDeduction.meetsConditions');
const choice = input('capitalGainsDeduction.claimed');
const other = { ...parcel, qualified: 'no', proceeds: '61000.00' };
const mixed = { farmLandSales: [parcel, other], capitalGainsDeduction: { ...claim, history: h },
  ...interest('1000.00'), ...fees('900.00', '100.00'), ...business('4000.00', '2000.00'), ...losses('7000.00'),
  ...trust('2000.00', '200.00'), agriInvest: { fund2: '300.00' } };
const chart = from('T936', 'Chart A');
const p = from('T936', 'Part 1');
const q = from('T936', 'Part 2');
const r = from('T936', 'Part 3');
const annual = from('T657', 'Step 1');
const all = from('T657', 'Step 2');
const previous = from('T657', 'Chart 2');
const last = from('T657', 'Chart 2025 Part 2');

test('Chart A removes a T3 gain only after finding the non-eligible gain, and both sides of T936 use line 20', () => {
  // S3: 100000 qualified + 10000 other + 2000 trust - 2000 T1436 = 110000.
  // Chart A 55000 - 50000 = 5000, less 1000 trust = 4000. Section A = 1000 + 4000,
  // B = 1000 + 200 + 300 + 4000. CNIL = 5000 + 6000 - 5500 - 1000 = 4500.
  const a = estimate(mixed);
  const c = a.check('T936', 'Chart A');
  expect(a.lines('T936', 'Chart A')).toEqual(['1', '3', '5', '7', '9', '11', '13', '14', '68140', '16', '68150', '19', '20']);
  c('1', 5500000, 'Enter the amount from line 19900 of Schedule 3, Capital Gains or Losses (if negative, show the amount in brackets). If the amount is "0", do not complete lines 2 to 17, and enter "0" on line 20.', 'Schedule 3 line 19900', s3('19900'));
  c('3', 5500000, 'Line 1 minus line 2', '$55,000.00 minus zero (blank)', chart('1'));
  c('5', 10000000, 'Amount from line 11000 of Schedule 3', 'Schedule 3 line 11000', s3('11000'));
  c('7', 10000000, 'Add lines 4 to 6 (if negative, show in brackets).', 'Line 5' + added, chart('5'));
  c('9', 10000000, 'Line 7 plus line 8 (if negative, show in brackets)', 'Line 7' + added, chart('7'));
  c('11', 5000000, 'Line 9 multiplied by the percentage on line 10 (if negative, enter "0")', '$100,000.00, not below zero, times 50%', chart('9'), half);
  c('13', 5000000, 'Line 11 minus line 12', '$50,000.00 minus zero (blank)', chart('11'));
  c('14', 500000, 'Line 3 minus line 13 (if negative, enter "0")', '$55,000.00 minus $50,000.00, not below zero', chart('3'), chart('13'));
  c('68140', 200000, 'Enter the amount from box 21 of all 2025 T3 slips.', 'Schedule 3 line 17600', s3('17600'));
  c('16', 0, 'Enter the amount from box 30 of all 2025 T3 slips.', 'No qualified gains on T3 slips', input('t3Slips'));
  c('68150', 200000, 'Line 15 minus line 16', '$2,000.00 minus $0.00', chart('68140'), chart('16'));
  c('19', 100000, 'Line 17 multiplied by the percentage on line 18', '$2,000.00, not below zero, times 50%', chart('68150'), half);
  c('20', 400000, 'Additional investment income', '$5,000.00 minus $1,000.00, not below zero', chart('14'), chart('19'));
  const expenses = a.check('T936', 'Part 1');
  expenses('1', 100000, 'Carrying charges and interest expenses (line 22100)', 'T1 line 22100', t1('22100'));
  expenses('7', 400000, additionalExpense, 'Lesser of Chart A line 20 and line 25300, counting a blank as zero', chart('20'), t1('25300'));
  expenses('A', 500000, 'Total investment expenses claimed in 2025', '$1,000.00 + $4,000.00' + added, p('1'), p('7'));
  const income = a.check('T936', 'Part 2');
  income('8', 100000, 'Investment income (lines 12000 and 12100)', 'T1 line 12100' + added, t1('12100'));
  income('68100', 50000, 'Any other property income reported in 2025 (see the list "Other property income" on the next page) including annuity payments taxable under paragraph 56(1)(d) minus the capital portion deducted under paragraph 60(a)',
    '$200.00 + $300.00', input('t3Slips[0].box26'), input('agriInvest.fund2'));
  income('13', 400000, additionalIncome, 'Chart A line 20', chart('20'));
  income('B', 550000, 'Total investment income reported in 2025', '$1,000.00 + $500.00 + $4,000.00' + added, q('8'), q('68100'), q('13'));
  const cnil = a.check('T936', 'Part 3');
  cnil('14', 500000, 'Total investment expenses claimed in 2025 (line A of Part 1)', 'T936 Part 1 line A', p('A'));
  cnil('15', 600000, 'Total investment expenses claimed in previous years after 1987: Amount from line 16 in Part 3 of Form T936 for 2024 (if you did not complete Form T936 for 2024, see note (1))', 'Earlier expenses from the 2024 form or note (1)', prior('investmentExpenses'));
  cnil('16', 1100000, 'Line 14 plus line 15', '$5,000.00 + $6,000.00' + added, r('14'), r('15'));
  cnil('18', 1100000, 'Cumulative investment expenses (line 16 minus line 17)', '$11,000.00 minus zero (blank)', r('16'));
  cnil('19', 550000, 'Total investment income reported in 2025 (line B of Part 2)', 'T936 Part 2 line B', q('B'));
  cnil('20', 100000, 'Total investment income reported in previous years after 1987: Amount from line 19 of Part 3 of Form T936 for 2024. (if you did not complete Form T936 for 2024, see note (2))', 'Earlier income from the 2024 form or note (2)', prior('investmentIncome'));
  cnil('21', 650000, 'Cumulative investment income (total of lines 19 and 20)', '$5,500.00 + $1,000.00' + added, r('19'), r('20'));
  cnil('C', 450000, 'CNIL to December 31, 2025', '$11,000.00 minus $6,500.00, not below zero', r('18'), r('21'));
  expect(a.codes).toContain('FARM_LAND_REFUND_INTEREST');
  expect(a.codes).not.toContain('FARM_LAND_HISTORY_BLANK');
});

const additionalExpense = 'Additional investment expenses: if you did not complete Chart A on page 4 of this form, enter "0". Otherwise, enter whichever is less: line 20 in Chart A or line 25300 of your return.';
const additionalIncome = 'Additional investment income: if you did not complete Chart A on page 4 of this form, enter "0". Otherwise, enter the amount from line 20 in Chart A.';
const otherGains = 'Net non-eligible taxable capital gains in 2025 (line 14 of Chart A of Form T936 for 2025)';
const bil = 'Total allowable business investment losses claimed after 1984 and before 2025: Line 11 minus line 12';
const capital = 'Total net capital losses of other years claimed after 1984 and before 2025: Total of amounts in column G in Chart 1';
const deductions = 'Total capital gains deductions claimed after 1984 and before 2025';
const priorLimit = 'Capital gains deductions from previous years from line 19 of Chart 2';
const deduction = 'Capital gains deduction (complete Form T657)';

test('T657 compares all three limits and sends the smallest to the return', () => {
  // T1436: (4000 - 2000)/2 = 1000. Annual 50000 - (7000 - 5000) - 1000 = 47000.
  // Cumulative 54000 - (100 + 200 + 300 + 3000 + 4500 + 1000) = 44900.
  // Lifetime 625000 - 1000 = 624000, limited to 50000 on N.
  const a = estimate(mixed);
  const y = a.check('T657', 'Step 1');
  y('1', 10000000, 'Total of lines 10700, 11000, and 12400 of Schedule 3 (if negative, show in brackets)', 'Schedule 3 line 11000', s3('11000'));
  y('3', 10000000, 'Add lines 1 and 2 (if negative, show in brackets).', 'Line 1' + added, annual('1'));
  y('5', 5000000, 'Line 3 multiplied by the inclusion rate on line 4 (if negative, enter "0")', '$100,000.00, not below zero, times 50%', annual('3'), half);
  y('7', 5000000, 'Total taxable capital gains or losses for 2025 for qualifying property', '$50,000.00 minus zero (blank)', annual('5'));
  y('8', 5500000, 'Total taxable capital gains (or net capital losses) from line 19900 of Schedule 3 (if negative, show in brackets)', 'Schedule 3 line 19900', s3('19900'));
  y('9', 100000, 'Amount from line 17600 of Schedule 3 (if negative, enter "0")', '$2,000.00, not below zero, times 50%', s3('17600'), half);
  y('10', 5400000, 'Line 8 minus line 9', '$55,000.00 minus $1,000.00', annual('8'), annual('9'));
  y('12', 5400000, 'Line 10 minus line 11', '$54,000.00 minus zero (blank)', annual('10'));
  y('13', 5000000, 'Eligible taxable capital gains for 2025', 'Least of $50,000.00, $54,000.00', annual('7'), annual('12'));
  y('14', 700000, 'Net capital losses of other years deducted in 2025 (line 25300 of your 2025 return)', 'T1 line 25300', t1('25300'));
  y('15', 500000, otherGains, 'T936 Chart A line 14', chart('14'));
  y('16', 200000, 'Adjusted net capital losses of other years: Line 14 minus line 15 (if negative, enter "0")',
    '$7,000.00 minus $5,000.00, not below zero', annual('14'), annual('15'));
  y('17', 100000, 'Allowable business investment losses from line 21700 of your 2025 return.', 'T1 line 21700', t1('21700'));
  y('19', 100000, 'Line 17 minus line 18', 'Line 17. Line 18 is blank', annual('17'));
  y('20', 300000, 'Total losses for annual gains limit', '$2,000.00 + $1,000.00' + added, annual('16'), annual('19'));
  y('21', 4700000, 'Annual gains limit for 2025', '$50,000.00 minus $3,000.00, not below zero', annual('13'), annual('20'));
  const b = a.check('T657', 'Step 2');
  const gains = [
    ['gains1985To1991', 'Total taxable capital gains reported after 1984 and before 1992'],
    ['gains1992To1993', '1992 and 1993 eligible taxable capital gains'], ['gains1994', '1994 eligible taxable capital gains'],
    ['gains1995', '1995 eligible taxable capital gains'], ['gains1996To1999', '1996 to 1999 eligible taxable capital gains'],
    ['gains2000', '2000 eligible taxable capital gains'], ['gains2001', '2001 eligible taxable capital gains'],
  ] as const;
  gains.forEach(([key, label], i) => b(String(i + 1), 10000 * (i + 1), label, 'Earlier gains from the returns and forms listed on this line', prior(key)));
  b('8', 5120000, '2002 to 2025 eligible taxable capital gains', '$1,200.00 + $50,000.00', prior('gains2002To2024'), annual('13'));
  b('9', 5400000, 'Cumulative eligible taxable capital gains', '$100.00 + $200.00 + $300.00 + $400.00 + $500.00 + $600.00 + $700.00 + $51,200.00' + added,
    ...['1','2','3','4','5','6','7','8'].map(all));
  b('10', 10000, 'Allowable capital losses claimed in 1985 shown in brackets on line 127 of your 1985 return (maximum $2,000)', 'Loss from the 1985 return', prior('loss1985'), rate('capitalLoss1985Limit'));
  b('11', 20000, 'Total amount from line 217 of your returns for 1985 to 2018 and line 21700 of your returns for 2019 to 2024', 'Earlier allowable business investment losses', prior('businessInvestmentLosses'));
  b('13', 20000, bil, 'Line 11. Line 12 is blank', all('11'), conditions);
  b('14', 30000, capital, 'Chart 1 column G, calculated by year', prior('netCapitalLosses'));
  b('15', 300000, 'Total losses used to calculate your annual gains limit for 2025: Amount from line 20 in Step 1', 'T657 Step 1 line 20', annual('20'));
  b('16', 450000, 'Cumulative net investment loss to December 31, 2025: Amount from line C in Part 3 of Form T936 for 2025', 'T936 Part 3 line C', r('C'));
  b('17', 100000, deductions, 'Deductions claimed from 2001 to 2024', prior('deductions'), conditions);
  b('18', 910000, 'Add lines 10 and 13 to 17.', '$100.00 + $200.00 + $300.00 + $3,000.00 + $4,500.00 + $1,000.00' + added,
    ...['10','13','14','15','16','17'].map(all));
  b('19', 4490000, 'Cumulative gains limit for 2025', '$54,000.00 minus $9,100.00, not below zero', all('9'), all('18'));
  const prev = a.check('T657', 'Chart 2');
  prev('18', 100000, 'Total capital gains deduction claimed in 2001 to 2024', 'T657 Step 2 line 17', all('17'));
  prev('19', 100000, 'Capital gains deductions from previous years', 'Line 18. No deduction before 2001', previous('18'), conditions);
  const c = a.check('T657', 'Chart 2025 Part 2');
  expect(a.lines('T657', 'Chart 2025 Part 2')).toEqual(['A', 'B', 'C', 'D', 'E', 'G', 'K', 'M', 'N', 'O', 'P', 'Q']);
  c('A', 62500000, 'Maximum capital gains deduction for QFFP and/or QSBCS disposed of in 2025 or disposed of after June 24, 2024 and reported in 2025',
    'Printed maximum for 2025', rate('capitalGainsDeductionLimit'));
  c('B', 0, 'Enter the last amount that you calculated for "Total amount of capital gains included in 2025 income eligible for the capital gains deduction" from 2016 to 2025. If you did not complete charts for 2016 to 2025, enter "0".',
    'No earlier chart for a reserve or a slip', s3('11000'), input('questions.capitalGains'));
  c('C', 62500000, 'Amount A minus amount B', '$625,000.00 minus $0.00', last('A'), last('B'));
  c('D', 100000, priorLimit, 'Chart 2 line 19', previous('19'));
  c('E', 62400000, 'Capital gains deduction available for QFFP and/or QSBCS disposed of in 2025 and included in your 2025 income: amount C minus amount D (if negative, enter "0")',
    '$625,000.00 minus $1,000.00, not below zero', last('C'), last('D'));
  c('G', 10000000, 'Amount from line 11000 of Schedule 3 (do not include capital gains reported in box 30 of a T3 slip relating to a disposition of QFFP unless the amount is included in box 55 and the footnote indicates that the disposition occurred after June 24, 2024, or capital gains reported in box 154 of a T5013 slip or in a letter to the partner and the QFFP were disposed of in Period 1 of 2024)',
    'Schedule 3 line 11000', s3('11000'));
  c('K', 5000000, 'Add amounts F to J (if negative, enter "0")', '$100,000.00, not below zero, times 50%', last('G'), half);
  c('M', 5000000, 'Amount K minus amount L', '$50,000.00 minus zero (blank)', last('K'));
  c('N', 5000000, 'Enter whichever is less: amount E or amount M.', 'Least of $624,000.00, $50,000.00', last('E'), last('M'));
  c('O', 0, 'Enter amount B from above.', 'T657 Chart 2025 Part 2 line B', last('B'));
  c('P', 5000000, 'Total amount of capital gains included in 2025 income eligible for capital gains deduction', '$50,000.00 + $0.00' + added, last('N'), last('O'));
  c('Q', 4490000, 'Enter whichever is less: line 21 of Step 1, line 19 of Step 2 or amount P above.', 'Least of $47,000.00, $44,900.00, $50,000.00', annual('21'), all('19'), last('P'));
  a.check('T1')('25400', 4490000, deduction, 'Maximum from T657 Chart 2025 Part 2, amount Q', last('Q'), choice, conditions);
  expect(a.amount('25700')).toBe(5190000); // 7000 + 44900
  expect(a.amount('26000')).toBe(260000); // 55000 + 1500 - 1000 - 1000 - 51900
});

test('no chart or earlier totals, blank adjustments and an explicit claim', () => {
  const a = estimate({ capitalGainsDeduction: { ...claim, claimed: '50000.00' } });
  a.check('T936', 'Part 1')('7', 0, additionalExpense, 'No Chart A, so zero', s3('19900'), s3('11000'));
  a.check('T936', 'Part 2')('13', 0, additionalIncome, 'No Chart A, so zero', s3('19900'), s3('11000'));
  const y = a.check('T657', 'Step 1');
  y('15', 0, otherGains, 'No other taxable gain, so zero', annual('7'), annual('8'));
  y('16', 0, 'Adjusted net capital losses of other years: Line 14 minus line 15 (if negative, enter "0")',
    '$0.00 minus $0.00, not below zero', input('netCapitalLosses'), annual('15'));
  y('19', 0, 'Line 17 minus line 18', 'No allowable business investment loss', input('businessInvestmentLoss'));
  const b = a.check('T657', 'Step 2');
  b('8', 5000000, '2002 to 2025 eligible taxable capital gains', 'Step 1 line 13. Earlier gains left blank', prior(), annual('13'));
  b('13', 0, bil, 'No earlier loss', prior(), conditions);
  b('14', 0, capital, 'No earlier net capital loss claimed', prior());
  b('17', 0, deductions, 'No earlier deduction', prior(), conditions);
  a.check('T657', 'Chart 2025 Part 2')('D', 0, priorLimit, 'No earlier deduction', all('17'));
  a.check('T1')('25400', 5000000, deduction, 'Your choice, limited to T657 Chart 2025 Part 2, amount Q', last('Q'), choice, conditions);
});

test('Chart A has separate instructions for a zero total, a loss and no T3 gain', () => {
  const extra = (adjustedCostBase: string) => estimate({ farmLandSales: [parcel, { ...other, adjustedCostBase }] });
  // Other gain 60000 less 160000 = -100000 exactly offsets qualified gain.
  const flat = extra('160000.00');
  expect(flat.lines('T936', 'Chart A')).toEqual(['1', '20']);
  flat.check('T936', 'Chart A')('20', 0, 'Additional investment income', 'Line 1 is zero', chart('1'));
  expect(flat.lines('T657', 'Step 2')).toEqual([]);
  const loss = extra('160002.00');
  loss.check('T936', 'Chart A')('20', 0, 'Additional investment income', 'Line 14 is zero', chart('14'));
  expect(loss.amount('13', 'T657', 'Step 1')).toBe(-100);
  expect(loss.lines('T1')).not.toContain('12700');
  expect(loss.lines('T1')).not.toContain('25400');
  expect(extra('60000.00').lines('T936', 'Chart A')).toEqual([]);
  // Two non-qualified parcels at +10000 and -10000 still involve other gains and losses.
  const offset = estimate({ farmLandSales: [parcel, other, { ...other, proceeds: '41000.00' }] });
  expect(offset.amount('13800', 'Schedule 3')).toBe(0);
  expect(offset.amount('14', 'T936', 'Chart A')).toBe(0);
  const more = extra('50000.00');
  more.check('T936', 'Chart A')('19', 0, 'Line 17 multiplied by the percentage on line 18', 'No T3 gain in line 14', chart('14'), input('t3Slips'));
  more.check('T936', 'Part 1')('7', 0, additionalExpense, 'Lesser of Chart A line 20 and line 25300, counting a blank as zero', chart('20'), input('netCapitalLosses'));
});

test('net rent is counted on one side only, and higher interest costs lower the cumulative limit', () => {
  // T936: rental loss 1200 - 200 = 1000, no investment income. T657 50000 - 1000.
  const loss = estimate(rent('200.00', '1200.00'));
  loss.check('T936', 'Part 1')('2', 100000, 'Net rental losses (line 12600)', 'Loss on line 12600 shown as a positive amount', t1('12600'));
  expect(loss.lines('T936', 'Part 2')).not.toContain('9');
  expect(loss.amount('25400')).toBe(4900000);
  expect(loss.codes).toContain('FARM_LAND_HISTORY_ROOM');
  const profit = estimate(rent('1200.00', '200.00'));
  profit.check('T936', 'Part 2')('9', 100000, 'Net rental income, including recaptured capital cost allowance (line 12600)', 'T1 line 12600', t1('12600'));
  expect(profit.lines('T936', 'Part 1')).not.toContain('2');
  // T936 C = 2100 - 1000 = 1100.
  const a = estimate({ ...fees('2100.00', z), ...interest('1000.00') });
  expect(a.amount('C', 'T936', 'Part 3')).toBe(110000);
  expect(a.amount('25400')).toBe(4890000);
  expect(a.codes).not.toContain('FARM_LAND_REFUND_INTEREST');
});

test('non-eligible gains absorb losses first and trust income cannot make Chart A line 20 negative', () => {
  // $10000 other gain, $2000 loss used: Step 1 line 16 is zero and T936 A=2000, B=5000.
  const a = estimate({ farmLandSales: [parcel, other], ...losses('2000.00') });
  expect(a.amount('16', 'T657', 'Step 1')).toBe(0);
  expect(a.amount('A', 'T936', 'Part 1')).toBe(200000);
  expect(a.amount('B', 'T936', 'Part 2')).toBe(500000);
  expect(a.amount('25400')).toBe(5000000);
  expect(a.codes).not.toContain('FARM_LAND_CREDIT');
  // $2000 T3 less $1000 other loss: line 14 $500 less $1000 trust gives zero.
  const b = estimate({ farmLandSales: [parcel, { ...other, proceeds: '50000.00' }], ...trust('2000.00') });
  expect(b.amount('14', 'T936', 'Chart A')).toBe(50000);
  expect(b.amount('20', 'T936', 'Chart A')).toBe(0);
  expect(b.amount('25400')).toBe(4950000);
  // Net $1000 T3 gain after the loss, but line 13 compares with 500 - 1000.
  const c = estimate({ farmLandSales: [parcel, { ...other, adjustedCostBase: '161000.00' }], ...trust('2000.00') });
  expect(c.amount('12700')).toBe(50000);
  expect(c.amount('13', 'T657', 'Step 1')).toBe(-50000);
  expect(c.lines('T1')).not.toContain('25400');
});

test('earlier gains cannot replace an exhausted annual limit or create room for a qualified loss', () => {
  // 25300 uses the full $50000 taxable gain. $4000 in earlier gains cannot change Step 1.
  const a = estimate({ ...losses('50000.00'), capitalGainsDeduction: { ...claim, history: { ...h, investmentExpenses: z } } });
  expect(a.amount('21', 'T657', 'Step 1')).toBe(0);
  expect(a.amount('Q', 'T657', 'Chart 2025 Part 2')).toBe(0);
  expect(a.lines('T1')).not.toContain('25400');
  expect(a.codes).not.toContain('FARM_LAND_CREDIT');
  // -$1000 qualified loss and $10000 other gain leave $4500 taxable. T657 row 5 floors at zero.
  const b = estimate({ farmLandSales: [{ ...parcel, proceeds: '50000.00' }, other] });
  expect(b.amount('12700')).toBe(450000);
  expect(b.amount('5', 'T657', 'Step 1')).toBe(0);
  expect(b.lines('T657', 'Step 2')).toEqual([]);
  expect(b.codes).not.toContain('FARM_LAND_CREDIT');
});
