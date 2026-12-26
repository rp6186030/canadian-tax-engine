# Minimum-tax screening, 2025 Saskatchewan

These invented returns cover single Saskatchewan residents under 65 with one T4 and eligible dues. The amounts come from the CRA forms. Issue #244 adds complete settlements to six of the former stops. Case 08 retains the T691 working and expects `MINIMUM_TAX_NEGATIVE_BASIC`. Minimum tax is owed, T691 Part 2 row 7 is negative, and T1 line 42900 floors basic federal tax at zero. See the [minimum tax and carryover returns](../minimum-tax-owed/README.md) for sources and verification of the settlements.

Sources checked December 22, 2026: [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), [federal worksheets](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), and [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf). Saved PDF pages were inspected visually, including the T691 subtraction signs missing in extracted text. T691 pages 1–6 and 8 cover the relevant parts; no foreign-income calculation on page 7 applies. No new web lookup was needed for a form.

T691 uses signed taxable income before the T1 zero floors, adds back half of dues plus enhanced CPP, and compares the minimum amount with ordinary federal tax. Percentage products are rounded separately to cents, half up. Pure percentage rows 79 and 96 are cited in the multiplication working rather than represented as money. Prior-loss rows 39–40 and non-resident surtax rows are skipped where directed. All other adjustment items are absent, and there is no minimum-tax carryover.

| File prefix | Income | Dues | Result |
| --- | ---: | ---: | --- |
| 01 | 600,000.00 | 376,770.18 | Accepted; balance 71,851.58 |
| 02 | 600,000.00 | 376,770.19 | Minimum tax 0.01; balance 71,851.59 |
| 03 | 600,000.00 | 376,770.20 | Minimum tax 0.01; balance 71,851.59 |
| 04 | 1,000,000.00 | 591,264.28 | Accepted; balance 158,812.04 |
| 05 | 1,000,000.00 | 591,264.29 | Minimum tax 0.01; balance 158,812.05 |
| 06 | 1,000,000.00 | 591,264.30 | Accepted again; balance 158,812.03 |
| 07 | 1,000,000.00 | 591,264.32 | Minimum tax 0.01; balance 158,812.03 |
| 08 | 600,000.00 | 650,000.00 | Stops; Part 2 row 7 −3,194.87 and Part 5 row 11 18,201.67 |
| 09 | 100,000.00 | 120,000.00 | Accepted; signed taxable income −21,074.00; no tax, stop at T691 row 95 |
| 10 | 600,000.00 | 1,000.00 | Accepted; ordinary dues; balance 249,187.57 |
| 11 | 1,000,000.00 | 900,000.00 | Minimum tax 60,934.20; balance 113,828.19 |
| 12 | 600,000.00 | 500,000.00 | Minimum tax 19,934.20; balance 52,328.19 |

Cases 01–03 and 04–06 bracket the first positive minimum-tax amount by one cent of dues. Rounding is significant: at one million dollars, the next cent after the first positive result returns to zero. The T691 workings show the intermediate products for the cases that owe minimum tax. The slip amounts include maximum CPP, CPP2 and EI, so these do not reproduce the issue's illustrative numbers with different payroll entries.

For the original screening fixtures, a second pass began from input amounts using exact rational arithmetic independently of the transcription. It checked 719 ordinary-return monetary entries, 910 T691 monetary entries, accepted-case screening descriptions, and the 100 cent values immediately before each first positive boundary. Scratch arithmetic was not committed. The format suite reads the top-level returns. The #244 verification also reads each of the revised nested returns directly.
