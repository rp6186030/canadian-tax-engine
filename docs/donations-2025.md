# Donations and gifts, 2025 — issue 47

Built from the printed 2025 CRA forms, checked **2026-12-23**. This is an implementation note, not independent approval. No independent donation return fixtures were read or changed.

## Source register

| Source | Rows checked | Use |
| --- | --- | --- |
| [Schedule 9, 5000-S9 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s9/5000-s9-25e.pdf) | Both pages, letters A–H and rows 1–23 | Eligible gifts, net-income limit, credits, carryforward periods and January–February 2025 double-claim exclusion |
| [Federal Worksheet, 5000-D1 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) | Page 7, Line 34990 worksheet | Row 2 must use Schedule 9 row 22, not the full donation credit |
| [T1, 5000-R E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) | Page 6, rows 115–118 | Line 34900 label and inclusion in line 35000 |
| [SK428, 5008-C E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) | Page 2, rows 54–57 | Provincial donation credit and its total |
| [T691 E (25)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) | Pages 2, 3, 5, 6 and 8 | Property-gift exclusions and the existing minimum-tax check |
| [P113, Gifts and Income Tax 2025](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/p113/p113-gifts-income-tax.html) | Qualified donees; ecological/cultural gifts; carrying forward tax credits | Eligible receipt amounts, certifications, recipients, older gifts first and non-refundable treatment |
| [T4 slip, box 46](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t4-slips/t4-statement-remuneration-paid.html) | Box 46 in the saved CRA page, showing the T4 slip (25) | Add payroll donations to Schedule 9 line 1 |

The PDFs were rendered and visually inspected, as well as read as text. The saved CRA files were read only. One web lookup was used: P113, whose live heading was explicitly **Gifts and Income Tax 2025 / P113 (E) Rev. 25**. Other sources came from the saved 2025 package. No 2026 rates were used.

## Data values

| Jurisdiction and data ID | Value | Source row |
| --- | --- | --- |
| federal:donationsNetIncomeLimitRate | 75% | Schedule 9 page 1, row 6 |
| federal:donationsFirstBand | $200.00 | Schedule 9 page 1, row 13 |
| federal:donationsHighIncomeThreshold | $253,414.00 | Schedule 9 page 1, row 18 |
| federal:donationsHighRate | 33% | Schedule 9 page 2, row 20 |
| federal:donationsMainRate | 29% | Schedule 9 page 2, row 21 |
| federal:donationsFirstRate | 14.5% | Schedule 9 page 2, row 22 |
| saskatchewan:donationsFirstRate | 10.5% | SK428 page 2, row 54 |
| saskatchewan:donationsMainRate | 14.5% | SK428 page 2, row 55 |

The existing top-up values remain $8,319.38 and 3.45% (5000-D1 page 7, rows 4 and 6). No other existing rate value changes. All new values have a source and check date in the jurisdiction JSON and direct form-value tests in `tests/data/donations-2025.test.ts`.

## Supported entries and known limits

- The issue's six-field donation entry shape is unchanged. `null` means no separate claim. Missing entries are invalid. Each amount must be non-negative, two-decimal text; the old ecological portion cannot exceed the ecological/cultural total.
- T4 box 46 is optional, adds to Schedule 9 line 1, and carries a warning against entering it again. It is included even if the separate donation claim is null.
- Money and other gifts that are not capital property are supported as eligible amounts chosen for 2025. Ecological and cultural amounts are **unused eligible gifts from earlier years only**, still within their carryforward period. The old ecological field is part of the total; 2014 gifts are already outside the ten-year period in 2025.
- Per the coordinator's scope clarification, **all current-year gifts of capital or depreciable property are blocked**, including ecological land and cultural property. Their dispositions may require capital-gain, recapture or T691 calculations that this item cannot perform. Lines 33700, 33900 and Schedule 9 row 7 remain blank. This is a BrightTax scope limit, not a CRA disallowance.
- Gifts to United States charities, shared spouse/partner claims, and claims failing the stated receipt, recipient, certification or carryforward conditions also stop the estimate. The mandatory narrowed `questions.donations` question supplies the condition confirmation without adding a field: yes means a blocked condition applies or eligibility is uncertain.
- The exported amount questions explain the evidence and eligibility conditions. Warnings explain that the credit is non-refundable and claiming more than usable tax can waste it; eligible unclaimed gifts may be saved within the applicable five-/ten-year period. This item does not optimize claims or keep a year-by-year carryforward ledger.

## Minimum tax

- **T1 34900** is named in T691 Part 1 row 99: 80% of the donation credit. It was already marked `used`. Schedule 9 row 23 is now written under that exact T1 line.
- **T1 35000** is named in T691 Part 2 row 2. It was already marked `used`; the total now includes the full donation credit and line 34990.
- **T1 34990** is not separately named in T691. It changes Part 2 through line 35000. No amount from Schedule 9 is added to T691 row 98, which still uses only T1 33800.
- SK428 rows 54, 55 and 58969 do not change the federal T691 check. The federal check runs before SK428.
- Current gifts of securities or other capital property can change T691 Part 1 rows 15–26 (including the T1170 amounts in rows 24–26), and security-option gifts can change row 31. These gifts remain blocked. Eligible prior-year gift carryforwards do not introduce a current disposition.
- No `stops` line was activated and no T691 arithmetic was changed. Comments on the existing `used` entries identify these connections.

Tests prove both the row connections and a full-return refusal. With invented pay of $1,000,000.00, union dues of $593,751.16 and no CPP/EI contributions, regular tax and the T691 minimum are both $106,514.04 before donations. A $200.00 donation reduces regular tax by $29.00, but the T691 minimum by only $23.20, making minimum tax owed. `calculateReturn` returns only an unsupported reason, with no result or refund/balance. A separate synthetic worksheet test proves that any top-up also reaches T691 through line 35000.

## Verification

The donation tests cover both sides of the first band, net-income cap and high-income threshold; the old ecological reduction and floor; zero net income; all categories and multiple payroll slips; invalid and blank entries; privacy of messages; full labels, workings and sources for every new line and each wording branch; top-up boundaries; final refund/balance effects; and the non-refundable floor. Expected arithmetic is stated beside the tests from the CRA rows and was cross-checked using independent Decimal arithmetic, not captured engine output.

The existing federal-credit ledgers remain unchanged. The added zero-claim tests compare every returned line, outcome and checklist across null, omitted/blank/zero T4 box 46 and all-zero donation fields. At the original build checkpoint, the sole expected full-suite failure was the coverage check awaiting the independently prepared T1 34900 and SK428 58969 test returns. Those returns were subsequently added by the coordinator. Independent approval remains required.

## Extra-check corrections, 2026-12-23

Addressed [the extra Codex review](https://github.com/rp6186030/canadian-tax-engine/issues/47#issuecomment-7983050271) after pulling the branch through `0feea8a`. No calculation or rate was changed. The return fixtures were not manually opened or modified.

**Gift-year ecological eligibility.** The question now separates gifts made on or before March 21, 2017 (including 2015 carryforwards) from those made on or after March 22, 2017. Gift-specific approval for municipal/public-body recipients and exclusion of private foundations apply only to the latter group. Charities still require approval for the gift, and environmental protection must be one of their main purposes in the Minister's opinion. The question names the Minister or designated person as the approver and refuses uncertain eligibility through the existing yes/no gate. Sources checked 2026-12-23:

- [Finance Canada, October 2017 explanatory notes, clause 43, ITA 118.1(1)](https://fin.canada.ca/drleg-apl/2017/bia-leb-1017-n-eng.html): both recipient changes apply after March 21, 2017.
- [Finance Canada, August 2014 legislative text, definition of total ecological gifts, paragraph (b)](https://fin.canada.ca/drleg-apl/2014/ita-lir-0814-l-eng.html): the registered charity's environmental purpose and approval for the gift.
- [P113 2025](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/p113/p113-gifts-income-tax.html): current recipient and certification rules, and the instruction to use the gift-year rules for earlier gifts.

**Ordinary recipients before answering.** The four Schedule 9 categories are now explained before the stop question, including CRA registration, foreign universities ordinarily having Canadian students, and registered foreign charities having received a Canadian government gift. The question links to the [CRA recipient lists](https://www.canada.ca/en/revenue-agency/services/charities-giving/list-charities/list-charities-other-qualified-donees.html), checked 2026-12-23, which also link to the charity register. It explains the governments/UN exception to listing. Recipient checks, ecological/cultural conditions, entry instructions and the final stop question are separated into paragraphs.

**Oversized totals.** A small input-validation hook calls `checkDonationTotals` after all individual fields have parsed successfully. Exact `BigInt` addition checks the five independent donation amounts and every T4 box 46; line 34210 is a subset and is not added again. A total beyond the integer-cent storage range produces an `invalid` result at the field that crosses the limit, with a fixed message containing no typed value. This is a storage constraint, not a CRA limit. Calculation functions remain byte-for-byte unchanged.

**Verification.** `npm test` passes typechecking and all **1,256 tests**. New cases cover the two reported overflow reproductions, payroll/manual combinations, multiple payroll-only slips, the exact storage boundary and the ecological subset. Whole-instruction assertions cover the 2015/March 21/March 22 distinction, mandatory municipal approval after the change, mandatory cultural certification, the prior-claim prohibition, exclusion of 2014 gifts, and the instruction not to repeat T4 box 46. In a separate temporary copy containing only engine code, data and the donation unit test, each of the review's six surviving mutation types was introduced independently: **all six now fail assertions**, while the unmodified isolated baseline passes.

Research for this correction used seven browser calls, including two search queries. Four official source pages supplied the rules above; attempts to retrieve the older P113 PDF and reopen the historical Finance page failed, so neither failed response was used as evidence. No rule was taken from a non-government search result.
