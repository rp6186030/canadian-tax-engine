# Self-employment for a sole owner, 2025

Checked 2026-12-24 against the 2025 CRA forms and Guide T4002. Use `selfEmployment: null` for no business. An all-zero entry has the same effect unless you enter [business vehicle expenses](business-vehicle-2025.md) or [equipment CCA](business-cca-2025.md).

## What to enter

Use one [T2125](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf) for a Saskatchewan business, profession or commission activity. Enter adjusted sales or fees on 8000 after sales taxes, returns, allowances and discounts. [T4A](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4a/t4a-fill-25e.pdf) box 020 is for commissions. Use business or professional income for 048, or [T2042 line 9601](farming-2025.md) for incidental farm work. Box 022 still counts on 43700. Box 028 for self-employment stops the estimate.

### Fees reported in an earlier year

Checked 2026-12-25 against [Guide T4002, pages 13–14](https://www.canada.ca/content/dam/cra-arc/formspubs/pub/t4002/t4002-25e.pdf#page=13), T2125 page 2 and T4A page 2. Count fees when earned, even if unpaid. Leave out fees reported in an earlier year. Commission agents can also use the cash method and count commissions when received.

Enter the slips as issued. In `selfEmployment.t4aReportedEarlier`, enter the part of all 2025 boxes 048 (020 for commissions) already reported in earlier years. Omitted, `null` and zero mean none. Only a commission business can enter `selfEmployment.commissionMethod` (`cash` or `accrual`). A positive earlier commission amount requires `accrual`.

BrightTax checks that the earlier amount fits the matching slips and that the rest fits line 8000 before GST/HST. The earlier amount never changes sales. For example, if $1,500 of $6,000 on slips was reported last year, check that this year’s sales include the remaining $4,500. Also include fees earned this year that will appear on a later slip.

For a late slip with no current activity, enter the former business or farm with zero income and costs. If the whole amount was reported earlier, use the short confirmation (`lateT4aConditionsQuestion`) for `meetsConditions`. No T2125 or T2042 rows or self-employment CPP arise from the slip.

Page 13 says to write a letter showing the amount and the year reported. You may include it with a paper return. If filing electronically, keep it in case the CRA asks. BrightTax also suggests identifying each slip in the letter.

### Other entries

- [T4002 Chapter 1](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-3.html) covers accounting methods and deadlines. Pay by April 30, 2026 and file by June 15, 2026.
- [Chapter 2](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-4.html) covers other income, inventory and cost of goods sold. Use Part 3D only for a business. Lines 8299 and 9946 go to the gross and net pair on the [T1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) (13499/13500, 13699/13700 or 13899/13900). Only net income enters row 27.
- [Chapter 3](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-5.html) covers expenses. Enter the full ordinary business meal cost. Line 8523 allows 50% of the lesser of actual and reasonable cost. An unreasonable cost or another limit stops the estimate. Part 7 deducts personal use and adds eligible unused home expenses from 2024. Line 7P cannot exceed positive income at 5D. Keep 7O for next year.
- A loss reduces income. Stop if 15000 is negative or 23400 is less than 23500 plus 25000. With a business loss, [T1A](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1a/t1a-25e.pdf) Part 2 amount C is positive and D − E − C below zero gives a possible non-capital loss under [Chapter 5](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4002/t4002-8.html).

The self-employment exceptions ask about equipment bought from a relative, a connected business or anyone else you did not deal with at arm’s length. Check the [purchase and earlier ownership limits](business-cca-2025.md#purchases-and-previous-owners) before claiming depreciation. Omitting a claim does not let you omit a sale.

For a farm use [Form T2042](farming-2025.md) instead. BrightTax excludes partnerships, additional businesses, fishing, previous reserves, quick method GST/HST, tax shelters, business property sales outside the [equipment sale rules](equipment-sale-2025.md), flips, short-term rentals, optional EI and CCA outside the covered equipment and vehicle classes. Leave equipment sale prices out of 8000. BrightTax adds recapture to 8230 and terminal losses to 9270. Enter running costs for one vehicle on Chart A, [lease costs on Chart C or vehicle CCA in Area A](vehicle-cca-lease-2025.md), and equipment CCA in Area A. Check the [rules for changes of use and discarded or lost property](business-cca-2025.md#when-property-changes-hands-or-use) even if you claim no CCA. The checklist flags potential savings from omitted costs. Missing amounts or uncertain conditions stop the estimate.

A business that stopped in 2025 may have a short year. Separate checks apply if an ongoing business has a different year-end or if the owner filed Form T1139 for 2024 (T4002 Chapter 1). The federal credits question already covers Form T1206.

[Form T2203 (25), page 1](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2203/t2203-25e.pdf) applies where business income can be allocated to a permanent establishment outside Saskatchewan, including outside Canada. Customers or online orders elsewhere alone do not establish one. The [CRA’s examples of fixed places of business](https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/corporations/provincial-territorial-corporation-tax/permanent-establishment.html) illustrate the term. That page addresses corporations. The test here comes from T2203. Both checked 2026-12-24.

## CPP and other forms

[Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) Parts 4 and 5 prorate net earnings by months on A divided by 12 (notes 1 and 2). Use the Part 2 table for that month count. For 12 months B–E are $71,300, $9,900, $81,200 and $3,500. Part 4 rows 10–12 and Part 5 rows 43–45 use 9.9%, 2% and 8%, capped at $6,712.20, $1,356 and $792. Part 4 row 15 and Part 5 rows 50, 70, 71 and 84 take 50%.

With employment, Part 5 uses ×16.80672 on row 20, ÷4% on 35, ×2 on 48 and 83.1933% on 75. Round at each money row. At $4,034.10, row 20 gives $67,799.99, leaving one cent on row 21.

For a loss or zero with employment, pages 1 and 5 still direct a self-employed person through Part 5 (checked 2026-12-25, #204). Row 1 prorates signed T1 row 27. Rows 4, 22 and 31 keep the sign. Row 30 is zero. If employment earnings keep row 33 above row 17, complete rows 34–41. Row 41 can be negative. The form prints no floor on row 42. BrightTax treats earnings subject to CPP2 as zero when there is no positive self-employment income, so a loss cannot generate a CPP refund. Page 9 then sends the calculation back to Part 3a or 3b. Leave the working out when the month count is unknown and cannot affect the answer.

[Retirement pensions and CPP elections](seniors-2025.md#cpp-contributions) can change line A. Count through the month of turning 70. Someone aged 70 or older all year gets a full estimate with zero CPP on business profits. With a retirement pension and time aged 65–69, confirm the election status when pay or business profit can generate CPP. A CPT30 delivery month applies to both kinds of earnings when lines 50372 and 50374 are blank. A separate month on either line stops the estimate.

With no T4 pay and net business income of $3,500 or less, missing disability months or an unstated election cannot change CPP. Part 4 note 1 prorates the profit by the same months as the exemption on Part 2 line E. For all 13 possible counts, row 14 is zero. BrightTax leaves line A and the other month-dependent rows blank and explains why. Above $3,500, the missing details stop the estimate. A retirement pension started in 2025 can change the exemption separately, so the exception does not apply to that start.

Business profits and CPP deductions enter 23400 before the [OAS repayment test](seniors-2025.md#repayments-and-credits). The pension and CPP benefits enter T1 row 21. Net federal supplements enter 14700 after the signed business amount on row 27.

CPP changes deductions 22200/22215, credits 31000/30800 and [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) 58280/58240, payable 42100 and overpayment 44800. CPP can be due without income tax.

[Schedule 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf) row 3 and the [45200 worksheet](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) count profits and exclude losses. Net income affects the [EI repayment](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4e/t4e-fill-25e.pdf) and [donation limit](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s9/5000-s9-25e.pdf). [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf) row 1 footnote 1 considers self-employment earnings, but rows 2 and 5 stay zero without an agreement. [Schedule 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf) uses the notice limit. [T1-M](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1-m/t1-m-25e.pdf) row 28 covers employee moves only here. A business at the new work location stops the claim.

## Minimum tax

[T691](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t691/t691-25e.pdf) Part 1 rows 57 and 58 name 22200 and 22215. They enter 63 and 78, then the 50% adjustment at 80. Net 13500/13700/13900 changes row 1 through 23400, 23500 and 25700 before the floor on 26000. Credits 30800/31000 enter row 98 via 33800. Donations enter row 99 via 34900. Part 2 rows 1 and 2 use 40400 and 35000. Gross income, provincial lines, 42100, 43700 and 44800 have no separate effect. Row 2 excludes claims for carrying charges on certified film property from this estimate. Row 5 concerns line 12600. Renting business premises or leasing equipment does not trigger it. Part 9 row 4 cannot reduce an already zero resource deduction.

The boundary test holds row 98 at $1,172.94. Row 97 of $1,172.93 or $1,172.94 passes. At $1,172.95 one cent of minimum tax is due. Part 2 line 7 is negative, so the engine stops with `MINIMUM_TAX_NEGATIVE_BASIC`.
