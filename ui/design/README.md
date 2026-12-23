# BrightTax design preview

Double-click [index.html](index.html) in this folder. Keep the files together. No server, build or internet connection is needed. Use invented entries only. Reload to clear the page. Nothing is sent or saved.

## Walk through the screens

- **Start** explains coverage and what to gather. Choose **Get started** for a blank form or **View sample result** to see the numbers right away.
- **About you** asks about age, status, dependants and residency. Continue with empty fields to see linked errors. Choose Yes for dependants to see a coverage stop. To continue, try June 1990, Single, No, Yes.
- **T4 slips** pairs each label with its box number. Try SK, copy your sample slip, then answer the question below the extra boxes. Add a slip to try switching and removing. Check that a printed zero stays distinct from a blank in boxes 24 and 26.
- **RRSP** reveals five fields on Yes. Two amounts come from the notice, two from receipts and one is a choice.
- **Questions** splits the 20 questions into five groups. Each needs an answer. Yes explains the limit. For the covered example, choose No throughout.
- **Check entries** lets you edit each section. **Estimate** shows a fixed example, a checklist and expandable forms. Open a line to see the source working. Printing expands all lines and hides navigation.

The preview never calculates tax. Editing the form cannot change an example. [examples.js](examples.js) copies the scope text and the hand-worked returns from tests/returns. Refund uses 14-rrsp-partial ($1,351.63), owing uses 04-middle ($7,004.09) and zero uses 11-ei-one-dollar ($0.00). The [screenshots](screenshots/) show 390 and 1280 px widths. Print images show the top of the print layout.

## Visual choices

Warm paper #FBFAF5, dark ink #162F30 and spruce #076658 carry the prairie drawing through to the main actions. Red marks errors alongside text. Georgia headings pair with system sans-serif labels and right-aligned tabular figures. The page uses 5% side margins up to 1080 px of content, 12–24 px gaps and controls at least 48 px tall. The side list becomes a step count on small screens.

## For Raj to review

1. Does the prairie illustration and large question feel right for BrightTax?
2. Are union dues and the pension adjustment easy to find under **My slip shows other boxes**?
3. Should print include all workings by default or offer a shorter summary too?

Engine integration, final wording review and design approval are still pending.
