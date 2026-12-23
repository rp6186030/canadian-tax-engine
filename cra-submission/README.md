# Sending things to the CRA

Checked on 2026-12-22. "CRA" means the Canada Revenue Agency.

## The short answer

- **Is anything sent to the CRA now?** No. BrightTax sends nothing.
- **At which BrightTax step would it happen?** None in the current [plan](../PLAN.md). BrightTax is for preparing and estimating only ([decisions](../DECISIONS.md)). It is not certified and cannot file a return.
- **When?** It depends on what "submit" means. There are two meanings.

| | A. A person files their own return | B. BrightTax asks the CRA to certify it |
| --- | --- | --- |
| What gets sent | Your T1 tax return | Test tax returns made by the software (the steps we found are for EFILE) |
| Needs BrightTax? | No. Certified software or paper works today | It is about BrightTax itself |
| When | 2025 returns: **now**. See the dates below | Our estimate, based on the EFILE schedule: tax year 2027 at the earliest realistic point |
| Allowed by the current plan? | Yes | No. It needs a new decision by the project owner |

> **Not filed your 2025 return yet?** It was due [April 30, 2026 for most people][guide]. NETFILE (online filing) for 2025 is open [until Friday, January 29, 2027][netfile]. Do not wait for BrightTax.

## Steps

"BrightTax step" is the step in [PLAN.md](../PLAN.md) that must be finished first. The project is at step 2 (engine). CRA dates are facts with links. The other columns are our suggestions.

| Step | What to do | Who | BrightTax step first | CRA date or window |
| --- | --- | --- | --- | --- |
| A1 | File your 2025 return with certified software or on paper | You | None | Was due [April 30, 2026][guide] (self-employed: [June 15, 2026][guide], payment April 30). NETFILE open [to January 29, 2027][netfile] |
| A2 | Optional: use BrightTax to check a return before filing. It covers 2025 only and is not ready yet | You | 2, then 3 and 4 | No separate CRA date |
| A3 | File your 2026 return | You | Not BrightTax: it covers 2025 only | No 2026 filing dates on the [important dates page][dates] yet |
| B1 | Decide whether to seek certification | Project owner | None. Can be decided any time | No CRA date |
| B2 | Add certification to the plan and build what it needs | Owner and agents | 2, 3, 4, then much of 5 | No CRA date |
| B3 | Ask the CRA how to join and for its developer rules (we suggest early 2027) | Project owner | B1 | No CRA date found |
| B4 | EFILE: ask to be certified and get test returns | Project owner | B2 | EFILE test returns go out [mid-November each year][cert] |
| B5 | EFILE: send test results and wait for the confirmation letter | Project owner and agents | B4 | [No closing date found][cert] |

B4 and B5 describe **EFILE** only. We have not confirmed how NETFILE sign-up or testing works.

## Read more

- [Filing your own return](filing-your-own-return.md) (part A)
- [Certifying the software](certifying-the-software.md) (part B)
- [Sources](sources.md)

[netfile]: https://www.canada.ca/en/services/taxes/income-tax/personal-income-tax/how-file/tax-software.html
[guide]: https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/5000-g.html
[cert]: https://www.canada.ca/en/revenue-agency/services/e-services/digital-services-individuals/efile-electronic-filers/efile-certified-software-efile-program.html
[dates]: https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/important-dates-individuals.html
