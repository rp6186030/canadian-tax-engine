# App returns for investment sales

The people, trades and records below are invented. The filers were single
and resident in Saskatchewan throughout 2025. All investments were in
non-registered accounts and the sales were on capital account. The JSON
fixtures hold Canadian-dollar entries and list the expected form rows.
The full joint account in case 03 also has an expected stop.

| Return | Schedule 3 line 19900 | T1 line 25300 | 2025 settlement |
| --- | ---: | ---: | --- |
| 01 T5008 and an earlier net capital loss | $1,104.74 | $1,104.74 | $54.22 balance |
| 02 USD and GBP sales, T3 and return of capital | $24,057.80 | — | $1,629.18 balance |
| 03 Joint bond alone | $129.50 | — | Nil |
| 03 Full joint account with partial superficial loss | — | — | Expected stop |

## 01 T5008, average cost and an earlier loss

The single T5008 shows $6,992.57 in box 21 and a $4,755.72 book cost
in box 20. The three lots are identical listed shares. The book cost
does not include the purchase commissions, which are part of adjusted
cost base. Schedule 3 takes the independently calculated cost.

| Lot | Shares | Unit price | Purchase commission | Adjusted cost |
| --- | ---: | ---: | ---: | ---: |
| First | 80 | $24.31 | $6.95 | $1,951.75 |
| Second | 125 | $26.48 | $7.95 | $3,317.95 |
| Third | 95 | $28.12 | $8.25 | $2,679.65 |
| Total | 300 | | | $7,949.35 |

The 180 shares sold take 180/300 of the $7,949.35, giving $4,769.61.
The $13.49 selling commission goes in outlays and expenses. The
$2,209.47 gain is halved on Schedule 3 and rounded to $1,104.74. The
filer has $1,475.93 of assessed 2023 net capital losses at the same
50% inclusion rate. Line 25300 uses $1,104.74, leaving $371.19 for
another year. Line 23600 still includes the taxable gain. The
deduction reaches taxable income through lines 25700 and 26000.
BrightTax takes the proceeds, adjusted cost and expenses without
a separate T5008 entry.

## 02 USD and GBP sales, T3 and return of capital

The taxpayer disposed of listed units of a Canadian trust priced in
U.S. dollars and separate listed shares priced in pounds sterling.
The rates are the CAD conversion rates on the invented broker
confirmations for the respective purchase and disposal dates.
Selling fees used the same rate as proceeds because the fees were
paid on the disposal dates.

| Item | Foreign currency | CAD per unit | CAD before later adjustments |
| --- | ---: | ---: | ---: |
| Listed trust proceeds | USD 51,544.93 | 1.3865 | $71,467.05 |
| Listed trust purchase incl. commission | USD 15,506.49 | 1.3492 | $20,921.36 |
| Listed trust sale fee | USD 26.73 | 1.3865 | $37.06 |
| Listed share proceeds | GBP 6,410.72 | 1.7894 | $11,471.34 |
| Listed share purchase incl. commission | GBP 9,066.38 | 1.7549 | $15,910.59 |
| Listed share sale fee | GBP 22.31 | 1.7894 | $39.92 |

The trust paid $842.37 of capital back while the units were still
held, as shown in box 42 of its T3. That lowers the CAD adjusted cost
base to $20,078.99. It leaves a gain of $51,351.00 on the trust units.
The GBP sale has a loss of $4,479.17. No identical shares were
reacquired by the filer or an affiliated person. Line 13200 nets
the sales to $46,871.83. T3 box 21 adds a separate $1,243.77 on
line 17600, giving $48,115.60 of net gains and $24,057.80 taxable.
Box 42 does not add income. Neither sale is on a Canadian slip.
The exchange quotes are fixture inputs, and the app takes the
converted Canadian-dollar amounts.

## 03 Joint bond, accrued interest and a partial superficial loss

One unrelated investor supplied 65% of the funds in the joint
account and the other supplied 35%. There were no gifts or loans
between them. They bought the bond on a coupon date with no accrued
interest in its purchase cost. The broker separated the Canadian bond’s clean
proceeds of $10,381.76 and $42.37 of accrued coupon interest in
settlement. Neither amount has previously been reported.
The owners paid $11.91 selling costs and the bond’s adjusted cost
base was $9,971.38. For the 65% owner, Schedule 3 lines 15199 and
15300 use $6,748.14 of proceeds and a $259.00 gain ($6,748.14
less $6,481.40 and $7.74). The $27.54 share of interest goes to
T1 line 12100. The supported fixture shows this transaction alone.
BrightTax accepts the two amounts separately from the statement.

The full-account fixture also includes a sale of 100 identical
listed shares for $1,012.84, with $1,677.97 adjusted cost and $16.11
selling expenses for both owners. The intervening buy uses the same
65/35 ownership. They bought 25 identical shares within 30 days
after the sale and still held them on day 30. There were no other
identical shares or rights and no exception. Allocating the $681.24
joint loss over the identical shares, $170.31 relates to the
25 replacements and is denied. The other $510.93 remains a capital
loss before allocation to the owners. The filer’s 65% share is
$332.10 of allowable loss. Netting it against the $259.00 bond gain
leaves a $73.10 capital loss, or a $36.55 net capital loss after
the 50% inclusion rate. T1 line 12700 receives no amount from this
loss. The denied amount can normally increase the replacement
shares’ adjusted cost. The available
disposition entries do not express that partial denial. The full
fixture sets the conditions answer to No and expects
`CAPITAL_GAINS_CONDITIONS_NOT_MET` with no settlement.

## Sources

Checked December 26, 2026.

- [2025 Schedule 3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s3/5000-s3-25e.pdf) and [CRA instructions for Schedule 3](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12700-capital-gains/completing-schedule-3.html)
- [Guide T4037, adjusted cost, identical properties and superficial losses](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html)
- [CRA gain calculation and exchange rates](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12700-capital-gains/calculating-reporting-your-capital-gains-losses.html)
- [2025 T5008, box 20 note](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5008/t5008-fill-25e.pdf) and [CRA line 25300](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-25300-net-capital-losses-other-years.html)
- [Finance Canada, bond prices and accrued interest](https://www.canada.ca/en/department-finance/programs/financial-sector-policy/securities/securities-technical-guide/determining-bond-treasury-bill-prices-yields.html) and [CRA line 12100](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12100-interest-other-investment-income.html)
- [2025 Saskatchewan package, T1, Schedule 8, federal worksheet and SK428](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan.html) and [Form T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf)
