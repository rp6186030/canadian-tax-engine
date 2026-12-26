# BrightTax app, first build

From the project folder run `npm ci` once and then `npm run app:build`.
Double-click **ui/app/dist/BrightTax.html**. You can copy that one file to another
folder and open it without a server or an internet connection. Rebuild after
changing the app, engine or rates.

This test page runs the invented [one T4 return](../../tests/returns/04-middle.json)
through the engine. It should show an estimated balance owing of **$7,004.09**.
The page has no entry form yet. It does not save anything. BrightTax is not
certified by the CRA and cannot file a return.

Vite puts a classic script, the engine, both 2025 rate files and the styles in the
HTML. The page allows only the script and styles whose hashes match the build.
It blocks connections, frames, outside files and form submissions. The generated
file stays out of Git.

## Connecting the screens

Replace the test page in `main.ts` and remove `sample.ts` and its test when the
entry screens arrive. Never start a person's answers from the example.

1. Start with `newDraft()` in `answers.ts`. Use `session(draft, describe)` from
   `estimate.ts`. The screen supplies `describe(draft)`, a function that returns
   the currently applicable controls for **all** pages and steps. Include empty
   boxes and questions the person has yet to see. Leave out hidden ones. Rebuild
   this list from answers every time, including after loading a draft.
2. Make changes through `session.edit(page, change)`. It clears the displayed
   result immediately and reopens any page whose questions or fields changed.
   Changing the topic list also clears the final choice of slips and claims.
3. Call `finish(draft, page, form)` only when the person finishes a page.
   Opening it or skipping it leaves it unfinished. Use `unfinished(draft, form)`
   for progress. A missing answer still blocks the result even after Finish.
4. Call `session.run()` for a fresh result. Only `status === 'estimate'` has an
   outcome, lines, checklist, notice and optional benefits. Keep benefits separate.
   Use the engine's `formatDollars` for amounts. An invalid entry gives `problems`
   and an unsupported return gives `reasons`. Each includes a page and box from
   `locate`. A general error gives a short message and keeps the entries.
   Show `leftOut` paths so the person can see which answers were kept but excluded.

### Entries and controls

- Use dotted paths such as `t4Slips.0.box14` in `draft.values`. Keep the typed
  text. A missing key is unanswered. An explicit empty money box becomes
  `null`, and `0.00` stays zero. For example, `$1,234.5` becomes `1234.50`.
  Ambiguous grouping and extra decimal places are refused. The engine decides
  where a negative amount is allowed.
- Store yes and no as the strings `true` and `false` for boolean controls.
  Keep the engine's choice codes for menus. Set `nullable` only when the
  engine accepts a blank or uncertain answer. The personal fields and all
  scope questions are already included. Pass only the question IDs actually
  shown to `answerNone`. It does not answer questions added later.
- Put the chosen section IDs in `selected`. Confirm the list with
  `values.pickedAll = 'true'`. Unselected sections get their engine-defined
  empty entries. A selected topic needs controls. Set the list size in
  `counts`, include a control for the list, and number its rows from zero.
  Use the same rule for a list inside a row. When deleting a row, remove its
  answers and renumber the remaining paths together.
- For a nested optional part, set `parts[path]` and give its control
  `whenOff: 'omit'` or `whenOff: 'blank'` as the engine requires. The latter
  sends null. An explicit empty object uses `group: 'empty'`. Use
  `group: 'unsure'` for an uncertain capital gains deduction history.
- Store display names only in `displayNames`. Never ask for a SIN. The two
  farm acquisition choices also stay out of the tax entries.

### Live questions

Use `forQuestions(draft, form, pending, includesHome)` from `entries.ts` for
current prompts and prerequisite problems. Pass the paths of confirmations
awaiting their wording in `pending`. For rental depreciation pass the actual
answer about including a home. The private read can temporarily supply a
confirmation to an engine reader. Its result contains no tax entries or amounts
and cannot be used as the app's `Ready` input. The usual calculation always
reads the original answers again.

Use the engine's exported question text for fixed prompts. For incomplete
benefits and building rows, `questions.ts` also exports `childQuestions`,
`householdQuestions` and `buildingPrompts` for use as soon as their inputs are
available. Use the parcel number from `preselectedParcel` when there is just one
eligible parcel. Add the live prompt and the exact applicable sentences to
each confirmation control. `farmConfirmation` does this for the farm classes
and linked land. Read the tests in `tests/questions.test.ts` for examples.

Record `tick(draft, path, sentence, checked)` for each statement actually seen,
including false for a statement left unticked. Keep instructions and headings
out of this list. An unseen sentence blocks completion. Once the person finishes
the page, all ticks mean Yes and any unticked statement means No. A changed
sentence needs a new review.

### Saving a draft

`localDraft(() => window.localStorage)` in `storage.ts` uses
`brighttax.app.2025.v1`. Save only the draft. A browser may disable storage
for local files. Tell the person if saving fails. A missing copy, an unavailable
store and an incompatible copy have different load results. Leave an unreadable
copy alone. The preview uses a different key.

## Checks

- `npm run app:check` checks the browser code. Only the app adds browser types.
- `npm test` runs the type checks and test suite together. The test-only loader
  compares entries and results for every JSON return under `tests/returns`.
  The field checks flag new engine sections and fields for review.
- `node ui/app/tests/mutations.mjs` makes 26 isolated mistakes in memory and
  checks that the tests catch each one. It leaves the source files unchanged.
