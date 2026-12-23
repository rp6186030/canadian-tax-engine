# Interest: independent 2025 returns

Prepared for issue #44 from CRA forms, without accessing the engine, its tests or
other agents' answers. Return 01 is complete; the others use `compare: "listed"`
and list every changed line through T1 row 167. Original invented returns 02, 03
and 05 supply unchanged facts and lines. All taxpayers are single, under 65 and
Saskatchewan residents throughout 2025. Sources and amounts are invented; all
investment income is Canadian, from their own funds and unrelated sources.
Box 27 is absent (Canadian dollars), and `hasOtherBoxesOrCodes` is false.

Sources checked **2026-12-22**:

- [5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf): page 1 line 12100, page 3 basic personal amount, page 7 top-up credit, page 8 political credit.
- [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 3–8; [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), pages 1–3.
- [T5 slip information](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t5-slips/t5-statement-investment-income-slip-information-individuals.html) and [T5 guide](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4015/t5-guide-return-investment-income.html): boxes 13, 14 and 30 feed line 12100; foreign currency, other investment categories and other boxes are not exercised here. Three web lookups covered the search and these two pages; the whole task used five including the Saskatchewan PDF retrievals.
- [T1206](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1206/t1206-25e.pdf), pages 1–2, and [T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf), pages 1 and 3–5, for scope screening.

Return 02 has two T5s using all three allowed amount boxes, with box 14 representing
unrelated insurance income and box 30 bank-issued linked-note deemed interest
without a separate capital gain or loss. Its $12.34 credited interest, $45.67 tax
refund interest and $49.99 unslipped bank interest are separate amounts, not also
on either slip. Rows for absent entries, including prior-year income, are omitted.
Only interest on the tax refund is income, not the refund principal.

Scope check: T1206 can apply to debt interest at any age in the circumstances
described on page 1, so “interest” alone does not prove the absence of TOSI. These
adult fixtures have no related-business income; bank deposits are also expressly
excluded debt obligations. No fixture has T3/T5013 income, dividends, royalties,
foreign income, prior-year reporting, AMT carryover or other blocked facts.

For these facts, interest does not create AMT payable. All but return 05 remain
below T691's $177,882 basic exemption even after the 50% enhanced-CPP add-back.
For return 05: adjusted taxable income is $209,299.82 + 50% × $1,074.00 =
$209,836.82; less $177,882.00 gives $31,954.82. At 20.5%, gross minimum amount
is $6,550.74; subtract 50% × $3,098.91 = $1,549.46 to get $5,001.28, well below
ordinary federal tax of $42,507.83. This screens these invented facts, not every
possible future interest return.

| File | Coverage | Outcome |
| --- | --- | --- |
| 01-one-t5-complete | One T5 box 13 $125.43; complete return | Owing $2,415.93 |
| 02-several-t5s-other-interest | Two T5s plus credited, refund and unslipped interest; total $1,836.35 | Owing $2,843.65 |
| 03-cross-federal-bracket | $0.01 interest moves taxable income from $57,375.00 to $57,375.01 | Refund $87.46 |
| 04-cross-sk-bracket | $23,726.65 interest moves taxable income to $53,463.01 | Owing $8,316.24 |
| 05-interest-reduces-bpa | $250.37 interest reduces BPA to $15,467.22 using exact ratio | Owing $16,219.96 |
| 06-interest-and-both-political | $125.43 interest, federal contribution $400.01, SK contribution $750.01 | Owing $1,640.92 |

DECISIONS.md controls half-up cent rounding and exact BPA ratio precision. The
second-pass verification and test results for all 24 new returns are recorded in
[the political README](../political/README.md). These are scoped calculation
fixtures; refundable benefits and other unimplemented items remain excluded.
