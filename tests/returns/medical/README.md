# Independent medical-expense returns — 2025 Saskatchewan

Ten invented single-person returns, all age 35 with a T4 and `compare: "listed"`. Every answer comes from the CRA forms, without reading the builder branch, engine code or engine output. A separate small script started from the inputs using integer cents and exact rational arithmetic and checked all 695 monetary entries and line sets. Scratch scripts are not committed.

Sources checked December 23, 2026: [2025 T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), medical block on page 6; [5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), page 9, Line 45200 worksheet, and page 7 top-up; [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), page 2; [Schedule 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s9/5000-s9-25e.pdf) for case 07. The medical PDF pages were inspected visually, not just as extracted text. Schedule 9 was independently inspected in the preceding donations work.

All claims are own eligible expenses, net of reimbursement, for a consecutive 12-month period ending in 2025, supported by receipts and not previously claimed. All eligibility conditions are confirmed. Top-level wageLossPlanIncome and attendantOrFacilityCare are false. No disability, fertility, spouse, dependant or other refundable-benefit claim is made. Employment is CPP- and EI-exempt with printed zero earnings boxes, following original return 15, to isolate the medical calculations. The earned-income cases reduce pay by both union dues and registered pension contributions; no RRSP is present.

The federal subtraction is the lesser of 3% of net income and 2834.00; Saskatchewan uses 2681.00. Case 04 reaches both dollar caps and shows their difference. Cases 01–03 cover expenses below, at and above the income subtraction. Cases 03, 05 and 06 put the uncapped supplement below, at and above 1504.00. In case 06, 6016.02 x 25% = 1504.005, rounded half up to 1504.01 before the cap. Case 07 combines an income-reduced supplement with donations. At net income 63374.00 (case 08), the page-nine eligibility test fails and the supplement worksheet stays blank. Cases 09 and 10 have earned income 4389.99 and 4390.00 respectively after the two payroll deductions, with positive medical credits in both, so only the second qualifies for the supplement.

Blank rows (including spouse, UCCB/RDSP, 21500 and dependant rows) and pure percentage rows are omitted. Computed zeros remain. The supplement worksheet uses form 5000-D1, part Line 45200 worksheet; Schedule 9 uses the five-digit field where printed. Half-up cent rounding follows DECISIONS.md.

All inputs remain below the T691 exemption, including the half-dues addback in cases 09–10, so no minimum tax is owed. Typecheck and all 29 existing format tests pass. The format test needed no extension for these listed fixtures.

| Return | Supplement | T1 row 167 |
| --- | ---: | ---: |
| 01-below-income-part | 0.00 | 401.44 |
| 02-at-income-part | 0.00 | 401.44 |
| 03-above-below-supplement-max | 1503.99 | -1503.99 |
| 04-dollar-limits-differ | 0.00 | 22082.14 |
| 05-supplement-at-max | 1504.00 | -1504.00 |
| 06-supplement-above-max-half-cent | 1504.00 | -1504.00 |
| 07-reduced-and-donations | 1168.70 | 1982.73 |
| 08-supplement-income-limit | 0.00 | 9778.43 |
| 09-earned-below-minimum | 0.00 | 0.00 |
| 10-earned-at-minimum | 1504.00 | -1504.00 |

Negative row 167 means a refund; positive means a balance owing.
