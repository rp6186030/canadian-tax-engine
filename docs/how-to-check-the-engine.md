# How to check the engine

Four checks, from quickest to most thorough. You don't need to read any code.

The engine gives estimates only. It is not certified by the CRA and cannot file a return.

## Before you start

You need [Node](https://nodejs.org) 22.12 or newer. Open the Terminal app and paste this once:

```sh
cd /path/to/canadian-tax-engine
git pull
npm ci
```

Replace `/path/to/canadian-tax-engine` with the folder on your computer.

## 1. Run every test

```sh
npm test
```

**Good:** the last lines say how many tests passed, and none failed.
**Bad:** any line that says `failed`. Copy it into a GitHub issue.

This compares the engine with returns worked out by hand from the CRA forms. It shows that nothing has broken. It can't show that the engine is right for a situation nobody has tested.

## 2. Follow one return on paper

This is the best check of whether the math is right.

1. Run the example, one person with one T4:

   ```sh
   npm run try
   ```

   It ends with `Balance owing: $7,004.09`. Every line shows its number on the form, the amount, and how it was worked out. After the lines comes a short list of things to check.

2. Open the blank 2025 CRA forms:

   | Form | What it is for |
   | --- | --- |
   | [T1 return](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-r/5000-r-25e.pdf) | The main return |
   | [Federal worksheet](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-d1/5000-d1-25e.pdf) | The basic personal amount and other side calculations |
   | [Schedule 8](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf) | CPP |
   | [T2204](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2204/t2204-25e.pdf) | EI overpayment |
   | [SK428](https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5008-c/5008-c-25e.pdf) | Saskatchewan tax |

3. Fill in the forms yourself with a calculator, using the amounts in [`docs/examples/one-job.json`](examples/one-job.json). Compare each line as you go.

Start with these T1 lines. If they all match, the lines between them are very likely right too.

| T1 line | What it is | Example |
| --- | --- | ---: |
| 10100 | Employment income | $140,123.45 |
| 23600 | Net income | $139,049.45 |
| 26000 | Taxable income | $139,049.45 |
| 42000 | Net federal tax | $23,204.24 |
| 42800 | Saskatchewan tax | $13,799.85 |
| 43500 | Total payable | $37,004.09 |
| 43700 | Tax already deducted | $30,000.00 |
| 48500 | Balance owing | $7,004.09 |

## 3. Try your own numbers

1. Copy the example into the `private` folder. Git ignores that folder, so your file is never uploaded:

   ```sh
   mkdir -p private
   cp docs/examples/one-job.json private/my-return.json
   ```

2. Open `private/my-return.json` in a text editor and change the amounts. Keep the quotes and two decimals, like `"50000.00"`. Each T4 box is named by its number: `box14` is box 14. Never type a name or SIN. Box 85 is optional (`box85`); blank or zero adds nothing. A positive amount only adds a reminder: if you claim eligible private health services plan premiums, include them once in your separate medical expense total for the selected period. See [box 85 entry notes](t4-box85-2025.md).

3. Run it:

   ```sh
   npm run try -- private/my-return.json
   ```

4. Compare the result with a 2025 return from certified software, or with the CRA's notice of assessment.

**Read this before trusting the number.** This command answers "no" to every question you leave out, such as "did you have rental income?". The real app will ask each one. If you had other income or claims, the number will be wrong unless you add them.

A difference of one or two cents can be rounding. Report anything bigger.

## 4. Try to catch it out

The engine should refuse to give a number when it can't be sure. Change your file and check that it says `NO NUMBER` and gives a sensible reason:

| Change | What should happen |
| --- | --- |
| Set `birthYear` to `1950` | Still gives an answer, and SK428 line 58220 shows $2,028.00 |
| Set `box10` to `"QC"` | Refuses: Quebec employment is not covered |
| Set `box14` to `"-5.00"` | Says the amount needs fixing |
| Add `"maritalStatus": "married",` on the line after the first `{` | Refuses: only single people are covered |

**The most serious problem you can find is a number shown when the engine should have refused.** Report it even if you aren't sure.

## Check the rates

Every rate is in [`data/2025/federal.json`](../data/2025/federal.json) and [`data/2025/saskatchewan.json`](../data/2025/saskatchewan.json), with the official link, the page and the date it was checked. Pick five, open the links, and compare.

Some canada.ca pages now show 2026. Make sure the page says 2025 before you compare.

## If something looks wrong

Open a [GitHub issue](https://github.com/rp6186030/canadian-tax-engine/issues/new) with:

- the form and line number
- what the engine showed
- what you expected, and where that number comes from

Use made-up amounts that show the same problem. Never post real slips, names or SINs.

## What has already been checked

The engine report covers which returns were compared, who checked each part, the mistake that was found, and the known limits. It is in [pull request #37](https://github.com/rp6186030/canadian-tax-engine/pull/37).
