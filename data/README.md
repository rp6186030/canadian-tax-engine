# Tax Rate Data Format

Every tax year and jurisdiction has its own JSON file at:

```text
data/<year>/<jurisdiction>.json
```

Allowed jurisdictions are `federal` and `saskatchewan`. No other files belong in `data/` except this `README.md` and `2025/moving.ts`, which holds the sourced distance and day counts for T1-M (regular macOS `.DS_Store` files are ignored; symbolic links and other non-regular entries are always rejected, including symlinked `README.md` or `.DS_Store`).

## Rules for every value

- **Official source required:** Every entry must include a `source` object with:
  - `url`: an `https://` link on `canada.ca`, `saskatchewan.ca`, or one of their subdomains (no credentials).
  - `form`: the official form or guide name (for example, `5000-R`).
  - `location`: the exact page, part, or line where the number appears.
  - `dateChecked`: the real `YYYY-MM-DD` date you verified it (never later than today in UTC).
- **Value IDs:** Every key inside `values` must start with a letter and use only ASCII letters and digits (`^[A-Za-z][A-Za-z0-9]*$`, for example `exampleCreditAmount` — no spaces, underscores, punctuation, or line breaks).
- **No duplicate keys:** Every JSON object must have unique keys — duplicate value IDs or duplicate nested keys are rejected so one number can never silently overwrite another.
- **Exact text for money and rates:** Never write JSON numbers for money or percentages.
  - Money is a non-negative string (`"0.00"` or more; negatives are rejected) with exactly two decimal places and no `$` or commas (for example, `"1234.50"`).
  - Rates are percentage strings as printed on the form (for example, `"12.5%"`).
  - Ordinary `rate` entries and bracket rates must be between 0% and 100%. A printed gross-up
    percentage uses `"kind": "grossUpRate"` and its own `"grossUpRate": "138%"` field, limited
    to 100% through 200%. Calculations use `applyGrossUp` for this kind; `applyRate` keeps its 100% cap.
  - A printed factor such as Schedule 8 Part 5 line 20 uses `"kind": "multiplier", "multiplier": "16.80672"`.
    Use a positive decimal string without a sign, leading zeros, exponent or percent sign.
    Its digits and the corresponding power of ten must both fit safe integers. Use `multiplyDivide` to round once.
  - Dates are real `YYYY-MM-DD` calendar dates.
- **Brackets:** Must start at `"0.00"`, stay contiguous (`over` is exclusive, `upTo` is inclusive), increase strictly, and end with `"upTo": null` only on the last bracket. Copy `constant` directly as printed on the form — never compute it by summing earlier brackets.
- **Month tables:** Must list unique, non-empty `columns` and exactly 13 `rows` for `months` `0` through `12` in order, with one money string per column.

## Invented example (selected kinds)

> **Fake sample data only:** The file below uses invented year `2099` and made-up numbers solely to show the JSON shape. Never use these values in calculations.

```json
{
  "year": 2099,
  "jurisdiction": "federal",
  "values": {
    "exampleCreditAmount": {
      "kind": "amount",
      "description": "Invented example fixed dollar amount",
      "source": {
        "url": "https://www.canada.ca/en/example-form-only",
        "form": "FORM-EXAMPLE",
        "location": "Page 1, line 10",
        "dateChecked": "2026-12-22"
      },
      "amount": "1234.50"
    },
    "exampleCreditRate": {
      "kind": "rate",
      "description": "Invented example percentage rate",
      "source": {
        "url": "https://www.canada.ca/en/example-form-only",
        "form": "FORM-EXAMPLE",
        "location": "Page 1, line 20",
        "dateChecked": "2026-12-22"
      },
      "rate": "12.5%"
    },
    "exampleFilingDeadline": {
      "kind": "date",
      "description": "Invented example calendar date",
      "source": {
        "url": "https://www.canada.ca/en/example-form-only",
        "form": "FORM-EXAMPLE",
        "location": "Page 2, filing dates",
        "dateChecked": "2026-12-22"
      },
      "date": "2099-04-30"
    },
    "exampleTaxBrackets": {
      "kind": "brackets",
      "description": "Invented example progressive brackets",
      "source": {
        "url": "https://www.canada.ca/en/example-form-only",
        "form": "FORM-EXAMPLE",
        "location": "Page 3, Part A",
        "dateChecked": "2026-12-22"
      },
      "brackets": [
        { "over": "0.00", "upTo": "10000.00", "rate": "10%", "constant": "0.00" },
        { "over": "10000.00", "upTo": "25000.00", "rate": "20%", "constant": "1000.00" },
        { "over": "25000.00", "upTo": null, "rate": "30%", "constant": "4000.00" }
      ]
    },
    "exampleMonthlyLimits": {
      "kind": "monthTable",
      "description": "Invented example 0..12 month proration table",
      "source": {
        "url": "https://www.canada.ca/en/example-form-only",
        "form": "FORM-EXAMPLE",
        "location": "Page 4, monthly table",
        "dateChecked": "2026-12-22"
      },
      "columns": ["limitA", "limitB"],
      "rows": [
        { "months": 0, "amounts": ["0.00", "0.00"] },
        { "months": 1, "amounts": ["100.00", "20.00"] },
        { "months": 2, "amounts": ["200.00", "40.00"] },
        { "months": 3, "amounts": ["300.00", "60.00"] },
        { "months": 4, "amounts": ["400.00", "80.00"] },
        { "months": 5, "amounts": ["500.00", "100.00"] },
        { "months": 6, "amounts": ["600.00", "120.00"] },
        { "months": 7, "amounts": ["700.00", "140.00"] },
        { "months": 8, "amounts": ["800.00", "160.00"] },
        { "months": 9, "amounts": ["900.00", "180.00"] },
        { "months": 10, "amounts": ["1000.00", "200.00"] },
        { "months": 11, "amounts": ["1100.00", "220.00"] },
        { "months": 12, "amounts": ["1200.00", "240.00"] }
      ]
    }
  }
}
```

## Running the check

Run the full check (TypeScript + all tests, including the `data/` gate):

```sh
npm test
```

To run only the `data/` gate test:

```sh
npx vitest run tests/data/rate-files.test.ts
```
