# Volunteer, educator and instalment returns (2025)

Thirteen invented returns worked from CRA forms, without opening engine code or tests or other agents answers. Case 01 is complete; the rest compare listed changed lines through T1 row 167. Original returns 01 and 02 supply unchanged lines. The separate second pass checked every one of 392 monetary entries with exact rational arithmetic, plus the CPP month count. Scratch arithmetic is not committed. npm test passed: 20 files, 721 tests, including typecheck.

Sources checked 2026-12-22: T1 5000-R pages 6 and 8 and SK428 5008-C page 2 were rendered and visually inspected. Their PDFs are saved in the authorized private CRA folder. The saved 5008-PC volunteer section supplies the three Saskatchewan amounts. Federal claims are 6000.00 and Saskatchewan claims 3000.00; the medical-first-responder claim has no federal amount. Educator expenses are capped at 1000.00 and refundable at the printed 25%.

- [T1 PDF](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf)
- [SK428 PDF](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf)
- [Saskatchewan guide](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html)
- [Federal volunteer conditions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31220-volunteer-firefighters-amount-line-31240-search-rescue-volunteers-amount.html)
- [Educator conditions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/lines-46800-46900-eligible-educator-school-supply-tax-credit.html)
- [Instalments](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-47600-tax-paid-instalments.html)

Six web lookups were used (four searches and two opened official pages). Eligibility is confirmed in each description: firefighting and search/rescue hours may be combined, but hours performing the same or similar paid duties for that organization cannot count. Medical-first-responder cases satisfy the provincial authority and activity requirements and do not qualify for federal VFA/SRVA. There is no exempt pay. Per corrected issue 45, educator meetsConditions confirms all educator and expense conditions; expenses are the eligible total after repayments, without duplicate claims.

These are supported numeric fixtures. Under-200-hours, exempt-pay and failed-condition cases must give a reason and no result under issue 45; they are not numeric-return fixtures. No new rejection-result schema was invented. Zero/null entries and cents are exercised; integer hour eligibility cannot be represented to one cent. The supplied cases span exactly 200 and 201 hours. All have adjusted taxable income below the 177882.00 basic AMT exemption (T691 page 5), even after its 50% enhanced-CPP add-back; these claims do not add AMT income. No AMT or carryover applies to these fixtures. Refundable benefits outside scope remain excluded.

| Return | Outcome |
| --- | --- |
| 01-firefighter-educator-instalments | Refund $550.72 |
| 02-search-rescue-combined-hours | Owing $1199.57 |
| 03-medical-first-responder | Owing $2069.57 |
| 04-educator-below-cap | Owing $2134.57 |
| 05-educator-at-cap | Owing $2134.57 |
| 06-educator-above-cap | Owing $2134.57 |
| 07-educator-refundable-low-income | Refund $500.00 |
| 08-volunteer-both-tax-floors | Nil $0.00 |
| 09-instalments-equal-balance | Nil $0.00 |
| 10-instalments-cent-above-balance | Refund $0.01 |
| 11-null-entries | Owing $2384.57 |
| 12-educator-one-cent | Owing $2384.57 |
| 13-volunteer-above-hours-boundary | Owing $1199.57 |
