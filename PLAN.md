# BrightTax plan

The one file everyone works from. Only the orchestrator (Opus) edits it, with Raj's approval. Live task status is in the GitHub issues, not here.

## Goal

A Canadian personal tax (T1) prep and estimate tool. A person enters their slips and gets a line-by-line draft return, the refund or balance owing, and a checklist of anything missing. They file it themselves with certified software.

It is not a filing tool: no NETFILE or EFILE, and no claim of CRA certification.

## Version 1 scope

- Tax year 2025
- Saskatchewan resident for the whole year, and on December 31, 2024
- Single, no dependants, any age
- **Income:** T4 slips or no T4 at all, Canadian interest, and Canadian dividends
- **Deductions:** RRSP, first home savings account, registered pension contributions on a T4, union and professional dues, and investment expenses
- **Repayments:** Home Buyers' Plan and Lifelong Learning Plan
- **Credits:** basic personal amount, CPP, EI, Canada employment amount, disability, medical expenses, tuition, training credit, student loan interest, donations, political contributions, volunteers, educator supplies, home buyers, home accessibility, multigenerational renovation and adoption
- **Benefit:** Canada workers benefit
- **Saskatchewan:** home renovation, fertility, volunteer and political credits
- CPP and EI overpayments, and tax paid by instalments

Each item has its own limits. The [README](README.md) lists what is covered today.
- Added on December 23, 2026: moving expenses, EI, workers' compensation and social assistance, tips, capital gains on shares, funds, bonds and crypto, student T4A slips, and employment expenses of a salaried employee. The README table gives the limits of each
- Added on December 24, 2026: RRSP withdrawals and retiring allowances, rental income of a sole owner, people 65 or older with OAS and CPP benefits, private pensions, RRIFs and annuities, self-employment income of a sole owner with its CPP, and the GST/HST rebate for employees. The README table gives the limits of each

**Not covered yet:** Quebec, other provinces, partnerships, farming and fishing, vehicle costs and depreciation of a business, sales of real estate, pension splitting, foreign income, child care, commission employees, spouses (being built, #113 and #120) and dependants. Step 5 adds these. If a person's situation needs one of them, the tool must say so clearly instead of showing a number that looks final.

**Never:** electronic filing.

## Steps

Don't start a step until Raj approves the one before it. Raj made two exceptions on 2026-12-22: the step 3 design started early, and the federal and Saskatchewan work in step 5 goes ahead without waiting for his engine approval.

1. **GitHub setup**
2. **Engine:** built and tested line by line. The biggest and most important step.
3. **UI:** simple screens on top of the engine, with no tax math in them.
4. **Raj's test files:** run his test returns and report every difference to the cent. Fix the engine, never the expected answers.
5. **Grow to all of Canada**, in this order. Saskatchewan work that does not depend on unfinished federal lines runs alongside the federal work:
   1. Everything federal: all income, slips, deductions, credits, benefits and family situations on the federal return.
   2. Everything in Saskatchewan: its remaining credits and programs.
   3. The other provinces and territories, one at a time.

The screens are designed for all of Canada from the start. They ask about the person first, then which slips they have, and show only those. Until a part is built, the tool says it is not ready and shows no number.

**Current step: 3, UI.** Raj approved the engine report on 2026-12-26 (issue #12). He approved the screen design the same day, and the app is being built from it in `ui/app/` (issues #262 to #265). The federal and Saskatchewan calculations continue alongside it, with the same rules: CRA sources, a different agent checks, and hand-worked tests, planned as each part is split into issues. Opus tells Raj when the federal part is done and carries on without waiting.

## Roles

| Agent | Tool | Main job |
| --- | --- | --- |
| Opus | Claude Code | Orchestrator, architecture, hardest calculations, final review |
| Sonnet | Claude Code | Engine calculations |
| Codex | Codex | Engine calculations, independent test returns, and leads the UI design in step 3 (GPT-6.3 Astra, medium effort) |
| Gemini | Antigravity | Rates and rules from CRA pages, and independent checks |

Any agent may continue a paused task. An agent never reviews its own work.

## Folders

| Folder | Holds |
| --- | --- |
| `engine/` | Tax calculations only |
| `data/` | Rates and amounts, by year and jurisdiction, with sources |
| `tests/` | Tests and invented test returns |
| `docs/` | Line map and research notes |
| `ui/` | Screen design now, the app in step 3 |

## Official starting points

- Saskatchewan 2025 income tax package: https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan.html
- Form SK428: https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-c.html
- Saskatchewan tax information: https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html

Once the 2026 package is out, these addresses will show 2026 forms. Always check the year, and use the CRA's archived 2025 package if needed.
