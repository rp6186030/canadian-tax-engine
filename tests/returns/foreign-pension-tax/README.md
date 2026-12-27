# Foreign pension tax for 2025

Twelve invented returns cover the eight examples in the approved #278
contract. Each filer is single, 63 and a full-year Saskatchewan resident.
All amounts are in Canadian dollars. The confirmed exemption, qualifying
tax and refund amounts are facts of each example. There is no pension
split, regional tax, business foreign tax, prior minimum-tax carryover,
Canadian withholding or instalment. [Approved contract](https://github.com/rp6186030/canadian-tax-engine/issues/278#issuecomment-8106817395)

The files end in `.json.pending`. Both return discovery and the mixed
check select files ending in `.json`. When #278 joins main, rename each
file to remove `.pending` and run the engine comparison. The files already
use the existing listed-lines format. This preparation used the forms
and exact arithmetic. It did not compare any of these cases with the engine.

| Return | Main check | T1 40500 | SK428 row 70 | Settlement |
| --- | --- | ---: | ---: | ---: |
| [01](01-pension-below-basic.json.pending) | Below both basic amounts | $0.00 | $0.00 | Nil |
| [02](02-us-treaty-limit.json.pending) | U.S. treaty limit, then federal and provincial credit limits | $631.84 | $380.17 | Owing $2,231.90 |
| [03](03-us-final-tax.json.pending) | The full final tax fits federally after a U.S. refund | $804.15 | $0.00 | Owing $29,050.76 |
| [04](04-german-partial-exemption.json.pending) | Partial German exemption, unused tax and no pension-tax deduction | $1,402.45 | $942.63 | Owing $5,629.97 |
| [05a](05a-us-direct-investments.json.pending) | Same-country pension, direct dividends and source-exempt interest | $1,660.66 | $48.99 | Owing $11,887.80 |
| [05b](05b-us-t3-investments.json.pending) | Same income and tax through T3 allocations | $1,660.66 | $48.99 | Owing $11,887.80 |
| [06a](06a-two-countries-200.json.pending) | Two countries pooled at $200.00 | $200.00 | $0.00 | Owing $6,290.68 |
| [06b](06b-two-countries-over-200.json.pending) | Separate sheets at $200.01 | $200.01 | $0.00 | Owing $6,290.67 |
| [06c](06c-third-country-no-tax.json.pending) | Untaxed third-country income enters the denominator only | $200.01 | $0.00 | Owing $6,658.99 |
| [07](07-exempt-and-social-security.json.pending) | Fully Canada-exempt pension and U.S. Social Security withholding excluded from both credit inputs | $283.28 | $52.19 | Owing $15,947.73 |
| [08a](08a-minimum-tax.json.pending) | Special federal credit and Saskatchewan credit when minimum tax applies | $4,082.27 | $2,306.89 | Owing $59,188.05 |
| [08b](08b-lower-gain.json.pending) | Same pension and tax with a lower share gain and no minimum tax owed | $3,758.52 | $2,169.82 | Owing $44,710.92 |

## T2209 notes 1–4

Note 1 keeps eligible tax after refunds and treaty exclusions. In 02 the
15% U.S. periodic-pension ceiling limits $2,002.65 of withholding to
$1,501.99. In 03 the final $804.15 is lower than the ceiling. In 04 the
confirmed $3,002.77 is tax on the $15,002.91 taxable remainder of the
German pension. Of that eligible tax, $657.69 remains after both credits.
There is no line 23200 pension deduction. In 07 neither the $902.19
French withholding nor the $537.19 U.S. Social Security withholding
enters line 43100. Article 18(1) of the France treaty applies to this
French pension for past employment, and Article XVIII(5)(a) of the U.S.
treaty applies to the Social Security. [T2209 note 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf#page=4) · [U.S. treaty](https://www.canada.ca/en/department-finance/programs/tax-policy/tax-treaties/country/united-states-america-convention-consolidated-1980-1983-1984-1995-1997-2007.html) · [German social security credit](https://www.canada.ca/en/revenue-agency/services/tax/international-non-residents/competent-authority-agreements-notices/german-tax-court-ruled-favour-a-canadian-recipient-german-social-security-pension.html) · [France treaty](https://www.canada.ca/en/department-finance/programs/tax-policy/tax-treaties/country/france-convention-consolidated-1975-1987-1995-2010.html)

Notes 2 and 3 remove treaty-exempt income from the foreign numerator and
subtract the Canadian treaty deduction from the worldwide denominator.
In 04, line 43300 is $15,002.91 and the denominator is $51,021.28. In 05,
the $503.19 of source-exempt bank interest stays on T1 line 12100 and in
the worldwide denominator. In 06c, $1,473.29 of French interest stays
in the worldwide denominator and there is no French credit sheet. In
07, line 11500 includes both pensions, line 25600 deducts $10,833.36,
and line 43300 includes only $2,236.47 of U.S. dividends. [T2209 notes 2–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf#page=4)

Note 4 uses line 42900 plus the Canadian dividend tax credit. The
05 cases deliberately include a $53.27 Canadian credit. The basic
federal tax used for the foreign limit is $8,205.34. Multiplying it by
$14,094.65 divided by $69,641.67 gives $1,660.66. Other note 4
adjustments do not apply. [T2209 note 4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf#page=5)

## Minimum tax and source differences

- 08a uses a $369,131.57 Canadian gain and a $20,031.27 German
  occupational pension. T691 Part 4 row 6 is $4,106.41, below the
  $4,669.79 weighted tax on row 9. The resulting special credit is
  $24.14 higher than the regular credit. Part 5 row 11 is $319.04.
  T2036 row 2 uses the $4,106.41 special credit. SK428 row 68 adds
  $171.59, and T691 Part 8 row 17 carries $327.09 into 2026. The
  lower $302,147.53 gain in 08b leaves Part 5 row 11 at zero.
  [T691, pages 5–10](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) · [T2036, page 2 note 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2036/t2036-25e.pdf#page=2)
- The CRA web instructions for line 40500 name T2209 row 12. The
  printed T2209 pages 1 and 3 say row 13. Both give the same amount
  here because there is no business foreign credit. The fixtures use
  the printed row 13. [CRA line 40500](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-40500-federal-foreign-tax-credit.html) · [T2209, page 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2209/t2209-25e.pdf#page=3)
- T691 page 7 Part 4 row 2 asks for income on which tax was paid.
  Folio S5-F2-C1 paragraph 1.71 describes income by country for which
  the person paid foreign tax. The two readings could produce
  different row 6 limits with untaxed income from the same country.
  In 08a all German income bears eligible tax, so both readings agree.
  [T691, page 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf#page=7) · [Folio S5-F2-C1, paragraph 1.71](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-5-international-residency/folio-2-foreign-tax-credits-deductions/income-tax-folio-s5-f2-c1-foreign-tax-credit.html)
- Printed T2036 page 1 says that when the federal credit uses all
  foreign tax, the provincial form is unnecessary. Returns 03 and
  06 omit it. The contract allows displaying zero provincial rows.
  Both conventions produce zero Saskatchewan credit.
  [T2036, page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2036/t2036-25e.pdf#page=1)

The 2025 form edition and relevant pages were checked on December 26,
2026. A second pass used integer cents and exact fractions to verify
the credit limits, settlements and applicable minimum-tax carryover.
[T1, pages 3–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) · [Schedule 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf) · [Federal Worksheet](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) · [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf)
