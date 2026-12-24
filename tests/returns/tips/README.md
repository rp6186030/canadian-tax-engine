# Independent returns with tips and occasional earnings: 2025 Saskatchewan

Six invented returns for issue 87, all `compare: "listed"`, worked from the 2025 CRA forms without reading the builder branch, engine code for this item or engine output. Each listed line has a working. Money is rounded half up to cents under DECISIONS.md. All people are single, born June 1990, resident in Saskatchewan all year, with no dependants and no CPT20 election.

Sources checked December 23, 2026: saved 2025 T1 (5000-R) pages 3-8, Schedule 6, Schedule 7 (page 1 skip instruction), Schedule 8, Form T2204, Federal Worksheet (lines 34990 and 45200) and SK428, each printing "(25)"; T691 page 5 (the 177,882.00 exemption only); and the CRA page for [line 10400](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-10400-other-employment-income.html).

## Conventions

- Blank rows are omitted, including totals that no filled row feeds (T1 25700 and 41600, and 23300 or 48200 where nothing enters them). Rows worked out as zero are kept. This differs from the older `no-t4` folder.
- Schedule 8 rows use the printed row numbers, as in the existing returns (row 1 is also coded 50339 on the form).
- A return with no T4 has no Schedule 8 or T2204: there is no box 26, 16, 24 or 18, and no election to pay CPP on this income.
- Returns 03 to 05 use CPP- and EI-exempt pay with printed zero boxes, as in original return 15. Returns 01 and 06 have real contributions, and tips are not added to Schedule 8 row 1 or T2204 row 1.
- Returns 03 to 05 do not list Schedule 8, T2204 or the CPP and EI lines they feed (T1 22215, 30800 and 31200; SK428 58240, 58300 and 31), or T1 23300 in 03 and 04. These are left blank for exempt pay, as the `medical` and `workers-benefit` folders do for Schedule 8 and T2204. Returns 01 and 06 cover those rows.
- Returns 03 and 05 claim no Canada workers benefit, because the input has no claim.
- Return 06 deducts all contributions within the limit, so Schedule 7 is not completed.
- Net income in every return is far below the T691 exemption of 177,882.00, so no minimum tax is owed.

A separate small script started again from each input, using exact fractions and integer cents, and matched all 648 entries and each return's set of lines. Scratch scripts are not committed. This is preparer checking, not independent reviewer approval.

| Return | Main check | T1 row 167 |
| --- | --- | ---: |
| 01-tips-with-t4 | Tips push taxable income past 53,463 and 57,375 | 1056.42 |
| 02-tips-and-occasional-no-t4 | No T4 at all | 2276.63 |
| 03-employment-amount-below-maximum | Line 31260 is 1100.75 (10100 800.25 plus 10400 300.50) | 0.00 |
| 04-workers-benefit-with-tips | Schedule 6 working income 6550.60; benefit 958.66 | -958.66 |
| 05-medical-supplement-with-tips | Tips take earnings past 4390.00; supplement 961.00 | -1111.00 |
| 06-cent-rounding-rrsp | 4350.145 and 3150.105 round up | -16.28 |

Negative row 167 means a refund; positive means a balance owing.
