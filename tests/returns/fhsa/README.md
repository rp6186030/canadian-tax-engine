# FHSA returns for 2025 Saskatchewan

These eight invented returns use CPP- and EI-exempt employment with printed
zero earnings boxes, as in the workers benefit fixtures. Each person is
single with no dependants. No year has a transfer, withdrawal or excess
contribution. Each account remains within its participation period.

| Return | What to check |
| --- | --- |
| 01 | Opening alone ticks 68930 in Step 1. No deduction or later steps apply. |
| 02 | Same slip as 01, with a full deduction below the annual limit. |
| 03 | The full RRSP claim leaves $63,000.00 before the FHSA claim reduces taxable income to $55,000.00, crossing the $57,375.00 federal threshold. Schedule 7 page 1 directs the full RRSP claim straight to 20800. |
| 04 | The chosen deduction leaves $4,200.33 on row 58. |
| 05 | $3,000.00 of room increases the annual limit. The separate $1,800.00 unused contribution increases the deduction. |
| 06 | Three full years reach $24,000.00 on row 43. The lifetime limit cannot bind in 2025 under these conditions. |
| 07 | Prior unused contributions trigger Steps 2 and 3 even with zero new contributions. |
| 08 | The FHSA claim moves adjusted net income into the CWB phase-out range. Schedule 6 working income stays unchanged. |

Following [the issue decisions](https://github.com/rp6186030/canadian-tax-engine/issues/79#issuecomment-7996919116),
68930 is represented by the opening flag. Rows 30–32 are omitted. Without
transfers, rows 17–29 are zero, including variables H and the net transfer
amount. Row 32 is at least the printed $8,000.00 on row 30, so row 33 is
zero regardless of the unrequested 2024 carryforward. Variable F is zero,
leaving rows 35 and 36 at zero. The entry also omits the separate 2024
contribution figures on rows 7 and 8. Without a qualifying withdrawal they
are identical, so row 9 is zero even when 2024 contributions were positive.

The first pass used decimal arithmetic. A separate scratch script recomputed
all 1,088 amounts from the inputs in integer cents, including half-up rounding,
and checked the row identities and workings for completeness. Neither pass
uses engine output. Independent review is still required.

## Official sources checked 2026-12-23

- [Schedule 15, pages 1–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s15/5000-s15-25e.pdf) and [FHSA participation room](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/first-home-savings-account/contributing-your-fhsa.html)
- [T1, pages 3–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) and [Federal Worksheet, page 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf)
- [SK428, pages 1–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf)
- [Schedule 7, page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf) and [Schedule 6, pages 2–5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf)

When adding these returns, Opus left out three rows that are blank here (T1 25700 and 41600, and
row 2 of the line 34990 worksheet; each was written as zero). No other row or amount changed.
