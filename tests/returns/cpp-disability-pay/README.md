# CPP disability with employment or business income, 2025

Five invented single Saskatchewan residents for issue #285. No one
received QPP benefits, a CPP retirement pension or a prior-year CPP
payment. No other Schedule 8 Part 2 condition applies.

All five fixtures end in `.json.pending`. The return suite discovers
files ending in `.json`, so it skips these while T4A(P) box 21 is
unsupported. When the builder's work joins, rename the files to
`.json` and compare the listed rows. These expectations were calculated
from the forms before running any engine comparison.

| Return | T4A(P) box 21 | Schedule 8 A | 30800 | 22215 | 31000 | 22200 | 42100 | 44800 | Settlement |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 01 All year, no CPP deducted | 12 | 0 | $0.00 | $0.00 | — | — | — | — | $1,705.81 refund |
| 02 All year, CPP and CPP2 withheld in error | 12 | 0 | $0.00 | $0.00 | — | — | — | $532.94 | $313.00 owing |
| 03 Disability starts in July | 6 | 6 | $1,678.05 | $537.00 | — | — | — | $188.74 | $343.93 owing |
| 04 Disability through April, business only | 4 | 8 | — | — | $1,668.59 | $2,342.77 | $4,011.35 | — | $13,126.79 owing |
| 05 Disability April through July, pay and business | 4 | 8 | $875.38 | $176.85 | $398.59 | $308.72 | $456.37 | — | $2,427.30 owing |

## Schedule 8 limits and the refund rule

Part 2(b) counts months without the pension. For zero months, there
are no pensionable earnings, CPP2 band or basic exemption. At six
months B through E are $35,650.00, $4,950.00, $40,600.00 and $1,750.00.
At eight months they are $47,533.33, $6,600.00, $54,133.33 and
$2,333.33. Part 3 page 4 takes the T4 earnings and deductions as
issued and applies those limits. For the two business cases, Part 4
note (1) and Part 5 note (2) multiply net business income by 8/12
on row 1 of the applicable part. The full business profit remains
on T1 row 27.

The issue comment describes excluded-month withholding coming back
on line 44800. The printed form refunds the net overpayment after
the required contributions are accounted for. Part 3 page 4 rows
20, 23 and 24 net CPP and CPP2, and page 5 row 29 carries a positive
row 24 to line 44800 for an employment-only return. For mixed
earnings, Part 5 page 9 rows 48–50 first use the positive Part 3
row 24 to reduce the combined CPP payable. Only a negative Part 5
row 49 results in a refund through row 50. The fixtures follow those
instructions. [2025 Schedule 8, pages 3–11](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf#page=3)

## 01 All year, no CPP deducted

This carries over the amounts from `app-disability/02`. The worker
is 62, has $9,062.56 of wages and $13,621.68 of CPP disability, and
received the benefit all year. Box 21 shows 12 and the job was exempt
from CPP for the entire period of employment. Part 3 row 24 is zero,
so Part 3b gives zero at rows 36 and 48. The $13,621.68 appears on
lines 11400 and 11410 and is included in income once. The T4 and
pension withholding total $302.91.

The worker has an approved disability amount. Schedule 6 includes
only wages in working income and takes both wages and CPP disability
in net income. The $1,633.00 basic workers benefit and $843.00
disability supplement total $2,476.00 on line 45300. RC210 boxes 10
and 11 of $712.38 and $360.72 give $1,073.10 on line 41500. The
settlement is unchanged from the original paper calculation.

## 02 All year, CPP and CPP2 withheld in error

The worker reported the small job to Service Canada and the disability
benefit continued. The uncorrected T4 shows $11,826.49 in box 26,
$495.76 in box 16 and $37.18 in box 16A. Those payroll entries are
the deliberate errors in this case. Part 2 D caps the earnings at
zero. Part 3 rows 11, 12 and 22 are zero, leaving both deductions
in the $532.94 overpayment on row 24, Part 3a row 29 and T1 44800.
The worker has no approved disability tax credit in this fixture.
Canadian withholding from the T4 and T4A(P) is $667.04.

## 03 Disability starts in July

The worker earned $40,600.19 before the disability period. Part 3
row 1 takes that amount and row 2 caps it at $40,600.00. Row 4 is
$4,950.00 and row 7 is $33,900.00. From $2,403.79 in T4 box 16,
the surplus on row 20 is $386.74 after required base CPP of $1,678.05
and first additional CPP of $339.00. T4 box 16A is zero, leaving a
$198.00 CPP2 shortfall at row 23. Row 24 nets the two to $188.74
and Part 3a row 29 carries that amount to 44800. Rows 26–28 give
the $537.00 deduction for both required enhanced contributions.

## 04 Disability through April, business only

A sole professional practice earned fees of $62,538.46 and incurred
$8,475.25 in current expenses. The fees and expenses are stated
after the regular GST/HST accounting adjustments. T2125 goes to
T1 13699 and 13700. There is no employment income. Net profit of
$54,063.21 becomes $36,042.14 at Part 4 row 1 and $33,708.81 after
the exemption at row 9. CPP2 is zero. Rows 10 and 11 give
$3,337.17 and $674.18, making $4,011.35 payable. Row 15 rounds
half the base contribution to $1,668.59. Row 17 adds $674.18
for a $2,342.77 deduction.

## 05 Disability April through July, pay and business

Gross employment income and T4 box 26 are both $20,017.83.
Part 3 uses the eight-month exemption of $2,333.33. Rows 11
and 12 give $875.38 base CPP and $176.85 first additional CPP.
Of the $1,303.16 paid, $250.93 is the positive Part 3 row 24.
Profit of $12,078.43 becomes $8,052.29 on Part 5 row 1. Rows
21 and 22 leave all of that amount in the first CPP band, and
there is no CPP2. Part 5 row 47 is $958.23. Row 48 subtracts
$501.86, twice the employment surplus. The $456.37 remaining
on row 49 goes to 42100 and row 50 is blank.

The $398.59 credit for business CPP is half of row 43. The
business deduction includes $189.83 on row 80, $80.53 on row
81 and $38.36 on row 83 after allocating the employment
surplus. The $308.72 total on row 88 goes to T1 22200 separately
from the $176.85 employment deduction on T1 22215.

## Sources

Checked December 26, 2026. The Schedule 8, T1, SK428, T2204 and
Schedule 6 editions use the 2025 amounts.

- [2025 Saskatchewan package with T1, Schedule 8, Schedule 6 and SK428](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan.html)
- [CRA T4A(P), boxes 16, 20 and 21](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t4-slips/t4a-p-statement-canada-pension-plan-benefits.html) and [CRA line 11400](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-11400-cpp-qpp-benefits.html)
- [CRA line 44800](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-44800-cpp-overpayment.html), [CRA line 22200](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-22200-deduction-cpp-qpp-contributions-on-self-employment-other-earnings.html), [2025 T2125](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf) and [2025 T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf)
