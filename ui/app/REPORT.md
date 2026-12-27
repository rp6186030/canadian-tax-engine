# BrightTax slips, claims and family benefits

Double-click **ui/app/dist/BrightTax.html**. Enter one Saskatchewan return at a time.
The copy works offline. The partner’s figures come from their own return.

## App 3 batch D5 · December 26, 2026

This build includes D1 and the C3 removal fixes at 0afc6f9c. It includes the hand-worked
[disability cases](../../tests/returns/app-disability/README.md) through
aa6aa423. No engine, tax data or expected amount changed.

| Page | Entries and checks |
| --- | --- |
| Disability amount for yourself | The two statements behind `disabilityAmount.meetsConditions` cover the severe, prolonged impairment, CRA approval for 2025 and the medical exception. The approval period and all care options come from the same engine question. The stored evidence includes its full wording. An under-18 claim stops at the first statement. Continue without this claim removes the topic and returns to Your slips. |
| Disability supports | `disabilitySupports.paid` and `.reimbursed` use T929 columns 2 and 3. `.schoolWeeks` counts actual attendance, independent of T778 and T2202. `.otherEarnedIncome` shows the full program list. `.meetsConditions` keeps the four alternative purposes in a single statement. The engine distinguishes a warning from a stop when the income limit matters. |
| Medical expenses | With T4 pay, a T929 claim needs a line 33099 entry and the wage-loss question because 21500 enters the refundable supplement. An explicit zero and the medical confirmations are required even for a person with no medical claim. For disability-supports/01 and 05 these additional answers follow the live help. The tests compare the parsed entries with this explicit medical section and compare the entire output to the unchanged original. |
| RDSP income and repayments | The engine gets each selected T4A box 131 once for line 12500. With no positive slip, `rdspRepayment.hasIncome` catches a missing T4A. Otherwise the page shows the slip amounts. An explicit `.repaid` opens `.amount` and the two live statements behind `.meetsConditions` for line 23200. Only the latter two enter the repayment section. No repayment sends null. The previous year's repayment needs no current slip. Partner amounts stay on Your partner. |
| Last checks | `rdspIncome` covers missing and wrong-year slips, payments after death, deregistration and rollovers. `otherDeductions` still checks the exceptions on line 23200. `disabilityAmount` here is a transfer from someone outside the two dependant lists. It never answers the self claim. No scope question was removed or reworded. |

**Interactions.** Each dollar can appear only once across T929, 33099 and
33199. People can allocate different parts of an eligible expense. BrightTax
has no receipts to compare, so the person confirms the allocation.
The filer answers Schedule 11 box 32005 separately. That question also
covers a certified impairment affecting full-time study. A No conflicts
with a confirmed 2025 approval on the self page. Schedule 6 has a separate
choice and eligibility check. Neither a caregiver claim on someone else's
return nor their claim to an unused credit is entered on this return.

**Edits.** The evidence for the self claim reopens at age 18 and on
medical edits. T929 conditions follow the actual costs, help, work, study
and medical entries. Its program question follows T4E boxes 17 and 33
and the T4A question about unlisted boxes. The T4A list, box 131,
repayment amount and decisions control the two repayment ticks.
A reload during typing retains the original comparison. Changing only
the formatting or tax withheld keeps the answers. Removing the slip
or deselecting T4A reopens the question and retains the repayment amount.
Changing the amount reopens the relevant Last checks. The engine supplies
the T778 comparison before lines 21400 and 23500 and the final line 26000.
A person with no other supporting person has no income comparison.
T1206 asks about a partner for line 45200 only while it is positive.
The tests change a repayment with and without crossing zero on that line,
and check a T929 edit that leaves the income unchanged. The scope table
below remains the evidence for all 95 questions.

**Browser checks.** The supported 01 and 02 cases show refunds of
$3,818.99 and $1,403.16. Case 03 combines T778, T929, medical expenses
and an earlier RDSP repayment. It shows $32,600.31 on 23600, $1,350.70
on 45200 and a $6,231.56 refund. Chrome compares listed lines as well
as the settlement. It also covers disability/01–06, disability-supports/01,
02 and 04–06, and all six [RDSP returns](../../tests/returns/rdsp-income/README.md).
Cases 02, 03 and 06 cover both lines 12500 and 23200. Case 06 has a
repayment larger than current income. The app never caps it at box 131.
Self-employment remains outside the app. The CPP disability and job
case now enters the actual T4A(P) and stops at the Schedule 8 question.
The box 21 change belongs to #285 on another branch.

**Browser reruns.** Under high load, a previous-file test missed the
province during Chrome's type-ahead search. It now presses S and checks
the complete selection. A separate run saw an empty two-tab conflict
warning once. Four consecutive diagnostic runs preserved the original
saved copy in both tabs, showed the warning and switched off saving
in the conflicting tab. The full rerun also passed the two-tab check.
I could not reproduce the empty warning or tell from that earlier run
whether the copy changed. No storage code changed in this join.

**CRA sources checked December 26, 2026.** The
[disability guide](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4064/disability-related-information.html)
distinguishes other programs from DTC approval. The
[claiming instructions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/segments/tax-credits-deductions-persons-disabilities/disability-tax-credit/claiming-dtc.html)
cover approval, earlier years and transfers.
[Line 31600](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31600-disability-amount-self.html)
covers attendant care and the under-18 supplement.
[Line 21500](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-21500-disability-supports-deduction.html)
and the [T929 notes](../../docs/disability-supports-2025.md) cover supports.
[Line 23200](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-23200-other-deductions.html)
covers repayment of previously reported income.

## App 3 batch C3 · December 26, 2026

This branch includes D1 on main at 97d8d436, the pension pages at 3f435709, the C2 review fixes at 9b07bc20
and the hand-worked
family returns at bd298ad2. No engine, rate or expected number changed.
Pension splitting (T1032) is a separate batch.

**Removing entries.** In family 08, removing Child care now keeps the $11,000.00 visible,
reopens the transfer statements and asks for a fresh check on Dependent children.
The check survives a reload and follows the child. With no remaining claim,
the reviewer's figures match exactly on lines 31800 ($16,052.00), 58480 ($27,972.00)
and 48400 ($5,039.70). A separate test keeps $2,000 claimed elsewhere and compares
the full return against one entered without T778. The wage-loss stop now says
that this version cannot enter the missing payment details.

The table test starts from a complete T4 return (a nil return when removing the T4).
For each supported topic it takes entries from a hand-worked example, removes
the topic, reconfirms the list and checks, and compares all engine entries and the
whole estimate with the untouched return. It also tests answers linked to the
removed amounts by the shared table. Only the list of omitted entries may differ.

Other gaps in the table concerned answers that named an entry but did not name
its topic switch. On main these were Last checks about other income after removing
support received, family investment questions after removing joint interest or
dividends, and the partner's benefits answers after removing the partner's net
income directly. In normal use a marital status change also clears those partner
answers. C3 adds the child's disability statements after removal of the partner's
caregiver transfer or medical care answer, and the adult eligible dependant check
after removing a child's claim. Switching to paid-only support and declining a
previously selected transfer of line 30500 now cover the same cases. The shared rule now checks the old paths before
a sibling takes the row number. The separate marked-child rule still protects an
unrelated sibling. The existing rules for donations from T4 box 46, other
dependants' receipts, tax treaty countries and comparisons against calculated
figures already check the row count, selection or remaining evidence.

### C3 recheck and pension pages

- The [T1, page 6](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf)
  can have a blank row 109. The [Federal Worksheet, page 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf)
  still needs row 2. Where this person's line 23600 is available, the adapter
  checks the entered row against the engine's federal rates, applyRate and
  minCents for rows 108–109. Otherwise the entry is still required.
- For transfers the check covers just the children on T778. If some have
  no worksheet, enter this filer's share for each child with a worksheet.
  The shares cannot exceed line 21400 or each child's total from all
  returns. If every T778 child has a transfer, the totals must cover 21400.
  The child-disability/02 split comes from its hand-worked README.
- Main had the same unconditional wage-loss stop. The answer now reaches
  the engine with or without 33199. It still stops when details could
  change 45200. The separate Last checks question about wage-loss plans
  remains in force.
- Main stored T1206 lines alongside the eligible child's key. On upgrade
  we attach that key to the line list, then check it against the current
  people and positive lines. A different claim requires another answer.
  New wording still requires confirmation on Your slips.
- Checked the other possible blank rows. On a transfer, federal row 98 and
  SK428 row 35 can be zero when the person has no taxable income. With
  taxable income copy what the rows would show, even without a filed return.
  Line 26000 and net income are explicit entries. Zero on 33099 can coexist
  with a claim on 33199. A second person's care claims might refer to
  children outside this list, so their total cannot be assigned to a child
  automatically. No other total on these pages shows that child’s share.
- The pension and family pages share the same Last checks list and edit
  handling. Pension and OAS entries affect comparisons via the calculated
  lines. T1206 uses the engine's positive claims, including 30300, 30425,
  58120 and eligible transfers. Line 31260 itself is outside that test.
  A dependant's RRSP, RRIF and pension amounts belong on their own return.
  Copy their resulting lines onto their worksheet here.

### What appears on each page

**About you** keeps the engine's question about claims outside these
pages. A person without dependants can pass it with No. **Your slips**
names a parent, grandparent, adult child, brother, sister and a student
transferring tuition. The four reviewed questions covered by that topic
are unchanged. The examples now name possible relatives and still mention
all four types of claim, T1206 and line 23200. A prior list confirmation
must be renewed. Opening a draft from C2 also reopens the child disability
question because the new wording asks about credit eligibility as well
as making a claim. The person's entries stay on the device.

**Dependent children** keeps the 2025 child list. Each
`dependentChildren[i].disability` is absent from the claim when the
answer is No. Yes asks about `caregiverAmount` for line 30500 separately
from a `transfer` for lines 31800 and 58480. The CRA decides disability
tax credit eligibility through T2201. Caregiver claims do not require
that approval. The transfer uses the child's federal T1 row 98
(`line98`), SK428 row 35 (`saskatchewanRow35`) and T1 line 26000
(`taxableIncome`). Only the chosen groups appear in `meetsConditions`.
Approval alone can mean no caregiver claim and no transfer.

**Child care** asks for the transfer's `careExpenses` after T778 when
both apply. Without T778 it stays on the child page. This amount includes
everyone's claims for that child after limits. The page shows only the
filer's own line 21400 for all children. The person must identify the
child's share, include amounts from other returns and check attendant care
on line 21500. BrightTax does not split a total across children. The
engine first compares incomes without T778 and the pending transfers.
It then computes the deduction with those transfers set aside. A change
to 21400 reopens the confirmation and keeps the entered care cost.
An edit leaving the deduction unchanged keeps the confirmation.

**Other dependants** asks about adult care, tuition and medical claims
separately on each `otherDependants[i]` row. There are no names or
identifiers to copy. The [form definition](dependants.ts) uses the live
prompts, keeping alternatives together in the statement they qualify.

- For `care`, use `netIncome` from T1 line 23600 or the amount that
  would appear if the person filed. For other figures use the worksheet
  instructions, including the live no-taxable-income direction. Leave an
  unknown figure unfinished. A healthy parent may qualify. The
  `eligibleDependant` part asks about `caregiver` and `meetsConditions`
  for lines 30400, 51100, 30425 and 58160. Only one eligible dependant is
  allowed across both lists. The page identifies whether this choice or
  `federalCaregiver` on line 30450 excludes the other for that person.
- Choose `saskatchewanAmount` for line 58200, 58400 or neither.
  An adult `transfer` uses the same three return rows as a child.
  Only the active groups appear in `care.meetsConditions`.
- Copy `tuitionTransferred` from the signed T2202 or equivalent and
  Schedule 11 line 32700. Enter `medicalExpenses` before the threshold
  and `line109` from row 2 of the line 33199 worksheet, normally T1
  row 109 (Quebec row 113). The period is the same 12 months ending in
  2025 as line 33099. The student's transfer and the medical claims
  share `otherDependantsConditions`. A No closes that part only.
- With T4 pay and line 33199, complete **Medical expenses** for the wage-loss
  check on line 45200. An explicit zero is required when there is no 33099
  amount. A conflicting answer about 33199 blocks the estimate.

### What must be reviewed again

The [shared table](dependencies.ts) records each choice, line, statement
group and confirmation. The [scope rows](scope-dependencies.ts) distinguish
a tuition correction from a medical or transfer change. Last checks
still asks about age 18, child support, disputed claims, partner transfers,
adult and child disability, tuition transfers and expenses outside the
covered conditions where applicable.

For `otherPersonSplitIncome`, [comparisons.ts](comparisons.ts) identifies
positive claims by person. It reads the individual Schedule 5 line 30450
row 3, SK428 worksheet 58200 and 58400 row 5, and the transfer worksheets
5000-D1 row 13 and 5008-D row 12. The eligible dependant and partner
checks retain their own line lists. Stable numbers identify both children
and other dependants through removals and reloads. Neither a new row
nor a new person taking over a claim inherits a deleted person's answer.
The comparison test changes the deduction, rechecks the care cost for
the transfer, then moves 45200 above zero and back with synthetic income
and expense changes. A change that leaves the same claims above zero
retains the split-income answer.

### Verification and sources

| Hand-worked family return | Width | Refund | Shared lines |
| --- | ---: | ---: | ---: |
| 08 · Child disability and daycare | 390 | $5,825.02 | 450 |
| 09 · Infirm parent | 768 | $3,501.73 | 174 |
| 10 · Child and adult transfers | 1280 | $8,103.61 | 198 |

Chrome typed all three and 19 more cases through the pages. It checked
the $11,000.00 deduction in 08 and confirmed that only the child in 10
had a positive transfer. The healthy parent case is infirm-adults/03.
Chrome resumed the draft from 6bfe250a and the released C2 file at
2637f8d7. Both produced identical saved answers. Shallow checkouts
replay those same captured drafts. All 6,878 tests, the offline build
and 96 Chrome settlements passed together in 62 seconds. Each test has
20 seconds to finish because full comparisons sometimes exceeded five
seconds while Chrome ran. No test was removed or shortened. The separate
mutation run caught all 128 isolated mistakes in 7 minutes 54 seconds.
The offline file matched a fresh build byte for byte. Chrome checked
keyboard input, labels, duplicate controls and overflow at larger sizes.
There was no manual screen reader audit.

The raw adapter check covered all 658 returns. The 94 production input
comparisons include these C3 differences. Each check compares all outputs
with the unchanged fixture route.

- app-family/08, child-disability/03, 05 and 06 and other-dependants/02
  carry a Yes for partner conditions without a claim. The live prompt
  calls for No.
- adult-dependants/02, 03 and 04 and infirm-adults/03 and 04 carry a Yes
  for tuition and medical conditions without either claim. The live
  prompt calls for No.
- app-family/09 and 10 omit line 33099. The pages require an explicit
  zero, both medical questions and the receipt conditions to review
  the supplement. The result including line 45200 is identical.

Checked December 26, 2026 against the 2025 CRA forms and the engine's
linked working notes. [Schedule 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf)
covers the caregiver and eligible dependant questions, including net income
when no return was filed. [Federal worksheet](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf)
pages 6 and 7 cover lines 31800 and 33199.
[Schedule 11](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s11/5000-s11-25e.pdf)
page 2 gives the transfer on line 32700. I checked the saved 2025
[SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf)
page 2 and [SK428 worksheet](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-d/5008-d-25e.pdf)
pages 1 and 2 visually, including the link from row 35 to worksheet
58480 row 8. See [child disability](../../docs/child-disability-2025.md),
[adult dependants](../../docs/adult-dependants-2025.md) and
[other dependants](../../docs/other-dependants-2025.md) for the sources
behind the live conditions.
## App 3 batch D1 · December 26, 2026

The five new pages use the engine for all tax calculations. See
[the remaining pages](pages-left.md) for later batches.

- **T5007**. Enter boxes 10 and 11 once per copy. Box 13 is local.
  Only O, A and a deliberate blank with review can proceed. Remove
  cancelled and replaced copies. Confirm the list even for originals.
  The box 11 check concerns the recipient and living arrangements when
  the payment arrived. A partner can have a slip even if the filer has
  none. BrightTax stops for assistance received while living together.
  The engine does not choose who reports it by comparing net incomes.
  Keep T4 code 77 separate and check benefits missing from either slip.
- **Canadian income without slips**. Use actual dividends. Keep refund
  interest separate from either owner’s investment share. The engine
  gives guidance alone for joint interest and requests a shared answer
  when needed on the last investment page. Each confirmed share follows
  the sources, relationship and age group. A sole owner with no joint
  answer keeps a completed T5 across a birthday correction.
- **Expenses and instalments**. Show the live exclusions and group
  examples by category. Changing a fee reopens the applicable foreign
  expense statement while preserving the slip and unrelated statements.
  T3 box 42 and the source amounts can affect a fee confirmation.
  Instalments are independent. All required amounts need an entry,
  including zero. Blank T5007 amounts stay blank.
- **Picker review**. Compared `dividends`, `dividendType`,
  `familyDividendTransfers` and `relatedBusinessDividends` with the
  revised Canadian dividend topic. It still covers uncertainty, private
  businesses, family funding and transfers through trusts and points
  to Other investments for T4PS, foreign companies and capital gains
  dividends. Compared `sharedDividends` with the remaining joint topic,
  including unknown shares, trusts, estates and someone else’s property.
  Compared `universalChildCareBenefit` and `benefitsOutsideSlips`
  with Other government payments or repayments. Keep all RC62 cases
  and payments or repayments still missing. Both the topic and the live
  question exclude salary or wages already reported under T4 code 77.
  Keep all of T5007 box 10. The repayment reaches 22900 once. See
  [T4 instructions](../../docs/t4-amounts-2025.md) and
  [T5007](../../docs/ei-social-benefits-2025.md).
- **Drafts from main**. Compared the old descriptions of government
  payments, T5007, interest, dividends, joint ownership and instalments
  with this wording. If none was selected, keep the exact earlier list
  confirmation. It already covered unreported repayments. Excluding an
  entered repayment can change a Yes, so reopen that answer alone.
  A new topic or an unrecognized list still needs review.
- **Chrome**. The four app-everyday returns gave a $593.90 refund,
  zero, $3,627.83 owing and $700.30 owing. Compared 143, 103, 100 and
  116 lines to the handwritten examples and all 150, 108, 106 and 133
  displayed lines to separate calls in Node. Also checked a minor with
  a dividend, changing ownership, cancelled and uncertain report codes,
  duplicate review, assistance for another person, uncertain expenses,
  zero claims and missing instalments.

### CRA sources checked December 26, 2026

The printed forms were [T5007, pages 1–2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5007/t5007-fill-25e.pdf),
[5000-D1, pages 1–2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf)
and [5000-R, page 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf).
[T4115, chapter 7](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4115/guide-t5007-return-benefits.html)
gives the report codes. The blank choice is an app safeguard.
See [line 12100](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12100-interest-other-investment-income.html) for small accounts,
[line 22100](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-22100-carrying-charges-interest-expenses.html) for excluded expenses and
[line 47600](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-47600-tax-paid-instalments.html) for the instalment reminder.

## C2 with pensions · December 26, 2026

- Income and support come before Form T778. Its two figures can show
  while entering care expenses. An open edit cannot replace an answer or
  produce an estimate. A settled change to the two figures reopens the
  comparison before checking line 58210 and the claims affected by split
  income. Changing CPP survivor income on family 06 exercises that order.
- T4A(P) box 20 supplies total CPP. Box 16 is already included. Check
  it separately for T778 line 6, alongside T4A box 130 and taxable
  awards. Schedule 6 uses taxable awards. Neither CPP disability nor
  survivor benefits count as working income there. The disability
  supplement has its own explicit choice and eligibility statements.
  Copy the number of disability months from T4A(P) box 21 as a whole number
  from 1 to 12. Leave an empty box blank, even if box 16 has an amount.
  With T4 pay and CPP disability, the engine decides whether it needs the
  count and supplies the reason when it cannot estimate. Correcting only
  the months reopens the slip confirmation. The two income comparisons
  and the split-income check reopen when their calculated evidence changes.
  A confirmed draft saved before this box was added keeps its answers and
  has no saved month count. See [child care](../../docs/child-care-2025.md)
  and [seniors](../../docs/seniors-2025.md).
- Chrome includes family 06 and 07, support-payments 04, rrsp-income
  06, t4a-students 06, the pension cases and all three retired couples.
  A separate run adds CPP to support-payments 04 and compares all lines
  with a direct call. Two examples put CPP disability beside survivor
  benefits, one with child care and one with a taxable award and the
  workers benefit supplement. A draft made in 2637f8d7 resumes with
  its support answers. The older family and claims drafts still resume.
- All five `cpp-disability-pay` returns run through the adapter and match
  the engine. Chrome types 03 as written. It also types 01’s slip and
  workers benefit entries and compares all rows for a variant without the
  separate disability amount. The full 01 return still needs the D5 page
  for the person’s own disability amount. The business examples 04 and
  05 use the test-only business form definitions.
- The two removal actions keep their own meaning. Recheck the revision
  before the next edit and 100 ms after a completed save, outside the
  write lock. Chrome simulates the first verification read seeing the
  old copy and no storage event. The follow-up check clears the tab.

## Family and pension pages together · December 26, 2026

- In `dependencies.ts`, `employee.ts` and `main.ts`, save the original and
  typed values on each keystroke. Settle on leaving, continuing or loading.
  Keep evidence during an open edit. On a real change, recompute the
  affected family figures and use `answerChanged` for both family and treaty
  evidence. Keep child numbers even as rows move. Treat nicknames as labels.
  `storage.ts` keeps a per-tab backup until the write finishes. A competing
  tab’s newer save takes precedence.
- In `entries.ts`, `elements.ts` and `fields.ts`, keep the foreign questions
  with their pension, family comparisons with their claims, and both sets
  of choices and month names. In `scope.ts`, `scope-dependencies.ts` and
  `pages.ts`, keep family topics and calculated checks alongside the CPP,
  survivor, RDSP and spousal-plan checks. Show couples the T1032 warning.
  Selecting pension splitting stops the estimate. A pension credit
  transfer is separate. See [the pension checklist](pension-review.md).
- Keep both sets of browser and dependency tests, including the family
  keyboard and child corrections, all pension routes and saved claims and
  family copies from c20fd48b. Family 06 and 07 need C2.
- Chrome entered the three retired couples using the visible controls.
  The results were $7,083.57 owing, a $1,548.05 refund and $19,916.67 owing.
  The handwritten returns checked 120, 147 and 114 displayed lines.
  A separate call in Node checked all 138, 156 and 131 lines including
  those omitted on paper. The third filer entered the British withholding
  and confirmed exemption in the paying country. The page explained
  the refund, skipped the credit amount, and showed the engine’s refund
  reminder without a T2209 or T2036.

## App 3 batch C2 · December 26, 2026

This build includes main through c20fd48b and the two new
[hand-worked family returns](../../tests/returns/app-family/README.md)
through f0ac3367. The engine, rates and expected numbers are unchanged.

### C2 review changes · December 26, 2026

- On the advances-only route both claims must be explicitly declined.
  The page asks for both RC210 box 10 totals and the filer's box 11.
  If either box 10 has an amount, answer `canadaWorkersBenefit.reportsBoth`.
  This answer is for the page only. Changing either amount, a claim choice
  or the relationship reopens it. The current engine does not allocate box 10
  in this case. Schedule 6 lines 43 and 49 and T1 line 41500 are zero.
- The engine reader requires all four partner fields to carry box 10.
  The calculation copy uses false, zero and false for the three unused
  details. A change back to claiming restores the entered details.
  The live prompts for `cwbPartnerExemptIncome` and `cwbBox10Choice`
  say to answer No without a claim. We derive those answers only after
  both No answers. The death check still applies to a Schedule 6.
- The full app output is identical for either reporter across eight
  combinations of saved eligibility, income and disability answers. Feeding
  those combinations straight to the engine gives the same entire result
  with one exception. If eligibility and disability are both true, the
  engine adds `CWB_PARTNER_SUPPLEMENT_CHECK` even without a claim
  ([reader](../../engine/input/sections/canadaWorkersBenefit.ts#L244)).
  The test checks that exact difference separately.
- Form T778 page 1 requires the provider to issue a receipt. The amount
  now has instructions for a missing receipt and a separate statement
  in the same group as the live conditions. A missing tick on a positive
  claim prevents an estimate. The full Part C and school definitions are
  under **Check the exceptions**. Chrome checks this disclosure and the
  receipt warning, both RC210s without a claim and an edit to support from
  $1,000 to $33,000. After the earlier checks, Review returns to T778
  before the final line 58210 and split-income questions.
- Both support checks are above the totals with an example. The checks
  cover more than the selected direction, including a recipient's legal
  fees and a refund of previously deducted support. An unused side has
  no amount questions. No other supporting person on T778 means no
  comparison, separate income or Part C entries. Part D can still apply
  to a student. Declining transfers leaves only line 26000 when needed
  to compare incomes for marked children. Otherwise no transfer figures
  are required.

All 6,843 tests passed on a standalone rerun in 13 seconds after two
five-second timeouts in a busy parallel run. Chrome passed all 74 return
comparisons and the two additional review routes. The mutation check
caught all 112 isolated mistakes, including the new reporter, unused
partner fields, receipt statement and order of reopened questions.

### Pages and inputs

Choose the topics in Your year or Your slips. RC210 already appears in
the reviewed topic name and help. The [95-question review](scope-review.json)
still covers the same wording. The new pages use the engine prompts in
[working-family.ts](working-family.ts). Only the calculation copy gets
derived entries.

- **Support payments** comes after family details. Choose paid, received or
  both. For each selected side enter `supportPayments.paid` or
  `supportPayments.received` with `total` and `childSupport`. An unused side
  is null. The engine reader asks for `received.ownSupportDue` on a
  shortfall. Its condition function supplies `meetsConditions` statements.
  Both `supportPaid` and `supportReceived` are asked here even when totals
  match. Check each person before combining amounts. An eligible dependant
  still brings up `childSupportPayable`.
- **Canada workers benefit** follows the other claims. This is also where
  to enter advances without claiming the benefit. Under
  `canadaWorkersBenefit`, answer `claimBasic` and
  `claimDisabilitySupplement`. For a couple claiming either part, answer
  `partner.isEligibleSpouse`. If eligible, enter `partner.workingIncome`
  from Schedule 6, line 5, column 2 and answer
  `partner.hasDisabilityTaxCredit`. Otherwise the live help calls for zero
  and No on these two entries. Copy `advancedBasic` and
  `advancedDisability` from your RC210 boxes 10 and 11. Copy
  `partner.advancedBasic` from their box 10 even if they are ineligible.
  Confirm any blanks. Only one partner may claim the basic benefit. Each
  person reports their own box 11. Lines 45300 and 41500 affect the tax
  estimate. Child and groceries benefits remain separate.
- A claim brings up `meetsConditions`, plus `hasEligibleDependant` with
  children and `includeExemptIncome` with positive T4 box 87. Neither
  line 58210 nor July benefit answers decide eligibility. Last checks
  includes `cwbPartnerDied`, `cwbPartnerExemptIncome` and `cwbBox10Choice`
  for a couple claiming either part. An unchanged status without a partner answers the
  no-partner cases on the calculation copy. Children with a workers
  benefit claim bring up `sharedCustodyDisagreement`. The partner checks
  include `partnerMedicalAdjustments` and the final
  `otherPersonSplitIncome` comparison checks line 45300.
- **Child care** appears during Last checks, after the other entries needed
  for the income comparison and before the checks that need the resulting
  deduction. Identify the other supporting person under Form T778. That
  person can be a parent other than a partner. No means
  `childCare.otherPerson` is null. A coupled filer can confirm the displayed
  partner income only if it is the correct person and figure before lines
  21400 and 23500. Otherwise enter `childCare.otherPerson.netIncome`.
- Choose one T778 group per 2025 child. The three counts are
  `childCare.childrenWithDisability`, `childrenBorn2019OrLater` and
  `childrenBorn2009To2018`. Exclude children outside the claim. Enter
  `childCare.expenses` from receipts for eligible care given in 2025.
  With another supporting person enter both people’s eligible payments
  together. With no other supporting person enter your own payments.
  BrightTax keeps no receipts.
- Compare both full-year incomes. The lower earner generally claims.
  On a tie agree who claims. If an exception applies the higher earner
  works out their claim first. One No to the question about another claim
  and Part C periods supplies zero for `otherPerson.claimed`,
  `otherPerson.situation.weeks` and `otherPerson.situation.partTimeMonths`.
  Yes opens all three boxes. When the engine gives a higher earner no
  deduction because there is no exception, the estimate says why and links
  back to the answer.
- Answer `childCareOvernight`, `childCareDisability`, `childCareAbroad` and
  `childCareStudy` on this page. Only Yes to study opens
  `childCare.study.fullTimeWeeks` and `childCare.study.months`. Finish
  `childCare.meetsConditions`. The six direct care and support checks
  are stored as `questions.*` and do not repeat later.

### Changes and stops

The engine first reads the return without child care, keeping unrelated
checks in force. T1 line 23400 in that read is before both deductions.
For a loss the engine’s floored 23600 supplies the comparison figure.
Only the two incomes appear. No projected refund leaves this read.
`childCare.exceptions` and `questions.childCareStudy` save both displayed
figures with the answer. A change in either reopens them. Withholding
alone does not. The final comparison checks use the return with child care.

The [answer table](dependencies.ts) tracks the child on each T778 row,
the other person, amounts and periods, support direction and shortfalls,
work, school, residence, age 19, claim choices, eligibility and both
RC210s. The [Last checks rows](scope-dependencies.ts) cover the same
sources where they affect a scope answer. Typed amounts remain available.
An unfinished year does not cross an age boundary. A draft from before
the child counter now goes through migration even if otherwise readable.
It loses the two old comparison answers and their evidence when they
could refer to an earlier child. The counter starts above active keys.
The claimant, children, amounts and unrelated answers stay.

Missing comparison figures leave the page unfinished. Claiming for
someone 18 or older on T778 points to that child. Overnight limits,
foreign care, unsupported support arrangements, unresolved child
support shortfalls, a partner’s death or exempt income, competing claims
and some RC210 allocations can stop an estimate. Follow the linked answer
and the engine’s reason. Child disability tax claims, other dependants
and medical expenses on line 33199 are still outside this build.

### Sources and verification

Checked December 26, 2026. [Schedule 6 E (25), page 5, Step 4 before line 44](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf)
says that when neither claims the basic benefit, “one of you must report
the amount from box 10 of all RC210 slips as if you were claiming it.”
See also the [partner and RC210 notes](../../docs/partner-workers-benefit-2025.md),
[Form T778 E (25), pages 1–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t778/t778-25e.pdf),
[CRA Folio S1-F3-C1](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-3-family-unit-issues/income-tax-folio-s1-f3-c1-child-care-expense-deduction.html)
and the existing [support payment sources](../../docs/support-payments-2025.md).

| New household | Refund | Lines checked in Chrome |
| --- | ---: | ---: |
| 06 · Two working parents, daycare, both RC210s and benefits | $3,610.87 | 510 |
| 07 · Separated parent, support received, daycare and workers benefit | $5,627.70 | 176 |

Chrome checked $23,665.86 and $27,616.44 beside the comparison in 06.
The full run included all 655 raw returns, 72 production input comparisons
and 74 browser settlements, including 22 C2 cases. It also checked a stop,
the higher earner with no exception, and the saved draft from 5921a97d
after removing the claimant and before adding a replacement. The latter
uses bytes captured by running the replacement route against that build.
Both released drafts and unreleased ones with stale comparison evidence
were tested. The 6,840 tests and browser run passed together in 54 seconds.
The separate mutation run caught all 107 isolated mistakes in 3 minutes
27 seconds, including restoring the old row numbering and removing the
upgrade reset. The offline file matched a fresh build byte for byte.
Chrome exercised 390, 768 and 1280 px. There was no manual screen reader
audit.

The raw round trips preserve every entry. The production tests compare
the remaining entries and all results when live instructions differ.

- In `child-care/05-married-higher-income-studies` the file records
  $7,775.00 for the lower earner’s claim. T778 Part B directs the higher
  earner to skip lines 8 and 9. Line 8 is for a higher earner’s claim on
  the other return. Chrome followed the live help and entered $0.00 here.
- `partner.meetsConditions` is true without a claim in child-care 04–06,
  family-workers-benefit 05, partner-workers-benefit 02 and 06 and
  app-family 06. The live question calls for No without a claim.
- workers-benefit 06 has the same unused Yes for CWB conditions.
  partner-workers-benefit 07 records $14,000.00 working income for an
  ineligible spouse. The live instructions use No and zero respectively.

## App 3 batch C1 · December 26, 2026

### Child identity after a removal

The next child number is saved on the device. It stays above every active
key, even when the list becomes empty. Older drafts initialize it before
a row changes. The split-income check follows the person, so a replacement
gets a fresh question even if the same lines stay positive. Chrome removes
the eligible dependant, reloads, adds a different child in the same place
and checks that Yes stops the estimate. The mutation restores the former
numbering and fails the empty-list and replacement test.

I checked the other lists. July 2026 rows move with their own evidence and
a new row has no legal answers. Removed slip values and confirmations are
deleted together. Slip count changes also reopen the checks about the list.
Donations use totals, with no separate receipt rows. The C2 care groups
move with the 2025 children and child count changes reopen child care.
Support paid and received and the two RC210 entries have separate fields.
None of these lists reuses a removed person’s saved comparison.

### C1 recheck · answers that depend on the calculation

I checked all 95 questions in `engine/input/questions` and the partner,
child care, pension splitting and senior questions. Two checks in C1 and
one more in C2 depend on figures calculated on this return.

- **Saskatchewan child amount** (`childAmountExceptions`). Show both
  taxable incomes for a couple claiming 58210. The filer’s 26000 comes
  from the engine. Copy the partner’s 26000 on Transfers, even after No.
  Never substitute net income from 23600. A declined transfer still sends
  null to the engine. The typed examples without a transfer assume a
  partner with no deductions after 23600. The tests enter 26000 separately.
  The claimant and marked rows matter. The draft keeps row numbers
  independent of nicknames. Removing an unmarked sibling preserves the
  other choices. Removing the last marked child requires a new claimant.
  See the [2025 Saskatchewan guide, line 58210](https://www.canada.ca/en/revenue-agency/services/tax/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html#line-58210).
- **Split income** (`otherPersonSplitIncome`). The person and the set of
  positive claims matter, not the size of a positive claim. The page lists
  partner amounts 30300, 58120 and 30425, eligible child amounts 30400
  and 58160, the partner for 45200, and partner transfers 32600 and 58640.
  C2 also checks the eligible spouse on 45300. For C3, identify the person
  for 30450, 58200, 58400, 31800 and 58480 before enabling those claims.
  See [Form T1206, charts A to C](https://www.canada.ca/en/revenue-agency/services/forms-publications/forms/t1206.html)
  and the matching engine check in `federal/other-person-split-income.ts`.
- **Child care** (`childCareStudy`, C2). Compare both full-year net
  incomes before lines 21400 and 23500. The Part C periods, other claim
  and equal-income agreement also use this comparison. The other 92
  scope questions ask about records, eligibility or choices. For example,
  `partnerSocialAssistance` asks about payments and stops for a separate
  check. It does not ask the person to calculate a higher income. Support
  shortfalls use the payments entered. Pension dates, CPP elections,
  T2205 attribution and the completed joint T1032 figures are direct
  entries. A receiving partner checks lines 21 and 22 on that joint form.
  Later pension income changes will also affect the two checks above.

[The comparison read](employee.ts) sets aside only the closing comparison
group on a temporary copy. The two questions can apply together and either
can stop a return. All earlier checks must be complete. If the engine cannot
supply the figures, the page withholds the questions and points back to the
problem. Only [the facts being checked](comparisons.ts) reach the page.
Neither the temporary answers nor an estimate are saved. Every Yes
(including uncertainty) and No records the facts at that moment. A changed
fact clears that answer through the shared dependency table. The actual
estimate still needs every answer and a completed Review.

Chrome reloaded on the comparison page and corrected T4 pay before the
first Review. The original $59,052.04 became $61,052.04 or $54,052.04.
The original No and Yes each reopened. With $6,500 in medical costs, a
change from $80,000 to $45,000 added 45200 to the split-income check.
The reverse change removed it. No refund appeared during these corrections.
The November to January CPP regression, unchanged withholding, changes
that leave the same claims positive, declined transfer and missing 26000
are also covered.

### C1 review follow-up

- One partner claims first. Every child has a separate Yes or No for inclusion
  when someone claims. The app projects only the marked children as the
  filer's claim. When the partner claims, the transfer page checks the marked
  count against SK428 line 58209 and checks the full line 58210 against the
  same unit in the Saskatchewan rate file that the engine validates.
- Yes or Unsure about a part-year eligible dependant stops beside that choice.
  The checklist repeats the limit. See [Schedule 5, pages 2–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s5/5000-s5-25e.pdf).
  The partner page points to [CTB9](https://www.canada.ca/en/revenue-agency/services/forms-publications/forms/ctb9.html).
  Both were checked December 26, 2026.
- Last checks now asks the income questions last. The figures and the
  answer are saved together, before the first Review. See the audit below.
- The browser check watches IDs and control names on every edit, including
  typing and correcting July birth years and child income. Redrawing starts
  after the actual form item and keeps focus, caret and open help. Nicknames
  never identify a legal answer. A spelling edit preserves all checks.
- Chrome rebuilds the prior release at 3147686d, saves a married draft with
  children and replaces the HTML at the same path. It resumes without
  changing About you. Shallow checkouts replay the saved bytes in
  [the fixture](tests/drafts/3147686d.json). The new route requires a fresh
  list confirmation and Last checks.

### Decisions and checks

- About you uses the engine’s full status-change and other-dependant questions.
  The partner and children pages follow those answers. A couple without
  children or transfers has one partner page. Line 23600 is required even
  with no partner claim. Blank means unfinished. RDSP amounts, support
  conditions and transfer boxes appear only when needed.
- A couple chooses one claimant and marks each child included on line 58210.
  If both qualify, the lower taxable income on line 26000 goes first.
  Choosing the partner puts every child at `none` here and opens the
  transfer decision. No leaves out any remainder, with a warning on the
  transfer page, Review and the estimate. Skip for now leaves the page unfinished.
- [Family fields](family.ts) include all inputs for both transfer schedules.
  Copy federal lines 30000 and 32300, row 96, SK428 lines 58040 and 58560,
  row 31 and taxable income. The other fields appear for the selected types.
  Check the partner’s line 58210 when they claim the children. Changes to a
  transfer choice keep typed amounts but exclude inactive boxes and require
  a new confirmation.
- Without a partner the child choices are eligible dependant, Saskatchewan
  child amount or neither. The eligible dependant statements belong to the
  selected child. Child caregiver and disability tax claims, line 33199,
  other dependants, child care, Canada workers benefit and support payments
  remain outside C1. An unsupported tax answer blocks the tax estimate.
- The separate July list starts with the same number of rows and optional
  nicknames. No amounts or legal answers cross between lists. A parent can
  remove a middle row or answer No to continued care. Correction links map
  an engine row back past excluded children. The live engine selects partner,
  age, custody and disability benefit questions. The Canada Child Benefit and
  groceries benefit have separate results and dated payments. Shared custody
  can stop one payment while leaving the other and the tax estimate available.
- Last checks asks about the partner’s residence, living apart, social
  assistance, receipts, investments and income adjustments. A caregiver
  claim adds partner infirmity. Transfers add province, duplicate child
  claims and split income. Child claims trigger the corresponding questions
  on support, infirmity, disagreements and line 58210. Where the engine
  explicitly says No for no claim, [scope.ts](scope.ts) derives it only on
  the calculation copy. No covering topic in the 95-row table changed.
  The optional benefits page has no derived scope answer.
- The dependency table uses the actual controls `dependentChildren.claimant`,
  `dependentChildren.*.disabilityClaim`, `partnerTransfers.claim` and
  `partnerTransfers.use.childCaregiver`. Changing the 2025 list reopens
  the Saskatchewan credit check for the SK479 active families exception.
  Changes to the filer’s actual taxable income or the partner’s copied
  figures reopen the question about who claims line 58210 first.
- The engine asks about the partner’s age-71 limit in
  `partnerPlanContributions` and their UCCB in `partnerMedicalAdjustments`.
  C1 collects neither a separate partner birth date nor separate UCCB
  amounts. The child questions ask directly about age in 2025. A July
  nickname or birth month cannot answer a question about a 2025 claim.
  For C2, check the age of each child on T778 and both incomes before
  child care expenses and social benefits repayment. Do not substitute
  a partner’s reported line 23600 for the adjusted comparison income.

### Verification

The five files in [app-family](../../tests/returns/app-family/README.md) are
unchanged from 6c1bee9b. Chrome typed all five using visible controls.

| Case | Refund | Matched lines |
| --- | ---: | ---: |
| Common-law couple, two children | $3,138.92 | 498 |
| Married, partner amount | $2,722.27 | 149 |
| Separated, eligible dependant | $3,838.28 | 468 |
| Partner’s unused Saskatchewan child amount | $4,219.64 | 483 |
| Partner’s unused age and pension amounts | $1,491.60 | 156 |

All 647 hand-worked returns go through the raw adapter. An additional 45
use the production controls and compare parsed entries and all outputs.
Seven source files say `partner.meetsConditions: true` while making no
partner claim. The live question explicitly says No for no claim. Only this
inactive flag is normalized in the parsed input comparison. Every output is
compared with the unchanged original. The seven files are

- `partner/03-higher-income-no-claim`
- `children/05-married-lower-income`
- `benefits/03-couple-three-children`
- `benefits/04-couple-child-disability-benefit`
- `benefits/06-high-income-couple-zero`
- `app-family/01-common-law-two-children`
- `app-family/05-married-age-pension-transfer`

The combined run took 31 seconds for the build, three TypeScript checks,
6,771 tests and Chrome. The married partner amount case used keyboard
controls and double-size text. Chrome matched 52 settlements and one no-number stop at 390, 768 or 1280 px.
The tests include keyboard navigation, larger text, labelled fields, correction
focus, reload, the two lists, declining a transfer and a partial benefit stop.
No manual screen reader audit was performed. The separate mutation run
caught all 85 isolated changes. It runs the
focused tests and one mixed case from each batch per mistake. See
[how to rerun](README.md).

### Sources

Checked December 26, 2026 against the CRA’s [2025 Saskatchewan guide, line 58210](https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/saskatchewan/5008-pc.html)
and the project’s 2025 source notes for [partners](../../docs/partner-2025.md),
[children](../../docs/children-2025.md), [benefits](../../docs/benefits-2025.md)
and [transfers](../../docs/partner-transfers-2025.md). The latter records the
line sources for [Schedule 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s2/5000-s2-25e.pdf)
and [Schedule SK(S2)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s2/5008-s2-25e.pdf).
Earlier batch reports below describe coverage at their respective commits.

## App 3 batch B · December 26, 2026

### Third review · linked notes and occupational tuition

Checked December 26, 2026 against the [CRA T5 guide, box 30](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4015/t5-guide-return-investment-income.html)
and [CRA tuition folio S1-F2-C2, paragraph 2.7](https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-2-students/income-tax-folio-s1-f2-c2-tuition-tax-credit.html).
Both the common interest list and private-debtor check use the engine’s
T5 interest boxes 13, 14, 15 and 30. A new linked-note amount reopens
the applicable ownership, split-income and family-transfer questions.
Report codes, names and T4 tax withheld leave those answers alone.

I checked the other live rows in the 95-question audit. The engine’s joint
investment instructions cover every entered amount, including T3 box 42
and foreign tax in T3 box 34 and T5 box 16. The shared-investment question
also names option shares. Those sources now reopen that question.
All three T4 exempt income boxes (69, 71, 88) reopen the exemption question
and already stop on a positive entry. Boxes 94 and 95 are contributions
and dues. The remaining future form notes are by the dependency table.

A correction across age 16 reopens the fee question and the tuition review.
The Canadian fee stays typed. The person sees the occupational-skills warning
before confirming. Partial years block About you without clearing dependent
answers. A completed year is compared to the last valid year. Reloading an
incomplete edit loses that baseline, so finishing it requires a new review
of year-dependent answers. Chrome checks both same-band and crossing edits
one digit at a time on `no-t4/05-interest-tuition`.

### Second review · source of each answer

The [display triggers](scope.ts) choose the questions using the actual topic
list. [Answer sources](scope-dependencies.ts) are separate. The final column
of the review below explains all 95 decisions. A question that disappears
loses its answer. The three age-sensitive investment questions, minor T5
dividends and the RRSP contribution age rule reopen across their respective
boundaries. Correcting withholding or a report code keeps unrelated answers.
December 2024 residence reopens the tuition review. The training decision
depends on age and 2025 residence.

[Independent cases](tests/dependencies.test.ts) pair changes and unrelated
edits for all 95 rows, including work with CPP and a transfer with children.
The mutation run removes individual sources from these rows and the medical
care decision.

[Two version 4 drafts](tests/drafts) were saved by Chrome from clean builds
of 98924dc8 and 434fa642 using invented entries. The first retains the T4,
label and premium choice. The second has two T4 slips with $4,000 and $1,000
of pay and a $1,800 medical claim. After changing the second slip to $1,400
the earlier wage-loss No remained in storage. This unreleased shape is
refused and stays untouched. A new save uses version 5.

### Recheck after the review of 434fa642

[The dependency table](dependencies.ts) covers decisions, reviews and
confirmations. Last checks use their existing trigger rules. Each edit clears
the affected answers and reopens their pages. [The tests](tests/dependencies.test.ts)
exercise each source and preserve unrelated answers and amounts. The
[production cases](tests/slips.test.ts) also check these five regressions.

1. Changing pay or the T4 list reopens the wage-loss question. Changing
   the medical total reopens care and other dependants. The period sits
   beside line 33099. Medical records have a heading and the CRA travel
   examples keep their checks together under Help.
2. Each claimed slip asks for its eligible portion, initially blank.
   A $600 portion of $1,200 is allowed. The total must cover all portions.
   The app adds nothing to the medical total.
3. T4 box 46 amounts appear by slip on Donations. Editing them requires
   confirming that the same gifts are left out of receipts.
4. Birth date, marital status, residence and dependant edits reopen the
   affected benefits questions. Skipping a question names the missing
   answer beside the tax result. The July question includes shared custody.
5. The three notice amounts appear together. The 2024 residence refusal
   links back to About you. Residence changes reopen tuition and the
   training decision. A changed birthday reopens that decision too.


[The claim definitions](claims.ts) follow the slips and RRSP entries. The
engine provides the condition text and performs all tax calculations. Each
donation or tuition review covers the displayed boxes, their labels, prompts
and entered values. Opening More is required before confirming. The
temporary calculation copy supplies zero only for reviewed inapplicable
boxes or a choice the person explicitly declined. It keeps a printed zero
distinct from an unanswered box.

| Topic | What reaches the engine |
| --- | --- |
| `donations` | Donations and gifts — Include unused gifts, gifts of property or securities, and any gifts you are unsure about. T4 box 46 is included automatically. |
| `medicalExpenses` | `expenses` is the line 33099 total for one 12-month period ending in 2025. The app asks `attendantOrFacilityCare`, `wageLossPlanIncome` and the individual `meetsConditions` statements. It saves no receipt list. Each T4 `claim85` Yes needs Medical expenses, inclusion in this total and a fresh statement. A total below the combined claimed premiums stops at the amount. A No excludes only those premiums. The engine calculates line 45200. |
| `tuition` | The answered 2024 residence question supplies `livedInSaskatchewanAtEndOf2024`. T2202 boxes 26, 24 and 25 supply `canadianFees`, `monthsPartTime` and `monthsFullTime`. The page covers exam receipts, TL11A or TL11C, `foreignFees` under More and `disabilityOrImpairment`. The 2024 assessment or reassessment supplies `unusedFederal` and `unusedSaskatchewan`. The latest notice supplies the 2025 `trainingCreditLimit`. All three require a number, including zero. Only Yes opens `trainingCreditClaimed` or `transferredOut`. A single person copies the signed transfer to one parent or grandparent from their certificate. Schedule 11 and SK(S11) show the carryforwards. |
| `studentLoanInterest` | One eligible interest amount from a receipt or loan statement for line 31900. Repayment of principal stays out. |
| `benefits` | `stable` statements first. The child question includes shared custody. Without children the adapter supplies `children: []` and `ccb: skip`. The engine supplies `cgeb` conditions and decides when to ask `under19Exception`. The page asks `newcomerInfo` for a requested estimate. The annual amount, payment dates, timing note when applicable and filing note are separate from tax. No provincial credits, one-time payments or Canada Child Benefit. Uncertainty, skipped questions or children prevent this benefit estimate and leave tax available. |

Other-dependant medical expenses on line 33199 and wage-loss plan details
need later pages. The app never folds another dependant's claim into 33099.
Partner and child entries are outside this batch, including
`benefits.partnerSplitIncome`, `cgebPartner` and each child's `birthYear`,
`birthMonth`, `sharedCustody`, `ccb`, `cgeb`, `disabilityTaxCredit` and
`birthdayOnFirst`. The benefit period is July 2026 through June 2027.

**Last checks.** Gifts or T4 box 46 trigger `donations` and
`minimumTaxExceptions`. The donation topic now mentions unverified gifts,
securities, unused gifts and automatic payroll entries. Medical expenses
ask `medicalExpensesForOthers` directly. Tuition asks
`tuitionEligibilityUncertain` and `skGraduateRetention`. The tuition topic
now includes exams, uncertain fees and unused amounts even without current
fees. Neither student loan interest nor benefits add a Last checks group.
The table below records the reviewed engine text and revised topic wording.

**Evidence.** The [two independently worked returns](../../tests/returns/app-claims/README.md)
from `0265eb55` are unchanged. Chrome typed both through the file. The
employee received a $1,897.55 estimated refund including $370.09 on line
45200, with $679.00 in separate groceries payments. The T5 holder turning
19 had no refund or balance and $222.50 in separate payments. The browser
also checked a premium shortfall, unticked medical and benefit statements,
the exact correction link, Unsure and Skip. Dropping the benefit left
the employee's full refund in place.

The [Chrome runner](tests/browser.mjs) checked 29 settlements and their
lines, plus a Quebec employment stop. These include four donations, three
medical claims, six tuition claims, three student loan claims and the two
benefit estimates. It used 390, 768 and 1280 px, including a keyboard-only
T5 and donations route. The [production tests](tests/slips.test.ts) compare
24 complete parsed inputs. The [round trips](tests/returns.test.ts) check
642 files including topics that still need screens. All 63 isolated
[mistakes](tests/mutations.mjs) were caught. No separate screen reader
audit was performed.

I checked the saved 2025 [T2202](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2202/t2202-fill-25e.pdf),
[Schedule 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s9/5000-s9-25e.pdf),
[Schedule 11](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s11/5000-s11-25e.pdf),
[Schedule SK(S11)](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-s11/5008-s11-25e.pdf)
and [Federal Worksheet, pages 7 and 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf),
and CRA instructions for [student loan interest](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31900-interest-paid-on-your-student-loans.html)
and [the training credit](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45350-canada-training-credit.html)
on December 26, 2026. The existing source notes cover
[gifts](../../docs/donations-2025.md), [medical expenses](../../docs/medical-2025.md),
[box 85](../../docs/t4-box85-2025.md), [tuition](../../docs/tuition-2025-build.md)
and [benefits](../../docs/benefits-2025.md).

## Foreign pensions · P2 checkpoint · December 26, 2026

I compared the live `pensionIncome` and `foreignIncomeTax` questions with
the two topics that previously included all foreign plans and tax.
The first question still covers IRAs, 401(k)s, other death payments,
transfers, past service and missed amounts. The second allows tax paid on
foreign pensions entered here and the treaty deduction worked out here.
Both questions appear directly with a foreign pension. The topics now
send just the regular pension and its tax and treaty amounts to the
pension page. Other plans, property, income, credits and exemptions
stay in the wider topics. Both reviewed rows below and in
`scope-review.json` reflect that distinction. The changed list needs a
fresh confirmation. T1135 is still a separate question.

The [pension review](pension-review.md) records the prompts and facts
that can change each answer. The browser checked foreign-pension 01,
02, 04 and 06 and foreign-pension-tax 01–04 and 05b. A second pass on 01
changed a treaty answer, reloaded with a hidden amount, restored it,
cleared it, tried Unsure and added and removed a second pension. The
other examples combine these pensions with medical expenses, splitting,
direct investments or gains.

I checked the country, kind, gross payment and tax paid against the
regular payment and withholding statements. A withholding correction
reopens just the tax statement in the first group. I also checked the
U.S. history, Canadian exemption, source exemption, eligible tax and tax
statements. A change of country can affect other pensions, T3 box 25,
foreign gains and box 34, or T5 boxes 15 and 16. The table checks ownership
as well. The engine decides whether the treaty question still applies.
Answering it here leaves the completed investment page intact. A hidden
typed amount still needs a decision. None of these checks clears it.

For Last checks I traced `pensionIncome`, `foreignIncomeTax`,
`otherInvestmentIncome`, `otherDeductions` and `rrspTransfer`.
The T1135 answer remains independent. Chrome entered app-pensions 04
and matched 115 shared lines and $5,512.89 owing. The T5 treaty answer
was required. The U.K. source exemption and investment tax confirmation
in the paper example were not asked because neither had a tax trigger.
The comparison used the original expected amounts.

After joining P1 at `32d66dda`, I compared the updated `pensionIncome`
exception for slips showing only box 35 or 37 with the foreign plan
topic. That exception also appears on Your slips. Regular foreign
pensions still have their own page. The 95 reviewed question texts
match main at `b355d926`. All 61 estimates from the P1 browser run
had the same balances and shared line counts on P2. The ten additional
estimates matched 1,033 hand-worked lines.

## Canadian slips · P1 checkpoint · December 26, 2026

[Paper review and answer dependencies](pension-review.md) covers the five
2025 slips, work and CPP, and T4A awards. I compared the OAS, CPP, private pension, RRIF, RRSP,
spousal, RDSP and scholarship topics with their live questions. Their
text still covers missing amounts and exceptions. The picker now explains
when an amount already belongs to a slip. No reviewed question changed.
The shared answer table now covers all Canadian pension answers. I checked
the copy, spousal, death, plan, withdrawal, CPP, award and exception rows
against [the full checklist](pension-review.md). This includes both sides
of work and CPP, the age 65 and 70 boundaries, T4A 018 at 65, all three T4A
award and enrolment inputs, both rollover boxes, T4RSP 16 for annuities,
26 for spousal plans and T4RIF 16 for spousal plans. I also checked the
RRSP, HBP, LLP, other income, exempt income, deductions, contributions,
transfers and special tax questions. The death check follows the last
relevant slip so a later slip cannot undo an answer just given. A change
to an LLP withdrawal reopens other LLP statements but leaves HBP-only
slips alone. Correcting positive tax withheld reopens the slip review
without changing the copy count or the reason for payment.

For #281 I compared the live OAS and RRIF questions with the reviewed
topics. Both topics still cover omitted amounts. OAS 23 is a separate
entry, and 35 and 37 on T4RSP and T4RIF are guidance only. The exported
engine predicate controls the CPP election step. Chrome typed app-pensions
01–03 and checked 107, 102 and 159 shared lines respectively.

On joining main at `b355d926` I compared the new `pensionIncome` and
`rrspWithdrawals` text with the RRIF, RRSP and other pension topics.
The topics still cover all unentered income and transfers. Your slips
now states the exception for a slip with amounts only in boxes 35 or 37
before the person confirms the list. Chrome entered pension-stops 01, 02,
04 and the age 64 return and checked 88, 82, 105 and 77 shared lines.
The age 65 case stops on the RRIF page. Return 03 stops on the first
page at Married because it needs a current partner and a T1032 split.
Neither shows a result.

The P1 review moved the full oldAgeSecurity and cppBenefits questions to
the OAS and CPP slips. Each still requires its own answer. I compared
rdspIncome with T4RSP box 28 and T4RIF box 22 on page 2 of both slips.
For positive income, Last checks names each box and slip, then asks the
live RDSP question once. Yes and Unsure stop. The test for rrsp-income 03
tries both, then checks that No keeps the hand-worked result. Every type
requires confirmation that each valid slip was entered once, including
when none was amended. The test with two separate $42,500.30 pensions
accepts both after confirmation. The CPP election topic alone cannot open
the election page. The picker explains missing work. The work test uses the engine predicate from #281.

Chrome typed pensions 01–07, seniors 01–08, rrsp-income 01, 03, 04, 05,
07, spousal-plan 06 and t4a-students 02–05 and 07. It checked the estimate
and the hand-worked lines. The OAS, CPP and employer pension route also
ran by keyboard at double text size. At 390 pixels the correction case
checked both group gates, the latest copy, Unsure, box 018, fees,
removal and reload. The production form tests compared the complete
parsed entries and engine ledgers with the originals. No expected return changed.

## Batch A review fixes · December 26, 2026

- The same topic triggers now reopen affected Last checks when entries, counts
  or selection change. Always-asked answers stay. A T5 or birth-year edit
  clears the minor's answer. The calculation copy alone derives No for adults.
- Each slip requires opening all its numbered groups. An edit clears that slip's
  tick. Adding or removing a neighbour preserves it. Removing the topic clears
  its ticks. A saved confirmation for the current form survives reopening.
- T3 box 16 is checked only in the app. T5 box 21 reaches the engine. Both
  explain O, A and C. A needs a fresh list confirmation after each change.
  C stops until removal or correction. Removing the last cancelled slip
  requires confirmation and returns to Your slips.
- Last checks shows the full lists. Joint instructions follow Yes. The T4E
  prompt distinguishes printed zero from an unhandled amount. A single list
  supplies each set of stop boxes, and tests compare their labels with the
  engine's reasons.
- Continue pauses on unticked statements. Continuing anyway records No.
  Identical reasons appear once with links to the unticked statements.
  The Chrome tests exercise the two-slip replacement, the minor's edited T5,
  the foreign income refusal and each change above at 390 or 1280 px.

I checked [T4013, box 16](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4013/t3-trust-guide.html)
and the saved [2025 T3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t3/t3-fill-25e.pdf)
and [T4015 Rev. 25, box 21](https://www.canada.ca/content/dam/cra-arc/formspubs/pub/t4015/t4015-25e.pdf)
on December 26, 2026. The live T4015 page is for 2026, so I used the saved 2025 guide.

## App 3 batch A · December 26, 2026

The form definitions live in [slips.ts](slips.ts) and [forms.ts](forms.ts).
The same definitions drive the fields and the required answers. Every slip
requires its own confirmation, including closed groups. Changing a slip
clears its confirmation. Only a confirmed slip supplies blank boxes to a
temporary copy. The draft retains printed zeros and keeps omitted topics
available to restore. Review names the topics left out.

| Entry | Fields and checks |
| --- | --- |
| T4 | [All reviewed codes](tests/t4-labels.test.ts), the three box 28 exemptions, the other-code question, the box 29 stop and the box 85 claim decision remain in place. |
| T5 | Boxes 23, 13, 24–26 and 10–12 appear first. More has 14–16, 18, 21, 27 and 30. Boxes 17 and 19 stop for nonzero amounts. Boxes 22, 28 and 29 are private identifiers and never collected. |
| T3 | Boxes 16, 18, 21 with the foreign gain footnote, 26, 49–51, 23, 32 and 39 appear first. More has 25, 34 and 42. The separate group covers 22, 24, 30, 31, 33, 35, 37, 38, 40, 41, 43, 45–48, 55 and 57. The other-code question covers unusual instructions. No personal or account identifiers are collected. |
| Investments | Both slips ask for joint ownership, source country for foreign amounts and any unentered boxes. The last investment page uses the parsed slips to ask for treaty status by row and any required T3, joint investment, foreign income and foreign tax statements. Joint T5 interest alone gets the engine’s share guidance. |
| T4E | Boxes 7, 14, 15 and 22 appear first. More has 17, 20, 23, 33 and 37. The engine asks one question for boxes 18, 21, 24, 26, 27, 30, 36 or an unknown code. |
| RRSP | Schedule 7 lines 1, 2, 3 and 11 need amounts. For line 18 choose the maximum or enter an amount, including zero. A negative limit needs manual review. |

The [field and parsed-input tests](tests/slips.test.ts) compare the adapter
with every raw key for these topics and compare complete parsed inputs on
12 returns using the production definitions. The browser also removes the
middle of three T5s, verifies both remaining rows, exercises the royalty
stop, and loads a version 2 draft with two T4s. Migration leaves the stored
bytes unchanged until an edit and asks for fresh confirmations. The version 4
copy retains both amounts across reload. Chrome also checks that an unreleased
version 3 copy stays unreadable and unchanged.

I built main at `cc41e47f` separately and typed the middle-income example
in Chrome at 390 px. I added $5 in box 44, answered Last checks and edited
box 44 to $15. The old file kept the GST/HST rebate answer with the slip
tick empty. Opening those exact saved bytes in the new file kept the name,
T4 amounts, topic selection and always-asked answers. It removed every
conditional answer, reopened Last checks and displayed the review message.
The slip pages show each live other-box question including its exceptions
before Yes and No. Chrome checks the exceptions on all four slip types.

The T5 help now points people to the slip for joint income, dividends,
foreign amounts and gains. For `minorT5Dividends`, the exact engine question
below explicitly permits No from age 18. Only the calculation copy gets
that answer from the birth year. Changing the birth year clears the previous
answer. Minors see the question. T3 box 21 or its foreign gain footnote and
T5 box 18 trigger the gains questions. T3 box 18 identifies the beneficiary.
Employer plan questions remain direct even without a T4. Schedule 7 holders
also see the contribution question about refunds and age, even when single.
The self-employment review from #274 is unchanged.

For an empty list the hand-worked nil return and the engine both show
nothing owing or refundable. The checklist explains which credits the CRA
works out after filing. Filing instructions follow
[the project’s filing guide](../../cra-submission/filing-your-own-return.md).

Checked the printed 2025 CRA [T5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t5/t5-fill-25e.pdf),
[T3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t3/t3-fill-25e.pdf),
[T4E](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4e/t4e-fill-25e.pdf)
and [Schedule 7](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf)
on December 26, 2026. The [three new returns](../../tests/returns/app-slips/README.md)
were worked independently and merged unchanged from `59507de7`.

## Review of foreign pension tax for #278

I compared `foreignIncomeTax` with the foreign income and pension topics.
The first bullet now allows tax on pensions entered here. The existing
foreign income help already covers any foreign tax paid, credit or exemption.
Both topics still trigger the direct question. The topic text stays the same.
The pension fields take gross tax and eligible tax as money and the tax
confirmation as a yes or no answer.

## Review of self-employment after joining main at b1cb86a0

For #274 I compared the live `selfEmployment` question with the **Sole owner ·
T2125** topic and its help. Only the equipment depreciation bullet changed.
The old help said “business assets or losses”. Neither that phrase nor the
farming, farm depreciation, business vehicle or equipment titles explained
when the seller matters. The help now names claims on equipment bought from
a relative, a connected business or anyone else the buyer did not deal with
at arm’s length. The table below records the question and topic in full.

Selecting self-employment or farming still routes the question to **Business
income** for a direct answer. A T4-only list confirmed with the earlier help
must be read and confirmed again before it can cover this question.

## Review after joining main at bff80767

I compared all 95 live scope questions with the review at 9f863f03. Only
`capitalGainsDeduction` changed. Its exact new text is in the table below.
The exception for farm sales now includes structures alongside land and
buildings. The previous help mentioned deductions generally, and the farm
topic named only buildings and equipment. Someone who sold a fence could
miss both. The farm topic now names structures, Your year gives the fence
example, and the capital gains help names deductions for farm structures
while keeping business transfers and cooperative conversions explicit.
This also changes the shared help for `capitalGains` and
`capitalGainsSplitIncome`. Their questions did not change. An old list
confirmation no longer covers the new wording.

The adapter now accepts the string choice at
`farmCca.classes.N.dispositions.M.structure`. The engine chooses the farm
statements for each parcel and the sale questions for each item, including
well equipment. The rental sale helper receives the parsed class so that a
price change can add or remove statements. The [question tests](tests/questions.test.ts)
compare live wording and require fresh ticks after a change. Farm and rental
entry pages remain unavailable in this T4 version.

At `9a96a88f`, all 6,598 tests passed, including 625 round trips, with the
Chrome run alongside in 11 seconds. The separate runs caught all 33 adapter
mistakes and the eight review cases below. I also tested the three changed
engine files from #272 at `c59dcf04` in a temporary copy of this branch.
All 734 app tests and the Chrome run passed. That check retains this branch’s
checklist wording, which main alone lacks. Changes to a farm prompt stay
within the topic. The [scope test](tests/scope.test.ts) substitutes the old
deduction wording and verifies that even a confirmed T4 list blocks.

## Review follow-up, December 26, 2026

Changes on `rp6186030/codex-263-one-t4` through `73767ed5`. The locally
rebuilt file is **ui/app/dist/BrightTax.html**. The review covered all 95
questions below, including all 21 marked for changes in the independent audit.

1. **Topic coverage** — Last checks always asks the live T1135 question with the Canadian broker, unsold shares and bank examples. The CPP election check uses the engine’s age bounds and pay or pension facts. Code 86 asks about options. Expense, rebate and dues signals bring up GST370. The full picker names tips missing from a T4. Revised help and separate topics for family investments, old losses, coded credits and exempt pay invalidate the old confirmation.
2. **T4 codes** — A filled box 29 blocks at that field even with box 14 blank. It stays out of the engine. [The complete label check](tests/t4-labels.test.ts) covers every displayed box and code, including code 30 for board and lodging and code 31 for a special work site. Unknown codes still stop the estimate. No personal or registration identifiers are collected.
3. **Missing credits** — Each filled box 85 needs an answer. A claim stops at the question. With No, the employee example with $18,000 in wages and $1,300 of premiums showed the expected $540.12 refund and a line 45200 exclusion beside it. The child and benefit stops name the Canada Child Benefit separately from the refund. Both versions of the groceries checklist name the former GST/HST credit.
4. **Concurrent edits** — The browser holds one Web Lock over the comparison, write and verification. [Storage tests](tests/storage.test.ts) force a second writer into the first read and simulate a silently lost write. Chrome also holds the real lock from a second tab and checks every character after release. Without Web Locks the app warns to use one tab and reads back each write. This fallback cannot make simultaneous local-storage writes atomic. Wait for Saving to disappear before closing.
5. **External links** — A person can choose the marked canada.ca link in What to do next. The app builds it from a fixed address with no answers, query or fragment. It opens in a new tab with `noopener noreferrer`. [Destination tests](tests/build.test.ts) allow only HTTPS on canada.ca and saskatchewan.ca, including their www hosts. The hash-based policy still blocks connections from the page.
6. **Required checks** — The existing [test job](../../.github/workflows/test.yml) runs `npm test` alongside the offline build and [browser check](tests/browser.mjs). It uses installed Chrome and a private pipe with no added dependency. The local job commands passed in 20 seconds with all 6,534 tests, including 612 round trips. All 31 original isolated mistakes and the eight below were caught. This run did not use a hosted GitHub runner.
7. **Checklist** — A neutral bullet replaces the check mark. The browser test reads the rendered marker.
8. **Line by line** — The browser verifies the form headings include names and checks “Schedule 8 · CPP contributions” explicitly.

### Eight previously missed mistakes

Each was introduced alone in a temporary copy and caused a test assertion to fail.

| Mistake | Check that failed |
| --- | --- |
| Stop checking actual topic wording | [scope.test.ts](tests/scope.test.ts) changes the help before updating the review row |
| Leave help out of the confirmation | The same test updates both help and row and tries the old signature |
| Allow confirmation before opening More | The same test calls the confirmation handler with More closed |
| Allow confirmation during search | [browser.mjs](tests/browser.mjs) checks the disabled tick after selecting a filtered topic |
| Ignore explicit Last checks completion | [employee.test.ts](tests/employee.test.ts) removes the saved completion on a finished return |
| Keep an estimate after an edit | Chrome returns to Review, edits wages, goes back twice and checks for no amount or lines |
| Keep a finished T4 after Skip | Chrome returns to an already reviewed slip, skips it and checks that Review lists it |
| Keep a confirmed T4 after editing | Chrome revisits the slip after editing and checks that a new tick is required |

### Sources checked December 26, 2026

Four online CRA pages were consulted. The remaining checks used saved 2025
CRA forms, slips and guides. The links below identify the official sources.

- [RC4120(E) Rev. 25](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4120/employers-guide-filing-t4-slip-summary.html), steps 6a and 6b, for the T4 boxes, employment codes, other information and exceptions to box 14. The [T5013 slip page](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t5013-statement-partnership-income.html) points to [T5013-INST Rev. 25](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t5013-inst/statement-partnership-income-instructions-recipient.html) for boxes 209 and 236. The [T3 Trust Guide 2025](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4013/t3-trust-guide.html) identifies box 38.
- [T1135 questions and answers](https://www.canada.ca/en/revenue-agency/services/tax/international-non-residents/information-been-moved/foreign-reporting/questions-answers-about-form-t1135.html) for simultaneous cost and shares held through a Canadian broker. [GST/HST credit transition](https://www.canada.ca/en/revenue-agency/services/child-family-benefits/gst-hst-credit.html) for the July 2026 benefit name.
- [Schedule 8, pages 1–3](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) for CPT30, earlier elections and revocation. [GST370, Part B and charts](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/gst370/gst370-25e.pdf) for costs, dues and CCA. [T1212](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t1212/t1212-25e.pdf) for deferred options.
- [Schedule 7, pages 1–4](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s7/5000-s7-25e.pdf) for HBP, LLP, both partners and the 90-day window. [T2205, page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2205/t2205-25e.pdf) for spousal plans, SPP, FHSA transfers and T746. [T4A, page 2](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t4a/t4a-fill-25e.pdf) for RDSP box 131.
- [Schedule 6, pages 2, 3 and 5](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s6/5000-s6-25e.pdf) for T90, exempt pay and RC210 boxes 10 and 11. [T1, pages 3, 4, 7 and 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) for lines 10105, 23200 and 45200 and Form T1206. [Federal worksheet, page 9](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) for the medical supplement and UCCB and RDSP adjustments.

## The original seven App 1 review findings

The numbered tests are in [review.test.ts](tests/review.test.ts), except where linked.

1. **Missing controls** — “omitting box 46 cannot silently remove a gift, whether the box is filled or unanswered” checks $1,000 and a missing box. “a selected topic without an app definition blocks before calculation” checks an RRSP. The T4 form belongs to the adapter. The slip check also verifies the controls are on the page.
2. **Removed topics and closed parts** — “orphaned T3 and foreign confirmations cannot restore a removed T3 or its ticks”, “page assignment cannot enable a deselected RRSP” and “saved off decision suppresses a home office even without the switch descriptor” check ownership, saved switches and excluded paths.
3. **Review evidence** — “changing rental income adds two new statements and a raw Yes is never evidence” and “switching eligible children cannot carry the first child’s review to the second” check both changes. [“a lower sale price adds three exact building statements and reopens the linked parcel”](tests/questions.test.ts) checks the fall, rise and second fall. Old ticks can only survive for the same subject and unchanged sentences that stayed on the page.
4. **Answer modes** — “changing a reviewed Yes to %s clears evidence and conflicts block” runs with both Unsure and Skip. A new tick clears a choice. A stored conflict stops calculation.
5. **Wording decisions** — “a home is a required saved decision before showing a rental depreciation checklist” checks the missing answer, three statements for No and ten for Yes. [“the building acquisition choices change both confirmations and stay out of the engine”](tests/questions.test.ts) checks farm wording. When a farm form is added, even one preselected parcel must be confirmed and recorded in the disposition’s `landSale` control.
6. **Saving** — “failed reads, invalid saves and concurrent tabs preserve the last stored bytes” checks bad JSON, the wrong version, a failed read, invalid edits, a fresh copy from another tab and explicit clearing.
7. **New reader keys** — [“every key accepted by an engine reader, including omitted and stopping keys, has a typed adapter path”](tests/raw.test.ts) records the real reader calls across 625 returns. The three private, rejection-only T5 identifiers must stay outside the app. “a pension still needs the spouse-death answer when its control was omitted”, “selected T4 slips require at least one row even after finishing the page” and the invalid-save check in item 6 cover the other regressions. The mutation run adds an optional raw T4 box 99 in memory.

## Verification

The [local job commands](README.md#building-and-checking-a-copy) ran in
17 seconds with all 6,629 tests, three TypeScript checks and Chrome. The
separate mutation run caught all 43 mistakes in 38 seconds. Its first pass
missed retained ticks because invalidating the subject already blocked a
number. The regression now checks the stored ticks and the reopened question.

The adapter
round trip compares the exact entries from 628 hand-worked returns with the
engine input, then compares all lines and workings, reasons, checklists and
benefits. The hand-worked return loader is test-only.

Chrome opened the built file at a file URL in isolated profiles. Each example
uses the visible controls. The browser check compares the heading, amount and
each money or count row by form, part and line with the expected JSON. Like
the return tests it checks the listed lines for partial worksheets. For full worksheets an unmatched money row must be zero. It skips
worksheet ratios. Shared rows are the rows present on both sides.

| Hand-worked return | Width | Expected and shown | Shared rows |
| --- | ---: | --- | ---: |
| 01-no-tax | 390 | $250.00 refund | 139 |
| 04-middle | 768 | $7,004.09 owing | 139 |
| 07-multiple-overpaid | 1280 | $652.35 refund, two T4s and CPP and EI overpayments | 139 |
| 08-cpp-short | 768 | $803.36 refund | 149 |
| 10-ei-under-2000 | 1280 | $32.80 refund | 140 |
| 11-ei-one-dollar | 390 | No refund or balance owing | 138 |
| 03-federal-boundary with box 10 deliberately changed to QC | 390 | No amount. The reason links to box 10. | — |
| 12-rrsp-limit | 390 | $1,375.47 refund | 159 |
| 14-rrsp-partial | 768 | $1,351.63 refund | 159 |
| app-slips/01-mixed | 390 | $1,503.68 owing | 184 |
| app-slips/02-t4e-only | 768 | $1,089.32 refund | 81 |
| app-slips/03-t5-t3-only | 1280 | $4,970.51 owing | 114 |
| ei-social-benefits/01-zero-rate | 768 | $5,817.94 owing | 138 |
| ei-social-benefits/02-maternity-parental | 390 | $3,194.81 owing | 139 |
| foreign-income/02-saskatchewan-credit | 768 | $4,657.15 owing | 109 |
| no-t4/01-no-income | 390 | No refund or balance owing | 79 |
| no-t4/02-interest-under-basic | 390 | No refund or balance owing | 83 |
| t3-slips/01-ordinary-fund | 1280 | $1,020.56 refund | 129 |
| t3-slips/02-three-t3-and-t5 | 390 | $5,823.29 owing | 108 |

The first example and the T4E-only return use only the keyboard, including Tab
through the topic list. The browser check doubles text on both paths and
checks for horizontal overflow.
It also exercises Back, a changed amount after an estimate, errors and focus,
a skipped page, unsupported topics, slip removal, literal markup in a label,
reload, closing and reopening Chrome, two tabs, blocked saving, unreadable
answers and the in-page clear confirmation. These checks used Chrome. They do
not establish storage behaviour in every browser or a screen-reader audit.

## Question and topic review

For an ordinary employee below CPP election age with no additional triggers,
11 questions appear in Last checks, one in About you and 83 can be covered by the complete
topic list. **More** has to be opened before the list can be confirmed.
The confirmation covers the exact category, topic and help wording, the
selection and the statement. An answer previously given directly stays visible.
The app uses the [approved trigger table](../design/scope.mjs) for additional
groups. Slip entries and personal answers can make a listed question direct.

[scope.test.ts](tests/scope.test.ts) checks the [review table](scope-review.json)
against the live engine wording and the topic text. A changed question or an
unknown question ID blocks the estimate. The app only translates the current
list confirmation to No for the other covered questions on a temporary copy.

| Engine ID | Exact question | Covering topic as shown, or direct page | Why the answer can change |
| --- | --- | --- | --- |
| `selfEmployment` | Does any of this apply to your self-employment in 2025? Answer yes if any item applies or you are unsure. Leave out investments entered on T5013 slips when counting businesses. Still answer yes for an agreement for EI special benefits.<br>- You had fishing income or losses, more than one farm, a farm and a separate business, or two or more other businesses.<br>- You ran the business through a corporation, partnership or joint venture, or co-owned it, including with your spouse or common-law partner. This can apply without a written agreement or a T5013 slip. Help alone does not make someone a co-owner.<br>- You left out income you must report or costs you want to claim on Form T2125, T2042 or T1163.<br>- Your business was still running at the end of 2025, but its business year did not end on December 31, 2025, or you filed Form T1139 with your 2024 return.<br>- You deducted a reserve last year.<br>- You used the GST/HST quick method or a tax shelter.<br>- Your business claimed carrying charges on certified film property covered by Form T691.<br>- You want to claim depreciation (CCA) on your home workspace, leasehold improvements, goodwill, farm quota, a building or anything outside Classes 8, 10, 10.1, 12, 50 and 54. These cover most furniture, tools, computers, phones, software and ordinary cars, vans and pickups. Do not count anything you entered under farm depreciation. If you leave out the claim, answer no.<br>- You want to claim depreciation (CCA) on equipment you owned before using it in the business, bought from a relative, a connected business or anyone else you did not deal with at arm's length, or bought before 2025 but first had ready to use in 2025. If you leave this claim out, answer no.<br>- You want to claim lease costs for a vehicle outside the passenger vehicle group. You can leave out the lease claim and still enter separate running costs.<br>- You want to claim costs for more than one business vehicle. Count only vehicles that need their own chart. Leave out trucks if you claim only farm depreciation on them. You can leave out the extra claims.<br>- You want to claim interest on a passenger vehicle bought before 2001. You can leave out the interest claim.<br>- You sold, traded in or gave away a business vehicle, equipment, building, quota or other capital property, received proceeds for it, or started using it personally instead. Leave out sales and trade-ins entered under rental sales, farm land sales, farm depreciation or business equipment depreciation. Count other disposals even if you claim no CCA. You may have to add past CCA back to income (recapture). Ordinary sales of crops or livestock, payments for repairs fully spent in time and changes in kilometres do not count. Leave out a home you entered in the home and land section if its rental or business use was minor, you made no structural changes for that use and nobody claimed CCA on it.<br>- You threw out or lost business property, or it was stolen or destroyed, you got nothing for it, its class still had a balance, and you own nothing else in that class. You may be able to deduct that balance (terminal loss). Leave out scrapped items reported under farm or business equipment depreciation. If you still own something else in the class, or the class had no balance, answer no.<br>- In 2025 you started using something you already owned in the business, and it was worth more at that time than you paid for it. If it was worth the same or less, such as an older laptop or your own car, answer no and leave out CCA on it.<br>- You flipped a property or ran a short-term rental.<br>- Your business had a permanent establishment outside Saskatchewan, such as an office, shop or other fixed place of business. Customers or online sales elsewhere do not count by themselves.<br>- You had an agreement for optional EI special benefits in 2025 (Schedule 13).<br>- Any T4A box 028 was for work or services you provided on your own account. | Sole owner · T2125 — Self-employment of any kind, farming or fishing. Include partnerships, side jobs, property flips, business assets or losses, earlier reserves, T1139 and an agreement for EI special benefits. Include claims for depreciation (CCA) on equipment bought from a relative, a connected business or anyone else you did not deal with at arm’s length. | Business count, unreported work, disposals and CCA |
| `employmentIncomeNotOnT4` | Is any regular pay or emergency volunteer pay from 2025 missing from your T4 entries? Answer yes if unsure.<br>- Include ordinary wages paid in cash and pay for which a T4 has not arrived.<br>- Include pay for work as a volunteer ambulance technician, volunteer firefighter, search and rescue volunteer or other emergency worker if it is not on a T4 you entered.<br>- Answer yes if you left taxable volunteer pay in box 87. It is taxable if the same employer also paid you as an employee for the same or similar duties. The T4 help explains how to move it to box 14.<br>- Include pay received in 2025 for work you did earlier.<br>- Leave out pay you received in 2026 and tips or occasional earnings that belong in the other employment income section. | Last checks | Missing wages or taxable volunteer pay |
| `wageLossReplacement` | Does either statement apply to your wage-loss replacement payments? Answer no if you had none. Answer yes if unsure.<br>- You received taxable payments from a wage-loss replacement plan in 2025 outside your entered T4 slips.<br>- You received payments from more than one plan, or you left out payments or contributions in the wage-loss section. | Wage-loss replacement plan — Include benefits within or outside a T4 and contributions to any such plan. | Plan payments inside and outside T4 pay |
| `otherLine10400Income` | Did you receive any of these in 2025? Answer yes if any apply or you are unsure.<br>- Did you receive a research grant to report after eligible expenses?<br>- Did you receive a clergy housing allowance or an amount for eligible utilities that is not on a T4 you entered?<br>- Did you receive foreign employment income?<br>- Did you receive a GST/HST or QST rebate for previously deducted employment expenses or dues? Include rebates for professional dues and capital cost allowance.<br>- Did you receive royalties for a work or an invention?<br>- Did you receive payments from a supplementary unemployment benefit plan?<br>- Did you receive taxable group term life insurance, medical premium benefits or other taxable premiums to report separately from T4 pay?<br>- Did you receive Wage Earner Protection Program payments?<br>- Did you receive a bankruptcy settlement, taxable veterans’ benefits or employee profit-sharing plan income to report on line 10400? | Other work payments, wage replacement or special deductions — Include grants, royalties, clergy housing, foreign work, rebates received for employment expenses or dues, unemployment top-ups, taxable benefits, premiums, wage protection, settlements, veterans’ payments and profit sharing. | Separately reported employment amounts |
| `oldAgeSecurity` | Does any of this apply to your Old Age Security (OAS) pension, Guaranteed Income Supplement or Allowance? Answer yes if you are unsure.<br>Enter Quebec income tax deducted in T4A(OAS) box 23 separately from box 22. Both count on line 43700.<br>- You have an OAS benefit, supplement, repayment or tax deduction you could not enter, including a missing slip.<br>- You received a payment for an earlier year. | T4A(OAS) · Old age security — Include supplements, Allowance, repayments and earlier payments, even without a slip. | Missing pension or supplement entries |
| `cppBenefits` | Does any of this apply to your Canada Pension Plan (CPP) or Quebec Pension Plan (QPP) benefits? Answer yes if you are unsure.<br>- You received QPP benefits.<br>- You received a child benefit in T4A(P) box 17 or a death benefit in box 18.<br>- You received a payment for an earlier year.<br>- You have a CPP benefit, repayment or tax deduction you could not enter, including a missing slip. | T4A(P) · CPP benefits — Include QPP, retirement, disability, child and death benefits, repayments and late or missing slips. | Missing CPP amounts and exceptional benefits |
| `pensionIncome` | Does any of this apply to your private pensions, lump sums, RRIF payments or annuities? Answer yes if you are unsure.<br>Leave out OAS, federal supplements and CPP benefits. BrightTax checks those separately.<br>- You received income from a U.S. IRA or 401(k), converted an IRA to a Roth IRA or received a payment from a retirement compensation arrangement (T4A-RCA).<br>- For your 2025 return, you transferred a payment included in your income to an RRSP, RRIF, pooled registered pension plan (PRPP), annuity or registered disability savings plan (RDSP).<br>- You received a payment because someone other than your spouse or common-law partner died. Leave out regular foreign survivor pensions entered here.<br>- You want to deduct past-service pension contributions on your 2025 return.<br>- You have a negative amount or a pension, lump sum, annuity, RRIF payment, slip or tax deduction you could not enter. Leave out a T4RIF with amounts only in box 35 or 37. | Other pensions, retirement plans, transfers or withdrawals — Include foreign plans, IRA conversions, annuities, lump sums, death payments, transfers, repayments, past-service deductions and missing or negative amounts. Leave out regular foreign pensions already covered under Foreign pensions and U.S. Social Security. | Pension sources and transfers |
| `rrifExceptions` | Do any of these exceptions apply to a T4RIF or a spousal RRIF? Answer yes if you are unsure.<br>Leave out box 35, a direct transfer after a marriage or common-law relationship ended. Leave out the annuity purchase in box 37 and do not claim a deduction for it.<br>- There is an amount in box 18, 20 or 36, or a date in box 30.<br>Mark a spousal RRIF separately. Boxes 26 and 32 alone do not count here. Never enter a SIN or account number.<br>- Box 22 shows a deduction in brackets. | T4RIF · Retirement income — Include spousal RRIFs, dates, deductions and exceptions. | RRIF exception boxes and adjustment |
| `universalChildCareBenefit` | Did you receive or repay the universal child care benefit (an RC62 slip)? | Other government payments or repayments — Include any universal child care benefit (RC62). Include EI, maternity, parental insurance, workers’ compensation, social assistance and provincial or territorial supplements you have not entered, including repayments, even without slips. Leave out repayments of salary or wages you already entered under T4 code 77, including repayments related to workers’ compensation. Still enter the full workers’ compensation amount from T5007 box 10. | Receipt or repayment of RC62 is independent |
| `benefitsOutsideSlips` | Did you receive any of these benefits in 2025 that you have not entered, or repay any of them without already entering the repayment? Answer yes if you are unsure. Leave out repayments of salary or wages you already entered under T4 code 77, including repayments related to workers’ compensation. Still enter the full workers’ compensation amount from T5007 box 10.<br>- Employment insurance or other T4E benefits, including maternity and parental benefits.<br>- Provincial parental insurance benefits.<br>- Workers' compensation benefits.<br>- Social assistance payments or provincial or territorial supplements. | Other government payments or repayments — Include any universal child care benefit (RC62). Include EI, maternity, parental insurance, workers’ compensation, social assistance and provincial or territorial supplements you have not entered, including repayments, even without slips. Leave out repayments of salary or wages you already entered under T4 code 77, including repayments related to workers’ compensation. Still enter the full workers’ compensation amount from T5007 box 10. | Benefits missing from entered slips |
| `dividends` | Did you receive dividends on a T4PS slip or capital gains dividends outside T5 box 18, T3 box 21 and T5013 box 151? Answer yes if either applies or you are unsure. | Canadian dividends without a slip — Include private or family businesses and dividends of uncertain type. Count payments on investments funded by a relative or by you for them, even through a trust. Check T4PS, foreign companies and capital gains dividends under Other investments. | Capital gain dividends outside listed slips |
| `dividendType` | Leave out T3 and T5013 slips, T5 box 18 and foreign dividends entered as foreign income for this question. Did you receive dividends from a corporation that is not a taxable Canadian corporation? Are you unsure whether any dividend you received is eligible or other than eligible? Answer yes if either applies. | Canadian dividends without a slip — Include private or family businesses and dividends of uncertain type. Count payments on investments funded by a relative or by you for them, even through a trust. Check T4PS, foreign companies and capital gains dividends under Other investments. | Issuer and dividend classification |
| `familyDividendTransfers` | Apart from investments covered by the joint investment question, did any dividends come from money or property lent or given between you and a family member? Check both directions. Include transfers through a trust and anything bought with the money. Answer yes if unsure. | Canadian dividends without a slip — Include private or family businesses and dividends of uncertain type. Count payments on investments funded by a relative or by you for them, even through a trust. Check T4PS, foreign companies and capital gains dividends under Other investments. | Family-funded dividends outside joint review |
| `relatedBusinessDividends` | Did any dividends come directly or indirectly from a business involving a relative? Answer yes only for shares that are neither listed on a designated stock exchange nor shares of a mutual fund corporation. Listed shares are shares traded on such a stock exchange. | Canadian dividends without a slip — Include private or family businesses and dividends of uncertain type. Count payments on investments funded by a relative or by you for them, even through a trust. Check T4PS, foreign companies and capital gains dividends under Other investments. | Business behind the dividends |
| `sharedDividends` | Does any of this apply to your investments outside registered plans? Answer yes if any point applies or you are unsure.<br>- For a joint investment, you cannot work out what share to report.<br>- You entered a joint investment without marking it as joint, entered more or less than your share or left out a share you must report. Check income and sales even if you had no slip or the joint code was missing.<br>- You entered an amount from an investment you held for someone else, or an estate or trust was a co-owner. If your name is on an account only to help its owner and none of the money is yours, leave its income out, check that the owner reports it and answer no for this point. A fund that issued your T3 does not count as a co-owner just for issuing the slip.<br>- You owned private company shares jointly, even if you got them through employee options.<br>- You have dividends to share with someone else outside the joint amounts entered here.<br>Answer no if none apply. For joint interest, generally report your share based on how much you contributed. If only one person funded the account, do not split the interest. | Other joint investments or ownership I cannot work out — Mark each joint entry and report only your share, even without a code or slip. Choose this topic for missed or uncertain shares, joint private company shares, other dividends to share, property held for someone else or co-owners including trusts and estates. | Joint shares, linked notes, tax, cost adjustments and options |
| `minorT5Dividends` | Were you under 18 at the end of 2025, and did any amount in box 13 or box 14 of a T5 include dividends? Count dividends from a credit union or a mortgage investment corporation. Do not count ordinary interest. Answer no if you were 18 or older, or if these boxes contain no dividends. | T5 · Investment income — Include dividends reported as interest, including those paid to a minor. Enter joint amounts, dividends, foreign income and gains on the slip only. | Minor and dividends in interest or other income |
| `otherInvestmentIncome` | Did any of these apply in 2025? Answer yes if any apply or you are unsure. Ignore investments inside registered plans.<br>- You received a T4PS slip, royalties or investment income outside the T3, T5013, interest, dividend and Schedule 3 amounts entered here.<br>- You had foreign employment, business or rental income, or income from a controlled foreign affiliate or foreign trust.<br>- You had other foreign income to report besides the T3 amounts, foreign interest, dividends, pensions, support payments and Schedule 3 amounts entered here.<br>- You already reported an amount you are entering on an earlier return. Ignore T4A fees or commissions you reported in an earlier year because you count income when you earn it, if you left them out of this year's income. | Other investments, partnerships, foreign income or property — Include private loans, T4PS, royalties, foreign trusts and amounts reported in earlier years. Include any return from a relative’s private company, partnership or trust, even without a loan or slip. | Missing or previously reported income including linked notes |
| `interestFromPrivateDebtor` | Was any amount you enter from a T5 slip or without a slip (interest, a dividend or other income) paid by a private company, a partnership or a trust (not a mutual fund)? Do not count bank or credit union deposits, government debt or publicly traded debt. If you were 18 or older at the end of 2025, answer yes only if a relative of yours is involved in that business or owns part of it. | Other investments, partnerships, foreign income or property — Include private loans, T4PS, royalties, foreign trusts and amounts reported in earlier years. Include any return from a relative’s private company, partnership or trust, even without a loan or slip. | All T5 interest including box 30 and dividends, age 18 |
| `familyTransferInterest` | Does either point apply to interest you have not already checked in the joint investment question? Include joint Canadian interest if you skipped that question. Answer yes if unsure.<br>- A relative under 18 at the end of 2025 earned interest on money or property you lent or gave them.<br>- You were under 18 at the end of 2025 and earned interest on money or property a relative lent or gave you.<br>Include transfers through a trust and anything bought with the money. Leave out interest on Canada child benefit payments deposited in the child’s name. Answer no if neither applies. | Investments funded by a relative or by you for a relative — Include interest, dividends and other payments on money or property either relative gave or lent the other. Count indirect transfers, trusts and investments in a child’s own name. | Interest including linked notes, family attribution at 18 |
| `limitedPartnership` | Did you leave out a T5013 or any partnership amount you must report for 2025? Do you want to deduct a limited partnership loss from an earlier year on line 25100? Answer yes if either applies or you are unsure. Leave out losses you are keeping for later. | T5013 · Partnership income and losses — Include any partnership amounts with or without a slip and older limited partnership losses you want to claim. | Omitted partnership income or losses |
| `rdspIncome` | Does any of this apply to your 2025 return? Answer yes if you are unsure. Answer no if none apply.<br>- You are the beneficiary of a registered disability savings plan (RDSP) and are missing a T4A for taxable income from it.<br>- You received a T4A in your own name for an RDSP payment made after the beneficiary died.<br>- You are the beneficiary and the RDSP lost its registration in 2025. Answer no for this point if the holder chose to close the plan.<br>- In 2025, money from the RRSP, RRIF or pension plan of a parent or grandparent who died was rolled into your RDSP. Leave out a rollover from a registered education savings plan (RESP).<br>- You want to include an RDSP T4A for another year on this return.<br>RDSP income belongs on the beneficiary’s return, even if you hold the plan or the slip was sent to you. If you are the beneficiary, enter box 131 from each 2025 T4A, including a payment when the plan was closed. Enter any RDSP income you repaid separately. | RDSP payments, transfers and repayments · T4A box 131 — Include a late parent’s or grandparent’s RRSP, RRIF or pension rolled into your RDSP, even without cash or a slip. Include payments or slips after the beneficiary died and plans that lost registration. | RDSP amounts and repayment |
| `rentalExceptions` | Did any of these apply to your rentals in 2025? Answer yes if you are unsure. Leave out rentals fully reported on the T5013 slips you entered.<br>- You rented through a trust or a partnership, even without a T5013 slip. A partnership can exist if you run a business together for profit, even without a written agreement.<br>  Answer no for simply owning a rental together as an investment, including with your spouse or common-law partner.<br>- An owner was added or removed, or anyone’s ownership percentage changed in 2025. Answer no if you, or you and your co-owners together, bought the whole property in 2025 and have kept the same shares since. Also answer no if the whole property was sold in 2025, everyone’s share stayed the same until the sale and you entered your share under rental sales, farm land sales or in the home and land section.<br>- You agreed to split the net rent differently from your shares of ownership, or someone is on title but may not be a real owner, such as a parent added only to get the mortgage.<br>- A gift, transfer or loan means the person who provided the property or money must report someone else’s rental income or loss. This can happen between spouses or common-law partners, or with a related child, niece or nephew who was under 18 at the end of 2025. A gift to any other adult usually does not count. An interest-free or low-interest loan between adult relatives can count, so check it.<br>  Answer no for this point if each owner paid for their own share. That can be with their own savings or bank loan, a joint mortgage they both pay, or a joint account where each put in enough to cover their share. If you paid for some or all of your spouse or common-law partner’s share, or they paid for some or all of yours, including mortgage principal, check who must report the rent. Answer yes if unsure.<br>- You rented property outside Canada or used a tax shelter.<br>- You had a short-term rental. This includes residential property rented or offered for rent for less than 90 consecutive days.<br>- Did you start renting a home you used to live in, move into a former rental, or otherwise change its use in 2025? Include changes affecting only part of a home. For a small rental use of your own home, answer no for this point if you made no structural changes to rent it out and you claim no CCA on the building. An actual change of use may have to be reported even with no CCA claim.<br>- Did you sell, trade in or give away rental property, or receive compensation you must report as proceeds on Form T776, such as for destroyed or stolen property? Leave out sales entered under rental sales or farm land sales. Count other disposals even if you claim no CCA. Leave out a home you entered in the home and land section if its rental or business use was minor, you made no structural changes for that use and nobody claimed CCA on it.<br>- Leave out sales entered under rental sales or farm land sales. For anything else, do you have to add past CCA back to income or deduct a terminal loss? Check this if you no longer own anything in a class that still has a balance.<br>- You want to claim motor vehicle expenses for your rentals. Answer no for costs you leave out.<br>- You rented part of your home and have yet to split shared costs between rental and personal use.<br>- You had to account for GST/HST on your rental operations. | Rental income, co-ownership and sales · T776 — Include short-term rentals, offers to rent, changes in use or ownership, property given away, destroyed or lost, and past depreciation. | Rentals, ownership and partnership reporting |
| `capitalGains` | Did any of these apply in 2025? Answer yes if any apply or you are unsure.<br>- Leave out anything you bought, sold or held inside a registered account, such as a TFSA or RRSP.<br>- For all the points below, leave out sales entered under rental sales, farm land sales or in the home and land section. Also leave out sales, trade-ins and scrapped items reported under farm depreciation or business equipment depreciation.<br>- You disposed of a home, cottage, land, other real estate, a right to buy a home, flipped property or depreciable property. Include a fully exempt sale you have not entered.<br>- You sold personal-use property, such as a car or furniture, for more than $1,000 and made a gain. Count a gain only if the price exceeded your adjusted cost base plus selling expenses. Use $1,000 if your adjusted cost base was lower.<br>- You had a gain or loss on listed personal property, such as art, jewellery, coins or stamps.<br>- You disposed of qualified small business corporation shares, qualified farm or fishing property or private company shares. Leave out a loss you entered in the business investment loss section. Also leave out private company shares you got through employee options if you know they were not qualified small business corporation shares and you entered the sale on Schedule 3.<br>- You traded options or made short sales. Leave out employee option benefits entered on a T4 or Form T1212 and ordinary sales of the shares or units entered on Schedule 3.<br>- Your net gain or net loss on foreign currency itself was more than CAN$200 for the year.<br>- You sold a Treasury bill (T-bill) or a stripped bond, or one matured.<br>- You had a foreclosure, a conditional sale repossession, a reserve or a deferral. Leave out benefits entered on Form T1212.<br>- You had a business investment loss that you did not enter in the business investment loss section.<br>- You donated securities.<br>- You gave or sold an investment to a family member, or sold one you received from a family member.<br>- You had gains or losses on a T4PS slip or a negative amount in T5008 box 21.<br>- You want to claim a capital loss from another year. Leave out net capital losses covered by the separate line 25300 section. Non-capital losses go in the line 25200 section.<br>- You disposed of a partnership interest, had gains from a graduated rate estate, or had gains that a tax treaty exempts from Canadian tax (deducted on line 25600).<br>- You want to claim the Saskatchewan farm and small business capital gains tax credit. Count this even for a sale you entered under farm land sales or farm depreciation.<br>- You have another 2025 disposition, gain or loss to report that you did not enter here. Apart from sales entered under rental sales, farm land sales or in the home and land section and items reported under farm depreciation or business equipment depreciation or business investment losses, only publicly traded shares, mutual fund units, the private company shares described above, ordinary bonds, crypto-assets, T3 box 21, T5 box 18 and T5013 box 151 amounts are covered. | Capital gains and losses — Include sales, gifts, transfers, gains and losses on homes, personal items, currency, debt, options or maturing investments. Check foreclosures, reserves, earlier losses, credits and deductions, including for farm structures, business transfers or cooperative conversions. | Gains and exceptions to separate reporting |
| `capitalGainsSplitIncome` | Did you have a gain on shares not listed on a designated stock exchange, a partnership or trust interest, or debt such as a private loan? Answer no if you had no gains.<br>- Answer no if your only gains were on shares listed on a designated stock exchange, mutual funds, publicly traded bonds or crypto-assets.<br>- Leave out mutual funds, publicly listed or traded debt, government debt with fully exempt interest, and bank or credit union deposits.<br>- If you were 18 or older at the end of 2025, count only gains that came directly or indirectly from a business a relative owns or is involved in.<br>- If you were under 18 at the end of 2025, answer no if neither parent was a Canadian tax resident at any time in 2025.<br>- Other minors should count these gains even without a family business. Include shares sold directly or indirectly to someone you did not deal with at arm’s length, including through a trust.<br>- Answer yes if any such gain remains or you are unsure. | Capital gains and losses — Include sales, gifts, transfers, gains and losses on homes, personal items, currency, debt, options or maturing investments. Check foreclosures, reserves, earlier losses, credits and deductions, including for farm structures, business transfers or cooperative conversions. | Age at 18 changes private gain test |
| `supportReceived` | Did any of these happen in 2025? Answer yes if unsure. Answer no if none apply.<br>- You received child support under an order or agreement made before May 1997. Answer no if you know it is not taxable. Child support under a later one is not taxable.<br>- You left out other support that may be taxable. Money under only a verbal agreement is not taxable.<br>- You received a court-ordered refund of support you deducted this year or earlier.<br>- Money meant only for you under the order or agreement went to someone else, such as your landlord, or had to be spent a certain way. Ignore child support and payments through a support enforcement office.<br>- Only if more than one person paid you, did one pay less than the child support they owed while another paid more than theirs? Count zero if no child support was due. | Support paid or received — Include child support, arrears, refunds, third-party payments, repayments and legal or accounting fees. | Taxability of received support |
| `rrspWithdrawals` | Did you have any RRSP income or T4RSP slip you have not entered here? Leave out a T4RSP with amounts only in box 35 or 37. Leave out HBP and LLP repayment shortfalls entered separately. Answer yes if you are unsure. | T4RSP · RRSP income — Include any RRSP income or withdrawals even without a slip. | Missing withdrawals or repayment shortfalls |
| `scholarships` | Did you receive any of these awards? Answer yes if you are unsure.<br>- A scholarship, fellowship or bursary missing from T4A box 105.<br>- A prize, research grant, artist’s project grant or box 105 award for employment or business.<br>- A postdoctoral fellowship in box 105. BrightTax would apply a scholarship exemption to it.<br>- An award for attending elementary or secondary school. Do not count an award from your high school for college or university.<br>- A part-time award if you qualified for the disability tax credit or could not enrol full time because of an impairment. | Scholarships and bursaries · T4A box 105 — Include all prizes, grants, fellowships and awards, with or without a slip. | Awards and student status |
| `otherIncome` | Did you have any other income that you have not entered here? Answer yes if you are unsure.<br>- Include RESP accumulated income payments (T4A box 040) and death benefits.<br>- Leave out support entered under support payments, retiring allowances entered in T4 boxes 66 and 67 and other income entered in T4A box 028 or T3 box 26.<br>- Leave out AgriInvest Fund 2 withdrawals entered separately. Include any AGR-1 amount in box 15.<br>- Include any other income or slip that these questions do not cover. | Last checks | Other income excludes amounts already entered |
| `indianActExemptIncome` | Do you have income that is exempt under the Indian Act? | Last checks | Exempt income in T4 boxes 69, 71 and 88 |
| `rrspContributionsBeforeWithdrawal` | Could an HBP or LLP withdrawal affect any RRSP contributions you entered for your 2025 return? Check this even if you have no repayments.<br>- Include withdrawals in early 2026, not just 2025.<br>- Check contributions made less than 90 days before a withdrawal from that RRSP.<br>- Check your own RRSP and a spouse’s or common-law partner’s RRSP to which you contributed.<br>- Some or all of these contributions may not be deductible. Check the CRA rules for each withdrawal, including the value left in that RRSP immediately afterwards.<br>- Answer yes if any entered contribution is affected, or if you are unsure.<br>- Answer no if none is affected. A 2026 withdrawal alone does not mean yes: if you have confirmed that enough value remained in that RRSP to leave the contributions fully deductible, answer no. | Home Buyers’ Plan and Lifelong Learning Plan withdrawals and repayments — Include early 2026 withdrawals and contributions to either partner’s plan less than 90 days before a withdrawal. Check cancelled or inherited balances and 2025 minimum repayments, even if late, unpaid or uncertain. | Contributions before HBP or LLP withdrawals |
| `hbpOrLlpActivity` | For 2025, does any of this apply to your Home Buyers' Plan or Lifelong Learning Plan? Answer yes if any item applies or you are unsure.<br>- You made a 2025 withdrawal under either plan that you have not entered on a T4RSP.<br>- Your participation ended or was cancelled. Do not count simply paying off the remaining balance.<br>- You took over a deceased participant’s balance.<br>Ordinary repayments are entered separately. | Home Buyers’ Plan and Lifelong Learning Plan withdrawals and repayments — Include early 2026 withdrawals and contributions to either partner’s plan less than 90 days before a withdrawal. Check cancelled or inherited balances and 2025 minimum repayments, even if late, unpaid or uncertain. | Withdrawals and repayment activity |
| `hbpLlpRepaymentDetails` | Does any of this apply to the HBP or LLP repayments you entered? Answer yes if any item applies or you are unsure.<br>- Your designated contributions were made before March 4, 2025, or after March 2, 2026.<br>- You cannot confirm your 2025 minimum repayment from your latest notice of assessment or reassessment, or Form T1028.<br>- Any designated contribution fails a condition in the repayment instructions, or exceeds the plan’s remaining balance.<br>Answer no if you have no required or designated repayment. | Home Buyers’ Plan and Lifelong Learning Plan withdrawals and repayments — Include early 2026 withdrawals and contributions to either partner’s plan less than 90 days before a withdrawal. Check cancelled or inherited balances and 2025 minimum repayments, even if late, unpaid or uncertain. | Repayment requirements and designations |
| `rrspTransfer` | Do any of these transfers apply to your 2025 return? Answer yes if you are unsure.<br>Leave out ordinary RRSP contributions within your limit, even if the money came from severance. Enter them in the RRSP section.<br>- You transferred a pension payment or other income apart from a retiring allowance to an RRSP, PRPP or SPP.<br>- You moved money from T4 box 66 to your RRSP, PRPP or SPP and want to deduct it on top of your normal RRSP limit.<br>- You moved any part of a retiring allowance to a registered pension plan. | RRSP contributions — Include PRPP and SPP, transfers, excess, unused or refunded amounts and payments after the year the plan owner turned 71. Check both partners’ contributions to either plan, including HBP or LLP repayments. | Transfers including retiring allowances |
| `employerPrpp` | Did your employer contribute to a pooled registered pension plan (PRPP) for you? | Last checks | Employer PRPP contribution is separate |
| `fhsaActivity` | Did any of these apply to you in 2025 or earlier? Answer yes if any apply or you are unsure.<br><br>Answer no to the whole list if all of this is true. In 2025 you did not open an FHSA, contribute to one or become entitled to one after a death. You have no 2025 T4FHSA slip. You were not over your FHSA participation room at any time in 2025. You have no earlier FHSA contributions left to deduct.<br><br>- You made a designated withdrawal (box 38) or a designated transfer (box 36).<br>- Money or property moved directly from an RRSP to your FHSA (box 32 or 34), or from your FHSA to someone else's plan. Leave out direct transfers from your FHSA to your own FHSA, RRSP or RRIF. If you took money out yourself and put it in another plan, that is a withdrawal. Enter it from box 22.<br>- You became a successor holder or received or became entitled to FHSA property after a death (including box 24 or a beneficiary’s box 26).<br>- Your FHSA participation period ended before 2025 because you turned 71 before then or made your first qualifying withdrawal in 2023.<br>- Your contributions and RRSP transfers went over your FHSA participation room at any time, even if you later removed the excess. Before you compare, subtract any taxable withdrawals you had already made that year. If you opened your first FHSA in 2025, your room for 2025 is $8,000. Otherwise use the room on your 2025 CRA statement, which includes room from taxable withdrawals in earlier years.<br>- You want to claim a deduction on line 23200 for an amount in brackets in box 28.<br>- You have other FHSA amounts to report that you have not entered here.<br>- When you opened your first FHSA, you were under 18 or were not a resident of Canada. Also answer yes if you were over 71 at the end of that year.<br>- Before opening your first FHSA, you lived in a home you owned or jointly owned as your main home. Count only the part of that year before opening and the four preceding calendar years. Include homes outside Canada.<br>- During that same period, you lived in a main home owned or jointly owned by the spouse or common-law partner you had when you opened your first FHSA. Include homes outside Canada. | FHSA opening, contributions and withdrawals · T4FHSA — Include any current or earlier FHSA activity, eligibility concerns, unused amounts, transfers, excess contributions or entitlement after a death. | FHSA slips, deductions and transfers |
| `pensionContributionsNotInBox20` | Do you want to deduct registered pension plan contributions that are not in box 20 of a T4? | Last checks | Pension contributions outside box 20 |
| `childCareOvernight` | Are you claiming boarding school, overnight camp or overnight sports school costs? Answer no without a child care claim. Answer yes if unsure. | Child care expenses — Include any child care claim, even for school, overnight care or an adult child. | Boarding and overnight care expenses |
| `childCareDisability` | Did you include a child aged 18 or older at the end of 2025 on Form T778? Answer no without a child care claim or if all the children on the form were under 18. Answer yes if unsure. | Child care expenses — Include any child care claim, even for school, overnight care or an adult child. | Age and disability group on T778 |
| `childCareAbroad` | Did you live outside Canada for any part of 2025? Answer no without a child care claim. Answer yes if unsure. | Child care expenses — Include any child care claim, even for school, overnight care or an adult child. | Residence during the care year |
| `childCareStudy` | Did either situation apply in 2025? Answer yes if unsure. Answer no if neither applies or you have no child care claim.<br>- You chose no other person and attended school in a qualifying full-time or part-time program.<br>- You and the other person both attended school in qualifying programs at the same time, full time or part time, and your net income was higher. Compare incomes before child care expenses and social benefits repayment. | Child care expenses — Include any child care claim, even for school, overnight care or an adult child. | Study and both incomes before child care and benefit repayment |
| `supportPaid` | Do you want to claim any of these deductions for 2025? Answer yes if unsure. Answer no if none apply.<br>- Support outside the support payments section, including deductible child support under older rules.<br>- Support paid to a third party or for a specific expense. Ignore payments through an agency collecting support.<br>- A court-ordered repayment of support you received.<br>- Legal or accounting fees you can deduct as a support recipient.<br>- Only if you paid more than one person, did one get less than the child support due to them while another got more than theirs? Count zero if no child support was due. | Support paid or received — Include child support, arrears, refunds, third-party payments, repayments and legal or accounting fees. | Nature of deductible support |
| `explorationExpenses` | Do you want to claim exploration and development expenses? | Other deductions, losses or credits, including Saskatchewan credits — Include exploration and development costs, investment credits claimed or repaid, venture capital and labour-sponsored funds. Check Saskatchewan mineral exploration, graduate retention and farmer fuel charge credits. | Separate exploration expense claim |
| `employmentExpenses` | Does your employment expense claim involve any of these? Answer yes if unsure.<br>- Expenses for more than one commission job, or a mix of the commission and salaried methods.<br>- Transport expenses on Form TL2 or a claim for leased equipment.<br>- Capital cost allowance, vehicle interest or leasing, or more than one vehicle.<br>- Tradesperson’s tools, apprentice mechanic’s tools or the labour mobility deduction.<br>- Musical instruments or artists’ employment expenses.<br>- More than one home office, upkeep of the work space alone or unused home office expenses from an earlier year.<br>- Workers’ compensation repaid to your employer that is missing from T4 box 77.<br>- Salary or wage repayments, disability top-up repayments, employee profit-sharing plan amounts or forfeited deferred pay.<br>- Other costs outside the employment expense questions. Leave out amounts you are not claiming. | Employment expenses · T777 — Include any employment claim or wage, disability or compensation repayment, missing box 77, deferred pay or employee profit sharing. | Expenses and allowances |
| `securityOptions` | Did any of these apply to your employee stock options in 2025? Answer yes if unsure.<br>- You donated shares or mutual fund units from the plan, or had a broker sell them and donate the money.<br>- You had a benefit or deduction for 2025 that is not on a T4 or Form T1212 you entered, such as one from an employer outside Canada. A blank deduction box on a T4 does not count by itself.<br>- Your 2024 notice of assessment or reassessment shows a deferred benefit that you did not enter on Form T1212.<br>- Leave out options you have not used. Also leave out shares you still own in a Canadian-controlled private corporation, if you and your employer are unrelated and deal at arm’s length. You report that benefit for the year you sell. | Deferred stock options · T1212 — Include security option benefits, deductions, donations and elections, even outside your T4. Check Form T1212 and your 2024 notice of assessment. | Option benefits, deductions and dispositions |
| `lossesOfOtherYears` | Do you want to claim any of these losses from years before 2025? Answer no if unsure. The line 25200 section checks the type before any claim.<br>- A fishing loss.<br>- A business investment loss on shares of a small business corporation or money it owed you. Look under Business investment loss on your earlier return.<br>- Answer no for any other loss. Business, rental, job and farm losses go in the line 25200 section. Enter restricted farm losses separately there. Net capital losses go in the line 25300 section. | Earlier fishing or business investment losses — Include losses on small business shares or debts, even an old bad loan reported as a business investment loss. | Earlier losses claimed |
| `capitalGainsDeduction` | Do you want a deduction for a qualifying business transfer or cooperative conversion on line 25395, or a capital gains deduction other than one for land, buildings or structures you entered under farm land sales or farm depreciation? Answer yes if unsure. | Capital gains and losses — Include sales, gifts, transfers, gains and losses on homes, personal items, currency, debt, options or maturing investments. Check foreclosures, reserves, earlier losses, credits and deductions, including for farm structures, business transfers or cooperative conversions. | Gain type and deduction sought |
| `otherDeductions` | Do you want any other deduction that these questions do not cover? Answer yes if unsure.<br>- Include any amount on line 23200 except the recovery in T4A(OAS) box 20 and the RDSP income repayment you entered.<br>- Include any amount on line 25600 except the foreign pension treaty deduction calculated here. Examples include a vow of perpetual poverty, pay from a prescribed international organization and adult basic education tuition assistance. | Last checks | Exceptions on lines 23200 and 25600 |
| `cwbPartnerDied` | Did your spouse or common-law partner die in 2025? Answer no if you had no partner in 2025 or are not completing Schedule 6. Answer yes if you are unsure. | Canada workers benefit · Schedule 6 and RC210 — Check advances for either person in RC210 boxes 10 and 11, even without a slip or planned claim. Include a disability supplement alone or a partner who died in 2025. | Schedule 6 and partner status |
| `cwbPartnerExemptIncome` | Did your spouse or common-law partner have either of these amounts in 2025? Answer no if you have no partner or are not claiming the Canada workers benefit. Answer yes if you are unsure.<br>- Tax-exempt income earned on a reserve on Form T90, line 10000 or 10026.<br>- The tax-exempt part of an emergency volunteer allowance on line 10105. | Canada workers benefit and exempt pay — Check either partner’s exempt reserve income on Form T90 and emergency volunteer pay on line 10105. | Exempt pay for an eligible partner |
| `cwbBox10Choice` | Do all these statements apply? Answer no if you have no partner, no claim or no box 10 amounts between you. Answer yes if you are unsure.<br>- You are claiming only the Canada workers benefit disability supplement.<br>- Neither you nor your spouse or common-law partner is claiming the basic benefit.<br>- At least one of you received a 2025 RC210 slip with an amount in box 10. | Canada workers benefit · Schedule 6 and RC210 — Check advances for either person in RC210 boxes 10 and 11, even without a slip or planned claim. Include a disability supplement alone or a partner who died in 2025. | Basic claimant and both RC210 slips |
| `disabilityAmount` | Do you want to claim a disability transfer on line 31800 or 58480 from a dependant outside the child disability and adult care sections? Leave out your spouse or common-law partner. Use child disability for a listed child who was under 18 at year-end or died in 2025 before turning 18. Answer no if none. Answer yes if unsure. | Other dependants — Include care, disability, medical or tuition claims for someone such as a parent, grandparent, adult child, brother or sister who depended on you, or a student transferring tuition. Check Form T1206 and line 23200 for anyone you claim or receive a credit from, including a partner for the workers benefit or medical supplement. | Disability transfer and selected dependants |
| `tuitionTransferredToYou` | Are you claiming a tuition transfer on line 32400 without a signed designation or outside the tuition transfer conditions? Answer no if you have no such claim or all your transfers meet the conditions. Answer yes if unsure. | Other dependants — Include care, disability, medical or tuition claims for someone such as a parent, grandparent, adult child, brother or sister who depended on you, or a student transferring tuition. Check Form T1206 and line 23200 for anyone you claim or receive a credit from, including a partner for the workers benefit or medical supplement. | Signed designation from a dependant |
| `medicalExpensesForOthers` | Are you claiming medical expenses for another dependant outside the line 33199 conditions, including attendant or facility care or a special 24-month period after a death? Answer no for expenses covered by line 33099 or the line 33199 questions, or if you have no claim. Answer yes if unsure. | Other dependants — Include care, disability, medical or tuition claims for someone such as a parent, grandparent, adult child, brother or sister who depended on you, or a student transferring tuition. Check Form T1206 and line 23200 for anyone you claim or receive a credit from, including a partner for the workers benefit or medical supplement. | Which expenses belong on line 33199 |
| `donations` | Before answering, check who received your gifts:<br>Charities: registered charities, registered Canadian amateur athletic associations, registered journalism organizations, and registered housing corporations resident in Canada set up only to provide low-cost housing for older people.<br>Governments: Canada, a province or territory; registered Canadian municipalities; and registered municipal or public bodies performing government functions in Canada.<br>Foreign universities: the university must be registered with the CRA and ordinarily have students from Canada. An overseas university receipt alone is not enough.<br>United Nations and foreign charities: the United Nations and its agencies, or a registered foreign charity that has received a gift from the Government of Canada.<br>Check registration and whether the organization could issue a receipt for your gift on the CRA lists: https://www.canada.ca/en/revenue-agency/services/charities-giving/list-charities/list-charities-other-qualified-donees.html . Canada, provinces, territories, and the United Nations and its agencies qualify without appearing on those lists.<br><br>Ecological and cultural carryforwards:<br>Enter only unused eligible ecological or cultural gifts from earlier years that you choose to claim now. Cultural gifts can be carried forward for five years and ecological gifts for ten years.<br>Cultural gifts must be certified by the Canadian Cultural Property Export Review Board and given to a Canadian institution or public authority designated by the Minister of Canadian Heritage at the time of the gift.<br>For ecological gifts, the Minister of Environment and Climate Change Canada or their designated person must certify that the land is ecologically sensitive and important to preserving Canada's environmental heritage. The Minister must determine its value. Keep the certificates and use the certified eligible amount.<br>The ecological recipient must be Canada, a province or territory; a Canadian municipality or municipal or public body performing government functions in Canada; or an eligible registered charity. For a charity, protecting Canada's environmental heritage must be one of its main purposes in the Minister's opinion. The Minister or their designated person must have approved that charity for the gift.<br>For gifts made on or before March 21, 2017, including gifts made in 2015, a municipality or municipal or public body does not need the later gift-specific approval. A private foundation may qualify if it meets the registered-charity conditions above.<br>For gifts made on or after March 22, 2017, the Minister or their designated person must also have approved the gift to a municipality or municipal or public body. A private foundation cannot qualify for these gifts.<br>A gift of capital property in 2025, including ecological land or cultural property, is not covered yet because its disposition may affect other tax calculations. If you cannot confirm the rules for the year of your gift, answer yes to the stop question below.<br><br>Entry instructions:<br>Enter the eligible amounts you choose to claim for 2025 from official receipts, slips or certificates, after any benefit received in return. Include gifts you or your spouse or common-law partner made to the eligible recipients described above. Claim each amount only once across both returns. Include unused gifts from the previous five years, or ten years for ecological gifts, only while they are still eligible. Use older gifts before current gifts. Do not include anything already claimed, including January or February 2025 gifts claimed on your 2024 return. Do not enter your own T4 box 46 again. It is added automatically.<br><br>Stop question: Did you give capital property or depreciable property in 2025, including ecological land, cultural property or securities? Are you claiming such a 2025 gift from your partner? Do you want to claim gifts to charities in the United States, claim any amount already claimed by someone else, or claim gifts that do not meet the conditions above? Answer yes if any condition is not met or you are unsure. Otherwise, answer no. | Donations and gifts — Include payroll gifts, unused gifts and gifts of property or securities by either partner. | Gifts including T4 box 46 |
| `splitIncome` | Must you pay tax on split income (Form T1206)? | Special taxes, prior minimum tax or split income — Include a 2024 split income reserve, section 119, film or resource property, flow-through shares and tax shelters. Check business locations outside Saskatchewan, tax in multiple provinces, federal surtax, logging credits and RESP or profit-sharing taxes. | Investments including box 30 for T1206 |
| `splitIncomeReserve` | Did you claim a reserve on line C of your 2024 Form T1206 (Tax on Split Income)? This can require the 2025 form even if you received no dividends or sold no shares in 2025. | Special taxes, prior minimum tax or split income — Include a 2024 split income reserve, section 119, film or resource property, flow-through shares and tax shelters. Check business locations outside Saskatchewan, tax in multiple provinces, federal surtax, logging credits and RESP or profit-sharing taxes. | Prior-year reserve is fixed |
| `minimumTaxExceptions` | Do any of these apply to you for 2025? Answer yes if unsure.<br>- You paid alternative minimum tax for any year from 2018 to 2024 and cannot confirm how much is still unused or how much is from 2018.<br>- You need the section 119 credit for a former resident of Canada.<br>- You have resource property or flow-through shares to report in Part 9 of Form T691.<br>- Your business had a permanent establishment outside Saskatchewan, such as an office, shop or other fixed place of business, or you have to pay income tax to more than one province or territory. Customers or online sales elsewhere do not count by themselves.<br>- You need the federal surtax on income earned outside Canada or the federal logging tax credit.<br>- You have a certified film property or tax shelter adjustment on Form T691. | Special taxes, prior minimum tax or split income — Include a 2024 split income reserve, section 119, film or resource property, flow-through shares and tax shelters. Check business locations outside Saskatchewan, tax in multiple provinces, federal surtax, logging credits and RESP or profit-sharing taxes. | T691 exceptions including gifts and property |
| `foreignIncomeTax` | Did any of these apply in 2025? Answer yes if unsure. Ignore investments inside registered plans.<br>- You paid foreign tax on Canadian income or on anything other than the foreign pensions, interest, dividends and T3 foreign amounts entered here. Count T5013 box 135 as foreign interest and dividends.<br>- A treaty exempted any of your foreign income from Canadian tax. Leave out the foreign pension treaty deduction calculated here.<br>- You need a business foreign tax credit, a credit from another year or a treaty credit for tax you did not pay. | Foreign income and tax — Include any foreign tax paid, credit or exemption, and foreign property or accounts even without income, including Form T1135. Enter tax and treaty exemptions on a foreign pension with that pension only. | Foreign source, tax paid and treaty treatment |
| `investmentTaxCredit` | Do you have an investment tax credit to claim or pay back (Form T2038(IND))? | Other deductions, losses or credits, including Saskatchewan credits — Include exploration and development costs, investment credits claimed or repaid, venture capital and labour-sponsored funds. Check Saskatchewan mineral exploration, graduate retention and farmer fuel charge credits. | Credits claimed or repaid |
| `labourSponsoredFunds` | Do you want to claim a labour-sponsored fund or venture capital credit, federal or Saskatchewan? | Other deductions, losses or credits, including Saskatchewan credits — Include exploration and development costs, investment credits claimed or repaid, venture capital and labour-sponsored funds. Check Saskatchewan mineral exploration, graduate retention and farmer fuel charge credits. | Separate venture capital decision |
| `excessRrspContributions` | Did you contribute more than allowed to your RRSP, PRPP or SPP or to your partner’s RRSP or SPP, so that you may need Form T1-OVP? Answer yes if you are unsure. | RRSP contributions — Include PRPP and SPP, transfers, excess, unused or refunded amounts and payments after the year the plan owner turned 71. Check both partners’ contributions to either plan, including HBP or LLP repayments. | Contributions against limit for either partner |
| `specialTaxes` | Must you pay any special tax on your return, such as on accumulated income payments from an RESP or extra payments from an employees profit sharing plan? | Special taxes, prior minimum tax or split income — Include a 2024 split income reserve, section 119, film or resource property, flow-through shares and tax shelters. Check business locations outside Saskatchewan, tax in multiple provinces, federal surtax, logging credits and RESP or profit-sharing taxes. | Accumulated income payments |
| `partXii2Credit` | Do you have a Part XII.2 tax credit (box 38 of a T3 slip or box 209 of a T5013 slip)? | Part XII.2 trust tax credit · T3 box 38 or T5013 box 209 | T3 or T5013 trust credit |
| `gstHstRebate` | Does your GST/HST rebate claim include any of these? Answer yes if unsure. Answer no if you have no claim.<br>- A claim as a partner in a partnership.<br>- A claim for an earlier year.<br>- Capital cost allowance on a vehicle, musical instrument or aircraft (GST370 Chart 2, lines 2 and 6 of Part B).<br>- Property or services brought into a province with HST for which you paid some or all of the provincial part separately (Chart 3).<br>- An expense for which you received an unreasonable allowance that your employer must report in Part C. | GST/HST rebate for employees or partners · GST370 — Include GST/HST you paid on deductible job or partnership expenses, eligible professional dues or depreciable property (CCA). Check earlier years too. | GST370 expense and dues sources |
| `journalismLabour` | Do you have a Canadian journalism labour tax credit (box 236 of a T5013 slip)? | Canadian journalism labour tax credit · T5013 box 236 | Partnership credit box |
| `farmersFuelCharge` | Do you want to claim the return of fuel charge proceeds to farmers? | Other deductions, losses or credits, including Saskatchewan credits — Include exploration and development costs, investment credits claimed or repaid, venture capital and labour-sponsored funds. Check Saskatchewan mineral exploration, graduate retention and farmer fuel charge credits. | Farm claim |
| `otherFederalCredits` | Do you want to claim, or must you pay, any other federal credit or tax that these questions do not name, such as the federal logging tax credit or the federal surtax on income earned outside Canada? | Last checks | Other federal items outside the listed claims |
| `skMineralExploration` | Do you want to claim the Saskatchewan mineral exploration tax credit? | Other deductions, losses or credits, including Saskatchewan credits — Include exploration and development costs, investment credits claimed or repaid, venture capital and labour-sponsored funds. Check Saskatchewan mineral exploration, graduate retention and farmer fuel charge credits. | Separate mineral exploration decision |
| `skGraduateRetention` | Do you want to claim the Saskatchewan graduate tuition tax credit (Graduate Retention Program)? | Other deductions, losses or credits, including Saskatchewan credits — Include exploration and development costs, investment credits claimed or repaid, venture capital and labour-sponsored funds. Check Saskatchewan mineral exploration, graduate retention and farmer fuel charge credits. | Separate graduate retention claim |
| `saskatchewanCredits` | Do you want to claim any other Saskatchewan credit that these questions do not name? Leave out the active families benefit if you listed children. Check it separately on Form SK479. Answer yes if you are unsure. | Last checks | SK479 exception changes with the 2025 child list |
| `livedOutsideSaskatchewanAtEndOf2024` | On December 31, 2024, did you live outside Saskatchewan? Answer this before saying you have no tuition. Answer yes even if you have no current fees and no unused amounts on your 2024 notice: Saskatchewan may require a separate calculation using your 2016 federal amounts and later claims. | About you | Historical residence supplied directly |
| `tuitionEligibilityUncertain` | Are you unable to confirm that a tuition or examination fee qualifies under the instructions, or do you need a special case that the instructions do not cover? Answer yes if you cannot confirm the eligible amount, institution, course, funding or required documents. Do not guess or enter an unverified amount. Answer no if there are no such fees or all entered fees are confirmed. | Tuition and Canada training credit · T2202 — Include exams, fees you are unsure about and unused federal or Saskatchewan amounts from your 2024 notice. | Fees and the occupational course age limit of 16 |
| `foreignPropertyReporting` | Did you own or hold specified foreign property with a total cost of more than CAN$100,000 at any time in 2025? Answer yes if you are unsure whether you need Form T1135.<br>- Examples include money in foreign bank accounts and shares of non-resident companies in a non-registered account.<br>- Count all such property held at the same time, including property you later sold. | Last checks | Total cost of specified property independent of income |
| `cppPensionStarted` | Did you have employment or self-employment income in 2025 and start a CPP or QPP retirement pension in 2025? Include a January start. Answer yes if you had either kind of income and are unsure when the pension started. | T4A(P) · CPP benefits — Include QPP, retirement, disability, child and death benefits, repayments and late or missing slips. | Work plus retirement pension start |
| `cppDisabilityPension` | Did you have employment or self-employment income in 2025 and receive a CPP or QPP disability pension in any month of 2025? Answer yes if you had either kind of income and are unsure. | T4A(P) · CPP benefits — Include QPP, retirement, disability, child and death benefits, repayments and late or missing slips. | Work plus disability pension |
| `cpt30ElectionOrRevocation` | Are any CPP election details missing for your employment or self-employment in 2025? Answer yes if you are unsure.<br>- Include an earlier election still in effect or a decision to stop or restart contributions in 2025.<br>- Answer yes if you need a month on Schedule 8 line 50372 or 50374, even if you also gave your employer Form CPT30.<br>- Answer no if there was no election or you entered all the details and both lines are blank. | CPP election — Include earlier elections still in effect, stopping or restarting contributions and Forms CPT20 and CPT30. | CPP election months and work |
| `cpt20Election` | Are you electing to pay additional CPP contributions on Form CPT20? | CPP election — Include earlier elections still in effect, stopping or restarting contributions and Forms CPT20 and CPT30. | Additional CPP on work |
| `diedIn2025` | Is this return for a person who died in 2025? | Last checks | Death of claimant is a separate fact |
| `bankruptcy` | Were you bankrupt at any time in 2025? Answer yes if you are unsure. | Last checks | Bankruptcy is a separate fact |
| `partnerApart` | If married or living common-law at year-end, were you living apart from your partner on December 31, 2025? Answer no if you were apart only for reasons such as work, school, health or being in prison, and not because of a breakdown in your relationship. Answer yes if you are unsure. | Spouse or common-law partner — Include any partner during 2025, even abroad or living apart, and both people’s income, investments, receipts and social assistance. Check UCCB and RDSP amounts or repayments for the refundable medical expense supplement. | Relationship at year-end |
| `partnerNonResident` | Was your spouse or common-law partner a non-resident of Canada for tax purposes at any time in 2025? Answer yes if you are unsure. | Spouse or common-law partner — Include any partner during 2025, even abroad or living apart, and both people’s income, investments, receipts and social assistance. Check UCCB and RDSP amounts or repayments for the refundable medical expense supplement. | Which partner lived abroad |
| `partnerInfirmity` | Are you trying to split a caregiver claim for your partner or claim it while someone else claims them on line 30400, 30425 or 30450? Answer no if you have no caregiver claim or neither applies. Answer yes if unsure. | Spouse or common-law partner — Include any partner during 2025, even abroad or living apart, and both people’s income, investments, receipts and social assistance. Check UCCB and RDSP amounts or repayments for the refundable medical expense supplement. | Competing partner caregiver claims |
| `partnerTransferProvince` | For this transfer, was your partner a tax resident outside Saskatchewan on December 31, 2025? Answer yes if you are unsure. Answer no if you are making no transfer claim. | Transfers from your partner — Include any transfer involving a partner, even if you both claim the same child. | Partner residence for the transfer |
| `otherPersonSplitIncome` | Is either statement below true for a claim you are making for 2025? Answer no if neither applies or you have none of these claims.<br>- For each person, skip claims that are zero using the income you entered. Answer yes if unsure about any remaining claim.<br>- Form T1206 covers tax on split income. Examples include taxable dividends or shareholder benefits on unlisted shares of a private company. Certain interest, taxable capital gains or profits can also count.<br>- Income from a partnership or trust can count if it comes from a related business or certain rentals. Leave out rent from property the person owns directly, interest on bank or credit union deposits and pension splitting.<br>1. The person deducted split income from Form T1206 on line 23200 of their return.<br>  - For the partner amount (30300 or 58120), check your partner.<br>  - For an eligible dependant (30400 or 58160), check that child or adult.<br>  - For a caregiver or infirm dependant amount (30425, 30450, 58200 or 58400), check the person you claim it for.<br>  - For the refundable medical expense supplement (45200), check only your partner. For the Canada workers benefit (45300), check only your eligible spouse or common-law partner on Schedule 6.<br>2. The person transferring an amount to you completed or needed to complete Form T1206.<br>  - For a disability transfer (31800 or 58480), check the child or adult transferring it. For a partner transfer (32600 or 58640), check your partner. | Other dependants — Include care, disability, medical or tuition claims for someone such as a parent, grandparent, adult child, brother or sister who depended on you, or a student transferring tuition. Check Form T1206 and line 23200 for anyone you claim or receive a credit from, including a partner for the workers benefit or medical supplement. | People and positive claims from the calculation |
| `partnerTransferChildren` | For this transfer, are you and your partner both claiming the same child on line 30500, or is it undecided who will claim that line? Answer no if neither applies or you are making no transfer claim. Answer yes if unsure. | Transfers from your partner — Include any transfer involving a partner, even if you both claim the same child. | Same children on both caregiver claims |
| `partnerMedicalAdjustments` | Does either statement apply to your partner for 2025? Answer yes if you are unsure. Answer no if neither applies or you had no partner.<br>- They had universal child care benefit income or repayments on line 11700 or 21300.<br>- You could not enter all their registered disability savings plan income from line 12500 or repayments from line 23200. | Spouse or common-law partner — Include any partner during 2025, even abroad or living apart, and both people’s income, investments, receipts and social assistance. Check UCCB and RDSP amounts or repayments for the refundable medical expense supplement. | Missing partner UCCB or RDSP amounts |
| `partnerSocialAssistance` | Did either of you receive social assistance or provincial or territorial supplements while living together as spouses or common-law partners in 2025? Answer yes if you are unsure.<br>- Include payments on your partner’s T5007 even if you received no slip.<br>- Leave out workers’ compensation in box 10. | Spouse or common-law partner — Include any partner during 2025, even abroad or living apart, and both people’s income, investments, receipts and social assistance. Check UCCB and RDSP amounts or repayments for the refundable medical expense supplement. | Couple and social assistance |
| `partnerPlanContributions` | Does any of this apply to your Schedule 7 contributions? Answer yes if you are unsure.<br>- You included contributions your spouse or common-law partner made to your plan.<br>- You included unused contributions made after March 3, 2025, that were refunded to you or your partner in 2025.<br>- You included contributions to your own RRSP, PRPP or SPP after the end of the year you turned 71.<br>- You contributed to your partner’s RRSP or SPP after the end of the year they turned 71.<br>- You used contributions to your partner’s plan for your HBP or LLP repayment.<br>Answer no if none of the statements apply. You can include eligible contributions to your partner’s RRSP or SPP even after your own age limit. | RRSP contributions — Include PRPP and SPP, transfers, excess, unused or refunded amounts and payments after the year the plan owner turned 71. Check both partners’ contributions to either plan, including HBP or LLP repayments. | Schedule 7 plan owner and age 71 rule |
| `spousalPlanIncome` | Do any of these points apply to a spousal or common-law partner plan for 2025? Answer yes if unsure. Check both people’s withdrawals, even if you got no slip.<br>- You left out one of your spousal slips, or did not mark a slip as spousal when your current partner paid into that plan or into a plan its money came from. Check T4RSP boxes 24 and 36 and T4RIF boxes 26 and 32. Never enter a SIN.<br>- A specified pension plan (SPP) is involved in the withdrawal or in the contributions for Form T2205.<br>- Money went directly from a spousal RRSP to a first home savings account (FHSA).<br>- All or part of an amount in T4RSP box 22 or T4RIF box 24 from a spousal plan went directly to an RRSP, RRIF, PRPP or SPP, or paid for an annuity that could not be cashed in for at least three years. Moving an RRSP into a RRIF does not count if the amount is not on one of these slips.<br>- A spousal plan was deregistered, or either of you was a non-resident of Canada when the payment was made.<br>- You have a current partner and were living apart because of a relationship breakdown when a payment was made. Time apart only for work, school, health or prison does not count.<br>- Either of you needs Form T746 for contributions that were never deducted.<br>- You missed income from your partner’s Form T2205 or combined amounts from different partners’ Forms T2205.<br>Answer no if none apply. Contributions alone do not count. | Spousal RRSP, RRIF or specified pension plan (SPP) — Did you or a current or former partner pay into a plan for the other person? Include T2205, T746, payments and direct transfers, even to an FHSA or without a slip. | Spousal withdrawals and transfers |
| `partnerInvestments` | Does any of this apply to your investments? Answer yes if you are unsure.<br>- A loan, gift or transfer between you could change who reports investment income, losses or capital gains. Include anything bought with the money and transfers through a trust. Skip only amounts you already checked in the joint investment question.<br>- You want to report your partner’s taxable Canadian dividends, or they want to report yours, to increase the spouse or common-law partner amount.<br>Putting both paycheques in one account does not by itself mean either of you gave the other money. If one of you put in all the money and reports all of its income, gains and losses, answer no to the first point for that account. Answer no if neither point applies. | Spouse or common-law partner — Include any partner during 2025, even abroad or living apart, and both people’s income, investments, receipts and social assistance. Check UCCB and RDSP amounts or repayments for the refundable medical expense supplement. | Ownership and attribution between partners |
| `partnerReceipts` | Does any of this apply to your claims? Answer yes if you are unsure.<br>- Both returns include the same part of a donation or political contribution. Count your T4 box 46 gifts here because BrightTax includes them automatically.<br>- You want to leave any of your T4 box 46 gifts for your partner to claim.<br>- You included your partner’s receipts in your Saskatchewan political contributions. Only use your own provincial receipts.<br>For federal political contributions, you may include eligible amounts either of you gave in 2025. Answer no if none of the statements above apply. | Spouse or common-law partner — Include any partner during 2025, even abroad or living apart, and both people’s income, investments, receipts and social assistance. Check UCCB and RDSP amounts or repayments for the refundable medical expense supplement. | Gifts and receipts on both returns |
| `childInfirmity` | For a child who turned 18 in 2025, did you fill in the child disability section or choose eligible dependant on the children list when they depended on you because of an infirmity? Answer no if neither applies, including when you made those claims only under other dependants. Answer yes if unsure. | Dependent children — Include all child claims, shared or disputed claims, child support obligations and children who turned 18 or died in 2025. | Child aged 18 and claims chosen |
| `childSupportPayable` | Did you have to pay child support in 2025 for the child you are claiming as an eligible dependant on line 30400 or 58160? Include non-deductible support. Answer yes if you are unsure. Answer no if you are making no such claim. | Dependent children — Include all child claims, shared or disputed claims, child support obligations and children who turned 18 or died in 2025. | Support for the chosen eligible dependant |
| `sharedCustodyDisagreement` | Is it still undecided or disputed who will claim a child you selected? Include shared custody. If you are claiming the Canada workers benefit, also answer yes if it is still undecided or disputed who counts a child for that benefit, even if neither line 30400 nor line 58210 is claimed. Answer yes if you are unsure. Answer no if you are claiming none of these amounts, if there is nothing to decide, or if everyone agrees who will claim. | Dependent children — Include all child claims, shared or disputed claims, child support obligations and children who turned 18 or died in 2025. | Dispute over tax or workers benefit claimant |
| `childAmountExceptions` | Does any of this apply to a child you or your partner counted on SK428 line 58210? Answer yes if you are unsure. Answer no if neither of you claims this amount.<br>- The child was never under 18 in 2025.<br>- The child did not live with the claimant at year-end. For a child who died in 2025, use the date of death instead.<br>- Someone received a payment for the child under the Children’s Special Allowances Act.<br>- Someone is claiming the child as a spouse or partner on line 58120 or as an eligible dependant on line 58160.<br>- You and your spouse or common-law partner both claimed line 58210. Only one of you can claim it.<br>- Both of you qualify but the person with the higher taxable income claimed first. Compare line 26000. If you both qualify, the person with the lower taxable income must claim first. The other can claim any unused amount on Schedule SK(S2). | Dependent children — Include all child claims, shared or disputed claims, child support obligations and children who turned 18 or died in 2025. | Claimant, marked rows and both taxable incomes |
