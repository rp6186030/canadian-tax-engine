# Independent 2025 Saskatchewan returns

These 18 invented form worksheets were worked from the CRA forms, without opening,
importing or running the engine, its tests, other agents' work or a tax service.
The source of each answer is the printed form instruction documented in `working`.
Scratch arithmetic assisted the calculations; a separate second pass started again
from each input, checked all 2,633 monetary entries using exact rational arithmetic,
and checked counts, the ratio and skipped Schedule 8 routes. Scratch files are not
committed. This is preparer checking, **not independent reviewer approval**.

All people are single, Saskatchewan residents throughout 2025, under 65, with no
dependants, Quebec income or income other than T4 employment. None makes a CPT20
election. These are scoped calculation fixtures: refundable benefits such as CWB
and other out-of-scope items are excluded, so they are not complete filing advice.
Some high-income slips deliberately put earnings above the printed form caps to
exercise those caps. Return 15 represents CPP- and EI-exempt employment with
printed zero boxes 26 and 24; box 28 is outside the permitted input format.

Each JSON has a description, inputs and ordered form entries. Missing T4 boxes
are blank; `"0.00"` is a printed zero. Money uses two-decimal text; signed results
retain their sign. Each entry identifies its form, applicable part, printed row
or five-digit T1/SK428 field, and readable working. Dependency worksheets appear
when needed; numbering stays in form order within each form/part. Unused claims
and explicitly skipped rows are omitted, with zero operands identified in workings.
Only the applicable refund or balance-owing field is entered; both are omitted
when the balance is zero. Refund fields show positive magnitudes, while T1 row 167
retains its sign.

S8 Part 2 A uses integer `count`. Only 5000-D1 line 30000 worksheet row 7 uses
`ratio`, e.g. `"31167.45/75532.00"`, in place of `amount`; it is exact row 5 divided
by row 6. Percentage-only rows are omitted, and their printed rates are cited in
the multiplication workings. DECISIONS.md governs nearest-cent, half-up rounding
and exact ratio precision. Printed bracket constants are copied, not reconstructed.
S7 is omitted in return 13 under its page-one instruction: all contributions are
deducted and no other completion trigger applies; T1 20800 contains the working.

Sources checked **2026-12-22** against the saved official 2025 PDFs and page text:

- [T1, 5000-R](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf), pages 3–8.
- [Federal worksheets, 5000-D1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf), pages 3 and 7.
- [Schedule 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf), pages 1–4.
- [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf), pages 1 and 3–6.
- [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf), page 1, including footnote (1).
- [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf), pages 1–3.

The in-scope printed rates, brackets and constants agree with the data files.
The line map does not spell out S7's page-one skip condition; the fixtures follow
the form. No other form/data disagreement was found in the calculations used here.

| Return | Main coverage | Outcome |
| --- | --- | --- |
| 01-no-tax | One slip, low income, no tax payable | Refund $250.00 |
| 02-low-rounding | Low income, first federal/SK brackets, cent rounding | Owing $2,384.57 |
| 03-federal-boundary | Taxable income exactly $57,375.00; EI excess $0.06 not transferred | Refund $87.46 |
| 04-middle | Third federal and second SK brackets | Owing $7,004.09 |
| 05-reduced-bpa | Fourth federal/third SK brackets; exact BPA ratio | Owing $16,110.28 |
| 06-high | Fifth federal bracket, minimum BPA | Owing $17,221.21 |
| 07-multiple-overpaid | Two slips, base/first CPP, CPP2 and EI overpayments | Refund $652.35 |
| 08-cpp-short | Part 3b negative base/first CPP, no surplus transfers | Refund $803.36 |
| 09-cpp2-short | Part 3b skips 31–35/38–42; negative CPP2 | Owing $1,287.57 |
| 10-ei-under-2000 | EI earnings $1,999.99; footnote (1) zero | Refund $32.80 |
| 11-ei-one-dollar | EI overpayment exactly $1.00 not transferred | Nil $0.00 |
| 12-rrsp-limit | RRSP limited by limit; blank 24/26 use 14 | Refund $1,375.47 |
| 13-rrsp-contributions | RRSP limited by contributions; RPP, dues, pension adjustment | Refund $1,891.44 |
| 14-rrsp-partial | Chosen RRSP amount, carryforward; second federal bracket | Refund $1,351.63 |
| 15-deductions-exceed | Negative 23400; zero net/taxable income; printed zero/exempt earnings | Refund $30.00 |
| 16-turned-eighteen | June birthday, six CPP months, underpaid CPP and EI | Refund $137.83 |
| 17-cpp-surplus-transfer | Part 3b row 46 transfers surplus toward CPP2 | Owing $1,265.82 |
| 18-cpp2-surplus-transfer | Part 3b rows 35/42 allocate CPP2 surplus | Owing $1,224.56 |

Input history: commit `94f9b68` supplied 01–16 with empty lines. Commit `be3c52f`
corrected return 03 income/boxes 24 and 26 to $57,919.19 and box 16 to $3,237.94
to hit the intended boundary, and added 17–18 with empty lines. No other inputs
changed after that initial input push.

`format.test.ts` checks structure and named coverage only; it neither imports the
engine nor recalculates tax. Run `npx vitest run tests/returns` and
`npm run typecheck`. The coordinator runs the full engine suite separately.

## Returns for items added after version 1

Each item has its own folder, such as `tests/returns/sk-political/01-all-three-tiers.json`, so
several agents can add returns side by side. `engine.test.ts` finds them on its own.

- Same shape as above: `description`, `input`, `lines`. `input` may also hold the item's own
  entries, named and shaped as its issue says. Leave out what the person does not have.
- When minimum tax is due and T691 Part 2 line 7 is negative, use
  `"expect": "MINIMUM_TAX_NEGATIVE_BASIC"` as in `minimum-tax/08-negative-taxable-owed.json`.
  The test checks the reason and skips the amounts in `lines`.
- At least one return per item is complete: every form line, as in the 18 above.
- Others may add `"compare": "listed"`. Then only the lines written down are compared. List every
  line the item changes, all the way to T1 line 167.
- The author works from the CRA form only, and never opens the engine or another agent's answers.
