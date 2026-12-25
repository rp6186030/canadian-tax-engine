# Multigenerational home renovation returns — 2025

Ten invented, independently calculated returns for issue #66. All use `"compare": "listed"`: the listed monetary lines cover Schedule 12, supporting income/tax amounts, and the refundable credit through T1 row 167 and the refund or balance owing. Every listed line has its own working. These are calculation fixtures, not filing advice.

The implementation branch and engine output were not consulted. Existing return files were consulted only for their input/JSON conventions. The first calculation used Python Decimal with explicit half-up rounding; a separately written integer-cent script recomputed all **481 monetary entries** directly from the inputs and printed form rules. Both scripts are outside the repository. No expected amount came from the engine.

## Sources

Official sources checked December 23, 2026, for **tax year 2025**:

- [5000-S12 E (25), all three pages](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s12/5000-s12-25e.pdf): eligibility and definitions; reimbursement adjustment; $50,000 limit per renovation; shared-claim room; aggregate qualifying expenditures and 14.5% refundable credit. All pages were rendered and inspected.
- [5000-R E (25), pages 3–8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf): employment income, net/taxable income, federal brackets and basic personal credit, and Step 6. All these pages were rendered and inspected.
- [5000-S8 E (25), pages 4–6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), rendered and inspected: actual base CPP split of 83.1933%, required base 4.95%, first additional 1%, and zero-difference Part 3b transfers. Cases 01 and 10 have base CPP $2,796.75 and enhanced deduction $565.00, with no CPP2 or overpayment. Existing S8 row/part naming follows the version-1 fixture convention.
- [T2204 E (25), page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf), rendered and inspected: 1.64% required premiums, $984 credit and no EI overpayment for cases 01 and 10.
- [5008-C E (25), pages 1–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf): Saskatchewan brackets, basic personal credit, renovation expenses and provincial tax. All pages were rendered and inspected.
- [5008-S12 E (25), page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s12/5008-s12-25e.pdf): ordinary $5,000 expense ceiling less the $1,000 base; rendered and inspected.
- [Saskatchewan tax information for 2025, line 58340](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html): eligible expenditures are not reduced by other tax credits or grants. Case 10 claims the same eligible costs federally and provincially; there is no invented prohibition on combining these credits. No third party paid the expenses directly.

Rounding follows the project decision in DECISIONS.md: nearest cent, half up, once per percentage calculation. Printed bracket constants are used as printed.

## Facts and naming

The claimant is 35, single, resident in Saskatchewan throughout 2025, with no dependants. Every return has one T4 and no interest income. Cases 01 and 10 have $60,000 employment income, ordinary full-year CPP of $3,361.75, EI of $984, pensionable and insurable earnings of $60,000, and $9,000 tax withheld. Other cases use CPP- and EI-exempt employment with printed zero boxes 24 and 26, following the explicit convention in the workers-benefit returns on codex/returns-65. They have $60,000 employment income except case 09, which has a $1,000 T4; none has tax withheld. The small T4 remains below the CWB working-income threshold. The qualifying older relatives are financially independent, and no dependant credit is claimed. The claimant is the qualifying relation and dwelling owner, not the older qualifying individual. Each positive renovation has a separate qualifying individual with no previous lifetime renovation claim, satisfies the secondary-unit and occupancy conditions, and was completed in 2025 with eligible post-2022 expenses. Case 06 concerns two separate qualifying renovations and dwellings. No costs are also claimed federally as medical or home-accessibility expenses. Case 09 uses savings to fund the renovation.

- Form name: `Schedule 12`.
- Repeated Step 1 rows 1–7 use `part: "Renovation 1"`, `"Renovation 2"`, etc., in input order, including for a single renovation. These identify the additional sheets requested by the printed form.
- Step 2 is unparted. Its row 8 uses the printed code `45354`; row 10 uses `10`. The instruction to transfer row 10 to T1 45355 does not make 45355 a field code on Schedule 12 itself.
- Row 9 is a percentage, not a money amount; 14.5% is stated explicitly in row 10's working.
- Unused reimbursement/shared-claim inputs are blank on the form and omitted. Calculated zero amounts are retained. Case 08's zero expenses are no claim, so it has no Schedule 12 rows and no T1 45355.
- Case 10 also uses the printed form name `Schedule SK(S12)` and its row numbers. The zero other-family-claim input is omitted.

## Cases

| Case | Qualifying expenditure total | MHRTC | T1 row 167 |
| --- | ---: | ---: | ---: |
| 01 — $49,999.99, one cent below cap | 49,999.99 | 7,250.00 | −6,691.94 refund |
| 02 — exactly $50,000.00 | 50,000.00 | 7,250.00 | 3,439.70 owing |
| 03 — $50,000.01, one cent above cap | 50,000.00 | 7,250.00 | 3,439.70 owing |
| 04 — $60,000 less $15,000 reimbursement | 45,000.00 | 6,525.00 | 4,164.70 owing |
| 05 — own costs $40,000; others claim $20,000 | 30,000.00 | 4,350.00 | 6,339.70 owing |
| 06 — two renovations | 55,000.00 | 7,975.00 | 2,714.70 owing |
| 07 — half-cent rounding | 10,001.00 | 1,450.15 | 9,239.55 owing |
| 08 — zero entered expenses | No claim | No claim | 10,689.70 owing |
| 09 — small T4, no tax | 50,000.00 | 7,250.00 | −7,250.00 refund |
| 10 — same costs also qualify provincially | 50,000.00 | 7,250.00 | −7,111.94 refund |

Case 05 distinguishes the printed rule `min(own net costs, 50000 - other claims)` from incorrectly subtracting other claims from the claimant's own costs. In case 06, the two row-7 amounts are $44,999 and $10,001. Rounding their credits separately would give $7,975.01; the printed aggregate-then-multiply rule gives $7,975.00. Case 07's unrounded credit is $1,450.145. Case 10's Saskatchewan claim is $4,000, reducing provincial tax by $420 without reducing the federal expense base.

Validation: `npm run typecheck` and `npx vitest run tests/returns/format.test.ts` passed. The existing format test scans only the original top-level return files, so no form allowlist edit was necessary. The separate second-pass script also checked all ten new files for duplicate line identities, permitted JSON keys, two-decimal amounts, nonempty workings and exact expected lines. No engine comparison was run, preserving independence from the implementation.

T4 revision: merged origin/main at `80fd23c7a52423c46df2eec3abc08db95ff141d9` before changing the fixtures. The no-T4 limitation is respected without changing any Schedule 12 input or expected row. Both arithmetic passes were rerun: Decimal first, then a separately written integer-cent pass checking every one of the 481 listed amounts. The latter also compared every Schedule 12 row with commit `bad53058955faacf7f8001f8929bc3b87484dbae` and confirmed byte-for-byte equality of those row objects. No engine comparison or implementation-branch access was used.
