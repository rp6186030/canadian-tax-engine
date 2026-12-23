# B. Certifying the software

Checked on 2026-12-22. This is about asking the CRA to certify BrightTax so it could be used to file returns.

> **BrightTax is not certified and cannot file a return.** [DECISIONS.md](../DECISIONS.md) says it is prep and estimate only, with no electronic filing. Doing anything in this file needs a **new decision by the project owner**.

Lines marked **CRA** are facts from the linked page. Lines marked **Our estimate** or **Our suggestion** are ours.

## What certification means

- **CRA:** A developer goes through a process so the CRA can verify the product works with its electronic filing service. The CRA does not test spelling or ease of use, and does not endorse products ([certified software page][cert]).
- **CRA:** The CRA does a limited review of tax software **every year** ([certification testing][cert]). Plan to certify again each year.
- **CRA:** Software that only prints paper returns gets a review of the printed forms, not of the software ([certification testing][cert]). The CRA approves PDF or printed forms, not the software ([IC97-2, paragraph 12][ic]).

## NETFILE and EFILE

| Question | NETFILE | EFILE | Source |
| --- | --- | --- | --- |
| Who files with it? | A person filing their own return | An authorized service provider, such as a tax preparer | [guide][guide] |
| Is certified software needed? | Yes | Yes | [guide][guide], [certified software page][cert] |
| Does the user apply to the CRA? | No application is described in the pages we read | Yes, preparers apply and renew each year (we saw only the section headings) | [EFILE page][efile] |
| Does the developer apply differently? | Not found | The CRA sends test returns to developers who asked to be certified for EFILE | [certification testing][cert] |
| What is certified? | The software product. The CRA speaks of "EFILE- or NETFILE-certified" products | Same | [IC97-2, paragraph 22][ic] |

**Do not mix these up:** applying for EFILE as a tax preparer is not the same as getting software certified.

## Who may apply, and how

- **CRA:** The process is for a software developer who asks to be certified ([certification testing][cert]).
- We found **no published rules on who qualifies**, and no published sign-up form for new developers. See the last section.

## How it works each year

| Order | What happens (CRA) | When (CRA) | Source |
| --- | --- | --- | --- |
| 1 | Developer asks to be certified | Deadline not found | [certification testing][cert] |
| 2 | Developer may view draft forms on a restricted site, after signing a confidentiality agreement | Before public release | [certification testing][cert] |
| 3 | CRA sends certification test returns | Mid-November each year | [certification testing][cert] |
| 4 | Forms are released to the public | Usually December | [certification testing][cert] |
| 5 | Developer finishes the product and sends the test returns back | Deadline not found | [certification testing][cert] |
| 6 | CRA checks them. If they pass, it sends a confirmation letter | Timing not found | [certification testing][cert] |
| 7 | Only now may the product be marketed as EFILE-certified | After the letter | [certification testing][cert] |
| 8 | Filing service opens | For 2025 returns: February 23, 2026 to January 29, 2027 (NETFILE) | [NETFILE page][netfile] |

## What the CRA tests

The software must be able to ([certification testing][cert]):

- format electronic records to the CRA's specifications
- calculate the tax fields correctly
- pass the CRA's built-in error checks
- process all field codes, including the supporting fields needed for electronic filing

For printed returns, the CRA works with developers so forms meet its technical rules ([certification testing][cert]).

## Forms, agreements, fees, privacy and security

| Topic | What we found | Source |
| --- | --- | --- |
| Confidentiality agreement | Required to see draft forms | [certification testing][cert] |
| Non-disclosure agreement | Required for the Early Access website. Access is requested from `EDDSADMING@cra-arc.gc.ca` | [IC97-2, paragraph 13][ic] |
| Fees | No fee is published in the pages we read. This does **not** mean it is free | Not found |
| Privacy and security conditions for developers | Only the two agreements above | Not found |

## Which tax year could BrightTax target?

| Tax year | Situation on 2026-12-22 | Type |
| --- | --- | --- |
| 2025 | The CRA sends test returns in mid-November of each year ([certification testing][cert]). We read that as November 2025 for this season | CRA, plus our reading |
| 2025 | Online filing opened February 23, 2026 ([NETFILE page][netfile]) | CRA |
| 2025 | The CRA publishes no closing date that we found, so we cannot say it is formally closed. With filing ending January 29, 2027, it is not realistic | Our estimate |
| 2026 | Test returns normally go out in mid-November, so we read that as already passed ([certification testing][cert]). We found nothing on late requests | CRA, plus our reading |
| 2026 | Not realistic: BrightTax has 2025 rates only, the engine is unfinished, and there is no certification step in the plan | Our estimate |
| 2027 | **Earliest realistic target.** Ask early in 2027, be ready for test returns in mid-November 2027, file in 2028. No promise that it is achievable | Our estimate |

## Can a one-province, few-situations product be certified?

**We could not confirm this.** We found no page that states what limits are allowed for electronic certification.

| What we did find | Source | What it means (our reading) |
| --- | --- | --- |
| Users should ask the developer whether certified software has restrictions | [certified software page][cert] | Some limits seem to exist. Which ones is not stated |
| In the rules for computer-printed T1 returns: "The individual income tax package must include all provincial and territorial variations of the T1 return, schedules and tax credit forms" | [IC97-2, paragraph 22][ic] (page dated 2023) | A Saskatchewan-only product looks unable to meet the printed-return rules. Ask the CRA before building anything |

## What BrightTax would need and does not have

BrightTax today: see [PLAN.md](../PLAN.md) and [README](../README.md).

| Needed | Required by | BrightTax now |
| --- | --- | --- |
| Electronic records in the CRA's format | CRA, [certification testing][cert] | None. No electronic filing |
| CRA error checks and all field codes | CRA, [certification testing][cert] | Not built |
| Correct tax fields for the CRA's test returns | CRA, [certification testing][cert] | Narrow: one province, single, T4 income. The test cases are not published in the pages we read |
| All provinces and territories on printed returns | CRA, [IC97-2][ic] | Saskatchewan only |
| Name and Social Insurance Number at the top of each printed page | CRA, [IC97-2][ic] | BrightTax never asks for name, address or SIN |
| "Protected B when completed", form numbers, page layout that matches the CRA | CRA, [IC97-2][ic] | No printed forms |
| 2D bar code on printed returns (not required for software free to all users) | CRA, [IC97-2][ic] | None |
| Screens where a person enters name, address and SIN | Our reading of the [CRA's steps for users][complete] | No screens yet |
| Sending returns to the CRA (and maybe Auto-fill and ReFILE) | Our suggestion | None |
| Safe storage and sending of SINs and tax data | Our suggestion | Not designed. README promises no name, address or SIN, so that promise would change |
| Updates and re-testing every year | CRA, [certification testing][cert] | 2025 only |

Printing without certification: returns from software that will **not** be certified should be identical to the CRA's income tax and benefit return, with no bar codes ([IC97-2, paragraph 23(1)][ic]). Approval from the CRA is needed to generate the forms ([paragraph 18][ic]).

On bar codes: a product never certified for EFILE or NETFILE must be certified for one of them before it can be submitted for 2D bar code certification ([IC97-2, paragraph 22][ic]).

## Our suggested next steps

1. The project owner decides if BrightTax should ever file returns. If no, stop here.
2. If yes, record a new decision and add a certification step to the plan.
3. Before building, ask the CRA the questions below.

## What the CRA does not publish

Some of this may be given only to registered developers, or be on pages we did not open.

### Not found in the pages we read

| Question | Where to ask |
| --- | --- |
| How does a new developer sign up, and who qualifies? | [Contact the CRA][contact] |
| What is the deadline to ask, and to send test results? | [Contact the CRA][contact] |
| Is there a separate NETFILE application or test? | [Contact the CRA][contact] |
| Are there fees? | [Contact the CRA][contact] |
| What privacy and security rules apply to developers? | [Contact the CRA][contact] |
| Can a one-province or limited product be certified electronically? | [Contact the CRA][contact] |
| Where are the electronic record format and test cases? | [Contact the CRA][contact]; draft forms: `EDDSADMING@cra-arc.gc.ca` ([IC97-2][ic]) |

### Not checked: page not opened

These linked pages may answer some of the questions above:

- [Electronic Filers Manual RC4018][rc4018]
- [EFILE helpdesk for T1][helpdesk]
- [EFILE legal obligations][legal]

[netfile]: https://www.canada.ca/en/services/taxes/income-tax/personal-income-tax/how-file/tax-software.html
[guide]: https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/5000-g.html
[complete]: https://www.canada.ca/en/services/taxes/income-tax/personal-income-tax/how-file/tax-software/complete-return.html
[cert]: https://www.canada.ca/en/revenue-agency/services/e-services/digital-services-individuals/efile-electronic-filers/efile-certified-software-efile-program.html
[ic]: https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/ic97-2/customized-forms.html
[efile]: https://www.canada.ca/en/revenue-agency/services/e-services/digital-services-individuals/efile-electronic-filers.html
[contact]: https://www.canada.ca/en/revenue-agency/corporate/contact-information.html
[rc4018]: https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4018.html
[helpdesk]: https://www.canada.ca/en/revenue-agency/services/e-services/digital-services-individuals/efile-electronic-filers/efile-helpdesk-support-t1-returns.html
[legal]: https://www.canada.ca/en/revenue-agency/services/e-services/digital-services-individuals/efile-electronic-filers/legal-obligations.html
