# BrightTax · Canadian design preview

Double-click [index.html](index.html) with the files together. No server or internet is needed. Use invented entries. Nothing is sent or saved. Reload to clear the form. The [screenshots](screenshots/) show 24 views at 390 and 1280 px.

## Walkthrough

1. **Start** explains the current limits. **View sample result** opens the three fixed examples.
2. **About you** lists all 13 provinces and territories. Try June 1990, single, no dependants and Saskatchewan all year. Try Ontario to see why the estimate stops. Continue with blank fields for linked errors.
3. **Your slips** groups documents by purpose. Search by code, select T4 and set the count. Add RRSP if you have receipts or unused contributions. Only selected, supported types get entry steps. Other choices explain the gap immediately and block an estimate.
4. **T4** opens one tab per slip. Box 44 is visible. Blank and zero stay distinct for boxes 24 and 26. **RRSP** uses totals across receipts, the prior notice of assessment and your chosen deduction.
5. **Deductions and credits** opens only selected items. Check union dues and pension contributions against T4 boxes 44 and 20 without entering them twice. Unavailable claims stop the estimate.
6. **Remaining questions** requires all 20 answers. **Check entries** lets you edit each section. **Estimate** shows the balance, exclusions, checklist and source workings. Print gives a one-page summary by default. Select full workings to append every form.

## Question map

The five groups below use the exact wording from engine/input/scope.ts via examples.js. A Yes stops the covered path. For the sample, answer No throughout.

| Group | Question IDs in order |
| --- | --- |
| Work and income | selfEmployment, employmentIncomeNotOnT4, otherIncome, indianActExemptIncome |
| Savings and pensions | fhsaActivity, hbpOrLlpActivity, rrspTransfer, employerPrpp |
| Fees and deductions | tuitionAmounts, duesOutsideT4, otherDeductions |
| Credits and payments | advancedCwbPayments, otherFederalCredits, saskatchewanCredits, taxInstalments |
| CPP and other details | cppDisabilityPension, cpt30ElectionOrRevocation, cpt20Election, foreignPropertyReporting, diedIn2025 |

## Sources and design choices

Checked December 22, 2026 against the CRA [tax slips and contribution receipts index](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips.html) and [T2202 certificate](https://www.canada.ca/en/revenue-agency/services/forms-publications/forms/t2202.html). Picker descriptions are plain-language cues. The three unchanged tests/returns examples are 14-rrsp-partial ($1,351.63 refund), 04-middle ($7,004.09 owing) and 11-ei-one-dollar ($0.00). The signed sum uses T1 row 167. No tax math runs here.

The desk drawing uses spruce #076658, ink #162F30 and paper #FBFAF5. Georgia headings, system sans-serif text, tabular numbers, 12–24 px gaps and 48 px controls keep the form readable. The side list becomes a step count on small screens.

**For Raj** — Review the grouped picker, the single step for all T4s and the signed refund explanation. The Canada-wide design still limits estimates to supported Saskatchewan examples. Engine integration and approval remain separate.
