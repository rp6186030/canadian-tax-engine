# Minimum-tax screening, 2025 Saskatchewan

Invented single residents, under 65, with one T4 and eligible dues. These answers were worked from CRA forms, without reading or running the engine to obtain an answer. The ordinary-return entries reuse our original fixture format. Each accepted case is complete and includes its T691 calculation in the description; each refused case has `expect: "MINIMUM_TAX_OWED"` and only T691 working in `lines`. The positive Part 5 row 11 is a screening result, not a completed return or a balance owing.

Sources checked December 22, 2026: [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), [federal worksheets](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), and [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf). Saved PDF pages were inspected visually, including the T691 subtraction signs missing in extracted text. T691 pages 1–6 and 8 cover the relevant parts; no foreign-income calculation on page 7 applies. No new web lookup was needed for a form.

T691 uses signed taxable income before the T1 zero floors, adds back half of dues plus enhanced CPP, and compares the minimum amount with ordinary federal tax. Percentage products are rounded separately to cents, half up. Pure percentage rows 79 and 96 are cited in the multiplication working rather than represented as money. Prior-loss rows 39–40 and non-resident surtax rows are skipped where directed. All other adjustment items are absent, and there is no minimum-tax carryover.

| File prefix | Income | Dues | Result |
| --- | ---: | ---: | --- |
| 01 | 600,000.00 | 376,770.18 | Accepted; balance 71,851.58 |
| 02 | 600,000.00 | 376,770.19 | Refused; minimum tax owed 0.01 |
| 03 | 600,000.00 | 376,770.20 | Refused; minimum tax owed 0.01 |
| 04 | 1,000,000.00 | 591,264.28 | Accepted; balance 158,812.04 |
| 05 | 1,000,000.00 | 591,264.29 | Refused; minimum tax owed 0.01 |
| 06 | 1,000,000.00 | 591,264.30 | Accepted again; balance 158,812.03 |
| 07 | 1,000,000.00 | 591,264.32 | Refused again; minimum tax owed 0.01 |
| 08 | 600,000.00 | 650,000.00 | Refused; signed taxable income −51,074.00; minimum tax owed 18,201.67 |
| 09 | 100,000.00 | 120,000.00 | Accepted; signed taxable income −21,074.00; no tax, stop at T691 row 95 |
| 10 | 600,000.00 | 1,000.00 | Accepted; ordinary dues; balance 249,187.57 |
| 11 | 1,000,000.00 | 900,000.00 | Refused; minimum tax owed 60,934.20 |
| 12 | 600,000.00 | 500,000.00 | Refused; minimum tax owed 19,934.20 |

Cases 01–03 and 04–06 bracket the first positive minimum-tax amount by one cent of dues. Rounding is significant: at one million dollars, the next cent after the first positive result returns to zero. The descriptions retain every intermediate product needed to check this. The slip amounts include maximum CPP, CPP2 and EI, so these do not reproduce the issue's illustrative numbers with different payroll entries.

A second pass began from input amounts using exact rational arithmetic independently of the transcription. It checked 719 ordinary-return monetary entries, 910 T691 monetary entries, accepted-case screening descriptions, and the 100 cent values immediately before each first positive boundary. Scratch arithmetic was not committed. The repository test suite is run separately; it currently reads only the top-level returns.
