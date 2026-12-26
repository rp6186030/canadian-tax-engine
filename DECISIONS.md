# Decisions

Newest at the bottom. Add the date, the decision and the reason.

- **2026-12-22 - Named BrightTax.** Raj's choice.
- **2026-12-22 - Private, all rights reserved.** Raj's choice. No open source licence.
- **2026-12-22 - Prep and estimate only.** No electronic filing, which needs CRA certification.
- **2026-12-22 - Engine before UI.** Raj's top priority is that the engine is right.
- **2026-12-22 - GitHub issues hold task status and handoffs.** Any agent can pick up where another stopped.
- **2026-12-22 - Start small (proposed).** 2025, Saskatchewan, single, T4 income only.
- **2026-12-22 - TypeScript, tested with Vitest (proposed).** One language for the engine and a web UI, and returns can be calculated in the browser without sending data to a server.
- **2026-12-22 - Money as whole cents (proposed).** Avoids decimal rounding errors. The rounding rule for each line comes from the CRA form.
- **2026-12-22 - Percentage rounding: nearest cent, half up.** Project decision (not a CRA rule): round percentage results to the nearest cent, with half a cent rounded up (away from zero for negative amounts), while always using printed CRA amounts as printed. No opened 2025 CRA T1 form or guide states a universal intermediate rounding rule; if an official CRA source is found later, the CRA source wins.
- **2026-12-22 - 5000-D1 line 30000 ratio (line 7): keep exact precision.** Project decision (not a CRA rule): keep the exact ratio on line 7 and round once at line 9, avoiding arbitrary intermediate rounding error where 5000-D1 prints no precision rule. If an official CRA source is found later, the CRA source wins.
- **2026-12-22 - Zero CPP months (Schedule 8 Part 2).** Project decision (not a CRA rule): for someone 70 or older all year (printed condition (g), months = 0), use $0.00 for lines B, C, D and E (Schedule 8 prints rows 1–12 only); for someone under 18 all year with an amount in T4 box 16 or 16A, show an unsupported warning instead of a number. If an official CRA source is found later, the CRA source wins.
- **2026-12-22 - Codex leads the UI design.** Raj's choice: GPT-6.3 Astra at medium effort, instead of Gemini.
- **2026-12-22 - Design starts now.** Raj's choice, while the last engine reviews finish. Building the app still waits for his engine approval.
- **2026-12-22 - Grow to all of Canada.** Raj's choice. Order: everything federal, then everything in Saskatchewan, then the other provinces and territories one at a time. Version 1 stays the starting point.
- **2026-12-22 - Ask which slips a person has.** Raj's choice. The person is asked about first, then picks their slips, and only those are shown.
- **2026-12-22 - Keep building without waiting.** Raj's words: "Start taking work as you need it don't wait for me". Federal and Saskatchewan work run side by side, before he approves the engine. Tests are lined up for later parts too. He is told when federal is done, and work carries on. This is not his approval of the engine (issue #12), and the app still waits for that.
- **2026-12-23 - Version 1 scope updated in `PLAN.md`.** Raj's approval. It now lists the parts finished on 2026-12-22 and 2026-12-23. This is not his approval of the engine (issue #12).
- **2026-12-23 - All Claude and Codex models may work on this.** Raj's choice, alongside Antigravity. Use a powerful model for work that needs more thinking, and a small one for simple tasks. The builder still never approves its own work.
- **2026-12-23 - Agents keep a work log.** Raj's choice. Every agent adds what it did to `WORKLOG.md`.
- **2026-12-23 - Other languages are allowed.** Raj's words: "you are not only restricted to typescript". The engine stays in TypeScript for now; independent checks may use another language.
- **2026-12-26 - Raj approved the engine report.** Raj's words: "i approve the engine report" (issue #12, `docs/engine-report.md`, which describes `main` at 79a4aa5). Building the app and connecting it to the engine no longer wait for this. Parts merged after 79a4aa5 keep the same checks: CRA sources, returns worked by hand, and approval by an agent that did not build them.
- **2026-12-26 - Long screens are split into short steps.** Raj's choice. Extra checks show only when an earlier answer makes them apply, and no check the engine needs is dropped.
- **2026-12-26 - Page plan for the screens.** Raj's approval: "yes, add the page plan to the screens" (issue #30). The order is Welcome, About you, Your year, Your slips, Enter your amounts, Last checks, Review, Your estimate, What to do next. Answers are saved only on the person's own device, with a button to clear them. One person at a time for now. The refund shows only at the end.
- **2026-12-26 - The screens ask for a name.** Raj's choice. It is optional, labels the estimate and stays on the device. It never goes into the engine. The screens do not ask for a SIN.
- **2026-12-26 - Raj approved the screen design and asked for the real app.** Raj's words: "yes, start building the real app" (issues #262 to #265). It runs only on the person's computer, as one file that opens with a double click. The engine runs inside the page. Nothing is sent, and nothing goes online until Raj says so.

Proposed items stand once Raj tells an agent to start step 2, unless he changes them.
