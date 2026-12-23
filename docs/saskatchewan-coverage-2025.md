# Saskatchewan coverage list, 2025

**Author:** Agent: Sonnet
**Reviewer:** Codex
**Issue:** #35
**Date checked:** 2026-12-22 (all sources)

This lists what a 2025 Saskatchewan resident's return can include beyond basic tax, so the work can be split into issues. It is a list only. Federal items are in issue #33 and are named here only where a Saskatchewan line needs one first.

## How to read the tables

- **Line:** the printed row number, with the five-digit code in brackets where the form prints one.
- **Printed name:** the form's wording. Dollar amounts and percentages printed beside it are left out, because this list holds no rates. Long instructions are shortened.
- **Slips or receipts:** only what the opened sources name. "None named" means they name none, not that none exists.
- **Federal line first:** the line of the federal return (or federal form) that must exist before this line can be worked out. "None" means no federal line is needed. "Via line N" means it only needs what line N of this form needs.
- **Covered today:**
  - **yes:** the SK428 step for this row is fully built. Whether the federal line that feeds it is complete for every kind of return (line 26000, 30800, 31200) is tracked in #33.
  - **partly:** the engine works out the row from the covered items only. At least one other item that can feed it is not built.
  - **no:** not built.

For the returns the engine accepts today, a "partly" row is meant to be complete: the input checks in `engine/input/scope.ts` are meant to stop the other cases. Coverage was read from `engine/saskatchewan/tax.ts` and `scope.ts`. This task did not test whether every case is in fact stopped.

## Sources

| ID | Source | Link |
| --- | --- | --- |
| C | Form SK428, 5008-C E (25) | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf |
| D | Worksheet SK428, 5008-D E (25) | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf |
| TC | Form SK479, 5008-TC E (25) | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-tc/5008-tc-25e.pdf |
| S2 | Schedule SK(S2), 5008-S2 E (25) | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s2/5008-s2-25e.pdf |
| S11 | Schedule SK(S11), 5008-S11 E (25) (saved copy) | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s11/5008-s11-25e.pdf |
| S12 | Schedule SK(S12), 5008-S12 E (25) | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s12/5008-s12-25e.pdf |
| PC | Saskatchewan tax information for 2025, 5008-PC (page date 2026-01-20) | https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html |
| PKG | Saskatchewan 2025 package page (page date 2026-01-20) | https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan.html |
| R | Form RC360 E (25) | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/rc360/rc360-25e.pdf |
| M | Form T1279 E (25) | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1279/t1279-25e.pdf |
| F | Form T1237 E (25) | https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1237/t1237-25e.pdf |
| B | CRA, Province of Saskatchewan benefits (page date 2026-11-30) | https://www.canada.ca/en/revenue-agency/services/child-family-benefits/provincial-territorial-programs/province-saskatchewan.html |

C, PC and PKG were read from the saved copies in `/tmp/cra-audit-2025-CkpIWK/`.

## Form SK428, Part A: tax on taxable income

| Line | Printed name | Form | Slips or receipts | Federal line first | Covered today | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Taxable income from line 26000 of your return | SK428 | None | 26000 | yes | |
| 2 | Amount from line 1 | SK428 | None | 26000 | yes | Column depends on line 1. |
| 3 | Amount subtracted in the column (no printed label) | SK428 | None | None | yes | Rate data. |
| 4 | Line 2 minus line 3 (cannot be negative) | SK428 | None | 26000 | yes | |
| 5 | Percentage in the column (no printed label) | SK428 | None | None | yes | Used by line 6. Not shown as its own result row. |
| 6 | Line 4 multiplied by the percentage from line 5 | SK428 | None | 26000 | yes | |
| 7 | Amount added to line 6 (no printed label) | SK428 | None | None | yes | Printed constant. |
| 8 | Saskatchewan tax on taxable income (line 6 plus line 7) | SK428 | None | 26000 | yes | Goes to line 58. |

## Form SK428, Part B: non-refundable tax credits

The box "Internal use 56070" is printed at the top of Part B. It has no row number, the taxpayer enters nothing there according to its label, and the engine does not use it.

| Line | Printed name | Form | Slips or receipts | Federal line first | Covered today | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| 9 (58040) | Basic personal amount | SK428 | None | None | yes | |
| 10 (58080) | Age amount (born 1960 or earlier) | SK428, Worksheet | None named | 23600 | no | Engine stops anyone 65 or older. |
| 11 | Base amount (spouse or common-law partner) | SK428 | None | None | no | |
| 12 | Spouse's or common-law partner's net income from line 23600 of their return | SK428 | Partner's return | Partner's 23600 | no | |
| 13 (58120) | Spouse or common-law partner amount (line 11 minus line 12) | SK428 | None named | 30300 rules; partner's 23600 | no | PC: same conditions as line 30300. |
| 14 | Base amount (eligible dependant) | SK428 | None | None | no | |
| 15 | Eligible dependant's net income from line 23600 of their return | SK428 | Dependant's return | Dependant's 23600 | no | |
| 16 (58160) | Amount for an eligible dependant (line 14 minus line 15) | SK428 | None named | 30400 rules; dependant's 23600 | no | |
| 17 (58200) | Amount for infirm dependants age 18 or older | SK428, Worksheet | Medical practitioner's statement, or approved T2201 | Dependant's 23600 | no | Needs line 58160 first. PC: cannot be claimed for a dependant with a 58400 claim. PC pairs it with federal line 30425. |
| 18 (58209, 58210) | Amount for dependent children born in 2007 or later; number of children | SK428 and its child chart | None named | None; must not be claimed on 58120 or 58160 | no | PC: with a spouse, the one with the lower taxable income (26000) claims first. |
| 19 (58220) | Senior supplementary amount (born 1960 or earlier) | SK428 | None | None | no | Not income-tested (PC). Engine stops anyone 65 or older. |
| 20 | Add lines 9, 10, 13, and 16 to 19 | SK428 | None | Via lines 9 to 19 | partly | |
| 21 | Amount from line 20 of the previous page | SK428 | None | Via line 20 | partly | |
| 22 (58240) | CPP or QPP contributions: amount from line 30800 | SK428 | T4 box 16 (through Schedule 8) | 30800 | yes | |
| 23 (58280) | CPP or QPP contributions: amount from line 31000 | SK428 | None named | 31000 | no | Self-employment. |
| 24 (58300) | Employment insurance premiums: amount from line 31200 | SK428 | T4 box 18 (through T2204) | 31200 | yes | |
| 25 (58305) | Employment insurance premiums: amount from line 31217 | SK428 | None named | 31217 | no | Self-employment. |
| 26 (58315) | Volunteer firefighters' amount | SK428 | None named | 31220 | no | PC: entered if line 31220 is claimed. |
| 27 (58316) | Search and rescue volunteers' amount | SK428 | None named | 31240 | no | PC: entered if line 31240 is claimed. |
| 28 (58317) | Volunteer emergency medical first responders' amount | SK428 | None named | None; checks that 31220 or 31240 rules are not met | no | PC: service hour conditions; only one of lines 26 to 28. |
| 29 (58340) | Home renovation expenses (attach Schedule SK(S12)) | SK428, SK(S12) | Receipts or invoices from vendors or contractors | None | no | New for 2025. |
| 30 (58357) | First-time home buyers' amount | SK428 | Supporting documents, kept | 31270 rules | no | PC: not allowed with a Graduate Retention Program First Home Plan loan. |
| 31 | Add lines 22 to 30 | SK428 | None | Via lines 22 to 30 | partly | |
| 32 | Line 21 plus line 31 | SK428 | None | Via lines 21 and 31 | partly | |
| 33 (58360) | Pension income amount | SK428 | None named | 31400 | no | |
| 34 (58400) | Caregiver amount | SK428, Worksheet | None named | Dependant's 23600 | no | Needs line 58160 first. PC pairs it with federal line 30450. |
| 35 | Add lines 32 to 34 | SK428 | None | Via lines 32 to 34 | partly | Used by the dependant's disability transfer (Worksheet, line 58480). |
| 36 (58440) | Disability amount for self | SK428, Worksheet | None named in SK sources | 31600 rules | no | Under 18 also needs child care and attendant care expenses claimed. |
| 37 (58480) | Disability amount transferred from a dependant | SK428, Worksheet | Dependant's return and SK428 | 31800 rules; dependant's 26000 | no | Special rules if the dependant lived in another province. |
| 38 | Add lines 35 to 37 | SK428 | None | Via lines 35 to 37 | partly | Used by SK(S11). |
| 39 (58520) | Interest paid on your student loans (from line 31900) | SK428 | None named | 31900 | no | |
| 40 (58560) | Your unused tuition and education amounts (attach Schedule SK(S11)) | SK428, SK(S11) | 2024 notice of assessment or reassessment | 26000; via line 38 | no | |
| 41 (58640) | Amounts transferred from your spouse or common-law partner (attach Schedule SK(S2)) | SK428, SK(S2) | Partner's SK428; their slips if not filing | Schedule 2 eligibility; partner's 26000 | no | PC pairs it with federal line 32600. |
| 42 | Add lines 38 to 41 | SK428 | None | Via lines 38 to 41 | partly | |
| 43 (58689) | Medical expenses: amount from line 33099 | SK428 | Medical receipts; T4 box 85 (line map 5.3) | 33099 | no | |
| 44 | Amount from line 23600 | SK428 | None | 23600 | no | |
| 45 | Applicable rate | SK428 | None | None | no | |
| 46 | Line 44 multiplied by the percentage from line 45 | SK428 | None | 23600 | no | |
| 47 | Enter whichever is less: the printed limit or line 46 | SK428 | None | 23600 | no | |
| 48 | Line 43 minus line 47 | SK428 | None | Via lines 43 to 47 | no | |
| 49 (58729) | Allowable amount of medical expenses for other dependants (from line 33199) | SK428 | Medical receipts | 33199 | no | |
| 50 (58769) | Line 48 plus line 49 | SK428 | None | 33099, 33199 | no | |
| 51 (58800) | Line 42 plus line 50 | SK428 | None | Via lines 42 and 50 | partly | |
| 52 | Saskatchewan non-refundable tax credit rate | SK428 | None | None | yes | Used by line 53. Not shown as its own result row. |
| 53 (58840) | Line 51 multiplied by the percentage from line 52 | SK428 | None | Via line 51 | partly | |
| 54 | Donations: amount from line 13 of federal Schedule 9, times a rate | SK428 | Donation receipts; T4 box 46 (line map 5.3) | Schedule 9 line 13 | no | |
| 55 | Donations: amount from line 14 of federal Schedule 9, times a rate | SK428 | As line 54 | Schedule 9 line 14 | no | |
| 56 (58969) | Line 54 plus line 55 | SK428 | None | Schedule 9 | no | |
| 57 (61500) | Saskatchewan non-refundable tax credits (line 53 plus line 56) | SK428 | None | Via lines 53 and 56 | partly | Goes to line 63. |

## Form SK428, Part C: Saskatchewan tax

| Line | Printed name | Form | Slips or receipts | Federal line first | Covered today | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| 58 | Saskatchewan tax on taxable income from line 8 | SK428 | None | 26000 | yes | |
| 59 (61499) | Saskatchewan farm and small business capital gains tax credit (Form T1237) | SK428, T1237 | None named | 26000, 12700, 25300, 25400, Schedule 3, T2017 | no | |
| 60 | Line 58 minus line 59 | SK428 | None | Via line 59 | partly | |
| 61 (61510) | Saskatchewan tax on split income (Form T1206) | SK428, T1206 | None named | 40424 (PC); T1206 | no | T1206 not opened. |
| 62 | Line 60 plus line 61 | SK428 | None | Via lines 60 and 61 | partly | |
| 63 | Saskatchewan non-refundable tax credits from line 57 | SK428 | None | Via line 57 | partly | |
| 64 (61520) | Saskatchewan dividend tax credit | SK428, Worksheet | None named in SK sources | 12000, 12010 | no | |
| 65 (61540) | Saskatchewan minimum tax carryover (from line 40427) | SK428 | None named | 40427 | no | |
| 66 | Add lines 63 to 65 | SK428 | None | Via lines 63 to 65 | partly | |
| 67 | Line 62 minus line 66 | SK428 | None | Via lines 62 and 66 | partly | |
| 68 | Saskatchewan additional tax for minimum tax purposes (Form T691) | SK428, T691 | None | T691 Part 7 | no | T691 not opened. |
| 69 | Line 67 plus line 68 | SK428 | None | Via lines 67 and 68 | partly | |
| 70 | Provincial foreign tax credit (Form T2036) | SK428, T2036 | None named | Federal foreign tax credit; T2036 | no | T2036 not opened. |
| 71 | Line 69 minus line 70 | SK428 | None | Via lines 69 and 70 | partly | |
| 72 (63554) | Saskatchewan political contributions made in 2025 | SK428 | Official receipts | None | no | |
| 73 | Saskatchewan political contribution tax credit | SK428, Worksheet | Official receipts | None | no | |
| 74 | Line 71 minus line 73 | SK428 | None | Via lines 71 and 73 | partly | |
| 75 | Labour-sponsored venture capital credit: corporations registered in Saskatchewan | SK428 | T2C slip (Sask.) | None | no | |
| 76 | Labour-sponsored venture capital credit: corporations registered federally | SK428 | T2C slip (Sask.) | None | no | |
| 77 (63557) | Line 75 plus line 76 | SK428 | None | None | no | |
| 78 | Line 74 minus line 77 | SK428 | None | Via lines 74 and 77 | partly | Used by T1279. |
| 79 | Saskatchewan mineral exploration tax credit (Form T1279) | SK428, T1279 | T101 boxes 143, 153; T5013 boxes 198, 242; 2024 notice of assessment | Via line 78 | no | |
| 80 | Line 78 minus line 79 | SK428 | None | Via lines 78 and 79 | partly | Used by RC360. |
| 81 (63640) | Saskatchewan graduate tuition tax credit (Form RC360) | SK428, RC360 | GRP certificate, tuition receipts, 2024 notice of assessment | Via line 80; federal tuition eligibility rule | no | |
| 82 | Saskatchewan tax (line 80 minus line 81). Enter on line 42800 | SK428 | None | Via lines 58 to 81 | partly | Goes to T1 line 42800. |

PC also pairs these SK428 lines with federal lines, for newcomers and emigrants who reduced a federal claim (the same reduction applies): 58040 with 30000, 58080 with 30100, 58120 with 30300, 58160 with 30400, 58200 with 30425, 58400 with 30450, 58440 with 31600, 58480 with 31800, 58640 with 32600.

SK428 also has an unnumbered chart, "Details of dependent children born in 2007 or later" (name, relationship, date of birth, social insurance number). It supports line 18. The engine does not have it, and this project never commits real names or SINs.

## Form SK479: Saskatchewan Credits

SK479 is refundable: PC says it can be claimed with no tax to pay. Line 10 goes to T1 line 47900, so **every SK479 amount needs line 47900 in the refund or balance calculation first**. The engine does not have SK479 or line 47900, and on this branch it does not have the refund or balance step (lines 42800 to 48500) at all.

| Line | Printed name | Form | Slips or receipts | Federal line first | Covered today | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Net income from line 23600, you and your spouse or common-law partner | SK479 | Partner's return | 23600 (negative value if there is one) | no | The engine has line 23600, but not for this form. |
| 2 | UCCB repayment (line 21300) and RDSP income repayment (in line 23200) | SK479 | None named | 21300, 23200 | no | |
| 3 | Line 1 plus line 2 | SK479 | None | Via lines 1 and 2 | no | |
| 4 | UCCB income (line 11700) and RDSP income (line 12500) | SK479 | None named | 11700, 12500 | no | |
| 5 | Line 3 minus line 4 | SK479 | None | Via lines 3 and 4 | no | |
| 6 | Add line 5 of both columns: adjusted family income | SK479 | None | Via line 5 | no | |
| 7 | Add column 5 of the active families benefit worksheet | SK479 | Activity fee receipts; reimbursements | None | no | Worksheet columns: child's name, date of birth, amount paid, reimbursement, allowed amount. Depends on disability tax credit eligibility of the child. |
| 8 (59800) | Active families benefit | SK479 | None | Via lines 6 and 7 | no | |
| 9 (61268) | Fertility treatment tax credit: eligible medical expenses for fertility treatments | SK479 | Receipts for the fees | 33099 eligibility rules | no | New for 2025. One lifetime claim (PC). |
| 10 | Line 8 plus line 9. Enter on line 47900 | SK479 | None | 47900 | no | |

## Other Saskatchewan forms, worksheets and certificates

| Line | Printed name | Form | Slips or receipts | Federal line first | Covered today | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| 58080, 58200, 58400, 58440, 58480, 61520, row 73 | The seven worksheet calculations | Worksheet SK428 (D) | As in the SK428 rows | As in the SK428 rows | no | Kept by the taxpayer, not attached. |
| 58640 (codes 59010, 59020, 59030, 59050, 59070, 59120) | Amounts transferred from your spouse or common-law partner | SK(S2) (S2) | Partner's SK428 | Schedule 2 eligibility; partner's 26000 | no | Uses partner's lines 8, 31, 58040, 58080, 58210, 58220, 58360, 58440, 58560. |
| 58560, plus carryforward | Saskatchewan tuition and education amounts | SK(S11) (S11) | 2024 notice of assessment | 26000; via SK428 line 38 | no | Uses SK428 lines 8 and 38. S11 has its own rule for people who lived outside Saskatchewan on December 31, 2024. |
| 58340 | Saskatchewan home renovation tax credit | SK(S12) (S12) | Sales slips and contracts | None | no | Family-shared limit, age 65 rule, address of the residence. |
| 63640 (codes 59700 to 59780) | Saskatchewan Graduate Retention Program | RC360 (R) | GRP certificate from the Saskatchewan Ministry of Advanced Education; tuition receipts; 2024 notice of assessment | Via SK428 line 80; eligible fees are those that qualified for the federal tuition amount | no | Has a carryforward. Uses SK428 line 80. Has a top-up certificate case. |
| 79 (codes 63600 to 63603) | Saskatchewan Mineral Exploration Tax Credit | T1279 (M) | T101, T5013 | Via SK428 line 78 | no | Carryforward, and carryback to three earlier years. Uses SK428 line 78. |
| 61499 | Saskatchewan Farm and Small Business Capital Gains Tax Credit | T1237 (F) | None named | 26000, 12700, 25300, 25400, Schedule 3 lines 10700, 11000, 12400, T2017 | no | Repeats the Saskatchewan brackets. |
| 61510 | Saskatchewan tax on split income (Part 3) | T1206 | Not confirmed | 40424 | no | Not opened. PC names it. |
| 68 | Minimum tax amounts | T691 | None | Federal minimum tax | no | Not opened. |
| 70 | Provincial or territorial foreign tax credit | T2036 | Not confirmed | Federal foreign tax credit | no | Not opened. |
| Replaces SK428 (Form SK428MJ, Part 4) | Provincial and territorial taxes for multiple jurisdictions | T2203 | Not confirmed | Business income | no | PKG: used instead of SK428 when business income is earned through a permanent establishment outside Saskatchewan. Not opened. |

Certificates and slips that come from outside the CRA return: GRP certificate (R), T2C slip (Sask.) from the Saskatchewan Ministry of Trade and Export Development (PC), T101 and T5013 (M).

## Benefits and programs outside the return

These are not lines the person claims on SK428 or SK479. **This table is not complete:** see "Not confirmed".

| Program | How it uses the return | Source | Covered today | Notes |
| --- | --- | --- | --- | --- |
| Saskatchewan low-income tax credit | No application; CRA works it out from the return and pays it with the federal quarterly credit | PC, B | no | Uses adjusted family net income (B). Paid with what B now calls the Canada Groceries and Essentials Benefit; PC calls it the GST/HST credit. |
| Seniors' Drug Plan | Uses net income (line 23600) from the return | https://www.saskatchewan.ca/residents/health/accessing-health-care-services/seniors-drug-plan | no | Search summary only; page not opened. |
| Special Support Program (drug costs) | Uses total income (line 15000); the person applies | https://www.saskatchewan.ca/residents/health/prescription-drug-plans-and-health-coverage/extended-benefits-and-drug-plan/drug-cost-assistance | no | Search summary only; page not opened. |
| Seniors Income Plan | Set from the return and an OAS and GIS application | https://www.saskatchewan.ca/residents/family-and-social-support/seniors-services/seniors-income-plan | no | Search summary only; page not opened. |
| Graduate Retention Program First Home Plan (loan) | Blocks the first-time home buyers' amount (line 58357) | PC | no | Only the PC mention was read. |

## Suggested build order

Difficulty is judged from the forms: how many inputs, whether another person's return is needed, and whether amounts carry between years. It says nothing about how often an item is claimed.

"Own inputs" means the calculation needs no new federal line. Removing a stop in `scope.ts` can still depend on federal work, because a person who has one item may also have federal items that are not built.

### Can start before the federal work is finished

| Group | Items | Depends on | Looks | Why |
| --- | --- | --- | --- | --- |
| 1 | Plumbing: SK428 Part C rows that accept amounts instead of passing them through; T1 line 47900 | The SK428 rows need nothing new. Line 47900 needs the T1 refund or balance step, which is not on this branch | Easy to medium | Touches totals and the refund line. Needs agreement with whoever does the federal T1 work (#33). |
| 2 | Political contributions (72, 73); labour-sponsored venture capital (75 to 77) | Group 1 | Easy | Receipts or a slip, one worksheet or a limit. The separate federal credits are not needed for these rows. |
| 3 | Home renovation (58340, SK(S12)) | Own inputs | Medium | Date window, eligibility rules, shared family limit, age rule. |
| 4 | Fertility treatment credit (61268) | Group 1; medical eligibility rules | Medium | One short row, but eligibility follows line 33099 rules and there is a lifetime limit. |
| 5 | Mineral exploration (T1279), then graduate retention (RC360), in that order | Groups 1 and 2 | Medium to hard | Carryforwards from the notice of assessment. T1279 also has carrybacks. T1279 uses line 78, which comes after rows 73 and 77. RC360 uses line 80, which comes after T1279. |
| 6 | Volunteer emergency medical first responders (58317) | Own inputs, but must know 31220 and 31240 are not claimable | Easy | One fixed amount with conditions. |
| 7 | Age and senior amounts (58080, 58220) | Line 23600 (have it). Unblocking age 65+ also needs federal 30100 | Easy | One worksheet and one fixed amount. |
| 8 | Unused tuition (SK(S11), 58560) | 26000 and SK428 lines 8 and 38. Unblocking also needs federal Schedule 11. Do after groups 3, 6 and 7, or recheck it as rows are added | Medium | Carryforward. Line 38 includes every credit row from 9 to 37, among them age, senior, home renovation, volunteer, home buyers, pension, caregiver and disability. |

### Must wait for federal work

| Group | Items | Waits for | Looks | Why |
| --- | --- | --- | --- | --- |
| 9 | Home buyers (58357); volunteer firefighter and search and rescue (58315, 58316) | 31270, 31220, 31240 | Easy | Fixed amounts that follow the federal rules. |
| 10 | Pension (58360); student loan interest (58520) | 31400, 31900 | Easy | Carried from federal lines. Pension income itself is federal work. |
| 11 | Medical (58689, 58729, rows 43 to 50) | 33099, 33199 | Medium | Own threshold, plus dependants. |
| 12 | Donations (rows 54 to 56) | Schedule 9 lines 13 and 14 | Easy | Two amounts carried from Schedule 9. |
| 13 | Family amounts (58120, 58160, 58200, 58210, 58400), child chart | Spouse and dependant support | Hard | Other people's income, and rules about which claim excludes which. |
| 14 | Active families benefit (lines 1 to 8 of SK479) | Group 1, dependants, spouse, and lines 11700, 12500, 21300, 23200 | Medium | Family income from two returns, per-child worksheet, custody rules. |
| 15 | Disability (58440, 58480) and transfers from a spouse (SK(S2)) | 31600, 31800, Schedule 2, group 13 | Hard | Needs another person's SK428 results. |
| 16 | Self-employment rows (58280, 58305); multiple jurisdictions (T2203) | 31000, 31217, business income | Easy for the two rows; hard for T2203 | T2203 replaces SK428. |
| 17 | Dividend credit (61520) | 12000, 12010 | Easy | One worksheet. |
| 18 | Farm and small business gains (T1237); split income (T1206); minimum tax (68, 61540); foreign tax (T2036) | Schedule 3, 25400, T1206, T691, 40427, federal foreign tax credit | Hard | Each follows a long federal calculation. |

## Check of line numbers

- **SK428 row numbers:** a script compared the first cell of each row in the three SK428 tables with the numbers 1 to 82: all present, none twice.
- **SK428 five-digit codes:** the script took the five-digit codes starting 56, 58, 61 or 63 from the saved text of the three SK428 pages (`5008-c-25e-p1.txt` to `p3.txt`), including codes the text joins to a printed amount, and looked for each in the SK428 tables and the text around them. It found 39 codes, none missing. The row numbers and codes were also read against the page images of the PDF.
- **SK479:** rows 1 to 10 and codes 59800 and 61268 were read from the page image; the script confirmed rows 1 to 10 and both codes are in the SK479 table.

## Open questions for Raj

1. **Order:** should the Saskatchewan groups 1 to 8 be opened as issues now, alongside the federal work, or wait for it?
2. **Benefits outside the return:** should BrightTax estimate any of them (the low-income tax credit is the one tied to the CRA return), or only mention them on the checklist?
3. **Age 65 and older:** the line map (8.1 #1) left this open and the engine stops these people. Should it now be built with group 7?
4. **Special cases:** are multiple jurisdictions (T2203), bankruptcy, deceased persons, newcomers and emigrants part of the Saskatchewan step? PC gives separate rules for them.

## Not confirmed

- **PC row numbers differ from the form in Part C.** PC's headings are one lower than SK428: it says 58, 60, 67, 69, 72, 74 to 76, 78 and 80 where the form has 59, 61, 68, 70, 73, 75 to 77, 79 and 81. This list uses the form. Worksheet SK428 (row 73), T1279 (rows 78, 79) and RC360 (row 80) agree with the form.
- **Saskatchewan Employment Incentive:** both searches asked about it and returned nothing on it. Whether it exists for 2025 or uses the return is unknown.
- **T1206, T691, T2036 and T2203** were not opened, so their slips and inputs are not listed.
- **Programs outside the return:** only the CRA benefits page and two searches of saskatchewan.ca were used (the 10-lookup limit). Three programs above rest on search summaries, and Saskatchewan Income Support appeared in the results but was not checked. There may be other provincial programs that use the return.
- **Later years:** the search results mention changes announced for 2026. They were not opened and are not part of this 2025 list.
- **Scope checks:** the Saskatchewan credits question in `scope.ts` does not name the active families benefit. Whether the dependants check alone catches every person who could claim it was not tested.
