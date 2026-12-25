# Northern residents deductions for 2025

Checked 2026-12-25 for [#186](https://github.com/rp6186030/canadian-tax-engine/issues/186). The forms below print “(25)”.

## Who can claim

Use the [CRA list of prescribed zones](https://www.canada.ca/taxes-northern-residents) and [Form T2222](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2222/t2222-25e.pdf), pages 1 and 5. Confirm at least six consecutive months of permanent residence in one or more zones, including time in 2025. The period can begin or end in 2025. A direct move between zones preserves it. Check temporary absences and special work sites with the CRA if unsure.

Leave `northernResidents` null for no claim. Answering no to `qualifies` gives an estimate without the deduction and a reminder that you can ask for a change once eligible. BrightTax takes confirmed days and zones. Keep names, addresses and dates for your own form.

## Residency and travel

- **Page 7, lines 1–13.** Count at most 365 basic days across both zones. For additional days you must maintain and live in the dwelling and be the only person claiming basic days there for that period. Each basic and additional day is $11.00 in A or $5.50 in B. Subtract the applicable part of T4 box 31 and T4A box 124 separately by zone, with a floor of zero in each. Page 1 excludes sites at least 30 km away. Include only sites less than 30 km from the nearest boundary point of a population centre of at least 40,000 people. Enter 0.00 for no reduction. Line 13 cannot exceed 20% of line 23600.
- **Pages 2–5 and 8, Charts A and B.** Group trips by traveller without names. Count at most two non-medical trips per traveller across all returns. Medical trips have no count limit. Each traveller has one $1,200.00 standard amount shared across all claims, or taxable travel benefits. Check other people’s allocations first. Enter your share per trip and others’ combined share per traveller. Confirm family eligibility, no duplicate claims, no entitlement to tax-free assistance, and no medical expense claim for the same costs.
- **Travel amounts.** Enter column 3 for the chosen method, eligible travel costs in column 4 and lowest return airfare in column 5. Calculate any simplified costs first. Follow page 3 notes 1–4 for timing, allocation, prices and attendants. BrightTax uses the lowest of the three amounts for each trip, adds the Zone A amounts and takes 50% of the Zone B total once. Line 16 does not depend on claiming days.
- **Slips.** [RC4120, codes 31–33](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4120/employers-guide-filing-t4-slip-summary.html), [T4A page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4a/t4a-fill-25e.pdf) and T2222 note 1 keep income in T4 box 14 and T4A box 028 once. The benefit ceiling uses T4 box 32 plus T4A box 028. You must identify the travel part of 028 and confirm medical benefits in 33 and 116 went only to eligible medical trips. BrightTax cannot identify those shares from the slips. Missing required entries, conflicting allocations or unconfirmed applicable conditions stop the estimate.

## Tax and minimum tax

T2222 lines 17 and 18 give line 19. [T1 page 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) puts it on 25500, row 66. It enters 25700 and reduces taxable income on 26000 for federal tax and [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf). It stays out of [T1A Part 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf) amounts B and E.

[T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) Part 1 row 1 uses signed taxable income. Row 62 adds 25500 to rows 63 and 78 before row 80 takes 50% of the combined deductions. Part 2 starts from 40400. Changes to credits flow through 33800, 34900 and 35000. A positive Part 5 row 11 stops the estimate. No T2222 row has another direct adjustment.
