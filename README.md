# BrightTax

**See your Canadian personal tax return (T1) worked out line by line, before you file.**

Enter your slips and the amounts you want to claim. BrightTax fills in the same lines as the CRA forms, shows the math behind each one, and ends with your estimated refund or balance owing.

> [!IMPORTANT]
> BrightTax gives estimates only. It is not certified by the CRA and cannot file a return. Check the results, then file with certified software.

## Status

In development. The calculations are being built and checked now, and there is no app to use yet.

1. GitHub setup: done
2. **Tax engine: in progress**
3. Screens
4. Testing with sample returns
5. More income types, credits, family situations and provinces

See the [open issues](https://github.com/rp6186030/canadian-tax-engine/issues) for what is being worked on today.

## What the engine covers so far

| Covered | Not covered yet |
| --- | --- |
| Tax year 2025 | Other years |
| Living in Saskatchewan all year, and on December 31, 2024 | Other provinces, moving to Saskatchewan in 2025, and work in Quebec or outside Canada |
| [One person with or without a spouse or common-law partner](docs/partner-2025.md), including seniors and people separated, divorced or widowed before 2025 | Bankruptcy, new separations or widowhood in 2025, couples living apart at year-end because of a relationship breakdown, and non-resident partners |
| [Child and spousal support paid or received under an order or written agreement](docs/support-payments-2025.md) on 12799, 12800, 21999 and 22000 | Taxable child support, unresolved shortfalls, third-party claims, court-ordered repayments, legal fees and the CRA’s optional calculation for prior years |
| [Tuition from a child or grandchild and medical expenses for other dependants](docs/other-dependants-2025.md) on lines 32400, 33199 and 58729 | Unsigned or unconfirmed transfers, attendant or facility care and special 24-month medical periods |
| [Canada child benefit, child disability benefit and Canada Groceries and Essentials Benefit](docs/benefits-2025.md) for July 2026 to June 2027, shown separately from tax | Children born after 2025, changing households, partner split income, mixed custody or partial disability approval for the child benefit, shared custody for the groceries benefit, one-time payments and the Saskatchewan low-income tax credit |
| [Dependent children born in 2007 or later](docs/children-2025.md), including one eligible dependant without a year-end partner, Saskatchewan child amounts and unused amounts transferred between partners | Disputed claims, required support for a child claimed as an eligible dependant and the Saskatchewan active families benefit |
| [Caregiver amounts and disability transfers from children under 18 at year-end or at death](docs/child-disability-2025.md) on lines 30500, 31800 and 58480 | Split disability transfers, transfers from children outside Saskatchewan at year-end and special medical expense rules for attendant or facility care |
| [Caregiver amount for a partner or adult eligible dependant](docs/infirm-adults-2025.md) on 51090, 51100 and 30425, and an adult on 30400 and 58160 | [Form T1206 adjustments to positive partner or dependant claims](docs/infirm-adults-2025.md#split-income-on-another-return), split claims, 51100 for a minor, an eligible dependant claim if you had a partner at year-end or had to pay child support for that dependant |
| [Adult dependants](docs/adult-dependants-2025.md) on lines 30450, 58200, 58400, 31800 and 58480 | Split amounts, line 30450 without Canadian residence, transfers from outside Saskatchewan at year-end and special attendant or facility care rules |
| [Child care expenses on line 21400](docs/child-care-2025.md), including shared claims, children under 18 with an infirmity and [parents in school](docs/child-care-study-2025.md) under Parts C and D of Form T778 | Boarding schools, overnight camps, children 18 or older at year-end and living outside Canada |
| [Registered disability savings plan (RDSP) income on T4A box 131, repayments and partner adjustments](docs/rdsp-income-2025.md) | Missing slips, a T4A in your own name for a payment after the beneficiary died, plans that lost their registration, retirement savings rolled into your RDSP, another year's slips, unconfirmed repayments and partner losses that could change the calculation |
| [OAS, federal supplements, CPP benefits, CPP elections with known months and federal and Saskatchewan age credits](docs/seniors-2025.md) | QPP, child and death benefits, prior-year payments, high-income supplement deductions, missing disability or election details that could change CPP, pension starts that may change the CPP exemption and separate election months on Schedule 8 lines 50372 or 50374 |
| T4 slips, or no T4 at all, Canadian interest, and Canadian dividends on a T5 or without a slip | Reporting a partner’s dividends |
| [Your share of joint investments](docs/joint-investments-2025.md) on T5, T3 and T5013 slips, interest and dividends without a slip, foreign income and tax, and sales of shares, fund units, bonds and crypto-assets | Unknown contributions or shares, family transfers that change who reports income or losses, joint private company shares and accounts held for someone else, an estate or a trust |
| [T3 slips](docs/t3-slips-2025.md) from Canadian funds and investment trusts, including dividends, capital gains, foreign income and tax, other income and a cost base reminder | Registered holdings, estates, family or related business trusts, other T3 boxes, special allocations and a cost base below zero |
| [T5013 slips for limited and non-active partners](docs/t5013-slips-2025.md), including line 12200, rent, dividends, interest, capital gains, foreign tax, carrying charges, CPP and minimum tax | Active partners, tax shelters, farming or fishing partnerships, special gains, resource expenses, unit sales and earlier limited partnership losses on 25100 |
| [Foreign interest, dividends and foreign tax credits](docs/foreign-income-2025.md) on a T5, T3 or T5013 or without a Canadian slip, plus a T1135 reminder | Foreign investment expenses, treaty-exempt investment income, foreign tax deductions on line 23200 and preparing Form T1135 |
| [Alternative minimum tax and earlier balances](docs/minimum-tax-2025.md) on Form T691, T1 lines 40427 and 41700, and SK428 lines 61540 and 68 | Unconfirmed balances or adjustments, a claim in a year with minimum tax, negative basic or additional tax, and special foreign credits that need a country split |
| [Security options and Canadian Armed Forces and police deductions](docs/security-options-2025.md) from T4 slips and deferred benefits on Form T1212 | Donated option securities or proceeds donated through a broker and amounts missing from those entries |
| [Private pensions, qualifying lump sums, RRIFs, annuities and both pension income amounts](docs/pensions-2025.md) | Transfers of taxable payments in 2025, death payments, uncovered T4A boxes and positive T4RIF box 22 at age 65 or older |
| [Foreign pensions on 11500 and treaty deductions on 25600](docs/foreign-pension-2025.md), including U.S. Social Security, confirmed exemptions and credits for qualifying foreign tax on regular pensions. The taxable part counts toward both pension income amounts. | Unconfirmed pension tax, regional pension taxes, transferring a pension when foreign pension income counts on line 43300, unknown exemptions, mixed U.S. eligibility, lump sums, transfers, IRAs, 401(k)s, railroad payments and other line 25600 deductions |
| [Spousal RRSP and RRIF withdrawals on Form T2205](docs/spousal-plan-2025.md), including the contributor’s share from a partner’s form | Spousal SPP amounts, transfers, deregistration, Form T746, multiple partners, a relationship breakdown at payment and splitting a pension at 65 or older when tax was withheld on a RRIF slip shared under T2205 |
| [Pension income splitting on Form T1032](docs/pension-split-2025.md) for either partner, including eligible foreign pensions after treaty deductions, pension credits and tax deducted | Choosing the best split, deaths in 2025, non-residents, veterans benefits, retirement compensation arrangements, splitting pensions included on 43300 and tax shared with non-pension income on a transferring slip |
| [One sole owner’s business, professional or commission income and CPP](docs/self-employment-2025.md), including T4A boxes 020 and 048, inventory and home expenses | Partnerships, multiple businesses, fishing, optional EI and losses that may carry over |
| [One Saskatchewan farm on Form T2042](docs/farming-2025.md), with cash or accrual income, inventory adjustments, operating expenses and home costs | A farm with another business, livestock deferrals and the two farm credits |
| [AgriStability and AgriInvest](docs/agri-programs-2025.md) farm income on T1163, depreciation and home costs on T1175, plus taxable Fund 2 withdrawals with or without a farm | Program calculations and forms, additional farms, crop-share joint ventures, AGR-1 box 15 and negative box 18 |
| [Farm losses](docs/farm-loss-2025.md) on 14100, including restricted losses, the balance on T1A amount P and earlier restricted losses on 25200 | Personal farms, uncertain loss types, farm or non-capital losses left on T1A Part 2 and carryback requests |
| [Farm depreciation](docs/farm-cca-2025.md) on T2042 or T1175 for Classes 6, 8, 10, 12, 16 and 50 | Mixed-use machinery and purchases outside the 2025 incentive |
| [Farm buildings sold with land](docs/farm-building-2025.md) in ordinary Classes 1, 3, 6 and 8, including deemed prices, recapture, terminal losses and qualified gains | Homes, special transfers and price shifts when several buildings share a parcel |
| [Farm structures sold with land](docs/farm-structures-2025.md) including fences, dugouts, dikes, lagoons, irrigation ponds, water towers, silos and fixed well equipment | Unknown or expensed costs, unclear classes, movable bins and unconfirmed building status |
| [Equipment depreciation (CCA) on T2125, T2042 or T1175](docs/business-cca-2025.md) for Classes 8, 12 and 50, including opening balances, qualifying 2025 purchases, short years and lower claims | Home workspace CCA, changed business use and additions outside the 2025 incentive |
| [Equipment sales and trade-ins](docs/equipment-sale-2025.md) in Classes 8, 12 and 50, plus 10 and 16 on farms, including recapture, terminal losses and Schedule 3 gains above cost | Personal use in the class, buildings or land, passenger vehicles, insurance proceeds, special transfers, reserves and replacement property deferrals |
| [One business vehicle on T2125, T2042 or T1163](docs/business-vehicle-2025.md), including running costs, purchase loan interest, business parking and supplementary insurance | Claims for multiple vehicles and interest on passenger vehicles bought before 2001 |
| [Business vehicle depreciation and leasing](docs/vehicle-cca-lease-2025.md) on T2125, T2042 or T1163 with T1175 for Classes 10, 10.1 and 54 or passenger vehicle leases, including earlier leases | Vehicle sales or trade-ins outside the farm section, switches to personal use, CCA on a former personal vehicle, non-passenger leases, special purchases or deposits, and vehicle CCA or leasing for a job |
| [Canadian rental income and losses](docs/rental-2025.md) for sole owners and [co-owners](docs/co-owned-rental-2025.md), including different ownership shares, separate costs and CCA | Partnership rents outside the T5013 section, trusts, ownership changes, income attributed to someone else, short-term rentals, changes of use and losses needing a carryover or minimum tax review |
| [Rental depreciation (CCA) on Form T776](docs/rental-cca-2025.md) for Classes 1, 3, 6, 8 and 12, including separate buildings, qualifying 2025 purchases and lower claims | Vehicles, leasehold interests, extra building allowances, separate leasing limits, related purchases and additions outside the 2025 incentive |
| [Rental property sales](docs/rental-sale-2025.md) including co-owners, land, buildings, equipment, selling costs after a price adjustment, recapture and terminal losses | Former homes, changes of use, flips without an exception, multiple sales in one building pool, separate land sales outside the farm land section and certain sales involving connected owners or limited depreciation costs |
| [T4A scholarships, fellowships, bursaries, RESP educational assistance and apprenticeship grants](docs/t4a-students-2025.md) | Awards without a slip, school awards below post-secondary level, part-time disability exceptions, prizes, research and arts grants, and reportable T4A boxes outside the student, pension, RDSP, self-employment, medical expense and other income sections |
| [Capital gains and losses](docs/capital-gains-2025.md) on publicly traded shares, mutual fund units, ordinary bonds and crypto-assets, plus T3 box 21, T5 box 18 and T5013 box 151 | Private shares outside the business investment loss section, except shares acquired through employee options and known not to be qualified small business corporation shares. Treasury bills, stripped bonds, business trading and superficial losses |
| [Canadian farm land sales and the capital gains deduction](docs/farm-land-2025.md) on Schedule 3, T936, T657, T1 line 25400 and T691 row 87 | Mixed sales outside the building and structure rules, pre-1972 ownership, special transfers, reserves, unconfirmed costs or eligibility, deductions before 2001, T2048 and the Saskatchewan credit on 61499 |
| [Sales of Canadian homes, cottages and vacant land](docs/home-sale-2025.md), including co-owners’ shares, full or partial principal residence exemptions and investment land losses | Other real estate, business sales, flips without an exception, changes of use, pre-1982 purchases, special valuations and gifts or inheritances outside the partner rule below |
| [A home received from a spouse or common-law partner](docs/home-from-spouse-2025.md) at their tax cost, including a surviving co-owner or a transfer after separation | Trusts, transfers at market value, multiple transfers, shares with different ownership or designation years, and gains that may belong on another return |
| [Business investment losses on shares or debts](docs/business-investment-loss-2025.md) for 2025, including subsection 50(1) elections, Form T1436 and Schedule 3 line 17800 | Unconfirmed losses, additional adjustments outside the worksheet, unused allowable losses to carry and capital gains deductions outside farm land, buildings and structures |
| [Northern residents deductions on Form T2222](docs/northern-residents-2025.md) for residency and travel in zones A and B, including shared standard amounts | Automatic zone selection, travel prices, household optimization or verification of other people’s claims |
| [Non-capital losses of other years](docs/non-capital-losses-2025.md) on line 25200, including unrestricted farm losses | Fishing, limited partnership and business investment losses, prior losses that could need a minimum tax adjustment on a return where that tax may apply, and loss carryback requests |
| [Net capital losses of other years](docs/other-year-losses-2025.md) on line 25300, up to taxable gains on line 12700 | Losses or sale agreements before May 23, 1985, rates other than 50%, foreclosures, repossessions, special loss rules and loss carryback requests |
| Tips, gratuities and occasional earnings from Canadian employment outside T4 box 14 | Missing regular pay, line 10400 income outside these amounts and the clergy section, and optional CPP contributions |
| RRSP contributions including eligible contributions to a partner’s RRSP, pension contributions on your T4, and eligible union or professional dues on T4 slips or receipts | Other deductions outside the claims listed here |
| [EI benefits and the income-based repayment, workers' compensation and social assistance](docs/ei-social-benefits-2025.md) | More than one non-empty T4E at 30% when adjusted income exceeds $82,125, EI overpayments already repaid, and unresolved social assistance payments. The engine can compare both partners’ incomes when the payment details are supplied. The app still stops for this check |
| [Commissions, workers’ compensation repaid, emergency volunteer pay and wage-loss contributions](docs/t4-amounts-2025.md) | Multiple wage-loss plans or payments outside T4 box 14 |
| [Clergy residence deduction on line 23100](docs/clergy-residence-2025.md) for employer-provided, owned or rented homes, including different periods in the same year | Qualifying pay outside T4s, unconfirmed conditions or shared claims, part months that change the deduction without CRA guidance, and uncertain home office limits for a qualifying job |
| [Employment expenses](docs/employment-expenses-2025.md) on T777 for salaried employees or one commission job, including travel meals, one vehicle and one home office | Mixed methods, legal fees when commission costs exceed commissions, tools, vehicle interest or leasing, depreciation, upkeep of the work space alone and earlier home office expenses |
| [Employee GST/HST rebate](docs/employee-gst-2025.md) on deductible employment expenses and professional dues with GST or HST shown on the receipt | Partnership claims, capital cost allowance, separately paid provincial HST, unreasonable allowances, earlier years and rebates received in 2025 |
| [Moving expenses](docs/moving-2025.md) for one move within Canada to work as an employee in 2025, including expenses split between jobs | Multiple moves, school or business moves, earlier moves or carry-ins, and claims that depend on an unknown workplace share of enhanced CPP or employment expenses |
| Investment expenses, such as counsel fees and interest on money borrowed to invest | Policy loans, financing costs, and life insurance used as loan collateral |
| [First home savings account (FHSA)](docs/fhsa-withdrawals-2025.md) opening, contributions, deduction, qualifying and taxable withdrawals, own closing amounts, loan security income, tax withheld and direct transfers to your own FHSA, RRSP or RRIF without an excess | RRSP transfers in, transfers to someone else, designated transfers or withdrawals, excess amounts, successor or beneficiary cases, 2025 activity after the participation period ended and deductions for released loan security |
| [RRSP income, T4 retiring allowances and T4A box 028 other income](docs/rrsp-income-2025.md), including ordinary RRSP contributions from severance within your limit | Box 66 transfers deducted on top of your RRSP limit, retiring allowance transfers to a registered pension plan, unused contribution deductions and box 028 for self-employment |
| Home Buyers' Plan and Lifelong Learning Plan repayments and eligible T4RSP withdrawals | LLP withdrawals for a spouse, cancelled participation and repayments made from January 1 to March 3, 2025 |
| Basic personal, CPP, EI and Canada employment amounts, and CPP and EI overpayments | Medical expenses for attendant or facility care |
| [Unused child caregiver, age, pension, disability, senior and federal tuition amounts transferred from a spouse or common-law partner](docs/partner-transfers-2025.md) | Transfers involving a partner outside Saskatchewan at year-end or a partner who needs Form T1206 |
| Tuition, student loan interest and the Canada training credit | Tuition transferred from a child or grandchild |
| Donations, political contributions, medical expenses for you, your partner and dependent children under 18 at year-end, and the refundable medical expense supplement | Investment tax credits |
| [Disability supports deduction](docs/disability-supports-2025.md) on line 21500, including school attendance and eligible attendant care | Unconfirmed costs, program payments that could change the deduction, research grants and attendant care claimed as a medical expense |
| Disability amount for yourself if you are 18 or older, and the Canada workers benefit for individuals, [couples](docs/partner-workers-benefit-2025.md) and [parents](docs/family-workers-benefit-2025.md) | CWB with exempt income, partner UCCB or unknown RDSP amounts, and supplement-only claims with RC210 box 10 when neither claims the basic benefit |
| Home buyers', home accessibility, multigenerational renovation and adoption credits | |
| Volunteer firefighter and search and rescue amounts, educator supplies, and tax instalments | |
| Saskatchewan home renovation and fertility credits, and volunteer amounts, including for medical first responders | Other Saskatchewan credits, such as the graduate tuition credit |

Each item has its own limits. Special cases it can't handle yet are refused, not guessed.

If your situation isn't covered, BrightTax is built to tell you so instead of showing a number that looks final.

## How the numbers are checked

- Every rate and rule comes from an official government page, with a link and the date it was checked.
- Whoever writes a calculation never approves it. Someone else checks it against the CRA form.
- Expected test answers are worked out from the CRA forms, not copied from the engine.
- Where the CRA doesn't state a rule, the choice is written down in [DECISIONS.md](DECISIONS.md).
- No AI model ever calculates a tax amount. The math is ordinary code that gives the same answer every time.

Want to check it yourself? See [How to check the engine](docs/how-to-check-the-engine.md).

## Privacy

BrightTax never asks for your name, address or SIN.

## For developers

You need Node 22.12 or newer.

```sh
npm ci
npm test
```

| Folder | What's inside |
| --- | --- |
| [`engine/`](engine) | The tax calculations |
| [`data/`](data) | Rates and amounts, by year, with sources |
| [`tests/`](tests) | Automatic tests, using invented people only |
| [`docs/`](docs) | How the engine works, and the CRA line map |
| [`ui/`](ui) | Screen design now, the app after the engine is approved |

More: [plan](PLAN.md), [decisions](DECISIONS.md), [how work gets done](CONTRIBUTING.md) and [rules for AI agents](AGENTS.md).

To start an AI agent, open this repo in it and say: "Get the context from GitHub and continue."

---

Copyright 2026 Raj Patel. All rights reserved.
